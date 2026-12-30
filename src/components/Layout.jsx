import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { auth } from '../services/auth.js';
import { getEntityCounts } from '../services/dataService.js';
import { getRoleDisplayLabel, triggerDataReset } from '../controllers/crudController.js';
import { i18n, LANGUAGES, t } from '../i18n/index.js';
import { ENTITY_ORDER } from '../data/entityConfigs.js';
import { themeManager } from '../utils/theme.js';
import { getInitials } from '../utils/debounce.js';
import Icon from './Icon.jsx';
import ConfirmModal from './ConfirmModal.jsx';

export default function Layout({ session, lang, theme, online, dataVersion }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  const counts = useMemo(() => {
    void dataVersion;
    return getEntityCounts();
  }, [dataVersion]);

  const canReset = auth.can('system', 'reset');
  const roleLabel = getRoleDisplayLabel(session?.role);

  const handleLogout = () => {
    auth.logout();
    navigate('/login');
  };

  const handleReset = async () => {
    await triggerDataReset();
    setConfirmResetOpen(false);
  };

  return (
    <div className="app-shell">
      <div className={`sidebar-backdrop${drawerOpen ? ' open' : ''}`} onClick={() => setDrawerOpen(false)} />

      <aside className={`sidebar${drawerOpen ? ' open' : ''}`} aria-label={t('nav.menu')}>
        <div className="sidebar-brand">
          <img src="/logo-mark.png" alt="" style={{ width: 44, height: 44, objectFit: 'contain', borderRadius: 8 }} />
          <div>
            <span className="brand-title">{t('appName')}</span>
            <span className="brand-sub">{t('appTagline')}</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">{t('nav.menu')}</div>
          {session?.role === 'admin' && (<NavLink to="/dashboard" onClick={() => setDrawerOpen(false)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Icon name="dashboard" size={16} />
            <span>{t('nav.dashboard')}</span>
          </NavLink>)}

          {ENTITY_ORDER.map((key) => (
            <NavLink key={key} to={`/entities/${key}`} onClick={() => setDrawerOpen(false)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              <Icon name={key} size={16} />
              <span>{t(`nav.${key}`)}</span>
              <span className="nav-count">{counts[key] ?? 0}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="nav-section-label">{t('nav.system')}</div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!canReset}
            title={!canReset ? t('common.adminOnly') : t('common.reset')}
            onClick={() => setConfirmResetOpen(true)}
            style={{ width: '100%', justifyContent: 'flex-start' }}
          >
            <Icon name={canReset ? 'refresh' : 'lock'} size={14} />
            <span>{t('common.reset')}</span>
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="btn btn-secondary btn-icon mobile-menu-btn" onClick={() => setDrawerOpen((v) => !v)} aria-label={t('nav.menu')}>
              <Icon name={drawerOpen ? 'close' : 'menu'} size={17} />
            </button>
            <div className="lang-switcher" role="group" aria-label={t('common.language')}>
              {LANGUAGES.map((item) => (
                <button key={item.code} type="button" title={item.name} onClick={() => i18n.setLanguage(item.code)} className={`lang-btn${lang === item.code ? ' active' : ''}`}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="topbar-right">
            <button type="button" className="btn btn-secondary btn-icon" onClick={() => themeManager.toggle()} title={theme === 'dark' ? t('common.lightMode') : t('common.darkMode')} aria-label={theme === 'dark' ? t('common.lightMode') : t('common.darkMode')}>
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
            </button>

            <div className="user-pill">
              <div className="user-avatar">{getInitials(session?.name || session?.email)}</div>
              <div className="user-meta">
                <span className="user-name">{session?.name || session?.email}</span>
                <span className="user-role">{roleLabel}</span>
              </div>
            </div>

            <button type="button" className="btn btn-danger btn-sm" onClick={handleLogout} title={t('common.logout')}>
              <Icon name="logout" size={14} />
              <span>{t('common.logout')}</span>
            </button>
          </div>
        </header>

        {!online && (
          <div className="offline-banner" role="status">
            <Icon name="wifiOff" size={15} />
            <span>{t('common.offlineBanner')}</span>
          </div>
        )}

        <main className="content-area">
          <Outlet />
        </main>
      </div>

      <ConfirmModal open={confirmResetOpen} title={t('messages.confirmResetTitle')} message={t('messages.confirmResetText')} confirmLabel={t('common.reset')} onConfirm={handleReset} onCancel={() => setConfirmResetOpen(false)} />
    </div>
  );
}


