# Component Dependencies — Ideation Portal

## Dependency Matrix

### Backend Handler → Service Dependencies

| Handler | Services Used |
|---|---|
| AuthHandler | AuthService, AuditService |
| UserHandler | UserService, AuditService |
| IdeaHandler | IdeaService, AuditService |
| CommentHandler | IdeaService (visibility check), AuditService |
| EvaluationCycleHandler | EvaluationCycleService, AuditService |
| ScoreHandler | ScoringService, EvaluationCycleService, AuditService |
| DashboardHandler | DashboardService |
| AnalyticsHandler | AnalyticsService |
| RecognitionHandler | RecognitionService, ScoringService, AuditService |
| CategoryHandler | AuditService |
| AuditHandler | AuditService |

### Service → Infrastructure Dependencies

| Service | DynamoDB Tables | S3 | Other |
|---|---|---|---|
| AuthService | Users, Sessions | — | JWT (jsonwebtoken) |
| UserService | Users | — | — |
| IdeaService | Ideas, CoAuthorInvitations, FileMetadata | attachments-bucket | — |
| EvaluationCycleService | EvaluationCycles, CycleAssignments | — | — |
| ScoringService | Scores, BlindLiftStatus | — | — |
| DashboardService | Scores, Ideas, EvaluationCycles | — | — |
| AnalyticsService | Scores, Ideas, EvaluationCycles, Users | — | PDF lib |
| RecognitionService | Awards, EvaluationCycles, Scores | — | — |
| AuditService | AuditLog | — | — |

### Frontend Module → Backend API Dependencies

| Frontend Module | Backend Endpoints |
|---|---|
| AuthModule | POST /auth/login, POST /auth/logout, POST /auth/refresh |
| IdeaSubmissionModule | POST /ideas, PUT /ideas/:id, POST /ideas/:id/submit, POST /ideas/:id/attachments/upload-url, POST /ideas/:id/co-authors |
| IdeaFeedModule | GET /ideas, GET /ideas/:id, GET /ideas/:id/comments, POST /ideas/:id/comments |
| EvaluationModule | GET /cycles, GET /cycles/:id, POST /cycles/:id/ideas/:id/scores |
| DashboardModule | GET /cycles/:id/dashboard |
| AnalyticsModule | GET /analytics, GET /analytics/export |
| RecognitionModule | GET /recognition, GET /cycles/:id/recognition/top, POST /cycles/:id/recognition/award |
| AdminModule | All /users, /categories, /cycles, /audit endpoints |

---

## Communication Patterns

- **Frontend → Backend**: HTTPS REST calls via API Gateway. All requests include JWT Bearer token in Authorization header (except /auth/login).
- **Backend → DynamoDB**: AWS SDK v3 DynamoDB DocumentClient. All queries use parameterized expressions (no string concatenation).
- **Backend → S3**: Presigned URLs for direct client-to-S3 uploads. Backend never proxies file content.
- **Cross-service within backend**: Direct in-process function calls (no inter-service HTTP). Services are co-located within the same Lambda deployment package per handler group.

---

## Data Flow: Blind Scoring

```
Panel Member submits score
        |
        v
ScoreHandler → ScoringService.submitScore()
        |
        v
Store score in DynamoDB (Scores table, visible=false)
        |
        v
ScoringService.checkBlindLift()
  - Query: count submitted scores for (cycleId, ideaId)
  - Query: count assigned panel members for (cycleId, ideaId)
  - If equal → update BlindLiftStatus to lifted=true
        |
        v
DashboardService.getLeaderboard()
  - For each idea: check BlindLiftStatus
  - If lifted=true → include scores in response
  - If lifted=false → exclude individual scores (show pending status)
```

---

## DynamoDB Table Overview

| Table | Partition Key | Sort Key | Purpose |
|---|---|---|---|
| Users | userId | — | User accounts and roles |
| Sessions | sessionId | — | Active refresh tokens (TTL) |
| Ideas | ideaId | — | Idea submissions |
| CoAuthorInvitations | invitationId | — | Pending co-author invites (TTL) |
| FileMetadata | ideaId | fileKey | Attachment metadata |
| Comments | ideaId | commentId | Idea comments |
| Categories | categoryId | — | Idea categories |
| EvaluationCycles | cycleId | — | Cycle definitions |
| CycleAssignments | cycleId | assigneeId | Ideas and panel members per cycle |
| Scores | cycleId#ideaId | panelMemberId | Individual scores and justifications |
| BlindLiftStatus | cycleId#ideaId | — | Tracks if blind period has lifted |
| Awards | cycleId | rank | Recognition awards |
| AuditLog | date (YYYY-MM-DD) | timestamp#eventId | Append-only audit entries |
