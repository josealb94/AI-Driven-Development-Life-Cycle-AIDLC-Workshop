# NFR Requirements — Unit 5: Recognition

## NFR-REC-SEC-01: Authorization
- Award endpoints require `admin` role
- Recognition wall requires any authenticated role
- Top ideas preview requires `admin` role

## NFR-REC-SEC-02: Idempotency Guard
- DynamoDB conditional write prevents duplicate award records for same cycle
- Returns 409 ALREADY_AWARDED if cycle already has awards

## NFR-REC-SEC-03: Audit Logging
- `recognition.awarded` logged with actorId, cycleId, and list of awardIds

## NFR-REC-PRIV-01: Recipient Names Denormalized
- Award records store recipientName at award time — no live PII lookup on wall display
- If user is later deactivated, their recognition history is preserved

## NFR-REC-A11Y-01: Award Cards
- Rank badges use aria-label (not emoji alone)
- Award cards use semantic `<article>` elements
- Admin award section uses `role="region"` with heading

## NFR-REC-REL-01: Partial Award Failure
- If award creation fails mid-loop (e.g., after creating rank 1 but before rank 2), the cycle remains in a partially-awarded state
- Admin can retry — the system checks for existing awards and returns ALREADY_AWARDED
- For MVP, full transactional award is not required; partial retry is acceptable
