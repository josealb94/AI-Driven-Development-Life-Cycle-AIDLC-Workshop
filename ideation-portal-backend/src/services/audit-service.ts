import { docClient } from '../shared/dynamodb-client';
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { AuditActionType, AuditLogEntry } from '../types/audit';
import { randomUUID } from 'crypto';

const TABLE = process.env.AUDIT_LOG_TABLE ?? 'ideation-audit-log';

export const auditService = {
  async logEvent(
    actorId: string,
    actionType: AuditActionType,
    entityType: string,
    entityId: string,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    const now = new Date().toISOString();
    const entry: AuditLogEntry = {
      date: now.slice(0, 10),                    // YYYY-MM-DD (partition key)
      timestampEventId: `${now}#${randomUUID()}`, // sort key
      actorId,
      actionType,
      entityType,
      entityId,
      metadata: metadata ?? {},
    };
    await docClient.send(new PutCommand({ TableName: TABLE, Item: entry }));
  },
};
