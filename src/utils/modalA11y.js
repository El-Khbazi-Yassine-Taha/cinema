/**
 * Gestionnaire d'accessibilité pour les modales (Escape + focus initial + restauration du focus).
 */
export const attachModalA11y = (dialogEl, onClose) => {
  if (typeof document === 'undefined') return () => {};
  const previouslyFocused = document.activeElement;

  const focusTimer = requestAnimationFrame(() => {
    if (!dialogEl) return;
    const focusable = dialogEl.querySelector(
      'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])'
    );
    focusable?.focus({ preventScroll: true });
  });

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  };

  window.addEventListener('keydown', handleKeyDown);

  return () => {
    cancelAnimationFrame(focusTimer);
    window.removeEventListener('keydown', handleKeyDown);
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
      previouslyFocused.focus({ preventScroll: true });
    }
  };
};
