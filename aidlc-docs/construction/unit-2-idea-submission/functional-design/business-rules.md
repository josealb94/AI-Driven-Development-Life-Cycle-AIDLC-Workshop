# Business Rules — Unit 2: Idea Submission

---

## BR-IDEA-01: Idea Editing Locked After Submission
Once an idea transitions from `draft` to `submitted`, no further edits are permitted by the author or co-authors. Returns 409 Conflict if edit is attempted on a non-draft idea.

## BR-IDEA-02: Only Owner Can Submit
Only the original idea owner (authorId) can trigger the Draft → Submitted transition. Co-authors cannot submit. Returns 403 Forbidden.

## BR-IDEA-03: Required Fields for Submission
Before transitioning to `submitted`, all required fields must be present and non-empty:
- `title` (max 200 chars)
- `description` (max 5000 chars, plain text)
- `categoryId` (must reference an active category)
- `expectedImpact` (max 500 chars)

## BR-IDEA-04: Department Auto-Tag
The `department` field on an idea is automatically set from the submitter's JWT claim (`ctx.department`) at creation time. It cannot be manually overridden by the user.

## BR-IDEA-05: Draft Visibility
Draft ideas are invisible to all users except the author and accepted co-authors. They do not appear in the idea feed, search results, or any listing endpoint for other users.

## BR-IDEA-06: Category Must Be Active
The `categoryId` on an idea must reference a category with `status = 'active'`. Deactivated categories cannot be selected for new ideas. Existing ideas retain their category label even if the category is later deactivated.

---

## BR-ATTACH-01: Max 5 Attachments Per Idea
An idea may have at most 5 file attachments. Attempting to generate a 6th presigned URL returns 409 Conflict.

## BR-ATTACH-02: Max 10MB Per File
Enforced via S3 presigned URL policy (`ContentLengthRange: [1, 10485760]`). Files exceeding 10MB are rejected by S3 directly.

## BR-ATTACH-03: Allowed File Types
Only the following MIME types are permitted: PDF, JPEG, PNG, GIF, DOC, DOCX, XLS, XLSX, PPT, PPTX. Any other content type returns 400 Bad Request.

## BR-ATTACH-04: Attachments Only on Drafts
Presigned upload URLs can only be generated while the idea is in `draft` status. Attempting to upload to a submitted idea returns 409.

## BR-ATTACH-05: Attachment Ownership
Only the idea owner or an accepted co-author can request a presigned upload URL.

---

## BR-COAUTHOR-01: Co-Authors Only on Drafts
Co-author invitations can only be sent while the idea is in `draft` status. Returns 409 if idea is already submitted.

## BR-COAUTHOR-02: Owner Cannot Invite Themselves
The idea owner cannot invite themselves as a co-author. Returns 400 Bad Request.

## BR-COAUTHOR-03: Invitation Expiry
Co-author invitations expire after 7 days. Expired invitations are silently ignored — no notification is sent.

## BR-COAUTHOR-04: No Duplicate Invitations
If an active (pending) invitation already exists for the same ideaId + inviteeId, a new invitation cannot be created. Returns 409 Conflict.

## BR-COAUTHOR-05: Co-Author Edit Rights
Accepted co-authors have the same edit rights as the owner on a draft idea (all fields). They cannot submit or remove other co-authors.

## BR-COAUTHOR-06: Only Owner Can Remove Co-Authors
Only the original owner can remove a co-author. Removal also revokes any pending invitation for that user on the same idea.

## BR-COAUTHOR-07: Co-Authors Credited on Recognition
All accepted co-authors are listed on the idea and receive recognition awards alongside the owner (enforced in Unit 5).

---

## BR-COMMENT-01: Comments Only on Submitted Ideas
Comments can only be posted on ideas with status `submitted` or `inEvaluation`. Draft ideas cannot receive comments.

## BR-COMMENT-02: Comment Content Limits
Comment content must be non-empty and max 1000 characters.

## BR-COMMENT-03: Comment Deletion Rights
A comment can be deleted by: (a) the comment author, or (b) an admin. No other user can delete a comment.

## BR-COMMENT-04: Comments Are Immutable
Comments cannot be edited after posting. Only deletion is permitted.

---

## BR-FEED-01: Feed Shows Only Non-Draft Ideas
The idea feed (`GET /ideas`) returns only ideas with status `submitted` or `inEvaluation`. Draft ideas are excluded.

## BR-FEED-02: Feed Sorted Newest First
Ideas in the feed are sorted by `submittedAt` descending. No other sort order is supported.

## BR-FEED-03: Feed Pagination
Default page size is 20 ideas per page. Maximum page size is 50.

---

## BR-VALIDATION-01: Input Validation Rules

| Field | Rule |
|---|---|
| title | Required, 1–200 chars |
| description | Required, 1–5000 chars |
| categoryId | Required, valid UUID, active category |
| expectedImpact | Required, 1–500 chars |
| resourcesNeeded | Optional, max 500 chars |
| timeline | Optional, max 200 chars |
| comment content | Required, 1–1000 chars |
| filename (attachment) | Required, max 255 chars |
| contentType (attachment) | Must be in allowed MIME type list |
