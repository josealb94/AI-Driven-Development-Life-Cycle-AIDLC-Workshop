# Services — Ideation Portal

## Service Layer Overview

The backend uses a layered architecture within each Lambda handler:
- **Handler Layer**: HTTP request parsing, input validation, response formatting
- **Service Layer**: Business logic orchestration (defined here)
- **Repository Layer**: DynamoDB data access

---

## SVC-01: AuthService

**Responsibility**: Authentication and session management business logic.

**Operations**:
- `authenticate(username, password)` — validates credentials, checks account status, enforces lockout policy, issues JWT + refresh token
- `validateToken(token)` — verifies JWT signature, expiration, audience, and issuer
- `refreshSession(refreshToken)` — issues new access token from valid refresh token
- `invalidateSession(userId)` — revokes active session on logout
- `recordFailedAttempt(username)` — increments failed login counter; locks account after threshold

---

## SVC-02: UserService

**Responsibility**: User account lifecycle management.

**Operations**:
- `createUser(data)` — creates user, hashes password, assigns role, records audit entry
- `updateUser(userId, data)` — updates user fields, records audit entry
- `changeRole(userId, newRole)` — updates role, records audit entry
- `deactivateUser(userId)` — sets account inactive, invalidates active sessions, records audit entry
- `reactivateUser(userId)` — restores account, records audit entry

---

## SVC-03: IdeaService

**Responsibility**: Idea lifecycle management, co-authoring, and file attachment coordination.

**Operations**:
- `createIdea(authorId, data)` — creates idea in Draft status, tags with author's department
- `submitIdea(ideaId, userId)` — validates ownership, transitions Draft → Submitted, records audit entry
- `updateIdea(ideaId, userId, data)` — validates Draft status and ownership/co-authorship before update
- `generateUploadUrl(ideaId, userId, filename, contentType)` — validates ownership, generates S3 presigned URL, records file metadata
- `inviteCoAuthor(ideaId, ownerId, inviteeId)` — validates idea is in Draft, creates invitation record with expiry
- `acceptCoAuthorInvitation(invitationId, userId)` — validates invitation validity and expiry, adds co-author
- `removeCoAuthor(ideaId, ownerId, coAuthorId)` — validates ownership, removes co-author record

---

## SVC-04: EvaluationCycleService

**Responsibility**: Evaluation cycle lifecycle and assignment management.

**Operations**:
- `createCycle(adminId, data)` — creates cycle in Scheduled status, assigns ideas and panel members
- `openCycle(cycleId, adminId)` — transitions Scheduled → Open, records audit entry
- `closeCycle(cycleId, adminId)` — transitions Open → Closed, records audit entry
- `archiveCycle(cycleId, adminId)` — transitions Closed → Archived
- `getCycleProgress(cycleId)` — returns submission status matrix (panel member × idea)

---

## SVC-05: ScoringService

**Responsibility**: Score submission, blind scoring enforcement, and aggregation.

**Operations**:
- `submitScore(cycleId, ideaId, panelMemberId, scores, justification)` — validates panel member assignment, validates no prior submission, stores score, triggers blind-lift check
- `checkBlindLift(cycleId, ideaId)` — checks if all assigned panel members have submitted; if yes, marks scores as visible
- `getScores(cycleId, ideaId, requesterId)` — returns own score always; returns all scores + aggregated only if blind has lifted
- `calculateAggregatedScore(scores[])` — averages feasibility, impact, innovation across all panel members; returns total and per-criterion averages
- `unlockScore(scoreId, adminId)` — resets submission flag to allow re-scoring, records audit entry

---

## SVC-06: DashboardService

**Responsibility**: Leaderboard data assembly with blind scoring enforcement.

**Operations**:
- `getLeaderboard(cycleId, filters)` — fetches all ideas in cycle, applies blind rule (only shows scores where blind has lifted), ranks by aggregated score, applies department/category filters, returns ranked list with criterion breakdown

---

## SVC-07: AnalyticsService

**Responsibility**: Analytics data aggregation and export generation.

**Operations**:
- `getAnalytics(filters)` — aggregates top ideas, criterion comparisons, and department breakdowns across specified cycle/filters
- `exportToCsv(analyticsData)` — serializes analytics data to CSV format
- `exportToPdf(analyticsData)` — generates PDF report from analytics data

---

## SVC-08: RecognitionService

**Responsibility**: Recognition award management and recognition wall data.

**Operations**:
- `getTopIdeas(cycleId)` — returns top 3 ideas by aggregated score for admin review (pre-award)
- `awardRecognition(cycleId, adminId, overrides?)` — validates cycle is Closed, determines final top 3 (with optional admin overrides), creates award records for all authors/co-authors, records audit entry
- `getRecognitionWall(filters)` — returns all awarded recognitions across cycles, ordered by most recent

---

## SVC-09: AuditService

**Responsibility**: Append-only audit log management.

**Operations**:
- `logEvent(actorId, actionType, entityType, entityId, metadata)` — appends audit entry with timestamp; no update or delete operations
- `queryAuditLog(filters)` — returns filtered audit entries (read-only)
