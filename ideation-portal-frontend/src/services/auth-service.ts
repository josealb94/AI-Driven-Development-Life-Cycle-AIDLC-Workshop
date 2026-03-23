import { apiClient } from './api-client';
import { useAuthStore } from '../store/auth-store';

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: { userId: string; name: string; role: 'employee' | 'panel_member' | 'admin'; department: string; status: string };
}

export const authService = {
  async login(username: string, password: string): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/auth/login', { username, password });
    return data;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      useAuthStore.getState().clearAuth();
      localStorage.removeItem('refresh_token');
    }
  },

  async refresh(refreshToken: string): Promise<{ accessToken: string }> {
    const { data } = await apiClient.post<{ accessToken: string }>('/auth/refresh', { refreshToken });
    return data;
  },
};
