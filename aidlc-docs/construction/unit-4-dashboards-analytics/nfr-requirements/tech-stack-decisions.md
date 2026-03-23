# Tech Stack Decisions — Unit 4: Dashboards & Analytics

## Inherited
All infrastructure, runtime, validation, and auth decisions carry forward from Units 0–3.

## Unit 4 Specific

### CSV Export
- **Decision**: Generate CSV in-Lambda using string serialization (no external library)
- **Rationale**: Analytics data is tabular and simple; no need for a CSV library

### PDF Export
- **Decision**: Return structured HTML with print-optimized CSS; client uses `window.print()`
- **Rationale**: Full server-side PDF generation (Puppeteer/headless Chrome) is too heavy for Lambda. HTML-to-print is sufficient for MVP.

### No New DynamoDB Tables
- Unit 4 is read-only — reads from `ideation-evaluation-cycles`, `ideation-blind-lift-status`, and `ideation-ideas`
- No new tables, no new environment variables needed beyond what Unit 3 defined

### Lambda Memory
- `DashboardFunction`: 256 MB (reads multiple DynamoDB items per request)
- `AnalyticsFunction`: 512 MB (aggregates across multiple cycles and ideas)
