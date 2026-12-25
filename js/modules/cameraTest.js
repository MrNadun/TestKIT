/**
 * TestKIT කැමරා පරීක්ෂණ මොඩියුලය
 * කැමරාව බ්‍රව්සරයේ පමණක් පෙරදසුන් කරයි; උපාංග තේරීම, දර්පණය සහ විභේදනය පෙන්වයි
 */
import { addRecentActivity } from '../utils/storage.js';
import { describeMediaError, isSecureContextAvailable } from '../utils/mediaErrors.js';

let initialized = false;
let stream = null;
let startToken = 0;
let frameToken = 0;
let frameTimer = 0;

function getEls() {
  return {
    status: document.getElementById('camera-status-pill'),
    statusText: document.getElementById('camera-status-text'),
    state: document.getElementById('camera-state'),
    permission: document.getElementById('camera-permission'),
    deviceStatus: document.getElementById('camera-device-status'),
    device: document.getElementById('camera-device'),
    resolution: document.getElementById('camera-resolution'),
    fps: document.getElementById('camera-fps'),
    deviceSelect: document.getElementById('camera-device-select'),
    mirrorToggle: document.getElementById('camera-mirror-toggle'),
    video: document.getElementById('camera-video'),
    placeholder: document.getElementById('camera-placeholder'),
    startBtn: document.getElementById('camera-start-btn'),
    stopBtn: document.getElementById('camera-stop-btn'),
    message: document.getElementById('camera-message')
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

function updateUI({ state, permission, deviceStatus, device, resolution, fps, message, running, requesting = false }) {
  const els = getEls();
  if (els.state) els.state.textContent = state;
  if (els.permission) els.permission.textContent = permission;
  if (els.deviceStatus) els.deviceStatus.textContent = deviceStatus;
  if (els.device) els.device.textContent = device;
  if (els.resolution) els.resolution.textContent = resolution;
  if (els.fps) els.fps.textContent = fps;
  if (els.message) els.message.textContent = message;
  if (els.startBtn) {
    els.startBtn.disabled = !!running || !!requesting;
    els.startBtn.textContent = requesting ? 'Requesting…' : 'Start camera';
    els.startBtn.setAttribute('aria-pressed', String(!!running));
  }
  if (els.stopBtn) els.stopBtn.disabled = !running;
  if (els.placeholder) els.placeholder.classList.toggle('is-hidden', !!running);
  if (els.deviceSelect) els.deviceSelect.disabled = !running;
}

function getTrackLabel(mediaStream) {
  const track = mediaStream.getVideoTracks()[0];
  return track && track.label ? track.label : 'Camera (label hidden until allowed)';
}

async function populateDevices() {
  const { deviceSelect } = getEls();
  if (!deviceSelect || !navigator.mediaDevices?.enumerateDevices) return;
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const cameras = devices.filter((d) => d.kind === 'videoinput');
    const previous = deviceSelect.value;
    deviceSelect.innerHTML = '';
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = 'Default camera';
    deviceSelect.appendChild(defaultOption);

    cameras.forEach((camera, index) => {
      const option = document.createElement('option');
      option.value = camera.deviceId;
      option.textContent = camera.label || `Camera ${index + 1}`;
      deviceSelect.appendChild(option);
    });

    if (cameras.some((c) => c.deviceId === previous)) deviceSelect.value = previous;
    const activeTrack = stream?.getVideoTracks()[0];
    const activeId = activeTrack?.getSettings?.().deviceId;
    if (activeId && cameras.some((c) => c.deviceId === activeId)) deviceSelect.value = activeId;
    deviceSelect.disabled = !stream || cameras.length === 0;
  } catch (error) {
    // උපාංග ලැයිස්තුව ලබාගත නොහැකි වුවත් පරීක්ෂණය දිගටම ක්‍රියා කරයි
  }
}

function stopFrameMeasurement() {
  frameToken += 1;
  if (frameTimer) {
    window.clearTimeout(frameTimer);
    frameTimer = 0;
  }
}

function measureFrameRate() {
  const { video } = getEls();
  const token = ++frameToken;
  const { resolution, fps } = getEls();
  if (video && resolution) {
    resolution.textContent = video.videoWidth && video.videoHeight
      ? `${video.videoWidth} × ${video.videoHeight}` : '-';
  }

  const settings = stream?.getVideoTracks()[0]?.getSettings?.();
  if (settings?.frameRate) {
    if (fps) fps.textContent = `${Math.round(settings.frameRate)} fps`;
    return;
  }

  if (video && typeof video.requestVideoFrameCallback === 'function') {
    let count = 0;
    let started = 0;
    const onFrame = (now, metadata) => {
      if (token !== frameToken || !stream) return;
      if (!started) started = metadata.mediaTime || now;
      count += 1;
      const elapsed = (metadata.mediaTime || now) - started;
      if (elapsed >= 1) {
        if (fps) fps.textContent = `${Math.round(count / elapsed)} fps`;
        return;
      }
      video.requestVideoFrameCallback(onFrame);
    };
    video.requestVideoFrameCallback(onFrame);
    return;
  }

  if (fps) fps.textContent = 'Not reported';
}

function releaseStream() {
  stopFrameMeasurement();
  if (stream) {
    stream.getTracks().forEach((track) => {
      track.onended = null;
      try { track.stop(); } catch (error) { /* ධාවනය වූ පසු නැවතීමේ දෝෂ නොසලකා හරියි */ }
    });
    stream = null;
  }
  const { video } = getEls();
  if (video) {
    video.pause();
    video.srcObject = null;
  }
}

function stopCamera(options = {}) {
  const { silent = false, reason = 'manual' } = options;
  const wasActive = !!stream;
  startToken += 1;
  releaseStream();

  const reasonSuffix = reason === 'hidden' ? ' (tab hidden)'
    : reason === 'navigate' || reason === 'beforeunload' ? ' (navigation)' : '';
  updateUI({
    state: 'Stopped',
    permission: wasActive ? 'Granted (session ended)' : 'Not requested',
    deviceStatus: 'Released',
    device: '-',
    resolution: '-',
    fps: '-',
    message: `Camera stopped${reasonSuffix}. The device was released.`,
    running: false
  });
  setStatus('neutral', 'Stopped');
  populateDevices();

  if (wasActive && !silent) {
    addRecentActivity({
      type: 'camera',
      label: 'Camera test',
      detail: 'Camera preview was started and stopped locally'
    });
    document.dispatchEvent(new CustomEvent('testkit:activity-updated'));
  }
}

function getVideoConstraints() {
  const { deviceSelect } = getEls();
  const deviceId = deviceSelect?.value;
  return deviceId ? { video: { deviceId: { exact: deviceId } }, audio: false } : { video: true, audio: false };
}

async function startCamera() {
  const token = ++startToken;

  if (!isSecureContextAvailable()) {
    updateUI({
      state: 'Not supported',
      permission: 'Unavailable',
      deviceStatus: 'Released',
      device: '-',
      resolution: '-',
      fps: '-',
      message: 'Camera access requires HTTPS or localhost. Open TestKIT over a secure context.',
      running: false
    });
    setStatus('neutral', 'Insecure context');
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    updateUI({
      state: 'Not supported',
      permission: 'Unavailable',
      deviceStatus: 'Released',
      device: '-',
      resolution: '-',
      fps: '-',
      message: 'Camera API is not supported in this browser.',
      running: false
    });
    setStatus('neutral', 'Not supported');
    return;
  }

  releaseStream();
  updateUI({
    state: 'Requesting permission',
    permission: 'Requesting…',
    deviceStatus: 'Requesting…',
    device: '-',
    resolution: '-',
    fps: '-',
    message: 'Requesting camera access. The preview will stay on this device.',
    running: false,
    requesting: true
  });
  setStatus('neutral', 'Requesting permission');

  try {
    const nextStream = await navigator.mediaDevices.getUserMedia(getVideoConstraints());
    // අවසර ඉල්ලීම අතරතුර පිටුවෙන් ඉවත් වී ඇත්නම් ලැබුණු stream වහාම මුදාහරියි
    if (token !== startToken) {
      nextStream.getTracks().forEach((track) => {
        try { track.stop(); } catch (error) { /* නොසලකා හරියි */ }
      });
      return;
    }

    stream = nextStream;
    const track = stream.getVideoTracks()[0];
    if (track) {
      track.onended = () => {
        if (stream && stream.getVideoTracks()[0] === track) {
          stopCamera({ silent: true });
          updateUI({
            state: 'Device disconnected',
            permission: 'Session ended',
            deviceStatus: 'Released',
            device: '-',
            message: 'Camera track ended. The device may have been disconnected or access revoked.',
            running: false
          });
          setStatus('neutral', 'Device disconnected');
        }
      };
    }

    const { video } = getEls();
    if (video) {
      video.srcObject = stream;
      video.onloadedmetadata = () => measureFrameRate();
      await video.play().catch(() => {});
    }
    updateUI({
      state: 'Running',
      permission: 'Granted',
      deviceStatus: 'In use locally',
      device: getTrackLabel(stream),
      resolution: '-',
      fps: '-',
      message: 'Camera is active locally. Nothing is recorded or uploaded.',
      running: true
    });
    setStatus('ok', 'Camera active');
    measureFrameRate();
    populateDevices();
  } catch (error) {
    if (token !== startToken) return;
    releaseStream();
    const info = describeMediaError(error, 'camera');
    updateUI({
      state: info.title,
      permission: info.permission,
      deviceStatus: 'Released',
      device: '-',
      resolution: '-',
      fps: '-',
      message: info.message,
      running: false
    });
    setStatus('neutral', info.title);
    populateDevices();
  }
}

function bind() {
  const { startBtn, stopBtn, deviceSelect, mirrorToggle, video } = getEls();
  if (startBtn) startBtn.addEventListener('click', startCamera);
  if (stopBtn) stopBtn.addEventListener('click', () => stopCamera());
  if (deviceSelect) {
    deviceSelect.addEventListener('change', () => { if (stream) startCamera(); });
  }
  if (mirrorToggle && video) {
    mirrorToggle.addEventListener('change', () => {
      video.classList.toggle('is-mirrored', mirrorToggle.checked);
    });
  }
  navigator.mediaDevices?.addEventListener?.('devicechange', () => populateDevices());
}

/**
 * පිටු මාරුවේදී හෝ තැබ් සැඟවීමේදී කැමරාව මුදාහරියි
 */
export function stopCameraTest(context = {}) {
  const reason = context.reason || 'navigate';
  // පද්ධති හේතුවකින් (තැබ් සැඟවීම/පිටුව වැසීම) නැවතීමේදී ක්‍රියාකාරකම් ලොග් නොකරයි
  const silent = reason === 'hidden' || reason === 'beforeunload';
  stopCamera({ silent, reason });
}

export function initCameraTest() {
  if (initialized) return;
  if (!document.getElementById('page-camera')) return;
  initialized = true;
  bind();
}
