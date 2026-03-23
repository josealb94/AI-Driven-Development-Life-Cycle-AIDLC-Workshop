# Business Logic Model — Unit 4: Dashboards & Analytics

---

## 1. Leaderboard Flow

```
GET /cycles/:cycleId/dashboard
  │
  ├─ 1. requireAuth(event, ['panel_member', 'admin'])
  ├─ 2. Load cycle, verify exists
  ├─ 3. Load all BlindLiftStatus records for this cycle
  ├─ 4. For each idea in cycle.ideaIds:
  │       a. Load BlindLiftStatus for cycleId + ideaId
  │       b. If blind NOT lifted → skip idea (not shown on leaderboard yet)
  │       c. If blind lifted → include idea with aggregated scores from BlindLiftStatus
  ├─ 5. Apply optional filters: department, categoryId
  ├─ 6. Sort by totalScore DESC
  ├─ 7. Assign rank (1, 2, 3…) — ties share same rank
  └─ 8. Return ranked list with per-criterion breakdown
```

**Blind Rule on Leaderboard**: An idea only appears on the leaderboard once ALL assigned panel members have submitted scores (blind lifted). Ideas with pending scores are excluded from the ranked view.

---

## 2. Analytics Aggregation Flow

```
GET /analytics
  │
  ├─ 1. requireAuth(event, ['admin'])
  ├─ 2. Parse filters: cycleId?, department?, categoryId?
  ├─ 3. Load all cycles (or specific cycle if cycleId provided)
  ├─ 4. For each cycle, load all BlindLiftStatus records where lifted = true
  ├─ 5. Aggregate:
  │       a. topIdeas: top 5 by totalScore across filtered scope
  │       b. criteriaComparison: avg feasibility, impact, innovation per cycle
  │       c. departmentBreakdown: avg totalScore per department
  ├─ 6. Return aggregated analytics object
```

---

## 3. Export Flow

```
GET /analytics/export?format=csv|pdf
  │
  ├─ 1. requireAuth(event, ['admin'])
  ├─ 2. Run same aggregation as GET /analytics
  ├─ 3. If format=csv:
  │       Serialize to CSV string, return with Content-Type: text/csv
  └─ 4. If format=pdf:
          Generate simple HTML → return as text/html (client prints to PDF)
          Note: Full PDF generation requires a headless browser; for MVP,
          return structured HTML that the browser can print/save as PDF.
```

---

## 4. Ranking Algorithm

```
For each idea with lifted blind:
  rank = position in list sorted by totalScore DESC
  Ties: ideas with equal totalScore share the same rank
  Next rank after a tie skips positions (e.g., 1, 2, 2, 4)
```

---

## 5. Department Breakdown

```
For each idea in scope (blind lifted):
  group by idea.department
  compute: avgTotalScore, ideaCount, avgFeasibility, avgImpact, avgInnovation
  sort by avgTotalScore DESC
```
