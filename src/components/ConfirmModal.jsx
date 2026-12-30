import { useEffect, useRef } from 'react';
import { t } from '../i18n/index.js';
import { attachModalA11y } from '../utils/modalA11y.js';
import Icon from './Icon.jsx';

export default function ConfirmModal({ open, title, message, confirmLabel, onConfirm, onCancel, danger = true }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    return attachModalA11y(dialogRef.current, onCancel);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="confirm-title" onClick={onCancel}>
      <div ref={dialogRef} className="modal-card modal-sm" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 id="confirm-title" className="modal-title">{title}</h3>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={onCancel} aria-label={t('common.close')}>
            <Icon name="close" size={16} />
          </button>
        </div>
        <div className="modal-body">
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{message}</p>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>{t('common.cancel')}</button>
          <button type="button" className={danger ? 'btn btn-danger' : 'btn btn-primary'} onClick={onConfirm}>
            {confirmLabel || t('common.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
