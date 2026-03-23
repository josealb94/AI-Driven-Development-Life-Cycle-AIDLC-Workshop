import { apiClient } from './api-client';

export interface Award {
  cycleId: string;
  awardId: string;
  ideaId: string;
  rank: 1 | 2 | 3;
  recipientId: string;
  recipientName: string;
  ideaTitle: string;
  cycleName: string;
  awardedAt: string;
  awardedBy: string;
}

export interface TopIdeaPreview {
  rank: number;
  ideaId: string;
  title: string;
  department: string;
  totalScore: number;
  hasTie: boolean;
}

export const recognitionService = {
  async getRecognitionWall(cycleId?: string): Promise<Award[]> {
    const params = cycleId ? { cycleId } : undefined;
    const { data } = await apiClient.get<{ awards: Award[] }>('/recognition', { params });
    return data.awards;
  },

  async getTopIdeas(cycleId: string): Promise<TopIdeaPreview[]> {
    const { data } = await apiClient.get<{ topIdeas: TopIdeaPreview[] }>(
      `/cycles/${cycleId}/recognition/top`,
    );
    return data.topIdeas;
  },

  async awardRecognition(cycleId: string, overrides?: string[]): Promise<Award[]> {
    const { data } = await apiClient.post<{ awards: Award[] }>(
      `/cycles/${cycleId}/recognition/award`,
      overrides ? { overrides } : {},
    );
    return data.awards;
  },
};
