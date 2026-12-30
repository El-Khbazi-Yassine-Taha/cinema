const THEME_KEY = 'cinemastar_theme';

class ThemeManager {
  constructor() {
    this.theme = this.loadTheme();
    this.listeners = new Set();
    this.apply();
  }

  loadTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  }

  getTheme() {
    return this.theme;
  }

  apply() {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', this.theme);
    }
  }

  toggle() {
    this.setTheme(this.theme === 'dark' ? 'light' : 'dark');
  }

  setTheme(nextTheme) {
    this.theme = nextTheme === 'light' ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_KEY, this.theme);
    } catch {
      // ignore
    }
    this.apply();
    this.listeners.forEach((fn) => fn(this.theme));
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

export const themeManager = new ThemeManager();
