# Unit 6: Administration & Audit — NFR Requirements

## Security
- **SEC-01**: All category mutation endpoints require Admin role (JWT claim `role=admin`)
- **SEC-02**: Audit log endpoint requires Admin role — no exceptions
- **SEC-03**: Audit log is append-only; no DELETE or PUT operations on audit entries
- **SEC-04**: Category name uniqueness check must be server-side (not client-only)
- **SEC-05**: Pagination cursor (lastKey) must be opaque (base64-encoded) to prevent DynamoDB key exposure

## Privacy
- **PRI-01**: Audit log entries may contain PII (actor names, email in metadata) — access restricted to Admin only
- **PRI-02**: Audit log API responses must not expose internal DynamoDB key structure directly

## Accessibility
- **A11Y-01**: All admin tables must have `aria-label` and proper `scope` attributes
- **A11Y-02**: Modal dialogs must trap focus and support Escape key to close
- **A11Y-03**: Loading and error states must use `aria-live` regions

## Reliability
- **REL-01**: Category deactivation must be idempotent (deactivating an already-inactive category returns success)
- **REL-02**: Audit log queries spanning multiple dates must aggregate results correctly across DynamoDB partition keys

## Scalability
- **SCA-01**: Audit log query iterates over date-range partitions; max 90-day window prevents unbounded scans
- **SCA-02**: Category list uses Scan (acceptable — categories are a small, bounded dataset)
