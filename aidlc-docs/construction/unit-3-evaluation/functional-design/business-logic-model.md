# Business Logic Model — Unit 3: Evaluation

---

## 1. Evaluation Cycle Lifecycle

```
[Scheduled] ──openCycle()──► [Open] ──closeCycle()──► [Closed] ──archiveCycle()──► [Archived]
```

- Admin creates cycle → status = `scheduled`
- Admin opens cycle → status = `open` (panel members can now score)
- Admin closes cycle → status = `closed` (scoring locked; recognition can be triggered)
- Admin archives cycle → status = `archived` (read-only history)
- Admin can manually close before end date

---

## 2. Create Evaluation Cycle

```
POST /cycles
  │
  ├─ 1. requireAuth(event, ['admin'])
  ├─ 2. Validate input: name, startDate, endDate, ideaIds[], panelMemberIds[]
  ├─ 3. Verify all ideaIds exist and have status = 'submitted' or 'inEvaluation'
  ├─ 4. Verify all panelMemberIds exist, are active, and have role = 'panel_member'
  ├─ 5. Generate cycleId (UUID v4)
  ├─ 6. Write EvaluationCycle record (status = 'scheduled')
  ├─ 7. Write CycleAssignment records for each ideaId × panelMemberId combination
  ├─ 8. Update each idea status → 'inEvaluation'
  ├─ 9. Log audit: { action: 'cycle.created', actorId, entityId: cycleId }
  └─ 10. Return { cycleId, cycle }
```

---

## 3. Open / Close / Archive Cycle

```
PUT /cycles/:cycleId/open
  ├─ Verify status = 'scheduled' → else 409
  ├─ Set status = 'open'
  └─ Log audit: cycle.opened

PUT /cycles/:cycleId/close
  ├─ Verify status = 'open' → else 409
  ├─ Set status = 'closed'
  └─ Log audit: cycle.closed

PUT /cycles/:cycleId/archive
  ├─ Verify status = 'closed' → else 409
  ├─ Set status = 'archived'
  └─ (no audit log required for archive)
```

---

## 4. Score Submission Flow (Blind Evaluation)

```
POST /cycles/:cycleId/ideas/:ideaId/scores
  │
  ├─ 1. requireAuth(event, ['panel_member'])
  ├─ 2. Load cycle, verify status = 'open' → else 409
  ├─ 3. Verify panel member is assigned to this cycle (CycleAssignment)
  ├─ 4. Verify panel member is NOT a co-author of the idea (BR-SCORE-04)
  ├─ 5. Check no existing Score for this cycleId + ideaId + panelMemberId → else 409
  ├─ 6. Validate scores: feasibility, impact, innovation each 0–100; justification non-empty
  ├─ 7. Write Score record (visible = false initially)
  ├─ 8. Call checkBlindLift(cycleId, ideaId)
  └─ 9. Return { scoreId, score }

checkBlindLift(cycleId, ideaId):
  ├─ Count total assigned panel members for this cycle
  ├─ Count submitted scores for this cycleId + ideaId
  ├─ If submitted == total:
  │   ├─ Calculate aggregated score (average feasibility, impact, innovation, total)
  │   ├─ Update BlindLiftStatus: { lifted: true, aggregated scores }
  │   └─ Update all Score records for this ideaId+cycleId: visible = true
  └─ Else: no action (blind still in effect)
```

---

## 5. Get Scores (Blind Enforcement)

```
GET /cycles/:cycleId/ideas/:ideaId/scores
  │
  ├─ 1. requireAuth(event, ['panel_member', 'admin'])
  ├─ 2. Load BlindLiftStatus for cycleId + ideaId
  ├─ 3. If requester is admin OR blind has lifted:
  │       Return all scores + aggregated
  └─ 4. If panel member and blind NOT lifted:
          Return only requester's own score (no others visible)
```

---

## 6. Aggregated Score Calculation

```
For each idea in a cycle (after blind lifts):
  feasibilityAvg = mean(all panel member feasibility scores)
  impactAvg      = mean(all panel member impact scores)
  innovationAvg  = mean(all panel member innovation scores)
  totalScore     = (feasibilityAvg + impactAvg + innovationAvg) / 3
```

All averages rounded to 2 decimal places.

---

## 7. Admin Unlock Score

```
PUT /cycles/:cycleId/ideas/:ideaId/scores/:scoreId/unlock
  ├─ requireAuth(event, ['admin'])
  ├─ Load Score, verify exists
  ├─ Reset Score: submitted = false (allows panel member to re-score)
  ├─ Reset BlindLiftStatus for this ideaId+cycleId: lifted = false
  ├─ Update all Score records for ideaId+cycleId: visible = false
  └─ Log audit: score.unlocked
```

---

## 8. Cycle Progress View

```
GET /cycles/:cycleId/progress
  ├─ requireAuth(event, ['admin'])
  ├─ Load all CycleAssignments for cycleId (ideaIds × panelMemberIds)
  ├─ Load all Scores for cycleId
  └─ Return matrix: for each panelMember × idea → 'submitted' | 'pending'
```
