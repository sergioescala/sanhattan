const skin = ['#ad7050', '#edb890', '#8e5438', '#d49870', '#f3c6a0'];
const hair = ['#271e1b', '#543328', '#332723', '#b78a53', '#382519', '#77655b'];
const pants = ['#263748', '#455970', '#59483c', '#2f3037'];
const shoes = '#272830';

// Feet and hands are specified in local coordinates, facing +Z.
export function gait(phase, bike, still, side) {
  if (still) return [0, 0.065];
  if (bike) return [0.095 + side * 0.165 * Math.sin(phase), 0.365 + side * 0.165 * Math.cos(phase)];
  return [side * 0.295 * Math.sin(phase), 0.065 + 0.15 * Math.max(0, side * Math.cos(phase))];
}

export function people(T, parent, capacity, bikes = 0, ceremonial = false) {
  const group = new T.Group();
  parent.add(group);
  const cloth = new T.MeshStandardMaterial({ roughness: 0.88 });
  const parts = [];
  function batch(geometry, n, mat = cloth) {
    const mesh = new T.InstancedMesh(geometry, mat, n);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(mesh);
    parts.push(mesh);
    return mesh;
  }
  const dress = ceremonial && batch(new T.BoxGeometry(), capacity * 5);
  const torso = batch(new T.CylinderGeometry(1, 0.81, 1, 6), capacity);
  const round = batch(new T.IcosahedronGeometry(1), capacity * 14);
  const limbs = batch(new T.CylinderGeometry(0.87, 1, 1, 5, 1, true), capacity * 10 + bikes * 8);
  const shadow = batch(
    new T.CircleGeometry(1, 9).rotateX(-Math.PI / 2),
    capacity,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.26, depthWrite: false }),
  );
  const wheels =
    bikes &&
    batch(
      new T.RingGeometry(0.287, 0.333, 16).rotateY(Math.PI / 2),
      2 * bikes,
      new T.MeshBasicMaterial({ side: T.DoubleSide }),
    );
  const root = new T.Object3D(),
    local = new T.Object3D(),
    m = new T.Matrix4();
  const colors = new Map();
  function put(mesh, c, x, y, z, w, h, d, angle = 0) {
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    local.position.set(x, y, z);
    local.rotation.x = angle;
    local.scale.set(w, h, d);
    local.updateMatrix();
    mesh.setMatrixAt(mesh.count, m.multiplyMatrices(root.matrix, local.matrix));
    mesh.setColorAt(mesh.count++, colors.get(c));
  }
  function link(c, x, y, z, Y, Z, r) {
    put(
      limbs,
      c,
      x,
      (y + Y) / 2,
      (z + Z) / 2,
      r,
      Math.hypot(Y - y, Z - z) + 0.035,
      r,
      Math.atan2(Z - z, Y - y),
    );
  }
  function draw(
    i,
    x,
    y,
    z,
    yaw,
    shirt,
    phase = 0,
    mode = 'stand',
    near = false,
    hat = null,
    leftHand = null,
    rest = 0,
  ) {
    const bench = mode === 'bench', seated = mode === 'sit',
      running = mode === 'run';
    const bike = mode === 'bike',
      still = bench || mode === 'rest' || mode === 'stand' || mode === 'cheer' || mode === 'child' || seated;
    const size =
      mode === 'child' || mode === 'junior' ? 0.63 : bike ? 1 : 0.93 + (0.15 * ((i * 37) % 23)) / 23;
    const face = skin[i % skin.length],
      trousers = hat ? shirt : pants[i % pants.length];
    root.position.set(x, y, z);
    root.rotation.y = yaw;
    root.scale.setScalar(size);
    root.updateMatrix();
    if (mode === 'distant') {
      put(torso, shirt, 0, 1.16, 0, 0.235, 0.66, 0.16);
      put(round, face, 0, 1.63, 0, 0.15, 0.19, 0.15);
      put(limbs, trousers, 0, 0.43, 0, 0.144, 0.86, 0.09);
      return;
    }
    const hip = bench ? .62 : rest
      ? 0.89 - 0.215 * rest
      : seated
        ? 0.17
        : running
          ? 0.87 + 0.09 * Math.abs(Math.sin(phase))
          : bike
            ? 1
            : still
              ? 0.89
              : 0.87 + 0.036 * Math.cos(2 * phase);
    const lean = running ? 0.16 : bike ? 0.31 : 0.025;
    put(shadow, '#12191e', 0, 0.012, 0, 0.31, 1, bike ? 0.95 : 0.39);
    put(torso, shirt, 0, hip + 0.29, lean * 0.5, 0.235, 0.655, 0.162, bike ? 0.48 : 0.035);
    put(round, face, 0, hip + 0.769, lean, 0.146, 0.186, 0.16);
    put(
      round,
      hat || (bike ? shirt : hair[i % hair.length]),
      0,
      hip + 0.859,
      lean - 0.027,
      0.164,
      0.128,
      0.182,
    );
    if (dress && near) {
      put(dress, '#f2ecda', 0, hip + 0.09, 0, 0.407, 0.072, 0.286);
      put(dress, '#ddab48', 0, hip + 0.09, 0.153, 0.092, 0.061, 0.037);
      put(dress, '#1d2431', 0, hip + 0.834, 0.156, 0.293, 0.031, 0.165);
      for (const side of [-1, 1])
        put(dress, '#dab451', side * 0.195, hip + 0.566, 0.026, 0.114, 0.042, 0.184);
    }
    if (near) {
      for (const side of [-1, 1]) {
        put(round, '#342721', side * 0.051, hip + 0.79, lean + 0.128, 0.016, 0.013, 0.014);
        put(round, face, side * 0.128, hip + 0.75, lean - 0.01, 0.027, 0.048, 0.036);
      }
      put(round, face, 0, hip + 0.744, lean + 0.148, 0.029, 0.038, 0.035);
      put(round, face, 0, hip + 0.61, lean, 0.098, 0.122, 0.092);
      if (!hat && i % 3 === 0)
        put(round, '#394650', 0, hip + 0.34, lean * 0.5 - 0.195, 0.212, 0.286, 0.116, bike ? 0.48 : 0);
      if (!bike && !hat && i % 5 === 1)
        put(round, hair[i % hair.length], 0, hip + 0.74, -0.125, 0.158, 0.224, 0.11);
    }
    for (const side of [-1, 1]) {
      const [foot, ankle] = bench ? [.40,.075] : rest
        ? [0.65 * rest, 0.065]
        : seated
          ? [0.78, 0.08]
          : gait(phase, bike, still, side);
      const dx = 0.105 * side;
      if (near || bike) {
        const knee = bench ? .42 : rest
          ? 0.5 * rest
          : seated
            ? 0.38
            : 0.5 * foot + 0.045 + (bike ? 0.265 : 0.72 * (ankle - 0.065));
        const mid = bench ? .60 : rest ? 0.47 + 0.104 * rest : seated ? 0.33 : (ankle + hip) * 0.5;
        link(trousers, dx, hip + 0.04, 0, mid, knee, 0.1);
        link(trousers, dx, mid, knee, ankle, foot, 0.082);
        put(round, dress || i % 3 ? shoes : '#eee8da', dx, ankle, foot + 0.052, 0.095, 0.079, 0.175);
      } else link(trousers, dx, hip, 0, ankle, foot, 0.102);
      const arm = 0.222 * side;
      const raised = mode === 'cheer' && side === 1;
      const handZ = running ? 0.29 - foot : bike ? 0.56 : raised ? 0.17 : -foot * 0.76 + 0.05;
      const handY = running
        ? hip + 0.26 - foot * 0.45
        : bike
          ? 1.09
          : raised
            ? 1.94
            : hip - 0.035 + 0.12 * Math.abs(foot);
      if (leftHand && side === -1) leftHand.set(arm, handY, handZ).applyMatrix4(root.matrix);
      const shoulder = hip + 0.51;
      if (near) {
        const elbowY = (shoulder + handY) * 0.5 - 0.045,
          elbowZ = (lean + handZ) * 0.5 - 0.08;
        link(shirt, arm, shoulder, lean, elbowY, elbowZ, 0.083);
        link(i % 2 ? shirt : face, arm, elbowY, elbowZ, handY, handZ, 0.062);
        put(round, dress ? '#fffaf0' : face, arm, handY, handZ, 0.064, 0.091, 0.062);
      } else link(shirt, arm, shoulder, lean, handY, handZ, 0.078);
      if (bike) put(wheels, shoes, 0, 0.337, side * 0.555, 1, 1, 1);
    }
    if (bike) {
      const frame = '#36404a';
      link(frame, 0, 0.337, -0.555, 0.87, -0.055, 0.035);
      link(shoes, 0, 0.337, -0.555, 0.37, 0.095, 0.03);
      link(shoes, 0, 0.87, -0.055, 0.37, 0.095, 0.04);
      link(frame, 0, 0.37, 0.095, 0.81, 0.43, 0.044);
      link(frame, 0, 0.81, 0.43, 0.87, -0.055, 0.034);
      link(shoes, 0, 0.337, 0.555, 0.81, 0.43, 0.036);
      link(shoes, 0, 0.81, 0.43, 1.09, 0.56, 0.029);
      put(round, shoes, 0, 0.915, -0.05, 0.135, 0.062, 0.17);
      put(round, shoes, 0, 1.09, 0.56, 0.34, 0.027, 0.04);
    }
  }
  function finish() {
    for (const mesh of parts) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }
  function freeze() {
    finish();
    for (const mesh of parts) {
      mesh.computeBoundingSphere();
      mesh.frustumCulled = true;
    }
  }
  return {
    group,
    draw,
    finish,
    freeze,
    reset() {
      for (const mesh of parts) mesh.count = 0;
    },
  };
}

export function audience(T, parent, entries, level, festival = false) {
  const crowd = people(T, parent, entries.length);
  entries.forEach(([x, , z, , , , a, color], i) => {
    const yaw = festival ? (Math.sign(x) * Math.PI) / 2 : a;
    crowd.draw(i, x, level, z, yaw, color, 0, festival && i % 4 === 0 ? 'cheer' : 'stand');
  });
  crowd.freeze();
  return crowd.group;
}
