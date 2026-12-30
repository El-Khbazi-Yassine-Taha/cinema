import fr from './fr.js';
import ar from './ar.js';
import en from './en.js';

const STORAGE_KEY = 'cinemastar_lang';
const SUPPORTED = ['fr', 'ar', 'en'];
const DICTS = { fr, ar, en };

class I18nService {
  constructor() {
    this.lang = this.loadLanguage();
    this.listeners = new Set();
    this.applyDocumentAttributes();
  }

  loadLanguage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return SUPPORTED.includes(saved) ? saved : 'fr';
    } catch {
      return 'fr';
    }
  }

  getLanguage() {
    return this.lang;
  }

  getDirection(lang = this.lang) {
    return lang === 'ar' ? 'rtl' : 'ltr';
  }

  applyDocumentAttributes() {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('lang', this.lang);
    document.documentElement.setAttribute('dir', this.getDirection());
  }

  setLanguage(nextLang) {
    if (!SUPPORTED.includes(nextLang) || nextLang === this.lang) return;
    this.lang = nextLang;
    try {
      localStorage.setItem(STORAGE_KEY, nextLang);
    } catch {
      // ignore storage errors
    }
    this.applyDocumentAttributes();
    this.listeners.forEach((fn) => fn(this.lang));
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  t(path, params = {}) {
    const dict = DICTS[this.lang] || fr;
    const parts = path.split('.');
    let current = dict;
    for (const part of parts) {
      current = current?.[part];
      if (current === undefined) break;
    }
    if (current === undefined) {
      current = parts.reduce((acc, part) => acc?.[part], fr);
    }
    if (typeof current !== 'string') return path;
    return Object.entries(params).reduce(
      (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
      current
    );
  }

  translateValue(value) {
    if (typeof value === 'boolean') return this.t(`values.${value}`);
    const key = String(value ?? '');
    const translated = this.t(`values.${key}`);
    return translated === `values.${key}` ? key : translated;
  }
}

export const i18n = new I18nService();
export const t = (path, params) => i18n.t(path, params);
export const LANGUAGES = [
  { code: 'fr', label: 'FR', name: 'Français' },
  { code: 'ar', label: 'AR', name: 'العربية' },
  { code: 'en', label: 'EN', name: 'English' },
];
