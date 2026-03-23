import { apiClient } from './api-client';

export interface IdeaSummary {
  ideaId: string;
  title: string;
  description: string;
  categoryId: string;
  expectedImpact: string;
  status: string;
  authorId: string;
  authorName: string;
  department: string;
  coAuthorIds?: string[];
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IdeaDetail extends IdeaSummary {
  resourcesNeeded?: string;
  timeline?: string;
  attachments: Array<{ fileId: string; filename: string; contentType: string; s3Key: string }>;
}

export interface CreateIdeaInput {
  title: string;
  description: string;
  categoryId: string;
  expectedImpact: string;
  resourcesNeeded?: string;
  timeline?: string;
}

export const ideaService = {
  async listIdeas(params?: { page?: number; limit?: number; categoryId?: string; department?: string }) {
    const { data } = await apiClient.get<{ items: IdeaSummary[]; total: number }>('/ideas', { params });
    return data;
  },

  async getIdea(ideaId: string): Promise<IdeaDetail> {
    const { data } = await apiClient.get<{ idea: IdeaDetail }>(`/ideas/${ideaId}`);
    return data.idea;
  },

  async createIdea(input: CreateIdeaInput): Promise<IdeaSummary> {
    const { data } = await apiClient.post<{ idea: IdeaSummary }>('/ideas', input);
    return data.idea;
  },

  async updateIdea(ideaId: string, input: Partial<CreateIdeaInput>): Promise<IdeaSummary> {
    const { data } = await apiClient.put<{ idea: IdeaSummary }>(`/ideas/${ideaId}`, input);
    return data.idea;
  },

  async submitIdea(ideaId: string): Promise<IdeaSummary> {
    const { data } = await apiClient.post<{ idea: IdeaSummary }>(`/ideas/${ideaId}/submit`);
    return data.idea;
  },

  async inviteCoAuthor(ideaId: string, userId: string) {
    const { data } = await apiClient.post(`/ideas/${ideaId}/co-authors`, { userId });
    return data.invitation;
  },

  async acceptInvitation(ideaId: string, invitationId: string) {
    await apiClient.post(`/ideas/${ideaId}/co-authors/accept`, { invitationId });
  },

  async removeCoAuthor(ideaId: string, userId: string) {
    await apiClient.delete(`/ideas/${ideaId}/co-authors/${userId}`);
  },
};
