# Frontend Components — Unit 4: Dashboards & Analytics

---

## 1. DashboardPage (`src/modules/dashboard/DashboardPage.tsx`)

Panel member and admin leaderboard view.

### Component Hierarchy
```
DashboardPage
  ├─ CycleSelector (dropdown of open/closed cycles)
  ├─ FilterBar
  │    ├─ DepartmentFilter (select)
  │    └─ CategoryFilter (select)
  └─ LeaderboardTable
       └─ LeaderboardRow (rank, title, dept, scores, total)
```

### State
```typescript
interface DashboardState {
  cycles: CycleSummary[];
  selectedCycleId: string | null;
  department: string | null;
  categoryId: string | null;
  rankedIdeas: RankedIdea[];
  isLoading: boolean;
}
```

### API Integration
- `GET /cycles?status=open` + `GET /cycles?status=closed` → populate cycle selector
- `GET /cycles/:cycleId/dashboard?department=&categoryId=` → leaderboard data

### Accessibility
- Table uses `<th scope="col">` for all column headers
- Rank column uses `aria-label="Rank"`
- Score cells include `aria-label` with criterion name and value

---

## 2. AnalyticsPage (`src/modules/analytics/AnalyticsPage.tsx`)

Admin-only analytics view.

### Component Hierarchy
```
AnalyticsPage
  ├─ FilterBar (cycleId, department, categoryId)
  ├─ TopIdeasSection
  │    └─ TopIdeaCard (rank, title, totalScore, criterion bars)
  ├─ CriteriaComparisonSection
  │    └─ CriteriaTable (cycle × criterion averages)
  ├─ DepartmentBreakdownSection
  │    └─ DepartmentTable (dept, count, avg scores)
  └─ ExportBar
       ├─ ExportCSVButton
       └─ ExportPDFButton (triggers window.print() on HTML report)
```

### API Integration
- `GET /analytics?cycleId=&department=&categoryId=` → analytics data
- `GET /analytics/export?format=csv` → triggers file download
- `GET /analytics/export?format=pdf` → opens HTML in new tab for print

### Accessibility
- All tables use proper `<th scope>` attributes
- Export buttons have descriptive `aria-label`
- Loading states use `aria-live="polite"`
