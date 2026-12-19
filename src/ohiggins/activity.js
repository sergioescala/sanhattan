// Local transforms are written into shared buffers, even for articulated pieces.
export function batch(T, parent, geometry, capacity, material = new T.MeshStandardMaterial()) {
  const mesh = new T.InstancedMesh(geometry, material, capacity),
    o = new T.Object3D(),
    tint = new T.Color();
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(mesh);
  let n = 0;
  function add(root, color, x, y, z, w, h, d, pitch = 0, yaw = 0, roll = 0) {
    o.position.set(x, y, z);
    o.rotation.set(pitch, yaw, roll, 'YXZ');
    o.scale.set(w, h, d);
    o.updateMatrix();
    if (root) o.matrix.premultiply(root.matrix);
    mesh.setColorAt(n, tint.set(color));
    mesh.setMatrixAt(n++, o.matrix);
  }
  add.finish = () => {
    mesh.count = n;
    n = 0;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  return add;
}

// Integrate the travel time once along equal arc-length samples. Chain lift,
// gravitational potential and station braking determine the speed profile.
export function rideClock(curve) {
  const times = [0],
    count = 480,
    step = curve.getLength() / count;
  for (let j = 0; j < count; j++) {
    const { x, y, z } = curve.getPointAt((j + 0.5) / count);
    const free = Math.sqrt(54 + 2 * 9.81 * Math.max(0, 26.5 - y));
    const brake = Math.max(0, 1 - Math.hypot(x + 127, z + 156) / 22);
    const lift = Math.min(1, Math.max(0, (z + 176) / 12)) * Math.min(1, Math.max(0, (-x - 133) / 15));
    const speed = free + (5 - free) * Math.max(brake, lift);
    times.push(times[j] + step / speed);
  }
  const period = times[count];
  return (t) => {
    const s = t % period;
    let l = 0,
      r = count;
    while (r - l > 1) {
      const m = (l + r) >> 1;
      if (times[m] <= s) l = m;
      else r = m;
    }
    const dt = times[r] - times[l];
    return { u: (l + (s - times[l]) / dt) / count, speed: step / dt, period };
  };
}

export function pedalFleet(T, parent, boats) {
  const round = batch(T, parent, new T.IcosahedronGeometry(1, 1), boats.length * 15),
    box = batch(T, parent, new T.BoxGeometry(), boats.length * 22);
  const root = new T.Object3D();
  const cream = '#fff5d7',
    navy = '#193951';
  return (t) => {
    for (const [i, b] of boats.entries()) {
      b.angle = (i * 2 * Math.PI) / boats.length + t * b.speed;
      const a = b.angle,
        yaw = Math.atan2(-b.rx * Math.sin(a), b.rz * Math.cos(a));
      root.position.set(b.rx * Math.cos(a), 0.32 + 0.025 * Math.sin(t * 2 + i), b.rz * Math.sin(a));
      root.rotation.set(0.022 * Math.cos(2 * t + i), yaw, 0.047 * Math.sin(t * 1.65 + i), 'YXZ');
      root.updateMatrix();
      box(root, cream, 0, 0.24, 0, 1.43, 0.16, 2.45);
      box(root, navy, 0, 0.4, -0.43, 1.25, 0.16, 0.62);
      box(root, b.tint, 0, 0.68, -0.72, 1.3, 0.66, 0.13, -0.16);
      for (const s of [-1, 1]) {
        round(root, b.tint, s * 0.64, 0.12, 0, 0.32, 0.35, 1.68);
        round(root, cream, s * 0.64, 0.27, 0, 0.326, 0.111, 1.59);
        box(root, cream, s * 0.72, 0.46, -0.05, 0.09, 0.12, 2.05);
        const x = s * 0.31,
          skin = s > 0 ? '#bd8056' : '#ebba8c';
        round(root, s > 0 ? navy : cream, x, 0.79, -0.32, 0.19, 0.35, 0.16, 0.11);
        round(root, skin, x, 1.23, -0.27, 0.147, 0.172, 0.15);
        round(root, i % 2 ? '#48281c' : '#e7a128', x, 1.34, -0.27, 0.162, 0.096, 0.17);
        box(root, '#ff782c', x, 0.86, -0.18, 0.33, 0.39, 0.09);
        for (const sign of [-1, 1]) {
          const pedal = Math.sin(t * 5.2 + i + s) * sign;
          box(root, navy, x + 0.09 * sign, 0.57 + 0.067 * pedal, -0.018, 0.135, 0.15, 0.53, -0.25 * pedal);
          box(
            root,
            navy,
            x + 0.09 * sign,
            0.467 + 0.063 * pedal,
            0.36,
            0.12,
            0.11,
            0.42,
            0.57 - 0.28 * pedal,
          );
          box(root, skin, x + 0.176 * sign, 0.855, -0.13, 0.079, 0.09, 0.39, 0.41);
        }
      }
      for (const s of [-1, 1]) {
        round(root, navy, s * 0.64, 0.11, -1.02, 0.23, 0.32, 0.31);
        round(root, cream, s * 0.66, 0.145, -1.02, 0.24, 0.21, 0.21);
      }
      box(root, b.tint, 0, 0.42, 1.04, 1.3, 0.24, 0.42);
      box(root, navy, 0, 0.91, 0.09, 0.6, 0.048, 0.05);
      box(root, navy, 0, 0.65, 0.31, 0.05, 0.68, 0.05, -0.68);
    }
    box.finish();
    round.finish();
  };
}

// Small bumper-boat basin beside the midway.
export function splashRide(T, parent, helpers) {
  const group = new T.Group();
  group.position.set(-99, 0, -140);
  parent.add(group);
  const { M, cylinder, mesh } = helpers;
  mesh(cylinder, M('#dedac5'), 0, 0.35, 0, 7.5, 0.53, 7.5, group);
  mesh(cylinder, M('#39adc5', { roughness: 0.18 }), 0, 0.59, 0, 7, 0.1, 7, group);
  const parts = batch(T, group, new T.IcosahedronGeometry(1, 1), 24);
  const spray = batch(T, group, new T.OctahedronGeometry(0.075), 48);
  const root = new T.Object3D();
  return (t) => {
    for (let i = 0; i < 4; i++) {
      const a = t * 0.45 + (i * Math.PI) / 2,
        r = 4 + 0.55 * Math.sin(t + i);
      root.position.set(r * Math.cos(a), 0.72, r * Math.sin(a));
      root.rotation.y = -a;
      root.updateMatrix();
      parts(root, '#263443', 0, 0, 0, 1.19, 0.32, 1.19);
      parts(root, i % 2 ? '#ff6245' : '#fec330', 0, 0.26, 0, 0.95, 0.28, 0.95);
      parts(root, '#20698d', 0, 0.72, 0, 0.26, 0.39, 0.23);
      parts(root, '#e1ab81', 0, 1.16, 0, 0.185, 0.21, 0.18);
      parts(root, '#453231', 0, 1.29, -0.03, 0.2, 0.13, 0.19);
      parts(root, '#ffae3c', 0, 0.69, 0.11, 0.265, 0.31, 0.135);
      for (let j = 0; j < 12; j++) {
        const f = (j / 12 + t * 1.65) % 1;
        spray(
          root,
          '#e1fbff',
          (j % 2 ? 1 : -1) * (0.55 + f),
          0.08 + f * (1 - f) * (1 + (j % 4) * 0.4),
          -0.8 - f,
          1 - f,
          1.5 - f,
          1 - f,
        );
      }
    }
    parts.finish();
    spray.finish();
  };
}
