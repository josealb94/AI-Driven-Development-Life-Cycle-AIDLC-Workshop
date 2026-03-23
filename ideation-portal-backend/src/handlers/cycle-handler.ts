import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { z } from 'zod';
import { withErrorHandler, AppError } from '../middleware/error-handler';
import { requireAuth } from '../middleware/auth-middleware';
import { evaluationCycleService } from '../services/evaluation-cycle-service';
import { logger } from '../shared/logger';
import { CycleStatus } from '../types/cycle';

const CreateCycleSchema = z.object({
  name: z.string().min(1).max(200),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  ideaIds: z.array(z.string().uuid()).min(1).max(100),
  panelMemberIds: z.array(z.string().uuid()).min(1).max(20),
}).refine((d) => d.endDate > d.startDate, { message: 'endDate must be after startDate' });

function parseBody(event: APIGatewayProxyEvent): unknown {
  try { return JSON.parse(event.body ?? '{}'); } catch { throw new AppError(400, 'Invalid JSON body.'); }
}

function json(statusCode: number, body: unknown): APIGatewayProxyResult {
  return { statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

export const handler = withErrorHandler(async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const { httpMethod, path, pathParameters, queryStringParameters } = event;
  const cycleId = pathParameters?.['cycleId'];
  logger.info('CycleHandler', { method: httpMethod, path });

  // POST /cycles — Admin only
  if (httpMethod === 'POST' && !cycleId) {
    const ctx = await requireAuth(event, ['admin']);
    const input = CreateCycleSchema.parse(parseBody(event));
    const cycle = await evaluationCycleService.createCycle(input, ctx);
    return json(201, { cycle });
  }

  // GET /cycles — Admin + Panel Member
  if (httpMethod === 'GET' && !cycleId) {
    await requireAuth(event, ['admin', 'panel_member']);
    const statusFilter = queryStringParameters?.['status'] as CycleStatus | undefined;
    const cycles = await evaluationCycleService.listCycles(statusFilter);
    return json(200, { cycles });
  }

  // GET /cycles/:cycleId — Admin + Panel Member
  if (httpMethod === 'GET' && cycleId && !path.includes('/progress')) {
    await requireAuth(event, ['admin', 'panel_member']);
    const cycle = await evaluationCycleService.getCycle(cycleId);
    return json(200, { cycle });
  }

  // GET /cycles/:cycleId/progress — Admin only
  if (httpMethod === 'GET' && cycleId && path.endsWith('/progress')) {
    await requireAuth(event, ['admin']);
    const progress = await evaluationCycleService.getCycleProgress(cycleId);
    return json(200, { progress });
  }

  // PUT /cycles/:cycleId/open — Admin only
  if (httpMethod === 'PUT' && cycleId && path.endsWith('/open')) {
    const ctx = await requireAuth(event, ['admin']);
    const cycle = await evaluationCycleService.openCycle(cycleId, ctx);
    return json(200, { cycle });
  }

  // PUT /cycles/:cycleId/close — Admin only
  if (httpMethod === 'PUT' && cycleId && path.endsWith('/close')) {
    const ctx = await requireAuth(event, ['admin']);
    const cycle = await evaluationCycleService.closeCycle(cycleId, ctx);
    return json(200, { cycle });
  }

  // PUT /cycles/:cycleId/archive — Admin only
  if (httpMethod === 'PUT' && cycleId && path.endsWith('/archive')) {
    const ctx = await requireAuth(event, ['admin']);
    const cycle = await evaluationCycleService.archiveCycle(cycleId, ctx);
    return json(200, { cycle });
  }

  throw new AppError(404, 'Not found.');
});
