import { batch } from './activity.js?v=39.2026.12.19.13.52';
import { people } from './people.js?v=39.2026.12.19.13.52';
import { spine, across } from './paths.js?v=39.2026.12.19.13.52';

export function amenities(T, parent, helpers, benches, label) {
  const { B, M, cylinder, imesh } = helpers;
  const boxes = [],
    posts = [],
    tires = [];
  const metal = '#305047',
    cedar = '#9a5e37',
    ivory = '#fff2ce';
  const sign = (x, y, z, w, title, sub) => {
    const map = label(title, sub, metal, ivory, '#e99a3f');
    const panel = new T.Mesh(new T.PlaneGeometry(w, w / 4), M('#ffffff', { map, side: T.DoubleSide }));
    panel.position.set(x, y, z);
    parent.add(panel);
  };
  for (const [i, [x, , z, , , , yaw]] of benches.entries()) {
    const dx = Math.cos(yaw),
      dz = -Math.sin(yaw);
    const point = (side, along) => [x + dx * side - dz * along, z + dz * side + dx * along];
    boxes.push([x, 0.55, z, 0.72, 0.12, 2.65, yaw, cedar]);
    for (const h of [0.79, 1.04]) boxes.push([x + dx * 0.34, h, z + dz * 0.34, 0.09, 0.19, 2.6, yaw, cedar]);
    for (const s of [-1, 1]) {
      const [a, b] = point(0.23, s * 1.06);
      boxes.push(
        [a, 0.59, b, 0.11, 1.07, 0.14, yaw, metal],
        [a - 0.42 * dx, 0.29, b - 0.42 * dz, 0.12, 0.54, 0.14, yaw, metal],
      );
    }
    const [a, b] = point(0, 2.3);
    posts.push(
      [a, 0.53, b, 0.32, 0.96, 0.32, 0, metal],
      [a, 1.02, b, 0.36, 0.09, 0.36, 0, '#abb7ad'],
      [a, 1.07, b, 0.24, 0.02, 0.24, 0, '#192221'],
    );
    if (i % 3 === 0) {
      const [u, v] = point(0, -2.41);
      posts.push(
        [u, 0.49, v, 0.14, 0.9, 0.14, 0, metal],
        [u, 0.98, v, 0.34, 0.14, 0.34, 0, '#9ca9a8'],
        [u, 1.06, v, 0.24, 0.022, 0.24, 0, '#86becc'],
        [u + 0.18, 1.13, v, 0.04, 0.15, 0.04, 0, metal],
      );
    }
  }
  for (const [x, z] of [
    [-72, -241],
    [-72, 249],
  ]) {
    for (const s of [-1, 1]) {
      boxes.push(
        [x + s * 5.8, 2.25, z, 1, 4.5, 1, 0, '#a86942'],
        [x + s * 5.8, 4.57, z, 1.3, 0.25, 1.3, 0, ivory],
      );
      for (let j = 0; j < 25; j++)
        boxes.push([x + s * (6.4 + j * 0.36), 1.13, z, 0.07, 2.24, 0.07, 0, metal]);
      for (const y of [0.44, 1.88]) boxes.push([x + s * 10.6, y, z, 9, 0.11, 0.12, 0, metal]);
    }
    boxes.push([x, 4.33, z, 11, 0.22, 0.4, 0, metal]);
    sign(x, 4.34, z + 0.23, 7.2, 'PARQUE O’HIGGINS', 'SANTIAGO');
  }
  const diners = people(T, parent, 9);
  for (const [i, [x, z]] of [
    [-116, -19],
    [-58, -20],
    [18, 12],
  ].entries()) {
    const wide = i === 2,
      w = wide ? 4 : 2.45;
    boxes.push(
      [x, 0.84, z, w, 1, 1.28, 0, wide ? metal : '#da5131'],
      [x, 1.39, z, w + 0.34, 0.11, 1.55, 0, ivory],
    );
    for (let j = -5; j <= 5; j++)
      boxes.push([
        x + (j * (w + 0.57)) / 11,
        2.74,
        z,
        (w + 0.57) / 11,
        0.19,
        2.2,
        0,
        j % 2 ? ivory : '#e05233',
      ]);
    for (const s of [-1, 1]) {
      posts.push([x + s * (w / 2 - 0.11), 2, z, 0.055, 1.54, 0.055, 0, metal]);
      if (!wide) tires.push([x + s * 0.83, 0.39, z + 0.65, 0.31, 0.31, 0.31, 0, '#292c33']);
      posts.push(
        [x + s * 0.45, 1.72, z, 0.23, 0.55, 0.23, 0, '#dc872d'],
        [x + s * 0.45, 2.03, z, 0.26, 0.07, 0.26, 0, ivory],
      );
    }
    sign(
      x,
      2.45,
      z + 1.09,
      w,
      wide ? 'KIOSCO' : 'MOTE CON HUESILLO',
      wide ? 'CAFÉ Y HELADOS' : 'BIEN HELADO',
    );
    diners.draw(i * 3, x, 0.1, z - 1.05, 0, ivory, 0, 'stand', true);
    for (let j = 1; j <= 2; j++)
      diners.draw(
        i * 3 + j,
        x + j * 0.3 - 0.5,
        0.08,
        z + 0.52 + j,
        Math.PI,
        j === 1 ? '#d49135' : '#487591',
        0,
        'stand',
        true,
      );
  }
  diners.freeze();
  for (let j = 0; j < 4; j++) {
    const x = 133 + j * 2.55,
      z = -4;
    for (const side of [-1, 1]) {
      tires.push([x + side * 0.57, 0.46, z, 0.36, 0.36, 0.36, 0, '#16232a']);
      boxes.push([x + side * 0.32, 0.65, z, 0.073, 0.79, 0.07, 0, j % 2 ? '#df5e30' : metal, -side * 0.8]);
    }
    boxes.push(
      [x, 0.9, z, 0.85, 0.064, 0.07, 0, metal],
      [x + 0.4, 1, z, 0.07, 0.5, 0.07, 0, metal],
      [x + 0.4, 1.24, z, 0.06, 0.06, 0.54, 0, metal],
      [x - 0.37, 1.01, z, 0.32, 0.09, 0.15, 0, metal],
    );
  }
  const white = M('#ffffff');
  imesh(B, white, boxes, { parent, range: 230 });
  imesh(cylinder, white, posts, { parent, range: 230 });
  imesh(new T.TorusGeometry(1, 0.072, 4, 14), white, tires, { parent });
}

export function parkLife(T, parent, benches, trees) {
  const visitors = people(T, parent, benches.length + 24);
  const birds = batch(T, parent, new T.IcosahedronGeometry(1), 100);
  const root = new T.Object3D(),
    palette = ['#ecac35', '#4758a9', '#ba454b', '#388273'];
  const flocks = [
    [-72, -51],
    [-110, -12],
    [6, -8],
    [-108, 146],
  ].map(([x, z]) => {
    const tree = trees.reduce((best, p) =>
      Math.hypot(p[0] - x, p[2] - z) < Math.hypot(best[0] - x, best[2] - z) ? p : best,
    );
    return { x, z, tree, start: -100 };
  });
  let last = -1;
  return (time, eye, nearby) => {
    visitors.reset();
    let index = 0;
    const close = (x, z, r) => (eye.x - x) ** 2 + eye.y ** 2 + (eye.z - z) ** 2 < r * r;
    for (let i = 0; i < 6; i++) {
      const route = i % 2 ? across : spine,
        d = (time * 1.18 + i * 71) % route.length;
      for (let j = 0; j < 3; j++) {
        const child = j === 1;
        const { x, z, yaw } = route.at(d + (child ? 0.35 + 0.3 * Math.sin(time * 2) : 0), -0.6 + j * 0.75);
        nearby.push({ x, z });
        if (close(x, z, 160))
          visitors.draw(
            index++,
            x,
            0.15,
            z,
            yaw,
            palette[(i + j) % 4],
            time * (child ? 6 : 4.9),
            child ? 'junior' : 'walk',
            close(x, z, 48),
          );
      }
    }
    for (let j = 0; j < 4; j++) {
      const a = time * 1.35 + j * 1.57;
      const x = 44 + Math.sin(a) * 2.9,
        z = 25 + Math.cos(a) * 2;
      if (close(x, z, 155))
        visitors.draw(index++, x, 0.06, z, a + Math.PI / 2, palette[j], time * 11 + j, 'junior', true);
    }
    benches.forEach(([x, , z, , , , yaw], i) => {
      if (i % 2 || !close(x, z, 145)) return;
      const f = Math.min(1, Math.max(0, (Math.sin(time * 0.29 + i * 3.5) + 0.48) * 5));
      const u = f * f * (3 - 2 * f);
      visitors.draw(
        index++,
        x - 0.54 * (1 - u) * Math.cos(yaw),
        0.07,
        z + 0.54 * (1 - u) * Math.sin(yaw),
        yaw - Math.PI / 2,
        palette[(i / 2) % 4],
        0,
        'rest',
        true,
        null,
        null,
        u,
      );
    });
    visitors.finish();
    for (const flock of flocks) {
      const { x, z, tree } = flock;
      if (time < last) flock.start = -100;
      if (time - flock.start > 12 && nearby.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 15))
        flock.start = time;
      if (!close(x, z, 155)) continue;
      for (let j = 0; j < 5; j++) {
        const dt = time - flock.start - j * 0.08;
        const f = Math.max(0, Math.min(1, dt / 3, (11 - dt) / 3));
        const flying = f > 0 && f < 1;
        const a = j * 2.4;
        root.position.set(
          x + (tree[0] - x) * f + Math.sin(a),
          0.31 + f * (tree[1] + tree[4] * 0.68) + Math.sin(f * Math.PI) * 3,
          z + (tree[2] - z) * f + Math.cos(a),
        );
        root.rotation.y = f
          ? Math.atan2(tree[0] - x, tree[2] - z) + (dt > 8 ? Math.PI : 0)
          : a + 0.3 * Math.sin(time + j);
        root.updateMatrix();
        birds(root, '#687281', 0, 0, 0, 0.115, 0.128, 0.226);
        birds(root, '#384e52', 0, 0.128, 0.16, 0.085, 0.098, 0.089);
        birds(root, '#dfa448', 0, 0.116, 0.25, 0.038, 0.028, 0.063);
        for (const s of [-1, 1]) {
          const flap = flying ? Math.sin(dt * 23) : 0;
          birds(
            root,
            '#495164',
            s * (flying ? 0.251 : 0.091),
            flap * 0.16,
            -0.04,
            flying ? 0.265 : 0.052,
            0.048,
            flying ? 0.105 : 0.184,
            0,
            0,
            s * flap * 0.83,
          );
        }
      }
    }
    birds.finish();
    last = time;
  };
}
