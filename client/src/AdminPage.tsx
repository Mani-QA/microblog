import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api';
import './admin.css';
import { parseMarkdown } from './markdown';
import type {
  Post,
  SiteConfig,
  StopSlopBreakdown,
  ThemePalette,
  ThemeRecord,
} from './types';

type AdminTab = 'posts' | 'editor' | 'themes' | 'config' | 'tools';

const adminAuthApi = {
  login: async (password: string): Promise<{ success: boolean }> => {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
      credentials: 'include',
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: 'Login failed' }));
      throw new Error(error.error || 'Login failed');
    }
    return res.json();
  },
  logout: async (): Promise<void> => {
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'include' });
  },
  verify: async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/admin/verify', { credentials: 'include' });
      if (!res.ok) return false;
      const data = await res.json();
      return Boolean(data.authenticated);
    } catch {
      return false;
    }
  },
  importCSV: async (
    file: File,
  ): Promise<{ success: boolean; stats: { total: number; processed: number } }> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/posts/import', {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: 'Import failed' }));
      throw new Error(error.error || 'Import failed');
    }
    return res.json();
  },
};

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function formatRating(rating: number | null | undefined): string {
  if (rating === null || rating === undefined) return 'Unrated';
  return Number.isInteger(rating) ? `${rating}/10` : `${rating.toFixed(1)}/10`;
}

function LoginForm({ onLogin }: { onLogin: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await adminAuthApi.login(password);
      onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-wrap">
      <div className="admin-login-card">
        <p className="admin-kicker">EDITORIAL TERMINAL // ADMIN</p>
        <h1>Sign in to Dashboard</h1>
        <p>Enter your admin password or API token to manage posts, themes, ratings, and site config.</p>

        <form onSubmit={handleSubmit} className="admin-login-form">
          {error && <div className="adm-banner is-error">{error}</div>}
          <div className="adm-field">
            <label htmlFor="admin-password">Password or API Token</label>
            <input
              id="admin-password"
              type="password"
              className="adm-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter ADMIN_PASSWORD or BLOG_API_TOKEN"
              autoFocus
              required
            />
          </div>
          <button type="submit" className="adm-btn is-primary" disabled={loading}>
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <div className="admin-login-footer">
          <a href="/">&larr; Return to public blog</a>
        </div>
      </div>
    </div>
  );
}

function PostEditorTab({
  editPost,
  onSaved,
  onCancel,
}: {
  editPost: Post | null;
  onSaved: (saved: Post) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(editPost?.title || '');
  const [slug, setSlug] = useState(editPost?.slug || '');
  const [autoSlug, setAutoSlug] = useState(!editPost);
  const [excerpt, setExcerpt] = useState(editPost?.excerpt || '');
  const [category, setCategory] = useState(editPost?.category || '');
  const [author, setAuthor] = useState(editPost?.author || '');
  const [tags, setTags] = useState(editPost?.tags || '');
  const [draft, setDraft] = useState(Boolean(editPost?.draft));
  const [imageUrl, setImageUrl] = useState(editPost?.image_url || editPost?.cover_image_url || '');
  const [coverAlt, setCoverAlt] = useState(editPost?.cover_alt || '');
  const [content, setContent] = useState(editPost?.content || '');
  const [slopRatingInput, setSlopRatingInput] = useState<string>(
    editPost?.slop_rating !== null && editPost?.slop_rating !== undefined
      ? String(editPost.slop_rating)
      : '',
  );
  const [breakdown, setBreakdown] = useState<StopSlopBreakdown | null>(
    editPost?.slop_breakdown ?? null,
  );
  const [editorMode, setEditorMode] = useState<'write' | 'split' | 'preview'>('split');
  const [saving, setSaving] = useState(false);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingInline, setUploadingInline] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTitle(editPost?.title || '');
    setSlug(editPost?.slug || '');
    setAutoSlug(!editPost);
    setExcerpt(editPost?.excerpt || '');
    setCategory(editPost?.category || '');
    setAuthor(editPost?.author || '');
    setTags(editPost?.tags || '');
    setDraft(Boolean(editPost?.draft));
    setImageUrl(editPost?.image_url || editPost?.cover_image_url || '');
    setCoverAlt(editPost?.cover_alt || '');
    setContent(editPost?.content || '');
    setSlopRatingInput(
      editPost?.slop_rating !== null && editPost?.slop_rating !== undefined
        ? String(editPost.slop_rating)
        : '',
    );
    setBreakdown(editPost?.slop_breakdown ?? null);
    setBanner(null);
  }, [editPost]);

  const insertAtCursor = (snippet: string, wrapSelected?: string) => {
    const ta = textareaRef.current;
    if (!ta) {
      setContent((prev) => prev + snippet);
      return;
    }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = content.slice(start, end);
    const nextText =
      wrapSelected && selected
        ? content.slice(0, start) + wrapSelected + selected + wrapSelected + content.slice(end)
        : content.slice(0, start) + snippet + content.slice(end);
    setContent(nextText);
    setTimeout(() => {
      ta.focus();
      const pos = start + snippet.length;
      ta.setSelectionRange(pos, pos);
    }, 0);
  };

  const handleCoverUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingCover(true);
    setBanner(null);
    try {
      const uploaded = await api.uploadMedia(file);
      setImageUrl(uploaded.path);
      setBanner({ type: 'success', text: `Cover uploaded to R2: ${uploaded.path}` });
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Cover upload failed' });
    } finally {
      setUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
  };

  const handleInlineImageUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingInline(true);
    setBanner(null);
    try {
      const uploaded = await api.uploadMedia(file);
      const alt = file.name.replace(/\.[^.]+$/, '');
      insertAtCursor(`\n![${alt}](${uploaded.path})\n`);
      setBanner({ type: 'success', text: `Inserted R2 image: ${uploaded.path}` });
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Image upload failed' });
    } finally {
      setUploadingInline(false);
      if (inlineInputRef.current) inlineInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim() || undefined,
        content_md: content,
        excerpt: excerpt.trim() || null,
        category: category.trim() || undefined,
        author: author.trim() || undefined,
        tags: tags.trim(),
        draft,
        cover_alt: coverAlt.trim() || null,
        image_url: imageUrl.trim() || null,
        slop_rating: slopRatingInput.trim() ? Number(slopRatingInput) : null,
      };
      const saved = editPost
        ? await api.updatePost(editPost.slug, payload)
        : await api.createPost(payload);
      setBanner({ type: 'success', text: `Saved "${saved.title}" (/${saved.slug})` });
      onSaved(saved);
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Failed to save post' });
    } finally {
      setSaving(false);
    }
  };

  const handleRateAi = async () => {
    if (!editPost) return;
    setRatingBusy(true);
    setBanner(null);
    try {
      const rated = await api.ratePost(editPost.slug, { mode: 'ai' });
      setSlopRatingInput(
        rated.slop_rating !== null && rated.slop_rating !== undefined
          ? String(rated.slop_rating)
          : '',
      );
      setBreakdown(rated.slop_breakdown ?? null);
      setBanner({
        type: 'success',
        text: `Evaluated with stop-slop: ${formatRating(rated.slop_rating)}`,
      });
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Rating failed' });
    } finally {
      setRatingBusy(false);
    }
  };

  const handleRateManual = async () => {
    if (!editPost) return;
    const score = Number(slopRatingInput);
    if (!Number.isFinite(score) || score < 1 || score > 10) {
      setBanner({ type: 'error', text: 'Enter a manual stop-slop rating between 1 and 10.' });
      return;
    }
    setRatingBusy(true);
    setBanner(null);
    try {
      const rated = await api.ratePost(editPost.slug, { mode: 'manual', slop_rating: score });
      setSlopRatingInput(String(rated.slop_rating ?? score));
      setBreakdown(rated.slop_breakdown ?? null);
      setBanner({
        type: 'success',
        text: `Updated manual stop-slop rating to ${formatRating(rated.slop_rating)}`,
      });
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Manual rating failed' });
    } finally {
      setRatingBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="admin-panel">
      <div className="admin-section-head">
        <div>
          <p className="admin-kicker">{editPost ? 'EDIT ARTICLE' : 'NEW ARTICLE'}</p>
          <h2>{editPost ? editPost.title : 'Compose Markdown Article'}</h2>
        </div>
        <div className="admin-toolbar-row">
          {editPost && (
            <a className="adm-btn" href={`/${editPost.slug}`} target="_blank" rel="noopener noreferrer">
              View Live &rarr;
            </a>
          )}
          <button type="button" className="adm-btn" onClick={onCancel}>
            Back to Posts
          </button>
          <button type="submit" className="adm-btn is-primary" disabled={saving}>
            {saving ? 'Saving...' : editPost ? 'Save Changes' : 'Publish Article'}
          </button>
        </div>
      </div>

      {banner && (
        <div className={`adm-banner ${banner.type === 'error' ? 'is-error' : 'is-success'}`}>
          {banner.text}
        </div>
      )}

      <div className="adm-grid-3" style={{ marginBottom: '1rem' }}>
        <div className="adm-field">
          <label htmlFor="ed-title">Title *</label>
          <input
            id="ed-title"
            className="adm-input"
            value={title}
            onChange={(e) => {
              const val = e.target.value;
              setTitle(val);
              if (autoSlug && !editPost) setSlug(generateSlug(val));
            }}
            placeholder="Article headline"
            required
          />
        </div>
        <div className="adm-field">
          <label htmlFor="ed-slug">
            <span>Slug *</span>
            {!editPost && (
              <button
                type="button"
                className="adm-btn is-sm"
                onClick={() => setAutoSlug(!autoSlug)}
              >
                {autoSlug ? 'Auto' : 'Manual'}
              </button>
            )}
          </label>
          <input
            id="ed-slug"
            className="adm-input"
            value={slug}
            onChange={(e) => {
              setAutoSlug(false);
              setSlug(e.target.value);
            }}
            placeholder="url-slug"
            required
          />
        </div>
        <div className="adm-field">
          <label htmlFor="ed-status">Visibility</label>
          <select
            id="ed-status"
            className="adm-select"
            value={draft ? 'draft' : 'published'}
            onChange={(e) => setDraft(e.target.value === 'draft')}
          >
            <option value="published">Published (Public)</option>
            <option value="draft">Draft (Hidden)</option>
          </select>
        </div>
      </div>

      <div className="adm-grid-3" style={{ marginBottom: '1rem' }}>
        <div className="adm-field">
          <label htmlFor="ed-tags">Tags (comma-separated, normalized)</label>
          <input
            id="ed-tags"
            className="adm-input"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="ai-agents, coding-agents, evals"
          />
        </div>
        <div className="adm-field">
          <label htmlFor="ed-category">Category</label>
          <input
            id="ed-category"
            className="adm-input"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="AI Engineering"
          />
        </div>
        <div className="adm-field">
          <label htmlFor="ed-author">Author</label>
          <input
            id="ed-author"
            className="adm-input"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Manivannan Gajendran"
          />
        </div>
      </div>

      <div className="adm-field" style={{ marginBottom: '1rem' }}>
        <label htmlFor="ed-excerpt">Excerpt / Meta Description</label>
        <input
          id="ed-excerpt"
          className="adm-input"
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          placeholder="Concise summary shown in cards and Open Graph tags"
        />
      </div>

      <div className="cover-upload-box" style={{ marginBottom: '1.15rem' }}>
        {imageUrl && (
          <img
            src={imageUrl}
            alt={coverAlt || title || 'Cover preview'}
            className="cover-preview-thumb"
          />
        )}
        <div style={{ flex: 1, minWidth: '240px', display: 'grid', gap: '0.65rem' }}>
          <div className="adm-grid-2">
            <div className="adm-field">
              <label htmlFor="ed-cover-url">Cover Image Path / URL</label>
              <input
                id="ed-cover-url"
                className="adm-input"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/media/covers/... or https://..."
              />
            </div>
            <div className="adm-field">
              <label htmlFor="ed-cover-alt">Cover Alt Text</label>
              <input
                id="ed-cover-alt"
                className="adm-input"
                value={coverAlt}
                onChange={(e) => setCoverAlt(e.target.value)}
                placeholder="Accessible description of cover image"
              />
            </div>
          </div>
          <div className="admin-toolbar-row">
            <input
              ref={coverInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              style={{ display: 'none' }}
              onChange={(e) => handleCoverUpload(e.target.files?.[0] || null)}
            />
            <button
              type="button"
              className="adm-btn is-sm"
              disabled={uploadingCover}
              onClick={() => coverInputRef.current?.click()}
            >
              {uploadingCover ? 'Uploading to R2...' : 'Upload Cover to R2'}
            </button>
            {imageUrl && (
              <button
                type="button"
                className="adm-btn is-sm is-danger"
                onClick={() => setImageUrl('')}
              >
                Clear Cover
              </button>
            )}
          </div>
        </div>
      </div>

      <div style={{ marginBottom: '1.25rem' }}>
        <div className="editor-mode-bar">
          <div className="editor-toolbar">
            <button type="button" className="adm-btn is-sm" onClick={() => insertAtCursor('**bold**', '**')}>
              B
            </button>
            <button type="button" className="adm-btn is-sm" onClick={() => insertAtCursor('*italic*', '*')}>
              I
            </button>
            <button type="button" className="adm-btn is-sm" onClick={() => insertAtCursor('\n## Heading\n')}>
              H2
            </button>
            <button type="button" className="adm-btn is-sm" onClick={() => insertAtCursor('\n### Subheading\n')}>
              H3
            </button>
            <button type="button" className="adm-btn is-sm" onClick={() => insertAtCursor('\n> Quote\n')}>
              Quote
            </button>
            <button type="button" className="adm-btn is-sm" onClick={() => insertAtCursor('\n```ts\n// code\n```\n')}>
              Code
            </button>
            <button type="button" className="adm-btn is-sm" onClick={() => insertAtCursor('[label](https://)')}>
              Link
            </button>
            <input
              ref={inlineInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              style={{ display: 'none' }}
              onChange={(e) => handleInlineImageUpload(e.target.files?.[0] || null)}
            />
            <button
              type="button"
              className="adm-btn is-sm"
              disabled={uploadingInline}
              onClick={() => inlineInputRef.current?.click()}
            >
              {uploadingInline ? 'Uploading...' : '+ Insert R2 Image'}
            </button>
          </div>
          <div className="editor-toolbar" role="group" aria-label="Editor view mode">
            <button
              type="button"
              className={`adm-btn is-sm ${editorMode === 'write' ? 'is-primary' : ''}`}
              onClick={() => setEditorMode('write')}
            >
              Write
            </button>
            <button
              type="button"
              className={`adm-btn is-sm ${editorMode === 'split' ? 'is-primary' : ''}`}
              onClick={() => setEditorMode('split')}
            >
              Split
            </button>
            <button
              type="button"
              className={`adm-btn is-sm ${editorMode === 'preview' ? 'is-primary' : ''}`}
              onClick={() => setEditorMode('preview')}
            >
              Preview
            </button>
          </div>
        </div>

        <div className={`editor-split ${editorMode === 'split' ? 'is-split' : ''}`}>
          {editorMode !== 'preview' && (
            <textarea
              ref={textareaRef}
              className="editor-pane-textarea"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your article in Markdown..."
              required
            />
          )}
          {editorMode !== 'write' && (
            <div
              className="editor-pane-preview"
              dangerouslySetInnerHTML={{
                __html: parseMarkdown(content) || '<p>Nothing to preview yet.</p>',
              }}
            />
          )}
        </div>
      </div>

      <div className="slop-panel">
        <div className="admin-section-head" style={{ marginBottom: '0.65rem' }}>
          <div>
            <p className="admin-kicker">STOP-SLOP RUBRIC (1-10)</p>
            <strong style={{ color: 'var(--adm-text)' }}>
              Writing Quality Rating {breakdown ? `— ${breakdown.total_50}/50 (${breakdown.source})` : ''}
            </strong>
          </div>
          <div className="admin-toolbar-row">
            <input
              type="number"
              min="1"
              max="10"
              step="0.1"
              className="adm-input"
              style={{ width: '96px' }}
              value={slopRatingInput}
              onChange={(e) => setSlopRatingInput(e.target.value)}
              placeholder="1-10"
              aria-label="Stop-Slop rating 1 to 10"
            />
            {editPost && (
              <>
                <button
                  type="button"
                  className="adm-btn is-sm"
                  disabled={ratingBusy}
                  onClick={handleRateManual}
                >
                  Save Manual Rating
                </button>
                <button
                  type="button"
                  className="adm-btn is-sm is-primary"
                  disabled={ratingBusy}
                  onClick={handleRateAi}
                >
                  {ratingBusy ? 'Scoring...' : 'Rate with AI'}
                </button>
              </>
            )}
          </div>
        </div>
        {breakdown && (
          <>
            <div className="slop-dims-grid">
              <div className="slop-dim-chip">
                <span>Directness</span>
                <strong>{breakdown.directness}/10</strong>
              </div>
              <div className="slop-dim-chip">
                <span>Rhythm</span>
                <strong>{breakdown.rhythm}/10</strong>
              </div>
              <div className="slop-dim-chip">
                <span>Trust</span>
                <strong>{breakdown.trust}/10</strong>
              </div>
              <div className="slop-dim-chip">
                <span>Authenticity</span>
                <strong>{breakdown.authenticity}/10</strong>
              </div>
              <div className="slop-dim-chip">
                <span>Density</span>
                <strong>{breakdown.density}/10</strong>
              </div>
            </div>
            <p style={{ margin: '0.7rem 0 0', fontSize: '0.82rem', color: 'var(--adm-muted)' }}>
              {breakdown.notes} {breakdown.needs_revision ? '(Below 35/50 threshold — consider tightening prose.)' : ''}
            </p>
          </>
        )}
      </div>
    </form>
  );
}

const COLOR_KEYS: { key: keyof ThemePalette; label: string }[] = [
  { key: 'bg_page', label: 'Page Background' },
  { key: 'bg_card', label: 'Card Surface' },
  { key: 'bg_surface', label: 'Recessed Surface' },
  { key: 'border_subtle', label: 'Subtle Border' },
  { key: 'text_primary', label: 'Primary Heading' },
  { key: 'text_body', label: 'Prose Body' },
  { key: 'text_muted', label: 'Muted Metadata' },
  { key: 'accent', label: 'Accent Color' },
];

function ThemesTab({
  onAssigned,
}: {
  onAssigned: (activeSlug: string) => void;
}) {
  const [themes, setThemes] = useState<ThemeRecord[]>([]);
  const [activeSlug, setActiveSlug] = useState('editorial-terminal');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ThemeRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [darkPalette, setDarkPalette] = useState<ThemePalette | null>(null);
  const [lightPalette, setLightPalette] = useState<ThemePalette | null>(null);
  const [customCss, setCustomCss] = useState('');
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.getThemes();
      setThemes(data.themes);
      setActiveSlug(data.active_theme_slug);
      onAssigned(data.active_theme_slug);
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load themes' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const startCreate = () => {
    const base = themes.find((t) => t.slug === 'editorial-terminal') || themes[0];
    if (!base) return;
    setEditing(null);
    setCreating(true);
    setName('');
    setSlug('');
    setDescription('');
    setDarkPalette({ ...base.tokens.dark });
    setLightPalette({ ...base.tokens.light });
    setCustomCss('');
    setBanner(null);
  };

  const startEdit = (t: ThemeRecord) => {
    setCreating(false);
    setEditing(t);
    setName(t.name);
    setSlug(t.slug);
    setDescription(t.description);
    setDarkPalette({ ...t.tokens.dark });
    setLightPalette({ ...t.tokens.light });
    setCustomCss(t.tokens.custom_css || '');
    setBanner(null);
  };

  const handleAssign = async (targetSlug: string) => {
    setBanner(null);
    try {
      const res = await api.assignTheme(targetSlug);
      setActiveSlug(res.active_theme_slug);
      onAssigned(res.active_theme_slug);
      setBanner({ type: 'success', text: `Assigned "${res.theme.name}" as the active blog theme.` });
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Failed to assign theme' });
    }
  };

  const handleDelete = async (targetSlug: string) => {
    if (!confirm(`Delete theme "${targetSlug}"?`)) return;
    setBanner(null);
    try {
      await api.deleteTheme(targetSlug);
      setBanner({ type: 'success', text: `Deleted theme "${targetSlug}".` });
      if (editing?.slug === targetSlug) setEditing(null);
      await load();
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Failed to delete theme' });
    }
  };

  const handleSaveTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!darkPalette || !lightPalette) return;
    setSaving(true);
    setBanner(null);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        description: description.trim(),
        light: lightPalette,
        dark: darkPalette,
        custom_css: customCss,
      };
      if (editing) {
        await api.updateTheme(editing.slug, payload);
        setBanner({ type: 'success', text: `Updated theme "${name}".` });
      } else {
        await api.createTheme(payload);
        setBanner({ type: 'success', text: `Created theme "${name}".` });
      }
      setCreating(false);
      setEditing(null);
      await load();
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Failed to save theme' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="admin-panel">
        <div className="admin-section-head">
          <div>
            <p className="admin-kicker">THEME SELECTOR // D1 + MCP</p>
            <h2>Blog Themes</h2>
          </div>
          <div className="admin-toolbar-row">
            <span className="admin-badge is-accent">Active: {activeSlug}</span>
            <button type="button" className="adm-btn is-primary" onClick={startCreate}>
              + Create Theme
            </button>
          </div>
        </div>

        {banner && (
          <div className={`adm-banner ${banner.type === 'error' ? 'is-error' : 'is-success'}`}>
            {banner.text}
          </div>
        )}

        {loading ? (
          <p>Loading themes...</p>
        ) : (
          <div className="theme-cards-grid">
            {themes.map((t) => {
              const isActive = t.slug === activeSlug;
              return (
                <div key={t.slug} className={`theme-card ${isActive ? 'is-active' : ''}`}>
                  <div>
                    <div className="admin-section-head" style={{ marginBottom: '0.5rem' }}>
                      <strong style={{ color: 'var(--adm-text)', fontFamily: 'var(--adm-serif)', fontSize: '1.2rem' }}>
                        {t.name}
                      </strong>
                      <div className="admin-toolbar-row">
                        {t.is_default && <span className="admin-badge">Default</span>}
                        {isActive && <span className="admin-badge is-accent">Assigned</span>}
                      </div>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--adm-muted)' }}>
                      {t.description || t.slug}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div className="theme-swatches" title="Dark & Light swatches">
                      <span className="swatch-dot" style={{ background: t.tokens.dark.bg_page }} />
                      <span className="swatch-dot" style={{ background: t.tokens.dark.bg_card }} />
                      <span className="swatch-dot" style={{ background: t.tokens.dark.accent }} />
                      <span className="swatch-dot" style={{ background: t.tokens.light.bg_page }} />
                      <span className="swatch-dot" style={{ background: t.tokens.light.accent }} />
                    </div>
                    <div className="admin-toolbar-row">
                      <button
                        type="button"
                        className={`adm-btn is-sm ${isActive ? '' : 'is-primary'}`}
                        disabled={isActive}
                        onClick={() => handleAssign(t.slug)}
                      >
                        {isActive ? 'Active' : 'Assign to Blog'}
                      </button>
                      <button type="button" className="adm-btn is-sm" onClick={() => startEdit(t)}>
                        Edit
                      </button>
                      {!t.is_default && !isActive && (
                        <button
                          type="button"
                          className="adm-btn is-sm is-danger"
                          onClick={() => handleDelete(t.slug)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {(creating || editing) && darkPalette && lightPalette && (
        <form onSubmit={handleSaveTheme} className="admin-panel">
          <div className="admin-section-head">
            <div>
              <p className="admin-kicker">{editing ? `EDIT THEME // ${editing.slug}` : 'CREATE THEME'}</p>
              <h2>{editing ? `Edit ${editing.name}` : 'Create Custom Theme'}</h2>
            </div>
            <div className="admin-toolbar-row">
              <button
                type="button"
                className="adm-btn"
                onClick={() => {
                  setCreating(false);
                  setEditing(null);
                }}
              >
                Cancel
              </button>
              <button type="submit" className="adm-btn is-primary" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Update Theme' : 'Create Theme'}
              </button>
            </div>
          </div>

          <div className="adm-grid-3" style={{ marginBottom: '1rem' }}>
            <div className="adm-field">
              <label htmlFor="th-name">Theme Name *</label>
              <input
                id="th-name"
                className="adm-input"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (creating) setSlug(generateSlug(e.target.value));
                }}
                required
              />
            </div>
            <div className="adm-field">
              <label htmlFor="th-slug">Slug *</label>
              <input
                id="th-slug"
                className="adm-input"
                value={slug}
                disabled={Boolean(editing)}
                onChange={(e) => setSlug(e.target.value)}
                required
              />
            </div>
            <div className="adm-field">
              <label htmlFor="th-desc">Description</label>
              <input
                id="th-desc"
                className="adm-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="adm-grid-2" style={{ marginBottom: '1rem' }}>
            <div className="slop-panel">
              <p className="admin-kicker" style={{ marginBottom: '0.75rem' }}>DARK PALETTE</p>
              <div className="adm-grid-2">
                {COLOR_KEYS.map(({ key, label }) => (
                  <div key={key} className="adm-field">
                    <label>{label}</label>
                    <div className="color-input-row">
                      <input
                        type="color"
                        className="color-picker-native"
                        value={/^#[0-9a-fA-F]{6}$/.test(darkPalette[key]) ? darkPalette[key] : '#111214'}
                        onChange={(e) => setDarkPalette({ ...darkPalette, [key]: e.target.value })}
                      />
                      <input
                        className="adm-input"
                        value={darkPalette[key]}
                        onChange={(e) => setDarkPalette({ ...darkPalette, [key]: e.target.value })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="slop-panel">
              <p className="admin-kicker" style={{ marginBottom: '0.75rem' }}>LIGHT PALETTE</p>
              <div className="adm-grid-2">
                {COLOR_KEYS.map(({ key, label }) => (
                  <div key={key} className="adm-field">
                    <label>{label}</label>
                    <div className="color-input-row">
                      <input
                        type="color"
                        className="color-picker-native"
                        value={/^#[0-9a-fA-F]{6}$/.test(lightPalette[key]) ? lightPalette[key] : '#F3F1EB'}
                        onChange={(e) => setLightPalette({ ...lightPalette, [key]: e.target.value })}
                      />
                      <input
                        className="adm-input"
                        value={lightPalette[key]}
                        onChange={(e) => setLightPalette({ ...lightPalette, [key]: e.target.value })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="adm-field">
            <label htmlFor="th-css">Custom CSS Overrides (optional)</label>
            <textarea
              id="th-css"
              className="adm-textarea is-mono"
              rows={4}
              value={customCss}
              onChange={(e) => setCustomCss(e.target.value)}
              placeholder=".masthead-tagline { letter-spacing: -0.01em; }"
            />
          </div>
        </form>
      )}
    </div>
  );
}

function SiteConfigTab({
  themes,
  onSaved,
}: {
  themes: ThemeRecord[];
  onSaved: (cfg: SiteConfig) => void;
}) {
  const [cfg, setCfg] = useState<SiteConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    api
      .getSiteConfig()
      .then((res) => setCfg(res.config))
      .catch((err) =>
        setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load config' }),
      );
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfg) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await api.updateSiteConfig(cfg);
      setCfg(res.config);
      onSaved(res.config);
      setBanner({ type: 'success', text: 'SiteConfig saved to D1.' });
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Failed to update SiteConfig' });
    } finally {
      setSaving(false);
    }
  };

  if (!cfg) return <div className="admin-panel">Loading SiteConfig...</div>;

  return (
    <form onSubmit={handleSave} className="admin-panel">
      <div className="admin-section-head">
        <div>
          <p className="admin-kicker">D1 SITE CONFIGURATION</p>
          <h2>SiteConfig Options</h2>
        </div>
        <button type="submit" className="adm-btn is-primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save SiteConfig'}
        </button>
      </div>

      {banner && (
        <div className={`adm-banner ${banner.type === 'error' ? 'is-error' : 'is-success'}`}>
          {banner.text}
        </div>
      )}

      <div className="adm-grid-2" style={{ marginBottom: '1rem' }}>
        <div className="adm-field">
          <label htmlFor="cfg-name">Site Name</label>
          <input
            id="cfg-name"
            className="adm-input"
            value={cfg.site_name}
            onChange={(e) => setCfg({ ...cfg, site_name: e.target.value })}
            required
          />
        </div>
        <div className="adm-field">
          <label htmlFor="cfg-author">Default Author</label>
          <input
            id="cfg-author"
            className="adm-input"
            value={cfg.default_author}
            onChange={(e) => setCfg({ ...cfg, default_author: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="adm-field" style={{ marginBottom: '1rem' }}>
        <label htmlFor="cfg-tagline">Masthead Tagline</label>
        <input
          id="cfg-tagline"
          className="adm-input"
          value={cfg.tagline}
          onChange={(e) => setCfg({ ...cfg, tagline: e.target.value })}
          required
        />
      </div>

      <div className="adm-field" style={{ marginBottom: '1rem' }}>
        <label htmlFor="cfg-subtitle">Masthead Subtitle</label>
        <input
          id="cfg-subtitle"
          className="adm-input"
          value={cfg.subtitle}
          onChange={(e) => setCfg({ ...cfg, subtitle: e.target.value })}
          required
        />
      </div>

      <div className="adm-field" style={{ marginBottom: '1rem' }}>
        <label htmlFor="cfg-desc">SEO &amp; RSS Description</label>
        <input
          id="cfg-desc"
          className="adm-input"
          value={cfg.description}
          onChange={(e) => setCfg({ ...cfg, description: e.target.value })}
          required
        />
      </div>

      <div className="adm-grid-3" style={{ marginBottom: '1rem' }}>
        <div className="adm-field">
          <label htmlFor="cfg-mastodon-url">Mastodon Profile URL</label>
          <input
            id="cfg-mastodon-url"
            className="adm-input"
            value={cfg.mastodon_url}
            onChange={(e) => setCfg({ ...cfg, mastodon_url: e.target.value })}
            required
          />
        </div>
        <div className="adm-field">
          <label htmlFor="cfg-mastodon-handle">Fediverse Creator Handle</label>
          <input
            id="cfg-mastodon-handle"
            className="adm-input"
            value={cfg.mastodon_handle}
            onChange={(e) => setCfg({ ...cfg, mastodon_handle: e.target.value })}
            required
          />
        </div>
        <div className="adm-field">
          <label htmlFor="cfg-website">Personal Website URL</label>
          <input
            id="cfg-website"
            className="adm-input"
            value={cfg.website_url}
            onChange={(e) => setCfg({ ...cfg, website_url: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="adm-grid-3">
        <div className="adm-field">
          <label htmlFor="cfg-ppp">Posts Per Page (5-50)</label>
          <input
            id="cfg-ppp"
            type="number"
            min={5}
            max={50}
            className="adm-input"
            value={cfg.posts_per_page}
            onChange={(e) => setCfg({ ...cfg, posts_per_page: Number(e.target.value) || 20 })}
          />
        </div>
        <div className="adm-field">
          <label htmlFor="cfg-mode">Default Color Mode</label>
          <select
            id="cfg-mode"
            className="adm-select"
            value={cfg.default_color_mode}
            onChange={(e) =>
              setCfg({ ...cfg, default_color_mode: e.target.value === 'light' ? 'light' : 'dark' })
            }
          >
            <option value="dark">Dark Mode (Default)</option>
            <option value="light">Light Mode</option>
          </select>
        </div>
        <div className="adm-field">
          <label htmlFor="cfg-theme">Active Theme</label>
          <select
            id="cfg-theme"
            className="adm-select"
            value={cfg.active_theme_slug}
            onChange={(e) => setCfg({ ...cfg, active_theme_slug: e.target.value })}
          >
            {themes.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name} ({t.slug})
              </option>
            ))}
          </select>
        </div>
      </div>
    </form>
  );
}

function ToolsAndMcpTab({ onImported }: { onImported: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleImport = async () => {
    if (!file) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await adminAuthApi.importCSV(file);
      setBanner({
        type: 'success',
        text: `Imported ${res.stats.processed} of ${res.stats.total} posts.`,
      });
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      onImported();
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'CSV import failed' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="admin-panel">
        <div className="admin-section-head">
          <div>
            <p className="admin-kicker">BULK DATA</p>
            <h2>CSV Import &amp; Export</h2>
          </div>
          <a href={api.getExportUrl()} download="posts-export.csv" className="adm-btn">
            Download CSV Export
          </a>
        </div>
        {banner && (
          <div className={`adm-banner ${banner.type === 'error' ? 'is-error' : 'is-success'}`}>
            {banner.text}
          </div>
        )}
        <div className="admin-toolbar-row">
          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            className="adm-input"
            style={{ maxWidth: '340px' }}
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
          <button type="button" className="adm-btn is-primary" disabled={!file || busy} onClick={handleImport}>
            {busy ? 'Importing...' : 'Import CSV'}
          </button>
        </div>
      </div>

      <div className="admin-panel">
        <p className="admin-kicker">MODEL CONTEXT PROTOCOL</p>
        <h2 style={{ margin: '0.35rem 0 0.5rem', fontFamily: 'var(--adm-serif)', color: 'var(--adm-text)' }}>
          MCP Server Endpoint
        </h2>
        <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--adm-muted)' }}>
          Connect any MCP client over Streamable HTTP JSON-RPC 2.0 to create, update, and assign themes, configure SiteConfig, and evaluate posts with stop-slop.
        </p>
        <pre className="mcp-pre">{`Endpoint: ${window.location.origin}/mcp
Auth:     Authorization: Bearer <BLOG_API_TOKEN>
Tools:    list_themes, create_theme, update_theme, assign_theme,
          get_site_config, update_site_config, list_posts, rate_post`}</pre>
      </div>
    </div>
  );
}

function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<AdminTab>('posts');
  const [posts, setPosts] = useState<Post[]>([]);
  const [themes, setThemes] = useState<ThemeRecord[]>([]);
  const [activeThemeSlug, setActiveThemeSlug] = useState('editorial-terminal');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [editPost, setEditPost] = useState<Post | null>(null);
  const [ratingSlug, setRatingSlug] = useState<string | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [postRes, themeRes] = await Promise.all([api.getPosts(1, 100), api.getThemes()]);
      setPosts(postRes.posts);
      setThemes(themeRes.themes);
      setActiveThemeSlug(themeRes.active_theme_slug);
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load data' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      const isDraft = Boolean(p.draft);
      if (statusFilter === 'published' && isDraft) return false;
      if (statusFilter === 'draft' && !isDraft) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.tags || '').toLowerCase().includes(q)
      );
    });
  }, [posts, search, statusFilter]);

  const unratedCount = useMemo(
    () => posts.filter((p) => p.slop_rating === null || p.slop_rating === undefined).length,
    [posts],
  );

  const handleQuickRate = async (slug: string) => {
    setRatingSlug(slug);
    setBanner(null);
    try {
      const updated = await api.ratePost(slug, { mode: 'ai' });
      setPosts((prev) => prev.map((p) => (p.slug === slug ? updated : p)));
      setBanner({ type: 'success', text: `Rated "${updated.title}": ${formatRating(updated.slop_rating)}` });
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Rating failed' });
    } finally {
      setRatingSlug(null);
    }
  };

  const handleBatchRate = async () => {
    setBatchBusy(true);
    setBanner(null);
    try {
      let totalRated = 0;
      let remaining = unratedCount;
      for (let round = 0; round < 10; round++) {
        const res = await api.rateAllPosts(15, false);
        totalRated += res.rated;
        remaining = res.remaining;
        if (res.rated === 0 || res.remaining === 0) break;
      }
      await loadData();
      setBanner({
        type: 'success',
        text: `Batch stop-slop scoring finished: ${totalRated} post(s) rated (${remaining} remaining).`,
      });
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Batch rating failed' });
    } finally {
      setBatchBusy(false);
    }
  };

  const handleDeletePost = async (slug: string) => {
    if (!confirm(`Delete post "${slug}"?`)) return;
    try {
      await api.deletePost(slug);
      setPosts((prev) => prev.filter((p) => p.slug !== slug));
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Delete failed' });
    }
  };

  const handleLogout = async () => {
    await adminAuthApi.logout();
    onLogout();
  };

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <div className="admin-brand-row">
            <h1 className="admin-brand">ManiG Blog</h1>
            <span className="admin-badge is-accent">Admin</span>
            <span className="admin-badge">Theme: {activeThemeSlug}</span>
          </div>
          <div className="admin-top-actions">
            <a href="/" className="adm-btn is-sm">
              View Blog &rarr;
            </a>
            <button type="button" className="adm-btn is-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <nav className="admin-tabs-bar" aria-label="Admin sections">
        <div className="admin-tabs-inner">
          <button
            type="button"
            className={`admin-tab-btn ${tab === 'posts' ? 'is-active' : ''}`}
            onClick={() => {
              setTab('posts');
              setEditPost(null);
            }}
          >
            Posts ({posts.length})
          </button>
          <button
            type="button"
            className={`admin-tab-btn ${tab === 'editor' ? 'is-active' : ''}`}
            onClick={() => {
              setTab('editor');
              if (tab !== 'editor') setEditPost(null);
            }}
          >
            {editPost ? 'Edit Article' : '+ New Article'}
          </button>
          <button
            type="button"
            className={`admin-tab-btn ${tab === 'themes' ? 'is-active' : ''}`}
            onClick={() => setTab('themes')}
          >
            Themes ({themes.length})
          </button>
          <button
            type="button"
            className={`admin-tab-btn ${tab === 'config' ? 'is-active' : ''}`}
            onClick={() => setTab('config')}
          >
            SiteConfig
          </button>
          <button
            type="button"
            className={`admin-tab-btn ${tab === 'tools' ? 'is-active' : ''}`}
            onClick={() => setTab('tools')}
          >
            Tools &amp; MCP
          </button>
        </div>
      </nav>

      <main className="admin-main">
        {tab === 'posts' && (
          <div className="admin-panel">
            <div className="admin-section-head">
              <div>
                <p className="admin-kicker">CONTENT &amp; STOP-SLOP QUALITY</p>
                <h2>Manage Posts</h2>
              </div>
              <div className="admin-toolbar-row">
                <input
                  className="adm-input"
                  style={{ width: '220px' }}
                  type="search"
                  placeholder="Filter title, slug, tag..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  className="adm-select"
                  style={{ width: '140px' }}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
                >
                  <option value="all">All Status</option>
                  <option value="published">Published</option>
                  <option value="draft">Drafts</option>
                </select>
                {unratedCount > 0 && (
                  <button
                    type="button"
                    className="adm-btn is-primary"
                    disabled={batchBusy}
                    onClick={handleBatchRate}
                  >
                    {batchBusy ? 'Scoring...' : `AI Rate Unrated (${unratedCount})`}
                  </button>
                )}
                <button type="button" className="adm-btn" onClick={loadData} disabled={loading}>
                  {loading ? 'Loading...' : 'Refresh'}
                </button>
                <button
                  type="button"
                  className="adm-btn is-primary"
                  onClick={() => {
                    setEditPost(null);
                    setTab('editor');
                  }}
                >
                  + New Post
                </button>
              </div>
            </div>

            {banner && (
              <div className={`adm-banner ${banner.type === 'error' ? 'is-error' : 'is-success'}`}>
                {banner.text}
              </div>
            )}

            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Article</th>
                    <th>Status</th>
                    <th>Stop-Slop</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPosts.map((post) => {
                    const rating = post.slop_rating;
                    const ratingClass =
                      rating === null || rating === undefined
                        ? ''
                        : rating >= 7
                          ? 'is-accent'
                          : 'is-danger';
                    const tooltip = post.slop_breakdown
                      ? `D:${post.slop_breakdown.directness} R:${post.slop_breakdown.rhythm} T:${post.slop_breakdown.trust} A:${post.slop_breakdown.authenticity} Den:${post.slop_breakdown.density} (${post.slop_breakdown.notes})`
                      : 'Not evaluated yet';
                    return (
                      <tr key={post.id}>
                        <td>
                          <a
                            className="adm-post-link"
                            href={`/${post.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {post.title}
                          </a>
                          <span className="adm-post-slug">/{post.slug}</span>
                        </td>
                        <td>
                          <span className={`admin-badge ${post.draft ? '' : 'is-success'}`}>
                            {post.draft ? 'Draft' : 'Published'}
                          </span>
                        </td>
                        <td>
                          <span className={`admin-badge ${ratingClass}`} title={tooltip}>
                            {formatRating(rating)}
                          </span>
                        </td>
                        <td>{post.category || '—'}</td>
                        <td>{new Date(post.published_at || post.created_at).toLocaleDateString()}</td>
                        <td>
                          <div className="admin-toolbar-row">
                            <button
                              type="button"
                              className="adm-btn is-sm"
                              disabled={ratingSlug === post.slug}
                              onClick={() => handleQuickRate(post.slug)}
                            >
                              {ratingSlug === post.slug ? '...' : 'Rate AI'}
                            </button>
                            <button
                              type="button"
                              className="adm-btn is-sm"
                              onClick={() => {
                                setEditPost(post);
                                setTab('editor');
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="adm-btn is-sm is-danger"
                              onClick={() => handleDeletePost(post.slug)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!loading && filteredPosts.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: 'var(--adm-muted)' }}>
                        No posts match this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'editor' && (
          <PostEditorTab
            editPost={editPost}
            onSaved={(saved) => {
              setEditPost(saved);
              loadData();
            }}
            onCancel={() => {
              setEditPost(null);
              setTab('posts');
            }}
          />
        )}

        {tab === 'themes' && (
          <ThemesTab onAssigned={(slug) => setActiveThemeSlug(slug)} />
        )}

        {tab === 'config' && (
          <SiteConfigTab
            themes={themes}
            onSaved={(cfg) => setActiveThemeSlug(cfg.active_theme_slug)}
          />
        )}

        {tab === 'tools' && <ToolsAndMcpTab onImported={loadData} />}
      </main>
    </div>
  );
}

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    adminAuthApi.verify().then(setAuthenticated);
  }, []);

  if (authenticated === null) {
    return (
      <div className="admin-loading-screen">
        <p className="admin-kicker">CHECKING SESSION...</p>
      </div>
    );
  }

  if (!authenticated) {
    return <LoginForm onLogin={() => setAuthenticated(true)} />;
  }

  return <AdminDashboard onLogout={() => setAuthenticated(false)} />;
}
