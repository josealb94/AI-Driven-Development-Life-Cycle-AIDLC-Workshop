# NFR Requirements — Unit 4: Dashboards & Analytics

## NFR-DASH-SEC-01: Authorization
- Leaderboard requires `panel_member` or `admin` role
- All analytics endpoints require `admin` role only
- Unauthorized access returns 403

## NFR-DASH-SEC-02: Blind Enforcement
- Leaderboard MUST NOT expose scores for ideas where blind has not lifted
- This is enforced server-side — client cannot bypass by passing extra query params

## NFR-DASH-PRIV-01: No PII in Analytics
- Analytics aggregations return department names and scores only — no individual user names or emails
- Top ideas include ideaId and title, not author PII

## NFR-DASH-A11Y-01: Table Accessibility
- All leaderboard and analytics tables use `<th scope="col/row">` attributes
- Score values include text labels, not color alone

## NFR-DASH-A11Y-02: Export Accessibility
- CSV export is a plain text format, inherently accessible
- PDF export uses structured HTML with semantic headings

## NFR-DASH-REL-01: Graceful Empty State
- Empty leaderboard (no lifted ideas) returns 200 with empty array, not 404
- Empty analytics returns 200 with zeroed aggregations
