import { docClient } from '../shared/dynamodb-client';
import { QueryCommand } from '@aws-sdk/lib-dynamodb';
import { AuditActionType, AuditLogEntry } from '../types/audit';

const TABLE = process.env.AUDIT_LOG_TABLE ?? 'ideation-audit-log';
const MAX_DAYS = 90;

export interface AuditQueryParams {
  startDate: string;       // YYYY-MM-DD
  endDate: string;         // YYYY-MM-DD
  actionType?: AuditActionType;
  actorId?: string;
  limit?: number;
  lastKey?: string;        // opaque base64 cursor
}

export interface AuditQueryResult {
  entries: AuditLogEntry[];
  lastKey?: string;
}

function dateRange(start: string, end: string): string[] {
  const dates: string[] = [];
  const cur = new Date(start);
  const last = new Date(end);
  while (cur <= last) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

export const auditRepository = {
  async queryAuditLog(params: AuditQueryParams): Promise<AuditQueryResult> {
    const limit = Math.min(params.limit ?? 50, 100);
    const dates = dateRange(params.startDate, params.endDate).slice(0, MAX_DAYS);

    // Decode cursor to determine starting date partition
    let startFromDate: string | undefined;
    let exclusiveStartKey: Record<string, unknown> | undefined;
    if (params.lastKey) {
      try {
        const decoded = JSON.parse(Buffer.from(params.lastKey, 'base64').toString('utf-8')) as {
          date: string;
          key: Record<string, unknown>;
        };
        startFromDate = decoded.date;
        exclusiveStartKey = decoded.key;
      } catch { /* invalid cursor — start from beginning */ }
    }

    const entries: AuditLogEntry[] = [];
    let remaining = limit;
    let newLastKey: string | undefined;

    // Build filter expression for optional filters
    const filterParts: string[] = [];
    const filterNames: Record<string, string> = {};
    const filterValues: Record<string, unknown> = {};

    if (params.actionType) {
      filterParts.push('actionType = :at');
      filterValues[':at'] = params.actionType;
    }
    if (params.actorId) {
      filterParts.push('actorId = :aid');
      filterValues[':aid'] = params.actorId;
    }

    const filterExpression = filterParts.length ? filterParts.join(' AND ') : undefined;

    for (const date of dates) {
      if (startFromDate && date < startFromDate) continue;

      const queryParams: Parameters<typeof QueryCommand>[0] = {
        TableName: TABLE,
        KeyConditionExpression: '#d = :date',
        ExpressionAttributeNames: { '#d': 'date', ...filterNames },
        ExpressionAttributeValues: { ':date': date, ...filterValues },
        Limit: remaining,
        ScanIndexForward: false, // newest first
        ...(filterExpression ? { FilterExpression: filterExpression } : {}),
        ...(date === startFromDate && exclusiveStartKey ? { ExclusiveStartKey: exclusiveStartKey } : {}),
      };

      const res = await docClient.send(new QueryCommand(queryParams));
      const items = (res.Items ?? []) as AuditLogEntry[];
      entries.push(...items);
      remaining -= items.length;

      if (res.LastEvaluatedKey) {
        newLastKey = Buffer.from(JSON.stringify({ date, key: res.LastEvaluatedKey })).toString('base64');
        break;
      }

      if (remaining <= 0) break;
    }

    return { entries, lastKey: newLastKey };
  },
};
