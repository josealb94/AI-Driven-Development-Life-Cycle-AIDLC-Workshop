# Requirements Clarification Questions - Ideation Portal

Please answer each question by filling in the letter choice after the `[Answer]:` tag.
If none of the options match your needs, choose the last option (Other) and describe your preference.
Let me know when you're done.

---

## Section 1: Users & Access

## Question 1
Who are the primary user roles in the system?

A) Employees (idea submitters) and Panel Members (evaluators) only
B) Employees, Panel Members, and Administrators
C) Employees, Panel Members, Administrators, and Managers/Viewers (read-only)
D) Other (please describe after [Answer]: tag below)

[Answer]: B 

---

## Question 2
How will users authenticate into the portal?

A) Username and password (standalone accounts)
B) Single Sign-On (SSO) via corporate identity provider (e.g., Azure AD, Okta, Google Workspace)
C) Both SSO and standalone login
D) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 3
Can any employee submit ideas, or is submission restricted to specific groups/departments?

A) All employees can submit ideas freely
B) All employees can submit, but ideas are tagged by department/team
C) Submission is restricted to specific groups or departments configured by admins
D) Other (please describe after [Answer]: tag below)

[Answer]: B

---

## Section 2: Idea Submission

## Question 4
What structured fields should the idea submission form include?

A) Title, Description, Category, Expected Impact (basic set)
B) Title, Description, Category, Expected Impact, Resources Needed, Implementation Timeline
C) Title, Description, Category, Expected Impact, Resources Needed, Implementation Timeline, Attachments/Files
D) Other (please describe after [Answer]: tag below)

[Answer]: C

---

## Question 5
Should employees be able to collaborate on ideas (co-authors, comments, or team submissions)?

A) No — each idea is submitted by a single individual
B) Yes — multiple employees can co-author a single idea
C) Yes — employees can comment on each other's ideas before evaluation
D) Yes — both co-authoring and commenting are supported
E) Other (please describe after [Answer]: tag below)

[Answer]: D

---

## Question 6
Should submitted ideas be visible to all employees, or only to panel members and admins?

A) Ideas are visible to all employees (open/transparent portal)
B) Ideas are only visible to the submitter, panel members, and admins
C) Ideas are visible to all employees but only after the evaluation period closes
D) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Section 3: Evaluation Framework

## Question 7
What evaluation dimensions/criteria should panel members score?

A) Feasibility, Impact, Innovation (as described in the brief)
B) Feasibility, Impact, Innovation, plus additional custom criteria defined by admins
C) A fully configurable set of criteria defined per evaluation cycle by admins
D) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 8
What scoring scale should panel members use?

A) 1–5 scale per criterion
B) 1–10 scale per criterion
C) 0–100 scale per criterion
D) Configurable scale (admins define min/max per cycle)
E) Other (please describe after [Answer]: tag below)

[Answer]: C

---

## Question 9
Should panel members be able to see each other's scores during evaluation, or must scoring be independent/blind?

A) Fully blind — panel members cannot see others' scores until all have submitted
B) Partially visible — panel members can see aggregated scores but not individual scores
C) Fully visible — panel members can see all scores in real time
D) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 10
Should panel members be able to leave written comments/feedback alongside their scores?

A) No — scores only
B) Yes — optional written comments per idea
C) Yes — mandatory written justification per score
D) Other (please describe after [Answer]: tag below)

[Answer]: C

---

## Section 4: Dashboards & Analytics

## Question 11
Who should have access to the real-time dashboards and leaderboards?

A) All employees (fully public within the organization)
B) Panel members and admins only
C) All employees can see leaderboards; only panel/admins see detailed analytics
D) Other (please describe after [Answer]: tag below)

[Answer]: B

---

## Question 12
What comparative views are needed in the dashboards?

A) Overall ranking by total score only
B) Ranking by total score + breakdown by each evaluation criterion
C) Ranking by total score + criterion breakdown + department/category filters
D) All of the above + trend analysis over time (multiple evaluation cycles)
E) Other (please describe after [Answer]: tag below)

[Answer]: C

---

## Section 5: Recognition System

## Question 13
How should the top 3 ideas be recognized/rewarded?

A) Digital badges and certificates displayed on the portal
B) Formal announcement (email/notification) to the organization
C) Both digital recognition on the portal and formal announcement
D) Physical or monetary rewards (requires integration with HR/payroll systems)
E) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 14
Should the recognition system support recurring evaluation cycles (e.g., quarterly, annually)?

A) No — single one-time evaluation
B) Yes — recurring cycles with configurable frequency (quarterly, annually, etc.)
C) Yes — recurring cycles, and winners from past cycles are archived and visible
D) Other (please describe after [Answer]: tag below)

[Answer]: C

---

## Section 6: Technical & Deployment

## Question 15
What is the expected deployment target?

A) Cloud (AWS, Azure, or GCP)
B) On-premises / self-hosted
C) SaaS / managed hosting
D) Other (please describe after [Answer]: tag below)

[Answer]: AWS

---

## Question 16
What is the expected scale (number of employees / concurrent users)?

A) Small organization — up to 200 employees
B) Medium organization — 200 to 2,000 employees
C) Large organization — 2,000 to 10,000 employees
D) Enterprise — 10,000+ employees
E) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 17
What is the preferred technology stack?

A) No preference — let the AI recommend based on requirements
B) JavaScript/TypeScript full-stack (e.g., React + Node.js)
C) Java/Spring Boot backend + React or Angular frontend
D) Python backend (Django/FastAPI) + React or Vue frontend
E) Other (please describe after [Answer]: tag below)

[Answer]: B

---

## Section 7: Extension Applicability

## Question 18
Should security extension rules be enforced for this project?

A) Yes — enforce all SECURITY rules as blocking constraints (recommended for production-grade applications)
B) No — skip all SECURITY rules (suitable for PoCs, prototypes, and experimental projects)
C) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 19
Does this feature include user-facing UI components (web or mobile) visible to end users?

A) Yes — apply all accessibility (A11Y) rules as blocking constraints
B) No — this is a backend/infrastructure feature with no user interface
C) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 20
Should Git convention rules be enforced for this project?

A) Yes — enforce all GIT convention rules as blocking constraints
B) No — skip git convention rules
C) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 21
Does this feature collect, process, or store personal data of users (name, email, employee ID, activity history)?

A) Yes — apply all PRIVACY rules as blocking constraints
B) No — this feature does not touch personal user data
C) Other (please describe after [Answer]: tag below)

[Answer]: A

---
