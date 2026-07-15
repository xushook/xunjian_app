/** requestAnimationFrame 数字滚动动画 */
export function countTo(
  target: number,
  onUpdate: (value: number) => void,
  options?: { duration?: number; from?: number },
): () => void {
  const duration = options?.duration ?? 800;
  const from = options?.from ?? 0;
  const start = Date.now();
  let rafId = 0;
  let cancelled = false;

  const tick = (): void => {
    if (cancelled) {
      return;
    }

    const elapsed = Date.now() - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = Math.round(from + (target - from) * eased);

    onUpdate(value);

    if (progress < 1) {
      rafId = requestAnimationFrame(tick);
    }
  };

  rafId = requestAnimationFrame(tick);

  return () => {
    cancelled = true;
    cancelAnimationFrame(rafId);
  };
}
