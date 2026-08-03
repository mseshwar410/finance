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
    const d = new Date(dateStr);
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
 * Computes days and weeks elapsed since loan open date
 */
export const getDaysSinceOpen = (openDateStr) => {
  let d = 0;
  if (openDateStr) {
    try {
      const start = new Date(openDateStr);
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      if (!isNaN(start.getTime())) {
        d = Math.max(0, Math.floor((now - start) / (1000 * 60 * 60 * 24)));
      }
    } catch (_) { }
  }
  const w = Math.floor(d / 7);
  // If it's been at least a week, count today as a full day
  if (w >= 1) d += 1;
  // Recalculate weeks after possible addition
  const weeks = Math.floor(d / 7);

  return `${d}D | ${weeks}W`;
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
