# NFR Design Patterns — Unit 5: Recognition

## Pattern 1: Idempotency Guard on Award Creation
Check for existing awards before creating new ones:
```typescript
const existing = await awardRepository.getByCycle(cycleId);
if (existing.length > 0) throw new AppError(409, 'ALREADY_AWARDED');
```

## Pattern 2: Tie Detection at Rank 3
```typescript
const ranked = sortedIdeas; // sorted by totalScore DESC
if (ranked.length >= 3) {
  const rank3Score = ranked[2].totalScore;
  const tiedAtRank3 = ranked.filter(i => i.totalScore === rank3Score).length > 1;
  if (tiedAtRank3 && !overrides) throw new AppError(409, 'TIE_AT_RANK');
}
```

## Pattern 3: Denormalized Award Records
Award records store `recipientName`, `ideaTitle`, `cycleName` at creation time. This avoids joins on the recognition wall and preserves history if users/ideas are later modified.

## Pattern 4: Deny-by-Default Authorization (Inherited)
Reuses `requireAuth(event, roles[])` from Unit 1.

## Pattern 5: Append-Only Audit Logging (Inherited)
`AuditService.logEvent()` called after successful award creation.
