/**
 * Classe abstraite de base pour toutes les entités CRUD de l'application CinéStar.
 * Démontre l'utilisation des classes ES6, de l'héritage et de l'encapsulation.
 */
export default class BaseEntity {
  constructor(data = {}, prefix = 'ent') {
    this.id = data.id || BaseEntity.generateId(prefix);
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
  }

  static generateId(prefix = 'ent') {
    const stamp = Date.now().toString(36);
    const rand = Math.random().toString(36).slice(2, 6);
    return `${prefix}-${stamp}-${rand}`;
  }

  touch() {
    this.updatedAt = new Date().toISOString();
    return this;
  }

  getDisplayName() {
    return this.id;
  }

  toJSON() {
    return { ...this };
  }
}
