import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { z } from 'zod';
import { withErrorHandler, AppError } from '../middleware/error-handler';
import { requireAuth } from '../middleware/auth-middleware';
import { scoringService } from '../services/scoring-service';
import { logger } from '../shared/logger';

const SubmitScoreSchema = z.object({
  feasibility: z.number().int().min(0).max(100),
  impact: z.number().int().min(0).max(100),
  innovation: z.number().int().min(0).max(100),
  justification: z.string().min(1).max(2000),
});

function parseBody(event: APIGatewayProxyEvent): unknown {
  try { return JSON.parse(event.body ?? '{}'); } catch { throw new AppError(400, 'Invalid JSON body.'); }
}

function json(statusCode: number, body: unknown): APIGatewayProxyResult {
  return { statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

export const handler = withErrorHandler(async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const { httpMethod, path, pathParameters } = event;
  const cycleId = pathParameters?.['cycleId'];
  const ideaId = pathParameters?.['ideaId'];
  const scoreId = pathParameters?.['scoreId'];
  logger.info('ScoreHandler', { method: httpMethod, path });

  if (!cycleId || !ideaId) throw new AppError(400, 'cycleId and ideaId are required.');

  // POST /cycles/:cycleId/ideas/:ideaId/scores — Panel Member
  if (httpMethod === 'POST' && !scoreId) {
    const ctx = await requireAuth(event, ['panel_member']);
    const input = SubmitScoreSchema.parse(parseBody(event));
    const score = await scoringService.submitScore(cycleId, ideaId, input, ctx);
    return json(201, { score });
  }

  // GET /cycles/:cycleId/ideas/:ideaId/scores — Panel Member + Admin
  if (httpMethod === 'GET' && !scoreId) {
    const ctx = await requireAuth(event, ['panel_member', 'admin']);
    const result = await scoringService.getScores(cycleId, ideaId, ctx);
    return json(200, result);
  }

  // PUT /cycles/:cycleId/ideas/:ideaId/scores/:scoreId/unlock — Admin only
  if (httpMethod === 'PUT' && scoreId && path.endsWith('/unlock')) {
    const ctx = await requireAuth(event, ['admin']);
    await scoringService.unlockScore(cycleId, ideaId, scoreId, ctx);
    return json(200, { success: true });
  }

  throw new AppError(404, 'Not found.');
});
