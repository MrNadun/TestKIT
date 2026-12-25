/**
 * TestKIT උපාංග තොරතුරු උපයෝගිතා
 * බ්‍රව්සර API හරහා ලබාගත හැකි තොරතුරු පෙන්වීම
 */

/**
 * ආරක්ෂිතව අගයක් ලබාගෙන පෙළක් ලෙස ආපසු දීම
 * @param {() => any} getter
 * @param {string} fallback
 * @returns {string}
 */
function safeGet(getter, fallback = 'Not available') {
  try {
    const value = getter();
    if (value === null || value === undefined || value === '') {
      return fallback;
    }
    return String(value);
  } catch (error) {
    return fallback;
  }
}

/**
 * බ්‍රව්සර නම අනුමාන කිරීම
 * @returns {string}
 */
function detectBrowser() {
  const ua = navigator.userAgent || '';
  let name = 'Unknown browser';

  if (ua.includes('Edg/')) {
    name = 'Microsoft Edge';
  } else if (ua.includes('OPR/') || ua.includes('Opera')) {
    name = 'Opera';
  } else if (ua.includes('Chrome/') && !ua.includes('Edg/')) {
    name = 'Google Chrome';
  } else if (ua.includes('Firefox/')) {
    name = 'Mozilla Firefox';
  } else if (ua.includes('Safari/') && !ua.includes('Chrome/')) {
    name = 'Safari';
  }

  const versionMatch = ua.match(/(Edg|OPR|Chrome|Firefox|Version)\/([\d.]+)/);
  const version = versionMatch ? versionMatch[2] : '';
  return version ? `${name} ${version.split('.')[0]}` : name;
}

/**
 * මෙහෙයුම් පද්ධතිය අනුමාන කිරීම
 * @returns {string}
 */
function detectPlatform() {
  const nav = navigator;
  const ua = nav.userAgent || '';

  // නවීන API තිබේ නම් එය භාවිතා කරයි
  if (nav.userAgentData && nav.userAgentData.platform) {
    return nav.userAgentData.platform;
  }

  if (ua.includes('Windows')) return 'Windows';
  if (ua.includes('Mac OS X') || ua.includes('Macintosh')) return 'macOS';
  if (ua.includes('Android')) return 'Android';
  if (ua.includes('iPhone') || ua.includes('iPad')) return 'iOS';
  if (ua.includes('Linux')) return 'Linux';

  return nav.platform || 'Unknown platform';
}

/**
 * තිර තොරතුරු ලබාගැනීම
 * @returns {string}
 */
function getScreenInfo() {
  const width = window.screen?.width;
  const height = window.screen?.height;
  if (!width || !height) return 'Not available';
  return `${width} × ${height} px`;
}

/**
 * viewport තොරතුරු ලබාගැනීම
 * @returns {string}
 */
function getViewportInfo() {
  return `${window.innerWidth} × ${window.innerHeight} px`;
}

/**
 * මතකය ලබාගැනීම (සීමිත බ්‍රව්සර් වල පමණි)
 * @returns {string}
 */
function getMemoryInfo() {
  const memory = navigator.deviceMemory;
  if (!memory) return 'Not reported';
  return `~${memory} GB`;
}

/**
 * CPU ත්‍රෙඩ් ගණන ලබාගැනීම
 * @returns {string}
 */
function getCpuInfo() {
  const cores = navigator.hardwareConcurrency;
  if (!cores) return 'Not reported';
  return `${cores} logical cores`;
}

/**
 * ස්පර්ශ සහය තිබේදැයි පරීක්ෂා කිරීම
 * @returns {string}
 */
function getTouchInfo() {
  const points = navigator.maxTouchPoints || 0;
  if (points > 0) {
    return `Supported (${points} points)`;
  }
  return 'Not detected';
}

/**
 * සබැඳුම් තොරතුරු ලබාගැනීම
 * @returns {string}
 */
function getConnectionInfo() {
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!connection) return 'Not reported';
  const type = connection.effectiveType ? connection.effectiveType.toUpperCase() : 'Unknown';
  const downlink = connection.downlink ? `, ~${connection.downlink} Mbps` : '';
  return `${type}${downlink}`;
}

/**
 * වර්ණ ගැඹුර ලබාගැනීම
 * @returns {string}
 */
function getColorDepth() {
  const depth = window.screen?.colorDepth;
  if (!depth) return 'Not available';
  return `${depth}-bit`;
}

/**
 * pixel ratio ලබාගැනීම
 * @returns {string}
 */
function getPixelRatio() {
  const ratio = window.devicePixelRatio;
  if (!ratio) return 'Not available';
  return `${ratio.toFixed(2)}x`;
}

/**
 * භාෂාව ලබාගැනීම
 * @returns {string}
 */
function getLanguage() {
  const lang = navigator.language;
  if (!lang) return 'Not available';
  return lang;
}

/**
 * සබැඳි තත්වය ලබාගැනීම
 * @returns {string}
 */
function getOnlineStatus() {
  return navigator.onLine ? 'Online' : 'Offline';
}

/**
 * cookie තත්වය ලබාගැනීම
 * @returns {string}
 */
function getCookieStatus() {
  return navigator.cookieEnabled ? 'Enabled' : 'Disabled';
}

/**
 * පාඨය සකස් කිරීම
 * @param {string} id
 * @param {string} value
 */
function setText(id, value) {
  const element = document.getElementById(id);
  if (element) {
    element.textContent = value;
  }
}

/**
 * ඩෑෂ්බෝර්ඩ් උපාංග සාරාංශය යාවත්කාල කිරීම
 */
function renderDashboardSummary() {
  setText('device-platform', detectPlatform());
  setText('device-browser', detectBrowser());
  setText('device-screen', getScreenInfo());
  setText('device-viewport', getViewportInfo());
  setText('device-cpu', getCpuInfo());
  setText('device-memory', getMemoryInfo());
  setText('device-touch', getTouchInfo());
  setText('device-connection', getConnectionInfo());
  setText('device-status-text', 'Browser data available');

  const pill = document.getElementById('device-status-pill');
  if (pill) {
    pill.classList.remove('status-pill-neutral');
    pill.classList.add('status-pill-success');
  }
}

/**
 * පද්ධති තොරතුරු පිටුව යාවත්කාල කිරීම
 */
function renderSystemInfo() {
  setText('info-platform', detectPlatform());
  setText('info-browser', detectBrowser());
  setText('info-user-agent', safeGet(() => navigator.userAgent, 'Not available'));
  setText('info-screen', getScreenInfo());
  setText('info-viewport', getViewportInfo());
  setText('info-color-depth', getColorDepth());
  setText('info-pixel-ratio', getPixelRatio());
  setText('info-cpu', getCpuInfo());
  setText('info-memory', getMemoryInfo());
  setText('info-touch', getTouchInfo());
  setText('info-online', getOnlineStatus());
  setText('info-cookies', getCookieStatus());
  setText('info-language', getLanguage());
  setText('info-connection', getConnectionInfo());
}

/**
 * තිර පරීක්ෂණ පිටුවේ කුඩා තොරතුරු යාවත්කාල කිරීම
 */
function renderScreenTestMeta() {
  setText('screen-test-display', getScreenInfo());
}

/**
 * gamepad API සහය පරීක්ෂා කිරීම
 */
function renderGamepadSupport() {
  const supported = 'getGamepads' in navigator;
  setText('gamepad-support', supported ? 'Supported by this browser' : 'Not supported by this browser');
}

/**
 * සියලු උපාංග තොරතුරු යාවත්කාල කිරීම
 */
export function renderDeviceInfo() {
  renderDashboardSummary();
  renderSystemInfo();
  renderScreenTestMeta();
  renderGamepadSupport();
}

/**
 * viewport වෙනස්වීමේදී යාවත්කාල විය යුතු අගයන්
 */
function renderDynamicInfo() {
  setText('device-viewport', getViewportInfo());
  setText('info-viewport', getViewportInfo());
  setText('info-online', getOnlineStatus());
}

/**
 * උපාංග තොරතුරු මොඩියුලය ආරම්භ කිරීම
 */
export function initDeviceInfo() {
  renderDeviceInfo();

  // viewport ප්‍රමාණය වෙනස් වන විට යාවත්කාල කරයි
  window.addEventListener('resize', () => {
    renderDynamicInfo();
  });

  // සබැඳි තත්වය වෙනස් වන විට යාවත්කාල කරයි
  window.addEventListener('online', renderDynamicInfo);
  window.addEventListener('offline', renderDynamicInfo);
}
