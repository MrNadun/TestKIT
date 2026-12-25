# TestKIT Architecture (Sprint 3D)

## Overview

TestKIT is a static, client-side web application built with HTML5, CSS3, and vanilla JavaScript (ES modules). There is no backend, no build step, and no runtime dependency beyond a modern browser (plus Lucide icons loaded asynchronously from a CDN with a local SVG fallback).

Sprint 01 established the foundation (design system, shell, routing, theme). Sprint 02 added functional local-only test modules, the command palette, and local activity history. Sprint 3A added a shared test lifecycle manager, resource cleanup guarantees, and clearer permission/device error handling. Sprint 3B expanded the diagnostic depth of all 7 tools while preserving the same privacy and lifecycle guarantees. Sprint 3D polished UX/accessibility: command-palette focus trap and quick actions, richer local activity history controls, mobile-drawer a11y hardening, and a local icon fallback.

## Design Direction

- **Tone:** Calm, precise, instrument-like. A diagnostic workspace, not a marketing page.
- **Color system:** Graphite/slate surfaces with a warm amber accent (`#d7a86e` in dark mode) used sparingly for focus, active states, and key actions.
- **Typography:** Instrument Sans for UI/body (clear, modern, readable) and IBM Plex Mono for small technical/meta labels.
- **Layout:** Sidebar workspace + top bar + content canvas. Information is grouped into panels with clear hierarchy.
- **Dark-first:** Default dark theme, with a fully supported light theme.
- **Restraint:** No decorative gradients as filler, no glass overload, no noisy animations. Motion is limited to subtle transitions and respects `prefers-reduced-motion`.

> **Reference note:** The sprint brief included a UI reference link. The shared ChatGPT link could not be fully accessed (it resolved to a login/share wrapper without exposing the full design context). The implementation follows the stated visual direction (premium dark-first diagnostic dashboard, light mode, clear hierarchy) and the frontend-design skill guidance.

## Folder Structure

```text
TestKIT/
├── index.html              # Single-page app shell and all page sections
├── css/
│   ├── variables.css       # Design tokens (colors, type, spacing, radii, shadows)
│   ├── main.css            # Reset/base, focus, scrollbars, utilities
│   ├── layout.css          # App grid, sidebar, topbar, footer, page switching
│   ├── components.css      # Buttons, panels, pills, empty states, command palette
│   ├── dashboard.css       # Dashboard cards, test layouts, system/settings views
│   └── responsive.css      # Breakpoints and mobile drawer behavior
├── js/
│   ├── app.js              # Entry point; palette, activity UI, module registration
│   ├── core/
│   │   ├── state.js        # Small shared state object
│   │   ├── theme.js        # Theme preference, persistence, system sync
│   │   ├── navigation.js   # Hash routing, sidebar/mobile nav, header updates
│   │   └── testLifecycle.js # Test stop registry and global cleanup hooks
│   ├── modules/            # 7 local-only hardware test modules
│   └── utils/
│       ├── deviceInfo.js   # Browser-reported device/environment info
│       ├── mediaErrors.js  # getUserMedia error guidance
│       └── storage.js      # Local recent-activity helpers
├── assets/
│   ├── icons/              # Local icons (if needed)
│   └── images/             # Local images/screenshots
└── docs/
    ├── ARCHITECTURE.md
    └── QA_CHECKLIST.md
```

## Runtime Architecture

### Entry point

`js/app.js` initializes the app on `DOMContentLoaded` (or immediately if the DOM is already ready). Initialization order:

1. Global error handlers (console logging)
2. Theme system
3. Icon rendering (Lucide CDN when available, local SVG fallback via `js/utils/icons.js`)
4. Test lifecycle hooks (`beforeunload`, `pagehide`, `visibilitychange`, `testkit:navigate`)
5. Navigation/routing
6. Device info rendering
7. Local recent-activity rendering and clear control
8. Command palette (`Ctrl/Cmd + K`)
9. Hardware test modules and their `stop*` handlers registered with `testLifecycle.js`

### Routing / Navigation

- Hash-based routing (`#dashboard`, `#keyboard`, etc.).
- `navigation.js` owns:
  - route validation
  - showing/hiding `.page` sections
  - active nav state
  - topbar title/breadcrumb updates
  - mobile drawer open/close (with `aria-hidden`/`inert` sync and focus restore)
  - desktop sidebar collapse/expand (persisted in `localStorage`)
- Unknown hashes fall back to the dashboard.
- `navigateTo()` dispatches `testkit:navigate` with `{ detail: { page } }` so the lifecycle manager can stop tests on other routes.

### Theme System

- Preferences: `system | dark | light`.
- Stored in `localStorage` under `testkit-theme`.
- On load: stored preference is applied; `system` resolves via `prefers-color-scheme`.
- `system` mode listens for OS theme changes.
- Theme is applied by setting `data-theme` on `<html>` so CSS variables in `variables.css` switch instantly.
- The toggle button and Settings radio group stay in sync.

### State

`js/core/state.js` holds a small shared state object (current page, theme preference, sidebar state, and lightweight test counters). Media streams and audio nodes are owned by their individual modules, not global state.

### Command Palette & Local Activity (Sprint 3D)

- The command palette is a modal dialog with `role="combobox"` input + `role="listbox"` options, `aria-activedescendant` tracking, Arrow/Home/End navigation, Enter-to-run, Escape-to-close, and a Tab/Shift+Tab focus trap.
- Commands are grouped (navigation/tools + quick actions) and include theme switching and “Stop all active tests”.
- Recent activity is stored locally (`testkit-recent-activity`, max 8). The dashboard renders icons, relative timestamps, per-item “Run again” actions, and a two-step clear confirmation. Activity is never uploaded.

### Test Lifecycle & Cleanup (Sprint 3A)

`js/core/testLifecycle.js` maintains a route-to-stop-handler registry:

- `registerTest(route, { stop })` — modules register a stop function from `js/app.js`.
- `stopAllTests(activeRoute, context)` — stops every test except the active route (used on navigation), or all tests (used on `beforeunload`, `pagehide`, and `visibilitychange` when hidden).
- `context.reason` (`manual`, `navigate`, `hidden`, `beforeunload`) lets modules decide whether to write a local recent-activity entry: navigation/manual stops log completed tests; hidden/unload stops clean up silently.

Media modules guard against race conditions: a monotonically increasing start token ensures that if a permission prompt resolves after the user left the page, the newly received `MediaStream` tracks are stopped immediately and never attached to the DOM. Track `ended` events also release resources if a device is disconnected or permission is revoked mid-test.

`js/utils/mediaErrors.js` maps `NotAllowedError`, `NotFoundError`, `NotReadableError`, `AbortError`, and insecure contexts to clear, user-facing guidance.

### Diagnostic Depth (Sprint 3B)

Each module now exposes richer local-only telemetry without changing the lifecycle contract:

- **Keyboard:** session-based local tester (Start/Resume, End, Reset, Fullscreen toggle). Renders a full 104-key on-screen layout (`data-key-code` per key, main + nav + numpad) with three visual states: default, pressed (active), tested (persisted for the session). Uses `keydown`/`keyup` with `event.code` as primary mapping and location-aware fallback for Shift/Ctrl/Alt/Meta/Enter. Tracks unique tested keys, completion %, remaining count, press/release event counts, last detected key/code/location, and a bounded local event log (10 entries). Repeats/already-tested keys do not increase unique tested count. Default browser actions are prevented only while the session is active and only for non-shortcut keys (Escape/F11 and Ctrl/Meta/Alt combos are not blocked); window blur clears pressed visuals safely. End stops capture but keeps results; Reset clears all states. Completion is reported as browser-detected input, not physical hardware certification.
- **Mouse:** double-click counter, wheel delta readout, pointer in/out state, and a short-lived canvas movement trail (1.2 s, 80 points) cleared on Stop/navigation.
- **Screen:** three pattern sets (solid, gradient/banding, grayscale steps), quick-jump swatches, numeric 1–9 shortcuts in solid mode, and an optional Fullscreen API toggle; overlay and body overflow are restored on exit.
- **Camera:** `enumerateDevices` camera selector (re-populated on `devicechange`), mirrored preview toggle, and resolution/frame-rate readout (`getSettings().frameRate`, `requestVideoFrameCallback`, or "Not reported"), plus explicit device status (`In use locally` / `Released`).
- **Microphone:** device selector, peak-hold marker, live time-domain waveform canvas, and a no-signal hint after 2.5 s of silence. Analysis uses `AnalyserNode` only; no audio buffers are recorded.
- **Speaker:** stereo channel tones, 220/440/880 Hz buttons, and a gentle 4-step frequency sweep (220–880 Hz) with immediate Stop; `AudioContext` is closed on navigation/tab hide.
- **Gamepad:** controller selector, configurable deadzone (0–0.4), visual stick/trigger gauges, and standard button labels; polling only starts after an explicit Start click.

### Device Information

`js/utils/deviceInfo.js` reads browser-exposed values (user agent/platform, screen/viewport, hardware concurrency, device memory when available, touch points, connection info where supported). It renders:

- Dashboard device overview card
- System Information page
- Small context values (e.g., screen test display)

Values are displayed as browser-reported information and are never sent anywhere.

## CSS Architecture

- **`variables.css`**: single source of truth for tokens and theme palettes.
- **`main.css`**: reset, base typography, focus-visible, scrollbar, utilities.
- **`layout.css`**: structural shell (sidebar, topbar, content, footer).
- **`components.css`**: reusable component styles.
- **`dashboard.css`**: page-specific composition.
- **`responsive.css`**: breakpoint adjustments.

Naming is descriptive and component-oriented (e.g., `.test-card`, `.panel-header`, `.status-pill`). Styles avoid deep selector chains.

## Accessibility

- Semantic landmarks (`header`, `nav`, `main`, `footer`, `section`).
- Skip-to-content link.
- Visible `:focus-visible` outlines.
- Icon-only buttons include `aria-label`.
- Mobile drawer uses `aria-expanded` and `aria-controls`; Escape closes it.
- Theme toggle exposes `aria-pressed` and descriptive label.
- Decorative icons are marked `aria-hidden="true"`.
- `prefers-reduced-motion` reduces transitions/animations.

## Privacy & Security

- No backend, no analytics, no third-party tracking.
- Camera/microphone access is requested only after an explicit Start click; streams and audio contexts are released on Stop, navigation, tab hide, and page unload.
- No camera frames, microphone audio, or keyboard input are recorded, stored, or transmitted.
- Recent activity stores only short local descriptions in `localStorage` (`testkit-recent-activity`, max 8 entries) and can be cleared from the dashboard.
- No secrets, no `.env` files.
- No unsafe HTML injection; UI text is static or uses `textContent`.
- External links use `rel="noopener noreferrer"`.
- Lucide CDN script is `async` so slow or offline icon loading does not block app startup.

## Completed Sprints

- **Sprint 01:** Design system, app shell, routing, theme system, dashboard, and UI foundations.
- **Sprint 02:** Functional local-only tests for all 7 tools, command palette, and local recent activity.
- **Sprint 3A (Reliability & Safety):** Shared lifecycle manager, cleanup on navigation/tab-hide/unload, permission/device error guidance, race-safe media startup, and headless Chrome/Edge QA with simulated media devices.
- **Sprint 3B (Diagnostic Depth):** richer keyboard/mouse telemetry, screen pattern modes and fullscreen option, camera/mic device selection and quality telemetry, speaker frequency options/sweep, and gamepad stick/trigger visualization with deadzone. Validated with 13/13 headless Chrome and Edge checks using simulated media devices.

## Remaining Roadmap

- **Sprint 3D (UX & product polish):** command-palette focus trap and quick actions, activity-history polish, accessibility pass, screenshots and docs.
