import { useEffect, useState } from 'react';
import { auth } from '../services/auth.js';
import { ensureDataInitialized, subscribeData } from '../services/dataService.js';
import { i18n } from '../i18n/index.js';
import { themeManager } from '../utils/theme.js';
import { initOfflineSupport, isOnline, subscribeOnlineStatus } from '../utils/offline.js';
import { initGlobalShortcuts } from '../utils/presentation.js';

/**
 * Pont léger entre les services JS purs (auth, i18n, theme, offline, dataService)
 * et le rendu déclaratif React.
 */
export const useAppState = () => {
  const [session, setSession] = useState(() => auth.getSession());
  const [lang, setLang] = useState(() => i18n.getLanguage());
  const [theme, setTheme] = useState(() => themeManager.getTheme());
  const [online, setOnline] = useState(() => isOnline());
  const [dataVersion, setDataVersion] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initOfflineSupport();
    const unsubShortcuts = initGlobalShortcuts();

    const unsubAuth = auth.subscribe(setSession);
    const unsubLang = i18n.subscribe(setLang);
    const unsubTheme = themeManager.subscribe(setTheme);
    const unsubOnline = subscribeOnlineStatus(setOnline);
    const unsubData = subscribeData(() => setDataVersion((v) => v + 1));

    ensureDataInitialized()
      .catch((err) => console.error('Init error:', err))
      .finally(() => setReady(true));

    return () => {
      unsubShortcuts();
      unsubAuth();
      unsubLang();
      unsubTheme();
      unsubOnline();
      unsubData();
    };
  }, []);

  return { session, lang, theme, online, dataVersion, ready };
};
