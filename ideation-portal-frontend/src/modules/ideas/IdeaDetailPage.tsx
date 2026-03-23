import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ideaService, IdeaDetail } from '../../services/idea-service';
import { commentService, Comment } from '../../services/comment-service';
import { useAuthStore } from '../../store/auth-store';

export default function IdeaDetailPage(): React.ReactElement {
  const { ideaId } = useParams<{ ideaId: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const [idea, setIdea] = useState<IdeaDetail | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ideaId) return;
    Promise.all([ideaService.getIdea(ideaId), commentService.listComments(ideaId)])
      .then(([i, c]) => { setIdea(i); setComments(c); })
      .catch(() => setError('Failed to load idea.'))
      .finally(() => setIsLoading(false));
  }, [ideaId]);

  async function handlePostComment(e: React.FormEvent) {
    e.preventDefault();
    if (!ideaId || !newComment.trim()) return;
    setIsPosting(true);
    try {
      const comment = await commentService.createComment(ideaId, newComment.trim());
      setComments((prev) => [...prev, comment]);
      setNewComment('');
    } catch {
      setError('Failed to post comment.');
    } finally {
      setIsPosting(false);
    }
  }

  async function handleDeleteComment(commentId: string) {
    if (!ideaId) return;
    try {
      await commentService.deleteComment(ideaId, commentId);
      setComments((prev) => prev.filter((c) => c.commentId !== commentId));
    } catch {
      setError('Failed to delete comment.');
    }
  }

  if (isLoading) return <main style={{ padding: '2rem' }}><p aria-live="polite">Loading…</p></main>;
  if (error || !idea) return <main style={{ padding: '2rem' }}><p role="alert" style={{ color: '#dc2626' }}>{error ?? 'Idea not found.'}</p></main>;

  const isOwner = user?.userId === idea.authorId;
  const isCoAuthor = idea.coAuthorIds?.includes(user?.userId ?? '');
  const canEdit = (isOwner || isCoAuthor) && idea.status === 'draft';
  const canComment = idea.status !== 'draft';

  return (
    <main style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', padding: 0, marginBottom: '0.5rem' }}>← Back</button>
          <h1 style={{ margin: 0 }}>{idea.title}</h1>
          <p style={{ color: '#6b7280', margin: '0.5rem 0 0' }}>
            {idea.authorName} · {idea.department} · {idea.submittedAt ? new Date(idea.submittedAt).toLocaleDateString() : 'Draft'}
          </p>
        </div>
        <span style={{ padding: '0.3rem 0.8rem', borderRadius: '9999px', background: '#dbeafe', color: '#1d4ed8', fontSize: '0.875rem', whiteSpace: 'nowrap' }}>
          {idea.status}
        </span>
      </div>

      {canEdit && (
        <button onClick={() => navigate(`/ideas/${idea.ideaId}/edit`)}
          style={{ marginBottom: '1.5rem', padding: '0.5rem 1.25rem', border: '1px solid #2563eb', color: '#2563eb', background: '#fff', borderRadius: '4px', cursor: 'pointer' }}>
          Edit Draft
        </button>
      )}

      {/* Body */}
      <section aria-label="Idea details">
        <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Description</h2>
        <p style={{ whiteSpace: 'pre-wrap' }}>{idea.description}</p>

        <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Expected Impact</h2>
        <p>{idea.expectedImpact}</p>

        {idea.resourcesNeeded && (<><h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Resources Needed</h2><p>{idea.resourcesNeeded}</p></>)}
        {idea.timeline && (<><h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Timeline</h2><p>{idea.timeline}</p></>)}

        {idea.coAuthorIds && idea.coAuthorIds.length > 0 && (
          <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>Co-authors: {idea.coAuthorIds.join(', ')}</p>
        )}

        {idea.attachments.length > 0 && (
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Attachments</h2>
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {idea.attachments.map((f) => (
                <li key={f.fileId} style={{ fontSize: '0.875rem', padding: '0.25rem 0' }}>📎 {f.filename}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Comments */}
      {canComment && (
        <section aria-label="Comments" style={{ marginTop: '2rem', borderTop: '1px solid #e5e7eb', paddingTop: '1.5rem' }}>
          <h2>Comments ({comments.length})</h2>

          <ul style={{ listStyle: 'none', padding: 0 }}>
            {comments.map((c) => (
              <li key={c.commentId} style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: '1rem', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 500 }}>{c.authorName}</span>
                  <span style={{ color: '#9ca3af', fontSize: '0.8rem' }}>{new Date(c.createdAt).toLocaleString()}</span>
                </div>
                <p style={{ margin: '0.5rem 0 0', whiteSpace: 'pre-wrap' }}>{c.content}</p>
                {(c.authorId === user?.userId || user?.role === 'admin') && (
                  <button onClick={() => handleDeleteComment(c.commentId)}
                    aria-label={`Delete comment by ${c.authorName}`}
                    style={{ marginTop: '0.5rem', background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '0.8rem', padding: 0 }}>
                    Delete
                  </button>
                )}
              </li>
            ))}
          </ul>

          <form onSubmit={handlePostComment}>
            <label htmlFor="new-comment" style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>Add a comment</label>
            <textarea id="new-comment" value={newComment} onChange={(e) => setNewComment(e.target.value)}
              maxLength={1000} rows={3} required
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', boxSizing: 'border-box', resize: 'vertical' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
              <span aria-live="polite" style={{ fontSize: '0.75rem', color: '#6b7280' }}>{newComment.length}/1000</span>
              <button type="submit" disabled={!newComment.trim() || isPosting}
                style={{ padding: '0.5rem 1.25rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                {isPosting ? 'Posting…' : 'Post Comment'}
              </button>
            </div>
          </form>
        </section>
      )}
    </main>
  );
}
