import { getEntityById, listEntities } from '../services/dataService.js';
import { validateEntityForm, validateField } from '../utils/validators.js';

export const buildInitialFormValues = (config, record = null) =>
  config.fields.reduce((acc, field) => {
    if (record && record[field.key] !== undefined) {
      acc[field.key] = record[field.key];
    } else if (field.type === 'seats') {
      acc[field.key] = [];
    } else if (field.type === 'checkbox') {
      acc[field.key] = Boolean(field.defaultValue);
    } else if (field.type === 'relation') {
      const first = listEntities(field.relation)[0];
      acc[field.key] = first?.id || '';
    } else {
      acc[field.key] = field.defaultValue ?? '';
    }
    return acc;
  }, {});

export const applyFormFieldChange = (config, prevValues, field, nextVal) => {
  const updated = { ...prevValues, [field.key]: nextVal };

  if (config.key === 'reservations' && field.key === 'seanceId') {
    const seance = getEntityById('seances', nextVal);
    if (seance) updated.unitPrice = seance.price;
    updated.seats = [];
  }

  if (config.key === 'seances' && field.key === 'salleId') {
    const salle = getEntityById('salles', nextVal);
    if (salle) updated.totalSeats = salle.capacity;
  }

  if (config.key === 'salles' && (field.key === 'rows' || field.key === 'seatsPerRow')) {
    const rows = Number(updated.rows || 0);
    const cols = Number(updated.seatsPerRow || 0);
    if (rows > 0 && cols > 0) updated.capacity = rows * cols;
  }

  return {
    values: updated,
    error: validateField(field, nextVal) || undefined,
  };
};

export const validateFormBeforeSubmit = (config, values) => {
  const errors = validateEntityForm(config.fields, values);
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const getReservationLiveTotal = (values) => {
  const seatCount = Array.isArray(values?.seats) ? values.seats.length : 0;
  const unitPrice = Number(values?.unitPrice || 0);
  const client = values?.clientId ? getEntityById('clients', values.clientId) : null;
  const discountMap = { standard: 0, silver: 0.05, gold: 0.1, vip: 0.15 };
  const discountRate = discountMap[client?.membership] ?? 0;
  const subtotal = seatCount * unitPrice;
  const total = Math.round(subtotal * (1 - discountRate) * 100) / 100;
  return { seatCount, unitPrice, subtotal, discountRate, total };
};

export const resolveFormSeatContext = (configKey, seanceId) => {
  if (configKey !== 'reservations' || !seanceId) {
    return { seance: null, salle: null };
  }
  const seance = getEntityById('seances', seanceId);
  const salle = seance ? getEntityById('salles', seance.salleId) : null;
  return { seance, salle };
};

export const getComputedRoomCapacity = (values) =>
  Math.max(0, Number(values?.rows || 0) * Number(values?.seatsPerRow || 0));
