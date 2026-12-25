/**
 * TestKIT තිර පරීක්ෂණ මොඩියුලය
 * ඝන වර්ණ, සළු/පටි රටා සහ අළු පියවර පෙන්වයි (අතින් දෘශ්‍ය පරීක්ෂාවක්)
 */
import { addRecentActivity } from '../utils/storage.js';

let initialized = false;
let active = false;
let mode = 'solid';
let slideIndex = 0;
let previousOverflow = '';
let fullscreenWanted = false;
let fullscreenActive = false;

const SOLID = [
  { name: 'White', background: '#ffffff', text: '#111111' },
  { name: 'Black', background: '#000000', text: '#f5f5f5' },
  { name: 'Red', background: '#ff0000', text: '#111111' },
  { name: 'Green', background: '#00ff00', text: '#111111' },
  { name: 'Blue', background: '#0000ff', text: '#f5f5f5' },
  { name: 'Yellow', background: '#ffff00', text: '#111111' },
  { name: 'Cyan', background: '#00ffff', text: '#111111' },
  { name: 'Magenta', background: '#ff00ff', text: '#111111' },
  { name: 'Gray 50%', background: '#808080', text: '#111111' }
];

const GRADIENTS = [
  { name: 'Grayscale gradient', background: 'linear-gradient(90deg, #000000 0%, #ffffff 100%)', text: '#f5f5f5' },
  { name: 'RGB gradient', background: 'linear-gradient(90deg, #ff0000 0%, #00ff00 50%, #0000ff 100%)', text: '#f5f5f5' },
  { name: 'Banding check', background: 'linear-gradient(180deg, #000000 0%, #333333 25%, #666666 50%, #999999 75%, #ffffff 100%)', text: '#f5f5f5' }
];

const GRAY_STEPS = Array.from({ length: 11 }, (_, i) => {
  const pct = i * 10;
  const hex = Math.round((pct / 100) * 255).toString(16).padStart(2, '0').repeat(3);
  return { name: `Gray ${pct}%`, background: `#${hex}`, text: pct >= 55 ? '#111111' : '#f5f5f5' };
});

const MODES = {
  solid: { label: 'Solid colors', slides: SOLID },
  gradient: { label: 'Gradient / banding', slides: GRADIENTS },
  gray: { label: 'Grayscale steps', slides: GRAY_STEPS }
};

function getEls() {
  return {
    status: document.getElementById('screen-status-pill'),
    statusText: document.getElementById('screen-status-text'),
    state: document.getElementById('screen-state'),
    current: document.getElementById('screen-current'),
    modeText: document.getElementById('screen-mode'),
    startBtn: document.getElementById('screen-start-btn'),
    fullscreenBtn: document.getElementById('screen-fullscreen-btn'),
    modeBtns: document.querySelectorAll('[data-screen-mode]'),
    jumpBtns: document.querySelectorAll('[data-screen-jump]'),
    overlay: document.getElementById('screen-overlay'),
    overlayLabel: document.getElementById('screen-overlay-label'),
    overlayHint: document.getElementById('screen-overlay-hint')
  };
}

function getSlides() {
  return MODES[mode].slides;
}

function currentSlide() {
  return getSlides()[slideIndex] || SOLID[0];
}

function render() {
  const { status, statusText, state, current, modeText } = getEls();
  const slide = currentSlide();
  if (state) state.textContent = active ? 'Running' : 'Not started';
  if (current) current.textContent = active ? slide.name : '—';
  if (modeText) modeText.textContent = MODES[mode].label;
  if (status && statusText) {
    status.classList.toggle('status-pill-success', active);
    status.classList.toggle('status-pill-neutral', !active);
    statusText.textContent = active ? 'Test running' : 'Not started';
  }
}

function applyColor() {
  const { overlay, overlayLabel, overlayHint } = getEls();
  const slide = currentSlide();
  const slides = getSlides();
  if (overlay) {
    overlay.style.background = slide.background;
    overlay.style.color = slide.text;
  }
  if (overlayLabel) overlayLabel.textContent = slide.name;
  if (overlayHint) {
    overlayHint.textContent = `${slideIndex + 1} / ${slides.length}  •  ${MODES[mode].label}  •  Click or Space/Arrow for next  •  1–9 for quick colors  •  Esc to exit`;
  }
  render();
}

function openOverlay(index = null) {
  const { overlay, fullscreenBtn } = getEls();
  if (!overlay) return;
  if (index !== null) slideIndex = index % getSlides().length;
  active = true;
  previousOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  overlay.classList.add('is-open');
  overlay.setAttribute('aria-hidden', 'false');
  applyColor();

  if (fullscreenWanted && overlay.requestFullscreen) {
    overlay.requestFullscreen().then(() => { fullscreenActive = true; }).catch(() => {
      fullscreenActive = false;
      if (fullscreenBtn) {
        fullscreenWanted = false;
        fullscreenBtn.classList.remove('is-selected');
        fullscreenBtn.setAttribute('aria-pressed', 'false');
        fullscreenBtn.textContent = 'Use fullscreen API: Off (unavailable)';
      }
    });
  }
}

function closeOverlay(options = {}) {
  const { silent = false } = options;
  const { overlay } = getEls();
  if (!overlay || !active) return;
  active = false;
  fullscreenActive = false;
  overlay.classList.remove('is-open');
  overlay.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = previousOverflow;
  if (document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
  if (!silent) {
    addRecentActivity({
      type: 'screen',
      label: 'Screen test',
      detail: `Manual visual check (${MODES[mode].label})`
    });
    document.dispatchEvent(new CustomEvent('testkit:activity-updated'));
  }
  render();
}

function setMode(nextMode) {
  if (!MODES[nextMode]) return;
  mode = nextMode;
  slideIndex = 0;
  const { modeBtns } = getEls();
  modeBtns.forEach((btn) => {
    const selected = btn.dataset.screenMode === mode;
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-pressed', String(selected));
  });
  if (active) applyColor();
  else render();
}

function nextColor() {
  const slides = getSlides();
  slideIndex = (slideIndex + 1) % slides.length;
  applyColor();
}

function prevColor() {
  const slides = getSlides();
  slideIndex = (slideIndex - 1 + slides.length) % slides.length;
  applyColor();
}

function handleKey(event) {
  if (!active) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    closeOverlay();
  } else if (event.key === ' ' || event.key === 'ArrowRight' || event.key === 'Enter') {
    event.preventDefault();
    nextColor();
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    prevColor();
  } else if (/^[1-9]$/.test(event.key)) {
    event.preventDefault();
    setMode('solid');
    slideIndex = Number(event.key) - 1;
    applyColor();
  }
}

export function initScreenTest() {
  if (initialized) return;
  if (!document.getElementById('page-screen')) return;
  initialized = true;

  const { startBtn, fullscreenBtn, modeBtns, jumpBtns, overlay } = getEls();
  if (startBtn) startBtn.addEventListener('click', () => openOverlay());
  if (fullscreenBtn) {
    fullscreenBtn.addEventListener('click', () => {
      fullscreenWanted = !fullscreenWanted;
      fullscreenBtn.classList.toggle('is-selected', fullscreenWanted);
      fullscreenBtn.setAttribute('aria-pressed', String(fullscreenWanted));
      fullscreenBtn.textContent = fullscreenWanted ? 'Use fullscreen API: On' : 'Use fullscreen API: Off';
    });
  }
  modeBtns.forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.screenMode)));
  jumpBtns.forEach((btn) => btn.addEventListener('click', () => {
    setMode('solid');
    const target = Number(btn.dataset.screenJump);
    if (!active) openOverlay(target);
    else { slideIndex = target; applyColor(); }
  }));
  if (overlay) {
    overlay.addEventListener('click', (event) => {
      if (event.target.closest('[data-screen-exit]')) {
        closeOverlay();
        return;
      }
      nextColor();
    });
  }
  window.addEventListener('keydown', handleKey);
  // පරිශීලකයා fullscreen එක Esc ගෙන් පිට වුවහොත් overlay ද වසයි
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && active && fullscreenActive) closeOverlay();
  });
  render();
}

/**
 * පිටු මාරුවේදී හෝ තැබ් සැඟවීමේදී තිර පරීක්ෂණ overlay එක වසයි
 */
export function stopScreenTest(context = {}) {
  const reason = context.reason || 'navigate';
  const silent = reason === 'hidden' || reason === 'beforeunload';
  closeOverlay({ silent });
}
