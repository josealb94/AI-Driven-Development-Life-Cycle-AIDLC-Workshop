# Component Methods — Ideation Portal

> Note: These are high-level method signatures defining the API contract and component interface.
> Detailed business logic and validation rules will be defined in Functional Design (Construction phase).

---

## COMP-BE-01: AuthHandler

| Method | HTTP | Path | Input | Output | Access |
|---|---|---|---|---|---|
| login | POST | /auth/login | `{ username, password }` | `{ token, user }` | Public |
| logout | POST | /auth/logout | JWT header | `{ success }` | Authenticated |
| refreshToken | POST | /auth/refresh | `{ refreshToken }` | `{ token }` | Authenticated |

---

## COMP-BE-02: UserHandler

| Method | HTTP | Path | Input | Output | Access |
|---|---|---|---|---|---|
| createUser | POST | /users | `{ name, email, department, role }` | `{ userId, user }` | Admin |
| getUser | GET | /users/:userId | userId | `{ user }` | Admin |
| listUsers | GET | /users | query filters | `{ users[], total }` | Admin |
| updateUser | PUT | /users/:userId | `{ name, department, role }` | `{ user }` | Admin |
| deactivateUser | PUT | /users/:userId/deactivate | userId | `{ success }` | Admin |
| reactivateUser | PUT | /users/:userId/reactivate | userId | `{ success }` | Admin |

---

## COMP-BE-03: IdeaHandler

| Method | HTTP | Path | Input | Output | Access |
|---|---|---|---|---|---|
| createIdea | POST | /ideas | `{ title, description, categoryId, expectedImpact, resourcesNeeded?, timeline?, attachments? }` | `{ ideaId, idea }` | Employee |
| getIdea | GET | /ideas/:ideaId | ideaId | `{ idea }` | Authenticated |
| listIdeas | GET | /ideas | `{ status?, categoryId?, department? }` | `{ ideas[], total }` | Authenticated |
| updateIdea | PUT | /ideas/:ideaId | idea fields | `{ idea }` | Idea owner (Draft only) |
| submitIdea | POST | /ideas/:ideaId/submit | ideaId | `{ idea }` | Idea owner |
| getPresignedUploadUrl | POST | /ideas/:ideaId/attachments/upload-url | `{ filename, contentType }` | `{ uploadUrl, fileKey }` | Idea owner |
| inviteCoAuthor | POST | /ideas/:ideaId/co-authors | `{ userId }` | `{ invitation }` | Idea owner (Draft only) |
| acceptCoAuthorInvitation | POST | /ideas/:ideaId/co-authors/accept | `{ invitationId }` | `{ success }` | Invited user |
| removeCoAuthor | DELETE | /ideas/:ideaId/co-authors/:userId | userId | `{ success }` | Idea owner |

---

## COMP-BE-04: CommentHandler

| Method | HTTP | Path | Input | Output | Access |
|---|---|---|---|---|---|
| createComment | POST | /ideas/:ideaId/comments | `{ content }` | `{ commentId, comment }` | Authenticated |
| listComments | GET | /ideas/:ideaId/comments | ideaId | `{ comments[] }` | Authenticated |
| deleteComment | DELETE | /ideas/:ideaId/comments/:commentId | commentId | `{ success }` | Comment author or Admin |

---

## COMP-BE-05: EvaluationCycleHandler

| Method | HTTP | Path | Input | Output | Access |
|---|---|---|---|---|---|
| createCycle | POST | /cycles | `{ name, startDate, endDate, ideaIds[], panelMemberIds[] }` | `{ cycleId, cycle }` | Admin |
| getCycle | GET | /cycles/:cycleId | cycleId | `{ cycle }` | Panel Member, Admin |
| listCycles | GET | /cycles | query filters | `{ cycles[] }` | Panel Member, Admin |
| openCycle | PUT | /cycles/:cycleId/open | cycleId | `{ cycle }` | Admin |
| closeCycle | PUT | /cycles/:cycleId/close | cycleId | `{ cycle }` | Admin |
| archiveCycle | PUT | /cycles/:cycleId/archive | cycleId | `{ cycle }` | Admin |
| getCycleProgress | GET | /cycles/:cycleId/progress | cycleId | `{ progress[] }` | Admin |

---

## COMP-BE-06: ScoreHandler

| Method | HTTP | Path | Input | Output | Access |
|---|---|---|---|---|---|
| submitScore | POST | /cycles/:cycleId/ideas/:ideaId/scores | `{ feasibility, impact, innovation, justification }` | `{ scoreId, score }` | Panel Member |
| getScores | GET | /cycles/:cycleId/ideas/:ideaId/scores | cycleId, ideaId | `{ scores[], aggregated }` | Panel Member (own + aggregated after blind lifts), Admin |
| unlockScore | PUT | /cycles/:cycleId/ideas/:ideaId/scores/:scoreId/unlock | scoreId | `{ success }` | Admin |

---

## COMP-BE-07: DashboardHandler

| Method | HTTP | Path | Input | Output | Access |
|---|---|---|---|---|---|
| getLeaderboard | GET | /cycles/:cycleId/dashboard | `{ department?, categoryId? }` | `{ rankedIdeas[], criteriaBreakdown }` | Panel Member, Admin |

---

## COMP-BE-08: AnalyticsHandler

| Method | HTTP | Path | Input | Output | Access |
|---|---|---|---|---|---|
| getAnalytics | GET | /analytics | `{ cycleId?, department?, categoryId? }` | `{ topIdeas[], criteriaComparison[], departmentBreakdown[] }` | Admin |
| exportAnalytics | GET | /analytics/export | `{ cycleId?, format: csv\|pdf }` | File download | Admin |

---

## COMP-BE-09: RecognitionHandler

| Method | HTTP | Path | Input | Output | Access |
|---|---|---|---|---|---|
| getRecognitionWall | GET | /recognition | query filters | `{ winners[] }` | Authenticated |
| getTopIdeas | GET | /cycles/:cycleId/recognition/top | cycleId | `{ top3Ideas[] }` | Admin |
| awardRecognition | POST | /cycles/:cycleId/recognition/award | `{ overrides? }` | `{ awards[] }` | Admin |

---

## COMP-BE-10: CategoryHandler

| Method | HTTP | Path | Input | Output | Access |
|---|---|---|---|---|---|
| createCategory | POST | /categories | `{ name, description? }` | `{ categoryId, category }` | Admin |
| listCategories | GET | /categories | — | `{ categories[] }` | Authenticated |
| updateCategory | PUT | /categories/:categoryId | `{ name, description }` | `{ category }` | Admin |
| deactivateCategory | PUT | /categories/:categoryId/deactivate | categoryId | `{ success }` | Admin |

---

## COMP-BE-11: AuditHandler

| Method | HTTP | Path | Input | Output | Access |
|---|---|---|---|---|---|
| listAuditLog | GET | /audit | `{ startDate?, endDate?, actionType?, actorId? }` | `{ entries[], total }` | Admin |
