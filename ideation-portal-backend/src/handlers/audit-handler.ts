import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { z } from 'zod';
import { withErrorHandler } from '../middleware/error-handler';
import { authMiddleware } from '../middleware/auth-middleware';
import { auditRepository } from '../repositories/audit-repository';
import { Logger } from '../shared/logger';

const AUDIT_ACTION_TYPES = [
  'user.created', 'user.updated', 'user.deleted', 'user.role_changed',
  'user.deactivated', 'user.reactivated', 'cycle.created', 'cycle.opened',
  'cycle.closed', 'cycle.archived', 'score.unlocked', 'recognition.awarded',
  'category.created', 'category.updated', 'category.deactivated',
] as const;

const AuditQuerySchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  actionType: z.enum(AUDIT_ACTION_TYPES).optional(),
  actorId: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  lastKey: z.string().optional(),
});

const handlerFn = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const logger = new Logger('audit-handler', event.requestContext?.requestId);
  const headers = { 'Content-Type': 'application/json' };

  const claims = await authMiddleware(event, ['admin']);
  logger.info('Audit log query', { sub: claims.sub });

  const qs = event.queryStringParameters ?? {};
  const params = AuditQuerySchema.parse({
    startDate: qs['startDate'],
    endDate: qs['endDate'],
    actionType: qs['actionType'],
    actorId: qs['actorId'],
    limit: qs['limit'],
    lastKey: qs['lastKey'],
  });

  // Validate date range max 90 days
  const start = new Date(params.startDate);
  const end = new Date(params.endDate);
  const diffDays = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays < 0) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'startDate must be before endDate' }) };
  }
  if (diffDays > 90) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Date range cannot exceed 90 days' }) };
  }

  const result = await auditRepository.queryAuditLog(params);
  return { statusCode: 200, headers, body: JSON.stringify(result) };
};

export const handler: ReturnType<typeof withErrorHandler> = withErrorHandler(handlerFn as never, 'audit-handler');
