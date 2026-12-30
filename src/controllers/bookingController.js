import { createRecord, getEntityById, listEntities } from '../services/dataService.js';
import { calculateBookingTotal } from '../utils/seatMap.js';

export const TEXT = {
  en: { film: '1. Choose a film', time: '2. Choose a showtime', seats: '3. Choose your seats', confirm: 'Book my seats', done: 'Booking confirmed:', full: 'No more places for this showtime.', empty: 'No films available.', error: 'The booking could not be saved.' },
  fr: { film: '1. Choisissez un film', time: '2. Choisissez une séance', seats: '3. Choisissez vos places', confirm: 'Réserver mes places', done: 'Réservation confirmée :', full: 'Plus de places pour cette séance.', empty: 'Aucun film disponible.', error: 'La réservation a échoué.' },
  ar: { film: '1. اختر فيلما', time: '2. اختر موعد العرض', seats: '3. اختر مقاعدك', confirm: 'احجز مقاعدي', done: 'تم تأكيد الحجز:', full: 'لا توجد أماكن لهذا العرض.', empty: 'لا توجد أفلام متاحة.', error: 'تعذر حفظ الحجز.' },
};

const placesLeft = (s) => Number(s.totalSeats || 60) - Number(s.bookedSeats || 0);

export const getShowtimes = (filmId) =>
  listEntities('seances')
    .filter((s) => s.filmId === filmId && !['cancelled', 'completed'].includes(s.status) && placesLeft(s) > 0)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

export const getFilms = () =>
  listEntities('films').filter((f) => f.status === 'now_showing' && getShowtimes(f.id).length > 0);

export const getRoom = (seance) => getEntityById('salles', seance.salleId);

export const canAdd = (seance, seats) => seats.length <= placesLeft(seance);

export const getTotal = (seance, seats) => calculateBookingTotal(seats.length, seance.price);

export const bookSeats = (seance, seats, session) => {
  const client = listEntities('clients').find((c) => c.email === session.email);
  return createRecord('reservations', {
    seanceId: seance.id,
    clientId: client?.id || '',
    seats,
    notes: `Online booking: ${session.email}`,
  });
};