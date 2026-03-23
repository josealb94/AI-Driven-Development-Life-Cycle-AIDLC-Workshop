import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { withErrorHandler, AppError } from '../middleware/error-handler';
import { requireAuth } from '../middleware/auth-middleware';
import { dashboardService } from '../services/dashboard-service';
import { logger } from '../shared/logger';

function json(statusCode: number, body: unknown): APIGatewayProxyResult {
  return { statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

export const handler = withErrorHandler(async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const ctx = await requireAuth(event, ['panel_member', 'admin']);
  const { httpMethod, pathParameters, queryStringParameters } = event;
  const cycleId = pathParameters?.['cycleId'];
  logger.info('DashboardHandler', { method: httpMethod });

  if (!cycleId) throw new AppError(400, 'cycleId is required.');

  // GET /cycles/:cycleId/dashboard
  if (httpMethod === 'GET') {
    const filters = {
      department: queryStringParameters?.['department'],
      categoryId: queryStringParameters?.['categoryId'],
    };
    const result = await dashboardService.getLeaderboard(cycleId, filters, ctx);
    return json(200, result);
  }

  throw new AppError(404, 'Not found.');
});
