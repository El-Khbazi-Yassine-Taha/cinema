import { auth } from '../services/auth.js';
import {
  createRecord,
  deleteRecord,
  getEntityById,
  resetAllData,
  updateRecord,
} from '../services/dataService.js';
import { exportEntityCsv } from '../services/exportCsv.js';
import { exportRecordPdf } from '../services/exportPdf.js';
import { i18n } from '../i18n/index.js';
import { showToast } from '../utils/domToast.js';

export const getRoleDisplayLabel = (role) =>
  role === 'admin' ? i18n.t('common.roleAdmin') : i18n.t('common.roleUser');

export const getEntityPermissions = (entityKey) => ({
  create: auth.can(entityKey, 'create'),
  read: auth.can(entityKey, 'read'),
  update: auth.can(entityKey, 'update'),
  delete: auth.can(entityKey, 'delete'),
});

const notifyDenied = () => {
  showToast(
    i18n.t('messages.permissionDenied', { role: getRoleDisplayLabel(auth.getRole()) }),
    'error'
  );
};

export const submitEntitySave = (entityKey, values, editingRecord = null) => {
  const singular = i18n.t(`entities.${entityKey}.singular`);
  try {
    if (editingRecord) {
      const updated = updateRecord(entityKey, editingRecord.id, values);
      showToast(i18n.t('messages.updated', { entity: singular }), 'success');
      return { ok: true, record: updated };
    }
    const created = createRecord(entityKey, values);
    showToast(i18n.t('messages.created', { entity: singular }), 'success');
    return { ok: true, record: created };
  } catch (error) {
    if (error?.message === 'PERMISSION_DENIED') notifyDenied();
    else showToast(i18n.t('messages.notFound'), 'error');
    return { ok: false, error };
  }
};

export const submitEntityDelete = (entityKey, recordId) => {
  const singular = i18n.t(`entities.${entityKey}.singular`);
  try {
    deleteRecord(entityKey, recordId);
    showToast(i18n.t('messages.deleted', { entity: singular }), 'success');
    return { ok: true };
  } catch (error) {
    if (error?.message === 'PERMISSION_DENIED') notifyDenied();
    else showToast(i18n.t('messages.notFound'), 'error');
    return { ok: false, error };
  }
};

export const triggerCsvExport = (entityKey, columns, rows) => {
  const ok = exportEntityCsv(entityKey, columns, rows);
  if (ok) {
    showToast(i18n.t('messages.csvExported'), 'info');
  } else {
    showToast(i18n.t('messages.exportFailed'), 'error');
  }
  return ok;
};

export const triggerPdfExport = (entityKey, config, record) => {
  const ok = exportRecordPdf(entityKey, config, record);
  if (ok) {
    showToast(i18n.t('messages.pdfExported'), 'info');
  } else {
    showToast(i18n.t('messages.exportFailed'), 'error');
  }
  return ok;
};

export const triggerDataReset = async () => {
  try {
    await resetAllData();
    showToast(i18n.t('messages.resetSuccess'), 'success');
    return { ok: true };
  } catch (error) {
    if (error?.message === 'PERMISSION_DENIED') notifyDenied();
    else showToast(i18n.t('messages.resetFailed'), 'error');
    return { ok: false, error };
  }
};

export const getSeatContextForRecord = (entityKey, record) => {
  if (!record) return null;
  if (entityKey === 'seances') {
    return {
      seance: record,
      salle: getEntityById('salles', record.salleId),
      selected: [],
      excludeId: null,
    };
  }
  if (entityKey === 'reservations') {
    const seance = getEntityById('seances', record.seanceId);
    const salle = seance ? getEntityById('salles', seance.salleId) : null;
    return {
      seance,
      salle,
      selected: Array.isArray(record.seats) ? record.seats : [],
      excludeId: record.id,
    };
  }
  return null;
};

export const buildReservationTicketSummary = (record) => {
  if (!record) return null;
  const seance = getEntityById('seances', record.seanceId);
  const film = seance ? getEntityById('films', seance.filmId) : null;
  const salle = seance ? getEntityById('salles', seance.salleId) : null;
  const client = getEntityById('clients', record.clientId);
  return {
    code: record.code,
    filmTitle: film?.title || '—',
    salleName: salle?.name || '—',
    screenType: salle?.screenType || '',
    date: seance?.date || record.bookingDate || '—',
    time: seance?.time || '—',
    format: seance?.format || '',
    clientName: client?.fullName || '—',
    seats: Array.isArray(record.seats) ? record.seats : [],
    totalPrice: record.totalPrice,
    status: record.status,
    paymentMethod: record.paymentMethod,
  };
};
