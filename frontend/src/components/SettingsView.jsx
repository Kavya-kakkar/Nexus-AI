import React, { useState, useEffect } from 'react';
import { authApi } from '../services/api';

export default function SettingsView({
  currentUser,
  onUpdateUser,
  onBack,
  onLogout,
  theme = 'system',
  onThemeChange,
}) {
  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'appearance' | 'preferences'
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    full_name: '',
    bio: '',
    avatar_url: '',
  });
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    if (currentUser) {
      setFormData({
        username: currentUser.username || '',
        email: currentUser.email || '',
        full_name: currentUser.full_name || '',
        bio: currentUser.bio || '',
        avatar_url: currentUser.avatar_url || '',
      });
    }
  }, [currentUser]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg({ type: '', text: '' });

    try {
      const updated = await authApi.updateMe({
        email: formData.email || undefined,
        full_name: formData.full_name || undefined,
        bio: formData.bio || undefined,
        avatar_url: formData.avatar_url || undefined,
      });
      if (onUpdateUser) onUpdateUser(updated);
      setStatusMsg({ type: 'success', text: 'Profile updated successfully!' });
      setTimeout(() => setStatusMsg({ type: '', text: '' }), 4000);
    } catch (err) {
      console.error('Failed to update profile:', err);
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to update profile settings.',
      });
    } finally {
      setLoading(false);
    }
  };

  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [formData.avatar_url]);

  const PRESET_AVATARS = [
    { label: 'Executive', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80' },
    { label: 'Analyst', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80' },
    { label: 'Tech Lead', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&q=80' },
    { label: 'AI Bot', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Nexus' },
    { label: 'Minimalist', url: 'https://api.dicebear.com/7.x/identicon/svg?seed=NexusAI' },
  ];

  const THEME_OPTIONS = [
    {
      id: 'light',
      label: 'Light',
      icon: 'light_mode',
      tagline: 'Bright & Crisp',
      description: 'Clean, high-contrast interface designed for daylight and brightly lit spaces.',
    },
    {
      id: 'dark',
      label: 'Dark',
      icon: 'dark_mode',
      tagline: 'Sleek & Focused',
      description: 'Deep contrast palette engineered to reduce glare and eye fatigue.',
    },
    {
      id: 'system',
      label: 'System',
      icon: 'desktop_windows',
      tagline: 'Automatic Sync',
      description: 'Seamlessly mirrors your operating system appearance and schedule.',
    },
  ];

  const renderThemeSelector = () => {
    const isSystemDark =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;

    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-bold text-on-surface">Interface Theme</h3>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Select your preferred display mode: Light, Dark, or automatically synchronized with your operating system.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {THEME_OPTIONS.map((opt) => {
            const isSelected = theme === opt.id;
            return (
              <button
                type="button"
                key={opt.id}
                onClick={() => onThemeChange && onThemeChange(opt.id)}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between group relative overflow-hidden ${
                  isSelected
                    ? 'border-primary ring-2 ring-primary/25 bg-primary/5 shadow-sm'
                    : 'border-outline-variant bg-surface hover:bg-surface-container hover:border-outline'
                }`}
              >
                {/* Header with Icon and Radio */}
                <div className="flex items-center justify-between mb-3 w-full">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                        isSelected
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container text-on-surface-variant group-hover:text-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[17px]">
                        {opt.icon}
                      </span>
                    </div>
                    <span className="font-bold text-xs text-on-surface">{opt.label}</span>
                  </div>
                  {isSelected ? (
                    <span className="material-symbols-outlined text-primary text-[20px]">
                      check_circle
                    </span>
                  ) : (
                    <span className="material-symbols-outlined text-outline-variant text-[20px] group-hover:text-on-surface-variant">
                      radio_button_unchecked
                    </span>
                  )}
                </div>

                {/* Miniature Preview Representation */}
                <div className="w-full my-2">
                  {opt.id === 'light' && (
                    <div className="w-full h-20 rounded-lg bg-[#f9f9ff] border border-outline-variant p-2 flex flex-col justify-between shadow-xs overflow-hidden select-none">
                      <div className="flex items-center justify-between pb-1 border-b border-outline-variant/60">
                        <div className="flex items-center gap-1">
                          <div className="w-2.5 h-2.5 rounded bg-primary"></div>
                          <div className="w-10 h-1.5 rounded-full bg-[#141b2b]/70"></div>
                        </div>
                        <div className="w-3.5 h-3.5 rounded-full bg-surface-container border border-outline-variant"></div>
                      </div>
                      <div className="flex gap-1.5 flex-1 pt-1.5">
                        <div className="w-6 rounded bg-surface-container flex flex-col gap-1 p-1">
                          <div className="w-full h-1 rounded bg-primary/40"></div>
                          <div className="w-2/3 h-1 rounded bg-outline/30"></div>
                        </div>
                        <div className="flex-1 flex flex-col gap-1">
                          <div className="w-full h-1.5 rounded bg-primary/25"></div>
                          <div className="w-4/5 h-1.5 rounded bg-[#141b2b]/15"></div>
                          <div className="w-1/2 h-1.5 rounded bg-[#141b2b]/10"></div>
                        </div>
                      </div>
                    </div>
                  )}

                  {opt.id === 'dark' && (
                    <div className="w-full h-20 rounded-lg bg-[#0c101a] border border-[#273248] p-2 flex flex-col justify-between shadow-xs overflow-hidden select-none">
                      <div className="flex items-center justify-between pb-1 border-b border-[#273248]/80">
                        <div className="flex items-center gap-1">
                          <div className="w-2.5 h-2.5 rounded bg-[#6366f1]"></div>
                          <div className="w-10 h-1.5 rounded-full bg-[#f1f5f9]/70"></div>
                        </div>
                        <div className="w-3.5 h-3.5 rounded-full bg-[#192133] border border-[#273248]"></div>
                      </div>
                      <div className="flex gap-1.5 flex-1 pt-1.5">
                        <div className="w-6 rounded bg-[#141a29] flex flex-col gap-1 p-1">
                          <div className="w-full h-1 rounded bg-[#6366f1]/40"></div>
                          <div className="w-2/3 h-1 rounded bg-[#64748b]/30"></div>
                        </div>
                        <div className="flex-1 flex flex-col gap-1">
                          <div className="w-full h-1.5 rounded bg-[#6366f1]/25"></div>
                          <div className="w-4/5 h-1.5 rounded bg-[#f1f5f9]/20"></div>
                          <div className="w-1/2 h-1.5 rounded bg-[#f1f5f9]/10"></div>
                        </div>
                      </div>
                    </div>
                  )}

                  {opt.id === 'system' && (
                    <div className="w-full h-20 rounded-lg border border-outline-variant overflow-hidden flex shadow-xs select-none">
                      <div className="w-1/2 bg-[#f9f9ff] border-r border-outline-variant p-2 flex flex-col justify-between">
                        <div className="flex items-center gap-1 pb-1 border-b border-outline-variant/60">
                          <div className="w-2.5 h-2.5 rounded bg-primary"></div>
                          <div className="w-6 h-1.5 rounded bg-[#141b2b]/70"></div>
                        </div>
                        <div className="flex flex-col gap-1 pt-1">
                          <div className="w-full h-1.5 rounded bg-primary/20"></div>
                          <div className="w-3/4 h-1.5 rounded bg-[#141b2b]/15"></div>
                        </div>
                      </div>
                      <div className="w-1/2 bg-[#0c101a] p-2 flex flex-col justify-between">
                        <div className="flex items-center gap-1 pb-1 border-b border-[#273248]/80">
                          <div className="w-2.5 h-2.5 rounded bg-[#6366f1]"></div>
                          <div className="w-6 h-1.5 rounded bg-[#f1f5f9]/70"></div>
                        </div>
                        <div className="flex flex-col gap-1 pt-1">
                          <div className="w-full h-1.5 rounded bg-[#6366f1]/25"></div>
                          <div className="w-3/4 h-1.5 rounded bg-[#f1f5f9]/20"></div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Tagline & Description */}
                <div className="mt-2 w-full">
                  <div className="text-[11px] font-bold text-on-surface">{opt.tagline}</div>
                  <div className="text-[10px] text-on-surface-variant leading-relaxed mt-0.5">
                    {opt.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Current Theme Live Info Banner */}
        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs mt-3">
          <span className="material-symbols-outlined text-primary text-[20px]">
            {theme === 'dark' ? 'dark_mode' : theme === 'light' ? 'light_mode' : 'desktop_windows'}
          </span>
          <div className="flex-1">
            <p className="font-semibold text-on-surface text-xs">
              {theme === 'system'
                ? `System sync active • Currently rendering in ${isSystemDark ? 'Dark' : 'Light'} mode (matched to OS)`
                : theme === 'dark'
                ? 'Dark theme active • Reduced contrast and low glare'
                : 'Light theme active • Crisp daylight presentation'}
            </p>
            <p className="text-[11px] text-on-surface-variant mt-0.5">
              Theme preference is saved in local storage and persists across your sessions.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 shrink-0">
            {theme}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-surface">
      {/* Settings Top Header */}
      <header className="flex items-center justify-between px-3.5 sm:px-6 md:px-8 py-3 sm:py-3.5 border-b border-outline-variant bg-surface-container-lowest sticky top-0 z-20 shadow-[0px_2px_8px_rgba(0,0,0,0.02)]">
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer group bg-surface-container/60 hover:bg-surface-container border border-outline-variant/60 sm:border-transparent active:scale-[0.98]"
            title="Back to Workspace"
          >
            <span className="material-symbols-outlined text-[19px] group-hover:-translate-x-0.5 transition-transform">
              arrow_back
            </span>
            <span className="font-semibold sm:font-bold">Back to Workspace</span>
          </button>
          <div className="h-5 w-px bg-outline-variant hidden md:block"></div>
          <h1 className="text-sm font-bold text-on-surface hidden md:block">
            Settings &amp; Account
          </h1>
        </div>

        {/* Current Active Tab Mobile Pill */}
        <div className="md:hidden flex items-center">
          <span className="text-[10px] uppercase font-bold tracking-wider text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full">
            {activeTab}
          </span>
        </div>
      </header>

      {/* Main Settings Layout */}
      <main className="flex-1 flex flex-col md:flex-row w-full max-w-6xl mx-auto px-3.5 sm:px-6 md:px-8 py-4 sm:py-6 md:py-8 gap-4 sm:gap-6 md:gap-8">
        {/* Settings Navigation: Responsive horizontal tab scroll on mobile, vertical sidebar on desktop */}
        <aside className="w-full md:w-56 lg:w-60 shrink-0">
          <nav className="flex items-center md:flex-col gap-1.5 overflow-x-auto no-scrollbar p-1.5 md:p-0 bg-surface-container-low md:bg-transparent rounded-xl md:rounded-none border border-outline-variant/60 md:border-0 shadow-xs md:shadow-none">
            <button
              onClick={() => setActiveTab('profile')}
              className={`shrink-0 md:w-full flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-lg text-xs font-semibold transition-all text-left cursor-pointer whitespace-nowrap ${
                activeTab === 'profile'
                  ? 'bg-primary text-on-primary md:bg-primary-container md:text-on-primary-container shadow-xs'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">person</span>
              <span>Profile</span>
            </button>

            <button
              onClick={() => setActiveTab('appearance')}
              className={`shrink-0 md:w-full flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-lg text-xs font-semibold transition-all text-left cursor-pointer whitespace-nowrap ${
                activeTab === 'appearance'
                  ? 'bg-primary text-on-primary md:bg-primary-container md:text-on-primary-container shadow-xs'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">palette</span>
              <span>Appearance</span>
            </button>

            <button
              onClick={() => setActiveTab('preferences')}
              className={`shrink-0 md:w-full flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-lg text-xs font-semibold transition-all text-left cursor-pointer whitespace-nowrap ${
                activeTab === 'preferences'
                  ? 'bg-primary text-on-primary md:bg-primary-container md:text-on-primary-container shadow-xs'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">tune</span>
              <span>Preferences</span>
            </button>

            <div className="hidden md:block my-2 h-px bg-outline-variant/60 w-full"></div>

            <button
              onClick={onLogout}
              className="shrink-0 md:w-full ml-auto md:ml-0 flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-lg text-xs font-semibold text-error hover:bg-error-container/20 transition-all text-left cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
              <span className="hidden sm:inline md:inline">Sign out</span>
              <span className="sm:hidden">Exit</span>
            </button>
          </nav>
        </aside>

        {/* Right Settings Form Area */}
        <div className="flex-1 min-w-0 bg-surface-container-lowest rounded-xl sm:rounded-2xl border border-outline-variant p-4 sm:p-6 md:p-8 shadow-[0px_4px_20px_rgba(0,0,0,0.05)]">
          {activeTab === 'profile' && (
            <div>
              <div className="mb-6 pb-4 border-b border-outline-variant/60">
                <h2 className="text-lg font-bold text-on-surface">
                  Public Profile
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Manage your personal details and account information.
                </p>
              </div>

              {/* Status Banner */}
              {statusMsg.text && (
                <div
                  className={`p-3.5 rounded-xl text-xs font-semibold mb-6 flex items-center gap-2 ${
                    statusMsg.type === 'success'
                      ? 'bg-tertiary-container/20 text-tertiary border border-tertiary/40'
                      : 'bg-error-container/40 text-error border border-error/40'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {statusMsg.type === 'success' ? 'check_circle' : 'error'}
                  </span>
                  <span>{statusMsg.text}</span>
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="space-y-5">
                {/* Avatar Preview */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-surface-variant border border-outline-variant flex items-center justify-center overflow-hidden shrink-0 mx-auto sm:mx-0">
                    {formData.avatar_url && !imgError ? (
                      <img
                        src={formData.avatar_url}
                        alt="Avatar"
                        className="w-full h-full object-cover"
                        onError={() => setImgError(true)}
                      />
                    ) : (
                      <span className="text-xl font-bold text-primary">
                        {formData.username ? formData.username.charAt(0).toUpperCase() : 'U'}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-on-surface text-center sm:text-left">
                      Profile Avatar
                    </h3>
                    <p className="text-[11px] text-on-surface-variant mb-1.5 text-center sm:text-left">
                      {imgError ? (
                        <span className="text-error font-medium">
                          ⚠️ Unable to load this image URL. Falling back to initials. Choose a preset or direct image link.
                        </span>
                      ) : (
                        'Enter a direct image URL or choose a preset below.'
                      )}
                    </p>
                    {/* Quick Presets */}
                    <div className="flex flex-wrap gap-1.5 justify-center sm:justify-start">
                      {PRESET_AVATARS.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setFormData((prev) => ({ ...prev, avatar_url: preset.url }));
                            setImgError(false);
                          }}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors cursor-pointer border ${
                            formData.avatar_url === preset.url
                              ? 'bg-primary text-on-primary border-primary'
                              : 'bg-surface-container text-on-surface hover:bg-surface-container-high border-outline-variant/60'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                  {/* Username (read-only) */}
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Username
                    </label>
                    <input
                      type="text"
                      name="username"
                      value={formData.username}
                      disabled
                      className="w-full bg-surface-container-low border border-outline-variant/60 rounded-lg px-3.5 py-2 text-xs text-on-surface-variant cursor-not-allowed"
                    />
                    <span className="text-[10px] text-outline mt-1 block">
                      Username cannot be changed after registration.
                    </span>
                  </div>

                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      name="full_name"
                      placeholder="e.g. Alex Mercer"
                      value={formData.full_name}
                      onChange={handleChange}
                      className="w-full bg-surface border border-outline-variant rounded-lg px-3.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      name="email"
                      placeholder="alex@nexus-ai.com"
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full bg-surface border border-outline-variant rounded-lg px-3.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
                    />
                  </div>

                  {/* Avatar URL */}
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-xs font-semibold text-on-surface">
                        Avatar Image URL
                      </label>
                      {formData.avatar_url && (
                        <button
                          type="button"
                          onClick={() => {
                            setFormData((prev) => ({ ...prev, avatar_url: '' }));
                            setImgError(false);
                          }}
                          className="text-[10px] text-on-surface-variant hover:text-error cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      name="avatar_url"
                      placeholder="https://example.com/avatar.jpg"
                      value={formData.avatar_url}
                      onChange={handleChange}
                      className="w-full bg-surface border border-outline-variant rounded-lg px-3.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
                    />
                    <span className="text-[10px] text-outline mt-1 block">
                      Must be a direct image URL (ends in .jpg, .png, .webp, or from Unsplash / DiceBear).
                    </span>
                  </div>
                </div>

                {/* Bio */}
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Bio
                  </label>
                  <textarea
                    name="bio"
                    rows={3}
                    placeholder="Tell us about your research focus or role..."
                    value={formData.bio}
                    onChange={handleChange}
                    className="w-full bg-surface border border-outline-variant rounded-lg px-3.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
                  />
                </div>

                {/* Responsive & Sticky Save Changes Footer */}
                <div className="pt-4 sm:pt-5 border-t border-outline-variant/60 flex flex-col sm:flex-row sm:justify-end gap-2.5 sm:gap-3 sticky bottom-0 sm:static bg-surface-container-lowest/95 backdrop-blur-xs py-3 sm:py-0 -mx-4 px-4 sm:mx-0 sm:px-0 z-10">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full sm:w-auto px-6 py-2.5 bg-primary text-on-primary hover:bg-surface-tint rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-[0.99]"
                  >
                    {loading && (
                      <span className="material-symbols-outlined text-[16px] animate-spin">
                        sync
                      </span>
                    )}
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div>
              <div className="mb-6 pb-4 border-b border-outline-variant/60">
                <h2 className="text-lg font-bold text-on-surface">
                  Appearance &amp; Theme
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Customize the interface theme and visual presentation of Nexus-AI.
                </p>
              </div>

              {renderThemeSelector()}
            </div>
          )}

          {activeTab === 'preferences' && (
            <div>
              <div className="mb-6 pb-4 border-b border-outline-variant/60">
                <h2 className="text-lg font-bold text-on-surface">
                  System Preferences
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Configure interface theme, citation verification parameters, and media behaviors.
                </p>
              </div>

              {/* Theme Section */}
              <div className="mb-8">
                {renderThemeSelector()}
              </div>

              <div className="my-6 h-px bg-outline-variant/60"></div>

              {/* Verification & Media Section */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-on-surface">Verification &amp; Playback</h3>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Fine-tune real-time citation tracking and deep-linking audio/video behavior.
                  </p>
                </div>

                <div className="space-y-3 text-xs text-on-surface">
                  <div className="flex items-center justify-between p-4 bg-surface rounded-xl border border-outline-variant">
                    <div>
                      <h4 className="font-bold">Strict Citation Verification</h4>
                      <p className="text-on-surface-variant text-[11px] mt-0.5">
                        Highlight exact timestamps and page numbers for every generated claim.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      defaultChecked
                      className="rounded text-primary focus:ring-primary h-4 w-4"
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-surface rounded-xl border border-outline-variant">
                    <div>
                      <h4 className="font-bold">Auto-Seek on Citation Click</h4>
                      <p className="text-on-surface-variant text-[11px] mt-0.5">
                        Jump the media player to the exact timestamp when a citation chip is clicked.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      defaultChecked
                      className="rounded text-primary focus:ring-primary h-4 w-4"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
