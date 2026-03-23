import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { z } from 'zod';
import { withErrorHandler, AppError } from '../middleware/error-handler';
import { requireAuth } from '../middleware/auth-middleware';
import { userService } from '../services/user-service';
import { logger } from '../shared/logger';

const RoleEnum = z.enum(['employee', 'panel_member', 'admin']);

const CreateUserSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email().max(254),
  department: z.string().min(1).max(100),
  role: RoleEnum,
  password: z.string().min(8).max(128),
});

const UpdateUserSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  department: z.string().min(1).max(100).optional(),
  role: RoleEnum.optional(),
  password: z.string().min(8).max(128).optional(),
});

function parseBody(event: APIGatewayProxyEvent): unknown {
  try { return JSON.parse(event.body ?? '{}'); } catch { throw new AppError(400, 'Invalid JSON body.'); }
}

function json(statusCode: number, body: unknown): APIGatewayProxyResult {
  return { statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

export const handler = withErrorHandler(async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const ctx = await requireAuth(event, ['admin']);
  const { httpMethod, pathParameters, queryStringParameters } = event;
  const userId = pathParameters?.['userId'];
  logger.info('UserHandler', { method: httpMethod, userId });

  // POST /users — create
  if (httpMethod === 'POST' && !userId) {
    const input = CreateUserSchema.parse(parseBody(event));
    const user = await userService.createUser(input, ctx.userId);
    return json(201, { user });
  }

  // GET /users — list
  if (httpMethod === 'GET' && !userId) {
    const page = parseInt(queryStringParameters?.['page'] ?? '1', 10);
    const limit = parseInt(queryStringParameters?.['limit'] ?? '20', 10);
    const result = await userService.listUsers(page, limit);
    return json(200, result);
  }

  // GET /users/:userId
  if (httpMethod === 'GET' && userId) {
    const user = await userService.getUser(userId);
    return json(200, { user });
  }

  // PUT /users/:userId/deactivate
  if (httpMethod === 'PUT' && userId && event.path.endsWith('/deactivate')) {
    await userService.deactivateUser(userId, ctx.userId);
    return json(200, { success: true });
  }

  // PUT /users/:userId/reactivate
  if (httpMethod === 'PUT' && userId && event.path.endsWith('/reactivate')) {
    await userService.reactivateUser(userId, ctx.userId);
    return json(200, { success: true });
  }

  // PUT /users/:userId — update
  if (httpMethod === 'PUT' && userId) {
    const input = UpdateUserSchema.parse(parseBody(event));
    const user = await userService.updateUser(userId, input, ctx.userId);
    return json(200, { user });
  }

  // DELETE /users/:userId
  if (httpMethod === 'DELETE' && userId) {
    await userService.deleteUser(userId, ctx.userId);
    return json(200, { success: true });
  }

  throw new AppError(404, 'Not found.');
});
