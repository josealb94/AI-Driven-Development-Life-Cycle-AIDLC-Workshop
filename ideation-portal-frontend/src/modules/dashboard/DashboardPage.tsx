import React, { useEffect, useState, useCallback } from 'react';
import { cycleService, CycleSummary } from '../../services/cycle-service';
import { dashboardService, RankedIdea, LeaderboardFilters } from '../../services/dashboard-service';

export default function DashboardPage(): React.ReactElement {
  const [cycles, setCycles] = useState<CycleSummary[]>([]);
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null);
  const [rankedIdeas, setRankedIdeas] = useState<RankedIdea[]>([]);
  const [cycleName, setCycleName] = useState('');
  const [department, setDepartment] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      cycleService.listCycles('open'),
      cycleService.listCycles('closed'),
    ]).then(([open, closed]) => setCycles([...open, ...closed]))
      .catch(() => setError('Failed to load cycles.'));
  }, []);

  const loadLeaderboard = useCallback(async (cycleId: string, filters: LeaderboardFilters) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await dashboardService.getLeaderboard(cycleId, filters);
      setRankedIdeas(result.rankedIdeas);
      setCycleName(result.cycleName);
    } catch {
      setError('Failed to load leaderboard.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  function handleCycleChange(cycleId: string) {
    setSelectedCycleId(cycleId);
    setRankedIdeas([]);
    if (cycleId) loadLeaderboard(cycleId, { department: department || undefined, categoryId: categoryId || undefined });
  }

  function handleFilterChange() {
    if (selectedCycleId) {
      loadLeaderboard(selectedCycleId, { department: department || undefined, categoryId: categoryId || undefined });
    }
  }

  const departments = [...new Set(rankedIdeas.map((i) => i.department))];

  function scoreBar(value: number, label: string) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
        <div style={{ width: '60px', background: '#e5e7eb', borderRadius: '4px', height: '8px', overflow: 'hidden' }}>
          <div style={{ width: `${value}%`, background: '#2563eb', height: '100%' }} aria-hidden="true" />
        </div>
        <span aria-label={`${label}: ${value}`} style={{ fontSize: '0.8rem', color: '#374151' }}>{value}</span>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '1100px', margin: '0 auto' }}>
      <h1>Leaderboard</h1>

      {error && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem' }}>{error}</div>}

      {/* Controls */}
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem', alignItems: 'flex-end' }}>
        <div>
          <label htmlFor="cycle-select" style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>Cycle</label>
          <select id="cycle-select" value={selectedCycleId ?? ''} onChange={(e) => handleCycleChange(e.target.value)}
            aria-label="Select cycle" style={{ padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', minWidth: '200px' }}>
            <option value="">-- Select a cycle --</option>
            {cycles.map((c) => <option key={c.cycleId} value={c.cycleId}>{c.name} ({c.status})</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="dept-filter" style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>Department</label>
          <select id="dept-filter" value={department} onChange={(e) => setDepartment(e.target.value)}
            aria-label="Filter by department" style={{ padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px' }}>
            <option value="">All Departments</option>
            {departments.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <button onClick={handleFilterChange} disabled={!selectedCycleId}
          style={{ padding: '0.5rem 1.25rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: selectedCycleId ? 'pointer' : 'not-allowed' }}>
          Apply Filters
        </button>
      </div>

      {isLoading && <p aria-live="polite">Loading leaderboard…</p>}

      {!isLoading && selectedCycleId && rankedIdeas.length === 0 && (
        <p style={{ color: '#6b7280' }}>No scored ideas available yet for this cycle. Scores appear once all panel members have submitted.</p>
      )}

      {rankedIdeas.length > 0 && (
        <>
          <p style={{ color: '#6b7280', marginBottom: '1rem' }}>{cycleName} — {rankedIdeas.length} idea{rankedIdeas.length !== 1 ? 's' : ''} ranked</p>
          <table style={{ width: '100%', borderCollapse: 'collapse' }} aria-label={`Leaderboard for ${cycleName}`}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
                <th scope="col" style={{ padding: '0.75rem 1rem', fontWeight: 600, width: '60px' }}>Rank</th>
                <th scope="col" style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Idea</th>
                <th scope="col" style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Department</th>
                <th scope="col" style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Feasibility</th>
                <th scope="col" style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Impact</th>
                <th scope="col" style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Innovation</th>
                <th scope="col" style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {rankedIdeas.map((idea) => (
                <tr key={idea.ideaId} style={{ borderBottom: '1px solid #f3f4f6', background: idea.rank <= 3 ? '#fefce8' : undefined }}>
                  <td style={{ padding: '0.75rem 1rem', fontWeight: 700, fontSize: '1.1rem', color: idea.rank === 1 ? '#d97706' : idea.rank === 2 ? '#6b7280' : idea.rank === 3 ? '#92400e' : '#374151' }}>
                    <span aria-label={`Rank ${idea.rank}`}>#{idea.rank}</span>
                  </td>
                  <td style={{ padding: '0.75rem 1rem', fontWeight: 500 }}>{idea.title}</td>
                  <td style={{ padding: '0.75rem 1rem', color: '#6b7280' }}>{idea.department}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>{scoreBar(idea.feasibilityAvg, 'Feasibility')}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>{scoreBar(idea.impactAvg, 'Impact')}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>{scoreBar(idea.innovationAvg, 'Innovation')}</td>
                  <td style={{ padding: '0.75rem 1rem', fontWeight: 700, color: '#2563eb' }}>
                    <span aria-label={`Total score: ${idea.totalScore}`}>{idea.totalScore}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
