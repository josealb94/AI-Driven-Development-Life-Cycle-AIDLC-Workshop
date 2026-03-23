# Business Rules — Unit 4: Dashboards & Analytics

## BR-DASH-01: Blind Enforcement on Leaderboard
Ideas only appear on the leaderboard when their BlindLiftStatus.lifted = true. Ideas with pending scores are excluded entirely — not shown as "pending" or "unranked".

## BR-DASH-02: Admin Sees All Lifted Ideas
Both panel members and admins see the same leaderboard — only ideas with lifted blind status. Admins do not get a special "see all" view on the leaderboard (that is the progress view in Unit 3).

## BR-DASH-03: Leaderboard Requires Open or Closed Cycle
Leaderboard is available for cycles in `open` or `closed` status. Scheduled and archived cycles return an empty leaderboard.

## BR-DASH-04: Analytics Admin Only
All analytics endpoints require `admin` role. Panel members cannot access analytics.

## BR-DASH-05: Analytics Only Uses Lifted Scores
Analytics aggregation only includes ideas where blind has lifted. Partially-scored ideas are excluded from all analytics calculations.

## BR-DASH-06: Export Format Validation
Export format must be `csv` or `pdf`. Any other value returns 400 Bad Request.

## BR-DASH-07: Empty Leaderboard is Valid
If no ideas have lifted blind status in a cycle, the leaderboard returns an empty array — not an error.

## BR-VALIDATION-01: Input Validation

| Field | Rule |
|---|---|
| cycleId (path param) | Required UUID |
| department (query) | Optional string |
| categoryId (query) | Optional UUID |
| format (query) | Optional, must be `csv` or `pdf` if provided |
