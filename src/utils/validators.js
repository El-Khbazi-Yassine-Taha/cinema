import { i18n } from '../i18n/index.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s\-()]{7,18}$/;

export const validateLoginForm = ({ email = '', password = '' }) => {
  const errors = {};
  if (!email.trim()) {
    errors.email = i18n.t('login.errEmptyEmail');
  } else if (!EMAIL_RE.test(email.trim())) {
    errors.email = i18n.t('login.errInvalidEmail');
  }
  if (!password) {
    errors.password = i18n.t('login.errEmptyPassword');
  } else if (password.length < 6) {
    errors.password = i18n.t('login.errShortPassword');
  }
  return errors;
};

export const validateField = (field, rawValue) => {
  if (!field) return null;

  if (field.type === 'seats') {
    const arr = Array.isArray(rawValue)
      ? rawValue
      : String(rawValue ?? '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
    if (field.required && arr.length === 0) {
      return i18n.t('messages.valSeatsRequired');
    }
    return null;
  }

  const value = typeof rawValue === 'string' ? rawValue.trim() : rawValue;
  const isEmpty = value === undefined || value === null || value === '';

  if (field.required && isEmpty) {
    return i18n.t('messages.valRequired');
  }
  if (isEmpty) return null;

  if (field.minLength && String(value).length < field.minLength) {
    return i18n.t('messages.valMinLength', { min: field.minLength });
  }
  if (field.type === 'email' && !EMAIL_RE.test(String(value))) {
    return i18n.t('messages.valEmail');
  }
  if (field.type === 'tel' && !PHONE_RE.test(String(value))) {
    return i18n.t('messages.valPhone');
  }
  if (field.type === 'number') {
    const num = Number(value);
    if (Number.isNaN(num)) return i18n.t('messages.valPositive');
    if (field.min !== undefined && field.max !== undefined && (num < field.min || num > field.max)) {
      return i18n.t('messages.valRange', { min: field.min, max: field.max });
    }
    if (field.min !== undefined && num < field.min) {
      return i18n.t('messages.valPositive');
    }
  }

  return null;
};

export const validateEntityForm = (fields = [], values = {}) =>
  fields.reduce((errors, field) => {
    const msg = validateField(field, values[field.key]);
    if (msg) errors[field.key] = msg;
    return errors;
  }, {});
