export { lakeMirror } from '../engine/reflections.js?v=46.2026.12.19.13.42';
export function pondLife(T, parent, helpers, boats) {
  const { M, imesh, icoLite } = helpers;
  const duckParts = [],
    pads = [],
    flowers = [];
  for (let i = 0; i < 44; i++) {
    const angle = i * 2.4,
      r = 1 + Math.sqrt(i) * 0.57;
    const x = -29 + r * Math.cos(angle),
      z = 9 + r * Math.sin(angle);
    pads.push([x, 0.328 + i * 0.0005, z, 0.52, 0.016, 0.42, angle, i % 2 ? '#609243' : '#4b793b']);
    if (i % 6 === 0) flowers.push([x, 0.44, z, 0.2, 0.15, 0.2, angle, '#ffc0b9']);
  }
  const paint = M('#ffffff');
  imesh(new T.CylinderGeometry(1, 1, 1, 9), paint, pads, { parent });
  imesh(icoLite, paint, flowers, { parent });
  for (let i = 0; i < 6; i++) {
    const x = i ? Math.sin(i * 3) * 1.22 : 0,
      z = -i * 1.08,
      s = i ? 0.73 : 1;
    duckParts.push(
      [x, 0.49, z, 0.27 * s, 0.24 * s, 0.5 * s, 0, i % 2 ? '#956844' : '#ded5bf'],
      [x, 0.72, z + 0.3 * s, 0.176 * s, 0.2 * s, 0.18 * s, 0, i % 2 ? '#725239' : '#225444'],
      [x, 0.715, z + 0.51 * s, 0.09, 0.052, 0.14, 0, '#f4a62e'],
    );
  }
  const ducks = imesh(new T.IcosahedronGeometry(1, 1), paint, duckParts, { parent });
  const wakes = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: '#cef4ee', transparent: true, opacity: 0.46, depthWrite: false }),
    boats.length * 8,
  );
  wakes.frustumCulled = false;
  parent.add(wakes);
  const d = new T.Object3D();
  return (t) => {
    const a = t * 0.075;
    ducks.rotation.z = 0.041 * Math.sin(t * 3);
    for (let i = 0; i < 6; i++) {
      const [x, , z] = duckParts[i * 3];
      const scale = i ? 0.73 : 1,
        bob = 0.026 * Math.cos(t * 3 + i);
      const dip = 0.16 * Math.max(0, Math.sin(t * 0.95 + i * 2)) ** 12;
      for (let j = 0; j < 3; j++) {
        const entry = duckParts[i * 3 + j];
        d.position.set(
          x + 0.26 * Math.sin(t * 0.93 + i),
          entry[1] + bob - (j ? dip : 0),
          z + (j === 1 ? 0.3 : j ? 0.51 : 0) * scale + 0.18 * Math.cos(i + t * 1.4),
        );
        d.rotation.set(j ? dip * 3 : 0, 0, 0);
        d.scale.set(entry[3], entry[4], entry[5]);
        d.updateMatrix();
        ducks.setMatrixAt(i * 3 + j, d.matrix);
      }
    }
    ducks.instanceMatrix.needsUpdate = true;
    ducks.position.set(-12 + 4 * Math.sin(a), 0, 25 + 1.8 * Math.cos(a));
    ducks.rotation.y = Math.atan2(4 * Math.cos(a), -1.8 * Math.sin(a));
    let k = 0;
    for (const b of boats)
      for (const side of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const back = 1.38 + j * 0.9 + ((t * 0.95) % 0.9);
          const phase =
            b.angle -
            (Math.sign(b.speed) * back) / Math.hypot(b.rx * Math.sin(b.angle), b.rz * Math.cos(b.angle));
          const yaw = Math.atan2(-b.rx * Math.sin(phase) * b.speed, b.rz * Math.cos(phase) * b.speed);
          d.position.set(b.rx * Math.cos(phase), 0.326, b.rz * Math.sin(phase));
          d.rotation.y = yaw;
          d.translateX(side * (0.5 + back * 0.24));
          d.rotation.y -= side * 0.24;
          d.scale.set(0.17 - 0.032 * j, 1, 0.77);
          d.updateMatrix();
          wakes.setMatrixAt(k++, d.matrix);
        }
    wakes.instanceMatrix.needsUpdate = true;
  };
}
