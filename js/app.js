/**
 * TestKIT ප්‍රධාන යෙදුම් ස්ක්‍රිප්ට් එක
 * මූලික මොඩියුල, විධාන පලකය සහ දේශීය ක්‍රියාකාරකම් UI ආරම්භ කිරීම
 */
import { initTheme, applyTheme } from './core/theme.js';
import { initNavigation, navigateTo } from './core/navigation.js';
import { initDeviceInfo } from './utils/deviceInfo.js';
import { initTestLifecycle, registerTest, stopAllTests } from './core/testLifecycle.js';
import { renderIcons, initIconFallback } from './utils/icons.js';
import { initKeyboardTest, stopKeyboardTest } from './modules/keyboardTest.js';
import { initMouseTest, stopMouseTest } from './modules/mouseTest.js';
import { initScreenTest, stopScreenTest } from './modules/screenTest.js';
import { initCameraTest, stopCameraTest } from './modules/cameraTest.js';
import { initMicrophoneTest, stopMicrophoneTest } from './modules/microphoneTest.js';
import { initSpeakerTest, stopSpeakerTest } from './modules/speakerTest.js';
import { initGamepadTest, stopGamepadTest } from './modules/gamepadTest.js';
import { getRecentActivity, clearRecentActivity, formatActivityTime } from './utils/storage.js';

const ACTIVITY_ICONS = {
  keyboard: 'keyboard',
  mouse: 'mouse',
  screen: 'monitor',
  camera: 'camera',
  microphone: 'mic',
  speaker: 'volume-2',
  gamepad: 'gamepad-2'
};

/**
 * සහායක තාක්ෂණයන්ට කෙටි දැනුම්දීමක් යැවීම
 * @param {string} text
 */
function announce(text) {
  const el = document.getElementById('app-live-status');
  if (!el) return;
  el.textContent = '';
  window.setTimeout(() => { el.textContent = text; }, 20);
}

/**
 * Lucide අයිකන ආරම්භ කිරීම (CDN නැතිනම් දේශීය අයිකන)
 */
function initIcons() {
  initIconFallback();
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
    return;
  }
  renderIcons();
  // පිටත පුස්තකාලය පසුව පූරණය වුවහොත් අයිකන නැවත ඇඳීම සිදු කරයි
  document.querySelectorAll('script[src*="lucide"]').forEach((script) => {
    script.addEventListener('load', () => {
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
      } else {
        renderIcons();
      }
    }, { once: true });
  });
}

/**
 * සෑම අයිකනයක් සඳහාම කුඩා SVG නිර්මාණය කිරීම
 * @param {string} name
 * @returns {Element}
 */
function makeIcon(name) {
  const holder = document.createElement('span');
  const i = document.createElement('i');
  i.setAttribute('data-lucide', name);
  holder.appendChild(i);
  renderIcons(holder);
  return holder.firstElementChild || document.createElement('span');
}

/**
 * මෑත ක්‍රියාකාරකම් පෙන්වීම
 */
let clearConfirmTimer = 0;
let clearConfirming = false;

function resetClearButton(button) {
  clearConfirming = false;
  if (clearConfirmTimer) window.clearTimeout(clearConfirmTimer);
  clearConfirmTimer = 0;
  if (button) {
    button.textContent = 'Clear';
    button.classList.remove('is-confirming');
    button.setAttribute('aria-label', 'Clear local activity');
  }
}

function renderRecentActivity() {
  const list = document.getElementById('recent-activity-list');
  const empty = document.getElementById('recent-activity-empty');
  const clearBtn = document.getElementById('clear-activity-btn');
  const count = document.getElementById('activity-count');
  if (!list || !empty || !clearBtn) return;

  const items = getRecentActivity();
  list.innerHTML = '';
  resetClearButton(clearBtn);
  clearBtn.disabled = items.length === 0;

  if (count) count.textContent = items.length ? `${items.length} local ${items.length === 1 ? 'entry' : 'entries'}` : 'Local only';

  if (!items.length) {
    empty.style.display = '';
    list.classList.remove('has-items');
    return;
  }

  empty.style.display = 'none';
  list.classList.add('has-items');

  items.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'activity-item';

    const main = document.createElement('div');
    main.className = 'activity-main';

    const iconWrap = document.createElement('span');
    iconWrap.className = 'activity-icon';
    iconWrap.setAttribute('aria-hidden', 'true');
    iconWrap.appendChild(makeIcon(ACTIVITY_ICONS[item.type] || 'history'));

    const copy = document.createElement('div');
    copy.className = 'activity-copy';

    const title = document.createElement('p');
    title.className = 'activity-title';
    title.textContent = item.label || 'Activity';

    const detail = document.createElement('p');
    detail.className = 'activity-detail';
    detail.textContent = item.detail || '';

    copy.append(title, detail);
    main.append(iconWrap, copy);

    const side = document.createElement('div');
    side.className = 'activity-side';

    const time = document.createElement('p');
    time.className = 'activity-time';
    time.textContent = formatActivityTime(item.time);

    const route = ACTIVITY_ICONS[item.type] ? item.type : null;
    if (route) {
      const reopen = document.createElement('button');
      reopen.className = 'activity-reopen';
      reopen.type = 'button';
      reopen.dataset.route = route;
      reopen.textContent = 'Run again';
      reopen.setAttribute('aria-label', `Run ${item.label || route} again`);
      side.append(reopen, time);
    } else {
      side.append(time);
    }

    li.append(main, side);
    list.appendChild(li);
  });
}

/**
 * ක්‍රියාකාරකම් මකාදැමීමේ බොත්තම (අහම්බෙන් මැකීම වැළැක්වීමට දෙපියවර තහවුරු කිරීම)
 */
function bindActivityControls() {
  const clearBtn = document.getElementById('clear-activity-btn');
  if (clearBtn) {
    clearBtn.setAttribute('aria-label', 'Clear local activity');
    clearBtn.addEventListener('click', () => {
      if (!clearConfirming) {
        clearConfirming = true;
        clearBtn.textContent = 'Confirm clear';
        clearBtn.classList.add('is-confirming');
        clearBtn.setAttribute('aria-label', 'Confirm clearing all local activity');
        clearConfirmTimer = window.setTimeout(() => resetClearButton(clearBtn), 4000);
        return;
      }
      clearRecentActivity();
      renderRecentActivity();
      announce('Local activity cleared.');
    });
  }
  document.addEventListener('testkit:activity-updated', renderRecentActivity);
}

/**
 * විධාන පලකය (focus trap, කණ්ඩායම්, ඉක්මන් ක්‍රියා)
 */
function initCommandPalette() {
  const trigger = document.getElementById('search-trigger');
  const palette = document.getElementById('command-palette');
  const backdrop = document.getElementById('command-palette-backdrop');
  const closeBtn = document.getElementById('command-palette-close');
  const input = document.getElementById('command-palette-input');
  const list = document.getElementById('command-palette-list');
  const title = document.getElementById('command-palette-title');

  if (!trigger || !palette || !backdrop || !closeBtn || !input || !list) return;

  const routes = [
    { label: 'Dashboard', route: 'dashboard', meta: 'Page', icon: 'layout-dashboard' },
    { label: 'Keyboard Test', route: 'keyboard', meta: 'Tool', icon: 'keyboard' },
    { label: 'Mouse Test', route: 'mouse', meta: 'Tool', icon: 'mouse' },
    { label: 'Screen Test', route: 'screen', meta: 'Tool', icon: 'monitor' },
    { label: 'Camera Test', route: 'camera', meta: 'Tool', icon: 'camera' },
    { label: 'Microphone Test', route: 'microphone', meta: 'Tool', icon: 'mic' },
    { label: 'Speaker Test', route: 'speaker', meta: 'Tool', icon: 'volume-2' },
    { label: 'Gamepad Test', route: 'gamepad', meta: 'Tool', icon: 'gamepad-2' },
    { label: 'System Information', route: 'system-info', meta: 'Page', icon: 'cpu' },
    { label: 'Settings', route: 'settings', meta: 'Page', icon: 'settings' }
  ];

  const getCommands = () => {
    const resolvedTheme = document.documentElement.dataset.theme || 'dark';
    const actions = [];
    if (resolvedTheme !== 'light') actions.push({ label: 'Switch to light theme', action: 'theme-light', meta: 'Theme', icon: 'sun' });
    if (resolvedTheme !== 'dark') actions.push({ label: 'Switch to dark theme', action: 'theme-dark', meta: 'Theme', icon: 'moon' });
    actions.push({ label: 'Stop all active tests', action: 'stop-tests', meta: 'Safety', icon: 'rotate-ccw' });
    if (getRecentActivity().length) actions.push({ label: 'Clear recent activity', action: 'clear-activity', meta: 'History', icon: 'trash-2' });
    return [
      { group: 'Go to', items: routes },
      { group: 'Quick actions', items: actions }
    ];
  };

  let groups = [];
  let filtered = [];
  let activeIndex = 0;
  let previousFocus = null;
  let optionCounter = 0;

  const isOpen = () => palette.classList.contains('is-open');

  const runCommand = (command) => {
    if (!command) return;
    if (command.route) {
      navigateTo(command.route);
      announce(`Opened ${command.label}.`);
    } else if (command.action === 'theme-light' || command.action === 'theme-dark') {
      const theme = command.action === 'theme-light' ? 'light' : 'dark';
      applyTheme(theme, { persist: true });
      announce(`Switched to ${theme} theme.`);
    } else if (command.action === 'stop-tests') {
      stopAllTests(null, { reason: 'navigate' });
      announce('All active tests stopped.');
    } else if (command.action === 'clear-activity') {
      clearRecentActivity();
      renderRecentActivity();
      announce('Local activity cleared.');
    }
    closePalette();
  };

  const renderList = () => {
    list.innerHTML = '';
    optionCounter = 0;
    const query = input.value.trim().toLowerCase();

    if (!filtered.length) {
      if (title) title.textContent = 'No matching tools or commands.';
      return;
    }

    if (title) title.textContent = query ? 'Matching commands' : 'Jump to a tool or action';

    filtered.forEach((group) => {
      if (!group.items.length) return;
      const groupLabel = document.createElement('li');
      groupLabel.className = 'command-palette-group-label';
      groupLabel.setAttribute('role', 'presentation');
      groupLabel.textContent = group.group;
      list.appendChild(groupLabel);

      group.items.forEach((item) => {
        optionCounter += 1;
        const optionId = `command-option-${optionCounter}`;
        item.id = optionId;
        const li = document.createElement('li');
        li.setAttribute('role', 'presentation');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = optionId;
        btn.className = 'command-palette-item';
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', 'false');
        btn.dataset.commandIndex = String(activeIndex);

        const icon = document.createElement('span');
        icon.className = 'command-palette-item-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.appendChild(makeIcon(item.icon || 'search'));

        const label = document.createElement('span');
        label.className = 'command-palette-item-label';
        label.textContent = item.label;

        const meta = document.createElement('span');
        meta.className = 'command-palette-item-meta';
        meta.textContent = item.meta || '';

        btn.append(icon, label, meta);
        btn.addEventListener('click', () => runCommand(item));
        li.appendChild(btn);
        list.appendChild(li);
      });
    });

    updateActive(false);
  };

  const flatItems = () => filtered.flatMap((group) => group.items);

  const updateActive = (scroll = true) => {
    const items = flatItems();
    activeIndex = items.length ? Math.max(0, Math.min(activeIndex, items.length - 1)) : 0;
    list.querySelectorAll('[role="option"]').forEach((node) => {
      const selected = node.id === items[activeIndex]?.id;
      node.classList.toggle('is-active', selected);
      node.setAttribute('aria-selected', String(selected));
    });
    input.setAttribute('aria-activedescendant', items[activeIndex]?.id || '');
    if (scroll && items[activeIndex]) {
      document.getElementById(items[activeIndex].id)?.scrollIntoView({ block: 'nearest' });
    }
  };

  const filterItems = () => {
    const q = input.value.trim().toLowerCase();
    filtered = groups
      .map((group) => ({ group: group.group, items: group.items.filter((item) => item.label.toLowerCase().includes(q) || (item.meta || '').toLowerCase().includes(q)) }))
      .filter((group) => group.items.length > 0);
    activeIndex = 0;
    renderList();
  };

  const openPalette = () => {
    previousFocus = document.activeElement;
    groups = getCommands();
    filtered = groups;
    activeIndex = 0;
    input.value = '';
    palette.classList.add('is-open');
    palette.setAttribute('aria-hidden', 'false');
    renderList();
    window.setTimeout(() => input.focus(), 20);
  };

  const closePalette = () => {
    if (!isOpen()) return;
    palette.classList.remove('is-open');
    palette.setAttribute('aria-hidden', 'true');
    input.value = '';
    input.removeAttribute('aria-activedescendant');
    const focusable = previousFocus && previousFocus !== document.body && document.contains(previousFocus)
      && typeof previousFocus.focus === 'function';
    const target = focusable ? previousFocus : trigger;
    target.focus();
  };

  // පලකය ඇතුළේ Tab චක්‍රය (focus trap)
  const trapTab = (event) => {
    const focusables = Array.from(palette.querySelectorAll('button, input, [tabindex]:not([tabindex="-1"])'))
      .filter((el) => !el.disabled && el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  trigger.addEventListener('click', openPalette);
  backdrop.addEventListener('click', closePalette);
  closeBtn.addEventListener('click', closePalette);
  input.addEventListener('input', filterItems);

  document.addEventListener('keydown', (event) => {
    const isModifier = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();

    if (isModifier && key === 'k') {
      event.preventDefault();
      if (isOpen()) closePalette();
      else openPalette();
      return;
    }

    if (!isOpen()) return;

    if (event.key === 'Tab') {
      trapTab(event);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closePalette();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      const count = flatItems().length;
      if (count) { activeIndex = (activeIndex + 1) % count; updateActive(); }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const count = flatItems().length;
      if (count) { activeIndex = (activeIndex - 1 + count) % count; updateActive(); }
    } else if (event.key === 'Home' && document.activeElement === input) {
      event.preventDefault();
      activeIndex = 0;
      updateActive();
    } else if (event.key === 'End' && document.activeElement === input) {
      event.preventDefault();
      const count = flatItems().length;
      if (count) { activeIndex = count - 1; updateActive(); }
    } else if (event.key === 'Enter') {
      const selected = flatItems()[activeIndex];
      if (selected) {
        event.preventDefault();
        runCommand(selected);
      }
    }
  });
}

/**
 * පරීක්ෂණ lifecycle registration
 */
function registerTestModules() {
  registerTest('keyboard', { stop: stopKeyboardTest });
  registerTest('mouse', { stop: stopMouseTest });
  registerTest('screen', { stop: stopScreenTest });
  registerTest('camera', { stop: stopCameraTest });
  registerTest('microphone', { stop: stopMicrophoneTest });
  registerTest('speaker', { stop: stopSpeakerTest });
  registerTest('gamepad', { stop: stopGamepadTest });
}

/**
 * ගෝලීය දෝෂ හසුරුවීම
 */
function initErrorHandling() {
  window.addEventListener('error', (event) => {
    console.error('TestKIT error:', event.message);
  });

  window.addEventListener('unhandledrejection', (event) => {
    console.error('TestKIT unhandled promise rejection:', event.reason);
  });
}

/**
 * යෙදුම ආරම්භ කිරීම
 */
function initApp() {
  initErrorHandling();
  initTheme();
  initIcons();
  initTestLifecycle();
  initNavigation();
  initDeviceInfo();
  bindActivityControls();
  renderRecentActivity();
  initCommandPalette();
  initKeyboardTest();
  initMouseTest();
  initScreenTest();
  initCameraTest();
  initMicrophoneTest();
  initSpeakerTest();
  initGamepadTest();
  registerTestModules();
}

// DOM සූදානම් වූ පසු යෙදුම ආරම්භ කරයි
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
