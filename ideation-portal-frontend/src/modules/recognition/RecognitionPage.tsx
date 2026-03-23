import React, { useEffect, useState, useCallback } from 'react';
import { recognitionService, Award, TopIdeaPreview } from '../../services/recognition-service';
import { cycleService, CycleSummary } from '../../services/cycle-service';
import { useAuthStore } from '../../store/auth-store';

const RANK_LABELS: Record<number, string> = { 1: 'Gold award', 2: 'Silver award', 3: 'Bronze award' };
const RANK_EMOJI: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };
const RANK_COLORS: Record<number, { bg: string; border: string }> = {
  1: { bg: '#fefce8', border: '#fbbf24' },
  2: { bg: '#f8fafc', border: '#94a3b8' },
  3: { bg: '#fff7ed', border: '#c2410c' },
};

// ── AwardCard ─────────────────────────────────────────────────────────────────

function AwardCard({ award }: { award: Award }): React.ReactElement {
  const colors = RANK_COLORS[award.rank] ?? { bg: '#f9fafb', border: '#e5e7eb' };
  return (
    <article
      aria-label={`${RANK_LABELS[award.rank]} for ${award.recipientName}`}
      style={{ background: colors.bg, border: `2px solid ${colors.border}`, borderRadius: '8px', padding: '1.25rem', display: 'flex', gap: '1rem', alignItems: 'flex-start' }}
    >
      <span aria-label={RANK_LABELS[award.rank]} style={{ fontSize: '2rem', lineHeight: 1 }}>
        {RANK_EMOJI[award.rank]}
      </span>
      <div>
        <p style={{ margin: 0, fontWeight: 700, fontSize: '1rem' }}>{award.ideaTitle}</p>
        <p style={{ margin: '0.25rem 0 0', color: '#374151' }}>{award.recipientName}</p>
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: '#6b7280' }}>
          {award.cycleName} · {new Date(award.awardedAt).toLocaleDateString()}
        </p>
      </div>
    </article>
  );
}

// ── AdminAwardSection ─────────────────────────────────────────────────────────

function AdminAwardSection({ onAwarded }: { onAwarded: () => void }): React.ReactElement {
  const [closedCycles, setClosedCycles] = useState<CycleSummary[]>([]);
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null);
  const [topIdeas, setTopIdeas] = useState<TopIdeaPreview[]>([]);
  const [isAwarding, setIsAwarding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    cycleService.listCycles('closed').then(setClosedCycles).catch(() => {/* non-critical */});
  }, []);

  async function handleCycleSelect(cycleId: string) {
    setSelectedCycleId(cycleId);
    setTopIdeas([]);
    setError(null);
    setSuccess(null);
    if (!cycleId) return;
    try {
      const ideas = await recognitionService.getTopIdeas(cycleId);
      setTopIdeas(ideas);
    } catch {
      setError('Failed to load top ideas for this cycle.');
    }
  }

  async function handleAward() {
    if (!selectedCycleId) return;
    setIsAwarding(true);
    setError(null);
    setSuccess(null);
    try {
      const awards = await recognitionService.awardRecognition(selectedCycleId);
      setSuccess(`Recognition awarded — ${awards.length} award record(s) created.`);
      onAwarded();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to award recognition.';
      setError(msg);
    } finally {
      setIsAwarding(false);
    }
  }

  const hasTie = topIdeas.some((i) => i.hasTie && i.rank === 3);

  return (
    <section role="region" aria-labelledby="admin-award-heading"
      style={{ marginTop: '2.5rem', padding: '1.5rem', background: '#f0f9ff', borderRadius: '8px', border: '1px solid #bae6fd' }}>
      <h2 id="admin-award-heading" style={{ marginTop: 0, fontSize: '1.1rem' }}>Award Recognition</h2>

      {error && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}
      {success && <div role="status" style={{ color: '#16a34a', marginBottom: '1rem', fontSize: '0.875rem' }}>{success}</div>}

      <div style={{ marginBottom: '1rem' }}>
        <label htmlFor="award-cycle-select" style={{ fontWeight: 500, marginRight: '0.75rem' }}>Closed Cycle:</label>
        <select id="award-cycle-select" value={selectedCycleId ?? ''} onChange={(e) => handleCycleSelect(e.target.value)}
          aria-label="Select closed cycle to award"
          style={{ padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', minWidth: '200px' }}>
          <option value="">-- Select cycle --</option>
          {closedCycles.map((c) => <option key={c.cycleId} value={c.cycleId}>{c.name}</option>)}
        </select>
      </div>

      {topIdeas.length > 0 && (
        <div style={{ marginBottom: '1rem' }}>
          <p style={{ fontWeight: 500, marginBottom: '0.5rem' }}>Top Ideas Preview:</p>
          <table style={{ borderCollapse: 'collapse', width: '100%' }} aria-label="Top ideas for award">
            <thead>
              <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                <th scope="col" style={{ padding: '0.4rem 0.75rem', textAlign: 'left', fontWeight: 600 }}>Rank</th>
                <th scope="col" style={{ padding: '0.4rem 0.75rem', textAlign: 'left', fontWeight: 600 }}>Idea</th>
                <th scope="col" style={{ padding: '0.4rem 0.75rem', textAlign: 'left', fontWeight: 600 }}>Department</th>
                <th scope="col" style={{ padding: '0.4rem 0.75rem', textAlign: 'right', fontWeight: 600 }}>Score</th>
              </tr>
            </thead>
            <tbody>
              {topIdeas.map((idea) => (
                <tr key={idea.ideaId} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '0.4rem 0.75rem' }}>
                    <span aria-label={RANK_LABELS[idea.rank] ?? `Rank ${idea.rank}`}>
                      {RANK_EMOJI[idea.rank] ?? `#${idea.rank}`}
                      {idea.hasTie && <span style={{ color: '#dc2626', fontSize: '0.75rem', marginLeft: '0.25rem' }}> (tie)</span>}
                    </span>
                  </td>
                  <td style={{ padding: '0.4rem 0.75rem' }}>{idea.title}</td>
                  <td style={{ padding: '0.4rem 0.75rem', color: '#6b7280' }}>{idea.department}</td>
                  <td style={{ padding: '0.4rem 0.75rem', textAlign: 'right', fontWeight: 600 }}>{idea.totalScore}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {hasTie && (
            <p role="alert" style={{ color: '#dc2626', fontSize: '0.875rem', marginTop: '0.5rem' }}>
              A tie exists at rank 3. Contact support to resolve via API override.
            </p>
          )}
        </div>
      )}

      {selectedCycleId && topIdeas.length === 0 && (
        <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>No scored ideas available for this cycle yet.</p>
      )}

      <button
        onClick={handleAward}
        disabled={isAwarding || !selectedCycleId || topIdeas.length === 0 || hasTie}
        aria-label="Award recognition to top ideas"
        style={{ padding: '0.5rem 1.5rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: isAwarding || !selectedCycleId || hasTie ? 'not-allowed' : 'pointer', opacity: hasTie ? 0.5 : 1 }}
      >
        {isAwarding ? 'Awarding…' : 'Award Recognition'}
      </button>
    </section>
  );
}

// ── RecognitionPage ───────────────────────────────────────────────────────────

export default function RecognitionPage(): React.ReactElement {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';
  const [awards, setAwards] = useState<Award[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWall = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await recognitionService.getRecognitionWall();
      setAwards(data);
    } catch {
      setError('Failed to load recognition wall.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { loadWall(); }, [loadWall]);

  // Group awards by cycle for display
  const byCycle = awards.reduce<Record<string, Award[]>>((acc, a) => {
    if (!acc[a.cycleId]) acc[a.cycleId] = [];
    acc[a.cycleId].push(a);
    return acc;
  }, {});

  return (
    <div style={{ padding: '2rem', maxWidth: '900px', margin: '0 auto' }}>
      <h1>Recognition Wall</h1>

      {error && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem' }}>{error}</div>}

      {isLoading && <p aria-live="polite">Loading recognition wall…</p>}

      {!isLoading && awards.length === 0 && (
        <p style={{ color: '#6b7280' }}>No recognition awards yet. Check back after evaluation cycles are completed.</p>
      )}

      {Object.entries(byCycle).map(([, cycleAwards]) => {
        const cycleName = cycleAwards[0].cycleName;
        return (
          <section key={cycleAwards[0].cycleId} aria-labelledby={`cycle-${cycleAwards[0].cycleId}`} style={{ marginBottom: '2rem' }}>
            <h2 id={`cycle-${cycleAwards[0].cycleId}`} style={{ fontSize: '1rem', color: '#6b7280', marginBottom: '0.75rem', fontWeight: 500 }}>
              {cycleName}
            </h2>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {cycleAwards
                .sort((a, b) => a.rank - b.rank || a.recipientName.localeCompare(b.recipientName))
                .map((award) => <AwardCard key={award.awardId} award={award} />)}
            </div>
          </section>
        );
      })}

      {isAdmin && <AdminAwardSection onAwarded={loadWall} />}
    </div>
  );
}
