import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { z } from 'zod';
import { withErrorHandler, AppError } from '../middleware/error-handler';
import { requireAuth } from '../middleware/auth-middleware';
import { recognitionService } from '../services/recognition-service';
import { logger } from '../shared/logger';

const AwardSchema = z.object({
  overrides: z.array(z.string().uuid()).max(3).optional(),
});

function parseBody(event: APIGatewayProxyEvent): unknown {
  try { return JSON.parse(event.body ?? '{}'); } catch { throw new AppError(400, 'Invalid JSON body.'); }
}

function json(statusCode: number, body: unknown): APIGatewayProxyResult {
  return { statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

export const handler = withErrorHandler(async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const { httpMethod, path, pathParameters, queryStringParameters } = event;
  const cycleId = pathParameters?.['cycleId'];
  logger.info('RecognitionHandler', { method: httpMethod, path });

  // GET /recognition — all authenticated users
  if (httpMethod === 'GET' && !cycleId) {
    await requireAuth(event, ['employee', 'panel_member', 'admin']);
    const cycleFilter = queryStringParameters?.['cycleId'];
    const awards = await recognitionService.getRecognitionWall(cycleFilter);
    return json(200, { awards });
  }

  // GET /cycles/:cycleId/recognition/top — admin only
  if (httpMethod === 'GET' && cycleId && path.endsWith('/top')) {
    await requireAuth(event, ['admin']);
    const topIdeas = await recognitionService.getTopIdeas(cycleId);
    return json(200, { topIdeas });
  }

  // POST /cycles/:cycleId/recognition/award — admin only
  if (httpMethod === 'POST' && cycleId && path.endsWith('/award')) {
    const ctx = await requireAuth(event, ['admin']);
    const input = AwardSchema.parse(parseBody(event));
    const awards = await recognitionService.awardRecognition(cycleId, input, ctx);
    return json(201, { awards });
  }

  throw new AppError(404, 'Not found.');
});
