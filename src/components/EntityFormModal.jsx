import { useEffect, useMemo, useRef, useState } from 'react';
import { i18n, t } from '../i18n/index.js';
import { listEntities, resolveRelationLabel } from '../services/dataService.js';
import {
  applyFormFieldChange,
  buildInitialFormValues,
  getComputedRoomCapacity,
  getReservationLiveTotal,
  resolveFormSeatContext,
  validateFormBeforeSubmit,
} from '../controllers/formController.js';
import { attachModalA11y } from '../utils/modalA11y.js';
import Icon from './Icon.jsx';
import SeatPicker from './SeatPicker.jsx';

export default function EntityFormModal({ open, config, record = null, onClose, onSave }) {
  const [values, setValues] = useState(() => (open ? buildInitialFormValues(config, record) : {}));
  const [errors, setErrors] = useState({});
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    return attachModalA11y(dialogRef.current, onClose);
  }, [open, onClose]);

  const seatContext = useMemo(
    () => resolveFormSeatContext(config.key, values.seanceId),
    [config.key, values.seanceId]
  );

  if (!open) return null;

  const onFieldChange = (field, nextVal) => {
    const result = applyFormFieldChange(config, values, field, nextVal);
    setValues(result.values);
    setErrors((prev) => ({ ...prev, [field.key]: result.error }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const check = validateFormBeforeSubmit(config, values);
    setErrors(check.errors);
    if (check.isValid) onSave(values);
  };

  const bookingTotal = config.key === 'reservations' ? getReservationLiveTotal(values) : null;
  const roomCap = config.key === 'salles' ? getComputedRoomCapacity(values) : null;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="form-modal-title" onClick={onClose}>
      <div ref={dialogRef} className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="form-modal-title" className="modal-title">
            {record ? t(`entities.${config.key}.editTitle`) : t(`entities.${config.key}.addTitle`)}
          </h2>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label={t('common.close')}>
            <Icon name="close" size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
          <div className="modal-body">
            <div className="form-grid">
              {config.fields.map((field) => {
                const err = errors[field.key];
                const inputProps = {
                  id: `field-${field.key}`,
                  className: `form-control${err ? ' has-error' : ''}`,
                  value: values[field.key] ?? '',
                  onChange: (e) => onFieldChange(field, e.target.value),
                };
                return (
                  <div key={field.key} className={`form-field${field.fullWidth ? ' full-width' : ''}`}>
                    <label className="form-label" htmlFor={inputProps.id}>
                      {t(`fields.${field.key}`)}
                      {field.required && <span className="req-star">*</span>}
                    </label>
                    {field.type === 'select' ? (
                      <select {...inputProps}>
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>{field.translateValue ? i18n.translateValue(opt) : opt}</option>
                        ))}
                      </select>
                    ) : field.type === 'relation' ? (
                      <select {...inputProps}>
                        {listEntities(field.relation).map((item) => (
                          <option key={item.id} value={item.id}>{resolveRelationLabel(field.relation, item.id)}</option>
                        ))}
                      </select>
                    ) : field.type === 'textarea' ? (
                      <textarea {...inputProps} />
                    ) : field.type === 'checkbox' ? (
                      <label className="checkbox-row">
                        <input id={inputProps.id} type="checkbox" checked={Boolean(values[field.key])} onChange={(e) => onFieldChange(field, e.target.checked)} />
                        <span>{values[field.key] ? t('common.yes') : t('common.no')}</span>
                      </label>
                    ) : field.type === 'seats' ? (
                      <SeatPicker seance={seatContext.seance} salle={seatContext.salle} selectedSeats={Array.isArray(values.seats) ? values.seats : []} excludeId={record?.id || null} onChange={(next) => onFieldChange(field, next)} />
                    ) : (
                      <input {...inputProps} type={field.type || 'text'} step={field.step} />
                    )}
                    {err && <span className="field-error" role="alert">{err}</span>}
                  </div>
                );
              })}
            </div>

            {bookingTotal && (
              <div className="live-total-bar">
                <span className="mono" style={{ color: 'var(--text-muted)' }}>
                  {bookingTotal.seatCount} × {bookingTotal.unitPrice} {t('common.currency')}
                  {bookingTotal.discountRate > 0 ? ` (−${Math.round(bookingTotal.discountRate * 100)}%)` : ''}
                </span>
                <strong className="tabular" style={{ fontSize: '1.1rem', color: 'var(--accent)' }}>
                  {bookingTotal.total.toLocaleString('fr-FR')} {t('common.currency')}
                </strong>
              </div>
            )}

            {roomCap !== null && (
              <div className="live-total-bar">
                <span className="form-label" style={{ margin: 0 }}>{t('fields.capacity')}</span>
                <strong className="mono">{roomCap} {t('common.seats')}</strong>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>{t('common.cancel')}</button>
            <button type="submit" className="btn btn-primary">{t('common.save')}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
