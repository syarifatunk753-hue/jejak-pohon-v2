export function prefersReducedMotion() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/**
 * Menjalankan pembaruan DOM di dalam View Transition API.
 * Jika browser belum mendukung (atau pengguna memilih gerakan minimal),
 * pembaruan langsung dijalankan dan animasi masuk CSS dipakai sebagai fallback.
 */
export function runViewTransition(update, { fallbackTarget } = {}) {
  const reduceMotion = prefersReducedMotion();
  const supportsViewTransition = typeof document.startViewTransition === 'function';

  document.documentElement.classList.toggle(
    'has-view-transition',
    supportsViewTransition && !reduceMotion,
  );
  document.documentElement.classList.toggle('vt-fallback', !supportsViewTransition && !reduceMotion);

  if (supportsViewTransition && !reduceMotion) {
    try {
      const transition = document.startViewTransition(() => {
        update();
      });
      transition.finished.catch(() => {});
      return transition;
    } catch {
      // Lanjut ke fallback bila transisi gagal dimulai.
    }
  }

  update();

  if (!reduceMotion) {
    const target =
      (typeof fallbackTarget === 'function' ? fallbackTarget() : fallbackTarget) ??
      document.querySelector('[data-view]');

    if (target) {
      target.classList.remove('view-enter');
      void target.offsetWidth;
      target.classList.add('view-enter');
      const clear = () => target.classList.remove('view-enter');
      target.addEventListener('animationend', clear, { once: true });
      window.setTimeout(clear, 800);
    }
  }

  return null;
}
