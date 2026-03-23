# Infrastructure Design — Unit 0: Infrastructure Foundation

## AWS Services Mapping

| Logical Component | AWS Service | Configuration |
|---|---|---|
| Backend API | AWS Lambda + API Gateway REST | Node.js 20.x runtime, 512MB memory, 30s timeout |
| Frontend Hosting | S3 + CloudFront | OAC, HTTPS only, SPA routing (404→index.html) |
| Database | DynamoDB | On-demand, encryption at rest, PITR enabled |
| File Storage | S3 (attachments) | Private, versioning, lifecycle policy |
| Secrets | AWS Secrets Manager | Per-environment JWT secret |
| Logging | CloudWatch Logs | 90-day retention per log group |
| Monitoring | CloudWatch Alarms + SNS | Error rate, throttling, 4xx/5xx alarms |
| IaC | AWS SAM | `template.yaml` per environment via parameter overrides |
| CI/CD | GitHub Actions | Separate workflows per repo |

## DynamoDB Table Definitions

| Table Name | Partition Key | Sort Key | GSI | TTL |
|---|---|---|---|---|
| `ideation-users` | `userId` (S) | — | email-index (email) | — |
| `ideation-sessions` | `sessionId` (S) | — | userId-index | `expiresAt` |
| `ideation-ideas` | `ideaId` (S) | — | status-dept-index (status, department) | — |
| `ideation-co-author-invitations` | `invitationId` (S) | — | ideaId-index | `expiresAt` |
| `ideation-file-metadata` | `ideaId` (S) | `fileKey` (S) | — | — |
| `ideation-comments` | `ideaId` (S) | `commentId` (S) | — | — |
| `ideation-categories` | `categoryId` (S) | — | — | — |
| `ideation-cycles` | `cycleId` (S) | — | status-index (status) | — |
| `ideation-cycle-assignments` | `cycleId` (S) | `assigneeId` (S) | assigneeId-index | — |
| `ideation-scores` | `cycleIdeaKey` (S) | `panelMemberId` (S) | — | — |
| `ideation-blind-lift-status` | `cycleIdeaKey` (S) | — | — | — |
| `ideation-awards` | `cycleId` (S) | `rank` (N) | — | — |
| `ideation-audit-log` | `date` (S) | `timestampEventId` (S) | actorId-index, actionType-index | — |

> Note: `cycleIdeaKey` = `{cycleId}#{ideaId}` composite key

## API Gateway Structure

```
/auth
  POST /login
  POST /logout
  POST /refresh
/users
  GET, POST /
  GET, PUT /users/{userId}
  PUT /users/{userId}/deactivate
  PUT /users/{userId}/reactivate
/ideas
  GET, POST /
  GET, PUT /ideas/{ideaId}
  POST /ideas/{ideaId}/submit
  POST /ideas/{ideaId}/attachments/upload-url
  POST /ideas/{ideaId}/co-authors
  POST /ideas/{ideaId}/co-authors/accept
  DELETE /ideas/{ideaId}/co-authors/{userId}
/ideas/{ideaId}/comments
  GET, POST /
  DELETE /{commentId}
/cycles
  GET, POST /
  GET /cycles/{cycleId}
  PUT /cycles/{cycleId}/open|close|archive
  GET /cycles/{cycleId}/progress
  GET /cycles/{cycleId}/dashboard
  GET, POST /cycles/{cycleId}/ideas/{ideaId}/scores
  PUT /cycles/{cycleId}/ideas/{ideaId}/scores/{scoreId}/unlock
  GET /cycles/{cycleId}/recognition/top
  POST /cycles/{cycleId}/recognition/award
/categories
  GET, POST /
  PUT /categories/{categoryId}
  PUT /categories/{categoryId}/deactivate
/analytics
  GET /
  GET /export
/recognition
  GET /
/audit
  GET /
```

## Environment Configuration

| Parameter | Dev | Staging | Prod |
|---|---|---|---|
| Lambda memory | 256MB | 512MB | 512MB |
| Lambda provisioned concurrency (Auth) | 0 | 1 | 2 |
| CloudWatch log retention | 30 days | 90 days | 90 days |
| DynamoDB PITR | Disabled | Enabled | Enabled |
| CloudFront price class | PriceClass_100 | PriceClass_100 | PriceClass_All |
