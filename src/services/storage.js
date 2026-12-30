/**
 * Service de persistance localStorage avec gestion d'erreurs try/catch.
 * Conserve aussi les exports nommés simples (getAll, saveAll...) pour compatibilité directe.
 */
export class StorageService {
  constructor(namespace = 'cinemastar') {
    this.namespace = namespace;
  }

  _key(name) {
    return `${this.namespace}_${name}`;
  }

  getItem(name, fallback = null) {
    try {
      const raw = localStorage.getItem(this._key(name));
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      console.error(`[StorageService] Read error for "${name}":`, error);
      return fallback;
    }
  }

  setItem(name, value) {
    try {
      localStorage.setItem(this._key(name), JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`[StorageService] Write error for "${name}":`, error);
      return false;
    }
  }

  removeItem(name) {
    try {
      localStorage.removeItem(this._key(name));
      return true;
    } catch (error) {
      console.error(`[StorageService] Remove error for "${name}":`, error);
      return false;
    }
  }

  getAll(collection) {
    const data = this.getItem(collection, []);
    return Array.isArray(data) ? data : [];
  }

  saveAll(collection, items = []) {
    return this.setItem(collection, items);
  }

  getById(collection, id) {
    return this.getAll(collection).find((item) => item.id === id) || null;
  }

  hasCollection(collection) {
    try {
      return localStorage.getItem(this._key(collection)) !== null;
    } catch {
      return false;
    }
  }
}

export const storage = new StorageService('cinemastar');
export const getAll = (collection) => storage.getAll(collection);
export const saveAll = (collection, items) => storage.saveAll(collection, items);
export const getById = (collection, id) => storage.getById(collection, id);
