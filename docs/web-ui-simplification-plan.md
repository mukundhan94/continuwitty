# Web workspace simplification

## Product decision
The web app is a library of reusable context for external agents. Its first job is to help someone find, read, save, and copy a memory. Chat/session management is hidden by default; existing records and backend APIs remain intact. Re-enable the previous workbench only through the build-time `VITE_ENABLE_SESSIONS=true` flag.

## Audit
- Every destination mounts the same three-column chat workspace, even memory and project links.
- Session setup, provider controls, empty pin panels, graph diagnostics, and oversized navigation compete with useful content.
- Glowing teal gradients, rounded display fonts, nested borders, and fixed-height scroll regions reduce readability.
- The default state offers no focused way to read or save context independently of a conversation.

## Implementation order
1. Replace the default app surface with a responsive sidebar and task-specific pages: Memories, Documents, Projects, Transfer, and administrator Access tokens/System health.
2. Make Memories a searchable, paginated library with readable detail, full-context copy, and a private-by-default save form. Preserve drafts on failures. Clearly distinguish loading, empty, search-empty, and error states.
3. Keep project selection consistent across pages; use actual accessible projects, never silently invent a project. Keep ingestion and transfers available without session controls.
4. Refine shared light/dark theme tokens: neutral surfaces, restrained accent, system typography, quiet borders, visible keyboard focus, natural page scrolling.
5. Add tests for hidden routes, no chat API requests, create/read/search and error handling. Check desktop/mobile and both themes in a disposable local environment, then run full quality gates and CodeScene before commit/push.

## Boundaries
No data deletion, permission changes, or session API removal. Do not imply token configuration proves an agent is connected. Advanced curation/graph administration stays in the optional legacy workbench for now. Future work: memory editing/archiving, project membership UX, handoff bundles, agent presence dashboard.

## Shipped scope and follow-up

Steps 1–4 are implemented. Search uses the server across the whole project (up to 50 ranked results); recent browsing loads 48 at a time. In-app draft discard confirmation and failed-save preservation are tested. Default routing makes no chat/session API calls. Light/dark desktop and 390px layouts were visually inspected with a disposable sample memory.

Remaining product work: memory editing/archiving, richer project membership controls, document detail/management, handoff composition, and observed agent presence. The default library intentionally does not expose legacy curation, graph, or session administration. Sessions are hidden, not deleted.

Default acceptance excludes `@sessions`. To exercise the optional workbench, set `VITE_ENABLE_SESSIONS=true` and `ACCEPTANCE_BDD_TAGS='not @bedrock-live and not @library'`.

`make acceptance-test-sessions-docker` starts the optional workbench and runs its separate regression suite. The normal and mock acceptance commands keep sessions disabled.

### Follow-up shipped: sharing and project access

Memory detail now explains its audience and offers confirmed share/private transitions under existing permissions. Projects include owner/admin membership management, named account selection for administrators, ID-based selection for project owners, and a copyable personal account ID. Existing accounts must be on the same server; this is not an invitation or remote hosting flow. Covered by frontend permission/error tests and a real-account Docker acceptance scenario.

### Follow-up shipped: document reading

Documents support a focused upload editor, paginated library, passage search, bookmarkable source readers, and copying full normalized text. Access remains owner/admin or active membership for project-shared documents; a cross-project membership correlation bug in listing is fixed. Handoff composition and document lifecycle actions remain next.

### Follow-up shipped: handoff composition

Transfer offers a selected-context handoff builder alongside project backup/import. Users choose up to 20 memories and documents, add recipient instructions, review full source text, and copy or download Markdown. Selection persists across searches; preparation failures retain the draft and emit no partial bundle. Read authorization is checked by existing APIs during preparation. Acknowledgement makes clear that private source visibility cannot restrict a downloaded copy. Draft persistence, importable handoff manifests, and menubar launch shortcuts remain future work.
