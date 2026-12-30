import { listEntities } from '../services/dataService.js';

const ROW_LETTERS = 'ABCDEFGHIJKLMNOP';

/**
 * Génère la grille de sièges d'une salle et calcule les sièges déjà réservés.
 */
export const buildSeatLayout = (seance, salle, excludeReservationId = null) => {
  const rows = Math.max(2, Math.min(10, Number(salle?.rows || 6)));
  const seatsPerRow = Math.max(4, Math.min(12, Number(salle?.seatsPerRow || 8)));

  const reservations = listEntities('reservations').filter(
    (r) =>
      r.seanceId === seance?.id &&
      r.status !== 'cancelled' &&
      r.id !== excludeReservationId
  );

  const occupied = new Set(
    reservations.flatMap((r) => (Array.isArray(r.seats) ? r.seats : []))
  );

  return Array.from({ length: rows }, (_, rowIndex) => {
    const letter = ROW_LETTERS[rowIndex] || `R${rowIndex + 1}`;
    const seats = Array.from({ length: seatsPerRow }, (_, colIndex) => {
      const id = `${letter}${colIndex + 1}`;
      return {
        id,
        row: letter,
        number: colIndex + 1,
        occupied: occupied.has(id),
      };
    });
    return { letter, seats };
  });
};

export const calculateBookingTotal = (seatCount, unitPrice, discountRate = 0) => {
  const base = Number(seatCount || 0) * Number(unitPrice || 0);
  return Math.round(base * (1 - Number(discountRate || 0)) * 100) / 100;
};
