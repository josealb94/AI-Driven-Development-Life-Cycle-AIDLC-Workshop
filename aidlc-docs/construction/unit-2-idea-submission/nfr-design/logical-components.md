# Logical Components — Unit 2: Idea Submission

---

## Component Map

```
┌──────────────────────────────────────────────────────────────────┐
│                       API Gateway (REST)                         │
│  /ideas  /ideas/:id  /ideas/:id/submit  /ideas/:id/attachments   │
│  /ideas/:id/co-authors  /ideas/:id/comments                      │
└──────────────┬───────────────────────────┬───────────────────────┘
               │                           │
   ┌───────────▼──────────┐   ┌────────────▼──────────┐
   │    IdeaHandler       │   │   CommentHandler       │
   │    Lambda (256MB)    │   │   Lambda (256MB)       │
   │  Zod → IdeaService   │   │  Zod → direct DynamoDB │
   └───────────┬──────────┘   └────────────┬───────────┘
               │                           │
   ┌───────────▼──────────┐   ┌────────────▼───────────┐
   │     IdeaService      │   │   CommentRepository    │
   │  - idea lifecycle    │   │   (ideation-comments)  │
   │  - co-author mgmt    │   └────────────────────────┘
   │  - S3 presigned URLs │
   └──┬──────┬────────────┘
      │      │
┌─────▼──┐ ┌─▼──────────────────┐ ┌──────────────────┐
│IdeaRepo│ │CoAuthorInvitation  │ │  FileMetadata    │
│        │ │Repository          │ │  Repository      │
│ideas   │ │co-author-invitations│ │  file-metadata   │
└────────┘ └────────────────────┘ └──────────────────┘
      │
┌─────▼──────────────┐   ┌──────────────────────────┐
│  DynamoDBClient    │   │   S3Client (Unit 0)       │
│  (Unit 0 shared)   │   │   presigned PUT URL gen   │
└────────────────────┘   └──────────────────────────┘
      │
┌─────▼──────────────┐
│  AuditService      │
│  (Unit 1)          │
└────────────────────┘
```

---

## New Repositories

### IdeaRepository
- `create(idea)` → PutItem
- `findById(ideaId)` → GetItem
- `update(ideaId, fields)` → UpdateItem
- `submitIdea(ideaId)` → conditional UpdateItem (status=draft → submitted)
- `listFeed(filters, page)` → Query GSI `status-submittedAt-index`
- `addCoAuthor(ideaId, userId)` → UpdateItem ADD to coAuthorIds set
- `removeCoAuthor(ideaId, userId)` → UpdateItem DELETE from coAuthorIds set

### CoAuthorInvitationRepository
- `create(invitation)` → PutItem
- `findByIdeaAndInvitee(ideaId, inviteeId)` → Query GSI
- `findById(invitationId)` → GetItem
- `updateStatus(invitationId, status)` → UpdateItem

### FileMetadataRepository
- `create(metadata)` → PutItem
- `countByIdeaId(ideaId)` → Query GSI `idea-index` + count
- `listByIdeaId(ideaId)` → Query GSI `idea-index`

### CommentRepository
- `create(comment)` → PutItem
- `listByIdeaId(ideaId)` → Query GSI `idea-createdAt-index`
- `findById(commentId)` → GetItem
- `delete(commentId)` → DeleteItem

---

## Layer Boundaries
Same as Unit 1: Handler → Service → Repository → Shared. CommentHandler is thin enough to call CommentRepository directly (no separate CommentService needed).
