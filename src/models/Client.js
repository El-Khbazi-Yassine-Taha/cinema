import BaseEntity from './BaseEntity.js';

export default class Client extends BaseEntity {
  constructor(data = {}) {
    super(data, 'cli');
    this.fullName = String(data.fullName ?? '').trim();
    this.email = String(data.email ?? '').trim().toLowerCase();
    this.phone = String(data.phone ?? '').trim();
    this.city = String(data.city ?? 'Casablanca').trim();
    this.membership = data.membership || 'standard';
    this.birthDate = data.birthDate || '';
    this.joinedAt = data.joinedAt || new Date().toISOString().slice(0, 10);
    this.loyaltyPoints = Math.max(0, Number(data.loyaltyPoints ?? 0));
    this.status = data.status || 'active';
  }

  getDisplayName() {
    return this.fullName;
  }

  getInitials() {
    return this.fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'CL';
  }

  getDiscountRate() {
    const rates = { standard: 0, silver: 0.05, gold: 0.1, vip: 0.15 };
    return rates[this.membership] ?? 0;
  }
}
