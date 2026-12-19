export const levels = { low: 0, med: 1, high: 2, ultra: 3 };

// Separate thresholds and a cooldown prevent switching on every slow frame.
export function adaptiveLevel(current, fps, mobile, elapsed, sinceChange) {
  if (elapsed < 5 || sinceChange < 8) return current;
  if (fps < (mobile ? 26 : 38)) return Math.max(0, current - 1);
  if (fps > (mobile ? 50 : 57) && current < (mobile ? 1 : 2)) return current + 1;
  return current;
}
