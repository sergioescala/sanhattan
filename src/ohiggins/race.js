// World coordinates. The southern edge of the grounds must stay north of Rondizzoni.
export const club = { x: -520, z: 55, stand: 123, halfDepth: 180 };
const tau = 2 * Math.PI;

// Advance by arc length so the field doesn't accelerate on the long sides.
export function racePose(i, time) {
  const lane = 0.81 + i * 0.025;
  const rx = 112 * lane,
    rz = 162 * lane;
  const distance = 15.1 * time + 2.8 * Math.sin(0.37 * time + i) - 2.3 * i;
  // Reparameterize the ellipse using the first two harmonics of its speed.
  const e = (rz - rx) / (rz + rx);
  const mean = (rx + rz) * 0.5 * (1 + (e * e) / 4);
  let angle = distance / mean;
  for (let k = 0; k < 3; k++) {
    const arc =
      angle * mean + (rx + rz) * (0.25 * e * Math.sin(2 * angle) - ((e * e) / 32) * Math.sin(4 * angle));
    angle -= (arc - distance) / Math.hypot(rx * Math.sin(angle), rz * Math.cos(angle));
  }
  return {
    x: -12 + rx * Math.cos(angle),
    z: rz * Math.sin(angle),
    yaw: Math.atan2(-rx * Math.sin(angle), rz * Math.cos(angle)),
    phase: (distance * tau) / 7.35 + i,
  };
}

export function buildRace(T, parent) {
  const coats = ['#75422b', '#492c1c', '#a75428', '#322724', '#b97b51'];
  const silks = ['#e63946', '#327ee5', '#ffb703', '#2a9d8f', '#9b5de5'];
  const mesh = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshStandardMaterial(), 5 * 40);
  mesh.boundingSphere = new T.Sphere(new T.Vector3(-12, 1, 0), 155);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.castShadow = true;
  const shade = new T.InstancedMesh(
    new T.CircleGeometry(1, 14).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: '#192115', transparent: true, opacity: 0.31, depthWrite: false }),
    coats.length,
  );
  shade.boundingSphere = mesh.boundingSphere.clone();
  parent.add(mesh, shade);
  const root = new T.Object3D(),
    part = new T.Object3D(),
    matrix = new T.Matrix4(),
    color = new T.Color();
  let index, last;
  function oval(tint, x, y, z, w, h, d, pitch = 0) {
    part.position.set(x, y, z);
    part.rotation.x = pitch;
    part.scale.set(w, h, d);
    part.updateMatrix();
    mesh.setMatrixAt(index, matrix.multiplyMatrices(root.matrix, part.matrix));
    if (last === undefined) mesh.setColorAt(index, color.set(tint));
    index++;
  }
  function update(time) {
    if (last === time) return;
    index = 0;
    coats.forEach((coat, i) => {
      const { x, z, yaw, phase } = racePose(i, time);
      root.position.set(x, 0.13, z);
      root.rotation.y = yaw;
      root.updateMatrix();
      part.position.set(0, 0, 0);
      part.rotation.x = 0;
      part.scale.set(0.54, 1, 1.55);
      part.updateMatrix();
      shade.setMatrixAt(i, matrix.multiplyMatrices(root.matrix, part.matrix));
      const dark = '#251c1a',
        silk = silks[i],
        lift = 0.083 * Math.cos(phase) + 0.022 * Math.cos(phase * 2),
        y = 1.36 + lift;
      oval(coat, 0, y, 0, 0.36, 0.377, 0.94);
      oval(coat, 0, y + 0.31, 0.8, 0.24, 0.61, 0.27, 0.56);
      oval(dark, 0, y + 0.48, 0.63, 0.12, 0.52, 0.13, 0.56);
      oval(coat, 0, y + 0.69, 1.24, 0.2, 0.21, 0.43, 0.5 + lift);
      oval(dark, 0, y + 0.52, 1.56, 0.16, 0.15, 0.16);
      oval(dark, 0, y - 0.07, -1.24, 0.12, 0.12, 0.58, -0.29 + lift);
      oval(silk, 0, y + 0.35, 0, 0.39, 0.115, 0.49);
      oval(silk, 0, y + 0.72, 0.21, 0.24, 0.42, 0.2, 0.98 - lift);
      oval('#d5a47e', 0, y + 0.94, 0.58, 0.15, 0.18, 0.16);
      oval(silk, 0, y + 1.04, 0.58, 0.18, 0.12, 0.21);
      for (const side of [-1, 1]) {
        for (const end of [-1, 1]) {
          const flex = Math.cos(phase + side * 0.42 + (end < 0 ? 2.58 : 0));
          oval(
            coat,
            0.157 * side,
            y - 0.035 + 0.04 * flex,
            end * 0.614,
            0.22,
            0.36 + 0.03 * flex,
            0.385,
            end * 0.24 + 0.16 * flex,
          );
        }
        oval(coat, 0.12 * side, y + 0.91, 1.05, 0.054, 0.13, 0.07, 0.23);
        oval('#faf6e6', 0.34 * side, y + 0.32, 0.16, 0.105, 0.14, 0.32, 0.45);
        oval(dark, 0.37 * side, y + 0.09, 0.21, 0.09, 0.25, 0.09, 0.35);
        oval(silk, 0.205 * side, y + 0.66, 0.62, 0.073, 0.08, 0.29, 0.39);
        for (const end of [-1, 1]) {
          const a = phase + side * 0.42 + (end < 0 ? 2.58 : 0);
          const hip = 0.67 * end,
            foot = hip - 0.64 * Math.sin(a);
          const ground = 0.091 + 0.43 * Math.max(0, -Math.cos(a));
          const knee = (hip + foot) * 0.5 + end * (0.12 + 0.15 * Math.max(0, -Math.cos(a)));
          const mid = (ground + y - 0.12) * 0.5;
          const limb = (z1, y1, z2, y2, r) =>
            oval(
              coat,
              0.215 * side,
              (y1 + y2) / 2,
              (z1 + z2) / 2,
              r,
              Math.hypot(z2 - z1, y2 - y1) * 0.55,
              r,
              Math.atan2(z1 - z2, y1 - y2),
            );
          limb(hip, y, knee, mid, 0.14);
          limb(knee, mid, foot, ground, 0.076);
          oval(dark, 0.215 * side, ground, foot, 0.092, 0.09, 0.135);
        }
      }
    });
    shade.instanceMatrix.needsUpdate = true;
    mesh.count = index;
    mesh.instanceMatrix.needsUpdate = true;
    last = time;
  }
  update(0);
  return update;
}
