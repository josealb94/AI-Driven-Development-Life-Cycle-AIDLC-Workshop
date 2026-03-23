export type IdeaStatus = 'draft' | 'submitted' | 'inEvaluation' | 'evaluated';
export type InvitationStatus = 'pending' | 'accepted' | 'revoked';
export type FileStatus = 'pending' | 'uploaded';

export interface Idea {
  ideaId: string;
  title: string;
  description: string;
  categoryId: string;
  expectedImpact: string;
  resourcesNeeded?: string;
  timeline?: string;
  status: IdeaStatus;
  authorId: string;
  authorName: string;       // denormalized
  department: string;       // auto-set from JWT
  coAuthorIds?: string[];   // DynamoDB StringSet — accepted co-authors
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CoAuthorInvitation {
  invitationId: string;
  ideaId: string;
  ownerId: string;
  inviteeId: string;
  status: InvitationStatus;
  expiresAt: number;        // epoch seconds (DynamoDB TTL)
  createdAt: string;
}

export interface FileMetadata {
  fileId: string;
  ideaId: string;
  uploaderId: string;
  filename: string;
  contentType: string;
  s3Key: string;
  sizeBytes?: number;
  status: FileStatus;
  createdAt: string;
}

export interface Comment {
  commentId: string;
  ideaId: string;
  authorId: string;
  authorName: string;       // denormalized
  content: string;
  createdAt: string;
}

export interface Category {
  categoryId: string;
  name: string;
  description?: string;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}
