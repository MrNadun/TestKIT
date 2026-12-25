/**
 * TestKIT මයික්‍රෆෝන පරීක්ෂණ මොඩියුලය
 * ශබ්ද මට්ටම, peak hold සහ තරංග රූපය දේශීයව පෙන්වයි (පටිගත නොකරයි)
 */
import { addRecentActivity } from '../utils/storage.js';
import { describeMediaError, isSecureContextAvailable } from '../utils/mediaErrors.js';

let initialized = false;
let stream = null;
let audioContext = null;
let analyser = null;
let sourceNode = null;
let rafId = 0;
let startToken = 0;
let peak = 0;
let maxObserved = 0;
let startedAt = 0;
let waveformCtx = null;

const NO_SIGNAL_DELAY_MS = 2500;

function getEls() {
  return {
    status: document.getElementById('mic-status-pill'),
    statusText: document.getElementById('mic-status-text'),
    state: document.getElementById('mic-state'),
    permission: document.getElementById('mic-permission'),
    deviceStatus: document.getElementById('mic-device-status'),
    device: document.getElementById('mic-device'),
    signal: document.getElementById('mic-signal'),
    deviceSelect: document.getElementById('mic-device-select'),
    bar: document.getElementById('mic-meter-bar'),
    peakMarker: document.getElementById('mic-meter-peak'),
    levelText: document.getElementById('mic-level-text'),
    peakText: document.getElementById('mic-peak-text'),
    waveform: document.getElementById('mic-waveform'),
    signalHint: document.getElementById('mic-signal-hint'),
    startBtn: document.getElementById('mic-start-btn'),
    stopBtn: document.getElementById('mic-stop-btn'),
    message: document.getElementById('mic-message')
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

function updateUI({ state, permission, deviceStatus, device, signal, message, running, requesting = false }) {
  const els = getEls();
  if (els.state) els.state.textContent = state;
  if (els.permission) els.permission.textContent = permission;
  if (els.deviceStatus) els.deviceStatus.textContent = deviceStatus;
  if (els.device) els.device.textContent = device;
  if (els.signal) els.signal.textContent = signal;
  if (els.message) els.message.textContent = message;
  if (els.startBtn) {
    els.startBtn.disabled = !!running || !!requesting;
    els.startBtn.textContent = requesting ? 'Requesting…' : 'Start microphone';
    els.startBtn.setAttribute('aria-pressed', String(!!running));
  }
  if (els.stopBtn) els.stopBtn.disabled = !running;
  if (els.deviceSelect) els.deviceSelect.disabled = !running;
}

function getTrackLabel(mediaStream) {
  const track = mediaStream.getAudioTracks()[0];
  return track && track.label ? track.label : 'Microphone (label hidden until allowed)';
}

async function populateDevices() {
  const { deviceSelect } = getEls();
  if (!deviceSelect || !navigator.mediaDevices?.enumerateDevices) return;
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const mics = devices.filter((d) => d.kind === 'audioinput');
    const previous = deviceSelect.value;
    deviceSelect.innerHTML = '';
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = 'Default microphone';
    deviceSelect.appendChild(defaultOption);

    mics.forEach((mic, index) => {
      const option = document.createElement('option');
      option.value = mic.deviceId;
      option.textContent = mic.label || `Microphone ${index + 1}`;
      deviceSelect.appendChild(option);
    });

    if (mics.some((m) => m.deviceId === previous)) deviceSelect.value = previous;
    const activeId = stream?.getAudioTracks()[0]?.getSettings?.().deviceId;
    if (activeId && mics.some((m) => m.deviceId === activeId)) deviceSelect.value = activeId;
    deviceSelect.disabled = !stream || mics.length === 0;
  } catch (error) {
    // උපාංග ලැයිස්තුව ලබාගත නොහැකි වුවත් පරීක්ෂණය දිගටම ක්‍රියා කරයි
  }
}

function clearWaveform() {
  const { waveform } = getEls();
  if (waveform && waveformCtx) {
    waveformCtx.clearRect(0, 0, waveform.width, waveform.height);
  }
}

function drawWaveform(data) {
  const { waveform } = getEls();
  if (!waveform) return;
  if (!waveformCtx) waveformCtx = waveform.getContext('2d');
  if (!waveformCtx) return;
  const { width, height } = waveform;
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim() || '#d7a86e';
  waveformCtx.clearRect(0, 0, width, height);
  waveformCtx.strokeStyle = accent;
  waveformCtx.lineWidth = 2;
  waveformCtx.beginPath();
  const step = width / data.length;
  for (let i = 0; i < data.length; i += 1) {
    const y = (data[i] / 255) * height;
    if (i === 0) waveformCtx.moveTo(0, y);
    else waveformCtx.lineTo(i * step, y);
  }
  waveformCtx.stroke();
}

function drawLevel() {
  if (!analyser || !stream) return;
  const data = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(data);
  let sum = 0;
  for (let i = 0; i < data.length; i += 1) {
    const v = (data[i] - 128) / 128;
    sum += v * v;
  }
  const rms = Math.sqrt(sum / data.length);
  const percent = Math.min(100, Math.round(rms * 160));
  maxObserved = Math.max(maxObserved, percent);
  peak = Math.max(percent, peak - 0.4);

  const { bar, peakMarker, levelText, peakText, signal, signalHint } = getEls();
  if (bar) bar.style.width = `${percent}%`;
  if (peakMarker) peakMarker.style.left = `${Math.min(99, Math.round(peak))}%`;
  if (levelText) levelText.textContent = `Level: ${percent}%`;
  if (peakText) peakText.textContent = `Peak: ${Math.round(peak)}%`;
  if (signal) signal.textContent = percent > 2 ? 'Signal detected' : 'Quiet';
  if (signalHint) {
    signalHint.hidden = !(performance.now() - startedAt > NO_SIGNAL_DELAY_MS && maxObserved < 2);
  }
  drawWaveform(data);
  rafId = window.requestAnimationFrame(drawLevel);
}

function releaseResources() {
  if (rafId) {
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  }
  if (sourceNode) {
    try { sourceNode.disconnect(); } catch (error) { /* නොසලකා හරියි */ }
    sourceNode = null;
  }
  if (analyser) {
    try { analyser.disconnect(); } catch (error) { /* නොසලකා හරියි */ }
    analyser = null;
  }
  if (audioContext) {
    const ctx = audioContext;
    audioContext = null;
    ctx.close().catch(() => {});
  }
  if (stream) {
    stream.getTracks().forEach((track) => {
      track.onended = null;
      try { track.stop(); } catch (error) { /* නොසලකා හරියි */ }
    });
    stream = null;
  }
  peak = 0;
  maxObserved = 0;
  const { bar, peakMarker, levelText, peakText, signalHint } = getEls();
  if (bar) bar.style.width = '0%';
  if (peakMarker) peakMarker.style.left = '0%';
  if (levelText) levelText.textContent = 'Level: 0%';
  if (peakText) peakText.textContent = 'Peak: 0%';
  if (signalHint) signalHint.hidden = true;
  clearWaveform();
}

function stopMic(options = {}) {
  const { silent = false, reason = 'manual' } = options;
  const wasActive = !!stream;
  startToken += 1;
  releaseResources();

  const reasonSuffix = reason === 'hidden' ? ' (tab hidden)'
    : reason === 'navigate' || reason === 'beforeunload' ? ' (navigation)' : '';
  updateUI({
    state: 'Stopped',
    permission: wasActive ? 'Granted (session ended)' : 'Not requested',
    deviceStatus: 'Released',
    device: '-',
    signal: wasActive ? 'Checked locally' : 'Idle',
    message: `Microphone stopped${reasonSuffix}. The device was released.`,
    running: false
  });
  setStatus('neutral', 'Stopped');
  populateDevices();

  if (wasActive && !silent) {
    addRecentActivity({ type: 'microphone', label: 'Microphone test', detail: 'Microphone input was checked locally' });
    document.dispatchEvent(new CustomEvent('testkit:activity-updated'));
  }
}

function getAudioConstraints() {
  const { deviceSelect } = getEls();
  const deviceId = deviceSelect?.value;
  return deviceId ? { audio: { deviceId: { exact: deviceId } }, video: false } : { audio: true, video: false };
}

async function startMic() {
  const token = ++startToken;

  if (!isSecureContextAvailable()) {
    updateUI({ state: 'Not supported', permission: 'Unavailable', deviceStatus: 'Released', device: '-', signal: 'Idle', message: 'Microphone access requires HTTPS or localhost. Open TestKIT over a secure context.', running: false });
    setStatus('neutral', 'Insecure context');
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    updateUI({ state: 'Not supported', permission: 'Unavailable', deviceStatus: 'Released', device: '-', signal: 'Idle', message: 'Microphone API is not supported in this browser.', running: false });
    setStatus('neutral', 'Not supported');
    return;
  }

  releaseResources();
  updateUI({ state: 'Requesting permission', permission: 'Requesting…', deviceStatus: 'Requesting…', device: '-', signal: 'Idle', message: 'Requesting microphone access. Audio is analyzed locally and never recorded.', running: false, requesting: true });
  setStatus('neutral', 'Requesting permission');

  try {
    const nextStream = await navigator.mediaDevices.getUserMedia(getAudioConstraints());
    // අවසර ඉල්ලීම අතරතුර පිටුවෙන් ඉවත් වී ඇත්නම් ලැබුණු stream වහාම මුදාහරියි
    if (token !== startToken) {
      nextStream.getTracks().forEach((track) => {
        try { track.stop(); } catch (error) { /* නොසලකා හරියි */ }
      });
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      nextStream.getTracks().forEach((track) => {
        try { track.stop(); } catch (error) { /* නොසලකා හරියි */ }
      });
      updateUI({ state: 'Not supported', permission: 'Granted (session ended)', deviceStatus: 'Released', device: '-', signal: 'Idle', message: 'Audio API is not supported in this browser.', running: false });
      setStatus('neutral', 'Not supported');
      return;
    }

    stream = nextStream;
    const track = stream.getAudioTracks()[0];
    if (track) {
      track.onended = () => {
        if (stream && stream.getAudioTracks()[0] === track) {
          stopMic({ silent: true });
          updateUI({ state: 'Device disconnected', permission: 'Session ended', deviceStatus: 'Released', device: '-', signal: 'Idle', message: 'Microphone track ended. The device may have been disconnected or access revoked.', running: false });
          setStatus('neutral', 'Device disconnected');
        }
      };
    }

    audioContext = new AudioCtx();
    sourceNode = audioContext.createMediaStreamSource(stream);
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 1024;
    sourceNode.connect(analyser);
    startedAt = performance.now();

    updateUI({ state: 'Running', permission: 'Granted', deviceStatus: 'In use locally', device: getTrackLabel(stream), signal: 'Listening', message: 'Microphone is active locally. Only the level and waveform are shown; audio is not recorded.', running: true });
    setStatus('ok', 'Microphone active');
    populateDevices();
    drawLevel();
  } catch (error) {
    if (token !== startToken) return;
    releaseResources();
    const info = describeMediaError(error, 'microphone');
    updateUI({ state: info.title, permission: info.permission, deviceStatus: 'Released', device: '-', signal: 'Idle', message: info.message, running: false });
    setStatus('neutral', info.title);
    populateDevices();
  }
}

function bind() {
  const { startBtn, stopBtn, deviceSelect } = getEls();
  if (startBtn) startBtn.addEventListener('click', startMic);
  if (stopBtn) stopBtn.addEventListener('click', () => stopMic());
  if (deviceSelect) {
    deviceSelect.addEventListener('change', () => { if (stream) startMic(); });
  }
  navigator.mediaDevices?.addEventListener?.('devicechange', () => populateDevices());
}

/**
 * පිටු මාරුවේදී හෝ තැබ් සැඟවීමේදී මයික්‍රෆෝනය මුදාහරියි
 */
export function stopMicrophoneTest(context = {}) {
  const reason = context.reason || 'navigate';
  // පද්ධති හේතුවකින් නැවතීමේදී ක්‍රියාකාරකම් ලොග් නොකරයි
  const silent = reason === 'hidden' || reason === 'beforeunload';
  stopMic({ silent, reason });
}

export function initMicrophoneTest() {
  if (initialized) return;
  if (!document.getElementById('page-microphone')) return;
  initialized = true;
  bind();
}
