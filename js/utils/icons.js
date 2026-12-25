/**
 * TestKIT දේශීය අයිකන පහසුකම
 * බාහිර Lucide CDN එක නොතිබුණත් හෝ අසමත් වුවත් අයිකන පෙන්වීම සහතික කරයි
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

// Lucide රටාවට අනුකූල සරල SVG මාර්ග (දේශීය පමණයි)
const ICONS = {
  'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  'camera-off': '<path d="M10.66 6H14.5l2.5 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6.34"/><path d="m2 2 20 20"/><path d="M7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h11"/><path d="M9.5 9.5a3 3 0 0 0 5 5"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  'corner-down-left': '<path d="m9 10-5 5 5 5"/><path d="M20 4v10a4 4 0 0 1-4 4H4"/>',
  cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>',
  'eye-off': '<path d="M10.73 5.08a10.74 10.74 0 0 1 11.2 6.57 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-1.44 2.49"/><path d="M14.08 14.16a3 3 0 0 1-4.24-4.24"/><path d="M17.48 17.5a10.75 10.75 0 0 1-15.42-5.15 1 1 0 0 1 0-.7 10.75 10.75 0 0 1 4.45-5.14"/><path d="m2 2 20 20"/>',
  github: '<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
  'gamepad-2': '<line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.98 3.59c-.01.05-.01.1-.02.15C2.6 9.42 2 14.46 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.41-1.41A2 2 0 0 1 9.83 16h4.34a2 2 0 0 1 1.41.59L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.54-.6-6.58-.68-7.26 0-.05-.01-.1-.02-.15A4 4 0 0 0 17.32 5z"/>',
  'hard-drive': '<line x1="22" x2="2" y1="12" y2="12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" x2="6.01" y1="16" y2="16"/><line x1="10" x2="10.01" y1="16" y2="16"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  keyboard: '<path d="M10 8h.01M17 8h.01M12 12h.01M17 12h.01M7 12h.01M10 16h.01M14 16h.01"/><rect width="20" height="16" x="2" y="4" rx="2"/>',
  'keyboard-off': '<path d="m20 20-7.17-7.17"/><path d="M20 16V6a2 2 0 0 0-2-2H7.17"/><path d="m2 2 20 20"/><path d="M4 6v12a2 2 0 0 0 2 2h12"/><path d="M10 8h.01M10 12h.01M14 12h.01M7 12h.01M14 16h.01"/>',
  'layout-dashboard': '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  menu: '<line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
  monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
  'monitor-smartphone': '<rect width="10" height="14" x="2" y="3" rx="2"/><path d="M22 18h-8a2 2 0 0 0-2 2v2"/><path d="M14 22h8"/><path d="M18 14h.01"/><rect width="6" height="12" x="16" y="6" rx="2"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  mouse: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  'panel-left-close': '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m16 9-3 3 3 3"/>',
  'panel-left-open': '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m13 9 3 3-3 3"/>',
  'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  'shield-check': '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  'trash-2': '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
  'volume-2': '<path d="M11 12a3 3 0 0 0-3-3H5a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h3a3 3 0 0 0 3-3z"/><path d="M14 9a5 5 0 0 1 0 6"/><path d="M17 6a9 9 0 0 1 0 12"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
};

let observer = null;

/**
 * නිශ්චිත නාමයක් සඳහා SVG මූලද්‍රව්‍යයක් සාදයි
 * @param {string} name
 * @param {Element} source
 * @returns {SVGElement|null}
 */
function createIcon(name, source) {
  const markup = ICONS[name];
  if (!markup) return null;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '24');
  svg.setAttribute('height', '24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `lucide lucide-${name}`);
  if (source.classList.length) {
    source.classList.forEach((cls) => svg.classList.add(cls));
  }
  svg.innerHTML = markup;
  return svg;
}

/**
 * තවමත් අයිකන ඇඳ නැති [data-lucide] මූලද්‍රව්‍ය දේශීයව ඇඳීම
 * @param {ParentNode|Element} [root]
 */
export function renderIcons(root = document) {
  if (!root) return;
  const nodes = [];
  if (root.nodeType === 1 && root.matches?.('[data-lucide]')) nodes.push(root);
  if (typeof root.querySelectorAll === 'function') {
    root.querySelectorAll('[data-lucide]').forEach((el) => nodes.push(el));
  }
  nodes.forEach((el) => {
    const name = el.getAttribute('data-lucide');
    const svg = createIcon(name, el);
    if (svg && el.parentNode) el.parentNode.replaceChild(svg, el);
  });
}

/**
 * Lucide CDN එක ප්‍රමාද වූවත් / අසමත් වූවත් දේශීය අයිකන ක්‍රියාත්මක කරයි
 */
export function initIconFallback() {
  const script = document.querySelector('script[src*="lucide"]');
  const fallback = () => {
    if (window.lucide && typeof window.lucide.createIcons === 'function') return;
    renderIcons();
    if (!observer) {
      observer = new MutationObserver((records) => {
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
          observer.disconnect();
          observer = null;
          return;
        }
        const needsRender = records.some((record) => Array.from(record.addedNodes)
          .some((node) => node.nodeType === 1 && (node.matches?.('[data-lucide]') || node.querySelector?.('[data-lucide]'))));
        if (needsRender) renderIcons();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  };

  if (script) {
    script.addEventListener('error', fallback, { once: true });
    script.addEventListener('load', () => {
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        renderIcons();
      } else {
        fallback();
      }
    }, { once: true });
  }
  // පිටත සම්පත කිසිවක් නොපැමිණියොත් කෙටි ප්‍රමාදයකින් පසු දේශීය අයිකන යොදයි
  window.setTimeout(fallback, 1200);
}
