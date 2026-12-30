import BaseEntity from './BaseEntity.js';

export default class Seance extends BaseEntity {
  constructor(data = {}) {
    super(data, 'sea');
    this.filmId = data.filmId || '';
    this.salleId = data.salleId || '';
    this.date = data.date || new Date().toISOString().slice(0, 10);
    this.time = data.time || '20:00';
    this.price = Number(data.price ?? 75);
    this.format = data.format || 'VF';
    this.totalSeats = Number(data.totalSeats ?? 60);
    this.bookedSeats = Math.min(this.totalSeats, Math.max(0, Number(data.bookedSeats ?? 0)));
    this.status = data.status || 'scheduled';
  }

  getDisplayName() {
    return `${this.date} ${this.time} (${this.format})`;
  }

  getAvailableSeats() {
    return Math.max(0, this.totalSeats - this.bookedSeats);
  }

  getOccupancyRate() {
    if (!this.totalSeats) return 0;
    return Math.round((this.bookedSeats / this.totalSeats) * 100);
  }
}
