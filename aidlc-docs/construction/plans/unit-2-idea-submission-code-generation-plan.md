# Code Generation Plan — Unit 2: Idea Submission

## Unit Context
- **Unit**: Unit 2 — Idea Submission
- **Stories**: US-03, US-04, US-05, US-06
- **Depends on**: Unit 0 (infra, S3Client), Unit 1 (requireAuth, AuditService)

---

## Generation Steps

- [x] Step 1: Update `src/types/idea.ts` — add IdeaStatus, Idea, CoAuthorInvitation, FileMetadata, Comment types

- [x] Step 2: Implement `src/repositories/idea-repository.ts`
  - create, findById, update, submitIdea (conditional), listFeed, addCoAuthor, removeCoAuthor

- [x] Step 3: Implement `src/repositories/co-author-invitation-repository.ts`
  - create, findByIdeaAndInvitee, findById, updateStatus

- [x] Step 4: Implement `src/repositories/file-metadata-repository.ts`
  - create, countByIdeaId, listByIdeaId

- [x] Step 5: Implement `src/repositories/comment-repository.ts`
  - create, listByIdeaId, findById, delete

- [x] Step 6: Implement `src/services/idea-service.ts`
  - createIdea, updateIdea, submitIdea, generateUploadUrl
  - inviteCoAuthor, acceptCoAuthorInvitation, removeCoAuthor
  - getIdea, listIdeas

- [x] Step 7: Implement `src/handlers/idea-handler.ts` (replace stub)
  - All IdeaHandler routes with Zod validation

- [x] Step 8: Implement `src/handlers/comment-handler.ts` (replace stub)
  - POST/GET/DELETE comment routes

- [x] Step 9: Implement frontend `src/hooks/useFileUpload.ts`
  - Presigned URL request → S3 PUT → state update

- [x] Step 10: Implement frontend `src/services/idea-service.ts`
  - listIdeas, getIdea, createIdea, updateIdea, submitIdea
  - getUploadUrl, inviteCoAuthor, acceptInvitation, removeCoAuthor

- [x] Step 11: Implement frontend `src/services/comment-service.ts`
  - listComments, createComment, deleteComment

- [x] Step 12: Implement frontend `src/modules/ideas/IdeaFeedPage.tsx` (replace stub)
  - Feed with filters, pagination, idea cards

- [x] Step 13: Implement frontend `src/modules/ideas/IdeaSubmitPage.tsx` (replace stub)
  - Full form: draft save, file upload, co-author invite, submit confirmation

- [x] Step 14: Create frontend `src/modules/ideas/IdeaDetailPage.tsx`
  - Idea detail + comments section

- [x] Step 15: Generate code summary
  - `aidlc-docs/construction/unit-2-idea-submission/code/idea-submission-summary.md`
