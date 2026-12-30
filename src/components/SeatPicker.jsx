import { useMemo } from 'react';
import { t } from '../i18n/index.js';
import { buildSeatLayout } from '../utils/seatMap.js';
import { auth } from '../services/auth.js';
import CinemaRoom from '../cinema/CinemaRoom.jsx';

export default function SeatPicker({ seance, salle, selectedSeats = [], onChange, excludeId = null, readOnly = false }) {
  const layout = useMemo(
    () => buildSeatLayout(seance, salle, excludeId),
    [seance, salle, excludeId]
  );

  const toggleSeat = (seatId) => {
      if (auth.getRole() === 'user') {
    return <CinemaRoom {...{ seance, salle, selectedSeats, onChange, excludeId, readOnly }} />;
  }
    if (readOnly || !onChange) return;
    const exists = selectedSeats.includes(seatId);
    const next = exists
      ? selectedSeats.filter((s) => s !== seatId)
      : [...selectedSeats, seatId].sort();
    onChange(next);
  };

  return (
    <div className="seat-picker">
      <div className="cinema-screen">{t('common.screen')}</div>
      <div className="seat-rows">
        {layout.map((row) => (
          <div className="seat-row" key={row.letter}>
            <span className="seat-row-label">{row.letter}</span>
            {row.seats.map((seat) => {
              const isSelected = selectedSeats.includes(seat.id);
              return (
                <button
                  key={seat.id}
                  type="button"
                  disabled={(!isSelected && seat.occupied) || readOnly}
                  onClick={() => toggleSeat(seat.id)}
                  title={seat.id}
                  className={`seat-btn${isSelected ? ' selected' : seat.occupied ? ' occupied' : ''}`}
                >
                  {seat.number}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="seat-legend">
        <span className="legend-chip"><span className="legend-swatch free" />{t('common.seatAvailable')}</span>
        <span className="legend-chip"><span className="legend-swatch sel" />{t('common.seatSelected')}</span>
        <span className="legend-chip"><span className="legend-swatch occ" />{t('common.seatOccupied')}</span>
        {selectedSeats.length > 0 && (
          <strong style={{ color: 'var(--text)' }}>
            {t('common.selectedSeats')}: {selectedSeats.join(', ')}
          </strong>
        )}
      </div>
    </div>
  );
}
