import { apiClient } from './api-client';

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
  async getLeaderboard(cycleId: string, filters?: LeaderboardFilters): Promise<LeaderboardResponse> {
    const { data } = await apiClient.get<LeaderboardResponse>(
      `/cycles/${cycleId}/dashboard`,
      { params: filters },
    );
    return data;
  },
};
