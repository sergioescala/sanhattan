import {parkPlan,phase,vehicleLight,pedestrianGreen} from '../engine/signals.js?v=48.2026.12.19.13.52';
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
export function crossingTravel(coord, pos, dir, length, step, time, axis = 'z', free = Infinity) {
  function approach(center, offset, green) {
    const gap = (center - pos) * dir - offset - length * 0.5;
    if(green && free>=gap+offset*2+length+1)return;
    if (gap >= -1e-6 && gap < 18) step = Math.max(0, Math.min(gap, step * Math.sqrt(gap / 18)));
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
    const panel = new T.Mesh(
      new T.PlaneGeometry(width, width * 0.25),
      M('#ffffff', { map, emissiveMap: map, emissive: '#545454', side: T.DoubleSide }),
    );
    panel.position.set(x, y, z);
    panel.rotation.y = yaw;
    parent.add(panel);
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
      const sx = x + s * (w + 0.82),
        sz = z + s * 3.25;
      metal.push([sx, 1.88, sz, 0.15, 3.67, 0.15, 0], [sx, 3.01, sz, 0.51, 1.36, 0.45, 0]);
      red.push([sx, 3.42, sz - s * 0.235, 0.17, 0.17, 0.1, 0]);
      green.push([sx, 2.61, sz - s * 0.235, 0.17, 0.17, 0.1, 0]);
      amber.push([sx, 3.015, sz - s * 0.235, 0.17, 0.17, 0.1, 0]);
      markings.push([x + s * w * 0.5, 0.114, z - s * 3.6, w - 0.4, 0.025, 0.38, 0]);
    }
    const sx = x + w + 1;
    metal.push([sx, 4.12, z + 3.25, 0.14, 1.13, 0.14, 0]);
    sign(road, 'SANTIAGO', sx, 4.25, z + 3.25, 0);
  }
  const pedStop=[],pedGo=[];
  for(const {x,z,width} of footways){
    for(const side of [-1,1]){
      const sx=x+side*width,sz=z+2.54;
      metal.push([sx,1.18,sz,.10,2.36,.10,0],[sx,2.24,sz,.29,.75,.41,0]);
      pedStop.push([sx-side*.16,2.40,sz,.1,.135,.135,0]);
      pedGo.push([sx-side*.16,2.08,sz,.1,.135,.135,0]);
    }
  }
  const [stop,go]=[pedStop,pedGo].map(data=>imesh(icoLite,new T.MeshBasicMaterial(),data,{parent}).material);
  const systems = [];
  for (const axis of ['x', 'z']) {
    const lenses = [[], [], []];
    for (const { x, z } of junctions)
      for (const dir of [-1, 1]) {
        if (axis === 'x' && x === 190 && z === -182 && dir === 1) continue;
        const horizontal = axis === 'x';
        const yaw = horizontal ? Math.PI / 2 : 0;
        const point = (along, across) =>
          horizontal ? [x + dir * along, z + dir * across] : [x - dir * across, z + dir * along];
        const [px, pz] = point(horizontal ? -13 : -14, horizontal ? 9.45 : 7.8);
        metal.push([px, 2.26, pz, 0.18, 4.4, 0.18, 0], [px, 3.78, pz, 0.72, 1.85, 0.58, yaw]);
        const [lx, lz] = point(horizontal ? -13.31 : -14.31, horizontal ? 9.45 : 7.8);
        for (let i = 0; i < 3; i++) lenses[i].push([lx, 4.32 - 0.54 * i, lz, 0.244, 0.244, 0.114, yaw]);
        for (let j = -5; j <= 5; j++) {
          const [mx, mz] = point(horizontal ? -10 : -11, j * (horizontal ? 1.39 : 1.04));
          markings.push([mx, 0.111, mz, horizontal ? 0.72 : 0.56, 0.016, 3.1, yaw]);
        }
        const [sx, sz] = point(horizontal ? -12.75 : -13.75, 3.1);
        markings.push([sx, 0.115, sz, 6.1, 0.014, 0.33, yaw]);
      }
    systems.push({
      axis,
      lights: lenses.map(
        (entries) => imesh(icoLite, new T.MeshBasicMaterial(), entries, { parent }).material,
      ),
    });
  }
  imesh(B, paint, paving, { parent,range:470 });
  imesh(B, paint, fixtures, { parent, shadow: true });
  imesh(B, M('#f3efe4'), markings, { parent,range:580 });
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
    const walk=pedestrianGreen(phase(t,parkPlan),parkPlan);
    stop.color.set('#ff3127').multiplyScalar(power*(walk?.06:1));
    go.color.set('#35ff94').multiplyScalar(power*(walk?1:.06));
    const color=signal(t,'z');
    lamps[0].color.set('#ff2820').multiplyScalar(power*(color==='red'?1:.08));
    lamps[1].color.set('#34ee72').multiplyScalar(power*(color==='green'?1:.08));
    lamps[2].color.set('#ffb921').multiplyScalar(power*(color==='amber'?1:.08));
  };
}
