import React, { useEffect, useState, useCallback, useRef } from 'react';
import { cycleService, CycleSummary } from '../../services/cycle-service';
import { scoreService, SubmitScoreInput } from '../../services/score-service';
import { ideaService, IdeaSummary } from '../../services/idea-service';

// ── ScoringModal ──────────────────────────────────────────────────────────────

interface ScoringModalProps {
  idea: IdeaSummary;
  cycleId: string;
  onClose: () => void;
  onScored: () => void;
}

function ScoringModal({ idea, cycleId, onClose, onScored }: ScoringModalProps): React.ReactElement {
  const [feasibility, setFeasibility] = useState(50);
  const [impact, setImpact] = useState(50);
  const [innovation, setInnovation] = useState(50);
  const [justification, setJustification] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const firstFocusRef = useRef<HTMLInputElement>(null);

  useEffect(() => { firstFocusRef.current?.focus(); }, []);

  // Focus trap
  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!justification.trim()) { setError('Justification is required.'); return; }
    setSaving(true);
    setError(null);
    try {
      const input: SubmitScoreInput = { feasibility, impact, innovation, justification: justification.trim() };
      await scoreService.submitScore(cycleId, idea.ideaId, input);
      onScored();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to submit score.');
    } finally {
      setSaving(false);
    }
  }

  function SliderField({
    id, label, value, onChange,
  }: { id: string; label: string; value: number; onChange: (v: number) => void }) {
    return (
      <div style={{ marginBottom: '1.25rem' }}>
        <label htmlFor={id} style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>
          {label}: <span aria-live="polite">{value}</span>
        </label>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <input
            id={id}
            type="range"
            min={0}
            max={100}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={value}
            aria-label={label}
            style={{ flex: 1 }}
            ref={id === 'feasibility' ? firstFocusRef : undefined}
          />
          <input
            type="number"
            min={0}
            max={100}
            value={value}
            onChange={(e) => {
              const v = Math.min(100, Math.max(0, Number(e.target.value)));
              onChange(v);
            }}
            aria-label={`${label} numeric input`}
            style={{ width: '64px', padding: '0.25rem', border: '1px solid #d1d5db', borderRadius: '4px', textAlign: 'center' }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="score-modal-title"
      onKeyDown={handleKeyDown}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}
    >
      <div style={{ background: '#fff', borderRadius: '8px', padding: '2rem', width: '100%', maxWidth: '540px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 4px 24px rgba(0,0,0,0.15)' }}>
        <h2 id="score-modal-title" style={{ marginTop: 0, fontSize: '1.125rem' }}>Score Idea</h2>
        <div style={{ background: '#f9fafb', borderRadius: '6px', padding: '0.75rem 1rem', marginBottom: '1.5rem' }}>
          <p style={{ margin: 0, fontWeight: 600 }}>{idea.title}</p>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.875rem', color: '#6b7280' }}>
            {idea.description.slice(0, 200)}{idea.description.length > 200 ? '…' : ''}
          </p>
        </div>

        {error && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <SliderField id="feasibility" label="Feasibility" value={feasibility} onChange={setFeasibility} />
          <SliderField id="impact" label="Impact" value={impact} onChange={setImpact} />
          <SliderField id="innovation" label="Innovation" value={innovation} onChange={setInnovation} />

          <div style={{ marginBottom: '1.5rem' }}>
            <label htmlFor="justification" style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>
              Justification <span style={{ color: '#6b7280', fontWeight: 400 }}>({justification.length}/2000)</span>
            </label>
            <textarea
              id="justification"
              value={justification}
              onChange={(e) => setJustification(e.target.value.slice(0, 2000))}
              required
              rows={4}
              placeholder="Explain your scores…"
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', boxSizing: 'border-box', resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} disabled={saving}
              style={{ padding: '0.5rem 1.25rem', border: '1px solid #d1d5db', borderRadius: '4px', background: '#fff', cursor: 'pointer' }}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !justification.trim()}
              style={{ padding: '0.5rem 1.25rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: saving ? 'not-allowed' : 'pointer' }}
            >
              {saving ? 'Submitting…' : 'Submit Score'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── EvaluationPage ────────────────────────────────────────────────────────────

interface IdeaWithScoreStatus {
  idea: IdeaSummary;
  hasScored: boolean;
}

export default function EvaluationPage(): React.ReactElement {
  const [cycles, setCycles] = useState<CycleSummary[]>([]);
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null);
  const [ideas, setIdeas] = useState<IdeaWithScoreStatus[]>([]);
  const [scoringIdeaId, setScoringIdeaId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    cycleService.listCycles('open')
      .then(setCycles)
      .catch(() => setError('Failed to load evaluation cycles.'));
  }, []);

  const loadIdeas = useCallback(async (cycleId: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const cycle = await cycleService.getCycle(cycleId);
      const [ideaResults, scoresPerIdea] = await Promise.all([
        Promise.all(cycle.ideaIds.map((id) => ideaService.getIdea(id))),
        Promise.all(cycle.ideaIds.map((id) => scoreService.getScores(cycleId, id))),
      ]);
      setIdeas(ideaResults.map((idea, i) => ({
        idea,
        hasScored: scoresPerIdea[i].scores.length > 0,
      })));
    } catch {
      setError('Failed to load ideas for this cycle.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  function handleCycleChange(cycleId: string) {
    setSelectedCycleId(cycleId);
    setIdeas([]);
    if (cycleId) loadIdeas(cycleId);
  }

  function handleScored() {
    setScoringIdeaId(null);
    if (selectedCycleId) loadIdeas(selectedCycleId);
  }

  const scoringIdea = ideas.find((i) => i.idea.ideaId === scoringIdeaId);

  return (
    <div style={{ padding: '2rem', maxWidth: '900px', margin: '0 auto' }}>
      <h1>Evaluation</h1>

      {error && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem' }}>{error}</div>}

      <div style={{ marginBottom: '1.5rem' }}>
        <label htmlFor="cycle-select" style={{ fontWeight: 500, marginRight: '0.75rem' }}>
          Select Cycle:
        </label>
        <select
          id="cycle-select"
          value={selectedCycleId ?? ''}
          onChange={(e) => handleCycleChange(e.target.value)}
          aria-label="Select evaluation cycle"
          style={{ padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', minWidth: '240px' }}
        >
          <option value="">-- Choose a cycle --</option>
          {cycles.map((c) => (
            <option key={c.cycleId} value={c.cycleId}>{c.name}</option>
          ))}
        </select>
      </div>

      {isLoading && <p aria-live="polite">Loading ideas…</p>}

      {!isLoading && selectedCycleId && ideas.length === 0 && (
        <p style={{ color: '#6b7280' }}>No ideas assigned to this cycle.</p>
      )}

      {ideas.length > 0 && (
        <table style={{ width: '100%', borderCollapse: 'collapse' }} aria-label="Ideas to evaluate">
          <thead>
            <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
              <th scope="col" style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Idea</th>
              <th scope="col" style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Department</th>
              <th scope="col" style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Status</th>
              <th scope="col" style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {ideas.map(({ idea, hasScored }) => (
              <tr key={idea.ideaId} style={{ borderBottom: '1px solid #f3f4f6' }}>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <span style={{ fontWeight: 500 }}>{idea.title}</span>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#6b7280' }}>
                    {idea.description.slice(0, 100)}{idea.description.length > 100 ? '…' : ''}
                  </p>
                </td>
                <td style={{ padding: '0.75rem 1rem', color: '#6b7280' }}>{idea.department}</td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <span
                    aria-label={`Score status: ${hasScored ? 'Scored' : 'Pending'}`}
                    style={{
                      padding: '0.2rem 0.6rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 600,
                      background: hasScored ? '#dcfce7' : '#fef9c3',
                      color: hasScored ? '#16a34a' : '#92400e',
                    }}
                  >
                    {hasScored ? 'Scored' : 'Pending'}
                  </span>
                </td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  {!hasScored && (
                    <button
                      onClick={() => setScoringIdeaId(idea.ideaId)}
                      style={{ padding: '0.35rem 0.9rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                    >
                      Score
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {scoringIdea && selectedCycleId && (
        <ScoringModal
          idea={scoringIdea.idea}
          cycleId={selectedCycleId}
          onClose={() => setScoringIdeaId(null)}
          onScored={handleScored}
        />
      )}
    </div>
  );
}
