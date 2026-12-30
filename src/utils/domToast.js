/**
 * Système de notifications Toast en JavaScript natif.
 * Démontre explicitement : querySelector, createElement, appendChild,
 * addEventListener et délégation d'événements.
 */
const CONTAINER_SELECTOR = '#cinemastar-toast-root';

const getOrCreateContainer = () => {
  let container = document.querySelector(CONTAINER_SELECTOR);
  if (container) return container;

  container = document.createElement('div');
  container.id = 'cinemastar-toast-root';
  container.className = 'toast-stack';
  container.setAttribute('aria-live', 'polite');

  // Délégation d'événements pour fermer les notifications au clic
  container.addEventListener('click', (event) => {
    const closeBtn = event.target.closest('[data-toast-close]');
    if (!closeBtn) return;
    const toastEl = closeBtn.closest('.toast-item');
    if (toastEl) dismissToast(toastEl);
  });

  document.body.appendChild(container);
  return container;
};

const dismissToast = (toastEl) => {
  toastEl.classList.add('toast-exit');
  setTimeout(() => {
    toastEl.remove();
  }, 220);
};

export const showToast = (message, type = 'success', duration = 3400) => {
  if (typeof document === 'undefined') return;
  const container = getOrCreateContainer();

  const item = document.createElement('div');
  item.className = `toast-item toast-${type}`;
  item.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const dot = document.createElement('span');
  dot.className = 'toast-dot';

  const text = document.createElement('span');
  text.className = 'toast-text';
  text.textContent = message;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'toast-close';
  closeBtn.setAttribute('data-toast-close', 'true');
  closeBtn.setAttribute('aria-label', 'Fermer');
  closeBtn.textContent = '×';

  item.appendChild(dot);
  item.appendChild(text);
  item.appendChild(closeBtn);
  container.appendChild(item);

  requestAnimationFrame(() => item.classList.add('toast-visible'));

  if (duration > 0) {
    setTimeout(() => {
      if (document.body.contains(item)) dismissToast(item);
    }, duration);
  }
};
