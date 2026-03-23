# Business Rules — Unit 5: Recognition

## BR-REC-01: Award Requires Closed Cycle
Recognition can only be awarded for cycles in `closed` status. Returns 409 if cycle is not closed.

## BR-REC-02: Top 3 Only
Awards are given to the top 3 ideas by totalScore. If fewer than 3 ideas have lifted blind status, awards are given to however many qualify (1 or 2).

## BR-REC-03: Ties at Rank 3
If multiple ideas share rank 3 (equal totalScore), the admin must provide an explicit override to select which idea receives the award. The system returns a 409 with a `TIE_AT_RANK` code if a tie exists at rank 3 and no override is provided.

## BR-REC-04: Awards Include All Authors
When an idea is awarded, recognition records are created for the idea's author AND all co-authors. Each person receives their own award record.

## BR-REC-05: One Award Per Cycle
A cycle can only be awarded once. Re-awarding returns 409 with `ALREADY_AWARDED` code.

## BR-REC-06: Recognition Wall is Public to All Employees
All authenticated users (employee, panel_member, admin) can view the recognition wall.

## BR-REC-07: Admin Override Allowed
Admin can override the top 3 selection by providing explicit ideaIds in the award request. Overrides must still be ideas from the cycle with lifted blind status.

## BR-VALIDATION-01: Input Validation

| Field | Rule |
|---|---|
| cycleId (path) | Required UUID |
| overrides (body) | Optional array of up to 3 UUIDs |
