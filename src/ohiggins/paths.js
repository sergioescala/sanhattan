// Distances are in world units. Shared mitered joins keep offsets continuous at bends.
function path(width, points, loop = false) {
  if (loop) points.push(points[0]);
  let length = 0;
  const segments = points.slice(1).map(([x, z], i) => {
    const [a, b] = points[i],
      size = Math.hypot(x - a, z - b),
      start = length;
    length += size;
    return { a, b, start, size, dx: (x - a) / size, dz: (z - b) / size };
  });
  const joins = points.map(([x, z], i) => {
    const u = segments[i - 1] ?? (loop ? segments.at(-1) : segments[0]);
    const v = segments[i] ?? (loop ? segments[0] : u);
    const k = 1 + u.dx * v.dx + u.dz * v.dz;
    return { x, z, nx: (u.dz + v.dz) / k, nz: -(u.dx + v.dx) / k };
  });
  function at(distance, offset = 0) {
    const i = segments.findIndex((s) => distance <= s.start + s.size);
    const j = i < 0 ? segments.length - 1 : i,
      s = segments[j],
      a = joins[j],
      b = joins[j + 1];
    const f = Math.min(1, Math.max(0, (distance - s.start) / s.size));
    return {
      x: a.x + (b.x - a.x) * f + offset * (a.nx + (b.nx - a.nx) * f),
      z: a.z + (b.z - a.z) * f + offset * (a.nz + (b.nz - a.nz) * f),
      yaw: Math.atan2(s.dx, s.dz),
    };
  }
  return { width, segments, joins, length, at };
}

export const perimeter = path(
  5,
  [
    [-232, -245.5],
    [181.5, -245.5],
    [181.5, 253.5],
    [-232, 253.5],
  ],
  true,
);
export const spine = path(9.5, [
  [-72, -245.5],
  [-72, -16],
  [-83, 23],
  [-83, 65],
  [-91, 84],
  [-107, 108],
  [-111, 130],
  [-111, 152],
  [-105, 175],
  [-80, 211],
  [-72, 231],
  [-72, 253.5],
]);
export const across = path(9, [
  [-232, -12],
  [-10, -12],
  [12, -6],
  [37, 3],
  [77, 3],
  [102, -6],
  [122, -14],
  [181.5, -14],
]);
const routes = [
  spine,
  across,
  path(12, [
    [165, -14],
    [102, -44],
  ]),
  path(8, [
    [114, -11],
    [114, 14],
    [92, 39],
    [92, 69],
    [105, 84],
    [151, 84],
    [166, 99],
    [166, 253.5],
  ]),
  path(7.5, [
    [-32, 54],
    [101, 54],
  ]),
  path(6, [
    [130, 56],
    [181.5, 56],
  ]),
  path(6, [
    [-232, 170],
    [-195, 170],
  ]),
  path(6, [
    [-141, 170],
    [-105, 170],
  ]),
  path(6, [
    [-14, 54],
    [-14, 89],
  ]),
  path(6, [
    [114, 84],
    [114, 108],
  ]),
  perimeter,
];

export function onPath(x, z) {
  return routes.some(({ width, segments }) =>
    segments.some(({ a, b, dx, dz, size }) => {
      const t = Math.max(0, Math.min(size, (x - a) * dx + (z - b) * dz));
      return (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2 < (width / 2 + 1.5) ** 2;
    }),
  );
}

export function pave(T, parent, material) {
  const vertices = [],
    indices = [];
  for (const [i, { width, joins }] of routes.entries()) {
    const start = vertices.length / 3;
    for (const [j, { x, z, nx, nz }] of joins.entries()) {
      for (const d of [-width / 2, width / 2]) vertices.push(x + nx * d, 0.14 + i * 0.002, z + nz * d);
      const k = start + j * 2;
      if (j) indices.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const pavement = new T.Mesh(geometry, material);
  pavement.receiveShadow = true;
  parent.add(pavement);
}
