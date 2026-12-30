import { auth } from '../services/auth.js';
import { getAllCollections } from '../services/dataService.js';
import { i18n } from '../i18n/index.js';
import { validateLoginForm } from '../utils/validators.js';
import { showToast } from '../utils/domToast.js';

export const validateLoginField = (email, password, field) => {
  const errors = validateLoginForm({ email, password });
  return errors[field];
};

export const performLogin = (email, password) => {
  const validation = validateLoginForm({ email, password });
  if (Object.keys(validation).length > 0) {
    return { ok: false, errors: validation };
  }

  const result = auth.login(email, password);
  if (!result.ok) {
    return { ok: false, errors: { auth: i18n.t(result.error) } };
  }

  showToast(i18n.t('login.success'), 'success');
  return { ok: true, session: result.session, errors: {} };
};

export const getLoginShowcaseStats = () => {
  const data = getAllCollections();
  return {
    films: data.films?.length || 15,
    salles: data.salles?.filter((s) => s.status === 'active').length || 10,
    seances: data.seances?.length || 20,
  };
};
