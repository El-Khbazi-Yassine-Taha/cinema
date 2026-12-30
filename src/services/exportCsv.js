import { i18n } from '../i18n/index.js';
import { resolveRelationLabel } from './dataService.js';

const escapeCsvCell = (value, delimiter) => {
  const str = String(value ?? '').replaceAll('"', '""');
  if (str.includes('"') || str.includes(delimiter) || str.includes('\n') || str.includes('\r')) {
    return `"${str}"`;
  }
  return str;
};

const formatDateShort = (iso) => {
  if (!iso || typeof iso !== 'string') return iso ?? '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return iso;
  return `${match[3]}/${match[2]}/${match[1]}`;
};

export const formatExportCellValue = (column, row) => {
  const raw = row[column.key];
  if (column.relation) return resolveRelationLabel(column.relation, raw, '—');
  if (column.type === 'occupancy') {
    const cap = Number(row.totalSeats || 0);
    const pct = cap > 0 ? Math.round((Number(row.bookedSeats || 0) / cap) * 100) : 0;
    return `${row.bookedSeats ?? 0}/${cap} (${pct}%)`;
  }
  if (Array.isArray(raw)) return raw.join(' - ');
  if (column.key === 'date' || column.key === 'bookingDate' || column.key === 'joinedAt' || column.key === 'birthDate') {
    return formatDateShort(raw);
  }
  if (column.translateValue || typeof raw === 'boolean') return i18n.translateValue(raw);
  if (column.key === 'rating') return `${Number(raw || 0).toFixed(1)}/10`;
  if (column.suffix) return `${Number(raw ?? 0).toLocaleString('fr-FR')} ${column.suffix}`;
  return raw ?? '';
};

export const buildSummaryRow = (columns, rows) =>
  columns.map((col, idx) => {
    if (idx === 0) return `${i18n.t('common.total').toUpperCase()} (${rows.length})`;
    if (['totalPrice', 'price', 'capacity', 'priceSupplement', 'loyaltyPoints'].includes(col.key)) {
      const sum = rows.reduce((acc, r) => acc + Number(r[col.key] || 0), 0);
      return col.suffix ? `${sum.toLocaleString('fr-FR')} ${col.suffix}` : sum;
    }
    if (col.key === 'rating' && rows.length > 0) {
      const avg = rows.reduce((acc, r) => acc + Number(r.rating || 0), 0) / rows.length;
      return `Moy. ${avg.toFixed(1)}/10`;
    }
    if (col.type === 'occupancy') {
      const booked = rows.reduce((acc, r) => acc + Number(r.bookedSeats || 0), 0);
      const total = rows.reduce((acc, r) => acc + Number(r.totalSeats || 0), 0);
      const pct = total > 0 ? Math.round((booked / total) * 100) : 0;
      return `${booked}/${total} (${pct}%)`;
    }
    return '';
  });

/**
 * Export CSV propre et prêt pour Microsoft Excel :
 * - BOM UTF-8 (accents français et texte arabe parfaits)
 * - Séparateur adapté à la locale (';' pour FR/AR, ',' pour EN)
 * - Relations résolues, dates FR, sièges formatés et ligne de totaux
 */
export const exportEntityCsv = (entityKey, columns = [], rows = []) => {
  try {
    const delimiter = i18n.getLanguage() === 'en' ? ',' : ';';
    const headers = columns.map((col) => escapeCsvCell(i18n.t(`fields.${col.key}`), delimiter)).join(delimiter);
    const body = rows.map((row) =>
      columns.map((col) => escapeCsvCell(formatExportCellValue(col, row), delimiter)).join(delimiter)
    );
    const summary = buildSummaryRow(columns, rows)
      .map((val) => escapeCsvCell(val, delimiter))
      .join(delimiter);

    const csvContent = `\uFEFF${[headers, ...body, summary].join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `cinemastar_${entityKey}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  } catch (error) {
    console.error('[exportCsv] Failed:', error);
    return false;
  }
};
