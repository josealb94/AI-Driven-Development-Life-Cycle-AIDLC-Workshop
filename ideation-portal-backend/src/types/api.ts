import { APIGatewayProxyResult } from 'aws-lambda';
import { securityHeaders } from '../middleware/error-handler';

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  nextToken?: string;
}

export function ok(body: unknown, statusCode = 200): APIGatewayProxyResult {
  return {
    statusCode,
    headers: securityHeaders(),
    body: JSON.stringify(body),
  };
}

export function created(body: unknown): APIGatewayProxyResult {
  return ok(body, 201);
}

export function noContent(): APIGatewayProxyResult {
  return { statusCode: 204, headers: securityHeaders(), body: '' };
}
