import { useEffect, useMemo, useRef, useState } from 'react';
import { debounce } from '../utils/debounce.js';
import { runQueryPipeline } from '../utils/queryEngine.js';

/**
 * Hook léger qui délègue le debouncing, filtrage, tri et pagination
 * aux modules JS purs (debounce.js + queryEngine.js).
 */
export const useEntityTable = (records, config) => {
  const [rawSearch, setRawSearch] = useState('');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});
  const [sortKey, setSortKey] = useState(config.columns[0]?.key || '');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const debouncedApplyRef = useRef(
    debounce((value) => {
      setSearch(value);
      setPage(1);
    }, 240)
  );

  useEffect(() => () => debouncedApplyRef.current.cancel(), []);

  const handleSearchChange = (value) => {
    setRawSearch(value);
    debouncedApplyRef.current(value);
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    debouncedApplyRef.current.cancel();
    setRawSearch('');
    setSearch('');
    setFilters({});
    setPage(1);
  };

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  const handlePageSizeChange = (size) => {
    setPageSize(Number(size));
    setPage(1);
  };

  const queryResult = useMemo(
    () =>
      runQueryPipeline(records, {
        search,
        searchFields: config.searchFields,
        columns: config.columns,
        filters,
        sortKey,
        sortDir,
        page,
        pageSize,
      }),
    [records, search, config, filters, sortKey, sortDir, page, pageSize]
  );

  return {
    rawSearch,
    filters,
    sortKey,
    sortDir,
    page: queryResult.page,
    pageSize,
    ...queryResult,
    handleSearchChange,
    handleFilterChange,
    clearFilters,
    toggleSort,
    setPage,
    handlePageSizeChange,
  };
};
