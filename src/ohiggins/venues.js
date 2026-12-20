import { people } from './people.js?v=56.2026.12.19.22.23';

export function arenaDetail(T, arena, helpers, signTexture) {
  const { imesh, B, M } = helpers;
  const satin = M('#a3afb6', { metalness: 0.43, roughness: 0.42 });
  const dark = M('#273746');
  const trim = [],
    steps = [],
    glass = [],
    rails = [],
    lights = [];
  const led = M('#98e1fc', { emissive: '#58ceff' });
  for (let i = 0; i < 144; i++) {
    const angle = (i * Math.PI) / 72,
      c = Math.cos(angle),
      s = Math.sin(angle);
    const a = Math.PI / 2 - angle;
    trim.push([48.46 * c, 10.42, 48.46 * s, 0.34, 2.16, 1.82, a]);
    lights.push([49.24 * c, 11.65, 49.24 * s, 2.12, 0.13, 0.21, a]);
    if (i % 6 === 0) continue;
    rails.push([47.66 * c, 4.47, 47.66 * s, 2.09, 0.19, 0.38, a]);
  }
  // Curved standing seams on the metal roof follow the ellipsoid.
  const seams = [];
  for (let i = 1; i <= 10; i++) {
    const theta = 0.25 + i * 0.119,
      radius = 47.76 * Math.sin(theta);
    seams.push([0, 10.8 + 23.43 * Math.cos(theta), 0, radius, 1, radius, 0]);
  }
  const rim = new T.CylinderGeometry(1, 1, 0.125, 80, 1, true);
  imesh(rim, satin, seams, { parent: arena });
  const entries = [0.35, -1.25, 2.15, 3.55];
  for (const [gate, a] of entries.entries()) {
    const c = Math.cos(a),
      s = Math.sin(a);
    const at = (r, y, d, w, h, l) => [r * c + d * s, y, -r * s + d * c, w, h, l, a];
    for (let j = 0; j < 6; j++) {
      const h = 0.16 * (6 - j);
      steps.push(at(53.55 + j * 0.58, 0.22 + h * 0.5, 0, 0.6, h, 14.2));
      trim.push(at(53.84 + j * 0.58, 0.19 + h, 0, 0.05, 0.055, 14.25));
    }
    steps.push(at(51.68, 0.69, 0, 3.18, 0.94, 14.2));
    for (let j = -3; j <= 3; j++) {
      const d = j * 1.97;
      glass.push(at(51.25, 3.03, d, 0.14, 3.7, 1.9));
      for (const v of [-0.95, 0, 0.95]) rails.push(at(51.38, 3, d + v, 0.13, 3.73, 0.075));
      lights.push(at(51.39, 4.92, d, 0.21, 0.14, 1.87));
      trim.push(at(51.49, 2.3, d, 0.08, 0.07, 1.85));
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        rails.push(at(53.54 + j * 0.58, 1.7 - j * 0.16, 6.95 * side, 0.064, 1.1, 0.066));
        rails.push([...at(53.54 + j * 0.58, 2.25 - j * 0.16, 6.95 * side, 0.65, 0.08, 0.08), null, -0.27]);
      }
    }
    const map = signTexture('ACCESO ' + (gate + 1), 'MOVISTAR ARENA', '#10314a', '#ffffff', '#62deff');
    const placard = new T.Mesh(
      new T.PlaneGeometry(4, 1),
      M('#ffffff', { map, emissiveMap: map, emissive: '#999999' }),
    );
    placard.position.set(...at(54.1, 3.62, 9.75).slice(0, 3));
    placard.rotation.y = a + Math.PI / 2;
    arena.add(placard);
    rails.push(at(54, 1.93, 9.75, 0.24, 3.5, 0.24));
  }
  imesh(B, satin, trim, { parent: arena });
  imesh(B, M('#b3aca0'), steps, { parent: arena, shadow: true });
  imesh(B, dark, rails, { parent: arena });
  imesh(B, M('#204f66', { roughness: 0.18, metalness: 0.47 }), glass, { parent: arena });
  imesh(B, led, lights, { parent: arena, receive: false });
  return (glow) => {
    led.emissiveIntensity = 0.08 + glow * 1.85;
  };
}

export function rides(T, parent, helpers, signTexture, ship, rotor, drop) {
  const { B, M, imesh, icoLite } = helpers;
  const steel = M('#d4dbd8', { metalness: 0.44 }),
    navy = M('#253748'),
    paint = M('#ffffff');
  const bulbs = new T.MeshBasicMaterial({ color: '#fff1b2' });
  const queue = [],
    posts = [],
    guests = [],
    lamps = [],
    decking = [];
  for (const [x, z, n, name] of [
    [-129, -148, 10, 'MONTAÑA RUSA'],
    [-189, -159, 7, 'XTREME FALL'],
    [-173, -125, 7, 'EVOLUTION'],
    [-112, -103, 6, 'RUEDA'],
  ]) {
    const w = n * 1.1;
    decking.push([x, 0.2, z, w + 1, 0.1, 5, 0, '#bca289']);
    for (let lane = 0; lane < 4; lane++) {
      const dz = z + (lane - 1.5) * 1.32;
      posts.push([x, 1.25, dz, w, 0.08, 0.08, 0]);
      for (let j = 0; j <= n; j += 2) posts.push([x - w * 0.5 + j * 1.1, 0.77, dz, 0.09, 1.04, 0.09, 0]);
      if (lane < 3)
        for (let j = 0; j < n; j++) {
          const f = j + lane * n;
          if (f % 7 === 6) continue;
          guests.push({ x, z, n, w, f });
        }
    }
    for (const s of [-1, 1]) queue.push([x + s * 2, 1.95, z + 2.28, 0.16, 3.5, 0.16, 0]);
    const map = signTexture(name, 'FANTASILANDIA', '#17354e', '#fdf0d6', '#efaf34');
    const sign = new T.Mesh(
      new T.PlaneGeometry(5.5, 1.38),
      M('#ffffff', { map, emissiveMap: map, emissive: '#888888' }),
    );
    sign.position.set(x, 3.47, z + 2.39);
    parent.add(sign);
    for (let j = -6; j <= 6; j++) lamps.push([x + j * 0.44, 4.24, z + 2.38, 0.098, 0.098, 0.098, 0]);
  }
  imesh(B, paint, decking, { parent });
  imesh(B, navy, queue, { parent });
  imesh(B, steel, posts, { parent });
  const line = people(T, parent, guests.length);
  imesh(icoLite, bulbs, lamps, { parent });
  const hull = [],
    ports = [];
  for (let i = -8; i <= 8; i++) {
    const f = i / 8;
    const y = -9.45 + 1.85 * f ** 4;
    hull.push([i * 0.81, y, 0, 0.84, 2.54, 3.85 - 1.36 * f ** 4, 0, i % 2 ? '#753a21' : '#8b4d2e']);
    hull.push([i * 0.81, y + 1.33, 0, 0.85, 0.18, 4 - 1.36 * f ** 4, 0, '#dfa535']);
    for (const s of [-1, 1])
      ports.push([i * 0.81, y + 0.6, s * (1.95 - 0.68 * f ** 4), 0.135, 0.135, 0.12, 0]);
  }
  const hullGroup = new T.Group();
  ship.add(hullGroup);
  ship.userData.detailHull = hullGroup;
  imesh(B, paint, hull, { parent: hullGroup });
  imesh(icoLite, bulbs, ports, { parent: hullGroup });
  for (const [pivot, radius] of [
    [rotor, 4.4],
    [drop, 3.2],
  ]) {
    const seats = [],
      braces = [],
      top = [];
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      const at = (r, y, w, h, l) => [Math.sin(a) * r, y, Math.cos(a) * r, w, h, l, a];
      seats.push(at(radius - 0.42, 0.39, 0.9, 1.48, 0.24));
      braces.push(at(radius * 0.5, 0.23, 0.16, 0.17, radius - 0.41));
      top.push(at(radius, 1.15, 0.22, 0.16, 0.22));
    }
    imesh(B, navy, seats, { parent: pivot });
    imesh(B, steel, braces, { parent: pivot });
    imesh(icoLite, bulbs, top, { parent: pivot });
  }
  let lastStep = -1;
  return (t, glow) => {
    const step = Math.floor(t * 12);
    if (step !== lastStep) {
      line.reset();
      const progress = t / 3.8,
        u = Math.min(1, (progress % 1) * 3);
      guests.forEach(({ x, z, n, w, f }, i) => {
        const slot = (f + Math.floor(progress) + u * u * (3 - 2 * u)) % (3 * n);
        const lane = Math.floor(slot / n),
          dir = lane % 2 ? -1 : 1;
        const corner = Math.max(0, (slot % n) - n + 1);
        const along = Math.min((slot % n) + 0.5, n - 0.5) * 1.1 - w / 2;
        line.draw(
          i,
          x + dir * along,
          0.26,
          z + (lane - 1 + (lane === 2 ? 0 : corner)) * 1.32,
          ((dir * Math.PI) / 2) * (1 - corner),
          ['#e89634', '#436588', '#b55049', '#d8e2e5', '#608679'][f % 5],
          u * 6.28,
          u < 1 ? 'walk' : 'stand',
        );
      });
      line.finish();
      lastStep = step;
    }
    bulbs.color.set('#ffcf76').multiplyScalar(0.42 + glow * (1.22 + 0.38 * Math.sin(t * 5)));
  };
}
