import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { z } from 'zod';
import { withErrorHandler } from '../middleware/error-handler';
import { authMiddleware } from '../middleware/auth-middleware';
import { categoryService } from '../services/category-service';
import { Logger } from '../shared/logger';

const CreateCategorySchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
});

const UpdateCategorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
});

const handlerFn = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const logger = new Logger('category-handler', event.requestContext?.requestId);
  const { method, resource } = { method: event.httpMethod, resource: event.resource };
  const headers = { 'Content-Type': 'application/json' };

  // GET /categories — authenticated (active only for non-admin)
  if (method === 'GET' && resource === '/categories') {
    const claims = await authMiddleware(event);
    const isAdmin = claims.role === 'admin';
    const categories = await categoryService.listCategories(isAdmin);
    return { statusCode: 200, headers, body: JSON.stringify({ categories }) };
  }

  // All other routes require Admin
  const claims = await authMiddleware(event, ['admin']);
  logger.info('Admin action', { sub: claims.sub, method, resource });

  // POST /categories
  if (method === 'POST' && resource === '/categories') {
    const body = CreateCategorySchema.parse(JSON.parse(event.body ?? '{}'));
    const category = await categoryService.createCategory(claims.sub, body);
    return { statusCode: 201, headers, body: JSON.stringify({ category }) };
  }

  const categoryId = event.pathParameters?.categoryId;
  if (!categoryId) return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing categoryId' }) };

  // PUT /categories/:categoryId
  if (method === 'PUT' && resource === '/categories/{categoryId}') {
    const body = UpdateCategorySchema.parse(JSON.parse(event.body ?? '{}'));
    const category = await categoryService.updateCategory(claims.sub, categoryId, body);
    return { statusCode: 200, headers, body: JSON.stringify({ category }) };
  }

  // PUT /categories/:categoryId/deactivate
  if (method === 'PUT' && resource === '/categories/{categoryId}/deactivate') {
    await categoryService.deactivateCategory(claims.sub, categoryId);
    return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
  }

  return { statusCode: 404, headers, body: JSON.stringify({ error: 'Not found' }) };
};

export const handler: ReturnType<typeof withErrorHandler> = withErrorHandler(handlerFn as never, 'category-handler');
