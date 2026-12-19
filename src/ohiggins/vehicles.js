// Local axes: +Z is the nose. Build each rigid part once for the entire fleet.
export function vehicleBatch(T, scene, fleet, bus) {
  const length = bus ? 11.4 : 4.6;
  const width = bus ? 2.48 : 1.86;
  const height = bus ? 3.15 : 1.55;
  const body = [],
    details = [],
    lights = [],
    wheels = [];
  const glass = '#203747',
    rubber = '#161b20',
    silver = '#bcc5ca';
  const box = new T.BoxGeometry();
  function panel(parts, color, x, y, z, w, h, d, top = 1, shift = 0, geo = box) {
    const g = geo.clone().scale(w, h, d);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * top, p.getY(i), p.getZ(i) * top + shift);
    }
    g.translate(x, y, z);
    parts.push([g, new T.Color(color)]);
  }
  const paint = '#ffffff';
  const r = bus ? 0.49 : 0.33;
  const tire = new T.CylinderGeometry(1, 1, 1, 12).rotateZ(Math.PI / 2);
  for (const sign of [-1, 1]) {
    const z = sign * (bus ? 3.48 : 1.43);
    panel(wheels, rubber, 0, r, z, width + 0.045, r, r, 1, 0, tire);
    panel(wheels, silver, 0, r, z, width + 0.064, r * 0.56, r * 0.56, 1, 0, tire);
    for (const end of [-1, 1]) {
      panel(
        lights,
        end > 0 ? '#fff3ca' : '#ff2c19',
        sign * width * 0.35,
        bus ? 0.83 : 0.65,
        end * length * 0.5,
        width * 0.2,
        0.16,
        0.046,
      );
    }
  }
  panel(details, rubber, 0, 0.29, 0, width * 0.95, 0.16, length * 0.94);
  panel(details, silver, 0, 0.47, -length * 0.5, 0.44, 0.14, 0.035);
  if (bus) {
    panel(body, paint, 0, 0.93, 0, width, 1.31, length);
    panel(details, glass, 0, 2.17, 0, width * 0.995, 1.21, length - 0.03);
    panel(details, '#f1f2ed', 0, 2.91, 0, width, 0.3, length, 0.96);
    panel(details, silver, 0, 3.11, -1, 1.78, 0.18, 3.8);
    panel(details, rubber, 0, 2.57, 5.7, 2.29, 0.38, 0.06);
    panel(lights, '#ffb52c', 0, 2.58, 5.74, 1.3, 0.09, 0.025);
    panel(details, glass, 0, 1.44, 5.7, 2.36, 0.42, 0.05);
    for (let i = -4; i <= 4; i++) panel(details, rubber, 0, 2.17, i * 1.21, width + 0.01, 1.2, 0.085);
    for (const z of [-4.64, 0, 4.68]) {
      panel(details, rubber, -1.25, 1.56, z, 0.06, 2.4, 1.34);
      for (const s of [-1, 1]) panel(details, '#39505b', -1.29, 1.61, z + s * 0.31, 0.04, 2.07, 0.52);
    }
    for (let i = 0; i < 5; i++) panel(details, rubber, 0, 1.02 + i * 0.1, -5.71, 1.74, 0.05, 0.035);
  } else {
    panel(body, paint, 0, 0.6, 0, width, 0.63, length, 0.96);
    panel(body, paint, 0, 0.92, -0.11, width * 0.96, 0.16, 4.18, 0.93);
    panel(details, glass, 0, 1.22, -0.14, 1.72, 0.58, 3.27, 0.69, -0.12);
    panel(body, paint, 0, 1.52, -0.26, 1.27, 0.09, 2.35, 0.93);
    panel(body, paint, 0, 1.23, -0.15, 1.75, 0.55, 0.11, 0.69);
    panel(details, rubber, 0, 0.55, 2.3, 0.78, 0.21, 0.045);
    for (const side of [-1, 1]) panel(body, paint, side * 0.93, 1.08, 0.91, 0.24, 0.13, 0.19);
  }

  // Merge into three geometry buffers so paint, trim and lamps need only three draws.
  function batch(parts, material) {
    const positions = [],
      colors = [];
    for (const [geometry, color] of parts) {
      const pos = geometry.attributes.position;
      for (const i of geometry.index.array) {
        positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
        colors.push(color.r, color.g, color.b);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new T.InstancedMesh(geo, material, fleet.length);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }
  const shell = batch(
    body,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.19 }),
  );
  const trim = batch(details, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.51 }));
  const lamps = batch(lights, new T.MeshBasicMaterial({ vertexColors: true }));
  const tires = batch(wheels, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
  const shade = new T.InstancedMesh(
    new T.PlaneGeometry(width * 1.06, length * 1.02).rotateX(-Math.PI / 2).translate(0, 0.015, 0),
    new T.MeshBasicMaterial({ color: '#09131d', transparent: true, opacity: 0.42, depthWrite: false }),
    fleet.length,
  );
  shade.frustumCulled = false;
  scene.add(shade);
  // Far traffic uses the same footprint and paint without subpixel trim.
  const distant = new T.InstancedMesh(
    new T.BoxGeometry(width, height * 0.8, length).translate(0, height * 0.5, 0),
    new T.MeshStandardMaterial({ roughness: 0.5 }),
    fleet.length,
  );
  distant.frustumCulled = false;
  scene.add(distant);
  const colors = fleet.map((v) => new T.Color(v.color));
  const parts = [shell, trim, lamps, shade];
  let near = 0,
    far = 0;
  let close = 0;

  const pose = new T.Object3D();
  return {
    place(i, v, x, y, z, yaw, eye) {
      pose.position.set(x, y, z);
      pose.rotation.y = yaw;
      pose.scale.set(v.w / width, v.h / height, v.len / length);
      pose.updateMatrix();
      const dist2 = (x - eye.x) ** 2 + (z - eye.z) ** 2 + (y - eye.y) ** 2;
      if (dist2 > (bus ? 365 : 218) ** 2) {
        distant.setColorAt(far, colors[i]);
        distant.setMatrixAt(far++, pose.matrix);
        return;
      }
      shell.setColorAt(near, colors[i]);
      for (const mesh of parts) mesh.setMatrixAt(near, pose.matrix);
      near++;
      if ((x - eye.x) ** 2 + (z - eye.z) ** 2 + (y - eye.y) ** 2 < 155 ** 2)
        tires.setMatrixAt(close++, pose.matrix);
    },
    illuminate(night) {
      lamps.material.color.setScalar(0.59 + night * 0.6);
    },
    finish() {
      distant.count = far;
      distant.instanceMatrix.needsUpdate = true;
      if (distant.instanceColor) distant.instanceColor.needsUpdate = true;
      if (shell.instanceColor) shell.instanceColor.needsUpdate = true;
      tires.count = close;
      tires.instanceMatrix.needsUpdate = true;
      close = 0;
      for (const mesh of parts) {
        mesh.count = near;
        mesh.instanceMatrix.needsUpdate = true;
      }
      near = far = 0;
    },
  };
}
