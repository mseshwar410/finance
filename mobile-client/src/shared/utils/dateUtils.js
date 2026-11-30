/**
 * Returns today's date in YYYY-MM-DD format using the device's LOCAL timezone.
 * Using new Date().toISOString() gives UTC date which can be off by a day
 * for users in UTC+5:30 (IST) after midnight local time.
 */
export const getLocalDateString = (date = new Date()) => {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Formats a date string into DD/MM/YYYY
 */
export const formatDateFull = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const str = String(dateStr).trim();
    const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      const [, y, m, d] = isoMatch;
      return `${d}/${m}/${y}`;
    }
    const d = new Date(str);
    if (isNaN(d.getTime())) return String(dateStr);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch (_) {
    return String(dateStr);
  }
};

/**
 * Formats currency to INR (e.g. ₹2,000)
 */
export const formatCurrency = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

/**
 * Computes elapsed duration since loan open date.
 * For Tamil: uses suffixes 'நா' (days), 'வா' (weeks), and 'வ' (years).
 * For English: uses suffixes 'D' (days), 'W' (weeks), and 'Y' (years).
 * Values are separated by a vertical bar '|', omitting units that are zero.
 */
export const getDaysSinceOpen = (openDateStr, lang = 'ta') => {
  const language = typeof lang === 'string' && (lang === 'en' || lang === 'ta') ? lang : 'ta';
  if (!openDateStr) return '—';

  let d = 0;
  try {
    const str = String(openDateStr).trim();
    const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    let start;
    if (isoMatch) {
      const [, y, m, day] = isoMatch;
      start = new Date(Number(y), Number(m) - 1, Number(day));
    } else {
      start = new Date(str);
    }
    if (!isNaN(start.getTime())) {
      start.setHours(0, 0, 0, 0);
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      d = Math.max(0, Math.floor((now - start) / (1000 * 60 * 60 * 24)));
    } else {
      return '—';
    }
  } catch (_) {
    return '—';
  }

  const w = Math.floor(d / 7);
  let totalDays = d;
  if (w >= 1) totalDays += 1;
  const weeks = Math.floor(totalDays / 7);
  const years = Math.floor(totalDays / 365);

  const isTamil = language === 'ta';
  const daySuffix = isTamil ? 'நா' : 'D';
  const weekSuffix = isTamil ? 'வா' : 'W';
  const yearSuffix = isTamil ? 'வ' : 'Y';

  const parts = [];
  if (totalDays > 0 || (weeks === 0 && years === 0)) {
    parts.push(`${totalDays}${daySuffix}`);
  }
  if (weeks > 0) {
    parts.push(`${weeks}${weekSuffix}`);
  }
  if (years > 0) {
    parts.push(`${years}${yearSuffix}`);
  }

  return parts.length > 0 ? parts.join(' | ') : `0${daySuffix}`;
};

/**
 * Returns current week days (Sun to Sat) matching web MobileCollectionCard.jsx
 */
export const getCurrentWeekDays = () => {
  const labels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayDayOfWeek = today.getDay(); // 0 = Sun

  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - todayDayOfWeek + i);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    days.push({
      dayLabel: labels[i],
      date: dateStr,
      isToday: dateStr === todayStr,
      isFuture: d > today,
    });
  }
  return days;
};
