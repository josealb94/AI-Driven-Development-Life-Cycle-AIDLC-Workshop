# NFR Design Patterns — Unit 3: Evaluation

---

## Pattern 1: Atomic Blind Lift via DynamoDB Transaction

**Addresses**: NFR-EVAL-SEC-02, NFR-EVAL-SCALE-01

**Problem**: When the last panel member submits a score, the system must atomically:
1. Mark BlindLiftStatus as lifted
2. Mark all Score records for that idea+cycle as visible

A non-atomic approach risks partial exposure (some scores visible, others not).

**Solution**:
```typescript
// In ScoringService.checkBlindLift()
const transactItems = [
  // 1. Update BlindLiftStatus
  { Update: { TableName: BLIND_LIFT_TABLE, Key: { cycleId, ideaId },
      UpdateExpression: 'SET lifted = :true, feasibilityAvg = :fa, ...',
      ConditionExpression: 'lifted = :false' }},  // idempotency guard
  // 2. Update each Score record: visible = true
  ...scores.map(s => ({ Update: { TableName: SCORES_TABLE,
      Key: { scoreId: s.scoreId },
      UpdateExpression: 'SET visible = :true' }}))
];
await dynamoDB.transactWrite({ TransactItems: transactItems });
```

**Idempotency**: The `ConditionExpression: 'lifted = :false'` on BlindLiftStatus prevents double-triggering if two concurrent submissions race.

---

## Pattern 2: Deny-by-Default Authorization (Inherited)

**Addresses**: NFR-EVAL-SEC-01

Reuses the `requireAuth(event, roles[])` middleware from Unit 1. All evaluation endpoints explicitly declare required roles. No endpoint is accessible without a valid JWT.

---

## Pattern 3: Conditional Write for Duplicate Score Prevention

**Addresses**: NFR-EVAL-SEC-03, BR-SCORE-03

**Problem**: Two concurrent requests from the same panel member could both pass the "no existing score" check before either writes.

**Solution**: Use DynamoDB `ConditionExpression: 'attribute_not_exists(scoreId)'` on the Score PutItem. The second concurrent write will fail with `ConditionalCheckFailedException`, which maps to HTTP 409.

```typescript
await dynamoDB.put({
  TableName: SCORES_TABLE,
  Item: scoreRecord,
  ConditionExpression: 'attribute_not_exists(scoreId)'
});
```

---

## Pattern 4: Zod Input Validation at Handler Boundary

**Addresses**: NFR-EVAL-SEC-04

All request bodies are validated with Zod schemas before reaching the service layer:

```typescript
const CreateCycleSchema = z.object({
  name: z.string().min(1).max(200),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  ideaIds: z.array(z.string().uuid()).min(1).max(100),
  panelMemberIds: z.array(z.string().uuid()).min(1).max(20),
}).refine(d => d.endDate > d.startDate, { message: 'endDate must be after startDate' });

const SubmitScoreSchema = z.object({
  feasibility: z.number().int().min(0).max(100),
  impact: z.number().int().min(0).max(100),
  innovation: z.number().int().min(0).max(100),
  justification: z.string().min(1).max(2000),
});
```

---

## Pattern 5: Blind-Aware Score Response Filtering

**Addresses**: NFR-EVAL-PRIV-01, BR-SCORE-05, BR-SCORE-06

**Problem**: The same GET /scores endpoint must return different data depending on requester role and blind status.

**Solution**: Service-layer filtering before response:

```typescript
// ScoringService.getScores()
if (requesterRole === 'admin' || blindStatus.lifted) {
  return { scores: allScores, aggregated: blindStatus };
}
// Panel member, blind not lifted — return only own score
const ownScore = allScores.find(s => s.panelMemberId === requesterId);
return { scores: ownScore ? [ownScore] : [], aggregated: null };
```

---

## Pattern 6: Append-Only Audit Logging (Inherited)

**Addresses**: NFR-EVAL-SEC-05

Reuses `AuditService.logEvent()` from Unit 1. Called after every successful cycle lifecycle transition and score unlock. No audit entries are modified or deleted.

---

## Pattern 7: Idempotent State Transitions

**Addresses**: NFR-EVAL-REL-01

Cycle open/close/archive operations check current status before transitioning. If already in target state, return 200 without error. If in wrong state, return 409 with descriptive message.

```typescript
if (cycle.status === targetStatus) return cycle; // already done, idempotent
if (cycle.status !== requiredStatus) throw new ConflictError(`Cycle must be ${requiredStatus}`);
```
