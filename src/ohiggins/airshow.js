// Shared decorative airshow models. Local +Z follows the flight path.
export function airshow(T, aerobatic) {
  const body = new T.Group(),
    vertices = [],
    colors = [];
  const blue = aerobatic ? '#164d9a' : '#7890a1',
    trim = aerobatic ? '#fafafa' : '#4d6478';
  const color = new T.Color();
  function triangle(a, b, c, tint) {
    color.set(tint);
    vertices.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  const stations = aerobatic
    ? [
        [-3.7, 0.06, 0.26],
        [-2.9, 0.24, 0.22],
        [-0.3, 0.56, 0.03],
        [1.75, 0.58, 0],
        [3.1, 0.43, 0],
        [3.46, 0.22, 0],
        [3.85, 0, 0],
      ]
    : [
        [-6, 0.45, 0],
        [-4, 0.64, 0.06],
        [0.5, 1, 0.12],
        [3.8, 0.72, 0.18],
        [5.4, 0.43, 0.14],
        [7.4, 0, 0.09],
      ];
  function point([z, r, y], i) {
    const a = (i * Math.PI) / 8;
    return [r * Math.cos(a), y + r * Math.sin(a), z];
  }
  for (let j = 1; j < stations.length; j++) {
    for (let i = 0; i < 16; i++) {
      const a = point(stations[j - 1], i),
        b = point(stations[j - 1], i + 1);
      const c = point(stations[j], i + 1),
        d = point(stations[j], i);
      const paint =
        j === stations.length - 1 ? (aerobatic ? '#cd302e' : trim) : i === 0 || i === 7 ? trim : blue;
      triangle(a, b, c, paint);
      triangle(c, d, a, paint);
      if (j === 1) triangle(a, b, [0, 0, stations[0][0]], trim);
    }
  }
  // Tapered closed surfaces with a contrasting stripe near each tip.
  function surface(span, root, tip, vertical = false) {
    const profile = (s, h, z) => (vertical ? [h, s, z] : [s, h, z]);
    const section = (t, i) =>
      profile(span * t, (i < 2 ? 1 : -1) * 0.09 * (1 - 0.72 * t), root[i % 2] * (1 - t) + tip[i % 2] * t);
    const spans = [0, 0.69, 0.81, 1];
    for (let j = 1; j < spans.length; j++) {
      for (const [a, b] of [
        [0, 1],
        [1, 3],
        [3, 2],
        [2, 0],
      ]) {
        const p = section(spans[j - 1], a),
          q = section(spans[j - 1], b),
          r = section(spans[j], b),
          s = section(spans[j], a);
        const paint = j === 2 ? (aerobatic ? '#ed332b' : trim) : j === 3 ? blue : trim;
        triangle(p, q, r, paint);
        triangle(p, r, s, paint);
      }
    }
    triangle(section(1, 0), section(1, 1), section(1, 3), blue);
    triangle(section(1, 0), section(1, 3), section(1, 2), blue);
  }
  for (const sign of [-1, 1]) {
    if (aerobatic) {
      surface(sign * 4.5, [-0.7, 1.35], [-0.3, 0.83]);
      surface(sign * 1.62, [-3.6, -2.35], [-3.55, -2.98]);
    } else {
      surface(sign * 5.65, [-2.5, 2.7], [-2.78, -1.72]);
      surface(sign * 2.58, [-5.95, -3.24], [-6.15, -5.13]);
    }
  }
  if (aerobatic) surface(1.72, [-3.65, -2], [-3.56, -3.03], true);
  else surface(2.93, [-5.65, -2], [-6, -4.98], true);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  body.add(
    new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.48 })),
  );
  const glass = new T.Mesh(
    new T.SphereGeometry(1, 14, 8),
    new T.MeshStandardMaterial({ color: '#163755', roughness: 0.16, metalness: 0.32 }),
  );
  glass.position.set(0, aerobatic ? 0.47 : 0.89, aerobatic ? 0.24 : 2.46);
  glass.scale.set(...(aerobatic ? [0.43, 0.54, 1.31] : [0.59, 0.65, 1.78]));
  body.add(glass);
  if (aerobatic) {
    const prop = new T.Mesh(
      new T.CircleGeometry(1.1, 24),
      new T.MeshBasicMaterial({
        color: '#c5e4ff',
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    );
    prop.position.z = 3.47;
    body.add(prop);
  }
  return body;
}
