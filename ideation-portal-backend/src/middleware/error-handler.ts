import { APIGatewayProxyResult } from 'aws-lambda';
import { logger } from '../shared/logger';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

type HandlerFn = (...args: unknown[]) => Promise<APIGatewayProxyResult>;

/**
 * Wraps a Lambda handler with global error handling.
 * - AppError → returns its statusCode + message as JSON
 * - Unknown errors → logs and returns 500
 */
export function withErrorHandler(handler: HandlerFn): HandlerFn {
  return async (...args: unknown[]): Promise<APIGatewayProxyResult> => {
    try {
      return await handler(...args);
    } catch (err) {
      if (err instanceof AppError) {
        return {
          statusCode: err.statusCode,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ error: err.message }),
        };
      }
      logger.error('Unhandled error', { error: err });
      return {
        statusCode: 500,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Internal server error.' }),
      };
    }
  };
}
