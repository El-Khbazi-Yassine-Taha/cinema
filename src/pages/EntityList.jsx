import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ENTITY_CONFIGS } from '../data/entityConfigs.js';
import { listEntities } from '../services/dataService.js';
import {
  getEntityPermissions,
  submitEntityDelete,
  submitEntitySave,
  triggerCsvExport,
} from '../controllers/crudController.js';
import { useEntityTable } from '../hooks/useEntityTable.js';
import { i18n, t } from '../i18n/index.js';
import { getRecordDisplayTitle } from '../utils/presentation.js';
import { describeTableCell, getVisiblePageItems, hasActiveTableFilters } from '../utils/tableRenderer.js';
import EntityFormModal from '../components/EntityFormModal.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import Icon from '../components/Icon.jsx';

function TableCell({ col, row }) {
  const cell = describeTableCell(col, row);
  if (cell.kind === 'occupancy') {
    return (
      <div className="progress-mini" title={`${cell.booked}/${cell.total}`}>
        <div className="progress-track"><div className="progress-fill" style={{ width: `${cell.pct}%` }} /></div>
        <span className="mono">{cell.pct}%</span>
      </div>
    );
  }
  if (cell.kind === 'badge') return <span className={`badge ${cell.className}`}>{cell.text}</span>;
  if (cell.kind === 'rating') return <span className="badge badge-gold tabular">★ {cell.text}</span>;
  return <span className={cell.mono ? 'mono' : cell.numeric ? 'tabular' : undefined}>{cell.text}</span>;
}

export default function EntityList({ dataVersion }) {
  const { entity } = useParams();
  const config = ENTITY_CONFIGS[entity];

  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [deletingRecord, setDeletingRecord] = useState(null);

  const records = useMemo(() => {
    void dataVersion;
    return config ? listEntities(config.key) : [];
  }, [config, dataVersion]);

  const table = useEntityTable(records, config || ENTITY_CONFIGS.films);

  if (!config) return <Navigate to="/dashboard" replace />;

  const perms = getEntityPermissions(config.key);
  const filtersActive = hasActiveTableFilters(table.rawSearch, table.filters);

  const handleSave = (values) => {
    if (submitEntitySave(config.key, values, editingRecord).ok) {
      setFormOpen(false);
      setEditingRecord(null);
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingRecord) return;
    submitEntityDelete(config.key, deletingRecord.id);
    setDeletingRecord(null);
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">{t(`entities.${config.key}.plural`)}</h1>
          <p className="page-subtitle">{t(`entities.${config.key}.subtitle`)}</p>
        </div>

        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={() => triggerCsvExport(config.key, config.columns, table.allFiltered)}>
            <Icon name="download" size={14} />
            {t('common.exportCsv')}
          </button>
          <button type="button" className="btn btn-primary" disabled={!perms.create} title={!perms.create ? t('common.adminOnly') : t(`entities.${config.key}.addTitle`)} onClick={() => { setEditingRecord(null); setFormOpen(true); }}>
            <Icon name={perms.create ? 'plus' : 'lock'} size={14} />
            {t('common.create')}
          </button>
        </div>
      </header>

      <section className="card">
        <div className="toolbar">
          <div className="toolbar-group">
            <div className="search-box">
              <Icon name="search" size={14} className="search-icon" />
              <input type="search" className="search-input" placeholder={t('common.search')} value={table.rawSearch} onChange={(e) => table.handleSearchChange(e.target.value)} aria-label={t('common.search')} />
            </div>

            {config.filters.map((filter) => (
              <select key={filter.key} className="filter-select" value={table.filters[filter.key] || 'all'} onChange={(e) => table.handleFilterChange(filter.key, e.target.value)} aria-label={t(`fields.${filter.key}`)}>
                <option value="all">{t(`fields.${filter.key}`)}: {t('common.all')}</option>
                {filter.options.map((opt) => (
                  <option key={opt} value={opt}>{filter.translate ? i18n.translateValue(opt) : opt}</option>
                ))}
              </select>
            ))}

            {filtersActive && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={table.clearFilters}>{t('common.clearFilters')}</button>
            )}
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {t('common.perPage')}
            <select className="filter-select" style={{ minWidth: 68 }} value={table.pageSize} onChange={(e) => table.handlePageSizeChange(e.target.value)}>
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
            </select>
          </label>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                {config.columns.map((col) => {
                  const active = table.sortKey === col.key;
                  return (
                    <th key={col.key}>
                      <button type="button" className="th-sort" onClick={() => table.toggleSort(col.key)} aria-label={active && table.sortDir === 'asc' ? t('common.sortDesc') : t('common.sortAsc')}>
                        <span>{t(`fields.${col.key}`)}</span>
                        <span style={{ opacity: active ? 1 : 0.35, fontSize: '0.65rem' }}>{active ? (table.sortDir === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </button>
                    </th>
                  );
                })}
                <th style={{ textAlign: 'end' }}>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {table.items.map((row) => (
                <tr key={row.id}>
                  {config.columns.map((col) => (
                    <td key={col.key} className={col.primary ? 'cell-primary' : ''}>
                      {col.primary ? (
                        <Link to={`/entities/${config.key}/${row.id}`}><TableCell col={col} row={row} /></Link>
                      ) : (
                        <TableCell col={col} row={row} />
                      )}
                    </td>
                  ))}
                  <td style={{ textAlign: 'end' }}>
                    <div className="row-actions">
                      <Link to={`/entities/${config.key}/${row.id}`} className="btn btn-secondary btn-icon btn-sm" title={t('common.view')} aria-label={t('common.view')}>
                        <Icon name="eye" size={14} />
                      </Link>
                      <button type="button" className="btn btn-secondary btn-icon btn-sm" disabled={!perms.update} title={perms.update ? t('common.edit') : t('common.adminOnly')} aria-label={t('common.edit')} onClick={() => { setEditingRecord(row); setFormOpen(true); }}>
                        <Icon name="edit" size={14} />
                      </button>
                      <button type="button" className="btn btn-danger btn-icon btn-sm" disabled={!perms.delete} title={perms.delete ? t('common.delete') : t('common.adminOnly')} aria-label={t('common.delete')} onClick={() => setDeletingRecord(row)}>
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {table.items.length === 0 && (
                <tr><td colSpan={config.columns.length + 1} className="empty-state">{t('common.noResults')}</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination-bar">
          <span className="tabular">
            {t('common.showing')} <strong>{table.startIndex}–{table.endIndex}</strong> {t('common.of')} <strong>{table.totalItems}</strong>
          </span>
          <div className="pagination-controls">
            <button type="button" className="page-btn" disabled={table.page <= 1} onClick={() => table.setPage(table.page - 1)} aria-label="Previous page">‹</button>
            {getVisiblePageItems(table.page, table.totalPages).map((p) => (
              <button key={p} type="button" className={`page-btn${p === table.page ? ' active' : ''}`} onClick={() => table.setPage(p)} aria-current={p === table.page ? 'page' : undefined}>{p}</button>
            ))}
            <button type="button" className="page-btn" disabled={table.page >= table.totalPages} onClick={() => table.setPage(table.page + 1)} aria-label="Next page">›</button>
          </div>
        </div>
      </section>

      <EntityFormModal key={`${config.key}-${editingRecord?.id || 'new'}-${formOpen ? 'open' : 'closed'}`} open={formOpen} config={config} record={editingRecord} onClose={() => { setFormOpen(false); setEditingRecord(null); }} onSave={handleSave} />
      <ConfirmModal open={Boolean(deletingRecord)} title={t('messages.confirmDeleteTitle')} message={t('messages.confirmDeleteText', { name: getRecordDisplayTitle(deletingRecord) })} confirmLabel={t('common.delete')} onConfirm={handleConfirmDelete} onCancel={() => setDeletingRecord(null)} />
    </div>
  );
}
