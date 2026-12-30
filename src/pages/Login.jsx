import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { DEMO_USERS } from '../services/auth.js';
import { getLoginShowcaseStats, performLogin, validateLoginField } from '../controllers/loginController.js';
import { i18n, LANGUAGES, t } from '../i18n/index.js';
import { themeManager } from '../utils/theme.js';
import Icon from '../components/Icon.jsx';

export default function Login({ session, lang, theme }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();

  const stats = useMemo(() => getLoginShowcaseStats(), []);

  if (session) return <Navigate to="/dashboard" replace />;

  const onFieldChange = (field, value) => {
    const nextEmail = field === 'email' ? value : email;
    const nextPwd = field === 'password' ? value : password;
    if (field === 'email') setEmail(value);
    else setPassword(value);
    setErrors((prev) => ({
      ...prev,
      [field]: validateLoginField(nextEmail, nextPwd, field),
      auth: undefined,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = performLogin(email, password);
    setErrors(res.errors);
    if (res.ok) navigate('/dashboard', { replace: true });
  };

  const fillDemo = (demo) => {
    setEmail(demo.email);
    setPassword(demo.password);
    setErrors({});
  };

  return (
    <div className="login-shell">
      <section className="login-hero">
        <div className="login-hero-inner" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img src="/logo-mark.png" alt="" style={{ width: 44, height: 44, objectFit: 'contain', borderRadius: 8 }} />
          <div>
            <span className="brand-title">{t('appName')}</span>
            <span className="brand-sub" style={{ color: '#8a867e' }}>{t('appTagline')}</span>
          </div>
        </div>

        <div className="login-hero-inner">
          <div className="login-kicker">BOX-OFFICE &amp; PROGRAMMING</div>
          <h1 className="login-hero-title">{t('login.heroTitle')}</h1>
          <p className="login-hero-text">{t('login.heroText')}</p>
          <div className="login-stats-row">
            <div>
              <div className="login-stat-num">{stats.films}</div>
              <div className="login-stat-lbl">{t('nav.films')}</div>
            </div>
            <div>
              <div className="login-stat-num">{stats.salles}</div>
              <div className="login-stat-lbl">{t('nav.salles')}</div>
            </div>
            <div>
              <div className="login-stat-num">{stats.seances}</div>
              <div className="login-stat-lbl">{t('nav.seances')}</div>
            </div>
          </div>
        </div>

        <small className="login-hero-inner mono" style={{ color: '#6c6860' }}>
          EMSI 2026-2027 · JS ES6+
        </small>
      </section>

      <section className="login-panel">
        <div className="login-top-controls">
          <div className="lang-switcher" role="group" aria-label={t('common.language')}>
            {LANGUAGES.map((item) => (
              <button key={item.code} type="button" onClick={() => i18n.setLanguage(item.code)} className={`lang-btn${lang === item.code ? ' active' : ''}`}>
                {item.label}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-secondary btn-icon" onClick={() => themeManager.toggle()} aria-label={theme === 'dark' ? t('common.lightMode') : t('common.darkMode')}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
          </button>
        </div>

        <div className="login-card">
          <h2 style={{ margin: '0 0 4px', fontSize: '1.32rem', fontWeight: 800, letterSpacing: '-0.02em' }}>{t('login.title')}</h2>
          <p style={{ margin: '0 0 20px', color: 'var(--text-muted)', fontSize: '0.84rem' }}>{t('login.subtitle')}</p>

          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div className="form-field">
              <label className="form-label" htmlFor="login-email">{t('login.email')}</label>
              <input id="login-email" type="email" autoComplete="email" className={`form-control${errors.email ? ' has-error' : ''}`} placeholder={t('login.emailPlaceholder')} value={email} onChange={(e) => onFieldChange('email', e.target.value)} />
              {errors.email && <span className="field-error" role="alert">{errors.email}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="login-password">{t('login.password')}</label>
              <div className="password-wrap">
                <input id="login-password" type={showPwd ? 'text' : 'password'} autoComplete="current-password" className={`form-control${errors.password ? ' has-error' : ''}`} placeholder={t('login.passwordPlaceholder')} value={password} onChange={(e) => onFieldChange('password', e.target.value)} />
                <button type="button" className="password-toggle" onClick={() => setShowPwd((v) => !v)} aria-label={showPwd ? 'Hide password' : 'Show password'}>
                  <Icon name={showPwd ? 'eyeOff' : 'eye'} size={15} />
                </button>
              </div>
              {errors.password && <span className="field-error" role="alert">{errors.password}</span>}
            </div>

            {errors.auth && (
              <div role="alert" style={{ padding: '8px 11px', borderRadius: 'var(--radius-sm)', background: 'var(--danger-bg)', color: 'var(--danger)', fontSize: '0.82rem', fontWeight: 600 }}>
                {errors.auth}
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{ marginTop: 4, height: 38 }}>{t('login.submit')}</button>
          </form>

          <div className="demo-box">
            <span className="form-label">{t('common.demoHint')}</span>
            {DEMO_USERS.map((demo) => (
              <div key={demo.email} className="demo-row">
                <span className="mono" style={{ color: 'var(--text-muted)' }}>
                  <strong style={{ color: 'var(--text)' }}>{demo.role.toUpperCase()}</strong> {demo.email}
                </span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemo(demo)}>
                  {t('common.fillDemo')}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

