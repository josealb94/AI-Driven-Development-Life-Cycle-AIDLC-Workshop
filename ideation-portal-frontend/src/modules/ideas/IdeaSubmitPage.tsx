import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ideaService, CreateIdeaInput } from '../../services/idea-service';
import { useFileUpload, UploadedFile } from '../../hooks/useFileUpload';

const MAX_CHARS = { title: 200, description: 5000, expectedImpact: 500, resourcesNeeded: 500, timeline: 200 };

export default function IdeaSubmitPage(): React.ReactElement {
  const navigate = useNavigate();
  const { ideaId: paramIdeaId } = useParams<{ ideaId?: string }>();

  const [ideaId, setIdeaId] = useState<string | null>(paramIdeaId ?? null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [expectedImpact, setExpectedImpact] = useState('');
  const [resourcesNeeded, setResourcesNeeded] = useState('');
  const [timeline, setTimeline] = useState('');
  const [attachments, setAttachments] = useState<UploadedFile[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { uploadFile, isUploading, uploadError } = useFileUpload(ideaId);

  // Load existing draft
  useEffect(() => {
    if (!paramIdeaId) return;
    ideaService.getIdea(paramIdeaId).then((idea) => {
      setTitle(idea.title);
      setDescription(idea.description);
      setCategoryId(idea.categoryId);
      setExpectedImpact(idea.expectedImpact);
      setResourcesNeeded(idea.resourcesNeeded ?? '');
      setTimeline(idea.timeline ?? '');
      setAttachments(idea.attachments ?? []);
    }).catch(() => setError('Failed to load draft.'));
  }, [paramIdeaId]);

  async function saveDraft() {
    setIsSaving(true);
    setError(null);
    try {
      const input: CreateIdeaInput = { title, description, categoryId, expectedImpact, resourcesNeeded: resourcesNeeded || undefined, timeline: timeline || undefined };
      if (!ideaId) {
        const idea = await ideaService.createIdea(input);
        setIdeaId(idea.ideaId);
        navigate(`/ideas/${idea.ideaId}/edit`, { replace: true });
      } else {
        await ideaService.updateIdea(ideaId, input);
      }
      setSavedMsg('Draft saved.');
      setTimeout(() => setSavedMsg(null), 3000);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to save draft.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ideaId) { await saveDraft(); }
    const uploaded = await uploadFile(file);
    if (uploaded) setAttachments((prev) => [...prev, uploaded]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleSubmit() {
    if (!ideaId) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await ideaService.submitIdea(ideaId);
      navigate(`/ideas/${ideaId}`);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Submission failed.');
    } finally {
      setIsSubmitting(false);
      setShowConfirm(false);
    }
  }

  const canSubmit = title && description && categoryId && expectedImpact;

  function field(id: string, label: string, value: string, set: (v: string) => void, required: boolean, maxKey: keyof typeof MAX_CHARS, multiline = false) {
    const max = MAX_CHARS[maxKey];
    return (
      <div style={{ marginBottom: '1.25rem' }}>
        <label htmlFor={id} style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>
          {label} {required && <span aria-hidden="true" style={{ color: '#dc2626' }}>*</span>}
        </label>
        {multiline ? (
          <textarea id={id} value={value} onChange={(e) => set(e.target.value)} required={required}
            aria-required={required} maxLength={max} rows={4}
            style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', boxSizing: 'border-box', resize: 'vertical' }} />
        ) : (
          <input id={id} type="text" value={value} onChange={(e) => set(e.target.value)} required={required}
            aria-required={required} maxLength={max}
            style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', boxSizing: 'border-box' }} />
        )}
        <div aria-live="polite" style={{ fontSize: '0.75rem', color: '#6b7280', textAlign: 'right' }}>{value.length}/{max}</div>
      </div>
    );
  }

  return (
    <main style={{ padding: '2rem', maxWidth: '720px', margin: '0 auto' }}>
      <h1>{ideaId ? 'Edit Draft' : 'Submit an Idea'}</h1>

      {error && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem', padding: '0.75rem', background: '#fef2f2', borderRadius: '4px' }}>{error}</div>}
      {savedMsg && <div role="status" style={{ color: '#16a34a', marginBottom: '1rem' }}>{savedMsg}</div>}
      {uploadError && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem' }}>{uploadError}</div>}

      <form onSubmit={(e) => e.preventDefault()}>
        {field('title', 'Title', title, setTitle, true, 'title')}
        {field('description', 'Description', description, setDescription, true, 'description', true)}
        {field('expectedImpact', 'Expected Impact', expectedImpact, setExpectedImpact, true, 'expectedImpact', true)}
        {field('resourcesNeeded', 'Resources Needed', resourcesNeeded, setResourcesNeeded, false, 'resourcesNeeded', true)}
        {field('timeline', 'Implementation Timeline', timeline, setTimeline, false, 'timeline')}

        {/* Category — placeholder until categories API is wired */}
        <div style={{ marginBottom: '1.25rem' }}>
          <label htmlFor="categoryId" style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>
            Category <span aria-hidden="true" style={{ color: '#dc2626' }}>*</span>
          </label>
          <input id="categoryId" type="text" placeholder="Category ID" value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)} required aria-required="true"
            style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', boxSizing: 'border-box' }} />
        </div>

        {/* Attachments */}
        <div style={{ marginBottom: '1.25rem' }}>
          <p style={{ fontWeight: 500, marginBottom: '0.5rem' }}>Attachments (max 5, 10MB each)</p>
          {attachments.length > 0 && (
            <ul style={{ listStyle: 'none', padding: 0, marginBottom: '0.5rem' }}>
              {attachments.map((f) => (
                <li key={f.fileId} style={{ fontSize: '0.875rem', color: '#374151', padding: '0.25rem 0' }}>📎 {f.filename}</li>
              ))}
            </ul>
          )}
          {attachments.length < 5 && (
            <>
              <input ref={fileInputRef} type="file" id="file-upload" onChange={handleFileChange} disabled={isUploading}
                accept=".pdf,.jpg,.jpeg,.png,.gif,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                style={{ display: 'none' }} />
              <label htmlFor="file-upload"
                style={{ display: 'inline-block', padding: '0.4rem 1rem', border: '1px solid #d1d5db', borderRadius: '4px', cursor: isUploading ? 'not-allowed' : 'pointer', background: '#f9fafb' }}>
                {isUploading ? 'Uploading…' : '+ Add File'}
              </label>
            </>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
          <button type="button" onClick={saveDraft} disabled={isSaving}
            style={{ padding: '0.6rem 1.5rem', border: '1px solid #d1d5db', borderRadius: '4px', background: '#fff', cursor: isSaving ? 'not-allowed' : 'pointer' }}>
            {isSaving ? 'Saving…' : 'Save Draft'}
          </button>
          <button type="button" onClick={() => setShowConfirm(true)} disabled={!canSubmit || isSubmitting}
            style={{ padding: '0.6rem 1.5rem', background: canSubmit ? '#2563eb' : '#93c5fd', color: '#fff', border: 'none', borderRadius: '4px', cursor: canSubmit ? 'pointer' : 'not-allowed' }}>
            Submit Idea
          </button>
        </div>
      </form>

      {/* Submit confirmation dialog */}
      {showConfirm && (
        <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-submit-title"
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ background: '#fff', borderRadius: '8px', padding: '2rem', maxWidth: '420px', width: '100%' }}>
            <h2 id="confirm-submit-title" style={{ marginTop: 0 }}>Submit Idea?</h2>
            <p>Once submitted, your idea cannot be edited. Are you sure you want to continue?</p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowConfirm(false)}
                style={{ padding: '0.5rem 1.25rem', border: '1px solid #d1d5db', borderRadius: '4px', background: '#fff', cursor: 'pointer' }}>
                Cancel
              </button>
              <button onClick={handleSubmit} disabled={isSubmitting}
                style={{ padding: '0.5rem 1.25rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                {isSubmitting ? 'Submitting…' : 'Yes, Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
