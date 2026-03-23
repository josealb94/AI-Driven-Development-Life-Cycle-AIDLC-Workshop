import React, { useEffect, useState, useCallback } from 'react';
import { analyticsService, AnalyticsResponse, AnalyticsFilters, CriteriaComparison, DepartmentBreakdown } from '../../services/analytics-service';
import { cycleService, CycleSummary } from '../../services/cycle-service';
import { RankedIdea } from '../../services/dashboard-service';

function ScoreCell({ value, label }: { value: number; label: string }): React.ReactElement {
  return (
    <td style={{ padding: '0.6rem 1rem', textAlign: 'center' }}>
      <span aria-label={`${label}: ${value}`}>{value}</span>
    </td>
  );
}

export default function AnalyticsPage(): React.ReactElement {
  const [cycles, setCycles] = useState<CycleSummary[]>([]);
  const [filters, setFilters] = useState<AnalyticsFilters>({});
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async (f: AnalyticsFilters) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await analyticsService.getAnalytics(f);
      setData(result);
    } catch {
      setError('Failed to load analytics.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    cycleService.listCycles().then(setCycles).catch(() => {/* non-critical */});
    loadAnalytics({});
  }, [loadAnalytics]);

  function handleApply() { loadAnalytics(filters); }

  async function handleExport(format: 'csv' | 'pdf') {
    setIsExporting(true);
    try {
      if (format === 'csv') await analyticsService.exportCsv(filters);
      else await analyticsService.exportPdf(filters);
    } catch { setError('Export failed.'); }
    finally { setIsExporting(false); }
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '1100px', margin: '0 auto' }}>
      <h1>Analytics</h1>

      {error && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem' }}>{error}</div>}

      {/* Filter bar */}
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem', alignItems: 'flex-end', background: '#f9fafb', padding: '1rem', borderRadius: '8px' }}>
        <div>
          <label htmlFor="analytics-cycle" style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>Cycle</label>
          <select id="analytics-cycle" value={filters.cycleId ?? ''} onChange={(e) => setFilters((f) => ({ ...f, cycleId: e.target.value || undefined }))}
            aria-label="Filter by cycle" style={{ padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', minWidth: '180px' }}>
            <option value="">All Cycles</option>
            {cycles.map((c) => <option key={c.cycleId} value={c.cycleId}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="analytics-dept" style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>Department</label>
          <input id="analytics-dept" type="text" value={filters.department ?? ''} placeholder="e.g. Engineering"
            onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value || undefined }))}
            style={{ padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px' }} />
        </div>
        <button onClick={handleApply} disabled={isLoading}
          style={{ padding: '0.5rem 1.25rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          Apply
        </button>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => handleExport('csv')} disabled={isExporting || !data}
            aria-label="Export analytics as CSV"
            style={{ padding: '0.5rem 1rem', border: '1px solid #d1d5db', borderRadius: '4px', background: '#fff', cursor: 'pointer' }}>
            Export CSV
          </button>
          <button onClick={() => handleExport('pdf')} disabled={isExporting || !data}
            aria-label="Export analytics as PDF"
            style={{ padding: '0.5rem 1rem', border: '1px solid #d1d5db', borderRadius: '4px', background: '#fff', cursor: 'pointer' }}>
            Export PDF
          </button>
        </div>
      </div>

      {isLoading && <p aria-live="polite">Loading analytics…</p>}

      {data && !isLoading && (
        <>
          {/* Top Ideas */}
          <section aria-labelledby="top-ideas-heading" style={{ marginBottom: '2rem' }}>
            <h2 id="top-ideas-heading" style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>Top Ideas</h2>
            {data.topIdeas.length === 0 ? (
              <p style={{ color: '#6b7280' }}>No scored ideas available yet.</p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }} aria-label="Top ideas">
                <thead>
                  <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
                    {['Rank', 'Title', 'Department', 'Feasibility', 'Impact', 'Innovation', 'Total'].map((h) => (
                      <th key={h} scope="col" style={{ padding: '0.6rem 1rem', fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.topIdeas.map((idea: RankedIdea) => (
                    <tr key={idea.ideaId} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '0.6rem 1rem', textAlign: 'center', fontWeight: 700 }}>#{idea.rank}</td>
                      <td style={{ padding: '0.6rem 1rem', fontWeight: 500 }}>{idea.title}</td>
                      <td style={{ padding: '0.6rem 1rem', color: '#6b7280' }}>{idea.department}</td>
                      <ScoreCell value={idea.feasibilityAvg} label="Feasibility" />
                      <ScoreCell value={idea.impactAvg} label="Impact" />
                      <ScoreCell value={idea.innovationAvg} label="Innovation" />
                      <td style={{ padding: '0.6rem 1rem', fontWeight: 700, color: '#2563eb', textAlign: 'center' }}>
                        <span aria-label={`Total: ${idea.totalScore}`}>{idea.totalScore}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          {/* Criteria Comparison */}
          {data.criteriaComparison.length > 0 && (
            <section aria-labelledby="criteria-heading" style={{ marginBottom: '2rem' }}>
              <h2 id="criteria-heading" style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>Criteria Comparison by Cycle</h2>
              <table style={{ width: '100%', borderCollapse: 'collapse' }} aria-label="Criteria comparison">
                <thead>
                  <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
                    {['Cycle', 'Ideas', 'Avg Feasibility', 'Avg Impact', 'Avg Innovation', 'Avg Total'].map((h) => (
                      <th key={h} scope="col" style={{ padding: '0.6rem 1rem', fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.criteriaComparison.map((row: CriteriaComparison) => (
                    <tr key={row.cycleId} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <th scope="row" style={{ padding: '0.6rem 1rem', fontWeight: 400 }}>{row.cycleName}</th>
                      <td style={{ padding: '0.6rem 1rem', textAlign: 'center' }}>{row.ideaCount}</td>
                      <ScoreCell value={row.avgFeasibility} label="Avg Feasibility" />
                      <ScoreCell value={row.avgImpact} label="Avg Impact" />
                      <ScoreCell value={row.avgInnovation} label="Avg Innovation" />
                      <td style={{ padding: '0.6rem 1rem', fontWeight: 600, textAlign: 'center' }}>{row.avgTotal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* Department Breakdown */}
          {data.departmentBreakdown.length > 0 && (
            <section aria-labelledby="dept-heading">
              <h2 id="dept-heading" style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>Department Breakdown</h2>
              <table style={{ width: '100%', borderCollapse: 'collapse' }} aria-label="Department breakdown">
                <thead>
                  <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
                    {['Department', 'Ideas', 'Avg Feasibility', 'Avg Impact', 'Avg Innovation', 'Avg Total'].map((h) => (
                      <th key={h} scope="col" style={{ padding: '0.6rem 1rem', fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.departmentBreakdown.map((row: DepartmentBreakdown) => (
                    <tr key={row.department} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <th scope="row" style={{ padding: '0.6rem 1rem', fontWeight: 400 }}>{row.department}</th>
                      <td style={{ padding: '0.6rem 1rem', textAlign: 'center' }}>{row.ideaCount}</td>
                      <ScoreCell value={row.avgFeasibility} label="Avg Feasibility" />
                      <ScoreCell value={row.avgImpact} label="Avg Impact" />
                      <ScoreCell value={row.avgInnovation} label="Avg Innovation" />
                      <td style={{ padding: '0.6rem 1rem', fontWeight: 600, textAlign: 'center' }}>{row.avgTotalScore}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </>
      )}
    </div>
  );
}
