# Unit 6: Administration & Audit — Frontend Components

## AdminPage Updates

Two new tabs added to the existing `AdminPage`:
- **Categories** tab — full CRUD for categories
- **Audit Log** tab — read-only audit log viewer with filters

### Updated Tab Type
```typescript
type AdminTab = 'users' | 'cycles' | 'categories' | 'audit';
```

---

## CategoriesTab Component

### State
```typescript
categories: Category[]
isLoading: boolean
error: string | null
modal: 'closed' | 'create' | 'edit'
selected: Category | null
confirmDeactivate: Category | null
```

### Behavior
- On mount: load all categories (including inactive for admin view)
- Create button → opens CategoryModal in create mode
- Edit button → opens CategoryModal in edit mode with pre-filled values
- Deactivate button → shows confirmation dialog → calls deactivateCategory
- Inactive categories shown with visual badge; no deactivate button shown for already-inactive

### CategoryModal
```typescript
interface CategoryModalProps {
  mode: 'create' | 'edit';
  initial?: Category;
  onClose: () => void;
  onSaved: () => void;
}
```
Fields: name (required), description (optional textarea)
Validation: name non-empty, max 100 chars; description max 500 chars

---

## AuditLogTab Component

### State
```typescript
entries: AuditLogEntry[]
total: number
isLoading: boolean
error: string | null
filters: {
  startDate: string   // default: today - 7 days
  endDate: string     // default: today
  actionType: string  // '' = all
  actorId: string     // '' = all
}
lastKey: string | null
```

### Behavior
- On mount: load last 7 days of audit entries
- Filter form: date range pickers + actionType select + actorId text input
- Apply Filters button → reset pagination, reload
- Load More button → append next page using lastKey cursor
- Entries displayed in reverse-chronological table

### AuditLogTable
Columns: Timestamp | Actor | Action Type | Entity Type | Entity ID | Details
- Timestamp: formatted as local datetime
- Details: expandable JSON metadata (click to expand/collapse)
- Accessible: `<table>` with proper `scope` attributes, `aria-live` on loading state

---

## Accessibility Notes
- All modals: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`
- Confirmation dialogs: `role="alertdialog"`
- Tables: `aria-label`, `scope="col"` / `scope="row"`
- Loading states: `aria-live="polite"`
- Error messages: `role="alert"`
- Form inputs: `<label>` with `htmlFor` for all fields
