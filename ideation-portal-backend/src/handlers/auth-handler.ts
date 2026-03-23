import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { z } from 'zod';
import { withErrorHandler, AppError } from '../middleware/error-handler';
import { requireAuth } from '../middleware/auth-middleware';
import { authService } from '../services/auth-service';
import { logger } from '../shared/logger';

const LoginSchema = z.object({
  username: z.string().min(1).max(100),
  password: z.string().min(1).max(128),
});

const RefreshSchema = z.object({
  refreshToken: z.string().min(1),
});

function parseBody(event: APIGatewayProxyEvent): unknown {
  try {
    return JSON.parse(event.body ?? '{}');
  } catch {
    throw new AppError(400, 'Invalid JSON body.');
  }
}

function json(statusCode: number, body: unknown): APIGatewayProxyResult {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

export const handler = withErrorHandler(async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const { httpMethod, path } = event;
  logger.info('AuthHandler', { method: httpMethod, path });

  // POST /auth/login
  if (httpMethod === 'POST' && path.endsWith('/login')) {
    const input = LoginSchema.parse(parseBody(event));
    const result = await authService.authenticate(input.username, input.password);
    return json(200, result);
  }

  // POST /auth/refresh
  if (httpMethod === 'POST' && path.endsWith('/refresh')) {
    const input = RefreshSchema.parse(parseBody(event));
    const result = await authService.refreshSession(input.refreshToken);
    return json(200, result);
  }

  // POST /auth/logout
  if (httpMethod === 'POST' && path.endsWith('/logout')) {
    const ctx = await requireAuth(event);
    await authService.invalidateSession(ctx.userId);
    return json(200, { success: true });
  }

  throw new AppError(404, 'Not found.');
});
