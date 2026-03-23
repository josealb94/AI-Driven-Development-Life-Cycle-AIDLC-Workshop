# Business Rules — Unit 3: Evaluation

## BR-CYCLE-01: Only Submitted Ideas in Cycles
Only ideas with status `submitted` or `inEvaluation` can be added to an evaluation cycle. Draft ideas cannot be evaluated.

## BR-CYCLE-02: Only Active Panel Members
Only users with role `panel_member` and status `active` can be assigned to a cycle.

## BR-CYCLE-03: Cycle Status Transitions Are Sequential
Transitions must follow: Scheduled → Open → Closed → Archived. No skipping or reversing.

## BR-CYCLE-04: Scoring Only in Open Cycles
Panel members can only submit scores when the cycle status is `open`. Returns 409 if cycle is not open.

## BR-CYCLE-05: Ideas Transition to inEvaluation
When an idea is added to a cycle, its status transitions from `submitted` to `inEvaluation`. This prevents the idea from being re-submitted to another cycle while already under evaluation.

---

## BR-SCORE-01: Score Range 0–100
Each criterion (feasibility, impact, innovation) must be an integer between 0 and 100 inclusive.

## BR-SCORE-02: Justification Required
A non-empty written justification is required for every score submission. Returns 400 if missing or empty.

## BR-SCORE-03: One Submission Per Panel Member Per Idea Per Cycle
A panel member can only submit scores once per idea per cycle. Returns 409 on duplicate submission.

## BR-SCORE-04: No Self-Scoring
A panel member cannot score an idea they co-authored. Returns 403 Forbidden.

## BR-SCORE-05: Blind Scoring Enforcement
Individual scores and justifications are hidden from all panel members until ALL assigned panel members have submitted scores for that idea. Only the submitter can see their own score before blind lifts.

## BR-SCORE-06: Admin Sees All Scores Always
Admins can see all scores regardless of blind status. This is required for the progress view and admin oversight.

## BR-SCORE-07: Unlock Resets Blind
When an admin unlocks a score submission, the blind status for that idea+cycle is reset to `lifted=false`. All scores for that idea+cycle become hidden again until all panel members re-submit.

## BR-SCORE-08: Aggregated Score Formula
Total score = average of (feasibilityAvg + impactAvg + innovationAvg) / 3. All averages computed across all panel members who submitted for that idea.

---

## BR-VALIDATION-01: Input Validation

| Field | Rule |
|---|---|
| cycle name | Required, 1–200 chars |
| startDate | Required, ISO 8601 date |
| endDate | Required, ISO 8601 date, must be after startDate |
| ideaIds | Required, non-empty array, all valid UUIDs |
| panelMemberIds | Required, non-empty array, all valid UUIDs |
| feasibility | Required, integer 0–100 |
| impact | Required, integer 0–100 |
| innovation | Required, integer 0–100 |
| justification | Required, 1–2000 chars |
