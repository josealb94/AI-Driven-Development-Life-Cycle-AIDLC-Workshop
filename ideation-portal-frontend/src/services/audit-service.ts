import api from './api';

export interface AuditLogEntry {
  date: string;
  timestampEventId: string;
  actorId: string;
  actionType: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}

export interface AuditQueryParams {
  startDate: string;
  endDate: string;
  actionType?: string;
  actorId?: string;
  limit?: number;
  lastKey?: string;
}

export interface AuditQueryResult {
  entries: AuditLogEntry[];
  lastKey?: string;
}

export const auditService = {
  async listAuditLog(params: AuditQueryParams): Promise<AuditQueryResult> {
    const query = new URLSearchParams();
    query.set('startDate', params.startDate);
    query.set('endDate', params.endDate);
    if (params.actionType) query.set('actionType', params.actionType);
    if (params.actorId) query.set('actorId', params.actorId);
    if (params.limit) query.set('limit', String(params.limit));
    if (params.lastKey) query.set('lastKey', params.lastKey);
    const res = await api.get<AuditQueryResult>(`/audit?${query.toString()}`);
    return res.data;
  },
};
