# Units of Work — Ideation Portal

## Overview

The Ideation Portal is decomposed into **7 units of work** developed sequentially. Each domain unit (Units 1–6) includes both the backend Lambda handlers/services and the corresponding frontend React module(s), developed in parallel within the unit.

Infrastructure (Unit 0) is developed first and provides the foundational AWS resources all other units depend on.

---

## Unit 0: Infrastructure Foundation

**Type**: Infrastructure (IaC)
**Repositories**: ideation-portal-backend (IaC definitions), ideation-portal-frontend (hosting infra)
**Stories**: N/A (foundational — enables all other units)

**Scope**:
- AWS CDK or SAM project setup
- DynamoDB table definitions (all 13 tables)
- S3 buckets (attachments, frontend hosting)
- CloudFront distribution (frontend)
- API Gateway definition (REST API, stages, CORS)
- Lambda function scaffolding (entry points, shared layers)
- IAM roles and least-privilege policies per Lambda
- AWS Secrets Manager setup (JWT secret, DB credentials if any)
- CloudWatch log groups with retention policies (90 days minimum)
- CI/CD pipeline scaffolding (GitHub Actions or AWS CodePipeline)
- Environment configuration (dev, staging, prod)

**Exit Criteria**: All AWS resources provisioned in dev environment; API Gateway returns 200 on health check; frontend SPA loads from CloudFront.

---

## Unit 1: Authentication & User Management

**Type**: Domain Unit (Backend + Frontend)
**Repositories**: ideation-portal-backend, ideation-portal-frontend
**Stories**: US-01 (User Login), US-02 (User Account Management)

**Backend Scope**:
- AuthHandler (login, logout, token refresh)
- UserHandler (CRUD, role management, deactivation)
- AuthService, UserService, AuditService
- AuthMiddleware (JWT validation — used by all subsequent units)
- DynamoDBClient, Logger (shared infrastructure components)
- Users table, Sessions table

**Frontend Scope**:
- AuthModule (login form, session management, route protection)
- AdminModule — User Management section (create/edit/deactivate users)

**Exit Criteria**: Employees, panel members, and admins can log in; sessions expire correctly; admin can manage user accounts; all routes protected by role.

---

## Unit 2: Idea Submission

**Type**: Domain Unit (Backend + Frontend)
**Repositories**: ideation-portal-backend, ideation-portal-frontend
**Stories**: US-03 (Submit Idea), US-04 (Save Draft), US-05 (Co-Authors), US-06 (Comments)
**Depends on**: Unit 0 (infrastructure), Unit 1 (auth middleware)

**Backend Scope**:
- IdeaHandler (create, read, list, update, submit, presigned URL, co-author management)
- CommentHandler (create, list, delete)
- IdeaService, AuditService
- S3Client (presigned URL generation)
- Ideas, CoAuthorInvitations, FileMetadata, Comments, Categories tables

**Frontend Scope**:
- IdeaSubmissionModule (structured form, draft saving, file upload, co-author invitation)
- IdeaFeedModule (idea browsing, filtering, idea detail, comments)

**Exit Criteria**: Employees can submit ideas with all fields and attachments; drafts save and resume correctly; co-author invitations work; comments visible to all employees.

---

## Unit 3: Evaluation

**Type**: Domain Unit (Backend + Frontend)
**Repositories**: ideation-portal-backend, ideation-portal-frontend
**Stories**: US-07 (Create Cycle), US-08 (Score Idea — Blind), US-09 (View Progress)
**Depends on**: Unit 0, Unit 1, Unit 2 (ideas must exist to assign to cycles)

**Backend Scope**:
- EvaluationCycleHandler (create, open, close, archive, progress)
- ScoreHandler (submit score, get scores, unlock)
- EvaluationCycleService, ScoringService, AuditService
- EvaluationCycles, CycleAssignments, Scores, BlindLiftStatus tables

**Frontend Scope**:
- EvaluationModule (panel member scoring interface, blind enforcement UI)
- AdminModule — Evaluation Cycles section (create/manage cycles, assign panel members, view progress)

**Exit Criteria**: Admin can create and manage cycles; panel members can score ideas independently; blind scoring enforced (scores hidden until all panel members submit); aggregated scores calculated correctly.

---

## Unit 4: Dashboards & Analytics

**Type**: Domain Unit (Backend + Frontend)
**Repositories**: ideation-portal-backend, ideation-portal-frontend
**Stories**: US-10 (Leaderboard Dashboard), US-11 (Analytics)
**Depends on**: Unit 0, Unit 1, Unit 3 (scores must exist)

**Backend Scope**:
- DashboardHandler (leaderboard with blind enforcement)
- AnalyticsHandler (analytics aggregation, CSV/PDF export)
- DashboardService, AnalyticsService

**Frontend Scope**:
- DashboardModule (ranked leaderboard, criterion breakdown, department/category filters)
- AnalyticsModule (admin analytics view, comparison charts, export)

**Exit Criteria**: Panel members and admins see real-time leaderboard respecting blind rules; admin analytics show criterion comparisons and department breakdowns; CSV/PDF export works.

---

## Unit 5: Recognition

**Type**: Domain Unit (Backend + Frontend)
**Repositories**: ideation-portal-backend, ideation-portal-frontend
**Stories**: US-12 (Award Recognition), US-13 (Recognition Wall), US-14 (My Badges)
**Depends on**: Unit 0, Unit 1, Unit 3 (closed cycles with scores)

**Backend Scope**:
- RecognitionHandler (get top ideas, award recognition, recognition wall)
- RecognitionService, AuditService
- Awards table

**Frontend Scope**:
- RecognitionModule (recognition wall for all employees, admin award trigger UI, user profile badges/certificates)

**Exit Criteria**: Admin can review top 3 and trigger awards; badges and certificates appear on winner profiles; recognition wall shows all past winners; PDF certificate download works.

---

## Unit 6: Administration & Audit

**Type**: Domain Unit (Backend + Frontend)
**Repositories**: ideation-portal-backend, ideation-portal-frontend
**Stories**: US-15 (Manage Categories), US-16 (Audit Log)
**Depends on**: Unit 0, Unit 1

**Backend Scope**:
- CategoryHandler (CRUD for categories)
- AuditHandler (read-only audit log with filters)
- AuditService (append-only log — already used by all prior units; this unit adds the read endpoint)
- AuditLog table

**Frontend Scope**:
- AdminModule — Categories section (create/edit/deactivate categories)
- AdminModule — Audit Log section (filterable audit log view)

**Exit Criteria**: Admin can manage categories; audit log shows all system events from all units; log is read-only and filterable.

---

## Development Sequence

```
Unit 0: Infrastructure Foundation
    |
    v
Unit 1: Authentication & User Management
    |
    v
Unit 2: Idea Submission
    |
    v
Unit 3: Evaluation
    |
    v
Unit 4: Dashboards & Analytics
    |
    v
Unit 5: Recognition
    |
    v
Unit 6: Administration & Audit
    |
    v
Build and Test (all units integrated)
```
