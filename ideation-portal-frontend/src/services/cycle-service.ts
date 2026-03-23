import { apiClient } from './api-client';

export type CycleStatus = 'scheduled' | 'open' | 'closed' | 'archived';

export interface CycleSummary {
  cycleId: string;
  name: string;
  status: CycleStatus;
  startDate: string;
  endDate: string;
  ideaIds: string[];
  panelMemberIds: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCycleInput {
  name: string;
  startDate: string;
  endDate: string;
  ideaIds: string[];
  panelMemberIds: string[];
}

export interface CycleProgressEntry {
  panelMemberId: string;
  ideaId: string;
  status: 'submitted' | 'pending';
}

export const cycleService = {
  async listCycles(status?: CycleStatus): Promise<CycleSummary[]> {
    const params = status ? { status } : undefined;
    const { data } = await apiClient.get<{ cycles: CycleSummary[] }>('/cycles', { params });
    return data.cycles;
  },

  async getCycle(cycleId: string): Promise<CycleSummary> {
    const { data } = await apiClient.get<{ cycle: CycleSummary }>(`/cycles/${cycleId}`);
    return data.cycle;
  },

  async createCycle(input: CreateCycleInput): Promise<CycleSummary> {
    const { data } = await apiClient.post<{ cycle: CycleSummary }>('/cycles', input);
    return data.cycle;
  },

  async openCycle(cycleId: string): Promise<CycleSummary> {
    const { data } = await apiClient.put<{ cycle: CycleSummary }>(`/cycles/${cycleId}/open`);
    return data.cycle;
  },

  async closeCycle(cycleId: string): Promise<CycleSummary> {
    const { data } = await apiClient.put<{ cycle: CycleSummary }>(`/cycles/${cycleId}/close`);
    return data.cycle;
  },

  async archiveCycle(cycleId: string): Promise<CycleSummary> {
    const { data } = await apiClient.put<{ cycle: CycleSummary }>(`/cycles/${cycleId}/archive`);
    return data.cycle;
  },

  async getCycleProgress(cycleId: string): Promise<CycleProgressEntry[]> {
    const { data } = await apiClient.get<{ progress: CycleProgressEntry[] }>(`/cycles/${cycleId}/progress`);
    return data.progress;
  },
};
