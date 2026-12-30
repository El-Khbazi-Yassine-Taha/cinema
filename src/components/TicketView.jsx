import { TICKET_TEXT } from '../controllers/ticket.js';

export default function TicketView({ image, lang, onClose }) {
  const text = TICKET_TEXT[lang] || TICKET_TEXT.en;
  return (
    <div role="dialog" aria-modal="true" style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(0,0,0,.9)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 16 }}>
      <img src={image} alt={text.title} style={{ maxHeight: '80vh', maxWidth: '100%', borderRadius: 12 }} />
      <div style={{ display: 'flex', gap: 8 }}>
        <a className="btn btn-primary" href={image} download="cinestar-ticket.png">{text.download}</a>
        <button type="button" className="btn btn-secondary" onClick={onClose}>{text.close}</button>
      </div>
    </div>
  );
}