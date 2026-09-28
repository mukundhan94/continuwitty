# Public website UX audit — 2026-09-28

Audited the landing page at the shared server address, all five public navigation
routes, the sign-in destination, and shared link styling.

| Finding | Change |
| --- | --- |
| Pale text and translucent cyan controls nearly disappear against the light background | All active public pages use the existing semantic theme colors, opaque cards, and contrasting action text |
| “Start Flowing” does not describe the next action | Explicit Open workspace and Sign in links, with invitation guidance |
| Pricing plan buttons have no action; architecture-review links lead to login | Removed inactive plan controls and unsupported sales promises; retained `/pricing` as a hosting guide |
| Product and developer pages promote hidden sessions and incorrect MCP examples | Replaced with memory, document, project, invitation, and actual CLI/MCP workflows |
| Many links blend into surrounding body text | Accent-colored, underlined text links; distinct filled and outlined action links |
| Public pages have no theme control | Added a labeled theme switch using the same saved preference as the workspace |
| Mobile navigation does not expose its expanded state | Menu has aria-expanded/aria-controls and closes after selection |
| Long pages make navigation and keyboard entry cumbersome | Shorter pages, skip-to-content link, and main-content focus/scroll reset on public route changes |
| Remote visitors cannot discover how to get an account from sign-in | Added invitation guidance and a working Back to home link |

All existing public URLs are preserved. Links remain relative to the current
server origin, including remote IP/hostname deployments. No external checkout,
sales booking, public registration, or automatic hosting is implied.

Validation includes route/render unit tests, theme switching and keyboard-focus
regressions, and a browser scenario covering six pages at 1280px and 390px in both
themes. It checks horizontal overflow, actual rendered text/control contrast
(at least 4.5:1), same-origin link destinations, responsive navigation, protected
access-token routing to sign-in, and keyboard access to the skip link. This is a
focused regression audit, not a claim of full accessibility certification.


## Follow-up: visual explanations and icon controls

Restored the useful memory-loop, architecture, and before/after concepts from the
original pages as responsive, text-accessible diagrams and practical examples.
The guide now defines an engram and MCP, and shows a teammate handoff across agents.
The theme switch uses a sun/moon icon with an action tooltip and accessible name
in both public navigation and the workspace. Existing theme persistence remains.
