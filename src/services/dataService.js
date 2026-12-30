import { createEntity } from '../models/index.js';
import { storage } from './storage.js';
import { auth } from './auth.js';

export const ENTITY_KEYS = ['films', 'salles', 'seances', 'clients', 'reservations'];

const listeners = new Set();

const notifyChange = (entityKey = '*') => {
  listeners.forEach((fn) => fn(entityKey));
};

export const subscribeData = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/**
 * Chargement hybride JSON via fetch() (async/await + Promises + try/catch).
 * Stocke dans localStorage pour persistance CRUD complète et support hors ligne.
 */
export const fetchSeedCollection = async (entityKey, { allowFallback = true } = {}) => {
  try {
    const response = await fetch(`/data/${entityKey}.json`, { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} while loading ${entityKey}.json`);
    }
    const payload = await response.json();
    return Array.isArray(payload) ? payload : [];
  } catch (error) {
    if (!allowFallback) throw error;
    console.warn(`[dataService] Offline fallback for "${entityKey}":`, error.message);
    return storage.getAll(entityKey);
  }
};

export const ensureDataInitialized = async () => {
  const missing = ENTITY_KEYS.filter((key) => !storage.hasCollection(key));
  if (missing.length === 0) return false;

  const loadedPairs = await Promise.all(
    missing.map(async (key) => [key, await fetchSeedCollection(key)])
  );

  loadedPairs.forEach(([key, records]) => {
    const normalized = records.map((item) => createEntity(key, item).toJSON());
    storage.saveAll(key, normalized);
  });

  notifyChange('*');
  return true;
};

export const resetAllData = async () => {
  if (!auth.can('system', 'reset')) {
    throw new Error('PERMISSION_DENIED');
  }

  const loadedPairs = await Promise.all(
    ENTITY_KEYS.map(async (key) => [key, await fetchSeedCollection(key, { allowFallback: false })])
  );

  loadedPairs.forEach(([key, records]) => {
    const normalized = records.map((item) => createEntity(key, item).toJSON());
    storage.saveAll(key, normalized);
  });

  notifyChange('*');
  return true;
};

export const listEntities = (entityKey) => storage.getAll(entityKey);

export const getEntityById = (entityKey, id) => storage.getById(entityKey, id);

export const getAllCollections = () =>
  ENTITY_KEYS.reduce((acc, key) => {
    acc[key] = storage.getAll(key);
    return acc;
  }, {});

export const getEntityCounts = () =>
  ENTITY_KEYS.reduce((acc, key) => {
    acc[key] = storage.getAll(key).length;
    return acc;
  }, {});

/**
 * Recalcule précisément les places occupées d'une séance à partir des réservations actives.
 */
const syncSeanceSeatCount = (seanceId, delta = null) => {
  if (!seanceId) return;
  const seances = storage.getAll('seances');
  const target = seances.find((s) => s.id === seanceId);
  if (!target) return;

  const reservations = storage.getAll('reservations');
  const activeBooked = reservations
    .filter((r) => r.seanceId === seanceId && r.status !== 'cancelled')
    .reduce((sum, r) => sum + Number(r.seatCount || 0), 0);

  const nextBooked =
    typeof delta === 'number'
      ? Math.max(activeBooked, Number(target.bookedSeats || 0) + delta)
      : activeBooked;

  const clamped = Math.max(0, Math.min(Number(target.totalSeats || 60), nextBooked));

  const updatedSeances = seances.map((s) =>
    s.id === seanceId ? { ...s, bookedSeats: clamped } : s
  );
  storage.saveAll('seances', updatedSeances);
};

export const createRecord = (entityKey, payload = {}) => {
  if (!auth.can(entityKey, 'create')) {
    throw new Error('PERMISSION_DENIED');
  }

  const enriched = { ...payload };
  if (entityKey === 'seances' && enriched.salleId && !enriched.totalSeats) {
    const salle = storage.getById('salles', enriched.salleId);
    if (salle) enriched.totalSeats = salle.capacity;
  }
  if (entityKey === 'reservations' && enriched.seanceId) {
    const seance = storage.getById('seances', enriched.seanceId);
    if (seance) enriched.unitPrice = Number(enriched.unitPrice || seance.price);
  }
  if (entityKey === 'salles') {
    enriched.capacity = Math.max(1, Number(enriched.rows || 6) * Number(enriched.seatsPerRow || 8));
  }

  const instance = createEntity(entityKey, enriched);
  if (entityKey === 'reservations') {
    const client = storage.getById('clients', instance.clientId);
    const discountMap = { standard: 0, silver: 0.05, gold: 0.1, vip: 0.15 };
    const rate = discountMap[client?.membership] ?? 0;
    const rawTotal = instance.seatCount * instance.unitPrice;
    instance.totalPrice = Math.round(rawTotal * (1 - rate) * 100) / 100;
  }

  const current = storage.getAll(entityKey);
  storage.saveAll(entityKey, [instance.toJSON(), ...current]);

  if (entityKey === 'reservations') {
    if (instance.status !== 'cancelled') {
      syncSeanceSeatCount(instance.seanceId, instance.seatCount);
      if (instance.clientId) {
        const clients = storage.getAll('clients').map((c) =>
          c.id === instance.clientId
            ? { ...c, loyaltyPoints: Number(c.loyaltyPoints || 0) + Math.round(instance.totalPrice / 5) }
            : c
        );
        storage.saveAll('clients', clients);
      }
    }
  }

  notifyChange(entityKey);
  return instance.toJSON();
};

export const updateRecord = (entityKey, id, payload = {}) => {
  if (!auth.can(entityKey, 'update')) {
    throw new Error('PERMISSION_DENIED');
  }

  const current = storage.getAll(entityKey);
  const existing = current.find((item) => item.id === id);
  if (!existing) throw new Error('NOT_FOUND');

  const merged = { ...existing, ...payload, id, createdAt: existing.createdAt };
  if (entityKey === 'salles') {
    merged.capacity = Math.max(1, Number(merged.rows || 6) * Number(merged.seatsPerRow || 8));
  }

  const instance = createEntity(entityKey, merged).touch();
  if (entityKey === 'reservations') {
    const seance = storage.getById('seances', instance.seanceId);
    const unitPrice = payload.unitPrice ?? seance?.price ?? instance.unitPrice;
    const client = storage.getById('clients', instance.clientId);
    const discountMap = { standard: 0, silver: 0.05, gold: 0.1, vip: 0.15 };
    const rate = discountMap[client?.membership] ?? 0;
    instance.unitPrice = Number(unitPrice);
    instance.seatCount = instance.seats.length;
    instance.totalPrice = Math.round(instance.seatCount * instance.unitPrice * (1 - rate) * 100) / 100;
  }

  storage.saveAll(
    entityKey,
    current.map((item) => (item.id === id ? instance.toJSON() : item))
  );

  if (entityKey === 'reservations') {
    const prevActive = existing.status !== 'cancelled' ? Number(existing.seatCount || 0) : 0;
    const nextActive = instance.status !== 'cancelled' ? Number(instance.seatCount || 0) : 0;
    if (existing.seanceId !== instance.seanceId) {
      syncSeanceSeatCount(existing.seanceId, -prevActive);
      syncSeanceSeatCount(instance.seanceId, nextActive);
    } else if (prevActive !== nextActive) {
      syncSeanceSeatCount(instance.seanceId, nextActive - prevActive);
    }
  }

  notifyChange(entityKey);
  return instance.toJSON();
};

export const deleteRecord = (entityKey, id) => {
  if (!auth.can(entityKey, 'delete')) {
    throw new Error('PERMISSION_DENIED');
  }
  const current = storage.getAll(entityKey);
  const target = current.find((item) => item.id === id);
  if (!target) throw new Error('NOT_FOUND');

  storage.saveAll(
    entityKey,
    current.filter((item) => item.id !== id)
  );

  if (entityKey === 'reservations' && target.status !== 'cancelled') {
    syncSeanceSeatCount(target.seanceId, -Number(target.seatCount || 0));
  }

  notifyChange(entityKey);
  return true;
};

export const resolveRelationLabel = (entityKey, id, fallback = '—') => {
  if (!id) return fallback;
  const item = storage.getById(entityKey, id);
  if (!item) return id;
  if (entityKey === 'films') return item.title;
  if (entityKey === 'salles') return item.name;
  if (entityKey === 'clients') return item.fullName;
  if (entityKey === 'seances') {
    const film = storage.getById('films', item.filmId);
    return `${film?.title || item.filmId} · ${item.date} ${item.time}`;
  }
  return item.code || item.id;
};

export const getRelatedRecords = (entityKey, record) => {
  if (!record) return null;
  const all = getAllCollections();

  if (entityKey === 'films') {
    return { targetEntity: 'seances', items: all.seances.filter((s) => s.filmId === record.id) };
  }
  if (entityKey === 'salles') {
    return { targetEntity: 'seances', items: all.seances.filter((s) => s.salleId === record.id) };
  }
  if (entityKey === 'seances') {
    return { targetEntity: 'reservations', items: all.reservations.filter((r) => r.seanceId === record.id) };
  }
  if (entityKey === 'clients') {
    return { targetEntity: 'reservations', items: all.reservations.filter((r) => r.clientId === record.id) };
  }
  return null;
};
