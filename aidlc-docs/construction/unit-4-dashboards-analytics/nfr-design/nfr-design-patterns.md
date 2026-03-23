# NFR Design Patterns — Unit 4: Dashboards & Analytics

## Pattern 1: Blind-Aware Leaderboard Assembly
Only ideas with `BlindLiftStatus.lifted = true` are included. Service loads all ideaIds from the cycle, fetches BlindLiftStatus for each, filters to lifted only, then enriches with idea metadata.

## Pattern 2: Deny-by-Default Authorization (Inherited)
Reuses `requireAuth(event, roles[])` from Unit 1. Leaderboard: `['panel_member', 'admin']`. Analytics: `['admin']`.

## Pattern 3: Parallel DynamoDB Reads
Leaderboard and analytics fetch multiple idea records. Use `Promise.all()` to parallelize GetItem calls rather than sequential fetching.

## Pattern 4: CSV Serialization Without External Libraries
```typescript
function toCsv(headers: string[], rows: string[][]): string {
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  return [headers, ...rows].map((r) => r.map(escape).join(',')).join('\n');
}
```

## Pattern 5: HTML Export for PDF
Return structured HTML with `Content-Type: text/html`. Frontend opens in new tab; user prints via `Ctrl+P` / `window.print()`. Avoids Lambda cold-start overhead of headless browser.

## Pattern 6: Zod Input Validation (Inherited)
Query parameters validated with Zod: cycleId as UUID, format as enum `['csv', 'pdf']`.
