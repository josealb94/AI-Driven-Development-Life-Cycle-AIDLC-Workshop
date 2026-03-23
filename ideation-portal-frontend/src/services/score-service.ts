import { apiClient } from './api-client';

export interface Score {
  scoreId: string;
  cycleId: string;
  ideaId: string;
  panelMemberId: string;
  feasibility: number;
  impact: number;
  innovation: number;
  justification: string;
  visible: boolean;
  createdAt: string;
}

export interface AggregatedScore {
  ideaId: string;
  cycleId: string;
  feasibilityAvg: number;
  impactAvg: number;
  innovationAvg: number;
  totalScore: number;
  panelMemberCount: number;
}

export interface SubmitScoreInput {
  feasibility: number;
  impact: number;
  innovation: number;
  justification: string;
}

export interface GetScoresResult {
  scores: Score[];
  aggregated: AggregatedScore | null;
}

export const scoreService = {
  async submitScore(cycleId: string, ideaId: string, input: SubmitScoreInput): Promise<Score> {
    const { data } = await apiClient.post<{ score: Score }>(
      `/cycles/${cycleId}/ideas/${ideaId}/scores`,
      input,
    );
    return data.score;
  },

  async getScores(cycleId: string, ideaId: string): Promise<GetScoresResult> {
    const { data } = await apiClient.get<GetScoresResult>(
      `/cycles/${cycleId}/ideas/${ideaId}/scores`,
    );
    return data;
  },

  async unlockScore(cycleId: string, ideaId: string, scoreId: string): Promise<void> {
    await apiClient.put(`/cycles/${cycleId}/ideas/${ideaId}/scores/${scoreId}/unlock`);
  },
};
