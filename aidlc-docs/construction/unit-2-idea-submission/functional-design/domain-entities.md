# Domain Entities — Unit 2: Idea Submission

---

## Entity: Idea

**DynamoDB Table**: `ideation-ideas`
**Primary Key**: `ideaId` (PK)
**GSIs**:
- `status-submittedAt-index`: PK=`status`, SK=`submittedAt` — feed query (submitted/inEvaluation, newest first)
- `author-index`: PK=`authorId` — "My Ideas" list
- `department-index`: PK=`department`, SK=`submittedAt` — department filter

| Field | Type | Required | Notes |
|---|---|---|---|
| ideaId | string (UUID v4) | Yes | Partition key |
| title | string | Yes | Max 200 chars |
| description | string | Yes | Max 5000 chars, plain text |
| categoryId | string | Yes | FK → Category |
| expectedImpact | string | Yes | Max 500 chars |
| resourcesNeeded | string | No | Max 500 chars |
| timeline | string | No | Max 200 chars |
| status | IdeaStatus | Yes | `draft` \| `submitted` \| `inEvaluation` |
| authorId | string | Yes | FK → User.userId |
| authorName | string | Yes | Denormalized for display |
| department | string | Yes | Auto-set from author's JWT claim |
| coAuthorIds | string[] (DynamoDB Set) | No | Set of accepted co-author userIds |
| submittedAt | string (ISO 8601) | No | Set on submission |
| createdAt | string (ISO 8601) | Yes | Set on creation |
| updatedAt | string (ISO 8601) | Yes | Updated on every write |

---

## Entity: CoAuthorInvitation

**DynamoDB Table**: `ideation-co-author-invitations`
**Primary Key**: `invitationId` (PK)
**GSI**: `idea-invitee-index`: PK=`ideaId`, SK=`inviteeId` — check for duplicate invitations
**TTL Attribute**: `expiresAt` (epoch seconds — auto-delete after 7 days)

| Field | Type | Required | Notes |
|---|---|---|---|
| invitationId | string (UUID v4) | Yes | Partition key |
| ideaId | string | Yes | FK → Idea |
| ownerId | string | Yes | FK → User (sender) |
| inviteeId | string | Yes | FK → User (recipient) |
| status | InvitationStatus | Yes | `pending` \| `accepted` \| `revoked` |
| expiresAt | number (epoch seconds) | Yes | TTL — 7 days from creation |
| createdAt | string (ISO 8601) | Yes | |

---

## Entity: FileMetadata

**DynamoDB Table**: `ideation-file-metadata`
**Primary Key**: `fileId` (PK)
**GSI**: `idea-index`: PK=`ideaId` — list attachments for an idea

| Field | Type | Required | Notes |
|---|---|---|---|
| fileId | string (UUID v4) | Yes | Partition key |
| ideaId | string | Yes | FK → Idea |
| uploaderId | string | Yes | FK → User |
| filename | string | Yes | Original filename |
| contentType | string | Yes | MIME type |
| s3Key | string | Yes | S3 object key |
| sizeBytes | number | No | Set after upload confirmation |
| status | FileStatus | Yes | `pending` \| `uploaded` |
| createdAt | string (ISO 8601) | Yes | |

---

## Entity: Comment

**DynamoDB Table**: `ideation-comments`
**Primary Key**: `commentId` (PK)
**GSI**: `idea-createdAt-index`: PK=`ideaId`, SK=`createdAt` — list comments for an idea, ordered

| Field | Type | Required | Notes |
|---|---|---|---|
| commentId | string (UUID v4) | Yes | Partition key |
| ideaId | string | Yes | FK → Idea |
| authorId | string | Yes | FK → User |
| authorName | string | Yes | Denormalized for display |
| content | string | Yes | Max 1000 chars |
| createdAt | string (ISO 8601) | Yes | Sort key in GSI |

---

## Value Objects

```typescript
type IdeaStatus = 'draft' | 'submitted' | 'inEvaluation';
type InvitationStatus = 'pending' | 'accepted' | 'revoked';
type FileStatus = 'pending' | 'uploaded';
```

---

## DynamoDB Access Patterns

| Operation | Access Pattern | Index |
|---|---|---|
| Get idea by id | GetItem by `ideaId` | PK |
| List feed (submitted/inEvaluation) | Query `status-submittedAt-index` | GSI |
| Filter feed by department | Query `department-index` | GSI |
| My ideas (by author) | Query `author-index` | GSI |
| Check duplicate invitation | Query `idea-invitee-index` | GSI |
| List attachments for idea | Query `idea-index` on FileMetadata | GSI |
| List comments for idea | Query `idea-createdAt-index` | GSI |
| Count attachments for idea | Query `idea-index` + count | GSI |
