# Logical Components — Unit 4: Dashboards & Analytics

## Backend

### DashboardHandler (`src/handlers/dashboard-handler.ts`)
- Routes: `GET /cycles/:cycleId/dashboard`
- Auth: `['panel_member', 'admin']`
- Dependencies: DashboardService

### AnalyticsHandler (`src/handlers/analytics-handler.ts`)
- Routes: `GET /analytics`, `GET /analytics/export`
- Auth: `['admin']`
- Dependencies: AnalyticsService

### DashboardService (`src/services/dashboard-service.ts`)
- Assembles leaderboard: loads cycle → filters lifted ideas → enriches with idea metadata → ranks
- Dependencies: EvaluationCycleRepository, BlindLiftRepository, IdeaRepository

### AnalyticsService (`src/services/analytics-service.ts`)
- Aggregates top ideas, criteria comparison, department breakdown
- CSV/HTML export generation
- Dependencies: EvaluationCycleRepository, BlindLiftRepository, IdeaRepository

## Frontend

### DashboardPage (`src/modules/dashboard/DashboardPage.tsx`)
- Cycle selector + filter bar + leaderboard table
- Dependencies: cycle-service.ts, dashboard-service.ts (frontend)

### AnalyticsPage (`src/modules/analytics/AnalyticsPage.tsx`)
- Filter bar + top ideas + criteria table + department table + export
- Dependencies: analytics-service.ts (frontend)

### dashboard-service.ts (`src/services/dashboard-service.ts`)
- `getLeaderboard(cycleId, filters)` → `GET /cycles/:cycleId/dashboard`

### analytics-service.ts (`src/services/analytics-service.ts`)
- `getAnalytics(filters)` → `GET /analytics`
- `exportAnalytics(filters, format)` → `GET /analytics/export`
