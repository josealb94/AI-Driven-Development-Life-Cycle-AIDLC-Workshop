# NFR Requirements — Unit 3: Evaluation

---

## NFR-EVAL-SEC-01: Authorization Enforcement
- All cycle management endpoints (create, open, close, archive, progress) require `admin` role
- Score submission requires `panel_member` role
- Score retrieval requires `panel_member` or `admin` role
- Unauthorized access returns 403 Forbidden

## NFR-EVAL-SEC-02: Blind Scoring Integrity
- Individual scores MUST NOT be exposed to other panel members until blind lifts
- Blind lift check must be atomic — no race condition between score write and blind-lift update
- DynamoDB conditional writes used to prevent concurrent blind-lift double-triggers

## NFR-EVAL-SEC-03: Self-Scoring Prevention
- Backend validates panel member is not a co-author of the idea before accepting score
- This check is server-side only — client-side filtering is informational only

## NFR-EVAL-SEC-04: Input Validation
- All score values validated as integers 0–100 using Zod
- Justification validated as non-empty string, max 2000 chars
- Cycle dates validated: endDate must be after startDate
- ideaIds and panelMemberIds validated as non-empty UUID arrays

## NFR-EVAL-SEC-05: Audit Logging
- All cycle lifecycle transitions logged: cycle.created, cycle.opened, cycle.closed
- Score unlock logged: score.unlocked
- Audit entries are append-only, no update or delete

---

## NFR-EVAL-PRIV-01: Score Data Privacy
- Panel member scores are private until blind lifts — no cross-panel visibility
- Justification text is also hidden until blind lifts (same rule as scores)
- Admin access to all scores is a deliberate oversight capability, not a data leak

## NFR-EVAL-PRIV-02: PII in Justifications
- Justification text is free-form — no PII validation enforced at submission
- Audit log entries do not include justification text content

---

## NFR-EVAL-A11Y-01: Scoring Interface Accessibility
- Score sliders must use `<input type="range">` with ARIA attributes
- Paired number inputs keep slider and text synchronized
- Scoring modal must implement focus trap and `aria-modal="true"`
- All form fields must have visible labels and error messages

## NFR-EVAL-A11Y-02: Progress Matrix Accessibility
- Cycle progress matrix rendered as `<table>` with proper `<th scope>` attributes
- Status indicators use text labels, not color alone

---

## NFR-EVAL-SCALE-01: Concurrent Score Submissions
- DynamoDB conditional expressions prevent duplicate score submissions
- Blind-lift check uses DynamoDB transactions to ensure consistency

## NFR-EVAL-SCALE-02: Cycle Size Limits
- Maximum 100 ideas per cycle (enforced at creation)
- Maximum 20 panel members per cycle (enforced at creation)
- These limits prevent unbounded DynamoDB batch operations

---

## NFR-EVAL-REL-01: Idempotent Cycle Transitions
- Open/close/archive operations are idempotent — re-applying same transition returns 200 if already in target state
- Prevents duplicate state transitions from retry scenarios

## NFR-EVAL-REL-02: Partial Failure Handling
- If cycle creation fails after writing the EvaluationCycle record but before writing CycleAssignments, the cycle remains in `scheduled` state and can be retried
- No orphaned assignment records are created on failure
