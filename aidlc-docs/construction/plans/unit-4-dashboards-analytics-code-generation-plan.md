# Unit 4: Dashboards & Analytics — Code Generation Plan

## Steps

- [x] **Step 1**: Create `src/services/dashboard-service.ts` — leaderboard assembly with blind enforcement, ranking, filters
- [x] **Step 2**: Create `src/services/analytics-service.ts` — top ideas, criteria comparison, department breakdown, CSV/HTML export
- [x] **Step 3**: Replace stub `src/handlers/dashboard-handler.ts` — full handler, 1 route
- [x] **Step 4**: Replace stub `src/handlers/analytics-handler.ts` — full handler, 2 routes
- [x] **Step 5**: Create frontend `src/services/dashboard-service.ts`
- [x] **Step 6**: Create frontend `src/services/analytics-service.ts`
- [x] **Step 7**: Replace stub `src/modules/dashboard/DashboardPage.tsx` — leaderboard UI
- [x] **Step 8**: Replace stub `src/modules/analytics/AnalyticsPage.tsx` — analytics UI with export
- [x] **Step 9**: Create `aidlc-docs/construction/unit-4-dashboards-analytics/code/dashboards-analytics-summary.md`

## Extension Compliance
| Extension | Status |
|---|---|
| SECURITY | Enforced — requireAuth, blind enforcement server-side |
| A11Y | Enforced — table scope attributes, aria-live |
| GIT | Enforced — commit message in summary |
| PRIVACY | Enforced — no PII in analytics aggregations |
| LANG/TRUST/PERF/VDATA/TEST | N/A — disabled |
