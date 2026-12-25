/**
 * TestKIT නාවිගේෂන් කළමනාකරණය
 * පිටු මාරුව, පැති තීරුව, බ්‍රෙඩ්ක්‍රම් සහ මොබයිල් drawer
 */
import { setCurrentPage } from './state.js';
import { renderIcons } from '../utils/icons.js';

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  keyboard: 'Keyboard Test',
  mouse: 'Mouse Test',
  screen: 'Screen Test',
  camera: 'Camera Test',
  microphone: 'Microphone Test',
  speaker: 'Speaker Test',
  gamepad: 'Gamepad Test',
  'system-info': 'System Information',
  settings: 'Settings'
};

const ROUTES = Object.keys(PAGE_TITLES);

let mobileMenuButton = null;
let sidebarElement = null;
let backdropElement = null;

/**
 * hash අගයෙන් පිටු නම ලබාගැනීම
 * @returns {string}
 */
function getRouteFromHash() {
  const hash = window.location.hash.replace('#', '').trim().toLowerCase();
  if (ROUTES.includes(hash)) {
    return hash;
  }
  return 'dashboard';
}

/**
 * පිටු මාතෘකාව ලබාගැනීම
 * @param {string} pageId
 * @returns {string}
 */
function getPageTitle(pageId) {
  return PAGE_TITLES[pageId] || 'Dashboard';
}

/**
 * මොබයිල් පැති තීරුවේ ප්‍රවේශ්‍යතා තත්වය තිර ප්‍රමාණයට අනුව යාවත්කාල කිරීම
 */
function syncSidebarA11y() {
  if (!sidebarElement) return;
  const isMobile = window.innerWidth <= 720;
  const closedDrawer = isMobile && !sidebarElement.classList.contains('is-open');
  if (closedDrawer) {
    sidebarElement.setAttribute('aria-hidden', 'true');
    sidebarElement.inert = true;
  } else {
    sidebarElement.removeAttribute('aria-hidden');
    sidebarElement.inert = false;
  }
}

/**
 * මොබයිල් පැති තීරුව වසා දැමීම
 * @param {{restoreFocus?: boolean}} options
 */
export function closeMobileSidebar(options = {}) {
  if (!sidebarElement || !backdropElement || !mobileMenuButton) return;
  const wasOpen = sidebarElement.classList.contains('is-open');

  sidebarElement.classList.remove('is-open');
  backdropElement.classList.remove('is-visible');
  mobileMenuButton.setAttribute('aria-expanded', 'false');
  mobileMenuButton.setAttribute('aria-label', 'Open navigation');
  document.body.style.overflow = '';
  syncSidebarA11y();
  if (wasOpen && options.restoreFocus) mobileMenuButton.focus();
}

/**
 * මොබයිල් පැති තීරුව විවෘත කිරීම
 */
export function openMobileSidebar() {
  if (!sidebarElement || !backdropElement || !mobileMenuButton) return;

  sidebarElement.classList.add('is-open');
  backdropElement.classList.add('is-visible');
  mobileMenuButton.setAttribute('aria-expanded', 'true');
  mobileMenuButton.setAttribute('aria-label', 'Close navigation');
  document.body.style.overflow = 'hidden';
  syncSidebarA11y();
  sidebarElement.querySelector('.nav-item')?.focus();
}

/**
 * මොබයිල් පැති තීරුව ටොගල් කිරීම
 */
function toggleMobileSidebar() {
  if (!sidebarElement) return;
  const isOpen = sidebarElement.classList.contains('is-open');
  if (isOpen) {
    closeMobileSidebar({ restoreFocus: true });
  } else {
    openMobileSidebar();
  }
}

/**
 * ඩෙස්ක්ටොප් පැති තීරුව හැකිළීම/දිග හැරීම
 */
function toggleSidebarCollapse() {
  const app = document.getElementById('app');
  const collapseBtn = document.getElementById('sidebar-collapse-btn');
  if (!app || !collapseBtn) return;

  const isCollapsed = app.classList.toggle('sidebar-collapsed');
  collapseBtn.setAttribute('aria-expanded', String(!isCollapsed));
  collapseBtn.setAttribute('aria-label', isCollapsed ? 'Expand sidebar' : 'Collapse sidebar');

  // අයිකනය යාවත්කාල කිරීම
  const iconName = isCollapsed ? 'panel-left-open' : 'panel-left-close';
  collapseBtn.innerHTML = `<i data-lucide="${iconName}" aria-hidden="true"></i>`;
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
  } else {
    renderIcons(collapseBtn);
  }

  // කැමැත්ත සුරැකීම
  try {
    localStorage.setItem('testkit-sidebar-collapsed', String(isCollapsed));
  } catch (error) {
    // සුරැකීම අසාර්ථක වුවත් ක්‍රියාකාරිත්වයට බලපෑමක් නැත
  }
}

/**
 * සුරැකූ පැති තීරු තත්වය යෙදීම
 */
function restoreSidebarState() {
  const app = document.getElementById('app');
  const collapseBtn = document.getElementById('sidebar-collapse-btn');
  if (!app || !collapseBtn) return;

  let collapsed = false;
  try {
    collapsed = localStorage.getItem('testkit-sidebar-collapsed') === 'true';
  } catch (error) {
    collapsed = false;
  }

  if (collapsed) {
    app.classList.add('sidebar-collapsed');
    collapseBtn.setAttribute('aria-expanded', 'false');
    collapseBtn.setAttribute('aria-label', 'Expand sidebar');
    collapseBtn.innerHTML = '<i data-lucide="panel-left-open" aria-hidden="true"></i>';
    renderIcons(collapseBtn);
  }
}

/**
 * සක්‍රීය නාවිගේෂන් අයිතමය සලකුණු කිරීම
 * @param {string} pageId
 */
function updateActiveNav(pageId) {
  const navItems = document.querySelectorAll('.nav-item[data-route]');
  navItems.forEach((item) => {
    const isActive = item.dataset.route === pageId;
    item.classList.toggle('is-active', isActive);
    if (isActive) {
      item.setAttribute('aria-current', 'page');
    } else {
      item.removeAttribute('aria-current');
    }
  });
}

/**
 * පිටු මාතෘකාව සහ බ්‍රෙඩ්ක්‍රම් යාවත්කාල කිරීම
 * @param {string} pageId
 */
function updateHeader(pageId) {
  const title = getPageTitle(pageId);
  const titleElement = document.getElementById('page-title');
  const breadcrumbElement = document.getElementById('breadcrumb-current');

  if (titleElement) {
    titleElement.textContent = title;
  }
  if (breadcrumbElement) {
    breadcrumbElement.textContent = title;
  }

  document.title = `${title} — TestKIT`;
}

/**
 * පෙන්විය යුතු පිටුව පෙන්වීම
 * @param {string} pageId
 */
function showPage(pageId) {
  const pages = document.querySelectorAll('.page[data-page]');
  let found = false;

  pages.forEach((page) => {
    const isMatch = page.dataset.page === pageId;
    page.classList.toggle('is-active', isMatch);
    if (isMatch) found = true;
  });

  // නොදන්නා පිටුවක් නම් dashboard පෙන්වයි
  if (!found) {
    const fallback = document.getElementById('page-dashboard');
    if (fallback) {
      fallback.classList.add('is-active');
    }
  }
}

/**
 * පිටුවට සංචාලනය කිරීම
 * @param {string} pageId
 * @param {{updateHash?: boolean}} options
 */
export function navigateTo(pageId, options = {}) {
  const { updateHash = true } = options;
  const target = ROUTES.includes(pageId) ? pageId : 'dashboard';

  showPage(target);
  updateActiveNav(target);
  updateHeader(target);
  setCurrentPage(target);
  closeMobileSidebar();

  // පිටු මාරුව ගැන අනෙකුත් මොඩියුල දැනුවත් කිරීම
  document.dispatchEvent(new CustomEvent('testkit:navigate', { detail: { page: target } }));

  if (updateHash) {
    const nextHash = `#${target}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }

  // පිටුවේ ඉහළට ස්ක්‍රෝල් කිරීම
  const main = document.getElementById('main-content');
  if (main) {
    main.scrollTop = 0;
  }
  window.scrollTo({ top: 0, behavior: 'auto' });
}

/**
 * hash වෙනස්වීම් වලට සවන් දීම
 */
function handleHashChange() {
  const pageId = getRouteFromHash();
  navigateTo(pageId, { updateHash: false });
}

/**
 * නාවිගේෂන් සබැඳි සඳහා click listener එක බැඳීම
 */
function bindNavigationLinks() {
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-route]');
    if (!trigger) return;

    // නව ටැබ් එකක විවෘත කිරීමේ අභිප්‍රාය ඇති නම් නොසලකා හරියි
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const route = trigger.getAttribute('data-route');
    if (!route || !ROUTES.includes(route)) return;

    event.preventDefault();
    navigateTo(route, { updateHash: true });
  });
}

/**
 * මොබයිල් මෙනු පාලක බැඳීම
 */
function bindMobileMenu() {
  mobileMenuButton = document.getElementById('mobile-menu-btn');
  sidebarElement = document.getElementById('app-sidebar') || document.getElementById('sidebar');
  backdropElement = document.getElementById('sidebar-backdrop');

  if (mobileMenuButton) {
    mobileMenuButton.addEventListener('click', toggleMobileSidebar);
  }

  if (backdropElement) {
    backdropElement.addEventListener('click', () => closeMobileSidebar({ restoreFocus: true }));
  }

  // Escape යතුරෙන් drawer එක වසයි (විධාන පලකය විවෘත නම් එයට ඉඩ දෙයි)
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sidebarElement && sidebarElement.classList.contains('is-open')) {
      if (document.getElementById('command-palette')?.classList.contains('is-open')) return;
      closeMobileSidebar({ restoreFocus: true });
    }
  });

  // තිර ප්‍රමාණය වෙනස් වූ විට drawer සහ ප්‍රවේශ්‍යතා තත්වය යාවත්කාල කරයි
  const handleViewportChange = () => {
    if (window.innerWidth > 720) {
      closeMobileSidebar();
    } else {
      syncSidebarA11y();
    }
  };
  window.addEventListener('resize', handleViewportChange);
  const mobileQuery = window.matchMedia('(max-width: 720px)');
  if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', handleViewportChange);
  else if (mobileQuery.addListener) mobileQuery.addListener(handleViewportChange);
}

/**
 * පැති තීරු හැකිළීමේ බොත්තම බැඳීම
 */
function bindSidebarCollapse() {
  const collapseBtn = document.getElementById('sidebar-collapse-btn');
  if (collapseBtn) {
    collapseBtn.addEventListener('click', toggleSidebarCollapse);
  }
}

/**
 * නාවිගේෂන් පද්ධතිය ආරම්භ කිරීම
 */
export function initNavigation() {
  restoreSidebarState();
  bindMobileMenu();
  syncSidebarA11y();
  bindSidebarCollapse();
  bindNavigationLinks();
  window.addEventListener('hashchange', handleHashChange);

  // ආරම්භක පිටුව තීරණය කිරීම
  const initialRoute = getRouteFromHash();
  if (!window.location.hash) {
    // hash නොමැති විට dashboard ලෙස සකසයි
    window.history.replaceState(null, '', '#dashboard');
  }
  navigateTo(initialRoute, { updateHash: false });
}
