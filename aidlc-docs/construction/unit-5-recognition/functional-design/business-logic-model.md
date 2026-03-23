# Business Logic Model — Unit 5: Recognition

---

## 1. Get Top Ideas (Pre-Award Preview)

```
GET /cycles/:cycleId/recognition/top
  │
  ├─ 1. requireAuth(event, ['admin'])
  ├─ 2. Load cycle, verify exists
  ├─ 3. Load BlindLiftStatus for all ideaIds in cycle
  ├─ 4. Filter to lifted=true only
  ├─ 5. Sort by totalScore DESC
  ├─ 6. Return top 3 (or fewer if < 3 ideas have lifted blind)
  └─ 7. Flag if tie exists at rank 3
```

---

## 2. Award Recognition

```
POST /cycles/:cycleId/recognition/award
  │
  ├─ 1. requireAuth(event, ['admin'])
  ├─ 2. Load cycle, verify status = 'closed' → else 409
  ├─ 3. Check no existing awards for this cycle → else 409 ALREADY_AWARDED
  ├─ 4. Load top ideas (same as GET /top)
  ├─ 5. If overrides provided:
  │       Validate each override ideaId is in cycle and has lifted blind
  │       Use overrides as final top 3
  ├─ 6. Else if tie at rank 3 and no override → 409 TIE_AT_RANK
  ├─ 7. For each of top 3 ideas (rank 1, 2, 3):
  │       a. Load idea (get authorId + coAuthorIds)
  │       b. Create Award record for author
  │       c. Create Award record for each co-author
  ├─ 8. Log audit: recognition.awarded
  └─ 9. Return { awards[] }
```

---

## 3. Recognition Wall

```
GET /recognition
  │
  ├─ 1. requireAuth(event, ['employee', 'panel_member', 'admin'])
  ├─ 2. Query Awards table (all records, sorted by awardedAt DESC)
  ├─ 3. Apply optional filters: cycleId?, department?
  └─ 4. Return { winners[] }
```

---

## 4. Award Record Structure

Each award record represents one person's recognition for one idea in one cycle:

```
Award {
  awardId: UUID
  cycleId: string
  ideaId: string
  rank: 1 | 2 | 3
  recipientId: string      // userId of author or co-author
  recipientName: string
  ideaTitle: string
  cycleName: string
  awardedAt: string        // ISO 8601
  awardedBy: string        // admin userId
}
```
