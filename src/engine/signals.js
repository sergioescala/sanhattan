// Times in simulation seconds. Realistic 2-phase intersection cycle:
// 3s amber + 2s all-red clearance between perpendicular flows; pedestrians walk
// simultaneously with the parallel vehicle axis (solid green, then flashing green).
export const cityPlan = {
  period: 64,
  firstEnd: 28,
  firstPedEnd: 20,
  secondStart: 33,
  secondEnd: 59,
  secondPedEnd: 51,
  walk: 33,
  close: 59,
};
export const parkPlan = {
  period: 56,
  firstEnd: 24,
  firstPedEnd: 16,
  secondStart: 29,
  secondEnd: 51,
  secondPedEnd: 43,
  walk: 29,
  close: 51,
};
export function phase(t, plan) {
  return ((t % plan.period) + plan.period) % plan.period;
}
export function vehicleLight(q, plan, second = false) {
  const start = second ? plan.secondStart : 0;
  const end = second ? plan.secondEnd : plan.firstEnd;
  return q < start || q >= end + 3 ? 'red' : q < end ? 'green' : 'amber';
}
export function pedestrianState(q, plan, second = true) {
  const start = second ? plan.secondStart : 0;
  const end = second ? plan.secondEnd : plan.firstEnd;
  const solidEnd = second
    ? (plan.secondPedEnd ?? end - 8)
    : (plan.firstPedEnd ?? end - 8);
  if (q < start || q >= end) return 'red';
  return q < solidEnd ? 'green' : 'flash';
}
export function pedestrianGreen(q, plan, second = true) {
  return pedestrianState(q, plan, second) !== 'red';
}
export function pedestrianVisible(t, q, plan, second = true) {
  const st = pedestrianState(q, plan, second);
  if (st === 'flash') return Math.floor(t * 4) % 2 === 0 ? 'green' : 'off';
  return st;
}
export function canStart(q, plan, duration, second = true) {
  const end = second ? plan.secondEnd : plan.firstEnd;
  return pedestrianState(q, plan, second) === 'green' && q + duration <= end;
}
export function crossPosition(t, plan, distance, speed, delay, side, second = true) {
  const wStart = second ? plan.secondStart : 0;
  const wEnd = second ? plan.secondEnd : plan.firstEnd;
  const dir = (Math.floor(t / plan.period) % 2 ? -1 : 1) * side;
  const duration = distance / speed;
  const start = wStart + Math.max(0, Math.min(delay, wEnd - wStart - duration));
  const progress = Math.min(1, Math.max(0, (phase(t, plan) - start) / duration));
  return { dir, progress, moving: progress > 0 && progress < 1 };
}
