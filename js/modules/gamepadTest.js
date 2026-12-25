/**
 * TestKIT ගේම්පෑඩ් පරීක්ෂණ මොඩියුලය
 * ස්ටික්, ට්‍රිගර්, බොත්තම් සිතියම සහ deadzone සකස් කිරීම දේශීයව පෙන්වයි
 */
import { addRecentActivity } from '../utils/storage.js';

let initialized = false;
let listening = false;
let rafId = 0;
let hadActivity = false;
let deadzone = 0.15;
let lastPadSignature = '';
let selectSignature = '';

const BUTTON_LABELS = [
  'A / Cross', 'B / Circle', 'X / Square', 'Y / Triangle',
  'LB / L1', 'RB / R1', 'LT / L2', 'RT / R2',
  'Back / Share', 'Start / Options', 'L3', 'R3',
  'Up', 'Down', 'Left', 'Right', 'Home', 'Touchpad'
];

function getEls() {
  return {
    status: document.getElementById('gamepad-status-pill'),
    statusText: document.getElementById('gamepad-status-text'),
    state: document.getElementById('gamepad-state'),
    controllers: document.getElementById('gamepad-controllers'),
    support: document.getElementById('gamepad-support'),
    message: document.getElementById('gamepad-message'),
    buttons: document.getElementById('gamepad-buttons'),
    axes: document.getElementById('gamepad-axes'),
    startBtn: document.getElementById('gamepad-start-btn'),
    stopBtn: document.getElementById('gamepad-stop-btn'),
    select: document.getElementById('gamepad-select'),
    deadzoneInput: document.getElementById('gamepad-deadzone'),
    deadzoneValue: document.getElementById('gamepad-deadzone-value'),
    stickLeftDot: document.getElementById('gamepad-stick-left-dot'),
    stickRightDot: document.getElementById('gamepad-stick-right-dot'),
    stickLeftCoords: document.getElementById('gamepad-stick-left-coords'),
    stickRightCoords: document.getElementById('gamepad-stick-right-coords'),
    triggerLeft: document.getElementById('gamepad-trigger-left'),
    triggerRight: document.getElementById('gamepad-trigger-right'),
    triggerLeftVal: document.getElementById('gamepad-trigger-left-val'),
    triggerRightVal: document.getElementById('gamepad-trigger-right-val')
  };
}

function setStatus(kind, text) {
  const { status, statusText } = getEls();
  if (statusText) statusText.textContent = text;
  if (status) {
    status.classList.toggle('status-pill-success', kind === 'ok');
    status.classList.toggle('status-pill-neutral', kind !== 'ok');
  }
}

function getPads() {
  if (!navigator.getGamepads) return [];
  return Array.from(navigator.getGamepads()).filter(Boolean);
}

function getSelectedPad(pads) {
  const { select } = getEls();
  const index = select ? Number(select.value) || 0 : 0;
  return pads[Math.min(index, pads.length - 1)] || null;
}

function applyDeadzone(value) {
  return Math.abs(value) < deadzone ? 0 : value;
}

function updateSelect(pads) {
  const { select } = getEls();
  if (!select) return;
  const signature = pads.map((p, i) => `${i}:${p.id}`).join('|');
  if (signature === selectSignature) return;
  selectSignature = signature;
  const previous = select.value;
  select.innerHTML = '';
  pads.forEach((pad, index) => {
    const option = document.createElement('option');
    option.value = String(index);
    option.textContent = pad.id ? `${index + 1}: ${pad.id.slice(0, 48)}` : `Controller ${index + 1}`;
    select.appendChild(option);
  });
  if (previous && Number(previous) < pads.length) select.value = previous;
  select.disabled = !listening || pads.length === 0;
}

function resetVisual() {
  const { stickLeftDot, stickRightDot, stickLeftCoords, stickRightCoords, triggerLeft, triggerRight, triggerLeftVal, triggerRightVal } = getEls();
  if (stickLeftDot) stickLeftDot.style.transform = 'translate(0px, 0px)';
  if (stickRightDot) stickRightDot.style.transform = 'translate(0px, 0px)';
  if (stickLeftCoords) stickLeftCoords.textContent = '0.00, 0.00';
  if (stickRightCoords) stickRightCoords.textContent = '0.00, 0.00';
  if (triggerLeft) triggerLeft.style.width = '0%';
  if (triggerRight) triggerRight.style.width = '0%';
  if (triggerLeftVal) triggerLeftVal.textContent = '0.00';
  if (triggerRightVal) triggerRightVal.textContent = '0.00';
}

function updateStickVisual(dotEl, coordsEl, x, y) {
  const nx = applyDeadzone(x);
  const ny = applyDeadzone(y);
  if (dotEl) dotEl.style.transform = `translate(${(nx * 38).toFixed(1)}px, ${(ny * 38).toFixed(1)}px)`;
  if (coordsEl) coordsEl.textContent = `${nx.toFixed(2)}, ${ny.toFixed(2)}`;
}

function renderButtons(pad) {
  const { buttons } = getEls();
  if (!buttons) return;
  const signature = `${pad.id}|${pad.buttons.length}`;
  if (signature !== lastPadSignature) {
    lastPadSignature = signature;
    buttons.innerHTML = '';
    pad.buttons.forEach((_, i) => {
      const span = document.createElement('span');
      span.className = 'gp-btn';
      const index = document.createElement('span');
      index.className = 'gp-btn-index';
      index.textContent = `B${i}`;
      const label = document.createElement('span');
      label.className = 'gp-btn-label';
      label.textContent = BUTTON_LABELS[i] || 'Extra';
      const val = document.createElement('span');
      val.className = 'gp-btn-val';
      val.textContent = '0.00';
      span.append(index, label, val);
      buttons.appendChild(span);
    });
  }
  const nodes = buttons.children;
  pad.buttons.forEach((b, i) => {
    const node = nodes[i];
    if (!node) return;
    node.classList.toggle('is-pressed', !!b.pressed);
    const val = node.querySelector('.gp-btn-val');
    if (val) val.textContent = typeof b.value === 'number' ? b.value.toFixed(2) : '0.00';
  });
}

function renderPads() {
  const pads = getPads();
  const { state, controllers, message, buttons, axes, support } = getEls();
  const supported = 'getGamepads' in navigator;

  if (support) support.textContent = supported ? 'Supported by this browser' : 'Not supported by this browser';
  if (controllers) controllers.textContent = pads.length ? String(pads.length) : 'None detected';

  if (!supported) {
    if (state) state.textContent = 'Not supported';
    if (message) message.textContent = 'Gamepad API is not supported in this browser.';
    if (buttons) buttons.innerHTML = '';
    if (axes) axes.textContent = 'No data';
    resetVisual();
    setStatus('neutral', 'Not supported');
    return;
  }

  updateSelect(pads);

  if (!listening) {
    if (state) state.textContent = 'Not listening';
    if (message) message.textContent = 'Click "Start listening", then press any button on your controller.';
    if (buttons) buttons.innerHTML = '';
    if (axes) axes.textContent = 'No data';
    lastPadSignature = '';
    resetVisual();
    setStatus('neutral', 'Not listening');
    return;
  }

  if (pads.length === 0) {
    if (state) state.textContent = 'Waiting';
    if (message) message.textContent = 'No controller detected. Connect one and press any button to wake it up.';
    if (buttons) buttons.innerHTML = '<p class="empty-inline">No controller detected. Press any button to wake it up.</p>';
    if (axes) axes.textContent = 'No data';
    lastPadSignature = '';
    resetVisual();
    setStatus('neutral', 'Waiting for controller');
    return;
  }

  const pad = getSelectedPad(pads);
  if (state) state.textContent = 'Connected';
  if (message) message.textContent = `Reading locally: ${pad.id || 'Gamepad'}`;
  setStatus('ok', 'Controller connected');

  renderButtons(pad);
  if (pad.buttons.some((b) => b.pressed)) hadActivity = true;

  const axesValues = pad.axes.map((a) => applyDeadzone(a));
  if (axesValues.some((a) => Math.abs(a) > 0)) hadActivity = true;
  if (axes) axes.textContent = pad.axes.map((a, i) => `Axis ${i}: ${a.toFixed(3)}`).join('\n') || 'No axes';

  updateStickVisual(getEls().stickLeftDot, getEls().stickLeftCoords, axesValues[0] || 0, axesValues[1] || 0);
  updateStickVisual(getEls().stickRightDot, getEls().stickRightCoords, axesValues[2] || 0, axesValues[3] || 0);

  const leftTrigger = pad.buttons[6]?.value ?? Math.max(0, axesValues[4] || 0);
  const rightTrigger = pad.buttons[7]?.value ?? Math.max(0, axesValues[5] || 0);
  const { triggerLeft, triggerRight, triggerLeftVal, triggerRightVal } = getEls();
  if (triggerLeft) triggerLeft.style.width = `${Math.min(100, Math.round(leftTrigger * 100))}%`;
  if (triggerRight) triggerRight.style.width = `${Math.min(100, Math.round(rightTrigger * 100))}%`;
  if (triggerLeftVal) triggerLeftVal.textContent = leftTrigger.toFixed(2);
  if (triggerRightVal) triggerRightVal.textContent = rightTrigger.toFixed(2);
}

function loop() {
  if (!listening) return;
  renderPads();
  rafId = window.requestAnimationFrame(loop);
}

function startListening() {
  if (listening) return;
  listening = true;
  hadActivity = false;
  const { startBtn, stopBtn, select } = getEls();
  if (startBtn) startBtn.textContent = 'Listening…';
  if (startBtn) startBtn.setAttribute('aria-pressed', 'true');
  if (stopBtn) stopBtn.disabled = false;
  if (select) select.disabled = false;
  renderPads();
  loop();
}

function stopListening(options = {}) {
  const { silent = false } = options;
  const wasListening = listening;
  listening = false;
  if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
  const { startBtn, stopBtn, select } = getEls();
  if (startBtn) startBtn.textContent = 'Start listening';
  if (startBtn) startBtn.setAttribute('aria-pressed', 'false');
  if (stopBtn) stopBtn.disabled = true;
  if (select) select.disabled = true;
  renderPads();
  if (wasListening && !silent && hadActivity) {
    addRecentActivity({ type: 'gamepad', label: 'Gamepad test', detail: 'Controller input was detected locally' });
    document.dispatchEvent(new CustomEvent('testkit:activity-updated'));
  }
}

function bind() {
  const { startBtn, stopBtn, deadzoneInput, deadzoneValue, select } = getEls();
  if (startBtn) startBtn.addEventListener('click', startListening);
  if (stopBtn) stopBtn.addEventListener('click', () => stopListening());
  if (deadzoneInput) {
    deadzone = Number(deadzoneInput.value) || 0;
    deadzoneInput.addEventListener('input', () => {
      deadzone = Number(deadzoneInput.value) || 0;
      if (deadzoneValue) deadzoneValue.textContent = deadzone.toFixed(2);
    });
  }
  if (select) select.addEventListener('change', renderPads);
  window.addEventListener('gamepadconnected', () => { if (listening) renderPads(); });
  window.addEventListener('gamepaddisconnected', () => { if (listening) renderPads(); });
}

/**
 * පිටු මාරුවේදී හෝ තැබ් සැඟවීමේදී gamepad සවන් දීම නවත්වයි
 */
export function stopGamepadTest(context = {}) {
  const reason = context.reason || 'navigate';
  const silent = reason === 'hidden' || reason === 'beforeunload';
  stopListening({ silent });
  const { state, message, buttons, axes } = getEls();
  if (state) state.textContent = 'Not listening';
  if (message) message.textContent = 'Click "Start listening", then press any button on your controller.';
  if (buttons) buttons.innerHTML = '<p class="empty-inline">Not listening.</p>';
  if (axes) axes.textContent = 'No data';
  lastPadSignature = '';
  resetVisual();
  setStatus('neutral', 'Not listening');
}

export function initGamepadTest() {
  if (initialized) return;
  if (!document.getElementById('page-gamepad')) return;
  initialized = true;
  bind();
  // ආරම්භයේදී ස්වයංක්‍රීයව සවන් නොදීම (පරිශීලකයා ක්ලික් කළ විට පමණක්)
  renderPads();
}
