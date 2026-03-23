# Frontend Components — Unit 5: Recognition

---

## 1. RecognitionPage (`src/modules/recognition/RecognitionPage.tsx`)

Recognition wall — visible to all authenticated users.

### Component Hierarchy
```
RecognitionPage
  ├─ PageHeader ("Recognition Wall")
  ├─ WinnerCard[] (one per award record)
  │    ├─ RankBadge (🥇 🥈 🥉)
  │    ├─ IdeaTitle
  │    ├─ RecipientName
  │    ├─ CycleName
  │    └─ AwardedAt date
  └─ AdminAwardSection (admin only)
       ├─ CycleSelector (closed cycles)
       ├─ TopIdeasPreview (top 3 ranked ideas)
       └─ AwardButton → POST /cycles/:cycleId/recognition/award
```

### State
```typescript
interface RecognitionState {
  awards: Award[];
  isLoading: boolean;
  // Admin only
  closedCycles: CycleSummary[];
  selectedCycleId: string | null;
  topIdeas: TopIdeaPreview[];
  isAwarding: boolean;
}
```

### API Integration
| Action | Endpoint |
|---|---|
| Load wall | `GET /recognition` |
| Load closed cycles (admin) | `GET /cycles?status=closed` |
| Preview top ideas (admin) | `GET /cycles/:cycleId/recognition/top` |
| Award recognition (admin) | `POST /cycles/:cycleId/recognition/award` |

### Accessibility
- Rank badges use `aria-label` ("Gold award", "Silver award", "Bronze award")
- Award cards use `<article>` with `aria-label`
- Admin section uses `role="region"` with `aria-labelledby`
