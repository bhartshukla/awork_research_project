# AWORK.RE — Database Schema (Cloud Firestore)

Cloud Firestore is the sole application database. Every private document includes `userId`, `createdAt`, and `updatedAt`.

## Collections

| Collection | Key Fields | Ownership |
|---|---|---|
| `users/{uid}` | `uid`, `email`, `displayName`, `photoURL`, `researchInterests`, `preferredDomains`, `createdAt`, `updatedAt` | `request.auth.uid == uid` |
| `research_projects/{projectId}` | `id`, `userId`, `title`, `description`, `research_domain`, `objectives`, `research_questions`, `keywords`, `status`, `progress`, `createdAt`, `updatedAt` | `resource.data.userId == request.auth.uid` |
| `papers/{paperId}` | `id`, `userId`, `title`, `abstract`, `authors`, `publication_year`, `doi`, `source`, `journal`, `citation_count`, `url`, `pdf_url`, `is_open_access`, `topics`, `project_ids`, `tags`, `notes`, `is_read`, `is_important`, `createdAt`, `updatedAt` | `resource.data.userId == request.auth.uid` |
| `paper_analyses/{analysisId}` | `id`, `userId`, `paper_id`, `project_id`, `title`, `abstract`, `overview`, `research_problem`, `research_objectives`, `research_questions`, `methodology`, `dataset_and_tools`, `main_findings`, `limitations`, `future_scope`, `keywords`, `references`, `unavailable_sections`, `createdAt`, `updatedAt` | `resource.data.userId == request.auth.uid` |
| `research_notes/{noteId}` | `id`, `userId`, `title`, `content`, `tags`, `project_id`, `paper_id`, `createdAt`, `updatedAt` | `resource.data.userId == request.auth.uid` |
| `gap_analyses/{analysisId}` | `id`, `userId`, `request`, `status`, `gap_status`, `progress`, `analysis_version`, `retrieved_at`, `completed_at`, `provider_statuses`, `provider_errors`, `papers`, `themes`, `coverage`, `evidence`, `limitations`, `future_work`, `gaps`, `questions`, `ai`, `saved_note_ids`, `created_report_ids`, `refresh_count`, `createdAt`, `updatedAt` | `resource.data.userId == request.auth.uid` |
| `research_reports/{reportId}` | `id`, `userId`, `title`, `project_id`, `paper_ids`, `selected_sections`, `sections`, `references`, `createdAt`, `updatedAt` | `resource.data.userId == request.auth.uid` |
| `user_activity/{activityId}` | `id`, `userId`, `type`, `title`, `entityId`, `createdAt`, `updatedAt` | `resource.data.userId == request.auth.uid` |

## Security Rules

Defined in [firestore.rules](../firestore.rules):
- Default deny on `/{document=**}`.
- `userId` and `createdAt` are immutable on update.
- Backend `UserScopedRepository` independently enforces `userId == user.uid` on all Admin SDK reads/writes.

