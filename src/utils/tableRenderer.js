import { i18n } from '../i18n/index.js';
import { resolveRelationLabel } from '../services/dataService.js';
import { getOccupancyPercent, getStatusBadgeClass, getTierBadgeClass } from './presentation.js';

/**
 * Transforme chaque cellule de tableau en descripteur pur JS
 * afin de garder EntityList.jsx minimaliste (~30% React).
 */
export const describeTableCell = (col, row) => {
  const value = row[col.key];

  if (col.relation) {
    return { kind: 'text', text: resolveRelationLabel(col.relation, value), mono: false };
  }
  if (col.type === 'occupancy') {
    return {
      kind: 'occupancy',
      pct: getOccupancyPercent(row.bookedSeats, row.totalSeats),
      booked: Number(row.bookedSeats || 0),
      total: Number(row.totalSeats || 0),
    };
  }
  if (col.type === 'seats') {
    return {
      kind: 'text',
      text: Array.isArray(value) ? value.join(', ') : String(value ?? '—'),
      mono: true,
    };
  }
  if (col.badge === 'status') {
    return {
      kind: 'badge',
      text: i18n.translateValue(value),
      className: getStatusBadgeClass(value),
    };
  }
  if (col.badge === 'tier') {
    return {
      kind: 'badge',
      text: i18n.translateValue(value),
      className: getTierBadgeClass(value),
    };
  }
  if (col.badge === 'accent') {
    return { kind: 'badge', text: String(value ?? '—'), className: 'badge-accent' };
  }
  if (col.badge === 'rating') {
    return { kind: 'rating', text: Number(value || 0).toFixed(1) };
  }
  if (col.badge === 'neutral') {
    return {
      kind: 'badge',
      text: col.translateValue ? i18n.translateValue(value) : String(value ?? '—'),
      className: 'badge-neutral',
    };
  }
  if (col.suffix) {
    return {
      kind: 'text',
      text: `${Number(value ?? 0).toLocaleString('fr-FR')} ${col.suffix}`,
      numeric: true,
    };
  }
  const isMonoKey = col.key === 'code' || col.key === 'date' || col.key === 'time' || col.key === 'number';
  return {
    kind: 'text',
    text: col.translateValue ? i18n.translateValue(value) : String(value ?? '—'),
    mono: isMonoKey,
  };
};

export const getVisiblePageItems = (currentPage = 1, totalPages = 1) => {
  const safeTotal = Math.max(1, totalPages);
  if (safeTotal <= 7) {
    return Array.from({ length: safeTotal }, (_, i) => i + 1);
  }
  const pages = new Set([1, safeTotal, currentPage, currentPage - 1, currentPage + 1]);
  return [...pages].filter((p) => p >= 1 && p <= safeTotal).sort((a, b) => a - b);
};

export const hasActiveTableFilters = (rawSearch = '', filters = {}) =>
  Boolean(rawSearch.trim()) ||
  Object.values(filters).some((val) => val !== undefined && val !== '' && val !== 'all');
