import { apiClient } from './api-client';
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

export const analyticsService = {
  async getAnalytics(filters?: AnalyticsFilters): Promise<AnalyticsResponse> {
    const { data } = await apiClient.get<AnalyticsResponse>('/analytics', { params: filters });
    return data;
  },

  async exportCsv(filters?: AnalyticsFilters): Promise<void> {
    const response = await apiClient.get('/analytics/export', {
      params: { ...filters, format: 'csv' },
      responseType: 'blob',
    });
    const url = URL.createObjectURL(new Blob([response.data as BlobPart], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'analytics.csv';
    a.click();
    URL.revokeObjectURL(url);
  },

  async exportPdf(filters?: AnalyticsFilters): Promise<void> {
    const response = await apiClient.get<string>('/analytics/export', {
      params: { ...filters, format: 'pdf' },
    });
    const win = window.open('', '_blank');
    if (win) {
      win.document.write(response.data);
      win.document.close();
    }
  },
};
