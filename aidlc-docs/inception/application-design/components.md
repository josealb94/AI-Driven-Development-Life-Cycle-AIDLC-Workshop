# Components — Ideation Portal

## Architecture Overview

- **Deployment**: Serverless on AWS (Lambda + API Gateway backend, CloudFront + S3 frontend)
- **API Style**: REST
- **Database**: DynamoDB
- **File Storage**: S3
- **Repositories**: Two separate repos — `ideation-portal-frontend`, `ideation-portal-backend`

---

## Frontend Components

### COMP-FE-01: AuthModule
**Repository**: ideation-portal-frontend
**Responsibility**: Handles login form, session management, and route protection. Redirects unauthenticated users to login. Stores session token securely.

### COMP-FE-02: IdeaSubmissionModule
**Repository**: ideation-portal-frontend
**Responsibility**: Structured idea submission form with all required and optional fields, draft saving, file attachment upload (direct-to-S3 via presigned URL), and co-author invitation UI.

### COMP-FE-03: IdeaFeedModule
**Repository**: ideation-portal-frontend
**Responsibility**: Displays all submitted (non-draft) ideas visible to all employees. Supports browsing, filtering by category/department, and viewing individual idea detail with comments.

### COMP-FE-04: EvaluationModule
**Repository**: ideation-portal-frontend
**Responsibility**: Panel member scoring interface. Displays ideas assigned to the active cycle, scoring fields (0–100 per criterion), mandatory justification input, and submission confirmation. Enforces blind scoring — hides other scores until all panel members have submitted.

### COMP-FE-05: DashboardModule
**Repository**: ideation-portal-frontend
**Responsibility**: Real-time leaderboard and score breakdown dashboard for panel members and admins. Displays ranked ideas, per-criterion scores, and department/category filters.

### COMP-FE-06: AnalyticsModule
**Repository**: ideation-portal-frontend
**Responsibility**: Admin-only analytics view with multi-dimensional comparison charts, cycle filtering, department/category breakdown, and CSV/PDF export.

### COMP-FE-07: RecognitionModule
**Repository**: ideation-portal-frontend
**Responsibility**: Recognition wall visible to all employees. Displays winners from all past and current cycles with badges, certificates, and idea summaries. Admin view includes award trigger UI.

### COMP-FE-08: AdminModule
**Repository**: ideation-portal-frontend
**Responsibility**: Admin control panel for managing users, roles, categories, evaluation cycles, and viewing the audit log.

### COMP-FE-09: NotificationModule
**Repository**: ideation-portal-frontend
**Responsibility**: In-portal notification bell (future-ready, currently no active notifications per requirements). Provides the UI shell for future notification integration.

---

## Backend Components (Lambda Functions / API Handlers)

### COMP-BE-01: AuthHandler
**Repository**: ideation-portal-backend
**Responsibility**: Handles user login, logout, session token issuance (JWT), and token validation middleware. Enforces brute-force protection and account lockout.

### COMP-BE-02: UserHandler
**Repository**: ideation-portal-backend
**Responsibility**: CRUD operations for user accounts. Role assignment, deactivation, reactivation. Admin-only access.

### COMP-BE-03: IdeaHandler
**Repository**: ideation-portal-backend
**Responsibility**: Create, read, update (draft only), and list ideas. Manages idea status transitions (Draft → Submitted). Handles co-author invitations and acceptance. Generates presigned S3 URLs for file uploads.

### COMP-BE-04: CommentHandler
**Repository**: ideation-portal-backend
**Responsibility**: Create and list comments on submitted ideas. Enforces visibility rules (all employees can comment and view comments on submitted ideas).

### COMP-BE-05: EvaluationCycleHandler
**Repository**: ideation-portal-backend
**Responsibility**: Create, open, close, and archive evaluation cycles. Assign ideas and panel members to cycles. Track cycle status transitions.

### COMP-BE-06: ScoreHandler
**Repository**: ideation-portal-backend
**Responsibility**: Submit and retrieve scores. Enforces blind scoring logic — individual scores hidden until all assigned panel members have submitted for a given idea. Calculates aggregated scores. Admin unlock of individual submissions.

### COMP-BE-07: DashboardHandler
**Repository**: ideation-portal-backend
**Responsibility**: Serves aggregated leaderboard data with per-criterion breakdowns and filter support. Enforces panel member / admin access restriction.

### COMP-BE-08: AnalyticsHandler
**Repository**: ideation-portal-backend
**Responsibility**: Serves analytics data for admin view. Supports cycle and department/category filtering. Generates export data (CSV/PDF).

### COMP-BE-09: RecognitionHandler
**Repository**: ideation-portal-backend
**Responsibility**: Manages recognition awards. Admin triggers award for top 3 ideas. Awards badges/certificates to authors and co-authors. Serves recognition wall data.

### COMP-BE-10: CategoryHandler
**Repository**: ideation-portal-backend
**Responsibility**: Admin CRUD for idea categories.

### COMP-BE-11: AuditHandler
**Repository**: ideation-portal-backend
**Responsibility**: Records and serves audit log entries. Append-only. Supports filtering by date, action type, and actor.

---

## Shared / Infrastructure Components

### COMP-INFRA-01: AuthMiddleware
**Repository**: ideation-portal-backend
**Responsibility**: JWT validation middleware applied to all protected Lambda handlers. Extracts user identity and role from token. Enforces deny-by-default.

### COMP-INFRA-02: DynamoDBClient
**Repository**: ideation-portal-backend
**Responsibility**: Shared DynamoDB client wrapper with connection management, error handling, and retry logic.

### COMP-INFRA-03: S3Client
**Repository**: ideation-portal-backend
**Responsibility**: Shared S3 client for presigned URL generation and file metadata management.

### COMP-INFRA-04: Logger
**Repository**: ideation-portal-backend
**Responsibility**: Structured logging utility. Outputs JSON logs with timestamp, correlation ID, log level, and message to CloudWatch. Masks PII in log output.
