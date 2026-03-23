import { evaluationCycleRepository } from '../repositories/evaluation-cycle-repository';
import { blindLiftRepository } from '../repositories/blind-lift-repository';
import { ideaRepository } from '../repositories/idea-repository';
import { AppError } from '../middleware/error-handler';
import { AuthContext } from '../middleware/auth-middleware';

export interface RankedIdea {
  rank: number;
  ideaId: string;
  title: string;
  department: string;
  categoryId: string;
  authorId: string;
  feasibilityAvg: number;
  impactAvg: number;
  innovationAvg: number;
  totalScore: number;
  panelMemberCount: number;
}

export interface LeaderboardResponse {
  cycleId: string;
  cycleName: string;
  rankedIdeas: RankedIdea[];
}

export interface LeaderboardFilters {
  department?: string;
  categoryId?: string;
}

export const dashboardService = {
  async getLeaderboard(
    cycleId: string,
    filters: LeaderboardFilters,
    _ctx: AuthContext,
  ): Promise<LeaderboardResponse> {
    const cycle = await evaluationCycleRepository.findById(cycleId);
    if (!cycle) throw new AppError(404, 'Cycle not found.');

    // Fetch blind lift status and idea metadata in parallel
    const [blindStatuses, ideas] = await Promise.all([
      Promise.all(cycle.ideaIds.map((id) => blindLiftRepository.get(cycleId, id))),
      Promise.all(cycle.ideaIds.map((id) => ideaRepository.findById(id))),
    ]);

    // Build ranked list — only include ideas where blind has lifted
    const candidates: Omit<RankedIdea, 'rank'>[] = [];
    for (let i = 0; i < cycle.ideaIds.length; i++) {
      const blind = blindStatuses[i];
      const idea = ideas[i];
      if (!blind?.lifted || !idea) continue;

      // Apply filters
      if (filters.department && idea.department !== filters.department) continue;
      if (filters.categoryId && idea.categoryId !== filters.categoryId) continue;

      candidates.push({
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

    // Sort by totalScore DESC
    candidates.sort((a, b) => b.totalScore - a.totalScore);

    // Assign ranks — ties share same rank, next rank skips
    const rankedIdeas: RankedIdea[] = [];
    let currentRank = 1;
    for (let i = 0; i < candidates.length; i++) {
      if (i > 0 && candidates[i].totalScore < candidates[i - 1].totalScore) {
        currentRank = i + 1;
      }
      rankedIdeas.push({ rank: currentRank, ...candidates[i] });
    }

    return { cycleId, cycleName: cycle.name, rankedIdeas };
  },
};
