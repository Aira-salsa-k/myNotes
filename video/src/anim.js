// Semua gerakan adalah fungsi murni dari waktu, supaya preview dan render identik.
export const clamp = (n) => Math.min(1, Math.max(0, n));
export const easeOut = (x) => 1 - (1 - x) ** 4;
export const easeInOut = (x) =>
  x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
/** Progres 0..1 dari detik `start` selama `duration`. */
export const progress = (t, start, duration, ease = easeOut) =>
  ease(clamp((t - start) / duration));
/** Gaya muncul: naik `distance` px sambil menjadi jelas. */
export const rise = (p, distance = 80) => ({
  opacity: p,
  transform: `translateY(${(1 - p) * distance}px)`,
});
