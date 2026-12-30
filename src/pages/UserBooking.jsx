import TicketView from '../components/TicketView.jsx';
import { createTicket } from '../controllers/ticket.js';
import { useState } from 'react';
import CinemaRoom from '../cinema/CinemaRoom.jsx';
import { TEXT, bookSeats, canAdd, getFilms, getRoom, getShowtimes, getTotal } from '../controllers/bookingController.js';
import { i18n, LANGUAGES, t } from '../i18n/index.js';
import { auth } from '../services/auth.js';
import { LABELS } from '../cinema/cinemaViewer.js';

export default function UserBooking({ session, lang }) {
  const [filmId, setFilmId] = useState(null);
  const [seance, setSeance] = useState(null);
  const [seats, setSeats] = useState([]);
  const [message, setMessage] = useState(''); const [ticket, setTicket] = useState(null);
  const text = TEXT[lang] || TEXT.en;
  const films = getFilms();

  const chooseFilm = (id) => { setFilmId(id); setSeance(null); setSeats([]); setMessage(''); };
  const chooseTime = (item) => { setSeance(item); setSeats([]); setMessage(''); };
  const changeSeats = (next) => {
    const allowed = next.length < seats.length || canAdd(seance, next);
    setMessage(allowed ? '' : text.full);
    if (allowed) setSeats(next);
  };
  const confirm = () => {
    try {
      const booking = bookSeats(seance, seats, session); setTicket(createTicket({ lang, film: films.find((f) => f.id === filmId)?.title, date: seance.date, time: seance.time, room: getRoom(seance)?.name, seats: booking.seats, total: booking.totalPrice + " " + t("common.currency"), code: booking.code }));
      setMessage(`${text.done} ${booking.code} (${booking.seats.join(', ')})`);
      setSeats([]);
    } catch {
      setMessage(text.error);
    }
  };
  const choice = (active) => `btn ${active ? 'btn-primary' : 'btn-secondary'}`;
  const row = { display: 'flex', flexWrap: 'wrap', gap: 8 };

  return (
    <main style={{ maxWidth: 1000, margin: '0 auto', padding: 16 }}>
      <header style={{ ...row, justifyContent: 'space-between' }}>
        <h1>{t('appName')}</h1>
        <div style={row}>
          {LANGUAGES.map((item) => (
            <button key={item.code} type="button" className={choice(lang === item.code)} onClick={() => i18n.setLanguage(item.code)}>{item.label}</button>
          ))}
          <button type="button" className="btn btn-danger" onClick={() => auth.logout()}>{t('common.logout')}</button>
        </div>
      </header>

      <h2>{films.length ? text.film : text.empty}</h2>
      <div style={row}>
        {films.map((film) => (
          <button key={film.id} type="button" className={choice(film.id === filmId)} onClick={() => chooseFilm(film.id)}>{film.title}</button>
        ))}
      </div>

      {filmId && (
        <>
          <h2>{text.time}</h2>
          <div style={row}>
            {getShowtimes(filmId).map((item) => (
              <button key={item.id} type="button" className={choice(item.id === seance?.id)} onClick={() => chooseTime(item)}>
                {item.date} · {item.time} · {item.price} {t('common.currency')}
              </button>
            ))}
          </div>
        </>
      )}

            {seance && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', flexDirection: 'column', background: '#000', color: '#fff' }}>
          <div style={{ ...row, justifyContent: 'space-between', padding: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => chooseTime(null)}>{(LABELS[lang] || LABELS.en).back}</button>
            <strong>{films.find((f) => f.id === filmId)?.title} · {seance.date} · {seance.time}</strong>
            <button type="button" className="btn btn-secondary" onClick={() => document.documentElement.requestFullscreen?.()}>{(LABELS[lang] || LABELS.en).full}</button>
          </div>
          <CinemaRoom key={seance.id} lang={lang} title={films.find((f) => f.id === filmId)?.title} seance={seance} salle={getRoom(seance)} selectedSeats={seats} onChange={changeSeats} />
          <div style={{ ...row, justifyContent: 'center', alignItems: 'center', padding: 8 }}>
            <button type="button" className="btn btn-primary" disabled={!seats.length} onClick={confirm}>
              {text.confirm} · {getTotal(seance, seats)} {t('common.currency')}
            </button>
            <span role="status">{message}</span>
          </div>
        </div>
      )}
      <p role="status">{message}</p>{ticket && <TicketView image={ticket} lang={lang} onClose={() => { setTicket(null); chooseTime(null); }} />}
    </main>
  );
}
