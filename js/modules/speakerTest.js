/**
 * TestKIT ස්පීකර් පරීක්ෂණ මොඩියුලය
 * නාලිකා ටෝන, තනි සංඛ්‍යාත සහ මෘදු සංඛ්‍යාත පරාසයක් පරිශීලක ක්ලික් එකකින් පමණක් වාදනය කරයි
 */
import { addRecentActivity } from '../utils/storage.js';

let initialized = false;
let audioContext = null;
let currentSource = null;
let currentGain = null;
let currentPanner = null;
let sweepTimer = 0;
let sweepToken = 0;

const SWEEP_FREQUENCIES = [220, 440, 660, 880];

function getEls() {
  return {
    status: document.getElementById('speaker-status-pill'),
    statusText: document.getElementById('speaker-status-text'),
    state: document.getElementById('speaker-state'),
    last: document.getElementById('speaker-last'),
    sweepStep: document.getElementById('speaker-sweep-step'),
    message: document.getElementById('speaker-message'),
    leftBtn: document.getElementById('speaker-left-btn'),
    rightBtn: document.getElementById('speaker-right-btn'),
    bothBtn: document.getElementById('speaker-both-btn'),
    sweepBtn: document.getElementById('speaker-sweep-btn'),
    freqBtns: document.querySelectorAll('[data-speaker-freq]'),
    stopBtn: document.getElementById('speaker-stop-btn')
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

function updateLast(text) {
  const { state, last, message } = getEls();
  if (state) state.textContent = 'Tone played';
  if (last) last.textContent = text;
  if (message) message.textContent = `Played: ${text}. No sound is played automatically.`;
  setStatus('ok', 'Tone played');
  addRecentActivity({ type: 'speaker', label: 'Speaker test', detail: `Played ${text}` });
  document.dispatchEvent(new CustomEvent('testkit:activity-updated'));
}

function ensureContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioContext || audioContext.state === 'closed') audioContext = new AudioCtx();
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  return audioContext;
}

function cancelSweep() {
  sweepToken += 1;
  if (sweepTimer) {
    window.clearTimeout(sweepTimer);
    sweepTimer = 0;
  }
  const { sweepStep } = getEls();
  if (sweepStep) sweepStep.textContent = '-';
}

function stopTone(options = {}) {
  const { silent = false, closeContext = false, keepSweep = false } = options;
  if (!keepSweep) cancelSweep();
  try {
    if (currentSource) {
      currentSource.onended = null;
      currentSource.stop();
      currentSource.disconnect();
    }
  } catch (error) {
    // නැවතීමේදී දෝෂයක් ඇති වුවත් නොසලකා හරියි
  }
  if (currentGain) { try { currentGain.disconnect(); } catch (e) {} }
  if (currentPanner) { try { currentPanner.disconnect(); } catch (e) {} }
  currentSource = null;
  currentGain = null;
  currentPanner = null;

  if (closeContext && audioContext) {
    const ctx = audioContext;
    audioContext = null;
    ctx.close().catch(() => {});
  }

  if (!silent) {
    const { state, message } = getEls();
    if (state) state.textContent = 'Stopped';
    if (message) message.textContent = 'Sound stopped.';
    setStatus('neutral', 'Stopped');
  }
}

function playTone({ pan = 0, frequency = 440, duration = 0.8, label = 'Tone', volume = 0.2, logActivity = true, keepSweep = false }) {
  const ctx = ensureContext();
  const { message, state } = getEls();
  if (!ctx) {
    if (message) message.textContent = 'Audio API is not supported in this browser.';
    setStatus('neutral', 'Not supported');
    return;
  }

  stopTone({ silent: true, keepSweep });
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

  osc.type = 'sine';
  osc.frequency.value = frequency;
  gain.gain.value = 0.0001;
  osc.connect(gain);
  if (panner) {
    panner.pan.value = pan;
    gain.connect(panner);
    panner.connect(ctx.destination);
  } else {
    gain.connect(ctx.destination);
  }

  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.start(now);
  osc.stop(now + duration + 0.02);

  currentSource = osc;
  currentGain = gain;
  currentPanner = panner;
  if (state) state.textContent = 'Playing';
  if (message) message.textContent = `Playing ${label}…`;
  setStatus('ok', 'Playing');
  osc.onended = () => {
    if (currentSource === osc) {
      currentSource = null;
      currentGain = null;
      currentPanner = null;
      if (logActivity) updateLast(label);
    }
  };
}

function runSweep() {
  cancelSweep();
  const token = ++sweepToken;
  const { sweepStep } = getEls();

  const playStep = (index) => {
    if (token !== sweepToken) return;
    if (index >= SWEEP_FREQUENCIES.length) {
      if (sweepStep) sweepStep.textContent = 'Completed';
      updateLast('Frequency sweep (220–880 Hz)');
      return;
    }
    const freq = SWEEP_FREQUENCIES[index];
    if (sweepStep) sweepStep.textContent = `${index + 1} / ${SWEEP_FREQUENCIES.length} (${freq} Hz)`;
    playTone({ frequency: freq, duration: 0.45, label: `${freq} Hz`, volume: 0.12, logActivity: false, keepSweep: true });
    if (token === sweepToken) {
      sweepTimer = window.setTimeout(() => playStep(index + 1), 650);
    }
  };

  playStep(0);
}

function bind() {
  const { leftBtn, rightBtn, bothBtn, sweepBtn, freqBtns, stopBtn } = getEls();
  if (leftBtn) leftBtn.addEventListener('click', () => playTone({ pan: -1, label: 'Left channel (440 Hz)' }));
  if (rightBtn) rightBtn.addEventListener('click', () => playTone({ pan: 1, label: 'Right channel (440 Hz)' }));
  if (bothBtn) bothBtn.addEventListener('click', () => playTone({ pan: 0, label: 'Both channels (440 Hz)' }));
  freqBtns.forEach((btn) => btn.addEventListener('click', () => {
    const freq = Number(btn.dataset.speakerFreq);
    playTone({ pan: 0, frequency: freq, duration: 0.8, label: `${freq} Hz tone` });
  }));
  if (sweepBtn) sweepBtn.addEventListener('click', runSweep);
  if (stopBtn) stopBtn.addEventListener('click', () => stopTone());
}

/**
 * පිටු මාරුවේදී හෝ තැබ් සැඟවීමේදී ශබ්දය සම්පූර්ණයෙන් නවත්වයි
 */
export function stopSpeakerTest() {
  stopTone({ silent: true, closeContext: true });
  const { state, message, sweepStep } = getEls();
  if (state) state.textContent = 'Stopped';
  if (message) message.textContent = 'Sound stopped and audio context released.';
  if (sweepStep) sweepStep.textContent = '-';
  setStatus('neutral', 'Stopped');
}

export function initSpeakerTest() {
  if (initialized) return;
  if (!document.getElementById('page-speaker')) return;
  initialized = true;
  bind();
}
