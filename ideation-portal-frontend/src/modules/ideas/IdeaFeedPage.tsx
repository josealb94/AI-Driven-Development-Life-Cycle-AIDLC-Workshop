import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ideaService, IdeaSummary } from '../../services/idea-service';
import { useAuthStore } from '../../store/auth-store';

const LIMIT = 20;

export default function IdeaFeedPage(): React.ReactElement {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [ideas, setIdeas] = useState<IdeaSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await ideaService.listIdeas({
        page,
        limit: LIMIT,
        categoryId: categoryFilter || undefined,
        department: departmentFilter || undefined,
      });
      setIdeas(res.items);
      setTotal(res.total);
    } catch {
      setError('Failed to load ideas.');
    } finally {
      setIsLoading(false);
    }
  }, [page, categoryFilter, departmentFilter]);

  useEffect(() => { load(); }, [load]);

  function handleFilterChange(setter: (v: string) => void) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setter(e.target.value);
      setPage(1);
    };
  }

  return (
    <main style={{ padding: '2rem', maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ margin: 0 }}>Ideas</h1>
        {user?.role !== 'panel_member' && (
          <button onClick={() => navigate('/ideas/new')}
            style={{ padding: '0.5rem 1.25rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
            + Submit Idea
          </button>
        )}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
        <input placeholder="Filter by department" value={departmentFilter}
          onChange={handleFilterChange(setDepartmentFilter)}
          style={{ padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', flex: 1 }} />
      </div>

      {error && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem' }}>{error}</div>}

      {isLoading ? (
        <p aria-live="polite">Loading ideas…</p>
      ) : ideas.length === 0 ? (
        <p style={{ color: '#6b7280' }}>No ideas found.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {ideas.map((idea) => (
            <li key={idea.ideaId}
              onClick={() => navigate(`/ideas/${idea.ideaId}`)}
              style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '1.25rem', marginBottom: '1rem', cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <h2 style={{ margin: 0, fontSize: '1.1rem' }}>{idea.title}</h2>
                <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem', borderRadius: '9999px', background: '#dbeafe', color: '#1d4ed8' }}>
                  {idea.status}
                </span>
              </div>
              <p style={{ color: '#6b7280', fontSize: '0.875rem', margin: '0.5rem 0' }}>
                {idea.authorName} · {idea.department} · {idea.submittedAt ? new Date(idea.submittedAt).toLocaleDateString() : ''}
              </p>
              <p style={{ margin: 0, color: '#374151' }}>
                {idea.description.slice(0, 200)}{idea.description.length > 200 ? '…' : ''}
              </p>
            </li>
          ))}
        </ul>
      )}

      {/* Pagination */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
          style={{ padding: '0.4rem 0.9rem', border: '1px solid #d1d5db', borderRadius: '4px', cursor: page === 1 ? 'not-allowed' : 'pointer' }}>
          Previous
        </button>
        <span style={{ padding: '0.4rem 0.75rem' }}>Page {page} of {totalPages}</span>
        <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
          style={{ padding: '0.4rem 0.9rem', border: '1px solid #d1d5db', borderRadius: '4px', cursor: page === totalPages ? 'not-allowed' : 'pointer' }}>
          Next
        </button>
      </div>
    </main>
  );
}
