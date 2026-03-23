import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { z } from 'zod';
import { withErrorHandler, AppError } from '../middleware/error-handler';
import { requireAuth } from '../middleware/auth-middleware';
import { analyticsService } from '../services/analytics-service';
import { logger } from '../shared/logger';

const ExportFormatSchema = z.enum(['csv', 'pdf']);

function json(statusCode: number, body: unknown): APIGatewayProxyResult {
  return { statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

export const handler = withErrorHandler(async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const ctx = await requireAuth(event, ['admin']);
  const { httpMethod, path, queryStringParameters } = event;
  logger.info('AnalyticsHandler', { method: httpMethod, path });

  const filters = {
    cycleId: queryStringParameters?.['cycleId'],
    department: queryStringParameters?.['department'],
    categoryId: queryStringParameters?.['categoryId'],
  };

  // GET /analytics/export
  if (httpMethod === 'GET' && path.endsWith('/export')) {
    const formatRaw = queryStringParameters?.['format'];
    const parseResult = ExportFormatSchema.safeParse(formatRaw);
    if (!parseResult.success) throw new AppError(400, 'format must be csv or pdf.');
    const format = parseResult.data;

    if (format === 'csv') {
      const csv = await analyticsService.exportToCsv(filters, ctx);
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="analytics.csv"' },
        body: csv,
      };
    }

    // format === 'pdf' — return HTML for browser print
    const html = await analyticsService.exportToHtml(filters, ctx);
    return { statusCode: 200, headers: { 'Content-Type': 'text/html' }, body: html };
  }

  // GET /analytics
  if (httpMethod === 'GET') {
    const result = await analyticsService.getAnalytics(filters, ctx);
    return json(200, result);
  }

  throw new AppError(404, 'Not found.');
});
