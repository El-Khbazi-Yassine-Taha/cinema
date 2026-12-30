import { jsPDF } from 'jspdf';
import { i18n } from '../i18n/index.js';
import { resolveRelationLabel } from './dataService.js';

const LATIN_FIELD_LABELS = {
  title: 'Titre',
  genre: 'Genre',
  director: 'Realisateur',
  duration: 'Duree (min)',
  releaseYear: 'Annee',
  rating: 'Note (/10)',
  price: 'Tarif (MAD)',
  language: 'Langue',
  ageRating: 'Classification',
  status: 'Statut',
  synopsis: 'Synopsis',
  name: 'Nom',
  number: 'Numero',
  rows: 'Rangees',
  seatsPerRow: 'Sieges / rangee',
  capacity: 'Capacite',
  screenType: 'Type ecran',
  soundSystem: 'Systeme audio',
  accessibility: 'Acces PMR',
  priceSupplement: 'Supplement (MAD)',
  filmId: 'Film',
  salleId: 'Salle',
  date: 'Date',
  time: 'Heure',
  format: 'Format',
  bookedSeats: 'Places reservees',
  totalSeats: 'Places totales',
  fullName: 'Nom complet',
  email: 'E-mail',
  phone: 'Telephone',
  city: 'Ville',
  membership: 'Abonnement',
  birthDate: 'Date naissance',
  joinedAt: 'Inscription',
  loyaltyPoints: 'Points fidelite',
  code: 'Code billet',
  clientId: 'Client',
  seanceId: 'Seance',
  seats: 'Sieges',
  seatCount: 'Nb places',
  unitPrice: 'Prix unitaire',
  totalPrice: 'Montant total',
  paymentMethod: 'Paiement',
  bookingDate: 'Date reservation',
  notes: 'Notes',
};

const formatFieldValue = (field, value) => {
  if (value === undefined || value === null || value === '') return '—';
  if (field.relation) return resolveRelationLabel(field.relation, value, '—');
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
  if (field.translateValue) {
    return i18n.getLanguage() === 'ar' ? String(value) : i18n.translateValue(value);
  }
  return String(value);
};

/**
 * Génération de fiche PDF structurée avec jsPDF.
 */
export const exportRecordPdf = (entityKey, config, record) => {
  try {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 44;

    // Header band
    doc.setFillColor(15, 17, 23);
    doc.rect(0, 0, pageWidth, 96, 'F');
    doc.setFillColor(225, 29, 72);
    doc.rect(0, 92, pageWidth, 4, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('CinéStar', margin, 42);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(203, 213, 225);
    const subtitle = `${config.labelFallback || entityKey.toUpperCase()}  |  ${new Date().toLocaleDateString('fr-FR')}`;
    doc.text(subtitle, margin, 64);

    // Record title
    let y = 136;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    const titleText = String(record[config.titleField] || record.id);
    doc.text(titleText, margin, y);

    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`ID: ${record.id}`, margin, y);

    // Separator
    y += 18;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(1);
    doc.line(margin, y, pageWidth - margin, y);
    y += 26;

    // Fields table
    const detailFields = config.fields.filter((f) => f.type !== 'color');
    detailFields.forEach((field, idx) => {
      if (y > 760) {
        doc.addPage();
        y = 56;
      }
      if (idx % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin - 6, y - 14, pageWidth - margin * 2 + 12, 26, 'F');
      }
      const label =
        i18n.getLanguage() === 'ar'
          ? LATIN_FIELD_LABELS[field.key] || field.key
          : i18n.t(`fields.${field.key}`);
      const val = formatFieldValue(field, record[field.key]);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85);
      doc.text(String(label), margin, y + 3);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      const wrapped = doc.splitTextToSize(String(val), pageWidth - margin * 2 - 170);
      doc.text(wrapped, margin + 165, y + 3);

      y += Math.max(28, wrapped.length * 14 + 12);
    });

    // Footer
    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184);
    doc.text(
      'Document généré automatiquement par CinéStar — EMSI 2026-2027',
      margin,
      doc.internal.pageSize.getHeight() - 28
    );

    const safeName = titleText.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
    doc.save(`cinemastar_${entityKey}_${safeName || record.id}.pdf`);
    return true;
  } catch (error) {
    console.error('[exportPdf] Failed:', error);
    return false;
  }
};
