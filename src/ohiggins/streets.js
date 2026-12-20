import {parkPlan,phase,vehicleLight,pedestrianVisible} from '../engine/signals.js?v=65.2026.12.19.22.23';
export const crossings = [
  [-242, -12, 'AV. BEAUCHEF'],
  [190, 56, 'AV. VIEL'],
  [-242, 170, 'AV. BEAUCHEF'],
  [190, -136, 'AV. VIEL'],
];

export const junctions = [-242, 190, 266].flatMap((x) =>
  (x === -242 ? [-256, 264] : [-256, -182, 264]).map((z) => ({ x, z })),
);

export const footways=[
 ...crossings.map(([x,z])=>({x,z,width:x<0?8.3:7})),
 ...junctions.map(({x,z})=>({x,z:z-11,width:7.4}))
];

export function signal(time, axis) {
  return vehicleLight(phase(time,parkPlan),parkPlan,axis==='x');
}

// Stop before the zebra stripes, allowing vehicles past the line to clear the box.
// When signals are dark during a blackout (power < 0.22), vehicles do not freeze at invisible lights.
export function crossingTravel(coord, pos, dir, length, step, time, axis = 'z', free = Infinity, power = 1) {
  if (power < 0.22) return step;
  function approach(center, offset, green) {
    const gap = (center - pos) * dir - offset - length * 0.5;
    if(green && free>=gap+offset*2+length+1)return;
    if (gap >= -1e-6 && gap < 18) step = Math.max(0, Math.min(gap, step * Math.sqrt(Math.max(0,gap) / 18)));
  }
  if (axis === 'z')
    for (const [street, center] of crossings) {
      if (Math.abs(street - coord) <= 3) approach(center, 4,signal(time,'z')==='green');
    }
  const green=signal(time,axis)==='green';
    for (const { x, z } of junctions) {
      if (axis === 'z' && Math.abs(coord - x) <= 3) approach(z, 14,green);
      if (axis === 'x' && Math.abs(coord - z) <= 3) approach(x, 13,green);
    }
  return step;
}

export function streets(T, parent, helpers, signTexture) {
  const { M, B, imesh, icoLite } = helpers;
  const paving = [],
    markings = [],
    metal = [],
    red = [],
    green = [],
    amber = [],
    fixtures = [];
  const paint = M('#ffffff');
  function sign(text, sub, x, y, z, yaw, background = '#18563c', width = 4) {
    const map = signTexture(text, sub, background, '#ffffff', '#f3eee3');
    const h = width * 0.25;
    const holder = new T.Group();
    holder.position.set(x, y, z);
    holder.rotation.y = yaw;
    const backBox = new T.Mesh(B, M('#283034'));
    backBox.scale.set(width + 0.08, h + 0.08, 0.08);
    holder.add(backBox);
    const faceMat = M('#ffffff', { map, emissiveMap: map, emissive: '#545454' });
    const front = new T.Mesh(new T.PlaneGeometry(width, h), faceMat);
    front.position.z = 0.045;
    const rear = new T.Mesh(new T.PlaneGeometry(width, h), faceMat);
    rear.position.z = -0.045;
    rear.rotation.y = Math.PI;
    holder.add(front, rear);
    parent.add(holder);
  }
  for (const z of [-245.5, 253.5]) {
    for (let x = -230; x <= 180; x += 4) {
      paving.push([x, 0.143, z, 3.96, 0.045, 4.95, 0, x % 3 ? '#a5aaae' : '#abb0b3']);
      paving.push([x, 0.153, z + Math.sign(z) * 2, 3.96, 0.04, 0.28, 0, '#dcad49']);
    }
  }
  for (const x of [-231, 182]) {
    const side = x < 0 ? -1 : 1;
    for (let z = -239; z <= 249; z += 4) {
      paving.push([x, 0.143, z, 4, 0.045, 3.92, 0, z % 3 ? '#a5aaae' : '#abb0b3']);
      paving.push([x + side * 1.54, 0.153, z, 0.34, 0.04, 3.96, 0, '#dcad49']);
    }
    for (const z of [-208, -76, 121, 213]) {
      if (x === 182 && z === -76) continue;
      const sx = x - side * 0.65;
      fixtures.push(
        [sx, 3.03, z, 2.46, 0.24, 7.5, 0, '#bd302b'],
        [sx, 0.64, z, 0.61, 0.17, 4.9, 0, '#9a8c7d'],
      );
      for (const s of [-1, 1]) {
        metal.push(
          [sx - side * 0.89, 1.54, z + 3.28 * s, 0.14, 3, 0.15, 0],
          [sx, 0.37, z + 1.8 * s, 0.14, 0.56, 0.15, 0],
        );
      }
      fixtures.push([sx - side * 0.93, 1.67, z, 0.1, 2.5, 6.48, 0, '#54717c']);
      sign('RED', 'PARQUE O’HIGGINS', sx + side * 1.24, 2.71, z, (side * Math.PI) / 2, '#b62324', 3);
    }
  }
  for (const [x, z, road] of crossings) {
    const w = x < 0 ? 7 : 5.75;
    for (let i = -5; i <= 5; i++) markings.push([x + (i * (w - 0.5)) / 5, 0.113, z, 0.54, 0.018, 4.15, 0]);
    for (const s of [-1, 1]) {
      for (const d of [-1, 1]) {
        const sx = x + s * (w + 0.82),
          sz = z + d * 3.25;
        metal.push(
          [sx, 1.855, sz, 0.15, 3.81, 0.15, 0],
          [sx, 0.16, sz, 0.28, 0.10, 0.28, 0],
          [sx, 3.01, sz, 0.51, 1.36, 0.45, 0],
        );
        red.push([sx, 3.42, sz - d * 0.235, 0.17, 0.17, 0.1, 0]);
        green.push([sx, 2.61, sz - d * 0.235, 0.17, 0.17, 0.1, 0]);
        amber.push([sx, 3.015, sz - d * 0.235, 0.17, 0.17, 0.1, 0]);
      }
      markings.push([x + s * w * 0.5, 0.114, z - s * 3.6, w - 0.4, 0.025, 0.38, 0]);
    }
    const sx = x + w + 0.82;
    metal.push([sx, 4.02, z + 3.25, 0.14, 1.38, 0.14, 0]);
    sign(road, 'SANTIAGO', sx, 4.25, z + 3.25, 0);
  }
  const pedStopX = [], pedGoX = [], pedStopZ = [], pedGoZ = [];
  for (const { x, z, width } of footways) {
    for (const side of [-1, 1]) {
      const sx = x + side * width, sz = z + 2.54;
      metal.push(
        [sx, 1.315, sz, 0.11, 2.73, 0.11, 0],
        [sx, 0.16, sz, 0.22, 0.09, 0.22, 0],
        [sx, 2.24, sz, 0.29, 0.75, 0.41, 0],
      );
      // Crosswalks at footways cross Z-avenues (walking along X, synced to second/X phase)
      pedStopX.push([sx - side * 0.16, 2.4, sz, 0.1, 0.135, 0.135, 0]);
      pedGoX.push([sx - side * 0.16, 2.08, sz, 0.1, 0.135, 0.135, 0]);
    }
  }
  const mastSteel = [], mastBase = [], yellowBox = [];
  const lensesX = [[], [], []], lensesZ = [[], [], []];
  for (const { x, z } of junctions) {
    const halfX = x < 0 ? 7.0 : 5.75;
    const halfZ = z === -182 ? 9.0 : 8.0;
    // Yellow diagonal box-junction grid ("no bloquear cruce")
    const bw = halfX * 2, bd = halfZ * 2;
    for (let d = -bw - bd; d <= bw + bd; d += 3.2) {
      for (const s of [-1, 1]) {
        const pts = [];
        for (const [xa, za] of [
          [-halfX, s * (-halfX - d)],
          [halfX, s * (halfX - d)],
          [d - s * halfZ, -halfZ],
          [d + s * halfZ, halfZ],
        ]) {
          if (xa >= -halfX - 0.01 && xa <= halfX + 0.01 && za >= -halfZ - 0.01 && za <= halfZ + 0.01) {
            if (!pts.some(([px, pz]) => Math.hypot(px - xa, pz - za) < 0.05)) pts.push([xa, za]);
          }
        }
        if (pts.length === 2) {
          const [[x1, z1], [x2, z2]] = pts;
          const cl = Math.hypot(x2 - x1, z2 - z1);
          if (cl > 0.8) yellowBox.push([x + (x1 + x2) / 2, 0.109, z + (z1 + z2) / 2, 0.18, 0.014, cl, Math.atan2(x2 - x1, z2 - z1)]);
        }
      }
    }
    // Rotational pinwheel mast-arm signals: 1 clean galvanized pole per corner extending over the oncoming lane.
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cx = x + sx * (halfX + 1.65);
        const cz = z + sz * (halfZ + 1.65);
        mastSteel.push([cx, 2.82, cz, 0.20, 5.74, 0.20, 0]);
        mastBase.push([cx, 0.16, cz, 0.42, 0.14, 0.42, 0]);
        const isNS = sx * sz < 0;
        if (isNS) {
          // NE (+1,-1): arm West (-X) facing South (+Z); SW (-1,+1): arm East (+X) facing North (-Z)
          const armLen = halfX * 0.55 + 1.65;
          const hx = cx - sx * (armLen - 0.28), hz = cz;
          mastSteel.push(
            [cx - sx * (armLen * 0.5), 5.55, cz, armLen, 0.15, 0.15, 0],
            [hx, 5.26, hz, 0.09, 0.52, 0.09, 0],
          );
          metal.push([hx, 4.72, hz, 0.52, 1.38, 0.36, 0]);
          for (let i = 0; i < 3; i++) lensesZ[i].push([hx, 5.14 - 0.42 * i, hz - sz * 0.20, 0.19, 0.19, 0.09, 0]);
        } else {
          // SE (+1,+1): arm North (-Z) facing West (-X); NW (-1,-1): arm South (+Z) facing East (+X)
          const armLen = halfZ * 0.55 + 1.65;
          const hx = cx, hz = cz - sz * (armLen - 0.28);
          mastSteel.push(
            [cx, 5.55, cz - sz * (armLen * 0.5), 0.15, 0.15, armLen, 0],
            [hx, 5.26, hz, 0.09, 0.52, 0.09, 0],
          );
          metal.push([hx, 4.72, hz, 0.36, 1.38, 0.52, 0]);
          for (let i = 0; i < 3; i++) lensesX[i].push([hx - sx * 0.20, 5.14 - 0.42 * i, hz, 0.09, 0.19, 0.19, 0]);
        }
        // Pedestrian heads mounted cleanly at pedestrian height on the corner pole facing both crosswalks.
        metal.push([cx, 2.24, cz, 0.29, 0.75, 0.41, 0]);
        pedStopX.push([cx - sx * 0.17, 2.4, cz, 0.1, 0.135, 0.135, 0]);
        pedGoX.push([cx - sx * 0.17, 2.08, cz, 0.1, 0.135, 0.135, 0]);
        metal.push([cx, 2.24, cz, 0.41, 0.75, 0.29, 0]);
        pedStopZ.push([cx, 2.4, cz - sz * 0.17, 0.135, 0.135, 0.1, 0]);
        pedGoZ.push([cx, 2.08, cz - sz * 0.17, 0.135, 0.135, 0.1, 0]);
      }
    }
  }
  const [stopX, goX, stopZ, goZ] = [pedStopX, pedGoX, pedStopZ, pedGoZ].map(
    (data) => imesh(icoLite, new T.MeshBasicMaterial(), data, { parent }).material,
  );
  const systems = [
    { axis: 'x', lights: lensesX.map(e => imesh(icoLite, new T.MeshBasicMaterial(), e, { parent }).material) },
    { axis: 'z', lights: lensesZ.map(e => imesh(icoLite, new T.MeshBasicMaterial(), e, { parent }).material) },
  ];
  for (const axis of ['x', 'z']) {
    for (const { x, z } of junctions)
      for (const dir of [-1, 1]) {
        if (axis === 'x' && x === 190 && z === -182 && dir === 1) continue;
        const horizontal = axis === 'x';
        const yaw = horizontal ? Math.PI / 2 : 0;
        const point = (along, across) =>
          horizontal ? [x + dir * along, z + dir * across] : [x - dir * across, z + dir * along];
        for (let j = -5; j <= 5; j++) {
          const [mx, mz] = point(horizontal ? -10 : -11, j * (horizontal ? 1.39 : 1.04));
          markings.push([mx, 0.111, mz, horizontal ? 0.72 : 0.56, 0.016, 3.1, yaw]);
        }
        const [sx, sz] = point(horizontal ? -12.75 : -13.75, 3.1);
        markings.push([sx, 0.115, sz, 6.1, 0.014, 0.33, yaw]);
      }
  }
  imesh(B, paint, paving, { parent,range:470 });
  imesh(B, paint, fixtures, { parent, shadow: true });
  imesh(B, M('#f3efe4'), markings, { parent,range:580 });
  imesh(B, M('#dfc438', { roughness: 0.72 }), yellowBox, { parent, range: 580 });
  imesh(B, M('#9aa3a8', { metalness: 0.45, roughness: 0.42 }), mastSteel, { parent, range: 600 });
  imesh(B, M('#2b3136', { roughness: 0.55 }), mastBase, { parent, range: 600 });
  imesh(B, M('#343e41'), metal, { parent,range:600 });
  const lamps = [red, green, amber].map(
    (entries) => imesh(icoLite, new T.MeshBasicMaterial(), entries, { parent }).material,
  );
  return (t, power) => {
    for (const { axis, lights } of systems) {
      const state = signal(t, axis);
      lights[0].color.set('#ff3024').multiplyScalar(power * (state === 'red' ? 1 : 0.055));
      lights[1].color.set('#ffb21d').multiplyScalar(power * (state === 'amber' ? 1 : 0.055));
      lights[2].color.set('#24ed84').multiplyScalar(power * (state === 'green' ? 1 : 0.055));
    }
    const q = phase(t, parkPlan);
    const pedVisX = pedestrianVisible(t, q, parkPlan, true);
    const pedVisZ = pedestrianVisible(t, q, parkPlan, false);
    stopX.color.set('#ff3127').multiplyScalar(power * (pedVisX === 'red' ? 1 : 0.06));
    goX.color.set('#35ff94').multiplyScalar(power * (pedVisX === 'green' ? 1 : 0.06));
    stopZ.color.set('#ff3127').multiplyScalar(power * (pedVisZ === 'red' ? 1 : 0.06));
    goZ.color.set('#35ff94').multiplyScalar(power * (pedVisZ === 'green' ? 1 : 0.06));
    const color=signal(t,'z');
    lamps[0].color.set('#ff2820').multiplyScalar(power*(color==='red'?1:.08));
    lamps[1].color.set('#34ee72').multiplyScalar(power*(color==='green'?1:.08));
    lamps[2].color.set('#ffb921').multiplyScalar(power*(color==='amber'?1:.08));
  };
}
