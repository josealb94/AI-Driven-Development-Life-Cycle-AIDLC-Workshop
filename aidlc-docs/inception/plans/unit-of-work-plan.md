# Unit of Work Plan — Ideation Portal

## Decomposition Approach

The system maps cleanly to the 6 story epics and the two-repository structure. Each unit of work corresponds to a cohesive domain slice that can be developed and tested independently.

**Deployment model**: Serverless monorepo-per-repo — the backend is a single Lambda deployment package (not microservices), and the frontend is a single SPA. Units are **logical development units**, not independently deployed services.

---

## Clarifying Questions

Please answer each question by filling in the letter choice after the `[Answer]:` tag.
Let me know when you're done.

---

### Question 1
How should the backend units be structured for development?

A) One unit per domain (Auth, Ideas, Evaluation, Dashboard/Analytics, Recognition, Admin) — 6 backend units developed sequentially
B) Two units — Core (Auth + User + Ideas + Comments) and Features (Evaluation + Dashboard + Analytics + Recognition + Admin)
C) Single unit — entire backend developed as one unit
D) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 2
Should the frontend be developed as a separate unit from the backend, or in parallel with its corresponding backend unit?

A) Frontend as one dedicated unit developed after all backend units are complete
B) Frontend developed in parallel with backend — each domain unit includes both its backend handlers and frontend module
C) Other (please describe after [Answer]: tag below)

[Answer]: B

---

### Question 3
Should infrastructure (IaC — CDK or SAM/Terraform) be its own unit or embedded within each backend unit?

A) Infrastructure as a dedicated unit (developed first, before application code)
B) Infrastructure embedded within each backend unit (each unit defines its own IaC)
C) Other (please describe after [Answer]: tag below)

[Answer]: A

---
