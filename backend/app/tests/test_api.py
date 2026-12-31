import io
import zipfile
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.db.session import Base, engine, get_db
from app.core.security import create_access_token
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Setup test DB
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine_test = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine_test)

@pytest.fixture(autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=engine_test)
    Base.metadata.create_all(bind=engine_test)
    yield
    Base.metadata.drop_all(bind=engine_test)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)


@pytest.fixture
def auth_token():
    response = client.post("/api/auth/register", json={"username": "testuser", "password": "testpassword"})
    response = client.post("/api/auth/login", data={"username": "testuser", "password": "testpassword"})
    return response.json()["access_token"]

def test_root():
    response = client.get("/")
    assert response.status_code == 200

def test_register():
    response = client.post("/api/auth/register", json={"username": "newuser", "password": "password"})
    assert response.status_code == 200
    assert response.json()["username"] == "newuser"

def test_login():
    client.post("/api/auth/register", json={"username": "loginuser", "password": "password"})
    response = client.post("/api/auth/login", data={"username": "loginuser", "password": "password"})
    assert response.status_code == 200
    assert "access_token" in response.json()

def test_upload_document(auth_token, monkeypatch):
    # mock background task to avoid actual processing
    monkeypatch.setattr("app.api.endpoints.documents.process_file_background", lambda *args, **kwargs: None)
    
    file_content = b"Dummy PDF content"
    files = {"file": ("test.pdf", io.BytesIO(file_content), "application/pdf")}
    headers = {"Authorization": f"Bearer {auth_token}"}
    response = client.post("/api/documents/upload", files=files, headers=headers)
    assert response.status_code == 200
    assert response.json()["filename"] == "test.pdf"

def test_list_documents(auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    response = client.get("/api/documents/", headers=headers)
    assert response.status_code == 200

def test_chat(auth_token, monkeypatch):
    # mock ask_question
    monkeypatch.setattr("app.api.endpoints.chat.ask_question", lambda *args: ("This is an answer [01:23]", [{"source": "test.pdf", "timestamp": 83}]))
    
    headers = {"Authorization": f"Bearer {auth_token}"}
    response = client.post("/api/chat/", json={"question": "test?"}, headers=headers)
    assert response.status_code == 200
    assert "answer" in response.json()
    assert response.json()["sources"][0]["timestamp"] == 83

def test_auth_rejects_invalid_token():
    response = client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.jwt.token"})
    assert response.status_code == 401

@pytest.mark.parametrize("claims", [{}, {"sub": ""}, {"sub": 123}, {"sub": "nonexistent_user"}])
def test_auth_rejects_invalid_sub_claims(claims):
    token = create_access_token(data=claims)
    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 401

def _build_minimal_docx() -> bytes:
    document_xml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
    <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
      <w:body>
        <w:p><w:r><w:t>Project Overview</w:t></w:r></w:p>
        <w:tbl>
          <w:tr>
            <w:tc><w:p><w:r><w:t>Metric</w:t></w:r></w:p></w:tc>
            <w:tc><w:p><w:r><w:t>Value</w:t></w:r></w:p></w:tc>
          </w:tr>
        </w:tbl>
      </w:body>
    </w:document>"""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as archive:
        archive.writestr("word/document.xml", document_xml)
    return buf.getvalue()

def test_upload_docx_document(auth_token, monkeypatch, tmp_path):
    monkeypatch.setattr("app.api.endpoints.documents.settings.UPLOAD_DIR", str(tmp_path))
    monkeypatch.setattr("app.api.endpoints.documents.process_file_background", lambda *args, **kwargs: None)

    docx_bytes = _build_minimal_docx()
    files = {
        "file": (
            "report.docx",
            io.BytesIO(docx_bytes),
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        )
    }
    headers = {"Authorization": f"Bearer {auth_token}"}
    response = client.post("/api/documents/upload", files=files, headers=headers)
    assert response.status_code == 200
    body = response.json()
    assert body["filename"] == "report.docx"
    assert body["file_type"] == "docx"

def test_upload_rejects_unsupported_format(auth_token):
    files = {"file": ("notes.txt", io.BytesIO(b"hello"), "text/plain")}
    headers = {"Authorization": f"Bearer {auth_token}"}
    response = client.post("/api/documents/upload", files=files, headers=headers)
    assert response.status_code == 400

def test_process_docx_and_background_dispatch(monkeypatch, tmp_path):
    from app.api.endpoints.documents import process_file_background
    from app.services import llm_service

    docx_path = tmp_path / "sample.docx"
    docx_path.write_bytes(_build_minimal_docx())

    captured_chunks = []
    monkeypatch.setattr(llm_service, "_add_to_faiss", lambda docs: captured_chunks.extend(docs))
    monkeypatch.setattr(llm_service, "generate_summary", lambda text: f"Summary: {text}")
    monkeypatch.setattr("app.api.endpoints.documents.SessionLocal", TestingSessionLocal)

    extracted = llm_service.process_docx(str(docx_path), 42)
    assert "Project Overview" in extracted
    assert "Metric | Value" in extracted
    assert len(captured_chunks) == 1
    assert captured_chunks[0].metadata == {"source": "doc_42", "type": "docx"}

    # Verify background task routes docx to process_docx
    called = {}
    def fake_process_docx(fp, doc_id):
        called["args"] = (fp, doc_id)
        return "Extracted docx text"
    monkeypatch.setattr(llm_service, "process_docx", fake_process_docx)
    process_file_background(str(docx_path), 99, "docx")
    assert called["args"] == (str(docx_path), 99)
