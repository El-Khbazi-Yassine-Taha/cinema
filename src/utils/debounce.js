/**
 * Utilitaire de debouncing (Bonus : Recherche en temps réel avec debouncing).
 */
export const debounce = (fn, delay = 250) => {
  let timer = null;
  const debounced = (...args) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
  debounced.cancel = () => {
    if (timer) clearTimeout(timer);
  };
  return debounced;
};

export const formatCurrency = (amount, currency = 'MAD') => {
  const num = Number(amount || 0);
  return `${num.toLocaleString('fr-FR')} ${currency}`;
};

export const formatDuration = (minutes = 0) => {
  const total = Math.max(0, Number(minutes || 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
};

export const formatDate = (isoDate, lang = 'fr') => {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  const locale = lang === 'ar' ? 'ar-MA' : lang === 'en' ? 'en-US' : 'fr-FR';
  return parsed.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });
};

export const getInitials = (name = '') =>
  String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'CS';
