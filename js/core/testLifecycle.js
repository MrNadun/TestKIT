/**
 * TestKIT පරීක්ෂණ ජීවනචක්‍ර කළමනාකරණය
 * පිටු මාරුවේදී සහ තැබ් සැඟවීමේදී පරීක්ෂණ ආරක්ෂිතව නවත්වයි
 */
const registry = new Map();

/**
 * පරීක්ෂණයක් lifecycle පද්ධතියට ලියාපදිංචි කිරීම
 * @param {string} route
 * @param {{ stop?: (context?: {reason?: string}) => void }} handlers
 */
export function registerTest(route, handlers) {
  if (!route || !handlers) return;
  registry.set(route, handlers);
}

/**
 * එක් පරීක්ෂණයක් නවත්වීම
 * @param {string} route
 * @param {{reason?: string}} context
 */
export function stopTest(route, context = {}) {
  const handlers = registry.get(route);
  if (handlers && typeof handlers.stop === 'function') {
    try {
      handlers.stop(context);
    } catch (error) {
      console.error('Test stop failed:', route, error);
    }
  }
}

/**
 * දී ඇති පිටුව හැර අනෙකුත් පරීක්ෂණ නවත්වීම
 * @param {string|null} activeRoute
 * @param {{reason?: string}} context
 */
export function stopAllTests(activeRoute = null, context = {}) {
  registry.forEach((handlers, route) => {
    if (activeRoute && route === activeRoute) return;
    if (handlers && typeof handlers.stop === 'function') {
      try {
        handlers.stop(context);
      } catch (error) {
        console.error('Test stop failed:', route, error);
      }
    }
  });
}

/**
 * lifecycle listeners සම්බන්ධ කිරීම
 */
export function initTestLifecycle() {
  // පිටුවෙන් ඉවත් වන විට සියලු සම්පත් මුදාහරියි
  window.addEventListener('beforeunload', () => {
    stopAllTests(null, { reason: 'beforeunload' });
  });

  // iOS Safari වැනි බ්‍රව්සරවල beforeunload නොක්‍රියාත්මක විය හැකි බැවින් pagehide ද භාවිතා කරයි
  window.addEventListener('pagehide', () => {
    stopAllTests(null, { reason: 'beforeunload' });
  });

  // තැබ් එක සැඟවූ විට කැමරා/මයික් වැනි සම්පත් නවත්වයි
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopAllTests(null, { reason: 'hidden' });
    }
  });

  // යෙදුමෙන් පිටු මාරු වූ විට අනෙකුත් පරීක්ෂණ නවත්වයි
  document.addEventListener('testkit:navigate', (event) => {
    const target = event?.detail?.page || null;
    stopAllTests(target, { reason: 'navigate' });
  });
}
