# Requirements Document — Ideation Portal

## Intent Analysis Summary

- **User Request**: Build a digital platform enabling employees to submit innovative ideas for transparent evaluation, scoring, and recognition to foster a culture of innovation.
- **Request Type**: New Project (Greenfield)
- **Scope Estimate**: Multiple Components — idea submission, evaluation engine, dashboards, analytics, recognition system, user management
- **Complexity Estimate**: Complex — multiple user roles, blind evaluation logic, real-time aggregation, recurring cycles, file attachments, co-authoring

---

## Functional Requirements

### FR-01: User Management & Authentication

- **FR-01.1** The system shall support three roles: **Employee** (idea submitter), **Panel Member** (evaluator), and **Administrator**.
- **FR-01.2** Authentication shall use username and password with secure credential storage (adaptive hashing, brute-force protection).
- **FR-01.3** Administrators shall be able to create, edit, deactivate, and assign roles to user accounts.
- **FR-01.4** Each user account shall be associated with a department/team for tagging and filtering purposes.

---

### FR-02: Idea Submission

- **FR-02.1** Any authenticated employee shall be able to submit an idea using a structured form with the following fields:
  - Title (required)
  - Description (required, rich text)
  - Category (required, selectable from admin-defined list)
  - Expected Impact (required)
  - Resources Needed (optional)
  - Implementation Timeline (optional)
  - File Attachments (optional, multiple files)
  - Department/Team tag (auto-populated from user profile)
- **FR-02.2** Employees shall be able to save ideas as **drafts** and return to complete them before submission.
- **FR-02.3** Multiple employees shall be able to co-author a single idea (co-authorship invitation flow).
- **FR-02.4** All employees shall be able to **comment** on any submitted idea visible in the portal.
- **FR-02.5** Submitted ideas shall be visible to **all authenticated employees** immediately upon submission.
- **FR-02.6** Employees shall be able to edit their own ideas while in **Draft** status. Editing shall be restricted once an idea enters evaluation.

---

### FR-03: Evaluation Framework

- **FR-03.1** Administrators shall be able to create **evaluation cycles** with a defined start date, end date, and set of ideas under evaluation.
- **FR-03.2** Panel members shall independently score each idea across three fixed criteria: **Feasibility**, **Impact**, and **Innovation**, each on a **0–100 scale**.
- **FR-03.3** Panel members shall provide a **mandatory written justification** for each score they submit.
- **FR-03.4** Scoring shall be **fully blind**: panel members cannot see other panel members' scores or justifications until all assigned panel members have submitted their scores for a given idea.
- **FR-03.5** The system shall calculate an **aggregated score** per idea by averaging scores across all panel members and across all three criteria.
- **FR-03.6** Panel members shall only be able to submit scores once per idea per cycle (no re-scoring after submission unless an admin unlocks it).
- **FR-03.7** Administrators shall be able to assign specific panel members to specific evaluation cycles.

---

### FR-04: Dashboards & Leaderboards

- **FR-04.1** Panel members and administrators shall have access to a **real-time dashboard** showing aggregated scores for all ideas in an active or completed cycle.
- **FR-04.2** The dashboard shall display:
  - Overall ranking of ideas by total aggregated score
  - Score breakdown per evaluation criterion (Feasibility, Impact, Innovation)
  - Filters by department/team and category
- **FR-04.3** The dashboard shall update in real time as panel members submit scores (subject to blind scoring rules — individual scores revealed only after all panel members submit).
- **FR-04.4** Employees shall **not** have access to dashboards or leaderboards; this view is restricted to panel members and admins.

---

### FR-05: Analytics

- **FR-05.1** Administrators shall have access to an **analytics view** with:
  - Top-performing ideas ranked by total score
  - Comparative analysis across evaluation criteria (radar/spider charts or equivalent)
  - Department/category breakdown of submitted and top-scoring ideas
- **FR-05.2** Analytics shall be filterable by evaluation cycle.
- **FR-05.3** Administrators shall be able to export analytics data (CSV or PDF).

---

### FR-06: Recognition System

- **FR-06.1** At the close of each evaluation cycle, the system shall automatically identify the **top 3 highest-scoring ideas**.
- **FR-06.2** The system shall award **digital badges and certificates** to the authors (and co-authors) of the top 3 ideas, displayed on their profiles and on a public recognition wall within the portal.
- **FR-06.3** The recognition wall shall be visible to all authenticated employees.
- **FR-06.4** The system shall support **recurring evaluation cycles** with configurable frequency (e.g., quarterly, annually).
- **FR-06.5** Winners and their ideas from past cycles shall be **archived and permanently visible** on the recognition wall.

---

### FR-07: Administration

- **FR-07.1** Administrators shall manage idea categories (create, edit, deactivate).
- **FR-07.2** Administrators shall manage evaluation cycles (create, open, close, archive).
- **FR-07.3** Administrators shall be able to unlock a panel member's score submission for correction.
- **FR-07.4** Administrators shall have a full audit log of key system actions (user role changes, cycle state changes, score unlocks).

---

## Non-Functional Requirements

### NFR-01: Security
- Authentication with adaptive password hashing (bcrypt/argon2), session management with secure/httpOnly/sameSite cookies, and brute-force protection on login.
- Role-based access control enforced server-side on every request.
- All API endpoints validate and sanitize input (type, length, format).
- HTTP security headers enforced on all HTML-serving endpoints (CSP, HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy).
- Encryption at rest and in transit (TLS 1.2+) for all data stores.
- No hardcoded credentials; secrets managed via AWS Secrets Manager or equivalent.
- Full security extension (SECURITY-01 through SECURITY-15) enforced as blocking constraints.

### NFR-02: Accessibility
- All user-facing UI components shall target WCAG 2.1 AA compliance.
- Accessibility extension (A11Y-01 through A11Y-05) enforced as blocking constraints.

### NFR-03: Performance
- Page load time under 2 seconds for standard views (idea list, dashboard) under normal load.
- Dashboard score aggregation queries shall respond within 500ms P95 for up to 200 concurrent users.
- File upload support for attachments up to 10MB per file.

### NFR-04: Scalability
- Target scale: up to 200 employees, small organization.
- Deployed on AWS; architecture shall support horizontal scaling if needed.

### NFR-05: Data Privacy
- Personal data collected: name, email, employee ID, department, activity history (idea submissions, scores, comments).
- Privacy extension (PRIVACY-01 through PRIVACY-06) enforced as blocking constraints.
- Users shall have the ability to request data deletion (right to erasure).
- PII shall not appear in application logs.

### NFR-06: Availability & Reliability
- Target availability: 99.5% uptime (suitable for internal tooling).
- Graceful error handling with user-friendly error messages (no stack traces exposed).

### NFR-07: Maintainability
- TypeScript full-stack (React frontend + Node.js backend).
- Git conventions (GIT-01 through GIT-03) enforced as blocking constraints.
- Structured logging with correlation IDs directed to AWS CloudWatch.

### NFR-08: Deployment
- Deployed on AWS.
- Infrastructure as Code (IaC) for all cloud resources.
- CI/CD pipeline with dependency vulnerability scanning and pinned versions.

---

## Extension Configuration

| Extension | Enabled | Rationale |
|---|---|---|
| Security Baseline (SECURITY) | Yes | Production-grade application with authentication and PII |
| WCAG Accessibility (A11Y) | Yes | User-facing web UI |
| Git Conventions (GIT) | Yes | Team project requiring consistent version control |
| Language Standard (LANG) | No | Project is in English; CarConnect language rules (Spanish) are not applicable |
| Data Privacy (PRIVACY) | Yes | Collects employee PII (name, email, activity) |
| Marketplace Trust (TRUST) | No | Not a marketplace; no vehicle listings or buyer/seller flows |
| Performance Search/Inventory (PERF) | No | Not a vehicle search/inventory feature |
| Vehicle Data Quality (VDATA) | No | No vehicle data involved |
| Testing Marketplace Flows (TEST) | No | No marketplace flows involved |

---

## Key Decisions

1. **Blind scoring** is enforced at the application layer — individual scores are hidden until all assigned panel members have submitted.
2. **Dashboards are restricted** to panel members and admins; employees see only the recognition wall and idea feed.
3. **Recurring cycles** are supported with full archival of past winners.
4. **TypeScript full-stack** (React + Node.js) on AWS.
5. **0–100 scoring scale** per criterion with mandatory written justification.
6. **Co-authoring and commenting** are both supported on ideas.
