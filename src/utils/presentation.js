import { i18n } from '../i18n/index.js';
import { resolveRelationLabel } from '../services/dataService.js';

export const STATUS_BADGE = {
  now_showing: 'badge-emerald',
  active: 'badge-emerald',
  confirmed: 'badge-emerald',
  coming_soon: 'badge-gold',
  maintenance: 'badge-gold',
  pending: 'badge-gold',
  scheduled: 'badge-cyan',
  ongoing: 'badge-blue',
  completed: 'badge-blue',
  archived: 'badge-neutral',
  inactive: 'badge-neutral',
  closed: 'badge-danger',
  cancelled: 'badge-danger',
};

export const TIER_BADGE = {
  vip: 'badge-accent',
  gold: 'badge-gold',
  silver: 'badge-cyan',
  standard: 'badge-neutral',
};

export const getStatusBadgeClass = (status) => STATUS_BADGE[status] || 'badge-neutral';

export const getTierBadgeClass = (tier) => TIER_BADGE[tier] || 'badge-neutral';

export const getRecordDisplayTitle = (record) => {
  if (!record) return '';
  return (
    record.title ||
    record.name ||
    record.fullName ||
    record.code ||
    `${record.date || ''} ${record.time || ''}`.trim() ||
    record.id
  );
};

export const getOccupancyPercent = (booked = 0, total = 0) => {
  const cap = Number(total || 0);
  if (cap <= 0) return 0;
  return Math.min(100, Math.round((Number(booked || 0) / cap) * 100));
};

export const formatDetailValue = (field, record) => {
  const raw = record?.[field.key];
  if (raw === undefined || raw === null || raw === '') return '—';
  if (field.relation) return resolveRelationLabel(field.relation, raw);
  if (Array.isArray(raw)) return raw.join(', ');
  if (typeof raw === 'boolean') return i18n.translateValue(raw);
  if (field.translateValue) return i18n.translateValue(raw);
  return String(raw);
};

export const formatKpiList = (kpis, currency) => [
  { key: 'films', label: i18n.t('dashboard.kpis.films'), value: kpis.films, meta: kpis.filmsMeta },
  { key: 'salles', label: i18n.t('dashboard.kpis.salles'), value: kpis.salles, meta: kpis.sallesMeta },
  { key: 'seances', label: i18n.t('dashboard.kpis.seances'), value: kpis.seances, meta: kpis.seancesMeta },
  { key: 'clients', label: i18n.t('dashboard.kpis.clients'), value: kpis.clients, meta: kpis.clientsMeta },
  { key: 'reservations', label: i18n.t('dashboard.kpis.reservations'), value: kpis.reservations, meta: kpis.reservationsMeta },
  {
    key: 'revenue',
    label: i18n.t('dashboard.kpis.revenue'),
    value: `${Number(kpis.revenue || 0).toLocaleString('fr-FR')} ${currency}`,
    meta: kpis.revenueMeta,
    accent: true,
  },
  { key: 'occupancy', label: i18n.t('dashboard.kpis.occupancy'), value: `${kpis.occupancy}%`, meta: kpis.occupancyMeta },
  {
    key: 'avgTicket',
    label: i18n.t('dashboard.kpis.avgTicket'),
    value: `${Number(kpis.avgTicket || 0).toLocaleString('fr-FR')} ${currency}`,
    meta: kpis.avgTicketMeta,
  },
];

export const initGlobalShortcuts = () => {
  if (typeof window === 'undefined') return () => {};
  const handler = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      const searchEl = document.querySelector('.search-input');
      if (searchEl) {
        event.preventDefault();
        searchEl.focus();
      }
    }
  };
  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
};

export const getPageNumbers = (currentPage = 1, totalPages = 1) => {
  const safeTotal = Math.max(1, totalPages);
  return Array.from({ length: safeTotal }, (_, idx) => idx + 1);
};
