# Functional Design Plan — Unit 2: Idea Submission

## Unit Context
- **Unit**: Unit 2 — Idea Submission
- **Stories**: US-03 (Submit Idea), US-04 (Save Draft), US-05 (Co-Authors), US-06 (Comments)
- **Backend**: IdeaHandler, CommentHandler, IdeaService, AuditService, S3Client
- **Frontend**: IdeaSubmissionModule, IdeaFeedModule
- **DynamoDB Tables**: Ideas, CoAuthorInvitations, FileMetadata, Comments, Categories
- **Depends on**: Unit 0 (infra), Unit 1 (auth middleware)

---

## Generation Steps

- [x] Step 1: Generate `business-logic-model.md`
- [x] Step 2: Generate `business-rules.md`
- [x] Step 3: Generate `domain-entities.md`
- [x] Step 4: Generate `frontend-components.md`

---

## Clarifying Questions & Answers

**Q1**: When an idea is submitted (Draft → Submitted), can the author still edit it if it has NOT yet been assigned to an evaluation cycle?

[Answer]: No. Once submitted, the idea is locked for editing regardless of cycle assignment. Only admins can make corrections.

---

**Q2**: For file attachments — is there a limit on the number of files per idea, or only a per-file size limit (10MB)?

[Answer]: Max 5 files per idea, 10MB per file.

---

**Q3**: What file types are allowed for attachments? (e.g., PDF, images, Office docs, or any type?)

[Answer]: PDF, images (jpg, png, gif), Word/Excel/PowerPoint (.doc, .docx, .xls, .xlsx, .ppt, .pptx). No executables or archives.

---

**Q4**: For co-author invitations — when a co-author accepts, can they edit ALL fields of the idea, or only specific fields?

[Answer]: Co-authors can edit all fields of the idea while it is in Draft status, same as the owner.

---

**Q5**: Can a co-author submit the idea (trigger Draft → Submitted), or only the original owner?

[Answer]: Only the original owner can submit.

---

**Q6**: When a co-author invitation expires (7 days), is it silently discarded or does the idea owner see a notification?

[Answer]: Silently discarded. No notification system currently.

---

**Q7**: For the idea feed — should employees see ALL submitted ideas from all departments, or only ideas from their own department by default (with option to filter)?

[Answer]: All submitted ideas visible to all employees by default. Department filter is optional.

---

**Q8**: Can an employee delete their own comment, or only admins can delete comments?

[Answer]: Both — comment author can delete their own, admin can delete any.

---

**Q9**: For the idea detail view — should comments be paginated or load all at once? Expected volume per idea?

[Answer]: Load all at once. Expected max ~50 comments per idea.

---

**Q10**: Should the idea feed support sorting (e.g., newest first, most commented)? Or just newest first?

[Answer]: Newest first only (by submission date). No other sort options needed.

---

**Q11**: When an idea is in Draft, is it completely invisible to other employees (including in search/feed), or just hidden from the main feed?

[Answer]: Completely invisible to everyone except the author and co-authors.

---

**Q12**: For the `expectedImpact` field — is this a free-text field or a structured dropdown (e.g., Low/Medium/High)?

[Answer]: Free text, max 500 characters.

---

**Q13**: Should the idea submission form support rich text (bold, lists, links) for the Description field, or plain text only?

[Answer]: Plain text only. No rich text editor needed.
