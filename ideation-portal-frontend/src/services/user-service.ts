import { apiClient } from './api-client';

export interface UserResponse {
  userId: string;
  name: string;
  email: string;
  department: string;
  role: 'employee' | 'panel_member' | 'admin';
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserInput {
  name: string;
  email: string;
  department: string;
  role: 'employee' | 'panel_member' | 'admin';
  password: string;
}

export interface UpdateUserInput {
  name?: string;
  department?: string;
  role?: 'employee' | 'panel_member' | 'admin';
  password?: string;
}

export const userService = {
  async listUsers(page = 1, limit = 20): Promise<{ users: UserResponse[]; total: number }> {
    const { data } = await apiClient.get('/users', { params: { page, limit } });
    return data;
  },

  async getUser(userId: string): Promise<UserResponse> {
    const { data } = await apiClient.get(`/users/${userId}`);
    return data.user;
  },

  async createUser(input: CreateUserInput): Promise<UserResponse> {
    const { data } = await apiClient.post('/users', input);
    return data.user;
  },

  async updateUser(userId: string, input: UpdateUserInput): Promise<UserResponse> {
    const { data } = await apiClient.put(`/users/${userId}`, input);
    return data.user;
  },

  async deactivateUser(userId: string): Promise<void> {
    await apiClient.put(`/users/${userId}/deactivate`);
  },

  async reactivateUser(userId: string): Promise<void> {
    await apiClient.put(`/users/${userId}/reactivate`);
  },

  async deleteUser(userId: string): Promise<void> {
    await apiClient.delete(`/users/${userId}`);
  },
};
