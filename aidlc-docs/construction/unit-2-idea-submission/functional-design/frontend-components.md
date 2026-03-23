# Frontend Components — Unit 2: Idea Submission

---

## 1. IdeaSubmitPage (`src/modules/ideas/IdeaSubmitPage.tsx`)

### Responsibility
Structured idea submission form with draft saving, file attachment upload, and co-author invitation.

### Component Hierarchy
```
IdeaSubmitPage
  ├─ PageHeader ("Submit an Idea" | "Edit Draft")
  ├─ IdeaForm
  │    ├─ TitleField (input, required)
  │    ├─ DescriptionField (textarea, required, plain text)
  │    ├─ CategorySelect (dropdown from GET /categories, required)
  │    ├─ ExpectedImpactField (textarea, required)
  │    ├─ ResourcesNeededField (textarea, optional)
  │    ├─ TimelineField (input, optional)
  │    ├─ AttachmentSection
  │    │    ├─ FileList (uploaded files with remove button)
  │    │    └─ FileUploadButton (triggers presigned URL flow)
  │    ├─ CoAuthorSection
  │    │    ├─ CoAuthorList (accepted co-authors with remove button)
  │    │    └─ InviteCoAuthorInput (search by name/email + invite button)
  │    └─ FormActions
  │         ├─ SaveDraftButton
  │         └─ SubmitButton (with confirmation dialog)
  └─ SubmitConfirmDialog (modal)
```

### State
```typescript
interface IdeaFormState {
  ideaId: string | null;       // null = new idea
  title: string;
  description: string;
  categoryId: string;
  expectedImpact: string;
  resourcesNeeded: string;
  timeline: string;
  attachments: FileMetadata[];
  coAuthors: CoAuthorInfo[];
  isDirty: boolean;
  isSaving: boolean;
  isSubmitting: boolean;
  error: string | null;
}
```

### User Interaction Flows

**Create / Edit Draft**:
1. On mount: if `ideaId` in URL params → load existing draft via `GET /ideas/:ideaId`
2. User fills fields
3. "Save Draft" → `POST /ideas` (new) or `PUT /ideas/:ideaId` (existing) → shows "Draft saved" toast

**File Upload**:
1. User clicks "Add File" → file picker opens
2. Validate file type and size client-side (≤10MB, allowed types)
3. `POST /ideas/:ideaId/attachments/upload-url` → get presigned URL
4. `PUT <presignedUrl>` directly from browser (no backend proxy)
5. On S3 success → add file to local attachment list

**Invite Co-Author**:
1. User types name/email in search input
2. Calls `GET /users?search=<query>` (admin endpoint — only available if user is admin, otherwise skip search and require exact userId)
3. Clicks "Invite" → `POST /ideas/:ideaId/co-authors`
4. Shows "Invitation sent" confirmation

**Submit**:
1. Client-side validation: all required fields present
2. Opens `SubmitConfirmDialog`: "Once submitted, your idea cannot be edited. Continue?"
3. On confirm → `POST /ideas/:ideaId/submit`
4. On success → navigate to `/ideas/:ideaId` (idea detail)

### Form Validation (client-side)
| Field | Rule |
|---|---|
| title | Required, max 200 chars |
| description | Required, max 5000 chars |
| categoryId | Required, must select from list |
| expectedImpact | Required, max 500 chars |
| resourcesNeeded | Optional, max 500 chars |
| timeline | Optional, max 200 chars |
| file | Max 10MB, allowed types only |

### API Integration
| Action | Endpoint |
|---|---|
| Load draft | `GET /ideas/:ideaId` |
| Save draft (new) | `POST /ideas` |
| Save draft (update) | `PUT /ideas/:ideaId` |
| Submit | `POST /ideas/:ideaId/submit` |
| Get presigned URL | `POST /ideas/:ideaId/attachments/upload-url` |
| Invite co-author | `POST /ideas/:ideaId/co-authors` |
| Remove co-author | `DELETE /ideas/:ideaId/co-authors/:userId` |
| Load categories | `GET /categories` |

### Accessibility
- All form fields have associated `<label>` elements
- Required fields marked with `aria-required="true"`
- Character counters use `aria-live="polite"` for screen reader updates
- File upload uses `<input type="file" accept="...">` with visible label
- Submit confirmation dialog uses `role="alertdialog"`, `aria-modal="true"`

---

## 2. IdeaFeedPage (`src/modules/ideas/IdeaFeedPage.tsx`)

### Responsibility
Browsable feed of all submitted ideas with filtering and pagination.

### Component Hierarchy
```
IdeaFeedPage
  ├─ FeedHeader
  │    ├─ PageTitle ("Ideas")
  │    └─ SubmitIdeaButton (→ /ideas/new, visible to employees)
  ├─ FilterBar
  │    ├─ CategoryFilter (dropdown)
  │    └─ DepartmentFilter (dropdown)
  ├─ IdeaList
  │    └─ IdeaCard (per idea)
  │         ├─ Title + Status badge
  │         ├─ Author + Department + Date
  │         ├─ Category badge
  │         ├─ Description excerpt (first 200 chars)
  │         └─ Comment count
  └─ PaginationControls
```

### State
```typescript
interface FeedState {
  ideas: IdeaSummary[];
  total: number;
  page: number;
  categoryFilter: string | null;
  departmentFilter: string | null;
  isLoading: boolean;
  error: string | null;
}
```

### User Interaction Flows
1. On mount: `GET /ideas?page=1&limit=20` → render idea cards
2. Filter change → reset to page 1, re-fetch with filter params
3. Click idea card → navigate to `/ideas/:ideaId`
4. Pagination: prev/next buttons

### API Integration
| Action | Endpoint |
|---|---|
| List ideas | `GET /ideas?page=&limit=20&categoryId=&department=` |
| Load categories (for filter) | `GET /categories` |

---

## 3. IdeaDetailPage (`src/modules/ideas/IdeaDetailPage.tsx`)

### Responsibility
Full idea detail view with comments section.

### Component Hierarchy
```
IdeaDetailPage
  ├─ IdeaHeader (title, status, author, date, category, department)
  ├─ IdeaBody (description, expectedImpact, resourcesNeeded, timeline)
  ├─ CoAuthorsList (names of co-authors)
  ├─ AttachmentsList (downloadable file links)
  ├─ EditDraftButton (visible to owner/co-author if status=draft)
  └─ CommentsSection
       ├─ CommentList
       │    └─ CommentItem (author, date, content, delete button if own/admin)
       └─ AddCommentForm (textarea + submit, hidden for draft ideas)
```

### API Integration
| Action | Endpoint |
|---|---|
| Load idea | `GET /ideas/:ideaId` |
| Load comments | `GET /ideas/:ideaId/comments` |
| Post comment | `POST /ideas/:ideaId/comments` |
| Delete comment | `DELETE /ideas/:ideaId/comments/:commentId` |

### Accessibility
- Comment list uses `<ul>` / `<li>` semantics
- Delete comment button has `aria-label="Delete comment by [author]"`
- Add comment form has visible label and character counter
