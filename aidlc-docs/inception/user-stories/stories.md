# User Stories — Ideation Portal

**Format**: Feature-Based with Persona Grouping, organized into Epics
**Acceptance Criteria**: Given/When/Then for complex stories; bullet-point checklist for simple ones
**Estimates**: Fibonacci scale (1, 2, 3, 5, 8, 13)

---

## Epic 1: User Management & Authentication

---

### US-01: User Login
**As an** employee, panel member, or administrator,
**I want to** log in with my username and password,
**So that** I can access the portal securely.

**Estimate**: 3

**Acceptance Criteria**:
- Login form requires username and password
- Incorrect credentials show a generic error message (no detail about which field is wrong)
- Account is locked after 5 consecutive failed attempts; admin can unlock
- Successful login redirects to the user's role-appropriate home screen
- Session cookie is set with Secure, HttpOnly, and SameSite attributes
- Session expires after a configurable idle timeout

---

### US-02: User Account Management
**As an** administrator,
**I want to** create, edit, deactivate, and assign roles to user accounts,
**So that** I can control who has access to the portal and what they can do.

**Estimate**: 5

**Acceptance Criteria**:
- Admin can create a new user with name, email, department, and role
- Admin can change a user's role (Employee, Panel Member, Administrator)
- Admin can deactivate a user account (deactivated users cannot log in)
- Admin can reactivate a deactivated account
- All account changes are recorded in the audit log

---

## Epic 2: Idea Submission

---

### US-03: Submit an Idea
**As an** employee,
**I want to** submit an idea using a structured form,
**So that** my idea is formally captured and visible to the organization.

**Estimate**: 5

**Acceptance Criteria**:

*Given* an employee is logged in and navigates to "Submit Idea",
*When* they fill in all required fields (Title, Description, Category, Expected Impact) and click Submit,
*Then* the idea is saved with status "Submitted" and immediately visible to all authenticated employees.

*Given* an employee submits an idea,
*When* the submission is successful,
*Then* the employee sees a confirmation message and the idea appears in their "My Ideas" list.

- Required fields: Title, Description, Category, Expected Impact
- Optional fields: Resources Needed, Implementation Timeline, File Attachments (up to 10MB per file)
- Department/Team tag is auto-populated from the submitter's profile
- Submitted ideas cannot be edited by the employee (editing locked after submission)

---

### US-04: Save Idea as Draft
**As an** employee,
**I want to** save my idea as a draft before submitting,
**So that** I can return and refine it before it becomes visible to others.

**Estimate**: 3

**Acceptance Criteria**:
- Employee can save a partially completed form as a Draft at any time
- Draft ideas are only visible to the author and co-authors (not to other employees)
- Employee can return to a Draft, edit all fields, and either save again or submit
- Draft ideas do not appear in the public idea feed

---

### US-05: Manage Co-Authors
**As an** employee,
**I want to** invite colleagues as co-authors on my idea while it is in Draft,
**So that** we can collaborate and share credit for the idea.

**Estimate**: 3

**Acceptance Criteria**:

*Given* an employee has an idea in Draft status,
*When* they search for a colleague by name or username and send an invitation,
*Then* the invited colleague receives a notification and can accept or decline.

*Given* a co-author accepts the invitation,
*When* they view the idea,
*Then* they can edit the idea and are listed as a co-author on the submission.

- Co-authors can only be added while the idea is in Draft status
- Co-authorship invitations expire after 7 days if not accepted
- The original submitter remains the idea owner and can remove co-authors
- All co-authors are credited on the idea card and recognition award

---

### US-06: Comment on an Idea
**As an** employee,
**I want to** comment on any submitted idea,
**So that** I can provide feedback and engage with my colleagues' ideas.

**Estimate**: 3

**Acceptance Criteria**:
- Any authenticated employee can post a comment on any submitted (non-draft) idea
- Comments are visible to all authenticated employees
- Comment author and timestamp are displayed
- Idea owner receives an in-portal notification when a new comment is posted (if notifications are enabled — currently no notifications per Q8, so this is a future consideration)
- Comments cannot be edited after posting; they can be deleted by the author or an admin

---

## Epic 3: Evaluation

---

### US-07: Create Evaluation Cycle
**As an** administrator,
**I want to** create an evaluation cycle with a defined set of ideas and assigned panel members,
**So that** the evaluation process is structured and time-bound.

**Estimate**: 5

**Acceptance Criteria**:

*Given* an admin navigates to "Evaluation Cycles" and clicks "New Cycle",
*When* they provide a cycle name, start date, end date, select ideas to include, and assign panel members,
*Then* the cycle is created with status "Scheduled" and panel members are notified when the cycle opens.

- Admin can select any submitted ideas to include in a cycle
- Admin can assign one or more panel members to a cycle
- Cycle status transitions: Scheduled → Open → Closed → Archived
- Admin can manually close a cycle before the end date

---

### US-08: Score an Idea (Blind Evaluation)
**As a** panel member,
**I want to** independently score each idea on Feasibility, Impact, and Innovation with a mandatory written justification,
**So that** my assessment is objective and uninfluenced by other evaluators.

**Estimate**: 8

**Acceptance Criteria**:

*Given* a panel member opens an active evaluation cycle,
*When* they view an idea assigned to them,
*Then* they see the idea details and three scoring fields (Feasibility, Impact, Innovation), each accepting a value from 0 to 100, plus a mandatory justification text field.

*Given* a panel member submits their scores for an idea,
*When* not all assigned panel members have submitted scores for that idea,
*Then* the panel member sees only their own scores — other evaluators' scores remain hidden.

*Given* all assigned panel members have submitted scores for an idea,
*When* any panel member views that idea's scores,
*Then* the aggregated score and all individual scores with justifications become visible.

- All three score fields (0–100) and the justification text are required before submission
- A panel member can only submit scores once per idea per cycle
- Admin can unlock a panel member's submission to allow correction
- Panel members cannot score ideas they co-authored

---

### US-09: View Evaluation Progress
**As an** administrator,
**I want to** see which panel members have submitted scores and which are pending,
**So that** I can follow up and ensure the cycle completes on time.

**Estimate**: 3

**Acceptance Criteria**:
- Admin sees a progress table per cycle showing each panel member's submission status per idea (Pending / Submitted)
- Admin can send a reminder (manual action — no automated notifications per Q8)
- Progress updates in real time as panel members submit

---

## Epic 4: Dashboards & Analytics

---

### US-10: View Idea Leaderboard Dashboard
**As a** panel member or administrator,
**I want to** view a real-time dashboard showing aggregated scores and rankings for all ideas in a cycle,
**So that** I can see how ideas compare across evaluation criteria.

**Estimate**: 8

**Acceptance Criteria**:

*Given* a panel member or admin opens the dashboard for an active or closed cycle,
*When* the page loads,
*Then* they see a ranked list of ideas by total aggregated score, with a breakdown per criterion (Feasibility, Impact, Innovation).

- Dashboard is accessible only to panel members and administrators
- Employees cannot access the dashboard or leaderboard
- Scores for an idea are only shown on the dashboard after all assigned panel members have submitted (blind rule enforced)
- Dashboard supports filtering by department/team and category
- Rankings update in real time as scores are submitted and the blind period lifts per idea

---

### US-11: View Analytics
**As an** administrator,
**I want to** view detailed analytics across evaluation criteria and departments,
**So that** I can identify top-performing ideas and report insights to leadership.

**Estimate**: 5

**Acceptance Criteria**:
- Admin sees top-performing ideas ranked by total score
- Admin sees a multi-dimensional comparison view (e.g., radar/bar chart) across Feasibility, Impact, Innovation per idea
- Admin can filter analytics by evaluation cycle
- Admin can filter by department/category
- Admin can export analytics data as CSV or PDF

---

## Epic 5: Recognition

---

### US-12: Award Recognition to Top 3 Ideas
**As an** administrator,
**I want to** manually review the top 3 ideas after a cycle closes and trigger the recognition award,
**So that** winners are formally acknowledged with control over timing and accuracy.

**Estimate**: 5

**Acceptance Criteria**:

*Given* an admin closes an evaluation cycle,
*When* they navigate to the cycle's results page,
*Then* they see the top 3 ideas ranked by aggregated score with a "Award Recognition" button.

*Given* the admin clicks "Award Recognition" and confirms,
*When* the action is processed,
*Then* digital badges and certificates are awarded to the authors and co-authors of the top 3 ideas, and the recognition wall is updated.

- Admin can review results before triggering the award (no auto-award)
- Admin can override the top 3 selection before awarding (e.g., in case of ties or disqualification)
- Recognition is awarded to all co-authors of a winning idea
- The action is logged in the audit trail

---

### US-13: View Recognition Wall
**As an** employee, panel member, or administrator,
**I want to** view the recognition wall showing winners from all past and current cycles,
**So that** I can celebrate innovation and see which ideas have been recognized.

**Estimate**: 3

**Acceptance Criteria**:
- Recognition wall is visible to all authenticated employees
- Each entry shows: cycle name, idea title, winner name(s), award badge, and a brief summary
- Past cycle winners are permanently archived and visible
- Winners are displayed in reverse chronological order (most recent cycle first)

---

### US-14: View My Badges & Certificates
**As an** employee,
**I want to** view the digital badges and certificates I've earned on my profile,
**So that** I can see and share my recognition within the organization.

**Estimate**: 2

**Acceptance Criteria**:
- Employee profile page shows all earned badges with the cycle name and date
- Certificates are downloadable as PDF
- Co-authors receive the same badge as the primary author

---

## Epic 6: Administration

---

### US-15: Manage Idea Categories
**As an** administrator,
**I want to** create, edit, and deactivate idea categories,
**So that** submitted ideas are consistently organized and filterable.

**Estimate**: 2

**Acceptance Criteria**:
- Admin can create a new category with a name and optional description
- Admin can edit an existing category name
- Admin can deactivate a category (deactivated categories no longer appear in the submission form but existing ideas retain their category label)

---

### US-16: View Audit Log
**As an** administrator,
**I want to** view a full audit log of key system actions,
**So that** I have a complete record of changes for accountability and compliance.

**Estimate**: 3

**Acceptance Criteria**:
- Audit log records: user role changes, cycle state transitions, score unlocks, recognition awards, account deactivations
- Each entry shows: timestamp, actor (user who performed the action), action type, and affected entity
- Audit log is read-only (no entries can be deleted or modified)
- Admin can filter the log by date range, action type, and actor

---

## Story Summary

| Epic | Stories | Total Points |
|---|---|---|
| Epic 1: User Management & Authentication | US-01, US-02 | 8 |
| Epic 2: Idea Submission | US-03, US-04, US-05, US-06 | 14 |
| Epic 3: Evaluation | US-07, US-08, US-09 | 16 |
| Epic 4: Dashboards & Analytics | US-10, US-11 | 13 |
| Epic 5: Recognition | US-12, US-13, US-14 | 10 |
| Epic 6: Administration | US-15, US-16 | 5 |
| **Total** | **16 stories** | **66 points** |
