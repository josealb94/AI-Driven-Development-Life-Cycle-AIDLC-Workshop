import { apiClient } from './api-client';

export interface Comment {
  commentId: string;
  ideaId: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export const commentService = {
  async listComments(ideaId: string): Promise<Comment[]> {
    const { data } = await apiClient.get<{ comments: Comment[] }>(`/ideas/${ideaId}/comments`);
    return data.comments;
  },

  async createComment(ideaId: string, content: string): Promise<Comment> {
    const { data } = await apiClient.post<{ comment: Comment }>(`/ideas/${ideaId}/comments`, { content });
    return data.comment;
  },

  async deleteComment(ideaId: string, commentId: string): Promise<void> {
    await apiClient.delete(`/ideas/${ideaId}/comments/${commentId}`);
  },
};
