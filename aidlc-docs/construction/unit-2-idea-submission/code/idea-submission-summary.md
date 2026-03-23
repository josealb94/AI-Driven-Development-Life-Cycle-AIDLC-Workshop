# Code Summary — Unit 2: Idea Submission

## Files Created / Modified

### Backend (`ideation-portal-backend/`)

| File | Status | Description |
|---|---|---|
| `src/types/idea.ts` | Modified | Full types: Idea, CoAuthorInvitation, FileMetadata, Comment, Category with correct status enums |
| `src/repositories/idea-repository.ts` | Created | Full DynamoDB layer: create, findById, update, submitIdea (conditional), listFeed (GSI), addCoAuthor/removeCoAuthor (DynamoDB Set) |
| `src/repositories/co-author-invitation-repository.ts` | Created | create, findByIdeaAndInvitee (GSI), updateStatus, revokeByIdeaAndInvitee |
| `src/repositories/file-metadata-repository.ts` | Created | create, listByIdeaId, countByIdeaId (SELECT COUNT) |
| `src/repositories/comment-repository.ts` | Created | create, findById, listByIdeaId (GSI ordered), delete |
| `src/services/idea-service.ts` | Created | Full idea lifecycle, S3 presigned URL generation, co-author invitation flow |
| `src/handlers/idea-handler.ts` | Replaced | All idea routes with Zod validation |
| `src/handlers/comment-handler.ts` | Replaced | POST/GET/DELETE comment routes |

### Frontend (`ideation-portal-frontend/`)

| File | Status | Description |
|---|---|---|
| `src/hooks/useFileUpload.ts` | Created | Client-side validation → presigned URL → S3 PUT → state update |
| `src/services/idea-service.ts` | Created | listIdeas, getIdea, createIdea, updateIdea, submitIdea, co-author ops |
| `src/services/comment-service.ts` | Created | listComments, createComment, deleteComment |
| `src/modules/ideas/IdeaFeedPage.tsx` | Replaced | Paginated feed with department filter, idea cards |
| `src/modules/ideas/IdeaSubmitPage.tsx` | Replaced | Full form: draft save, file upload, submit confirmation |
| `src/modules/ideas/IdeaDetailPage.tsx` | Created | Idea detail + comments section with post/delete |
| `src/App.tsx` | Modified | Added /ideas/:ideaId and /ideas/:ideaId/edit routes |

## Key Implementation Notes

- **Conditional submit**: DynamoDB `ConditionExpression: #status = :draft` prevents double-submit race condition
- **Browser-direct S3 upload**: Lambda only generates presigned URL (~100ms); file bytes never pass through Lambda
- **DynamoDB Set for coAuthorIds**: Uses `ADD`/`DELETE` operations for atomic co-author management
- **Draft visibility**: `getIdea` enforces owner/co-author check for draft ideas (returns 404 to others)
- **Comment rules**: Only on submitted/inEvaluation ideas; author or admin can delete
- **Attachment count guard**: `countByIdeaId` before presigned URL generation enforces max 5 files
- **Denormalized authorName**: Copied from JWT at creation — no User join needed on feed queries
