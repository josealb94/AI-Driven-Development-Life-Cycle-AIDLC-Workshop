# Unit 3: Evaluation — Code Generation Plan

## Overview
Generate all backend and frontend code for the Evaluation unit: evaluation cycle management, blind scoring, aggregation, and admin cycle management UI.

---

## Steps

- [x] **Step 1**: Update `src/types/cycle.ts` — add `ideaIds[]`, `panelMemberIds[]` to `EvaluationCycle`; refine `CycleAssignment` to use composite `assignmentId`
- [x] **Step 2**: Update `src/types/score.ts` — align `Score` fields with domain entities (add `visible`, `cycleId`, `ideaId`; remove `cycleIdeaKey`); update `BlindLiftStatus` with aggregated score fields
- [x] **Step 3**: Create `src/repositories/evaluation-cycle-repository.ts` — CRUD for `ideation-evaluation-cycles` table (create, getById, listByStatus, updateStatus)
- [x] **Step 4**: Create `src/repositories/cycle-assignment-repository.ts` — batch create assignments, query by cycle, check panel member assignment
- [x] **Step 5**: Create `src/repositories/score-repository.ts` — conditional create (duplicate prevention), query by cycle+idea, batch visibility update
- [x] **Step 6**: Create `src/repositories/blind-lift-repository.ts` — get/set blind lift status, reset on admin unlock
- [x] **Step 7**: Create `src/services/evaluation-cycle-service.ts` — cycle lifecycle (create, open, close, archive), assignment management, progress matrix
- [x] **Step 8**: Create `src/services/scoring-service.ts` — score submission, atomic blind lift (DynamoDB transaction), blind-aware score retrieval, aggregation, admin unlock
- [x] **Step 9**: Replace stub `src/handlers/cycle-handler.ts` — full handler with Zod validation, all 7 routes
- [x] **Step 10**: Replace stub `src/handlers/score-handler.ts` — full handler with Zod validation, all 3 routes
- [x] **Step 11**: Create frontend `src/services/cycle-service.ts` — API client for all /cycles endpoints
- [x] **Step 12**: Create frontend `src/services/score-service.ts` — API client for /scores endpoints
- [x] **Step 13**: Replace stub `src/modules/evaluation/EvaluationPage.tsx` — full panel member scoring UI (cycle selector, idea list, scoring modal with sliders)
- [x] **Step 14**: Update `src/modules/admin/AdminPage.tsx` — add Evaluation Cycles tab (cycle table, create modal, progress modal)
- [x] **Step 15**: Create `aidlc-docs/construction/unit-3-evaluation/code/evaluation-summary.md` — code generation summary

---

## Extension Compliance Checklist

| Extension | Status | Notes |
|---|---|---|
| SECURITY | Enforced | requireAuth on all endpoints, Zod validation, conditional writes, blind enforcement |
| A11Y | Enforced | Sliders with ARIA, focus trap in modals, table with scope attributes |
| GIT | Enforced | Conventional commit messages in summary |
| PRIVACY | Enforced | Blind scoring hides scores/justifications until lift |
| LANG | N/A | Disabled |
| TRUST | N/A | Disabled |
| PERF | N/A | Disabled |
| VDATA | N/A | Disabled |
| TEST | N/A | Disabled |
