import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { withErrorHandler, AppError } from '../middleware/error-handler';
import { requireAuth } from '../middleware/auth-middleware';
import { commentRepository } from '../repositories/comment-repository';
import { ideaRepository } from '../repositories/idea-repository';
import { logger } from '../shared/logger';
import { Comment } from '../types/idea';

const CreateCommentSchema = z.object({ content: z.string().min(1).max(1000) });

function parseBody(event: APIGatewayProxyEvent): unknown {
  try { return JSON.parse(event.body ?? '{}'); } catch { throw new AppError(400, 'Invalid JSON body.'); }
}

function json(statusCode: number, body: unknown): APIGatewayProxyResult {
  return { statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

export const handler = withErrorHandler(async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const ctx = await requireAuth(event);
  const { httpMethod, pathParameters } = event;
  const ideaId = pathParameters?.['ideaId'];
  const commentId = pathParameters?.['commentId'];
  if (!ideaId) throw new AppError(400, 'ideaId is required.');
  logger.info('CommentHandler', { method: httpMethod, ideaId });

  // POST /ideas/:ideaId/comments
  if (httpMethod === 'POST') {
    const idea = await ideaRepository.findById(ideaId);
    if (!idea || idea.status === 'draft') throw new AppError(404, 'Idea not found.');

    const input = CreateCommentSchema.parse(parseBody(event));
    const comment: Comment = {
      commentId: randomUUID(),
      ideaId,
      authorId: ctx.userId,
      authorName: ctx.name,
      content: input.content,
      createdAt: new Date().toISOString(),
    };
    await commentRepository.create(comment);
    return json(201, { comment });
  }

  // GET /ideas/:ideaId/comments
  if (httpMethod === 'GET') {
    const idea = await ideaRepository.findById(ideaId);
    if (!idea) throw new AppError(404, 'Idea not found.');
    // Draft: only owner/co-author can see comments (though there shouldn't be any)
    if (idea.status === 'draft') {
      const isOwner = idea.authorId === ctx.userId;
      const isCoAuthor = idea.coAuthorIds?.includes(ctx.userId);
      if (!isOwner && !isCoAuthor) throw new AppError(404, 'Idea not found.');
    }
    const comments = await commentRepository.listByIdeaId(ideaId);
    return json(200, { comments });
  }

  // DELETE /ideas/:ideaId/comments/:commentId
  if (httpMethod === 'DELETE' && commentId) {
    const comment = await commentRepository.findById(commentId);
    if (!comment || comment.ideaId !== ideaId) throw new AppError(404, 'Comment not found.');
    if (comment.authorId !== ctx.userId && ctx.role !== 'admin') throw new AppError(403, 'Access denied.');
    await commentRepository.delete(commentId);
    return json(200, { success: true });
  }

  throw new AppError(404, 'Not found.');
});
