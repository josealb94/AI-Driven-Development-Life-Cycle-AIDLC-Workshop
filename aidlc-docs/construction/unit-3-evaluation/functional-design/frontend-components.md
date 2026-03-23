# Frontend Components — Unit 3: Evaluation

---

## 1. EvaluationPage (`src/modules/evaluation/EvaluationPage.tsx`)

Panel member scoring interface.

### Component Hierarchy
```
EvaluationPage
  ├─ CycleSelector (dropdown of open cycles assigned to panel member)
  ├─ IdeaList (ideas in selected cycle)
  │    └─ IdeaScoreCard (per idea)
  │         ├─ IdeaTitle + Status (Pending | Scored)
  │         └─ ScoreButton → opens ScoringModal
  └─ ScoringModal
       ├─ IdeaSummary (title, description excerpt)
       ├─ FeasibilitySlider (0–100 + number input)
       ├─ ImpactSlider (0–100 + number input)
       ├─ InnovationSlider (0–100 + number input)
       ├─ JustificationTextarea (required, max 2000 chars)
       └─ SubmitScoreButton (disabled until all fields valid)
```

### State
```typescript
interface EvaluationState {
  cycles: CycleSummary[];
  selectedCycleId: string | null;
  ideas: IdeaWithScoreStatus[];  // { idea, hasScored: boolean }
  scoringIdeaId: string | null;
  isLoading: boolean;
}
```

### User Interaction Flow
1. Load open cycles assigned to panel member: `GET /cycles?status=open`
2. Select cycle → load ideas: `GET /cycles/:cycleId` (ideaIds) → `GET /ideas/:ideaId` per idea
3. Click "Score" on an idea → open ScoringModal
4. Fill scores + justification → `POST /cycles/:cycleId/ideas/:ideaId/scores`
5. On success: mark idea as scored, close modal

### Accessibility
- Sliders use `<input type="range">` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow`
- Paired number input keeps slider and text in sync
- Modal: `role="dialog"`, `aria-modal="true"`, focus trap

---

## 2. AdminModule — Evaluation Cycles Section (in `AdminPage.tsx`)

### Component Hierarchy
```
EvaluationCyclesTab
  ├─ CycleListToolbar (+ Create Cycle button)
  ├─ CycleTable
  │    └─ CycleRow (name, status, startDate, endDate, actions)
  │         └─ ActionMenu: Open | Close | Archive | View Progress
  ├─ CreateCycleModal
  │    ├─ NameField
  │    ├─ StartDateField
  │    ├─ EndDateField
  │    ├─ IdeaMultiSelect (submitted ideas)
  │    └─ PanelMemberMultiSelect (active panel members)
  └─ CycleProgressModal
       └─ ProgressMatrix (panel member × idea → Pending/Submitted)
```

### API Integration
| Action | Endpoint |
|---|---|
| List cycles | `GET /cycles` |
| Create cycle | `POST /cycles` |
| Open cycle | `PUT /cycles/:cycleId/open` |
| Close cycle | `PUT /cycles/:cycleId/close` |
| Archive cycle | `PUT /cycles/:cycleId/archive` |
| View progress | `GET /cycles/:cycleId/progress` |
| List submitted ideas (for selector) | `GET /ideas?status=submitted` |
| List panel members (for selector) | `GET /users?role=panel_member` |

### Accessibility
- Multi-select uses `<select multiple>` with `aria-label`
- Progress matrix uses `<table>` with `<th scope="col">` and `<th scope="row">`
- Status badges use `aria-label`
