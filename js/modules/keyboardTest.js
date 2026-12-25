/**
 * TestKIT ?????????? ??????? ????????
 * ????? ????? ????? ???????? on-screen keyboard ??? ???? ????? real-time ??? ?????? ????.
 * session-based: Start/End/Reset, pressed/tested states, counters, fullscreen, cleanup.
 */
import { appState } from '../core/state.js';
import { addRecentActivity } from '../utils/storage.js';

let initialized = false;
let sessionActive = false; // session ???? start ?? ???? (end/reset ????)
let listening = false; // ???? key events capture ??????
let pressedCodes = new Set();
let testedCodes = new Set();
let pressCount = 0;
let releaseCount = 0;
let lastDetected = { key: '-', code: '-', location: '-', detail: 'No key detected yet.' };
let eventLog = [];
const stuckTimers = new Map();
const pointerDownCodes = new Map();
const STUCK_DELAY_MS = 2500;
const MAX_LOG_ENTRIES = 10;

/** UI refs ???????? */
function getEls() {
  return {
    status: document.getElementById('keyboard-status-pill'),
    statusText: document.getElementById('keyboard-status-text'),
    state: document.getElementById('keyboard-state'),
    count: document.getElementById('keyboard-count'),
    percent: document.getElementById('keyboard-percent'),
    remaining: document.getElementById('keyboard-remaining'),
    pressCount: document.getElementById('keyboard-press-count'),
    releaseCount: document.getElementById('keyboard-release-count'),
    last: document.getElementById('keyboard-last'),
    lastSide: document.getElementById('keyboard-last-side'),
    lastDetail: document.getElementById('keyboard-last-detail'),
    detail: document.getElementById('keyboard-detail'),
    log: document.getElementById('keyboard-log'),
    eventLog: document.getElementById('keyboard-event-log'),
    stuckHint: document.getElementById('keyboard-stuck-hint'),
    startBtn: document.getElementById('keyboard-start-btn'),
    endBtn: document.getElementById('keyboard-end-btn'),
    resetBtn: document.getElementById('keyboard-reset-btn'),
    fullscreenBtn: document.getElementById('keyboard-fullscreen-btn'),
    visualizer: document.getElementById('keyboard-visualizer'),
    workspace: document.getElementById('keyboard-workspace'),
    hint: document.getElementById('keyboard-hint'),
    progressText: document.getElementById('keyboard-progress-text'),
    progressFill: document.getElementById('keyboard-progress-fill'),
    progressBar: document.getElementById('keyboard-progressbar'),
    sessionState: document.getElementById('keyboard-session-state'),
    completion: document.getElementById('keyboard-completion'),
    completionTitle: document.getElementById('keyboard-completion-title'),
    completionText: document.getElementById('keyboard-completion-text')
  };
}

/** on-screen keyboard ??? supported key count ?? */
function getTotalKeys() {
  return document.querySelectorAll('[data-key-code]').length || 104;
}

/** code ??? ???? key element ?? ????? */
function findKeyElementByCode(code) {
  if (!code) return null;
  try {
    return document.querySelector(`[data-key-code="${CSS.escape(code)}"]`);
  } catch (_) {
    return null;
  }
}

/** key label ?? ???????? ?????? ??? format ????? */
function formatKeyLabel(event) {
  if (event.code === 'Space') return 'Space';
  if (event.key === ' ') return 'Space';
  if (event.key === 'Escape') return 'Esc';
  if (typeof event.key === 'string' && event.key.length === 1) return event.key.toUpperCase();
  return event.key || event.code || 'Unknown';
}

/** key location ?? readable ???? ?????? */
function formatLocation(location) {
  if (location === KeyboardEvent.DOM_KEY_LOCATION_LEFT) return 'Left';
  if (location === KeyboardEvent.DOM_KEY_LOCATION_RIGHT) return 'Right';
  if (location === KeyboardEvent.DOM_KEY_LOCATION_NUMPAD) return 'Numpad';
  return 'Standard';
}

/** recent event log entry ???? ??? ????? */
function addLogEntry(action, label, meta) {
  eventLog.unshift({ action, label, meta });
  if (eventLog.length > MAX_LOG_ENTRIES) eventLog.length = MAX_LOG_ENTRIES;
}

/** stuck timers ?????? clear ????? */
function clearStuckTimers() {
  stuckTimers.forEach((timer) => window.clearTimeout(timer));
  stuckTimers.clear();
  const { stuckHint } = getEls();
  if (stuckHint) stuckHint.hidden = true;
}

/** fullscreen target element ?? */
function getFullscreenTarget() {
  return document.getElementById('keyboard-workspace') || document.getElementById('keyboard-visualizer');
}

function getFullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

/** fullscreen enter ????? (user gesture ???? ?????? ?????) */
async function enterKeyboardFullscreen() {
  const el = getFullscreenTarget();
  if (!el || getFullscreenElement() === el) return;
  try {
    if (el.requestFullscreen) await el.requestFullscreen();
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  } catch (_) {
    // fullscreen ????????? test ?? run ??
  }
}

/** fullscreen exit ????? */
async function exitKeyboardFullscreen() {
  const el = getFullscreenTarget();
  const active = getFullscreenElement();
  if (!active || (el && active !== el)) return;
  try {
    if (document.exitFullscreen) await document.exitFullscreen();
    else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
  } catch (_) {
    // exit fail ????? state cleanup ????
  }
}

async function toggleKeyboardFullscreen() {
  const el = getFullscreenTarget();
  if (!el) return;
  if (getFullscreenElement() === el) await exitKeyboardFullscreen();
  else await enterKeyboardFullscreen();
}

/** key ?? press state ??? set ????? (tested state ?? ?????????) */
function setKeyPressedState(code, isPressed) {
  const el = findKeyElementByCode(code);
  if (!el) return;
  el.classList.toggle('is-pressed', isPressed);
  // aria-pressed: press ???? ?? tested ???? ??? true
  el.setAttribute('aria-pressed', String(isPressed || el.classList.contains('is-tested')));
}

/** key ?? tested ??? ?????? ?????; ????? ??? true */
function markKeyAsTested(code) {
  const el = findKeyElementByCode(code);
  if (!el) return false;
  const wasTested = testedCodes.has(code);
  testedCodes.add(code);
  el.classList.add('is-tested');
  el.setAttribute('aria-pressed', 'true');
  return !wasTested;
}

/** UI render ????? */
function render() {
  const els = getEls();
  const total = getTotalKeys();
  const tested = testedCodes.size;
  const remaining = Math.max(0, total - tested);
  const percent = total > 0 ? Math.round((tested / total) * 100) : 0;
  const isComplete = total > 0 && tested >= total;
  const sessionLabel = listening ? 'Testing' : (sessionActive ? 'Paused' : (tested > 0 ? 'Ended' : 'Idle'));
  const statusLabel = listening ? 'Testing active' : (sessionActive ? 'Paused' : (tested > 0 ? 'Session ended' : 'Ready'));

  if (els.state) els.state.textContent = sessionLabel;
  if (els.sessionState) els.sessionState.textContent = sessionLabel;
  if (els.count) els.count.textContent = `${tested} / ${total}`;
  if (els.percent) els.percent.textContent = `${percent}%`;
  if (els.remaining) els.remaining.textContent = String(remaining);
  if (els.pressCount) els.pressCount.textContent = String(pressCount);
  if (els.releaseCount) els.releaseCount.textContent = String(releaseCount);
  if (els.last) els.last.textContent = lastDetected.key;
  if (els.lastSide) els.lastSide.textContent = lastDetected.key;
  if (els.lastDetail) els.lastDetail.textContent = lastDetected.detail;
  if (els.detail) {
    els.detail.textContent = lastDetected.code !== '-'
      ? `Last detected: ${lastDetected.key} ? code: ${lastDetected.code} ? ${lastDetected.location}. This confirms browser-detected key input for this session.`
      : 'No key detected yet. Start the test and press any key on your physical keyboard.';
  }

  if (els.status && els.statusText) {
    els.status.classList.toggle('status-pill-success', listening);
    els.status.classList.toggle('status-pill-neutral', !listening);
    els.statusText.textContent = statusLabel;
  }

  if (els.progressText) els.progressText.textContent = `${tested} / ${total} keys tested (${percent}%)`;
  if (els.progressFill) els.progressFill.style.width = `${percent}%`;
  if (els.progressBar) {
    els.progressBar.setAttribute('aria-valuenow', String(tested));
    els.progressBar.setAttribute('aria-valuemax', String(total));
  }

  if (els.startBtn) {
    els.startBtn.textContent = listening ? 'Testing...' : (tested > 0 || sessionActive ? 'Resume Test' : 'Start Test');
    els.startBtn.disabled = listening;
  }
  if (els.endBtn) els.endBtn.disabled = !sessionActive && !listening;
  if (els.fullscreenBtn) {
    const isFs = !!getFullscreenElement();
    els.fullscreenBtn.setAttribute('aria-pressed', String(isFs));
    const label = els.fullscreenBtn.querySelector('.btn-label');
    if (label) label.textContent = isFs ? 'Exit Fullscreen' : 'Fullscreen';
    const icon = els.fullscreenBtn.querySelector('[data-lucide], .lucide, svg');
    if (icon) {
      icon.setAttribute('data-lucide', isFs ? 'minimize' : 'maximize');
      // icon SVG refresh ?????
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
      }
    }
  }

  if (els.log) {
    const labels = Array.from(pressedCodes).map((code) => {
      const el = findKeyElementByCode(code);
      return el?.dataset?.keyLabel || code;
    });
    els.log.textContent = labels.length ? labels.join(' + ') : 'No keys pressed right now.';
  }

  if (els.eventLog) {
    els.eventLog.innerHTML = '';
    eventLog.forEach((entry) => {
      const li = document.createElement('li');
      const action = document.createElement('span');
      action.className = 'event-action';
      action.textContent = entry.action;
      const label = document.createElement('span');
      label.textContent = entry.label;
      const meta = document.createElement('span');
      meta.className = 'event-detail';
      meta.textContent = entry.meta;
      li.append(action, label, meta);
      els.eventLog.appendChild(li);
    });
  }

  // completion UI
  if (els.completion) els.completion.hidden = !isComplete;
  if (isComplete && els.completionTitle && els.completionText) {
    els.completionTitle.textContent = 'All supported keys detected';
    els.completionText.textContent = `Detected ${tested} / ${total} keys (${percent}%) in this session. This confirms browser-detected key input, not a full hardware guarantee.`;
  }

  if (els.workspace) {
    els.workspace.classList.toggle('is-session-active', listening);
    els.workspace.classList.toggle('is-session-complete', isComplete);
  }

  appState.tests.keyboard = {
    started: sessionActive || tested > 0,
    keysPressed: tested,
    lastKey: lastDetected.key
  };
}

/** event ????? key resolve ????? (code primary) */
function resolveKeyFromEvent(event) {
  const code = event.code || '';
  let element = findKeyElementByCode(code);
  let resolvedCode = code;

  // code ??????/???????? ??? location-based fallback
  if (!element) {
    if (event.key === 'Shift') resolvedCode = event.location === KeyboardEvent.DOM_KEY_LOCATION_RIGHT ? 'ShiftRight' : 'ShiftLeft';
    else if (event.key === 'Control') resolvedCode = event.location === KeyboardEvent.DOM_KEY_LOCATION_RIGHT ? 'ControlRight' : 'ControlLeft';
    else if (event.key === 'Alt') resolvedCode = event.location === KeyboardEvent.DOM_KEY_LOCATION_RIGHT ? 'AltRight' : 'AltLeft';
    else if (event.key === 'Meta') resolvedCode = event.location === KeyboardEvent.DOM_KEY_LOCATION_RIGHT ? 'MetaRight' : 'MetaLeft';
    else if (event.key === 'Enter') resolvedCode = event.location === KeyboardEvent.DOM_KEY_LOCATION_NUMPAD ? 'NumpadEnter' : 'Enter';
    element = findKeyElementByCode(resolvedCode);
  }

  if (!element) return null;
  return {
    code: resolvedCode,
    label: element.dataset.keyLabel || formatKeyLabel(event),
    location: formatLocation(event.location),
    element
  };
}

/** on-screen key click/tap handling (physical event ????, session active ??? ??????) */
function handleOnScreenKeyPress(keyEl) {
  const code = keyEl?.dataset?.keyCode;
  if (!code) return;
  if (!sessionActive) {
    const { hint } = getEls();
    if (hint) hint.textContent = 'Click "Start Test" first, then press keys or tap a key to mark it as detected.';
    return;
  }
  const label = keyEl.dataset.keyLabel || keyEl.textContent.trim() || code;
  setKeyPressedState(code, true);
  const isNew = markKeyAsTested(code);
  if (isNew) addLogEntry('DOWN', label, `${code} ? on-screen tap`);
  lastDetected = { key: label, code, location: 'On-screen', detail: `On-screen tap ? ${label} (${code})` };
  render();
  window.setTimeout(() => {
    setKeyPressedState(code, false);
    if (isNew) { addLogEntry('UP', label, `${code} ? on-screen tap`); }
    render();
  }, 120);
}

/** default prevent ??????? ???? ????? ????? (active session ??? ?????) */
function shouldPreventDefault(event, resolvedCode) {
  if (!listening) return false;
  // Escape: fullscreen exit/browser behavior ??? ???? ??????
  if (event.code === 'Escape') return false;
  // F11 browser fullscreen ??? ?? ????
  if (event.code === 'F11') return false;
  // Ctrl/Meta shortcuts (Ctrl+R, Ctrl+W, Ctrl+T etc) generally allow browser handling
  if (event.ctrlKey || event.metaKey) return false;
  // Alt combos (Alt+Tab handled by OS anyway; Alt+F4 etc) - avoid breaking common browser/system behavior
  if (event.altKey && !['AltLeft', 'AltRight'].includes(resolvedCode)) return false;
  // Tab focus movement ????? ????? active keyboard test UX ?? ???? (session active)
  if (event.code === 'Tab') return true;
  // Space page scroll/Backspace nav ???? annoyance ???????
  return true;
}

/** keydown handler */
function handleKeyDown(event) {
  if (!listening) return;
  const paletteOpen = document.getElementById('command-palette')?.classList.contains('is-open');
  if (paletteOpen) return;
  const tag = (event.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.target.isContentEditable) return;

  const resolved = resolveKeyFromEvent(event);
  if (!resolved) {
    // unrecognized key: session crash ???? info ???????
    lastDetected = {
      key: formatKeyLabel(event),
      code: event.code || 'unknown',
      location: formatLocation(event.location),
      detail: `Unrecognized key event ? key="${event.key}" code="${event.code || '-'}"`
    };
    addLogEntry('INFO', formatKeyLabel(event), `Unrecognized ? ${event.code || event.key || 'unknown'}`);
    render();
    return;
  }

  if (shouldPreventDefault(event, resolved.code)) event.preventDefault();

  // repeat/????? press ?? ??? key ??? counter increment ??????
  const isRepeat = event.repeat || pressedCodes.has(resolved.code);
  if (!isRepeat) {
    pressCount += 1;
    pressedCodes.add(resolved.code);
    addLogEntry('DOWN', resolved.label, `${resolved.code} ? ${resolved.location}`);
  } else {
    pressedCodes.add(resolved.code);
  }

  // tested state ?? session ??? persist ??
  markKeyAsTested(resolved.code);
  setKeyPressedState(resolved.code, true);

  // stuck hint timer (first press only)
  if (!stuckTimers.has(resolved.code)) {
    stuckTimers.set(resolved.code, window.setTimeout(() => {
      const { stuckHint } = getEls();
      if (stuckHint && pressedCodes.has(resolved.code)) stuckHint.hidden = false;
    }, STUCK_DELAY_MS));
  }

  lastDetected = {
    key: resolved.label,
    code: resolved.code,
    location: resolved.location,
    detail: `key="${event.key}" ? code="${resolved.code}" ? ${resolved.location}${event.repeat ? ' ? repeat' : ''}`
  };

  render();
}

/** keyup handler */
function handleKeyUp(event) {
  if (!listening) return;
  const paletteOpen = document.getElementById('command-palette')?.classList.contains('is-open');
  if (paletteOpen) return;
  const tag = (event.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.target.isContentEditable) return;

  const resolved = resolveKeyFromEvent(event);
  if (!resolved) return;

  if (shouldPreventDefault(event, resolved.code)) event.preventDefault();

  if (pressedCodes.has(resolved.code)) {
    pressedCodes.delete(resolved.code);
    releaseCount += 1;
    addLogEntry('UP', resolved.label, `${resolved.code} ? ${resolved.location}`);
  }

  if (stuckTimers.has(resolved.code)) {
    window.clearTimeout(stuckTimers.get(resolved.code));
    stuckTimers.delete(resolved.code);
    const { stuckHint } = getEls();
    if (stuckHint && stuckTimers.size === 0) stuckHint.hidden = true;
  }

  // tested state ????????? press state ????? clear ????
  setKeyPressedState(resolved.code, false);
  lastDetected = {
    key: resolved.label,
    code: resolved.code,
    location: resolved.location,
    detail: `Released ? key="${event.key}" ? code="${resolved.code}" ? ${resolved.location}`
  };
  render();
}

/** session start (user gesture) */
async function startKeyboardTest() {
  if (listening) return;
  sessionActive = true;
  listening = true;
  const { hint, workspace } = getEls();
  if (hint) hint.textContent = 'Test active. Press physical keys to highlight matching keys. Use End Test to stop, Reset to clear.';
  if (workspace) workspace.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  // fullscreen request ?? user gesture click ?? ?????? ?????
  await enterKeyboardFullscreen();
  render();
}

/** session end - listeners capture ???????, results ?????? */
function endKeyboardTest(options = {}) {
  const { silent = false, keepFullscreen = false } = options;
  const wasActive = sessionActive || listening;
  sessionActive = false;
  listening = false;
  // press ?? ???? states clear ???? (tested ??????)
  pressedCodes.forEach((code) => setKeyPressedState(code, false));
  pressedCodes.clear();
  clearStuckTimers();
  pointerDownCodes.clear();

  const { hint } = getEls();
  if (hint) {
    hint.textContent = testedCodes.size > 0
      ? 'Session ended. Results are visible. Click Resume Test to continue or Reset to clear.'
      : 'Session ended. Click Start Test to begin again.';
  }

  if (!keepFullscreen) void exitKeyboardFullscreen();

  // activity log ?? meaningful session ???? ?????
  if (wasActive && !silent && testedCodes.size > 0) {
    addRecentActivity({
      type: 'keyboard',
      label: 'Keyboard test',
      detail: `${testedCodes.size}/${getTotalKeys()} keys detected (${Math.round((testedCodes.size / getTotalKeys()) * 100)}%)`
    });
    document.dispatchEvent(new CustomEvent('testkit:activity-updated'));
  }

  render();
}

/** full reset */
function resetKeyboardTest() {
  sessionActive = false;
  listening = false;
  pressedCodes.clear();
  testedCodes.clear();
  clearStuckTimers();
  pointerDownCodes.clear();
  pressCount = 0;
  releaseCount = 0;
  lastDetected = { key: '-', code: '-', location: '-', detail: 'No key detected yet.' };
  eventLog = [];
  document.querySelectorAll('[data-key-code]').forEach((el) => {
    el.classList.remove('is-pressed', 'is-tested');
    el.setAttribute('aria-pressed', 'false');
  });
  const { hint } = getEls();
  if (hint) hint.textContent = 'Click "Start Test", then press keys on your physical keyboard. On-screen tap also marks a key during an active session.';
  void exitKeyboardFullscreen();
  render();
}

/** controls bind ????? */
function bindControls() {
  const { startBtn, endBtn, resetBtn, fullscreenBtn, visualizer } = getEls();

  if (startBtn) startBtn.addEventListener('click', () => { void startKeyboardTest(); });
  if (endBtn) endBtn.addEventListener('click', () => { endKeyboardTest(); });
  if (resetBtn) resetBtn.addEventListener('click', () => { resetKeyboardTest(); });
  if (fullscreenBtn) fullscreenBtn.addEventListener('click', () => { void toggleKeyboardFullscreen(); });

  if (visualizer) {
    // pointer down = press visual + mark tested (session active ???)
    visualizer.addEventListener('pointerdown', (event) => {
      const keyEl = event.target.closest('[data-key-code]');
      if (!keyEl) return;
      event.preventDefault();
      try { keyEl.setPointerCapture?.(event.pointerId); } catch (_) {}
      pointerDownCodes.set(event.pointerId, keyEl.dataset.keyCode || '');
      handleOnScreenKeyPress(keyEl);
    });

    const endPointer = (event) => {
      const code = pointerDownCodes.get(event.pointerId);
      if (!code) return;
      pointerDownCodes.delete(event.pointerId);
      setKeyPressedState(code, false);
      render();
    };
    visualizer.addEventListener('pointerup', endPointer);
    visualizer.addEventListener('pointercancel', endPointer);
    visualizer.addEventListener('lostpointercapture', endPointer);

    // keyboard navigation (Enter/Space) ???? on-screen key activate ?????
    visualizer.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const keyEl = event.target.closest('[data-key-code]');
      if (!keyEl) return;
      // listening active ??? global handler ??? ???? ????
      if (listening) return;
      event.preventDefault();
      handleOnScreenKeyPress(keyEl);
    });
  }
}

/** window blur ??? pressed visuals clear ????? (stuck visual ??????????) */
function handleWindowBlur() {
  if (!listening) return;
  pressedCodes.forEach((code) => setKeyPressedState(code, false));
  pressedCodes.clear();
  clearStuckTimers();
  render();
}

/** fullscreen change sync */
function handleFullscreenChange() {
  render();
  // icon refresh (local lucide fallback/swap)
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

/** init */
export function initKeyboardTest() {
  if (initialized) return;
  const root = document.getElementById('page-keyboard');
  if (!root) return;
  initialized = true;

  bindControls();
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleWindowBlur);
  document.addEventListener('fullscreenchange', handleFullscreenChange);
  document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
  render();
}

/** route leave / hidden / beforeunload cleanup */
export function stopKeyboardTest(context = {}) {
  const reason = context.reason || 'navigate';
  const silent = reason === 'hidden' || reason === 'beforeunload';
  // active session ??? end ?? listeners effect ???? state ??? ?????
  if (listening || sessionActive) {
    endKeyboardTest({ silent, keepFullscreen: false });
  } else {
    void exitKeyboardFullscreen();
  }
}
