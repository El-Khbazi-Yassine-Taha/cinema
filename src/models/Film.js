import BaseEntity from './BaseEntity.js';

export default class Film extends BaseEntity {
  constructor(data = {}) {
    super(data, 'film');
    this.title = String(data.title ?? '').trim();
    this.genre = data.genre || 'drama';
    this.director = String(data.director ?? '').trim();
    this.duration = Number(data.duration ?? 120);
    this.releaseYear = Number(data.releaseYear ?? 2026);
    this.rating = Number(data.rating ?? 7.5);
    this.price = Number(data.price ?? 70);
    this.language = data.language || 'VF';
    this.ageRating = data.ageRating || 'PG-13';
    this.status = data.status || 'now_showing';
    this.accentColor = data.accentColor || '#e11d48';
    this.synopsis = String(data.synopsis ?? '').trim();
  }

  getDisplayName() {
    return this.title;
  }

  getFormattedDuration() {
    const hours = Math.floor(this.duration / 60);
    const mins = this.duration % 60;
    return hours > 0 ? `${hours}h ${String(mins).padStart(2, '0')}m` : `${mins}m`;
  }

  isBookable() {
    return this.status === 'now_showing';
  }
}
