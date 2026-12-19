import { audience } from './people.js?v=39.2026.12.19.13.52';
// Local landscaping stays deterministic without consuming the city's random stream.
export function buildMidway(T, parent, helpers, booths) {
  const { B, icoLite, cylinder, imesh, M } = helpers;
  let seed = 4721;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext('2d');
  g.fillStyle = '#928778';
  g.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j < 256; j++)
    for (let i = -1; i < 128; i++) {
      const v = 166 + Math.floor(random() * 23);
      g.fillStyle = 'rgb(' + v + ',' + (v - 11) + ',' + (v - 24) + ')';
      g.fillRect(8 * i + 4 * (j % 2), 4 * j, 7.6, 3.65);
    }
  const beds = [],
    trunks = [],
    foliage = [],
    blocks = [],
    visitors = [],
    umbrellas = [];
  const palette = ['#364655', '#f7efe2', '#aa3831', '#327ea1', '#efb141', '#344448', '#638354'];
  function bed(x, z, r, h) {
    beds.push([x, 0.24, z, r, 0.26, r, 0, '#b7afa1'], [x, 0.39, z, r * 0.93, 0.13, r * 0.93, 0, '#59733b']);
    trunks.push([x, h * 0.35, z, 0.29, h * 0.7, 0.29, 0, '#695544']);
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4,
        d = j === 0 ? 0 : h * 0.21;
      const radius = h * (0.19 + random() * 0.13);
      foliage.push([
        x + d * Math.cos(a),
        h * (j === 0 ? 0.91 : 0.62 + random() * 0.22),
        z + d * Math.sin(a),
        radius,
        radius * 1.2,
        radius,
        a,
        ['#507336', '#687e39', '#425f32', '#799544'][Math.floor(random() * 4)],
      ]);
    }
    for (let j = 0; j < 6; j++)
      foliage.push([
        x + 0.68 * r * Math.sin(j * 1.047),
        0.78,
        z + 0.68 * r * Math.cos(j * 1.047),
        0.95,
        0.7,
        0.89,
        j,
        '#658039',
      ]);
    const px = ((x + 217) * 1024) / 138,
      py = ((z + 230) * 1024) / 148;
    const shadow = g.createRadialGradient(px, py, 0, px, py, h * 5.4);
    shadow.addColorStop(0, '#101905cb');
    shadow.addColorStop(1, '#18200c00');
    g.fillStyle = shadow;
    g.fillRect(px - h * 6, py - h * 6, h * 12, h * 12);
  }
  for (let x = -212; x < -82; x += 8) bed(x, -86, 3.1, 7 + random() * 7);
  for (let z = -222; z < -93; z += 10) bed(-213, z, 3, 10 + random() * 6);
  for (let x = -201; x < -85; x += 10) bed(x, -225, 4, 11 + random() * 6);
  for (const [x, z] of [
    [-92, -195],
    [-87, -172],
    [-89, -111],
    [-159, -119],
    [-129, -115],
    [-151, -138],
    [-201, -142],
    [-183, -187],
    [-131, -195],
    [-112, -179],
    [-178, -146],
    [-141, -94],
    [-166, -96],
    [-103, -128],
  ])
    bed(x, z, 3.4, 8 + random() * 5);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const ground = new T.Mesh(new T.PlaneGeometry(138, 148), M('#ffffff', { map: tex, roughness: 0.93 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(-148, 0.14, -156);
  ground.receiveShadow = true;
  parent.add(ground);
  for (const [x, , z, w, , d] of booths) {
    for (const s of [-1, 1]) {
      blocks.push(
        [x, 2.25, z + s * d * 0.5, w * 0.81, 2, 0.12, 0, '#27353c'],
        [x, 1.29, z + s * (d * 0.5 + 0.3), w * 0.9, 0.15, 0.8, 0, '#76533e'],
      );
      for (let j = 0; j < 11; j++)
        blocks.push([
          x + (w * (j - 5)) / 11,
          3.54,
          z + s * (d * 0.5 + 0.5),
          w / 11,
          0.32,
          1.2,
          0,
          j % 2 ? '#f6ecd6' : '#b33d2b',
        ]);
    }
    for (let j = 0; j < 8; j++) {
      const px = x + (random() - 0.5) * w,
        pz = z + d * 0.5 + 1.6 + random() * 2;
      visitors.push([px,0,pz,0,0,0,Math.PI + .26*Math.sin(j),palette[j%7]]);
    }
  }
  for (const [x, z] of [
    [-94, -150],
    [-107, -149],
    [-132, -143],
    [-159, -146],
    [-193, -148],
    [-119, -97],
    [-126, -97],
  ]) {
    trunks.push([x, 1.9, z, 0.082, 3.6, 0.082, 0, '#665545']);
    beds.push([x, 1, z, 1.08, 0.12, 1.08, 0, '#ae7851']);
    umbrellas.push([x, 3.55, z, 2.7, 1.24, 2.7, 0, random() > 0.5 ? '#d55939' : '#eed8a2']);
    for (let k = 0; k < 4; k++)
      blocks.push([
        x + 1.45 * Math.sin(k * 1.57),
        0.45,
        z + 1.45 * Math.cos(k * 1.57),
        0.55,
        0.6,
        0.55,
        0,
        '#735439',
      ]);
  }
  audience(T,parent,visitors,.15);
  const white = M('#ffffff');
  for (const [geo, entries] of [
    [cylinder, beds],
    [cylinder, trunks],
    [B, blocks],

    [new T.OctahedronGeometry(1), foliage],
    [new T.ConeGeometry(1, 1, 10), umbrellas],
  ])
    imesh(geo, white, entries, { parent, shadow: entries === foliage || entries === umbrellas });
}
