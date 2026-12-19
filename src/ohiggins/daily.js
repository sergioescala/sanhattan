import { dogWalks } from './dogs.js?v=38.2026.12.19.13.49';
import { spine, across } from './paths.js?v=38.2026.12.19.13.49';
import { people } from './people.js?v=38.2026.12.19.13.49';

export const picnics = [
  [40, 24],
  [-121, 114],
  [-19, -54],
  [75, 79],
  [146, 22],
  [-38, 213],
];
export function dailyLife(T, parent, helpers) {
  const { M, B, imesh, icoLite } = helpers;
  const visitors = people(T, parent, 26);
  const fabric = [],
    basket = [];
  const colors = ['#48878d', '#db604b', '#e7ab42', '#484d6f', '#e6ddd3', '#b66773'];
  for (const [i, [x, z]] of picnics.entries()) {
    fabric.push([x, 0.074, z, 3.42, 0.046, 2.63, 0, colors[i]]);
    for (let j = -3; j <= 3; j++) fabric.push([x + j * 0.47, 0.105, z, 0.068, 0.015, 2.6, 0, '#eee4cc']);
    basket.push(
      [x + 0.46, 0.29, z + 0.22, 0.56, 0.37, 0.42, 0, '#9f6939'],
      [x + 0.46, 0.51, z + 0.22, 0.6, 0.08, 0.46, 0, '#d1ac76'],
    );
    visitors.draw(i * 3, x - 1, 0.11, z, Math.PI / 2, colors[(i + 2) % 6], 0, 'sit', true);
    visitors.draw(i * 3 + 1, x + 1, 0.11, z, -Math.PI / 2, colors[(i + 3) % 6], 0, 'sit', true);
    visitors.draw(i * 3 + 2, x, 0.11, z - 0.81, 0, colors[(i + 1) % 6], 0, 'child', true);
  }
  visitors.freeze();
  imesh(B, M('#ffffff'), fabric.concat(basket), { parent });
  const moving = people(T, parent, 14);
  const walkDogs = dogWalks(T, parent, M, across, moving, colors);
  return (time, eye) => {
    moving.reset();
    const runners = helpers.walkers;
    const passing = helpers.passing;
    runners.length = 0;
    for (let i = 0; i < 10; i++) {
      const dir = i % 2 ? 1 : -1;
      const dist = time * (2.65 + (i % 3) * 0.21);
      const d = (((dist * dir + i * 49) % spine.length) + spine.length) % spine.length;
      let move = 0;
      for (const other of passing) {
        const gap = (other.d - d) * dir;
        if (gap > -2 && gap < 5 && Math.abs(other.offset - dir * 1.69) < 0.86)
          move = Math.max(move, Math.min(1, (5 - gap) / 3, (gap + 2) / 2));
      }
      const { x, z, yaw } = spine.at(d, dir * (1.69 - move));
      runners.push({ x, z });
      moving.draw(
        i,
        x,
        0.14,
        z,
        yaw + (dir < 0 ? Math.PI : 0),
        colors[i % 6],
        dist * 3.84,
        'run',
        (x - eye.x) ** 2 + (z - eye.z) ** 2 + eye.y ** 2 < 70 ** 2,
      );
    }
    walkDogs(time, eye);
    moving.finish();
    return runners;
  };
}
