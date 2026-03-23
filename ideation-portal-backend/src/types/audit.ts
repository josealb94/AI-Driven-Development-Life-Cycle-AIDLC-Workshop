export type AuditActionType =
  | 'user.created'
  | 'user.updated'
  | 'user.deleted'
  | 'user.role_changed'
  | 'user.deactivated'
  | 'user.reactivated'
  | 'cycle.created'
  | 'cycle.opened'
  | 'cycle.closed'
  | 'cycle.archived'
  | 'score.unlocked'
  | 'recognition.awarded'
  | 'category.created'
  | 'category.updated'
  | 'category.deactivated';

export interface AuditLogEntry {
  date: string;             // YYYY-MM-DD (partition key)
  timestampEventId: string; // ISO timestamp + "#" + eventId (sort key)
  actorId: string;
  actionType: AuditActionType;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}
