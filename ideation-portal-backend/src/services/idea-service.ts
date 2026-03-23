import { randomUUID } from 'crypto';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { s3Client } from '../shared/s3-client';
import { ideaRepository } from '../repositories/idea-repository';
import { coAuthorInvitationRepository } from '../repositories/co-author-invitation-repository';
import { fileMetadataRepository } from '../repositories/file-metadata-repository';
import { userRepository } from '../repositories/user-repository';
import { auditService } from './audit-service';
import { AppError } from '../middleware/error-handler';
import { AuthContext } from '../middleware/auth-middleware';
import { Idea, CoAuthorInvitation, FileMetadata } from '../types/idea';

const ATTACHMENTS_BUCKET = process.env.ATTACHMENTS_BUCKET ?? 'ideation-attachments';
const PRESIGNED_URL_TTL = 15 * 60; // 15 minutes
const MAX_ATTACHMENTS = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg', 'image/png', 'image/gif',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

export interface CreateIdeaInput {
  title: string;
  description: string;
  categoryId: string;
  expectedImpact: string;
  resourcesNeeded?: string;
  timeline?: string;
}

export interface UpdateIdeaInput {
  title?: string;
  description?: string;
  categoryId?: string;
  expectedImpact?: string;
  resourcesNeeded?: string;
  timeline?: string;
}

export const ideaService = {
  async createIdea(input: CreateIdeaInput, ctx: AuthContext): Promise<Idea> {
    const now = new Date().toISOString();
    const idea: Idea = {
      ideaId: randomUUID(),
      ...input,
      status: 'draft',
      authorId: ctx.userId,
      authorName: ctx.name,
      department: ctx.department,
      createdAt: now,
      updatedAt: now,
    };
    await ideaRepository.create(idea);
    return idea;
  },

  async updateIdea(ideaId: string, input: UpdateIdeaInput, ctx: AuthContext): Promise<Idea> {
    const idea = await ideaRepository.findById(ideaId);
    if (!idea) throw new AppError(404, 'Idea not found.');
    if (idea.status !== 'draft') throw new AppError(409, 'Idea cannot be edited after submission.');

    const isOwner = idea.authorId === ctx.userId;
    const isCoAuthor = idea.coAuthorIds?.includes(ctx.userId);
    if (!isOwner && !isCoAuthor) throw new AppError(403, 'Access denied.');

    return ideaRepository.update(ideaId, input);
  },

  async submitIdea(ideaId: string, ctx: AuthContext): Promise<Idea> {
    const idea = await ideaRepository.findById(ideaId);
    if (!idea) throw new AppError(404, 'Idea not found.');
    if (idea.authorId !== ctx.userId) throw new AppError(403, 'Only the idea owner can submit.');
    if (idea.status !== 'draft') throw new AppError(409, 'Idea is already submitted.');

    // Validate required fields
    if (!idea.title || !idea.description || !idea.categoryId || !idea.expectedImpact) {
      throw new AppError(400, 'All required fields must be completed before submission.');
    }

    const submitted = await ideaRepository.submitIdea(ideaId);
    await auditService.logEvent(ctx.userId, 'idea.submitted' as never, 'idea', ideaId);
    return submitted;
  },

  async getIdea(ideaId: string, ctx: AuthContext): Promise<Idea & { attachments: FileMetadata[] }> {
    const idea = await ideaRepository.findById(ideaId);
    if (!idea) throw new AppError(404, 'Idea not found.');

    // Draft visibility: only owner and co-authors
    if (idea.status === 'draft') {
      const isOwner = idea.authorId === ctx.userId;
      const isCoAuthor = idea.coAuthorIds?.includes(ctx.userId);
      if (!isOwner && !isCoAuthor) throw new AppError(404, 'Idea not found.');
    }

    const attachments = await fileMetadataRepository.listByIdeaId(ideaId);
    return { ...idea, attachments };
  },

  async listIdeas(opts: {
    categoryId?: string;
    department?: string;
    page: number;
    limit: number;
  }) {
    return ideaRepository.listFeed({
      statuses: ['submitted', 'inEvaluation'],
      ...opts,
    });
  },

  async generateUploadUrl(
    ideaId: string,
    ctx: AuthContext,
    filename: string,
    contentType: string,
  ): Promise<{ uploadUrl: string; fileId: string; s3Key: string }> {
    const idea = await ideaRepository.findById(ideaId);
    if (!idea) throw new AppError(404, 'Idea not found.');
    if (idea.status !== 'draft') throw new AppError(409, 'Attachments can only be added to draft ideas.');

    const isOwner = idea.authorId === ctx.userId;
    const isCoAuthor = idea.coAuthorIds?.includes(ctx.userId);
    if (!isOwner && !isCoAuthor) throw new AppError(403, 'Access denied.');

    if (!ALLOWED_MIME_TYPES.has(contentType)) throw new AppError(400, 'File type not allowed.');

    const count = await fileMetadataRepository.countByIdeaId(ideaId);
    if (count >= MAX_ATTACHMENTS) throw new AppError(409, `Maximum ${MAX_ATTACHMENTS} attachments per idea.`);

    const fileId = randomUUID();
    const s3Key = `attachments/${ideaId}/${fileId}-${filename}`;

    const command = new PutObjectCommand({
      Bucket: ATTACHMENTS_BUCKET,
      Key: s3Key,
      ContentType: contentType,
    });
    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: PRESIGNED_URL_TTL });

    const metadata: FileMetadata = {
      fileId,
      ideaId,
      uploaderId: ctx.userId,
      filename,
      contentType,
      s3Key,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    await fileMetadataRepository.create(metadata);

    return { uploadUrl, fileId, s3Key };
  },

  async inviteCoAuthor(ideaId: string, inviteeId: string, ctx: AuthContext): Promise<CoAuthorInvitation> {
    const idea = await ideaRepository.findById(ideaId);
    if (!idea) throw new AppError(404, 'Idea not found.');
    if (idea.status !== 'draft') throw new AppError(409, 'Co-authors can only be added to draft ideas.');
    if (idea.authorId !== ctx.userId) throw new AppError(403, 'Only the idea owner can invite co-authors.');
    if (inviteeId === ctx.userId) throw new AppError(400, 'You cannot invite yourself as a co-author.');

    const invitee = await userRepository.findById(inviteeId);
    if (!invitee || invitee.status !== 'active') throw new AppError(404, 'User not found.');

    const existing = await coAuthorInvitationRepository.findByIdeaAndInvitee(ideaId, inviteeId);
    if (existing) throw new AppError(409, 'An invitation for this user already exists.');

    const invitation: CoAuthorInvitation = {
      invitationId: randomUUID(),
      ideaId,
      ownerId: ctx.userId,
      inviteeId,
      status: 'pending',
      expiresAt: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
      createdAt: new Date().toISOString(),
    };
    await coAuthorInvitationRepository.create(invitation);
    return invitation;
  },

  async acceptCoAuthorInvitation(invitationId: string, ctx: AuthContext): Promise<void> {
    const inv = await coAuthorInvitationRepository.findById(invitationId);
    if (!inv) throw new AppError(404, 'Invitation not found.');
    if (inv.inviteeId !== ctx.userId) throw new AppError(403, 'Access denied.');
    if (inv.status !== 'pending') throw new AppError(409, 'Invitation is no longer valid.');
    if (inv.expiresAt < Math.floor(Date.now() / 1000)) throw new AppError(409, 'Invitation has expired.');

    await coAuthorInvitationRepository.updateStatus(invitationId, 'accepted');
    await ideaRepository.addCoAuthor(inv.ideaId, ctx.userId);
  },

  async removeCoAuthor(ideaId: string, coAuthorId: string, ctx: AuthContext): Promise<void> {
    const idea = await ideaRepository.findById(ideaId);
    if (!idea) throw new AppError(404, 'Idea not found.');
    if (idea.status !== 'draft') throw new AppError(409, 'Co-authors can only be removed from draft ideas.');
    if (idea.authorId !== ctx.userId) throw new AppError(403, 'Only the idea owner can remove co-authors.');

    await ideaRepository.removeCoAuthor(ideaId, coAuthorId);
    await coAuthorInvitationRepository.revokeByIdeaAndInvitee(ideaId, coAuthorId);
  },
};
