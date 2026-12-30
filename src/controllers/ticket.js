export const TICKET_TEXT = {
  en: { title: 'Your ticket', date: 'Date', room: 'Room', seats: 'Seats', total: 'Total', note: 'Show this ticket at the entrance. Enjoy the film!', download: 'Download ticket', close: 'Done' },
  fr: { title: 'Votre billet', date: 'Date', room: 'Salle', seats: 'Places', total: 'Total', note: "Présentez ce billet à l'entrée. Bon film !", download: 'Télécharger le billet', close: 'Terminer' },
  ar: { title: 'تذكرتك', date: 'التاريخ', room: 'القاعة', seats: 'المقاعد', total: 'المجموع', note: 'قدم هذه التذكرة عند المدخل. مشاهدة ممتعة!', download: 'تحميل التذكرة', close: 'إنهاء' },
};

export function createTicket({ lang, film, date, time, room, seats, total, code }) {
  const text = TICKET_TEXT[lang] || TICKET_TEXT.en;
  const canvas = document.createElement('canvas');
  canvas.width = 700;
  canvas.height = 900;
  const ctx = canvas.getContext('2d');
  const write = (value, y, font, color) => {
    ctx.direction = /[\u0600-\u06FF]/.test(value) ? 'rtl' : 'ltr';
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(value, 350, y, 600);
  };

  ctx.fillStyle = '#f7f3ea';
  ctx.fillRect(0, 0, 700, 900);
  ctx.fillStyle = '#c81e3a';
  ctx.fillRect(0, 0, 700, 200);
  ctx.textAlign = 'center';
  write('CinéStar', 80, 'bold 38px sans-serif', '#fff');
  write(text.title, 140, '30px sans-serif', '#fff');
  write(film, 280, 'bold 46px Georgia, serif', '#161616');

  [
    [text.date, `${date}  ${time}`],
    [text.room, room || '-'],
    [text.seats, seats.join(', ')],
    [text.total, total],
  ].forEach(([label, value], i) => {
    write(label, 370 + i * 90, '22px sans-serif', '#777');
    write(value, 406 + i * 90, 'bold 30px sans-serif', '#161616');
  });

  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(40, 730);
  ctx.lineTo(660, 730);
  ctx.stroke();
  write(code, 800, 'bold 40px monospace', '#c81e3a');
  write(text.note, 860, '21px sans-serif', '#555');
  return canvas.toDataURL('image/png');
}