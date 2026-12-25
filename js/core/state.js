/**
 * TestKIT ගෝලීය තත්ත්ව කළමනාකරණය
 * යෙදුමේ පොදු තත්ත්වය මධ්‍යගතව තබාගනී
 */
export const appState = {
  currentPage: 'dashboard',
  themePreference: 'system',
  resolvedTheme: 'dark',
  sidebarCollapsed: false,
  mobileSidebarOpen: false,
  tests: {
    keyboard: { started: false, keysPressed: 0, lastKey: '-' },
    mouse: { started: false, clicks: 0, lastAction: '-' },
    screen: { started: false, currentColor: '-' },
    camera: { started: false, permission: 'Not requested', device: '-' },
    microphone: { started: false, permission: 'Not requested', device: '-' },
    speaker: { started: false, lastTone: '-' },
    gamepad: { started: false, connected: 0 }
  }
};

/**
 * වත්මන් පිටුව යාවත්කාල කිරීම
 * @param {string} pageId - පිටු හඳුනාගැනීමේ නම
 */
export function setCurrentPage(pageId) {
  appState.currentPage = pageId;
}

/**
 * තේමා කැමැත්ත යාවත්කාල කිරීම
 * @param {string} preference - system | dark | light
 * @param {string} resolved - dark | light
 */
export function setThemeState(preference, resolved) {
  appState.themePreference = preference;
  appState.resolvedTheme = resolved;
}
