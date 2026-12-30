import { resolveRelationLabel } from '../services/dataService.js';

const getComparableValue = (row, column) => {
  const raw = row[column.key];
  if (column.relation) {
    return resolveRelationLabel(column.relation, raw, '').toLowerCase();
  }
  if (column.type === 'number' || typeof raw === 'number') {
    return Number(raw ?? 0);
  }
  if (Array.isArray(raw)) {
    return raw.length;
  }
  if (typeof raw === 'boolean') {
    return raw ? 1 : 0;
  }
  return String(raw ?? '').toLowerCase();
};

/**
 * Pipeline pur JavaScript : recherche (search), filtrage multiple (filter),
 * tri (sort) et pagination (10, 25 ou 50 éléments/page).
 */
export const runQueryPipeline = (
  records = [],
  {
    search = '',
    searchFields = [],
    columns = [],
    filters = {},
    sortKey = '',
    sortDir = 'asc',
    page = 1,
    pageSize = 10,
  } = {}
) => {
  const term = String(search ?? '').trim().toLowerCase();

  // 1. Filtrage par critères (au moins 2 filtres par entité)
  let result = records.filter((row) =>
    Object.entries(filters).every(([key, expected]) => {
      if (expected === '' || expected === 'all' || expected === undefined) return true;
      return String(row[key]) === String(expected);
    })
  );

  // 2. Recherche en temps réel
  if (term) {
    result = result.filter((row) =>
      searchFields.some((key) => {
        const col = columns.find((c) => c.key === key);
        const val = col?.relation
          ? resolveRelationLabel(col.relation, row[key], '')
          : Array.isArray(row[key])
            ? row[key].join(' ')
            : String(row[key] ?? '');
        return val.toLowerCase().includes(term);
      })
    );
  }

  // 3. Tri ascendant / descendant
  if (sortKey) {
    const col = columns.find((c) => c.key === sortKey) || { key: sortKey };
    result = [...result].sort((a, b) => {
      const va = getComparableValue(a, col);
      const vb = getComparableValue(b, col);
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }

  // 4. Pagination
  const totalItems = result.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  const items = result.slice(start, start + pageSize);

  return {
    allFiltered: result,
    items,
    totalItems,
    totalPages,
    page: safePage,
    pageSize,
    startIndex: totalItems === 0 ? 0 : start + 1,
    endIndex: Math.min(start + pageSize, totalItems),
  };
};
