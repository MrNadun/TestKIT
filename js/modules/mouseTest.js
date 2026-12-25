/**
 * TestKIT මූසික පරීක්ෂණ මොඩියුලය
 * බොත්තම්, දෙවර ක්ලික්, ස්ක්‍රෝල් ඩෙල්ටා, pointer තත්වය සහ දේශීය චලන රේඛාව පරීක්ෂා කරයි
 */
import { appState } from '../core/state.js';
import { addRecentActivity } from '../utils/storage.js';

let initialized = false;
let listening = false;
let leftCount = 0;
let rightCount = 0;
let middleCount = 0;
let doubleCount = 0;
let wheelCount = 0;
let moveCount = 0;
let lastAction = '—';
let lastDelta = '-';
let pointerInside = false;
let trailPoints = [];
let trailRafId = 0;
let trailCtx = null;
const TRAIL_LIFETIME_MS = 1200;
const MAX_TRAIL_POINTS = 80;

/**
 * UI මූලද්‍රව්‍ය ලබාගැනීම
 */
function getEls() {
  return {
    status: document.getElementById('mouse-status-pill'),
    statusText: document.getElementById('mouse-status-text'),
    state: document.getElementById('mouse-state'),
    left: document.getElementById('mouse-left'),
    right: document.getElementById('mouse-right'),
    middle: document.getElementById('mouse-middle'),
    double: document.getElementById('mouse-double'),
    wheel: document.getElementById('mouse-wheel'),
    last: document.getElementById('mouse-last'),
    delta: document.getElementById('mouse-delta'),
    pointerState: document.getElementById('mouse-pointer-state'),
    area: document.getElementById('mouse-area'),
    startBtn: document.getElementById('mouse-start-btn'),
    resetBtn: document.getElementById('mouse-reset-btn'),
    hint: document.getElementById('mouse-hint'),
    dot: document.getElementById('mouse-dot'),
    coords: document.getElementById('mouse-coords'),
    trail: document.getElementById('mouse-trail')
  };
}

/**
 * තත්වය පෙන්වීම
 */
function render() {
  const { status, statusText, state, left, right, middle, double: doubleEl, wheel, last, delta, pointerState, coords } = getEls();
  if (state) state.textContent = listening ? 'Listening' : 'Not started';
  if (left) left.textContent = String(leftCount);
  if (right) right.textContent = String(rightCount);
  if (middle) middle.textContent = String(middleCount);
  if (doubleEl) doubleEl.textContent = String(doubleCount);
  if (wheel) wheel.textContent = String(wheelCount);
  if (last) last.textContent = lastAction;
  if (delta) delta.textContent = lastDelta;
  if (pointerState) pointerState.textContent = listening && pointerInside ? 'Inside' : 'No';
  if (status && statusText) {
    status.classList.toggle('status-pill-success', listening);
    status.classList.toggle('status-pill-neutral', !listening);
    statusText.textContent = listening ? 'Listening for mouse input' : 'Not started';
  }
  if (coords && !listening && moveCount === 0) {
    coords.textContent = 'Move pointer inside the area.';
  }
}

/**
 * බොත්තම් නාමය
 * @param {number} button
 * @returns {string}
 */
function buttonName(button) {
  if (button === 0) return 'Left click';
  if (button === 1) return 'Middle click';
  if (button === 2) return 'Right click';
  return `Button ${button}`;
}

/**
 * චලන රේඛාව සඳහා canvas ප්‍රමාණය සකසයි
 */
function resizeTrail() {
  const { area, trail } = getEls();
  if (!area || !trail) return;
  const rect = area.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  trail.width = Math.max(1, Math.round(rect.width * dpr));
  trail.height = Math.max(1, Math.round(rect.height * dpr));
  trailCtx = trail.getContext('2d');
  if (trailCtx) trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function clearTrail() {
  trailPoints = [];
  if (trailRafId) {
    window.cancelAnimationFrame(trailRafId);
    trailRafId = 0;
  }
  const { trail } = getEls();
  if (trail && trailCtx) {
    trailCtx.clearRect(0, 0, trail.width, trail.height);
  }
}

function drawTrail() {
  if (!listening) return;
  const { trail } = getEls();
  if (trail && trailCtx) {
    const now = performance.now();
    trailPoints = trailPoints.filter((p) => now - p.time <= TRAIL_LIFETIME_MS);
    trailCtx.clearRect(0, 0, trail.width, trail.height);
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim() || '#d7a86e';

    for (let i = 1; i < trailPoints.length; i += 1) {
      const prev = trailPoints[i - 1];
      const curr = trailPoints[i];
      const age = (now - curr.time) / TRAIL_LIFETIME_MS;
      trailCtx.strokeStyle = accent;
      trailCtx.globalAlpha = Math.max(0, (1 - age) * 0.65);
      trailCtx.lineWidth = 2;
      trailCtx.lineCap = 'round';
      trailCtx.beginPath();
      trailCtx.moveTo(prev.x, prev.y);
      trailCtx.lineTo(curr.x, curr.y);
      trailCtx.stroke();
    }
    trailCtx.globalAlpha = 1;
  }
  trailRafId = window.requestAnimationFrame(drawTrail);
}

function addTrailPoint(x, y) {
  trailPoints.push({ x, y, time: performance.now() });
  if (trailPoints.length > MAX_TRAIL_POINTS) trailPoints.shift();
}

/**
 * බොත්තම් එබීම
 * @param {MouseEvent} event
 */
function handleMouseDown(event) {
  if (!listening) return;
  const { area } = getEls();
  if (!area || !area.contains(event.target)) return;
  event.preventDefault();
  if (event.button === 0) leftCount += 1;
  else if (event.button === 1) middleCount += 1;
  else if (event.button === 2) rightCount += 1;
  lastAction = buttonName(event.button);
  appState.tests.mouse.started = true;
  appState.tests.mouse.clicks = leftCount + rightCount + middleCount;
  appState.tests.mouse.lastAction = lastAction;
  highlightButton(event.button, true);
  render();
}

/**
 * බොත්තම් මුදාහැරීම
 * @param {MouseEvent} event
 */
function handleMouseUp(event) {
  if (!listening) return;
  highlightButton(event.button, false);
}

/**
 * දෙවර ක්ලික් හඳුනාගැනීම
 * @param {MouseEvent} event
 */
function handleDoubleClick(event) {
  if (!listening) return;
  const { area } = getEls();
  if (!area || !area.contains(event.target)) return;
  doubleCount += 1;
  lastAction = 'Double click';
  appState.tests.mouse.started = true;
  appState.tests.mouse.lastAction = lastAction;
  highlightButton('double', true);
  window.setTimeout(() => highlightButton('double', false), 160);
  render();
}

/**
 * බොත්තම් දෘශ්‍ය උද්දීපනය
 * @param {number|string} button
 * @param {boolean} active
 */
function highlightButton(button, active) {
  const map = { 0: 'left', 1: 'middle', 2: 'right', double: 'double' };
  const key = map[button];
  if (!key) return;
  const el = document.querySelector(`[data-mouse-btn="${key}"]`);
  if (el) el.classList.toggle('is-pressed', active);
  if (el && active) el.classList.add('is-tested');
}

/**
 * රෝද සිදුවීම
 * @param {WheelEvent} event
 */
function handleWheel(event) {
  if (!listening) return;
  const { area } = getEls();
  if (!area || !area.contains(event.target)) return;
  event.preventDefault();
  wheelCount += 1;
  const direction = event.deltaY < 0 ? 'Scroll up' : 'Scroll down';
  lastDelta = `Δ ${event.deltaY > 0 ? '+' : ''}${Math.round(event.deltaY)}`;
  lastAction = `${direction} (${lastDelta})`;
  const wheelEl = document.querySelector('[data-mouse-btn="wheel"]');
  if (wheelEl) {
    wheelEl.classList.add('is-tested', 'is-pressed');
    window.setTimeout(() => wheelEl.classList.remove('is-pressed'), 120);
  }
  render();
}

/**
 * මූසික චලනය
 * @param {MouseEvent} event
 */
function handleMove(event) {
  if (!listening) return;
  const { area, dot, coords } = getEls();
  if (!area || !area.contains(event.target)) return;
  const rect = area.getBoundingClientRect();
  const x = Math.round(event.clientX - rect.left);
  const y = Math.round(event.clientY - rect.top);
  moveCount += 1;
  addTrailPoint(x, y);
  if (dot) {
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    dot.classList.add('is-visible');
  }
  if (coords) coords.textContent = `X: ${x}  Y: ${y}`;
}

/**
 * pointer ඇතුළු වීම/පිටවීම
 * @param {MouseEvent} event
 */
function handlePointerEnter(event) {
  if (!listening) return;
  const { area } = getEls();
  if (area && area.contains(event.target)) {
    pointerInside = true;
    render();
  }
}

function handlePointerLeave() {
  if (!listening) return;
  pointerInside = false;
  render();
}

/**
 * context menu අවහිර කිරීම (දකුණු ක්ලික් පරීක්ෂාව සඳහා)
 * @param {MouseEvent} event
 */
function handleContextMenu(event) {
  if (!listening) return;
  const { area } = getEls();
  if (area && area.contains(event.target)) event.preventDefault();
}

/**
 * ආරම්භ කිරීම
 */
function startListening() {
  if (listening) return;
  listening = true;
  const { hint, startBtn, area } = getEls();
  if (hint) hint.textContent = 'Listening. Click, double-click, scroll, and move inside the area.';
  if (startBtn) { startBtn.textContent = 'Listening…'; startBtn.setAttribute('aria-pressed', 'true'); }
  if (area) area.classList.add('is-active');
  resizeTrail();
  drawTrail();
  render();
}

/**
 * නැවතීම
 */
function stopListening(options = {}) {
  const { silent = false } = options;
  const wasListening = listening;
  listening = false;
  pointerInside = false;
  clearTrail();
  document.querySelectorAll('[data-mouse-btn].is-pressed').forEach((el) => el.classList.remove('is-pressed'));
  const { hint, startBtn, area } = getEls();
  if (hint) hint.textContent = 'Test paused. Click "Start listening" to continue.';
  if (startBtn) { startBtn.textContent = 'Start listening'; startBtn.setAttribute('aria-pressed', 'false'); }
  if (area) area.classList.remove('is-active');
  const total = leftCount + rightCount + middleCount;
  if (wasListening && !silent && (total > 0 || wheelCount > 0 || doubleCount > 0)) {
    addRecentActivity({
      type: 'mouse',
      label: 'Mouse test',
      detail: `${total} clicks, ${doubleCount} double-clicks, ${wheelCount} scroll events`
    });
    document.dispatchEvent(new CustomEvent('testkit:activity-updated'));
  }
  render();
}

/**
 * යළි සැකසීම
 */
function resetTest() {
  listening = false;
  leftCount = 0; rightCount = 0; middleCount = 0; doubleCount = 0; wheelCount = 0; moveCount = 0;
  lastAction = '—';
  lastDelta = '-';
  pointerInside = false;
  clearTrail();
  appState.tests.mouse = { started: false, clicks: 0, lastAction: '—' };
  document.querySelectorAll('[data-mouse-btn]').forEach((el) => el.classList.remove('is-pressed', 'is-tested'));
  const { hint, startBtn, dot, coords, area } = getEls();
  if (hint) hint.textContent = 'Click "Start listening", then use your mouse in the area.';
  if (startBtn) { startBtn.textContent = 'Start listening'; startBtn.setAttribute('aria-pressed', 'false'); }
  if (dot) { dot.classList.remove('is-visible'); dot.style.left = '50%'; dot.style.top = '50%'; }
  if (coords) coords.textContent = 'Move pointer inside the area.';
  if (area) area.classList.remove('is-active');
  render();
}

function bindControls() {
  const { startBtn, resetBtn } = getEls();
  if (startBtn) startBtn.addEventListener('click', () => (listening ? stopListening() : startListening()));
  if (resetBtn) resetBtn.addEventListener('click', resetTest);
}

export function initMouseTest() {
  if (initialized) return;
  if (!document.getElementById('page-mouse')) return;
  initialized = true;
  bindControls();
  window.addEventListener('mousedown', handleMouseDown);
  window.addEventListener('mouseup', handleMouseUp);
  window.addEventListener('dblclick', handleDoubleClick);
  window.addEventListener('wheel', handleWheel, { passive: false });
  window.addEventListener('mousemove', handleMove);
  window.addEventListener('mouseenter', handlePointerEnter, true);
  window.addEventListener('mouseleave', handlePointerLeave, true);
  window.addEventListener('contextmenu', handleContextMenu);
  window.addEventListener('resize', () => { if (listening) resizeTrail(); });
  window.addEventListener('blur', () => {
    document.querySelectorAll('[data-mouse-btn].is-pressed').forEach((el) => el.classList.remove('is-pressed'));
  });
  render();
}

/**
 * පිටු මාරුවේදී හෝ තැබ් සැඟවීමේදී සවන් දීම නවත්වයි
 */
export function stopMouseTest(context = {}) {
  const reason = context.reason || 'navigate';
  const silent = reason === 'hidden' || reason === 'beforeunload';
  stopListening({ silent });
}
