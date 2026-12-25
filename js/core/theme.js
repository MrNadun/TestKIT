/**
 * TestKIT තේමා කළමනාකරණය
 * අඳුරු/ආලෝක තේමා මාරුව සහ සුරැකීම
 */
import { setThemeState } from './state.js';

const THEME_STORAGE_KEY = 'testkit-theme';

let mediaQueryList = null;

/**
 * පද්ධති තේමා කැමැත්ත ලබාගැනීම
 * @returns {'dark'|'light'}
 */
function getSystemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * තේමා කැමැත්ත වලංගු දැයි පරීක්ෂා කිරීම
 * @param {string} value
 * @returns {boolean}
 */
function isValidPreference(value) {
  return value === 'system' || value === 'dark' || value === 'light';
}

/**
 * සුරැකූ තේමා කැමැත්ත කියවීම
 * @returns {'system'|'dark'|'light'}
 */
function getStoredPreference() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (isValidPreference(stored)) {
      return stored;
    }
  } catch (error) {
    // localStorage භාවිතය අසාර්ථක වූ විට පෙරනිමි අගය භාවිතා කරයි
    console.warn('Theme preference could not be read.', error);
  }
  return 'system';
}

/**
 * තේමා කැමැත්ත සුරැකීම
 * @param {string} preference
 */
function storePreference(preference) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch (error) {
    // සුරැකීම අසාර්ථක වුව도 තේමාව යෙදීම නතර නොකරයි
    console.warn('Theme preference could not be saved.', error);
  }
}

/**
 * සත්‍ය තේමාව ගණනය කිරීම
 * @param {string} preference
 * @returns {'dark'|'light'}
 */
function resolveTheme(preference) {
  if (preference === 'system') {
    return getSystemTheme();
  }
  return preference;
}

/**
 * meta theme-color යාවත්කාල කිරීම
 * @param {'dark'|'light'} theme
 */
function updateMetaThemeColor(theme) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  meta.setAttribute('content', theme === 'dark' ? '#121518' : '#f6f5f2');
}

/**
 * තේමා බොත්තමේ තත්වය යාවත්කාල කිරීම
 * @param {'dark'|'light'} theme
 */
function updateThemeToggle(theme) {
  const toggle = document.getElementById('theme-toggle');
  if (!toggle) return;

  const isDark = theme === 'dark';
  toggle.setAttribute('aria-pressed', String(isDark));
  toggle.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
  toggle.setAttribute('title', isDark ? 'Switch to light theme' : 'Switch to dark theme');
}

/**
 * සැකසුම් පිටුවේ රේඩියෝ බොත්තම් යාවත්කාල කිරීම
 * @param {string} preference
 */
function syncThemeControls(preference) {
  const radios = document.querySelectorAll('input[name="theme"]');
  radios.forEach((radio) => {
    radio.checked = radio.value === preference;
  });
}

/**
 * තේමාව DOM එකට යෙදීම
 * @param {string} preference
 * @param {{persist?: boolean}} options
 */
export function applyTheme(preference, options = {}) {
  const { persist = true } = options;
  const safePreference = isValidPreference(preference) ? preference : 'system';
  const resolved = resolveTheme(safePreference);

  document.documentElement.setAttribute('data-theme', resolved);
  updateMetaThemeColor(resolved);
  updateThemeToggle(resolved);
  syncThemeControls(safePreference);
  setThemeState(safePreference, resolved);

  if (persist) {
    storePreference(safePreference);
  }
}

/**
 * වත්මන් තේමාව ටොගල් කිරීම
 */
export function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next, { persist: true });
}

/**
 * පද්ධති තේමා වෙනස්වීමට සවන් දීම
 */
function watchSystemTheme() {
  if (!window.matchMedia) return;

  mediaQueryList = window.matchMedia('(prefers-color-scheme: dark)');
  const handler = () => {
    const preference = getStoredPreference();
    // පද්ධති තේමාව තෝරා ඇති විට පමණක් ස්වයංක්‍රීයව යාවත්කාල කරයි
    if (preference === 'system') {
      applyTheme('system', { persist: false });
    }
  };

  if (typeof mediaQueryList.addEventListener === 'function') {
    mediaQueryList.addEventListener('change', handler);
  } else if (typeof mediaQueryList.addListener === 'function') {
    mediaQueryList.addListener(handler);
  }
}

/**
 * තේමා පාලක සම්බන්ධ කිරීම
 */
function bindThemeControls() {
  const toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', toggleTheme);
  }

  const radios = document.querySelectorAll('input[name="theme"]');
  radios.forEach((radio) => {
    radio.addEventListener('change', (event) => {
      const { value } = event.target;
      if (isValidPreference(value)) {
        applyTheme(value, { persist: true });
      }
    });
  });
}

/**
 * තේමා පද්ධතිය ආරම්භ කිරීම
 */
export function initTheme() {
  const preference = getStoredPreference();
  applyTheme(preference, { persist: false });
  bindThemeControls();
  watchSystemTheme();
}
