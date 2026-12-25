/**
 * TestKIT දේශීය ගබඩා උපයෝගිතා
 * පරීක්ෂණ ක්‍රියාකාරකම් බ්‍රව්සරයේ පමණක් සුරැකීම
 */

const ACTIVITY_KEY = 'testkit-recent-activity';
const MAX_ITEMS = 8;

/**
 * localStorage වලින් ක්‍රියාකාරකම් කියවීම
 * @returns {Array}
 */
export function getRecentActivity() {
  try {
    const raw = localStorage.getItem(ACTIVITY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

/**
 * ක්‍රියාකාරකම් අයිතමයක් එකතු කිරීම
 * @param {{type: string, label: string, detail: string}} item
 */
export function addRecentActivity(item) {
  try {
    const list = getRecentActivity();
    list.unshift({
      type: item.type,
      label: item.label,
      detail: item.detail,
      time: new Date().toISOString()
    });
    const trimmed = list.slice(0, MAX_ITEMS);
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify(trimmed));
  } catch (error) {
    // සුරැකීම අසාර්ථක වුවත් යෙදුම ක්‍රියාත්මක වේ
  }
}

/**
 * ක්‍රියාකාරකම් ඉතිහාසය මකා දැමීම
 */
export function clearRecentActivity() {
  try {
    localStorage.removeItem(ACTIVITY_KEY);
  } catch (error) {
    // මකා දැමීම අසාර්ථක වුවත් නතර නොවේ
  }
}

/**
 * වේලාව කියවිය හැකි ආකාරයට පෙන්වීම
 * @param {string} isoString
 * @returns {string}
 */
export function formatActivityTime(isoString) {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (error) {
    return '';
  }
}
