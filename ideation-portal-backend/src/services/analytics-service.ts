import { evaluationCycleRepository } from '../repositories/evaluation-cycle-repository';
import { blindLiftRepository } from '../repositories/blind-lift-repository';
import { ideaRepository } from '../repositories/idea-repository';
import { AuthContext } from '../middleware/auth-middleware';
import { RankedIdea } from './dashboard-service';

export interface CriteriaComparison {
  cycleId: string;
  cycleName: string;
  avgFeasibility: number;
  avgImpact: number;
  avgInnovation: number;
  avgTotal: number;
  ideaCount: number;
}

export interface DepartmentBreakdown {
  department: string;
  ideaCount: number;
  avgTotalScore: number;
  avgFeasibility: number;
  avgImpact: number;
  avgInnovation: number;
}

export interface AnalyticsResponse {
  topIdeas: RankedIdea[];
  criteriaComparison: CriteriaComparison[];
  departmentBreakdown: DepartmentBreakdown[];
}

export interface AnalyticsFilters {
  cycleId?: string;
  department?: string;
  categoryId?: string;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function avg(arr: number[]): number {
  if (arr.length === 0) return 0;
  return round2(arr.reduce((s, v) => s + v, 0) / arr.length);
}

function toCsv(headers: string[], rows: string[][]): string {
  const escape = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
  return [headers, ...rows].map((r) => r.map(escape).join(',')).join('\n');
}

export const analyticsService = {
  async getAnalytics(filters: AnalyticsFilters, _ctx: AuthContext): Promise<AnalyticsResponse> {
    // Load cycles to analyze
    const cycles = filters.cycleId
      ? [await evaluationCycleRepository.findById(filters.cycleId)].filter(Boolean)
      : await evaluationCycleRepository.listAll();

    const allCandidates: (RankedIdea & { cycleId: string; cycleName: string })[] = [];
    const criteriaComparison: CriteriaComparison[] = [];

    for (const cycle of cycles) {
      if (!cycle) continue;

      const [blindStatuses, ideas] = await Promise.all([
        Promise.all(cycle.ideaIds.map((id) => blindLiftRepository.get(cycle.cycleId, id))),
        Promise.all(cycle.ideaIds.map((id) => ideaRepository.findById(id))),
      ]);

      const cycleItems: RankedIdea[] = [];
      for (let i = 0; i < cycle.ideaIds.length; i++) {
        const blind = blindStatuses[i];
        const idea = ideas[i];
        if (!blind?.lifted || !idea) continue;
        if (filters.department && idea.department !== filters.department) continue;
        if (filters.categoryId && idea.categoryId !== filters.categoryId) continue;

        cycleItems.push({
          rank: 0, // assigned later
          ideaId: idea.ideaId,
          title: idea.title,
          department: idea.department,
          categoryId: idea.categoryId,
          authorId: idea.authorId,
          feasibilityAvg: blind.feasibilityAvg ?? 0,
          impactAvg: blind.impactAvg ?? 0,
          innovationAvg: blind.innovationAvg ?? 0,
          totalScore: blind.totalScore ?? 0,
          panelMemberCount: cycle.panelMemberIds.length,
        });
      }

      if (cycleItems.length > 0) {
        criteriaComparison.push({
          cycleId: cycle.cycleId,
          cycleName: cycle.name,
          avgFeasibility: avg(cycleItems.map((x) => x.feasibilityAvg)),
          avgImpact: avg(cycleItems.map((x) => x.impactAvg)),
          avgInnovation: avg(cycleItems.map((x) => x.innovationAvg)),
          avgTotal: avg(cycleItems.map((x) => x.totalScore)),
          ideaCount: cycleItems.length,
        });
      }

      allCandidates.push(...cycleItems.map((item) => ({ ...item, cycleId: cycle.cycleId, cycleName: cycle.name })));
    }

    // Top 5 ideas by totalScore
    const sorted = [...allCandidates].sort((a, b) => b.totalScore - a.totalScore);
    const topIdeas: RankedIdea[] = sorted.slice(0, 5).map((item, i) => ({ ...item, rank: i + 1 }));

    // Department breakdown
    const deptMap = new Map<string, { feasibility: number[]; impact: number[]; innovation: number[]; total: number[] }>();
    for (const item of allCandidates) {
      if (!deptMap.has(item.department)) deptMap.set(item.department, { feasibility: [], impact: [], innovation: [], total: [] });
      const d = deptMap.get(item.department)!;
      d.feasibility.push(item.feasibilityAvg);
      d.impact.push(item.impactAvg);
      d.innovation.push(item.innovationAvg);
      d.total.push(item.totalScore);
    }

    const departmentBreakdown: DepartmentBreakdown[] = [...deptMap.entries()]
      .map(([department, d]) => ({
        department,
        ideaCount: d.total.length,
        avgTotalScore: avg(d.total),
        avgFeasibility: avg(d.feasibility),
        avgImpact: avg(d.impact),
        avgInnovation: avg(d.innovation),
      }))
      .sort((a, b) => b.avgTotalScore - a.avgTotalScore);

    return { topIdeas, criteriaComparison, departmentBreakdown };
  },

  async exportToCsv(filters: AnalyticsFilters, ctx: AuthContext): Promise<string> {
    const data = await analyticsService.getAnalytics(filters, ctx);
    const headers = ['Rank', 'Title', 'Department', 'Feasibility', 'Impact', 'Innovation', 'Total Score'];
    const rows = data.topIdeas.map((idea) => [
      String(idea.rank),
      idea.title,
      idea.department,
      String(idea.feasibilityAvg),
      String(idea.impactAvg),
      String(idea.innovationAvg),
      String(idea.totalScore),
    ]);
    return toCsv(headers, rows);
  },

  async exportToHtml(filters: AnalyticsFilters, ctx: AuthContext): Promise<string> {
    const data = await analyticsService.getAnalytics(filters, ctx);
    const rows = data.topIdeas.map((idea) =>
      `<tr><td>${idea.rank}</td><td>${idea.title}</td><td>${idea.department}</td>` +
      `<td>${idea.feasibilityAvg}</td><td>${idea.impactAvg}</td><td>${idea.innovationAvg}</td><td>${idea.totalScore}</td></tr>`,
    ).join('');

    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
<title>Ideation Portal — Analytics Export</title>
<style>body{font-family:sans-serif;padding:2rem}table{border-collapse:collapse;width:100%}
th,td{border:1px solid #ccc;padding:0.5rem;text-align:left}th{background:#f3f4f6}
@media print{button{display:none}}</style></head>
<body><h1>Analytics Report</h1>
<h2>Top Ideas</h2>
<table><thead><tr><th scope="col">Rank</th><th scope="col">Title</th><th scope="col">Department</th>
<th scope="col">Feasibility</th><th scope="col">Impact</th><th scope="col">Innovation</th><th scope="col">Total</th></tr></thead>
<tbody>${rows}</tbody></table>
<button onclick="window.print()">Print / Save as PDF</button>
</body></html>`;
  },
};
