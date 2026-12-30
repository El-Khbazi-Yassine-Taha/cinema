import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ENTITY_CONFIGS } from '../data/entityConfigs.js';
import { getEntityById, getRelatedRecords, resolveRelationLabel } from '../services/dataService.js';
import {
  buildReservationTicketSummary,
  getEntityPermissions,
  getSeatContextForRecord,
  submitEntityDelete,
  submitEntitySave,
  triggerPdfExport,
} from '../controllers/crudController.js';
import { i18n, t } from '../i18n/index.js';
import { formatDetailValue, getRecordDisplayTitle, getStatusBadgeClass } from '../utils/presentation.js';
import EntityFormModal from '../components/EntityFormModal.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import SeatPicker from '../components/SeatPicker.jsx';
import Icon from '../components/Icon.jsx';

export default function EntityDetail({ dataVersion }) {
  const { entity, id } = useParams();
  const navigate = useNavigate();
  const config = ENTITY_CONFIGS[entity];

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const record = useMemo(() => {
    void dataVersion;
    return config ? getEntityById(config.key, id) : null;
  }, [config, id, dataVersion]);

  const related = useMemo(() => {
    void dataVersion;
    return record && config ? getRelatedRecords(config.key, record) : null;
  }, [config, record, dataVersion]);

  const seatContext = useMemo(() => {
    void dataVersion;
    return config && record ? getSeatContextForRecord(config.key, record) : null;
  }, [config, record, dataVersion]);

  const ticket = useMemo(
    () => (config?.key === 'reservations' && record ? buildReservationTicketSummary(record) : null),
    [config, record]
  );

  if (!config) return <Navigate to="/dashboard" replace />;

  if (!record) {
    return (
      <section className="card">
        <div className="empty-state">
          <p>{t('messages.notFound')}</p>
          <Link to={`/entities/${config.key}`} className="btn btn-primary btn-sm">{t('common.back')}</Link>
        </div>
      </section>
    );
  }

  const perms = getEntityPermissions(config.key);
  const singular = t(`entities.${config.key}.singular`);
  const displayTitle = getRecordDisplayTitle(record);

  const handleSave = (values) => {
    if (submitEntitySave(config.key, values, record).ok) setEditOpen(false);
  };

  const handleDelete = () => {
    if (submitEntityDelete(config.key, record.id).ok) navigate(`/entities/${config.key}`);
  };

  return (
    <div>
      {ticket ? (
        <section className="ticket-stub" aria-label={singular}>
          <div className="ticket-main">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <span className="ticket-code">{ticket.code}</span>
              <span className={`badge ${getStatusBadgeClass(ticket.status)}`}>{i18n.translateValue(ticket.status)}</span>
            </div>
            <h1 className="ticket-film">{ticket.filmTitle}</h1>
            <div className="ticket-meta-row">
              <div><span className="ticket-meta-label">{t('fields.salleId')}</span><strong>{ticket.salleName}</strong></div>
              <div><span className="ticket-meta-label">{t('fields.date')}</span><strong className="mono">{ticket.date} · {ticket.time}</strong></div>
              <div><span className="ticket-meta-label">{t('fields.clientId')}</span><strong>{ticket.clientName}</strong></div>
              <div><span className="ticket-meta-label">{t('fields.seats')}</span><strong className="mono">{ticket.seats.join(', ')}</strong></div>
            </div>
          </div>
          <div className="ticket-stub-side">
            <span className="ticket-meta-label">{t('fields.totalPrice')}</span>
            <span className="ticket-total">{Number(ticket.totalPrice || 0).toLocaleString('fr-FR')} {t('common.currency')}</span>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>{i18n.translateValue(ticket.paymentMethod)}</span>
          </div>
        </section>
      ) : (
        <section className="detail-header" style={record.accentColor ? { borderInlineStartColor: record.accentColor } : undefined}>
          <div>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>{singular.toUpperCase()} / {record.id}</span>
            <h1 className="page-title" style={{ marginTop: 4 }}>{displayTitle}</h1>
          </div>
        </section>
      )}

      <div className="header-actions" style={{ marginBottom: 16 }}>
        <Link to={`/entities/${config.key}`} className="btn btn-secondary">
          <Icon name="back" size={14} className="icon-rtl-flip" />
          {t('common.back')}
        </Link>
        <button type="button" className="btn btn-secondary" onClick={() => triggerPdfExport(config.key, config, record)}>
          <Icon name="pdf" size={14} />
          {t('common.exportPdf')}
        </button>
        <button type="button" className="btn btn-primary" disabled={!perms.update} title={!perms.update ? t('common.adminOnly') : t('common.edit')} onClick={() => setEditOpen(true)}>
          <Icon name="edit" size={14} />
          {t('common.edit')}
        </button>
        <button type="button" className="btn btn-danger" disabled={!perms.delete} title={!perms.delete ? t('common.adminOnly') : t('common.delete')} onClick={() => setDeleteOpen(true)}>
          <Icon name="trash" size={14} />
          {t('common.delete')}
        </button>
      </div>

      <section className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <h2 className="card-title">{t('common.view')} — {singular}</h2>
          <span className="mono" style={{ color: 'var(--text-muted)' }}>{record.id}</span>
        </div>
        <div className="detail-ledger">
          {config.fields.filter((f) => f.type !== 'color').map((field) => (
            <div key={field.key} className={`detail-row${field.fullWidth ? ' wide' : ''}`}>
              <div className="detail-key">{t(`fields.${field.key}`)}</div>
              <div className="detail-val">{formatDetailValue(field, record)}</div>
            </div>
          ))}
        </div>
      </section>

      {seatContext?.seance && seatContext?.salle && (
        <section className="card" style={{ marginBottom: 16 }}>
          <div className="card-header">
            <h3 className="card-title">{t('messages.seatMapTitle')}</h3>
            <span className="badge badge-neutral">{seatContext.salle.name}</span>
          </div>
          <div className="card-body">
            <SeatPicker seance={seatContext.seance} salle={seatContext.salle} selectedSeats={seatContext.selected} excludeId={seatContext.excludeId} readOnly />
          </div>
        </section>
      )}

      {related && related.items.length > 0 && (
        <section className="card">
          <div className="card-header">
            <h3 className="card-title">{t('messages.relatedRecords')} — {t(`entities.${related.targetEntity}.plural`)} ({related.items.length})</h3>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('fields.id')}</th>
                  <th>{t(`entities.${related.targetEntity}.singular`)}</th>
                  <th>{t('fields.status')}</th>
                  <th style={{ textAlign: 'end' }}>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {related.items.map((item) => (
                  <tr key={item.id}>
                    <td className="mono">{item.id}</td>
                    <td className="cell-primary">{item.code || `${resolveRelationLabel('films', item.filmId)} · ${item.date} ${item.time}`}</td>
                    <td><span className={`badge ${getStatusBadgeClass(item.status)}`}>{i18n.translateValue(item.status)}</span></td>
                    <td style={{ textAlign: 'end' }}>
                      <Link to={`/entities/${related.targetEntity}/${item.id}`} className="btn btn-secondary btn-sm">{t('common.view')}</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <EntityFormModal key={`${config.key}-${record.id}-${editOpen ? 'open' : 'closed'}`} open={editOpen} config={config} record={record} onClose={() => setEditOpen(false)} onSave={handleSave} />
      <ConfirmModal open={deleteOpen} title={t('messages.confirmDeleteTitle')} message={t('messages.confirmDeleteText', { name: displayTitle })} confirmLabel={t('common.delete')} onConfirm={handleDelete} onCancel={() => setDeleteOpen(false)} />
    </div>
  );
}
