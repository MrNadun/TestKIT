# TestKIT Manual QA Checklist

Use this checklist for manual verification across browsers and real hardware. All tests are local-only; no data should leave the browser.

## Environment

Serve the project over `http://localhost` (required for camera/microphone permissions):

```bash
python -m http.server 8000
```

Browsers to check: Chrome, Edge, Firefox, Safari (desktop; plus mobile where available).

## 1. Shell, Navigation & Theme

- [ ] Dark, light, and system themes apply correctly and persist after reload.
- [ ] Sidebar collapses/expands on desktop and the state persists.
- [ ] Mobile drawer opens, closes via backdrop/Escape, and restores body scroll.
- [ ] Hash URLs (`#keyboard`, `#camera`, etc.) load the expected page.
- [ ] Unknown hash falls back to Dashboard.
- [ ] Command palette opens with `Ctrl/Cmd + K`, filters results, supports Arrow/Up/Down/Home/End/Enter/Escape, traps Tab focus, and restores focus on close.
- [ ] Keyboard tester: verify all 104 mapped keys (main, function row, navigation cluster, arrows, numpad, modifiers, Enter/Shift left-right variants) on target OS/browser; document any browser-reserved/unreachable keys (e.g., PrintScreen/Meta behavior varies by OS/browser).
- [ ] Icons render; if the Lucide CDN is blocked or slow, local SVG fallback still renders icons and the app starts without errors.

## 2. Lifecycle & Cleanup (Sprint 3A)

For **each** active test below, start it, then navigate to another page:

- [ ] Camera: `srcObject` is cleared, camera indicator light turns off, status reads "Stopped".
- [ ] Microphone: level returns to `0%`, mic indicator turns off, status reads "Stopped".
- [ ] Speaker: tone stops immediately and no audio continues on another page.
- [ ] Gamepad: polling loop stops; no auto-start when opening the page.
- [ ] Keyboard: pressed highlights clear; keyboard shortcuts work again on other pages.
- [ ] Mouse: pressed highlights clear; normal scrolling works again.
- [ ] Screen: overlay closes and body scrolling is restored.

Also verify:

- [ ] Switching browser tabs while camera/mic is active releases the device; returning shows "Stopped".
- [ ] Closing/reloading the tab while camera/mic is active releases the device.
- [ ] Granting a camera/mic permission prompt *after* navigating away does not leave the device active.
- [ ] Unplugging a camera/mic or revoking permission mid-test updates status to "Device disconnected" and releases resources.
- [ ] Completed tests appear in Dashboard recent activity (local only) with icon, timestamp, and “Run again”; hidden/unload cleanup does not add spurious entries.
- [ ] “Clear activity” requires confirmation on first click, then removes all entries from the dashboard and `localStorage`.

## 3. Permission & Device Errors

- [ ] Deny camera permission → "Permission denied" with instructions to allow it in browser settings; Start can be retried.
- [ ] Deny microphone permission → same clear guidance.
- [ ] Open camera/mic in another app (device busy) → "Device busy" guidance, no stuck "Requesting" state.
- [ ] No camera/mic attached → "No device found" guidance.
- [ ] Non-secure origin (e.g. `file://` or plain HTTP on LAN) → secure-context guidance instead of a generic error.
- [ ] Browser without Gamepad API → "Not supported" state.

## 4. Individual Test Modules

- [ ] **Keyboard:** Start Test begins active capture; End Test stops capture but keeps results; Reset clears states/counters/log. Pressed keys show active state on `keydown` and return to tested (persistent) state on `keyup`. Unique tested-key counter/progress/percentage/remaining update correctly and duplicate presses do not increase unique count. Last detected key shows code/location. Fullscreen toggle works (user gesture) and Escape exits fullscreen without trapping the session. Route change stops active capture; window blur clears pressed visuals safely. Completion appears at 104/104 as browser-detected input (not hardware certification). `Ctrl/Meta/Alt` browser shortcuts and command-palette typing are not captured/blocked unexpectedly.
- [ ] **Mouse:** left/right/middle/double clicks, wheel delta, pointer state, coordinates, and temporary trail update; context menu is suppressed only inside the test area; Stop clears the trail.
- [ ] **Screen:** solid/gradient/grayscale modes and quick-jump swatches work; Fullscreen API toggle works where supported; walkthrough cycles with click, Space, Enter, Arrow Right/Left, and 1–9 in solid mode; Escape exits and restores scrolling.
- [ ] **Camera:** local preview appears; device selector lists available cameras and switching works; mirror toggle flips preview; resolution and frame rate are shown when reported; nothing is recorded or uploaded; explicit Stop releases device and updates device status.
- [ ] **Microphone:** device selector lists available inputs; meter, peak marker, and waveform respond to speech; silence hint appears after ~2.5 s of quiet; no audio is recorded or uploaded; Stop resets level to 0% and releases device.
- [ ] **Speaker:** Left, Right, Both, 220/440/880 Hz tones, and frequency sweep play only after a click; state shows Playing; Stop halts playback immediately; no autoplay.
- [ ] **Gamepad:** page does not auto-start polling; Start listening, select controller, adjust deadzone, press buttons/move sticks; visual stick/trigger gauges, standard button labels, and axis values update; Stop halts polling.

## 5. Accessibility

- [ ] Keyboard Tab order reaches controls; focus outlines are visible.
- [ ] Status changes are understandable without color alone (status text is present).
- [ ] Icon-only buttons have accessible labels.
- [ ] Reduced-motion preference is respected.

## Automated Headless Smoke (Chrome / Edge)

A CDP-based smoke harness was used during Sprint 3A and expanded in Sprint 3B with `--use-fake-device-for-media-stream` and `--use-fake-ui-for-media-stream` to verify boot, command palette, camera/mic start + cleanup, device selectors, screen modes, speaker tones/sweep + stop, keyboard/mouse telemetry and cleanup, gamepad start/stop, local activity, and zero runtime JS errors. All 14 Sprint 3A Chrome checks, the Edge smoke check, and all 13 Sprint 3B Chrome and Edge checks passed at the time of implementation.

Sprint 3D headless verification (Chrome + Edge smoke) covered: local icon fallback render, command palette open/filter/arrow navigation/focus trap/Escape/focus restore, theme quick action, “Stop all active tests” quick action releasing a simulated active camera, recent-activity icon/count/Run again/two-step clear, mobile drawer `aria-hidden`/`inert`/Escape focus restore, screenshots captured, and zero runtime JS errors (Chrome 14/14, Edge 2/2).
