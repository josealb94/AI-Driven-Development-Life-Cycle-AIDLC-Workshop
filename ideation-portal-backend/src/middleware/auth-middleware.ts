import { APIGatewayProxyEvent } from 'aws-lambda';
import { AppError } from './error-handler';
import { authService } from '../services/auth-service';

export type UserRole = 'employee' | 'panel_member' | 'admin';

export interface AuthContext {
  userId: string;
  name: string;
  role: UserRole;
  department: string;
}

/**
 * Validates the Bearer JWT from the Authorization header.
 * Throws AppError(401) if missing/invalid, AppError(403) if role not allowed.
 */
export async function requireAuth(
  event: APIGatewayProxyEvent,
  allowedRoles: UserRole[] = ['employee', 'panel_member', 'admin'],
): Promise<AuthContext> {
  const authHeader = event.headers['Authorization'] ?? event.headers['authorization'];
  if (!authHeader?.startsWith('Bearer ')) {
    throw new AppError(401, 'Authentication required.');
  }

  const token = authHeader.slice(7);
  const ctx = await authService.verifyToken(token);

  if (!allowedRoles.includes(ctx.role)) {
    throw new AppError(403, 'Access denied.');
  }

  return ctx;
}
