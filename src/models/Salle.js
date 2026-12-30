import BaseEntity from './BaseEntity.js';

export default class Salle extends BaseEntity {
  constructor(data = {}) {
    super(data, 'salle');
    this.name = String(data.name ?? '').trim();
    this.number = Number(data.number ?? 1);
    this.rows = Math.max(2, Number(data.rows ?? 6));
    this.seatsPerRow = Math.max(4, Number(data.seatsPerRow ?? 8));
    this.capacity = Number(data.capacity || this.rows * this.seatsPerRow);
    this.screenType = data.screenType || '2D';
    this.soundSystem = data.soundSystem || 'Dolby Digital';
    this.accessibility = Boolean(data.accessibility ?? true);
    this.priceSupplement = Number(data.priceSupplement ?? 0);
    this.status = data.status || 'active';
  }

  getDisplayName() {
    return this.name;
  }

  computeCapacity() {
    return this.rows * this.seatsPerRow;
  }

  isAvailable() {
    return this.status === 'active';
  }
}
