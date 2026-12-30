import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n/index.js';
import { buildSeatLayout } from '../utils/seatMap.js';
import { LABELS, createCinemaViewer } from './cinemaViewer.js';

export default function CinemaRoom({ seance, salle, selectedSeats = [], onChange, excludeId = null, readOnly = false, lang = 'en', title = '' }) {
  const box = useRef(null);
  const viewer = useRef(null);
  const toggle = useRef(null);
  const [seated, setSeated] = useState(false);
  const layoutKey = JSON.stringify(buildSeatLayout(seance, salle, excludeId));
  const label = LABELS[lang] || LABELS.en;
  const lastSeat = selectedSeats[selectedSeats.length - 1];

  toggle.current = (id) => onChange?.(
    selectedSeats.includes(id) ? selectedSeats.filter((s) => s !== id) : [...selectedSeats, id].sort()
  );

  useEffect(() => {
    viewer.current = createCinemaViewer(box.current, {
      layout: JSON.parse(layoutKey),
      canPick: !readOnly, title,
      onToggle: (id) => toggle.current(id),
    });
    return () => viewer.current.destroy();
  }, [layoutKey, readOnly]);

  useEffect(() => viewer.current.update(selectedSeats), [selectedSeats, layoutKey, readOnly]);

  const changeView = () => {
    if (seated) viewer.current.overview();
    else viewer.current.viewFromSeat(lastSeat);
    setSeated(!seated);
  };

  return (
    <div style={{ position: 'relative', flex: 1, minHeight: '55vh' }}>
      <div ref={box} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} />
      <div style={{ position: 'absolute', bottom: 12, insetInline: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#fff' }}>
        <span>{t('common.selectedSeats')}: {selectedSeats.join(', ') || '-'}</span>
        <button type="button" className="btn btn-secondary" disabled={!seated && !lastSeat} onClick={changeView}>
          {seated ? label.overview : label.view}
        </button>
      </div>
    </div>
  );
}
