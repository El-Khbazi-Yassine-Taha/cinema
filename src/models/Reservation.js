import BaseEntity from './BaseEntity.js';

export default class Reservation extends BaseEntity {
  constructor(data = {}) {
    super(data, 'res');
    const year = (data.bookingDate || '2026').slice(0, 4);
    const seatList = Array.isArray(data.seats)
      ? data.seats
      : String(data.seats ?? '')
          .split(',')
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean);

    this.code = data.code || `CIN-${year}-${String(Math.floor(100 + Math.random() * 899))}`;
    this.clientId = data.clientId || '';
    this.seanceId = data.seanceId || '';
    this.seats = seatList.length > 0 ? seatList : ['A1'];
    this.seatCount = this.seats.length;
    this.unitPrice = Number(data.unitPrice ?? 75);
    this.totalPrice = Number(data.totalPrice ?? this.seatCount * this.unitPrice);
    this.paymentMethod = data.paymentMethod || 'card';
    this.status = data.status || 'confirmed';
    this.bookingDate = data.bookingDate || new Date().toISOString().slice(0, 10);
    this.notes = String(data.notes ?? '').trim();
  }

  getDisplayName() {
    return this.code;
  }

  recalculateTotal(unitPrice = this.unitPrice) {
    this.unitPrice = Number(unitPrice);
    this.seatCount = this.seats.length;
    this.totalPrice = Math.round(this.seatCount * this.unitPrice * 100) / 100;
    return this.totalPrice;
  }
}
