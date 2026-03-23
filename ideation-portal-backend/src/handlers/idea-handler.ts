import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { z } from 'zod';
import { withErrorHandler, AppError } from '../middleware/error-handler';
import { requireAuth } from '../middleware/auth-middleware';
import { ideaService } from '../services/idea-service';
import { logger } from '../shared/logger';

const CreateIdeaSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(5000),
  categoryId: z.string().uuid(),
  expectedImpact: z.string().min(1).max(500),
  resourcesNeeded: z.string().max(500).optional(),
  timeline: z.string().max(200).optional(),
});

const UpdateIdeaSchema = CreateIdeaSchema.partial();

const UploadUrlSchema = z.object({
  filename: z.string().min(1).max(255),
  contentType: z.string().min(1),
});

const InviteCoAuthorSchema = z.object({ userId: z.string().uuid() });
const AcceptInvitationSchema = z.object({ invitationId: z.string().uuid() });

function parseBody(event: APIGatewayProxyEvent): unknown {
  try { return JSON.parse(event.body ?? '{}'); } catch { throw new AppError(400, 'Invalid JSON body.'); }
}

function json(statusCode: number, body: unknown): APIGatewayProxyResult {
  return { statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

export const handler = withErrorHandler(async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const ctx = await requireAuth(event);
  const { httpMethod, path, pathParameters, queryStringParameters } = event;
  const ideaId = pathParameters?.['ideaId'];
  logger.info('IdeaHandler', { method: httpMethod, path });

  // POST /ideas
  if (httpMethod === 'POST' && !ideaId) {
    const input = CreateIdeaSchema.parse(parseBody(event));
    const idea = await ideaService.createIdea(input, ctx);
    return json(201, { idea });
  }

  // GET /ideas
  if (httpMethod === 'GET' && !ideaId) {
    const page = parseInt(queryStringParameters?.['page'] ?? '1', 10);
    const limit = Math.min(parseInt(queryStringParameters?.['limit'] ?? '20', 10), 50);
    const result = await ideaService.listIdeas({
      categoryId: queryStringParameters?.['categoryId'],
      department: queryStringParameters?.['department'],
      page, limit,
    });
    return json(200, result);
  }

  // GET /ideas/:ideaId
  if (httpMethod === 'GET' && ideaId && !path.includes('/')) {
    const idea = await ideaService.getIdea(ideaId, ctx);
    return json(200, { idea });
  }

  // PUT /ideas/:ideaId
  if (httpMethod === 'PUT' && ideaId && !path.match(/\/(submit|co-authors|attachments)/)) {
    const input = UpdateIdeaSchema.parse(parseBody(event));
    const idea = await ideaService.updateIdea(ideaId, input, ctx);
    return json(200, { idea });
  }

  // POST /ideas/:ideaId/submit
  if (httpMethod === 'POST' && ideaId && path.endsWith('/submit')) {
    const idea = await ideaService.submitIdea(ideaId, ctx);
    return json(200, { idea });
  }

  // POST /ideas/:ideaId/attachments/upload-url
  if (httpMethod === 'POST' && ideaId && path.endsWith('/upload-url')) {
    const input = UploadUrlSchema.parse(parseBody(event));
    const result = await ideaService.generateUploadUrl(ideaId, ctx, input.filename, input.contentType);
    return json(200, result);
  }

  // POST /ideas/:ideaId/co-authors (invite)
  if (httpMethod === 'POST' && ideaId && path.endsWith('/co-authors')) {
    const input = InviteCoAuthorSchema.parse(parseBody(event));
    const invitation = await ideaService.inviteCoAuthor(ideaId, input.userId, ctx);
    return json(201, { invitation });
  }

  // POST /ideas/:ideaId/co-authors/accept
  if (httpMethod === 'POST' && ideaId && path.endsWith('/co-authors/accept')) {
    const input = AcceptInvitationSchema.parse(parseBody(event));
    await ideaService.acceptCoAuthorInvitation(input.invitationId, ctx);
    return json(200, { success: true });
  }

  // DELETE /ideas/:ideaId/co-authors/:coAuthorId
  if (httpMethod === 'DELETE' && ideaId && path.includes('/co-authors/')) {
    const coAuthorId = path.split('/co-authors/')[1];
    await ideaService.removeCoAuthor(ideaId, coAuthorId, ctx);
    return json(200, { success: true });
  }

  throw new AppError(404, 'Not found.');
});
