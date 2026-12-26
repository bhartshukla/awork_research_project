# Route Migration Plan & Feature Compatibility Map

| Legacy Route | New Canonical Route | Compatibility Handling |
| --- | --- | --- |
| `/` | `/` | Preserved (Public Landing Page, unified design tokens) |
| `/research` | `/research` | Preserved (Public account-free 10-section Research Intelligence) |
| `/dashboard` | `/dashboard` | Rebuilt Home Dashboard (prominent search + insights + projects) |
| `/literature` | `/discover?tab=literature` | Redirects cleanly via `<Navigate />` |
| `/gap-explorer` | `/discover?tab=gaps` | Redirects cleanly via `<Navigate />` |
| `/landscape` | `/discover?tab=gaps` | Redirects cleanly via `<Navigate />` |
| `/projects` | `/projects` | Preserved & enhanced |
| `/projects/:projectId` | `/projects/:projectId` | Consolidated from 9 tabs to 8 tabs + contextual AI Assistant drawer |
| `/questions`, `/methodology`, `/datasets` | `/projects` | Redirects cleanly via `<Navigate />` (scoped to project workspace) |
| `/library` | `/library` | Enhanced with Collections support |
| `/planning` | `/planning` | Preserved |
| `/saved` | `/saved` | New Secondary route (`SavedItemsPage`) |
| `/activity` | `/activity` | Preserved |
| `/settings` | `/settings` | Preserved |
| `/copilot` | `/assistant` | Redirects cleanly via `<Navigate />` |

