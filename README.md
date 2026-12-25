# TestKIT

<p align="center">
  <img src="assets/images/repologo.jpg" alt="TestKIT logo" width="320">
</p>

**Test Everything. Trust Your Device.**

[![License: MIT](https://img.shields.io/badge/License-MIT-d7a86e.svg)](LICENSE)
[![Stack: HTML5 / CSS3 / Vanilla JS](https://img.shields.io/badge/Stack-HTML5%20%2F%20CSS3%20%2F%20Vanilla%20JS-2a3138.svg)](#technology-stack)
[![Build: none](https://img.shields.io/badge/Build-none-2a3138.svg)](#deployment)

TestKIT is a free, open-source, browser-based hardware diagnostics toolkit. It helps you quickly check common device hardware — keyboard, mouse, screen, camera, microphone, speakers, and gamepad — using only APIs already built into the browser.

**Everything runs locally in your browser.** No backend, no database, no uploads, no analytics, no build step.

Repository: [github.com/MrNadun/TestKIT](https://github.com/MrNadun/TestKIT) · Maintainer: [MrNadun](https://github.com/MrNadun)

![TestKIT dashboard](docs/screenshot-dashboard.png)

---

## Features

**7 local-only diagnostic tools**

| Tool | What it checks |
| --- | --- |
| **Keyboard** | Full-size 104-key on-screen keyboard, live `keydown`/`keyup` detection via `event.code`, pressed/tested states, unique-key progress, completion summary, last-key details, optional Fullscreen |
| **Mouse** | Left/right/middle/double clicks, wheel delta, pointer state, coordinates, temporary movement trail, reset |
| **Screen** | Solid colors, gradient/banding, grayscale modes, quick-jump swatches, optional Fullscreen API, keyboard/click navigation |
| **Camera** | Local preview, device selection, mirroring, resolution & frame-rate readout, explicit start/stop |
| **Microphone** | Local level meter with peak hold, live waveform, no-signal hint, device selection — no recording or upload |
| **Speaker** | User-initiated left/right/both channel tones, 220/440/880 Hz tones, gentle frequency sweep with stop control |
| **Gamepad** | Controller selection, calibrated deadzone, stick/trigger visualizers, standard button map, axis readout |

**App shell & UX**

- Dark-first graphite/slate design with warm amber accent, plus a full light theme (system preference detection + local persistence)
- Responsive layout with collapsible desktop sidebar and mobile drawer
- Dashboard with browser-reported device overview, test shortcuts, and local recent activity
- Command palette (`Ctrl/Cmd + K`) with filtering, keyboard navigation, focus trap, and quick actions
- Automatic cleanup: active tests stop on route change, tab hiding, or page unload
- Clear camera/microphone permission and device-error guidance (denied, missing, busy, insecure context)
- System Information and Settings pages
- Accessible controls, visible focus indicators, and `prefers-reduced-motion` support
- Footer with project attribution and links to GitHub and WhatsApp

---

## Technology Stack

- **HTML5** — single static shell (`index.html`) with hash-routed page sections
- **CSS3** — custom-property design tokens, Grid, Flexbox, responsive breakpoints
- **Vanilla JavaScript (ES6+)** — native ES modules, no framework, no bundler, no TypeScript
- **Lucide icons** — loaded from CDN with a local SVG fallback (`js/utils/icons.js`)
- **Fonts** — Instrument Sans and IBM Plex Mono via Google Fonts (system fallbacks apply if offline)

> No `package.json`, no dependencies to install, no compilation, and no environment variables.

---

## Quick Start (Local Development)

Because the app uses ES modules, serve it over HTTP — opening `index.html` directly with `file://` may be blocked by browser CORS rules.

**Prerequisites:** a modern browser and any one of Python 3, Node.js, or VS Code.

```bash
# Option 1: Python 3
python -m http.server 8000 --bind 127.0.0.1
# → http://127.0.0.1:8000

# Option 2: Node.js (npx)
npx serve .
# → URL printed in the terminal

# Option 3: VS Code
# Install "Live Server", right-click index.html → Open with Live Server
```

Camera and microphone tests require a **secure context**: `localhost` / `127.0.0.1` or HTTPS. All other tools work on plain HTTP as well.

### Routes

Navigation uses URL hashes, so no server-side rewrites are needed:

| Hash | Page |
| --- | --- |
| `#dashboard` | Dashboard (default) |
| `#keyboard` | Keyboard Test |
| `#mouse` | Mouse Test |
| `#screen` | Screen Test |
| `#camera` | Camera Test |
| `#microphone` | Microphone Test |
| `#speaker` | Speaker Test |
| `#gamepad` | Gamepad Test |
| `#system-info` | System Information |
| `#settings` | Settings (includes About / shortcuts) |

---

## Project Structure

```text
.
├── index.html                 # Single-page app shell, all page sections, 104-key layout
├── LICENSE                    # MIT License
├── README.md
├── .gitignore
├── assets/
│   └── images/                # logo.png (favicon + header), repologo.jpg
├── css/
│   ├── variables.css          # Design tokens and dark/light theme values
│   ├── main.css               # Reset, base, focus, utilities
│   ├── layout.css             # App shell, sidebar, topbar, footer, page switching
│   ├── components.css         # Buttons, panels, pills, command palette
│   ├── dashboard.css          # Dashboard and individual test layouts
│   └── responsive.css         # Breakpoints and mobile drawer behavior
├── js/
│   ├── app.js                 # Entry point, module registration, palette, activity UI
│   ├── core/
│   │   ├── state.js           # Shared app state
│   │   ├── theme.js           # Theme preference, persistence, system sync
│   │   ├── navigation.js      # Hash routing and navigation drawer
│   │   └── testLifecycle.js   # Stop/cleanup registry and global hooks
│   ├── modules/
│   │   ├── keyboardTest.js
│   │   ├── mouseTest.js
│   │   ├── screenTest.js
│   │   ├── cameraTest.js
│   │   ├── microphoneTest.js
│   │   ├── speakerTest.js
│   │   └── gamepadTest.js
│   └── utils/
│       ├── deviceInfo.js      # Browser-reported environment info
│       ├── icons.js           # Local SVG icon fallback
│       ├── mediaErrors.js     # Permission/device error guidance
│       └── storage.js         # Local recent-activity storage
└── docs/
    ├── ARCHITECTURE.md        # Runtime architecture and design notes
    ├── QA_CHECKLIST.md        # Manual QA cases
    └── screenshot-*.png       # Visual documentation
```

### Architecture at a Glance

- `js/app.js` initializes theme, icons, lifecycle hooks, navigation, command palette, and each test module once on load.
- `js/core/testLifecycle.js` holds a registry of active test stop handlers and fires them on `testkit:navigate`, `visibilitychange` (hidden), `pagehide`, and `beforeunload`. Every test module registers its cleanup function here so cameras, microphones, audio oscillators, animation loops, and key listeners are released reliably.
- `js/core/navigation.js` handles hash routing and updates the page title and active nav state.
- `js/utils/storage.js` stores only the last 8 local test summaries under `testkit-*` `localStorage` keys; users can clear them from Settings.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full details.

---

## Privacy Principles

- **Local-only processing.** Hardware checks run entirely in the browser.
- **No uploads or recording.** Camera preview, microphone level data, key events, and test results never leave your device.
- **No tracking by default.** No analytics, telemetry, or tracking scripts.
- **Transparent permissions.** Camera and microphone access is requested only when you press Start. Stopping, navigating away, or hiding the tab releases the device.
- **Local activity history.** Up to 8 test summaries are kept in `localStorage` and can be cleared at any time.

> Note: typography and icons are fetched from Google Fonts and the Lucide CDN. No user data is sent to those services; icons fall back to local inline SVGs if the CDN is unavailable.

---

## Browser Support & Known Limitations

TestKIT targets modern evergreen browsers: **Chrome, Edge, Firefox, Safari** (latest versions).

- Camera and microphone tests require HTTPS or `localhost`.
- Hardware APIs differ between browsers and operating systems; some device details (e.g. device memory, connection info) may show as “Not reported”.
- `PrintScreen`, `Meta/OS`, `Fn` combos, and OS/browser-reserved shortcuts may not reach the page during the keyboard test. `event.code` maps physical key positions, so legends on non-US layouts may differ from the on-screen US-style layout.
- On-screen mobile keyboards usually do not emit full physical `keydown`/`keyup` code coverage; the keyboard tester is designed primarily for physical keyboards.
- Results confirm **browser-detected input**, not a certification of every physical hardware switch.

---

## Quality Checks

Syntax check all JavaScript files (no build/lint toolchain required):

```bash
# macOS / Linux
find js -name "*.js" -exec node --check {} \;
```

```powershell
# Windows PowerShell
Get-ChildItem -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
```

Before opening a pull request, run through [docs/QA_CHECKLIST.md](docs/QA_CHECKLIST.md), including Start/End/Reset/Fullscreen flows, route-change cleanup, blur handling, dark/light themes, responsive layout, focus indicators, reduced motion, and console errors.

Screenshots: [dashboard](docs/screenshot-dashboard.png) · [keyboard](docs/screenshot-keyboard.png) · [light theme](docs/screenshot-dashboard-light.png) · [command palette](docs/screenshot-command-palette.png)

---

## Deployment

TestKIT is a **static site served from the repository root**. There is no framework preset, no build command, and no output folder to configure beyond the root directory. Hash-based routing works on any static host without rewrite rules.

All three platforms below provide free HTTPS automatically (required for camera/microphone permissions) and support deploying directly from GitHub.

| Platform | Framework preset | Build command | Publish / output directory |
| --- | --- | --- | --- |
| **Vercel** | Other (Static) | *(leave empty)* | `.` (root, or leave empty) |
| **Netlify** | *(none)* | *(leave empty)* | `.` or `/` (root) |
| **Cloudflare Pages** | None | *(leave empty)* | `/` (root) |

> If a platform UI requires a build command, use the no-op `true` and set the output directory to `.` / `/`.

### Deploy to Vercel

1. Push this repository to `https://github.com/MrNadun/TestKIT`.
2. Sign in at [vercel.com](https://vercel.com) → **Add New → Project**.
3. Import the `MrNadun/TestKIT` repository.
4. Configure:
   - **Framework Preset:** `Other`
   - **Root Directory:** `./`
   - **Build Command:** leave empty
   - **Output Directory:** `.` (or leave empty)
   - **Install Command:** leave empty
5. Click **Deploy**. Your site is live at `https://<project>.vercel.app`.

### Deploy to Netlify

1. Sign in at [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project**.
2. Choose **GitHub** and select `MrNadun/TestKIT`.
3. Configure:
   - **Base directory:** leave empty
   - **Build command:** leave empty
   - **Publish directory:** `.` (or `/`)
4. Click **Deploy site**. Your site is live at `https://<site>.netlify.app`.

### Deploy to Cloudflare Pages

1. Sign in at [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages → Create → Pages → Connect to Git**.
2. Select the `MrNadun/TestKIT` repository.
3. Under **Set up builds and deployments**:
   - **Framework preset:** `None`
   - **Build command:** leave empty
   - **Build output directory:** `/`
   - **Root directory:** leave empty (repository root)
4. Click **Save and Deploy**. Your site is live at `https://<project>.pages.dev`.

### After deployment

- Check that `/#keyboard`, `/#camera`, and `/#settings` load directly.
- Grant camera/microphone permission on the HTTPS URL to verify those tools.
- Optional: attach a custom domain in your host's dashboard; HTTPS is provisioned automatically.
- No secrets, environment variables, or server-side configuration are needed.

---

## Development Notes & Contributing

Contributions are welcome.

1. Fork the repository and create a feature branch.
2. Make focused changes that keep the app static, dependency-free, and privacy-first.
3. Follow the project conventions:
   - **Source-code comments in natural Sinhala**
   - **English identifiers** (functions, variables, classes, files, folders)
   - **English UI text and documentation**
   - Keep the existing design tokens, theme system, navigation, and lifecycle cleanup pattern.
4. Run `node --check` on modified JS and verify desktop/mobile layouts plus the [QA checklist](docs/QA_CHECKLIST.md).
5. Open a pull request with a clear description of the change and any manual testing performed.

---

## License

MIT License — see [LICENSE](LICENSE).

© 2027 TestKIT · Powered by [MrNadun](https://github.com/MrNadun) · [GitHub](https://github.com/MrNadun/TestKIT) · [WhatsApp](https://wa.me/+94760405102)
