// Size, coat, ears, muzzle and chest, collar.
const coats = [
  [1, '#bc8149', '#724228', '#ffe1af', '#bd3035'],
  [0.86, '#403630', '#241e1b', '#bb8757', '#2eb2af'],
  [1.08, '#d49749', '#a76631', '#ffe4ba', '#366292'],
  [0.73, '#f2dfb9', '#bb8c61', '#fff8ed', '#c6533b'],
];
const tau = Math.PI * 2;

const wrap = (v, n) => ((v % n) + n) % n;

// Each paw stays at its contact point for 60% of the cycle.
// The hind paw on each side lands just before the forepaw.
export function footfall(distance, stride, leg) {
  const phase = wrap(distance / stride + [0, 0.5, 0.21, 0.71][leg], 1);
  const swing = Math.max(0, (phase - 0.6) / 0.4);
  const advance = swing * swing * (3 - 2 * swing);
  return { anchor: distance + stride * (0.3 - phase + advance), lift: 16 * (swing * (1 - swing)) ** 2 };
}

// Average the path on either side of a corner so the dog turns progressively.
export function dogPose(route, d, dir, i, verge = 0) {
  const offset = -dir * (1.77 + 2.82 * verge + 0.14 * (1 - verge) * Math.sin(0.94 * d + i));
  const a = route.at(d - 0.95, offset),
    b = route.at(d + 0.95, offset);
  const yaw = Math.atan2(dir * (b.x - a.x), dir * (b.z - a.z)) - 0.132 * Math.cos(0.94 * d + i);
  return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, yaw };
}

export function dogWalks(T, parent, M, route, moving, colors) {
  const ground = route.ground ?? 0.145;
  const close = new T.SphereGeometry(1, 10, 8),
    far = new T.IcosahedronGeometry(1, 0);
  const material = M('#ffffff');
  const packs = coats.map(() => {
    const mesh = new T.InstancedMesh(close, material, 48);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.boundingSphere = new T.Sphere(new T.Vector3(), 3);
    parent.add(mesh);
    return mesh;
  });
  const shadows = new T.InstancedMesh(
    new T.CircleGeometry(1, 12).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: '#15161c', transparent: true, opacity: 0.23, depthWrite: false }),
    20,
  );
  shadows.frustumCulled = false;
  parent.add(shadows);
  let bodies, shadowCount;
  function shadow(x, z, w, l) {
    part.position.set(x, 0.019, z);
    part.scale.set(w, 1, l);
    part.rotation.set(0, 0, 0);
    part.updateMatrix();
    shadows.setMatrixAt(shadowCount++, part.matrix.premultiply(root.matrix));
  }
  const part = new T.Object3D(),
    root = new T.Object3D(),
    color = new T.Color();
  const hand = new T.Vector3(),
    collar = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    delta = new T.Vector3();
  let count = 0,
    paint = true;
  function write(tint) {
    part.updateMatrix();
    part.matrix.premultiply(root.matrix);
    bodies.setMatrixAt(count, part.matrix);
    if (paint) bodies.setColorAt(count, color.set(tint));
    count++;
  }
  function oval(tint, x, y, z, w, h, l, pitch = 0) {
    part.position.set(x, y, z);
    part.scale.set(w, h, l);
    part.rotation.set(pitch, 0, 0);
    write(tint);
  }
  function link(tint, x, y, z, X, Y, Z, r) {
    part.position.set((x + X) / 2, (y + Y) / 2, (z + Z) / 2);
    delta.set(X - x, Y - y, Z - z);
    part.scale.set(r, delta.length() / 2 + r * 0.67, r);
    part.quaternion.setFromUnitVectors(up, delta.normalize());
    write(tint);
  }
  return (time, eye) => {
    shadowCount = 0;
    for (const [i, [size, coat, ear, bib, band]] of coats.entries()) {
      count = 0;
      bodies = packs[i];
      const dir = i % 2 ? 1 : -1,
        cycle = (time + i * 4) % 24,
        sniff = Math.max(0, Math.min(1, (cycle - 20) * 2, (23 - cycle) * 2)),
        dist = (time - 3 * Math.floor((time + i * 4) / 24) - Math.max(0, Math.min(3, cycle - 20))) * 1.35;
      const d = wrap(dist * dir + i * 93, route.length);
      // Approach the grass over several strides, pause, then rejoin the path.
      const f = Math.max(0, Math.min(1, (cycle - 15) / 5, (28 - cycle) / 5));
      const u = cycle < 4 ? (4 - cycle) / 5 : f;
      const verge = u * u * (3 - 2 * u);
      const owner = route.at(d, -dir * (0.86 + 2.54 * verge));
      moving.draw(
        i + 10,
        owner.x,
        ground,
        owner.z,
        owner.yaw + (dir < 0 ? Math.PI : 0),
        colors[i],
        dist * 4.12,
        sniff ? 'stand' : 'walk',
        (owner.x - eye.x) ** 2 + (owner.z - eye.z) ** 2 + eye.y ** 2 < 70 ** 2,
        null,
        hand,
      );
      const lead = 0.86 + 0.12 * Math.sin(dist * 1.23 + i);
      const stride = 0.96 * size,
        travel = dist + lead + (i * stride) / tau,
        phase = (tau * travel) / stride;
      const center = d + lead * dir;
      const pose = dogPose(route, center, dir, i, verge);
      root.position.set(pose.x, ground, pose.z);
      root.rotation.y = pose.yaw;
      root.scale.setScalar(size);
      root.updateMatrix();
      bodies.boundingSphere.center.copy(root.position);
      const near = eye.distanceToSquared(root.position) < 65 ** 2;
      bodies.geometry = near ? close : far;
      shadow(0, 0.045, 0.183, 0.488);
      const sway = 0.016 * Math.cos(phase),
        hip = 0.445 + 0.014 * Math.sin(2 * phase);
      const shoulder = 0.47 - 0.115 * sniff - 0.012 * Math.sin(2 * phase + 0.4);
      oval(coat, sway, hip, -0.205, 0.146, 0.16, 0.193);
      oval(coat, 0, 0.46 + 0.008 * Math.sin(2 * phase), 0, 0.138, 0.152, 0.316);
      oval(coat, -sway, shoulder, 0.186, 0.159, 0.201, 0.188);
      oval(bib, -sway, shoulder - 0.045, 0.293, 0.105, 0.149, 0.096);
      const glance = 0.054 * Math.sin(1.5 * dist + i),
        nod = 0.015 * Math.cos(2 * phase) - 0.064 * Math.max(0, Math.sin(0.97 * dist + i)) ** 6;
      const head = 0.708 + nod - sniff * (0.506 + 0.021 * Math.sin(12 * time));
      link(coat, -sway, shoulder, 0.205, glance, head, 0.378, 0.122);
      oval(coat, glance, head, 0.389, 0.146, 0.147, 0.159);
      oval(bib, glance, head - 0.044 - 0.039 * sniff, 0.523, 0.096, 0.078, 0.12);
      if (near) {
        oval(band, glance * 0.55, 0.595 + nod * 0.5 - 0.25 * sniff, 0.3, 0.136, 0.036, 0.13, 0.56);
        oval('#201c1b', glance, head - 0.013 - 0.09 * sniff, 0.626, 0.055, 0.04, 0.036);
        for (const side of [-1, 1]) {
          oval('#201b16', glance + side * 0.075, head + 0.015, 0.52, 0.022, 0.025, 0.021);
          oval(
            ear,
            glance + side * 0.128,
            head + (i === 1 ? 0.111 : -0.028),
            0.356,
            0.049,
            0.119,
            0.075,
            (i === 1 ? 0.32 : -0.24) + 0.14 * Math.sin(phase * 2),
          );
        }
        // The tail bends more at the tip and wags independently of foot cadence.
        let tx = sway,
          ty = hip + 0.065,
          tz = -0.322;
        for (let j = 0; j < 5; j++) {
          const yaw = (0.32 + 0.1 * j) * Math.sin(time * 6.8 + i - j * 0.38);
          const pitch = 0.19 + 0.13 * j + 0.18 * Math.cos(time * 3.4 + i);
          const x = tx + 0.086 * Math.sin(yaw),
            y = ty + 0.086 * Math.sin(pitch),
            z = tz - 0.086 * Math.cos(yaw) * Math.cos(pitch);
          link(j === 4 ? bib : coat, tx, ty, tz, x, y, z, 0.05 - j * 0.006);
          tx = x;
          ty = y;
          tz = z;
        }
      }
      for (let leg = 0; leg < 4; leg++) {
        const front = leg >= 2,
          side = leg % 2 ? 1 : -1;
        const { anchor, lift } = footfall(travel, stride, leg);
        const contact = dogPose(route, center + dir * (anchor - travel), dir, i, verge);
        const dx = (contact.x - pose.x) / size,
          dz = (contact.z - pose.z) / size;
        const ax = 0.098 * side,
          az = front ? 0.216 : -0.211,
          ay = front ? shoulder : hip;
        const turn = contact.yaw - pose.yaw;
        const px =
          ax * Math.cos(turn) + az * Math.sin(turn) + dx * Math.cos(pose.yaw) - dz * Math.sin(pose.yaw);
        const pz =
          az * Math.cos(turn) - ax * Math.sin(turn) + dx * Math.sin(pose.yaw) + dz * Math.cos(pose.yaw);
        const py = 0.038 + 0.095 * lift;
        // Two equal links intersect at the elbow (rearward) or knee (forward).
        const h = ay - py,
          l = pz - az,
          r = Math.hypot(h, l);
        const bend = (front ? -1 : 1) * Math.sqrt(Math.max(0.0004, 0.259 ** 2 - (r * r) / 4));
        const ky = (ay + py) / 2 + (bend * l) / r,
          kz = (az + pz) / 2 + (bend * h) / r,
          kx = (ax + px) / 2;
        link(coat, ax, ay, az, kx, ky, kz, front ? 0.058 : 0.074);
        link(coat, kx, ky, kz, px, py, pz, 0.038);
        shadow(px, pz + 0.028, 0.055 - 0.021 * lift, 0.086 - 0.03 * lift);
        oval(bib, px, py, pz + 0.028, 0.049, 0.038, 0.078);
      }
      if (near) {
        // Local leash endpoints follow the actual hand and the back of the collar.
        hand
          .sub(root.position)
          .applyQuaternion(part.quaternion.copy(root.quaternion).invert())
          .divideScalar(size);
        collar.set(glance * 0.55, 0.67 + nod * 0.5 - 0.25 * sniff, 0.214);
        const sag =
          Math.min(0.31, 0.45 * Math.sqrt(Math.max(0, 1.87 ** 2 - (size * hand.distanceTo(collar)) ** 2))) /
          size;
        let x = collar.x,
          y = collar.y,
          z = collar.z;
        for (let j = 1; j <= 9; j++) {
          const t = j / 9;
          delta.lerpVectors(collar, hand, t);
          const X = delta.x,
            Y = delta.y - 4 * t * (1 - t) * sag,
            Z = delta.z;
          link('#3f3029', x, y, z, X, Y, Z, 0.013 / size);
          x = X;
          y = Y;
          z = Z;
        }
      }
      bodies.count = count;
      bodies.instanceMatrix.needsUpdate = true;
    }
    shadows.count = shadowCount;
    shadows.instanceMatrix.needsUpdate = true;
    paint = false;
  };
}
