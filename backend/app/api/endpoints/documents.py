import os
import shutil
from typing import List
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.db.session import get_db, SessionLocal
from app.api.deps import get_current_user
from app.models import User, Document
from app.schemas import DocumentResponse
from app.services import llm_service
from app.core.config import settings

router = APIRouter()

EXTENSION_TO_FILE_TYPE = {
    "pdf": "pdf",
    "docx": "docx",
    "mp3": "audio",
    "wav": "audio",
    "mp4": "video",
    "mkv": "video",
}


def process_file_background(filepath: str, document_id: int, file_type: str):
    db = SessionLocal()
    try:
        if file_type == "pdf":
            text = llm_service.process_pdf(filepath, document_id)
        elif file_type == "docx":
            text = llm_service.process_docx(filepath, document_id)
        else:
            # For audio (mp3, wav) or video (mp4, mkv)
            text = llm_service.process_audio_video(filepath, document_id)
            
        summary = llm_service.generate_summary(text) if text and text.strip() else "No text extracted from file."
        
        doc = db.query(Document).filter(Document.id == document_id).first()
        if doc:
            doc.summary = summary
            db.commit()
    except Exception as e:
        print(f"Error processing file: {e}")
        try:
            doc = db.query(Document).filter(Document.id == document_id).first()
            if doc:
                doc.summary = "Summary generation failed or file content could not be processed."
                db.commit()
        except Exception:
            pass
    finally:
        db.close()

@router.post("/upload", response_model=DocumentResponse)
def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="Invalid filename")
    
    clean_filename = os.path.basename(file.filename)
    ext = os.path.splitext(clean_filename)[1].lstrip(".").lower()
    if ext not in EXTENSION_TO_FILE_TYPE:
        raise HTTPException(status_code=400, detail="Unsupported file format")
        
    filepath = os.path.join(settings.UPLOAD_DIR, f"{current_user.id}_{clean_filename}")
    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    file_type = EXTENSION_TO_FILE_TYPE[ext]
    
    new_doc = Document(
        filename=clean_filename,
        file_type=file_type,
        filepath=filepath,
        owner_id=current_user.id
    )
    db.add(new_doc)
    db.commit()
    db.refresh(new_doc)
    
    background_tasks.add_task(process_file_background, filepath, new_doc.id, file_type)
    
    return new_doc


@router.get("/", response_model=List[DocumentResponse])
def list_documents(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(Document).filter(Document.owner_id == current_user.id).all()


@router.get("/media/{document_id}")
def get_media(document_id: int, db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if not os.path.exists(doc.filepath):
        raise HTTPException(status_code=404, detail="File not found on server")
    return FileResponse(doc.filepath)

@router.delete("/{document_id}")
def delete_document(
    document_id: int, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    doc = db.query(Document).filter(Document.id == document_id, Document.owner_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    if os.path.exists(doc.filepath):
        try:
            os.remove(doc.filepath)
        except OSError:
            pass
            
    db.delete(doc)
    db.commit()
    return {"message": "Document deleted"}
