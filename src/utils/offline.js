import { showToast } from './domToast.js';
import { i18n } from '../i18n/index.js';

const listeners = new Set();
let initialized = false;

export const isOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine);

export const subscribeOnlineStatus = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const initOfflineSupport = () => {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const notify = (online) => {
    listeners.forEach((fn) => fn(online));
    if (online) {
      showToast(i18n.t('common.onlineRestored'), 'info');
    } else {
      showToast(i18n.t('common.offlineBanner'), 'warning', 5000);
    }
  };

  window.addEventListener('online', () => notify(true));
  window.addEventListener('offline', () => notify(false));

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('[SW] Registration skipped:', err.message);
      });
    });
  }
};
