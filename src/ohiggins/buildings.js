// Architectural details use one coloured batch per facade.
function facade(T, helpers, parent) {
  const entries = [];
  const add = (x, y, z, w, h, d, color, angle = 0, tilt = 0) =>
    entries.push([x, y, z, w, h, d, angle, color, tilt]);
  const finish = () => helpers.imesh(helpers.B, helpers.M('#ffffff'), entries, { parent });
  return { add, finish };
}
function plaque(T, parent, label, width, x, y, z, yaw = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#203239';
  ctx.fillRect(0, 0, 1024, 96);
  ctx.fillStyle = '#f3ddb0';
  ctx.font = '600 55px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 512, 66, 990);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const sign = new T.Mesh(new T.PlaneGeometry(width, (width * 96) / 1024), new T.MeshBasicMaterial({ map }));
  sign.position.set(x, y, z);
  sign.rotation.y = yaw;
  parent.add(sign);
}
const pale = '#e8ddc9',
  slate = '#33434d',
  bronze = '#ad9059',
  glass = '#29475a';

export function district(T, helpers, army, museum) {
  const e = facade(T, helpers, army);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const y = 5 + i * 3.15;
      e.add(side * 43.5, y, 17.26, 57, 0.22, 0.55, '#789198');
      e.add(side * 72.1, y, 0, 0.31, 0.25, 34, pale);
    }
    for (let j = 0; j < 9; j++) {
      const x = side * (17 + j * 6.7);
      e.add(x, 2.23, 18.05, 4.85, 3, 0.18, slate);
      e.add(x, 2.3, 18.25, 0.18, 3, 0.21, bronze);
      e.add(x, 16.6, 17.21, 0.12, 24, 0.32, slate);
    }
    for (let i = 0; i < 5; i++) e.add(side * 72.1, 16.37, i * 6.7 - 13.4, 0.65, 25.3, 0.58, pale);
    e.add(side * 14.8, 6.51, 21, 1.18, 11.8, 5, pale);
    e.add(side * 18, 1.02, 31, 4, 1.65, 14, '#557245');
  }
  for (let j = -4; j <= 4; j++) e.add(j * 2.7, 4.1, 21.68, 0.14, 6.7, 0.32, slate);
  for (let j = 0; j < 6; j++) e.add(0, 0.28 + j * 0.18, 28 - j * 0.78, 29, 0.24, 0.82, pale);
  e.add(0, 7.82, 21.68, 27, 0.25, 0.36, slate);
  e.add(0, 31, 0, 90, 1.7, 19, '#849397');
  plaque(T, army, 'EDIFICIO EJÉRCITO BICENTENARIO', 26, 0, 10, 21.81);
  e.finish();

  const m = facade(T, helpers, museum);
  const arches = [];
  function bay(x, z, y, w, h) {
    m.add(x, y, z, w, h, 0.32, glass);
    for (const s of [-1, 1]) m.add(x + s * (w / 2 + 0.12), y, z + 0.08, 0.26, h + 0.36, 0.47, pale);
    m.add(x, y, z + 0.2, 0.12, h, 0.16, bronze);
    m.add(x, y + 0.44, z + 0.2, w, 0.12, 0.16, bronze);
    m.add(x, y - h / 2, z + 0.17, w + 0.86, 0.29, 0.7, pale);
    m.add(x, y + h / 2, z + 0.1, w + 0.68, 0.24, 0.44, pale);
    arches.push([x, y + h / 2, z + 0.2, w / 2 + 0.23, 0.76, 0.21, 0]);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      for (const y of [4.9, 10.88]) bay(side * (13.7 + i * 4.6), 8.65, y, 2.08, 3.81);
    for (let i = -1; i <= 1; i++) for (const y of [4.6, 10.8]) bay(side * 44 + i * 4.4, 20.08, y, 2.42, 3.92);
    for (const y of [1.29, 7.56, 14.84]) m.add(side * 44, y, 20.18, 18.6, 0.49, 0.72, pale);
    for (const x of [35.6, 52.4]) m.add(side * x, 8.2, 20.22, 0.94, 14.74, 0.97, pale);
    for (let i = 0; i < 8; i++)
      m.add(side * 44, 18.2 + i * 0.35, 7, 18.6 - 1.6 * i, 0.4, 25.6 - 1.8 * i, slate);
  }
  for (let i = -1; i <= 1; i++) bay(i * 5.61, 12.36, 4.21, 3.94, 7.12);
  for (let i = -2; i <= 2; i++) bay(i * 3.53, 12.41, 12.82, 2, 3.24);
  for (let i = 0; i < 7; i++) m.add(0, 18.1 + 0.49 * i, 9.5, 22.9 - 3 * i, 0.51, 6.2, pale);
  for (let i = 0; i < 5; i++) m.add(0, 0.25 + 0.1 * i, 15.7 - 0.66 * i, 22, 0.21, 0.7, pale);
  helpers.imesh(new T.TorusGeometry(1, 0.145, 5, 12, Math.PI), helpers.M(pale), arches, { parent: museum });
  plaque(T, museum, 'MUSEO HISTÓRICO Y MILITAR', 19, 0, 9.78, 12.94);
  m.finish();
}

export function grandstand(T, helpers, parent) {
  const f = facade(T, helpers, parent);
  for (let j = 0; j < 10; j++) {
    const x = -23.5 + j * 0.98,
      y = 2.35 + j * 0.43;
    f.add(x, y, 0, 1, 0.37, 129, pale);
    for (let k = -5; k <= 5; k++)
      f.add(x + 0.29, y + 0.42, k * 11.6, 0.21, 0.62, 10.2, j % 3 ? '#547570' : '#3b625f');
  }
  for (let z = -64; z <= 64; z += 4) {
    f.add(-24.1, 2.88, z, 0.1, 1.33, 0.1, slate);
    f.add(-12.52, 14, z, 0.37, 4, 0.28, pale);
    if (z % 8 === 0) f.add(-22.5, 7.29, z, 0.25, 9.45, 0.24, pale);
  }
  for (const y of [2.81, 3.54]) f.add(-24.11, y, 0, 0.14, 0.15, 129, slate);
  f.add(-25.09, 12.15, 0, 0.28, 1.1, 137, '#437165');
  for (const z of [-56, 0, 56]) {
    const h = z === 0 ? 21.56 : 20.4,
      x = z === 0 ? -13.86 : -12.94;
    for (let i = -3; i <= 3; i++) f.add(x, h, z + i * 2, 0.36, 4.64, 0.28, pale);
    f.add(x, h + 2.52, z, 0.65, 0.44, z === 0 ? 29 : 22, pale);
    f.add(x, h - 2.34, z, 0.68, 0.41, z === 0 ? 29 : 22, pale);
  }
  plaque(T, parent, 'CLUB HÍPICO DE SANTIAGO', 22, -25.3, 12.26, 0, -Math.PI / 2);
  f.finish();
}

export function theatre(T, helpers, parent) {
  const f = facade(T, helpers, parent);
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24,
      c = Math.cos(a),
      s = Math.sin(a);
    if (c < -0.93) continue;
    f.add(16.36 * c, 1.64, 16.36 * s, 1.94, 2.62, 0.25, glass, Math.PI / 2 - a);
    f.add(16.48 * c, 3.16, 16.48 * s, 2.26, 0.31, 0.72, pale, Math.PI / 2 - a);
  }
  const path = Array.from(
    { length: 17 },
    (_, i) =>
      new T.Vector3(15.27 * Math.sin((i * Math.PI) / 32), 3 + 10.41 * Math.cos((i * Math.PI) / 32), 0),
  );
  helpers.imesh(
    new T.TubeGeometry(new T.CatmullRomCurve3(path), 16, 0.119, 5),
    helpers.M('#a1acb4'),
    Array.from({ length: 24 }, (_, i) => [0, 0, 0, 1, 1, 1, (i * Math.PI) / 12]),
    { parent },
  );
  f.add(-17.94, 4.29, 0, 6, 0.36, 14, slate);
  for (const side of [-1, 1]) f.add(-20.29, 2, side * 6.1, 0.28, 4.21, 0.28, pale);
  for (let z = -4; z <= 4; z += 2) f.add(-17.8, 1.91, z, 0.26, 3.7, 0.15, pale);
  for (let i = 0; i < 5; i++) f.add(-21 + i * 0.64, 0.14 + i * 0.12, 0, 0.69, 0.28, 11, pale);
  plaque(T, parent, 'TEATRO LA CÚPULA', 13, -21.01, 4.12, 0, -Math.PI / 2);
  f.finish();
}

export function bleachers(T, helpers, parent) {
  const f = facade(T, helpers, parent);
  for (let i = 0; i < 6; i++) {
    const y = 0.95 + i * 0.72,
      z = 9.7 - i * 0.86;
    f.add(0, y, z, 47, 0.4, 0.9, pale);
    for (let k = -3; k <= 3; k++)
      f.add(k * 6.5, y + 0.44, z - 0.24, 5.69, 0.59, 0.18, i % 2 ? '#345670' : '#456985');
  }
  for (let i = 0; i < 3; i++) {
    const z = 4.14 - i * 1.59;
    for (let k = -23; k <= 23; k++) {
      if (k % 7 === 0) continue;
      f.add(k, 4.65, z, 0.84, 0.16, 0.81, '#294c67');
      f.add(k, 4.98, z - 0.36, 0.83, 0.74, 0.15, '#416883');
    }
  }
  for (let x = -23; x <= 23; x += 2) f.add(x, 5.12, 5.47, 0.074, 1.42, 0.08, slate);
  f.add(0, 5.81, 5.47, 46, 0.089, 0.086, slate);
  f.finish();
}

export function infield(T, helpers, parent) {
  const f = facade(T, helpers, parent);
  const shrubs = [];
  for (let i = 0; i < 76; i++) {
    const a = (i * Math.PI) / 38;
    const r = 1 + 0.048 * Math.sin(a * 9);
    shrubs.push([
      -18 + 23 * r * Math.cos(a),
      0.69,
      -26 + 36 * r * Math.sin(a),
      2.3,
      0.77 + Math.sin(i) * 0.31,
      1.71,
      -a,
      i % 2 ? '#53652e' : '#708545',
    ]);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      const z = (j - 5.5) * 11.3;
      f.add(-12 + 49 * s, 0.18, z, 1.68, 0.09, 11.2, '#d0be9a');
      shrubs.push([-12 + 52 * s, 1, z, 1.33, 1.28, 3.31, 0, '#456037']);
    }
  }
  helpers.imesh(helpers.icoLite, helpers.M('#ffffff'), shrubs, { parent });
  for (let j = 0; j < 5; j++) f.add(-18, 6.04 + j * 0.72, 50, 2, 0.08, 18, bronze);
  for (const s of [-1, 1])
    plaque(T, parent, 'CLUB HÍPICO   •   SANTIAGO', 18, -18 + s * 0.94, 10.15, 50, (s * Math.PI) / 2);
  f.finish();
}

export function parkBenches(T, helpers, parent, seats) {
  const f = facade(T, helpers, parent);
  for (const [x, , z, , , , a] of seats) {
    const part = (dx, y, dz, w, h, d, c) =>
      f.add(
        x + dx * Math.cos(a) + dz * Math.sin(a),
        y,
        z - dx * Math.sin(a) + dz * Math.cos(a),
        w,
        h,
        d,
        c,
        a,
      );
    for (const s of [-1, 1]) {
      part(s * 1.18, 1.26, 0, 0.18, 0.62, 0.63, slate);
      part(s * 1.18, 1.83, 0.35, 0.08, 0.84, 0.09, slate);
    }
    for (let j = 0; j < 3; j++) {
      part(0, 1.54, j * 0.21 - 0.21, 3.18, 0.093, 0.18, '#986545');
      part(0, 1.77 + j * 0.19, 0.38, 3.18, 0.15, 0.082, '#a5704f');
    }
  }
  f.finish();
}
