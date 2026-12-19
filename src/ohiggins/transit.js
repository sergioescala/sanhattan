import {parkPlan,crossPosition} from '../engine/signals.js?v=48.2026.12.19.13.52';
import {footways} from './streets.js?v=39.2026.12.19.13.52';
import { spine, across, perimeter } from './paths.js?v=39.2026.12.19.13.52';
import { mobility } from './mobility.js?v=39.2026.12.19.13.52';
import { people } from './people.js?v=39.2026.12.19.13.52';
import { vehicleBatch } from './vehicles.js?v=39.2026.12.19.13.52';
export function buildTransitAndLife(T, scene, mat, uniforms, helpers) {
  const { Color: C } = T;
  const PI = Math.PI;
  const TAU = PI * 2;
  const clamp = T.MathUtils.clamp;
  const mix = T.MathUtils.lerp;
  const sm = (a, b, v) => {
    const q = clamp((v - a) / (b - a), 0, 1);
    return q * q * (3 - 2 * q);
  };
  const { B, cylinder, icoLite, M, mesh, box, imesh, rand, swayGroups } = helpers;

  const transitRoot = new T.Group();
  scene.add(transitRoot);

  function makeMetroSignTex(stationName, lineLabel = 'L2') {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 128;
    const c = cv.getContext('2d');
    c.fillStyle = '#f5f5f2';
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = '#f0a500';
    c.fillRect(0, 108, 512, 20);
    c.fillStyle = '#d62828';
    for (let i = 0; i < 3; i++) {
      const cx = 34 + i * 26;
      const cy = 54;
      c.beginPath();
      c.moveTo(cx, cy - 17);
      c.lineTo(cx + 12, cy);
      c.lineTo(cx, cy + 17);
      c.lineTo(cx - 12, cy);
      c.closePath();
      c.fill();
    }
    c.fillStyle = '#f0a500';
    c.beginPath();
    c.arc(466, 54, 28, 0, TAU);
    c.fill();
    c.fillStyle = '#1b1d20';
    c.font = '800 28px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(lineLabel, 466, 56);
    c.fillStyle = '#1c242b';
    c.textAlign = 'left';
    c.font = '800 30px system-ui, sans-serif';
    c.fillText(stationName, 114, 56);
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  function makeHighwaySignTex(line1, line2, bg = '#15613c') {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 128;
    const c = cv.getContext('2d');
    c.fillStyle = bg;
    c.fillRect(0, 0, 512, 128);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 6;
    c.strokeRect(8, 8, 496, 112);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '800 34px system-ui, sans-serif';
    c.fillText(line1, 256, 46);
    c.font = '650 24px system-ui, sans-serif';
    c.fillStyle = '#ffe58f';
    c.fillText(line2, 256, 88);
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  // =========================================================================
  // 1. AVENUES, AUTOPISTA CENTRAL TRENCH & OVERHEAD TAG GANTRIES
  // =========================================================================
  const roadY = 0.04;
  // Leave clearance for the rail bed, carriage and roof equipment below street decks.
  const trenchY = -4.75;

  // Av. Tupper / Blanco Encalada (North, z = -256)
  box(mat.roads, 0, roadY, -256, 1640, 0.08, 16, transitRoot);
  box(mat.roads, 228, -0.07, -256, 78, 0.3, 16.5, transitRoot, true);
  box(mat.concrete, 228, 0.6, -264.2, 62, 1.1, 0.7, transitRoot);
  box(mat.concrete, 228, 0.6, -247.8, 62, 1.1, 0.7, transitRoot);

  // Av. Rondizzoni (South, z = +264)
  box(mat.roads, 20, roadY, 264, 1580, 0.08, 16, transitRoot);
  box(mat.roads, 228, -0.07, 264, 78, 0.3, 16.5, transitRoot, true);
  box(mat.concrete, 228, 0.6, 255.8, 62, 1.1, 0.7, transitRoot);
  box(mat.concrete, 228, 0.6, 272.2, 62, 1.1, 0.7, transitRoot);

  // Av. Beauchef (West, x = -242), Av. Viel (x = 190) & Caletera Oriente (x = 266)
  box(mat.roads, -242, roadY, 0, 14, 0.08, 1560, transitRoot);
  box(mat.roads, 190, roadY, 0, 11.5, 0.08, 1560, transitRoot);
  box(mat.roads, 266, roadY, 0, 11.5, 0.08, 1560, transitRoot);
  // Av. Matta (East of Autopista Central, z = -182)
  box(mat.roads, 680, roadY, -182, 830, 0.08, 18, transitRoot);
  box(mat.roads, 228, -0.07, -182, 78, 0.3, 16.5, transitRoot, true);
  box(mat.concrete, 228, 0.6, -190.2, 62, 1.1, 0.7, transitRoot);
  box(mat.concrete, 228, 0.6, -173.8, 62, 1.1, 0.7, transitRoot);

  // Dashed lane lines
  const dashEntries = [];
  for (let z = -720; z <= 720; z += 18) {
    dashEntries.push([-242, 0.10, z, 0.28, 0.03, 7, 0]);
    dashEntries.push([206.5, trenchY + 0.06, z, 0.25, 0.03, 7, 0]);
    dashEntries.push([211.5, trenchY + 0.06, z, 0.25, 0.03, 7, 0]);
    dashEntries.push([244.5, trenchY + 0.06, z, 0.25, 0.03, 7, 0]);
    dashEntries.push([249.5, trenchY + 0.06, z, 0.25, 0.03, 7, 0]);
  }
  for (let x = -720; x <= 740; x += 20) {
    dashEntries.push([x, 0.10, -256, 7.5, 0.03, 0.28, 0]);
    dashEntries.push([x, 0.10, 264, 7.5, 0.03, 0.28, 0]);
  }
  for (let x = 285; x <= 980; x += 20) {
    dashEntries.push([x, 0.10, -182, 7.5, 0.03, 0.28, 0]);
  }
  imesh(B, mat.line, dashEntries, { shadow: false, receive: false,range:680 });

  // Sunken Autopista Central roadbed & concrete retaining walls
  box(mat.roads, 209, trenchY, 0, 19, 0.12, 1680, transitRoot);
  box(mat.roads, 247, trenchY, 0, 19, 0.12, 1680, transitRoot);
  box(mat.concrete, 197.2, -2.05, 0, 1.8, 5.6, 1680, transitRoot);
  box(mat.concrete, 258.8, -2.05, 0, 1.8, 5.6, 1680, transitRoot);
  box(mat.concrete, 219.2, trenchY + 0.65, 0, 1.1, 1.35, 1680, transitRoot);
  box(mat.concrete, 236.8, trenchY + 0.65, 0, 1.1, 1.35, 1680, transitRoot);

  // Overhead TAG Toll Gantries & Green Highway Direction Signs over Autopista Central
  const tagBlue = M('#1b65a6', { roughness: 0.4 });
  const signSouthTex = makeHighwaySignTex('AUTOPISTA CENTRAL · SUR', 'SALIDA AV. RONDIZZONI · RUTA 5');
  const signNorthTex = makeHighwaySignTex('AUTOPISTA CENTRAL · NORTE', 'SALIDA AV. MATTA · PARQUE O’HIGGINS');
  const signSouthMat = new T.MeshStandardMaterial({ map: signSouthTex, emissiveMap: signSouthTex, emissive: new C('#ffffff'), emissiveIntensity: 0.22 });
  const signNorthMat = new T.MeshStandardMaterial({ map: signNorthTex, emissiveMap: signNorthTex, emissive: new C('#ffffff'), emissiveIntensity: 0.22 });

  for (const [gz, isTag] of [[-110, false], [116, true]]) {
    const g = new T.Group();
    g.position.set(228, trenchY, gz);
    // Steel truss columns & crossbeam spanning all 6 lanes + Metro median
    box(mat.struct, -30.5, 4.4, 0, 0.9, 8.8, 0.9, g);
    box(mat.struct, 30.5, 4.4, 0, 0.9, 8.8, 0.9, g);
    box(mat.metal, 0, 8.2, 0, 62, 1.05, 1.1, g, true);
    if (isTag) {
      // Blue TAG transponder beam + sensor pods
      box(tagBlue, -19, 7.6, 0, 18, 0.85, 1.35, g);
      box(tagBlue, 19, 7.6, 0, 18, 0.85, 1.35, g);
      for (const sx of [-24, -19, -14, 14, 19, 24]) {
        box(M('#e2e8f0'), sx, 6.9, 0.4, 0.65, 0.55, 0.55, g);
      }
    } else {
      const s1 = new T.Mesh(new T.PlaneGeometry(14.5, 3.6), signSouthMat);
      s1.position.set(-19, 8.3, -0.75);
      s1.rotation.y = PI;
      g.add(s1);
      const s2 = new T.Mesh(new T.PlaneGeometry(14.5, 3.6), signNorthMat);
      s2.position.set(19, 8.3, 0.75);
      g.add(s2);
    }
    transitRoot.add(g);
  }

  // Paradero Red shelter on Av. Viel (x = 183, z = -76)
  const paradero = new T.Group();
  paradero.position.set(183.4, 0.1, -76);
  transitRoot.add(paradero);
  box(M('#ebb424'), 0.8, 0.05, 0, 0.45, 0.04, 12, paradero); // tactile strip
  box(M('#c92a2a'), -0.5, 3.1, 0, 2.2, 0.28, 9.5, paradero, true); // Red bus shelter roof
  box(M('#3e5a6b', { transparent: true, opacity: 0.72 }), -1.5, 1.55, 0, 0.12, 2.8, 9.0, paradero);
  box(mat.struct, -0.5, 1.55, -4.4, 0.18, 3.1, 0.18, paradero);
  box(mat.struct, -0.5, 1.55, 4.4, 0.18, 3.1, 0.18, paradero);
  box(M('#d62828'), 0.2, 1.85, 6.2, 0.2, 3.6, 0.9, paradero); // Red totem

  // =========================================================================
  // 2. METRO DE SANTIAGO · LÍNEA 2 TRACKS & ESTACIÓN PARQUE O'HIGGINS
  // =========================================================================
  box(M('#6f6a63', { roughness: 0.96 }), 228, trenchY + 0.25, 0, 16.5, 0.48, 1680, transitRoot);

  const railMat = M('#99a3aa', { metalness: 0.72, roughness: 0.34 });
  for (const trackX of [224.2, 231.8]) {
    box(railMat, trackX - 0.85, trenchY + 0.58, 0, 0.16, 0.18, 1680, transitRoot);
    box(railMat, trackX + 0.85, trenchY + 0.58, 0, 0.16, 0.18, 1680, transitRoot);
    box(M('#545b60'), trackX + (trackX < 228 ? -1.45 : 1.45), trenchY + 0.62, 0, 0.18, 0.22, 1680, transitRoot);
  }
  const sleeperEntries = [];
  for (let z = -620; z <= 620; z += 2.6) {
    sleeperEntries.push([224.2, trenchY + 0.50, z, 2.5, 0.12, 0.42, 0]);
    sleeperEntries.push([231.8, trenchY + 0.50, z, 2.5, 0.12, 0.42, 0]);
  }
  const sleepers = imesh(B, M('#8b867e', { roughness: 0.92 }), sleeperEntries, { shadow: false });

  // Estación Parque O'Higgins (x = 228, z = -14)
  const stationGroup = new T.Group();
  stationGroup.position.set(228, 0, -14);
  transitRoot.add(stationGroup);

  const platformMat = M('#b7b3aa', { roughness: 0.82 });
  const canopyMetal = M('#d4d8dc', { metalness: 0.52, roughness: 0.36 });
  const canopyGlass = M('#4b7182', { metalness: 0.45, roughness: 0.24, transparent: true, opacity: 0.78 });
  const yellowTactile = M('#ebb424', { roughness: 0.75 });
  const metroRed = M('#d62828', { roughness: 0.45 });

  const stPostEntries = [];
  const stBeamEntries = [];
  for (const side of [-1, 1]) {
    const px = side * 7.5;
    box(platformMat, px, trenchY + 0.95, 0, 4.1, 1.9, 98, stationGroup, true);
    box(yellowTactile, px - side * 1.75, trenchY + 1.92, 0, 0.42, 0.04, 96, stationGroup);
    box(canopyGlass, px + side * 1.85, trenchY + 3.4, 0, 0.18, 2.8, 92, stationGroup);
    for (let rz = -45; rz <= 45; rz += 9) {
      stPostEntries.push([px + side * 1.6, trenchY + 4.4, rz, 0.38, 5.2, 0.38, 0]);
      stBeamEntries.push([px * 0.52, trenchY + 6.95, rz, 8.2, 0.32, 0.38, 0]);
    }
    const roof = box(canopyMetal, px * 0.62, trenchY + 7.15, 0, 7.6, 0.22, 98, stationGroup, true);
    roof.rotation.z = side * 0.08;
    box(canopyGlass, side * 1.8, trenchY + 7.42, 0, 3.6, 0.12, 96, stationGroup);
  }
  imesh(B, mat.struct, stPostEntries, { shadow: false, parent: stationGroup });
  imesh(B, canopyMetal, stBeamEntries, { shadow: false, parent: stationGroup });

  const stationLightMat = new T.MeshBasicMaterial({ color: '#fff2d2' });
  const stLightEntries = [];
  for (const side of [-1, 1]) {
    for (let rz = -40; rz <= 40; rz += 16) stLightEntries.push([side * 6.8, trenchY + 6.72, rz, 0.7, 0.12, 8.5, 0]);
  }

  const metroSignTex = makeMetroSignTex("PARQUE O'HIGGINS", 'L2');
  const metroSignMat = new T.MeshStandardMaterial({
    map: metroSignTex,
    emissiveMap: metroSignTex,
    emissive: new C('#ffffff'),
    emissiveIntensity: 0.48,
    roughness: 0.35
  });

  const passY = 5.4;
  box(platformMat, 0, passY, 0, 96, 0.55, 7.6, stationGroup, true);
  box(canopyGlass, 0, passY + 1.45, -3.6, 94, 2.3, 0.16, stationGroup);
  box(canopyGlass, 0, passY + 1.45, 3.6, 94, 2.3, 0.16, stationGroup);
  box(canopyMetal, 0, passY + 3.4, 0, 96, 0.35, 8.4, stationGroup, true);
  // The pedestrian overpass shares the platform's warm interior lighting.
  // Omit the middle span, where the concourse already covers the crossing.
  for (const side of [-1, 1]) {
    for (const x of [-40, -30, -20, 20, 30, 40]) {
      stLightEntries.push([x, passY + 2.44, side * 2.65, 5.4, 0.13, 0.25, 0]);
    }
  }
  imesh(B, stationLightMat, stLightEntries, { shadow: false, receive: false, parent: stationGroup });
  box(M('#e5e3dc', { roughness: 0.6 }), 0, passY + 1.9, 0, 22, 4.4, 15.5, stationGroup, true);
  box(metroRed, 0, passY + 4.15, 0, 22.6, 0.55, 16.0, stationGroup);

  const signW = new T.Mesh(new T.PlaneGeometry(16, 3.6), metroSignMat);
  signW.position.set(-11.2, passY + 2.2, 0);
  signW.rotation.y = -PI / 2;
  stationGroup.add(signW);
  const signE = signW.clone();
  signE.position.x = 11.2;
  signE.rotation.y = PI / 2;
  stationGroup.add(signE);

  box(mat.concrete, -47, 2.7, 0, 5.5, 5.4, 9.2, stationGroup, true);
  const rampW = box(platformMat, -56, 2.7, 0, 16, 0.5, 6.2, stationGroup, true);
  rampW.rotation.z = 0.33;
  box(mat.concrete, 47, 2.7, 0, 5.5, 5.4, 9.2, stationGroup, true);
  const rampE = box(platformMat, 56, 2.7, 0, 16, 0.5, 6.2, stationGroup, true);
  rampE.rotation.z = -0.33;

  box(mat.struct, -53, 4.4, 6.5, 0.65, 8.8, 0.65, stationGroup);
  const totemSign = new T.Mesh(new T.PlaneGeometry(7.2, 1.8), metroSignMat);
  totemSign.position.set(-53, 7.6, 7.0);
  stationGroup.add(totemSign);
  const totemSignBack = totemSign.clone();
  totemSignBack.position.z = 6.0;
  totemSignBack.rotation.y = PI;
  stationGroup.add(totemSignBack);

  const pierEntries = [];
  for (const px of [-31, -10.5, 10.5, 31]) {
    pierEntries.push([px, 0.2, -3.1, 1.1, 10.2, 1.1, 0], [px, 0.2, 3.1, 1.1, 10.2, 1.1, 0]);
  }
  imesh(B, mat.concrete, pierEntries, { shadow: false, parent: stationGroup });
  swayGroups.push({ g: stationGroup, height: 12, id: 5, kind: 'station' });

  // Estación Rondizzoni (South, z = +340) & Estación Toesca tunnel portal (North, z = -385)
  const rondizzoni = new T.Group();
  rondizzoni.position.set(228, 0, 340);
  transitRoot.add(rondizzoni);
  for (const side of [-1, 1]) {
    box(platformMat, side * 7.5, trenchY + 0.95, 0, 3.8, 1.8, 80, rondizzoni);
    box(canopyMetal, side * 5.2, trenchY + 6.9, 0, 6.5, 0.28, 80, rondizzoni);
  }
  box(M('#e5e3dc'), 0, 5.2, 0, 26, 3.6, 11, rondizzoni);
  const rondSignTex = makeMetroSignTex('RONDIZZONI', 'L2');
  const rondSignMat = new T.MeshStandardMaterial({ map: rondSignTex, emissiveMap: rondSignTex, emissive: new C('#ffffff'), emissiveIntensity: 0.4 });
  const rSign = new T.Mesh(new T.PlaneGeometry(14, 3.2), rondSignMat);
  rSign.position.set(-13.2, 5.3, 0);
  rSign.rotation.y = -PI / 2;
  rondizzoni.add(rSign);

  box(mat.concrete, 228, .25, -395, 22, 10, 18, transitRoot);
  box(M('#14181c'), 228, -2.05, -385.8, 15.5, 4.4, 0.6, transitRoot);

  // =========================================================================
  // 3. DETAILED METRO LÍNEA 2 TRAINS (Instanced 6-car trains -> 10 draw calls each!)
  // =========================================================================
  const trainBodyMat = M('#c1dbe4', { metalness: 0.42, roughness: 0.34 });
  const trainRoofMat = M('#d4dce2', { metalness: 0.35, roughness: 0.45 });
  const trainCabMat = M('#1f2833', { metalness: 0.3, roughness: 0.35 });
  const bellowsMat = M('#2d3338', { roughness: 0.9 });
  const trainWinMat = new T.MeshStandardMaterial({
    color: '#25394a',
    emissive: new C('#ffdf9e'),
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.4
  });
  const trainHeadMat = new T.MeshBasicMaterial({ color: '#fff8d4' });
  const trainTailMat = new T.MeshBasicMaterial({ color: '#ff3b30' });
  const doorGlowMat = new T.MeshBasicMaterial({ color: '#ffe8a6' });
  const ledDestMat = new T.MeshBasicMaterial({ color: '#ffb703' });

  function buildMetroTrain(dir) {
    const train = new T.Group();
    const cars = 6;
    const carLen = 13.4;
    const gap = 0.68;
    const totalLen = cars * carLen + (cars - 1) * gap;
    const bodyE = [], stripeE = [], roofE = [], winE = [], bogieE = [], bellowsE = [];
    const doorStrips = [], doorways = [];

    for (let i = 0; i < cars; i++) {
      const cz = -totalLen * 0.5 + carLen * 0.5 + i * (carLen + gap);
      for (const offset of [-4.4, 0, 4.4]) {
        const dz = cz + offset;
        doorways.push([-dir * 1.445, 2.14, dz, .032, 1.62, 1.27, 0]);
        stripeE.push([0, 2.1, dz, 2.84, 1.88, 1.5, 0]);
        for (const side of [-1, 1]) {
          winE.push([0, 2.35, dz + side * .33, 2.865, .89, .53, 0]);
          winE.push([0, 2.31, dz + side * 1.46, 2.80, 1.04, 1.18, 0]);
        }
      }
      roofE.push([0, 3.62, cz, 1.7, .22, 3.7, 0]);
      bogieE.push([0, .51, cz, 2.45, .34, 12.9, 0]);
      bodyE.push([0, 1.85, cz, 2.75, 2.95, carLen, 0]);
      stripeE.push([0, 1.25, cz, 2.81, 0.38, carLen + 0.04, 0]);
      roofE.push([0, 3.42, cz, 2.35, 0.26, carLen - 0.5, 0]);

      bogieE.push([0, 0.38, cz - 4.1, 2.3, 0.62, 2.2, 0], [0, 0.38, cz + 4.1, 2.3, 0.62, 2.2, 0]);
      if (i < cars - 1) bellowsE.push([0, 1.85, cz + carLen * 0.5 + gap * 0.5, 2.25, 2.45, gap + 0.14, 0]);
    }
    imesh(B, trainBodyMat, bodyE, { shadow: true, parent: train });
    imesh(B, metroRed, stripeE, { shadow: false, parent: train });
    imesh(B, trainRoofMat, roofE, { shadow: false, parent: train });
    imesh(B, trainWinMat, winE, { shadow: false, parent: train });
    imesh(B, mat.black, bogieE, { shadow: false, parent: train });
    imesh(B, bellowsMat, bellowsE, { shadow: false, parent: train });

    // Each opening expands around its own centre on the platform side only.
    const door = imesh(B, doorGlowMat, doorways, { parent: train, receive: false });
    door.visible = false;
    doorStrips.push(door);

    // Lead & tail cabs
    const frontZ = dir > 0 ? totalLen * 0.5 : -totalLen * 0.5;
    const backZ = -frontZ;
    box(trainCabMat, 0, 2.1, frontZ + dir * 0.04, 2.55, 1.5, 0.2, train);
    box(ledDestMat, 0, 2.96, frontZ + dir * 0.09, 1.65, 0.24, 0.12, train);

    box(trainCabMat, 0, 2.1, backZ - dir * 0.04, 2.55, 1.5, 0.2, train);
    const pair = [-.92, .92];
    imesh(B, trainHeadMat, pair.map(x => [x, 1.1, frontZ + dir * .09, .41, .23, .15, 0]), {parent:train});
    imesh(B, trainTailMat, pair.map(x => [x, 1.1, backZ - dir * .09, .41, .23, .15, 0]), {parent:train});

    const fine=train.children.slice(4);
    transitRoot.add(train);
    return {
      g: train, fine,
      dir,
      x: dir > 0 ? 224.2 : 231.8,
      z: 0,
      speed: 26,
      dwell: 0,
      served: false,
      doorStrips,
      chime: 0
    };
  }

  const metroTrains = [
    buildMetroTrain(1),
    buildMetroTrain(1),
    buildMetroTrain(-1),
    buildMetroTrain(-1)
  ];
  metroTrains[0].z = -240;
  metroTrains[1].z = 260;
  metroTrains[2].z = 58;
  metroTrains[3].z = -280;

  const stationStopZ = -14;
  const trackMinZ = -580;
  const trackMaxZ = 580;

  function updateMetro(simDt, t, opts) {
    const { rushActive, quakeHold, nightVal, powerLevel, eclipseAmt = 0 } = opts;
    const maxSpeed = rushActive ? 34 : 28;
    const dwellTarget = rushActive ? 4.8 : 6.0;
    const accel = 13.5;

    const darkAmt = Math.max(nightVal, eclipseAmt * 0.8);
    trainWinMat.emissiveIntensity = (0.025 + darkAmt * .62) * (0.25 + 0.75 * powerLevel);
    stationLightMat.color.set('#fff2d2').multiplyScalar((0.30 + 0.76 * darkAmt) * (0.12 + 0.88 * powerLevel));
    metroSignMat.emissiveIntensity = (0.22 + darkAmt * 0.75) * (0.2 + 0.8 * powerLevel);
    signSouthMat.emissiveIntensity = (0.12 + darkAmt * 0.42) * powerLevel;
    signNorthMat.emissiveIntensity = (0.12 + darkAmt * 0.42) * powerLevel;

    for (const tr of metroTrains) {
      if (quakeHold) {
        tr.speed = Math.max(0, tr.speed - 22 * simDt);
        tr.z += tr.dir * tr.speed * simDt;
        tr.chime = 0;
      } else if (tr.dwell > 0) {
        tr.dwell = Math.max(0, tr.dwell - simDt);
        tr.speed = 0;
        const openAmt = sm(0.2, 0.9, tr.dwell) * sm(0.2, 0.9, dwellTarget - tr.dwell);
        for (const d of tr.doorStrips) {
          d.visible = openAmt > 0.04;
          if (d.visible) {
            const data = d.instanceMatrix;
            for (let i = 0; i < d.count; i++) data.array[i * 16 + 10] = 1.27 * openAmt;
            data.needsUpdate = true;
          }
        }
        tr.chime = (tr.dwell > dwellTarget - 1.1 || (tr.dwell < 1.2 && tr.dwell > 0.4)) ? ((t * 4) % 1) : 0;
      } else {
        for (const d of tr.doorStrips) d.visible = false;
        tr.chime = 0;
        const distToStop = (stationStopZ - tr.z) * tr.dir;
        let desired = maxSpeed;
        if (!tr.served && distToStop > -2 && distToStop < 125) {
          desired = Math.min(maxSpeed, Math.sqrt(13 * Math.max(0, distToStop)));
          if (distToStop <= 1.2) {
            tr.z = stationStopZ;
            tr.speed = 0;
            tr.dwell = dwellTarget;
            tr.served = true;
            desired = 0;
          }
        }
        if (tr.speed < desired) tr.speed = Math.min(desired, tr.speed + accel * simDt);
        else tr.speed = Math.max(desired, tr.speed - accel * 1.15 * simDt);
        tr.z += tr.dir * tr.speed * simDt;
      }

      if (tr.dir > 0 && tr.z > trackMaxZ) {
        tr.z = trackMinZ;
        tr.served = false;
      } else if (tr.dir < 0 && tr.z < trackMinZ) {
        tr.z = trackMaxZ;
        tr.served = false;
      }
      tr.g.position.set(tr.x, trenchY + 0.56, tr.z);
    }
  }

  // =========================================================================
  // 4. MULTI-PART VEHICLES (Chassis + Cabin/Windshield + Red Buses + Emergency)
  // =========================================================================
  const lanes = [
    { axis: 'z', coord: 204, busAllowed: true, dir: 1, y: trenchY + 0.06, min: -680, max: 680, speed: 30, highway: true },
    { axis: 'z', coord: 209, dir: 1, y: trenchY + 0.06, min: -680, max: 680, speed: 35, highway: true },
    { axis: 'z', coord: 214, dir: 1, y: trenchY + 0.06, min: -680, max: 680, speed: 27, highway: true },
    { axis: 'z', coord: 242, dir: -1, y: trenchY + 0.06, min: -680, max: 680, speed: 28, highway: true },
    { axis: 'z', coord: 247, dir: -1, y: trenchY + 0.06, min: -680, max: 680, speed: 35, highway: true },
    { axis: 'z', coord: 252, busAllowed: true, dir: -1, y: trenchY + 0.06, min: -680, max: 680, speed: 29, highway: true },
    { axis: 'z', coord: 190, dir: 1, y: 0.08, min: -560, max: 560, speed: 15, busAllowed: true },
    { axis: 'z', coord: 266, dir: -1, y: 0.08, min: -560, max: 560, speed: 15, busAllowed: true },
    { axis: 'z', coord: -245, dir: 1, y: 0.08, min: -520, max: 520, speed: 14, busAllowed: true },
    { axis: 'z', coord: -239, dir: -1, y: 0.08, min: -520, max: 520, speed: 14, busAllowed: true },
    { axis: 'x', coord: -259, dir: -1, y: 0.08, min: -520, max: 520, speed: 15, busAllowed: true },
    { axis: 'x', coord: -253, dir: 1, y: 0.08, min: -520, max: 520, speed: 15, busAllowed: true },
    { axis: 'x', coord: 261, dir: -1, y: 0.08, min: -520, max: 520, speed: 15, busAllowed: true },
    { axis: 'x', coord: 267, dir: 1, y: 0.08, min: -520, max: 520, speed: 15, busAllowed: true },
    { axis: 'x', coord: -185, dir: -1, y: 0.08, min: 194, max: 820, speed: 16, busAllowed: true },
    { axis: 'x', coord: -179, dir: 1, y: 0.08, min: 194, max: 820, speed: 16, busAllowed: true }
  ];

  const carColors = ['#dce1e6', '#3a4654', '#b83c34', '#2c5c8a', '#7f8992', '#c7a454', '#262b30', '#5a6e5c'];
  const fleet = [];
  for (const [laneIndex, lane] of lanes.entries()) {
    const count = lane.max-lane.min < 800 ? 8 : 16;
    const span = lane.max - lane.min;
    // Stagger bus positions and preserve gaps in each lane throughout the loop.
    const offset = lane.coord === 190 ? 582 : (laneIndex * 173) % span;
    for (let i = 0; i < count; i++) {
      const isBus = lane.busAllowed && (i === 0 || i === count/2);
      const isPolice = lane.highway && i === 4;
      fleet.push({
        lane,
        p: lane.min + ((i / count) * span + rand() * 14 + offset) % span,
        speed: lane.speed,
        len: isBus ? 11.4 : 4.25 + rand() * 0.85,
        w: isBus ? 2.48 : 1.86,
        h: isBus ? 3.15 : 1.48 + rand() * 0.32,
        color: isBus ? '#d62828' : isPolice ? '#245638' : carColors[Math.floor(rand() * carColors.length)],
        isBus,
        isPolice,
        threshold: trafficRank(i, count)
      });
    }
  }

  // Active vehicles form a contiguous prefix shared by every body part.
  fleet.sort((a, b) => a.threshold - b.threshold);
  const signalLanes = lanes.filter(lane => !lane.highway);
  for (const lane of signalLanes) lane.vehicles = fleet.filter(v => v.lane === lane);
  const frustum=new T.Frustum(),vp=new T.Matrix4(),previous=new T.Matrix4(),probe=new T.Sphere();
  let changed=true,level=-1;
  function prepare(camera,quality){
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    changed=!previous.equals(vp)||level!==quality;
    previous.copy(vp);level=quality;
    frustum.setFromProjectionMatrix(vp);
  }
  function visible(x,y,z,r){
    probe.center.set(x,y,z);probe.radius=r;
    return frustum.intersectsSphere(probe);
  }
  const traffic=mobility(T,scene,lanes,fleet);
  const driver=fleet.find(v=>v.loop) || fleet.find(v=>!v.isBus);
  const buses = vehicleBatch(T, scene, fleet.filter(v => v.isBus), true);
  const autos = vehicleBatch(T, scene, fleet.filter(v => !v.isBus), false);
  let lastDensity, lastCount = 0;
  const lastEye = new T.Vector3();

  function updateTraffic(simDt, density, speedScale, nightVal, eye) {
    for(const tr of metroTrains){
      const close=Math.hypot(eye.x-tr.x,eye.y,eye.z-tr.z)<[145,215,360,750][level];
      for(const o of tr.fine)if(!tr.doorStrips.includes(o))o.visible=close;
    }
    sleepers.visible = Math.abs(eye.x-228)<170 && eye.y<100;
    buses.illuminate(nightVal);
    autos.illuminate(nightVal);
    if (!changed && !simDt && density === lastDensity && eye.equals(lastEye)) return lastCount;
    lastEye.copy(eye);
    let busCount = 0, carCount = 0;
    if(driver.controlled)density=Math.max(density,driver.threshold+.001);
    lastDensity = density;
    let activeCount = 0;
    for (let i = 0; i < fleet.length; i++) {
      const v = fleet[i];
      const active = v.threshold < density;
      if (active) {
        activeCount++;
        const {x,z,yaw:rotY}=traffic.step(v,simDt,speedScale,uniforms.sec.value,density);
        if(v===driver){v.pose={x,z,yaw:rotY};if(v.controlled){carCount++;continue;}}
        const y=v.lane.y;
        if(!visible(x,y+1,z,v.isBus?8:5)){
          if(v.isBus)busCount++;else carCount++;
          continue;
        }
        if((eye.x-x)**2+(eye.z-z)**2+eye.y**2<200**2)traffic.illuminate(v,x,z,rotY,uniforms.sec.value);
        if (v.isBus) buses.place(busCount++, v, x, y, z, rotY, eye);
        else autos.place(carCount++, v, x, y, z, rotY, eye);
      } else break;
    }
    traffic.finish(eye,density);
    buses.finish(busCount);
    autos.finish(carCount);
    lastCount = activeCount;
    return activeCount;
  }

  // =========================================================================
  // 5. ARTICULATED PEDESTRIANS (Torso + Head) + PARK CYCLISTS
  // =========================================================================
  const pedColors = ['#f1faee', '#e63946', '#457b9d', '#f4a261', '#2a9d8f', '#e9c46a', '#6d597a', '#264653'];
  const peds = [];
  for (let i = 0; i < 44; i++) {
    peds.push({
      kind: 'metro',
      u: rand(),
      dir: i % 2 ? 1 : -1,
      speed: .007 + rand() * .003,
      lateral: (rand() - 0.5) * 4.4,
      color: pedColors[i % pedColors.length]
    });
  }
  for (let i = 0; i < 46; i++) {
    peds.push({
      kind: i % 2 ? 'ns' : 'ew',
      u: rand(),
      dir: i % 3 ? 1 : -1,
      speed: (1.14 + rand() * .58) / (i % 2 ? spine.length : across.length),
      lateral: (rand() - 0.5) * 5.2,
      color: pedColors[i % pedColors.length]
    });
  }
  for (let i = 0; i < 20; i++) {
    peds.push({
      kind: 'platform',
      side: i % 2 ? 1 : -1,
      z: -48 + (i / 20) * 68,
      phase: rand() * TAU,
      color: pedColors[i % pedColors.length]
    });
  }
  // 14 Park cyclists gliding smoothly along the central paths
  for (let i = 0; i < 14; i++) {
    peds.push({
      kind: i % 2 ? 'bikeNS' : 'bikeEW',
      u: (Math.floor(i / 2) + .55 * rand()) / 7,
      dir: i % 2 ? 1 : -1,
      speed: i % 2 ? 5.1 / spine.length : 4.7 / across.length,
      lateral: (i % 2 ? 3.2 : -3.2) + .4 * rand(),
      color: pedColors[(i + 2) % pedColors.length]
    });
  }

  for (let i=0;i<56;i++) {
    const dir=i%2?1:-1;
    peds.push({kind:'rim',dir,u:(i+rand()*.55)/56,speed:(1.12+rand()*.51)/perimeter.length,
      lateral:dir*(.43+rand()*.32),color:pedColors[i%pedColors.length]});
  }
  for(const [i,way] of footways.entries())for(const side of [-1,1]){
    peds.push({kind:'cross',way,side,color:pedColors[(i+(side+1)*2)%pedColors.length],speed:1.53+.07*(i%4)});
  }
  const walkers = people(T, scene, peds.length, 14);
  const lastPedEye = new T.Vector3();
  let lastPedTime;
  function updatePedestrians(simDt, t, boost, eye) {
    if (!changed && !simDt && lastPedTime === t && lastPedEye.equals(eye)) return;
    lastPedEye.copy(eye);
    lastPedTime = t;
    walkers.reset();
    const nearby=helpers.walkers;
    helpers.passing.length=0;
    for (let i = 0; i < peds.length; i++) {
      const p = peds[i];
      let x = 0, y = .145, z = 0, heading = 0, distance = 0;
      const isBike = p.kind === 'bikeNS' || p.kind === 'bikeEW';
      if(p.kind==='cross'){
        const {width}=p.way;
        const {dir,progress,moving}=crossPosition(t,parkPlan,2*width,p.speed,p.side===1?.24:.9,p.side);
        x=p.way.x+dir*width*(2*progress-1);z=p.way.z+p.side*.64;
        p.dir=dir;heading=PI/2;distance=moving?1:0;
      }else if (p.kind === 'metro') {
        p.u = (p.u + p.dir * p.speed * boost * simDt + 1) % 1;
        if (p.u < 0.52) {
          const f = p.u / 0.52;
          x = mix(272, 181, f);
          y = passY + 0.35;
          z = -14 + p.lateral;
        } else if (p.u < 0.64) {
          const f = (p.u - 0.52) / 0.12;
          x = mix(181, 165, f);
          y = mix(passY + 0.35, 0.145, f);
          z = -14 + p.lateral;
        } else {
          const f = (p.u - 0.64) / 0.36;
          x = mix(165, 102, f);
          y = 0.145;
          z = mix(-14, -44, f) + p.lateral;
        }
      } else if (p.kind !== 'platform') {
        const route = p.kind==='rim' ? perimeter : p.kind==='ns' || p.kind==='bikeNS' ? spine : across;
        distance=route.length;
        p.u = (p.u + p.dir * p.speed * simDt + 1) % 1;
        ({x,z,yaw:heading}=route.at(p.u*distance,p.lateral));
        if(route===perimeter)y=.166;
        if(!isBike && route!==perimeter){
          const dx=Math.sin(heading),dz=Math.cos(heading);
          let offset=0;
          for(const other of nearby){
            const X=other.x-x,Z=other.z-z;
            if(Math.abs(X)>4||Math.abs(Z)>4)continue;
            const ahead=(X*dx+Z*dz)*p.dir,side=X*dz-Z*dx;
            if(ahead< -1.1||ahead>3.5||Math.abs(side)>.86)continue;
            const pressure=Math.min(1,(3.5-ahead)*.5,(ahead+1.1)*1.8);
            offset+=(side>0?-1:1)*(.89-Math.abs(side))*pressure;
          }
          const goal=Math.max(-1.1,Math.min(1.1,offset));
          p.avoid=(p.avoid||0)+(goal-(p.avoid||0))*(1-Math.exp(-6*simDt));
          x+=dz*p.avoid;z-=dx*p.avoid;
          if(route===spine)helpers.passing.push({d:p.u*distance,offset:p.lateral+p.avoid});
          nearby.push({x,z});
        }
      } else {
        x = 228 + p.side * (6.8 + Math.sin(p.phase) * .55);
        y = trenchY + 1.9;
        z = -14 + p.z;
      }
      const waiting = p.kind === 'platform'||(p.kind==='cross'&&!distance);
      const metro = p.kind === 'metro';
      if (metro) distance=175*boost;
      const yaw = p.kind==='cross'?p.dir*PI/2:waiting ? -p.side * PI / 2 : (p.dir < 0 ? PI : 0) +
        (metro ? -PI / 2 - .44 * sm(.62,.66,p.u) : heading);

      p.stride = (p.stride ?? i) + (p.speed || 0) * distance * simDt * TAU / (isBike ? 4.3 : 1.52);
      if(!visible(x,y+1,z,2.5))continue;
      const range=(x-eye.x)**2+(z-eye.z)**2+(y-eye.y)**2;
      if(range>[310,500,720,1050][level]**2)continue;
      const near=range<(level===0?44:68)**2;
      if(range>[88,145,225,370][level]**2){
        walkers.draw(i,x,y,z,yaw,p.color,0,'distant');
        continue;
      }
      walkers.draw(i,x,y,z,yaw,p.color,p.stride,isBike ? 'bike' : waiting ? 'stand' : 'walk',near);
    }
    walkers.finish();
  }

  // =========================================================================
  // 6. PARK & HIGHWAY STREETLAMPS + NIGHT HALOS
  // =========================================================================
  const lampCoords = [];
  for (let z = -220; z <= 220; z += 36) {
    const lamp=spine.at(z+245,5.6);
    lampCoords.push([lamp.x, 0, lamp.z], [178, 0, z], [260, 0, z]);
  }
  for (let x = -180; x <= 165; x += 38) {
    const lamp=across.at(x+232,-5.3);
    lampCoords.push([lamp.x,0,lamp.z],[x,0,-242],[x,0,250]);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    lampCoords.push([58 + Math.cos(a) * 61, 0, -66 + Math.sin(a) * 61]);
    lampCoords.push([-14 + Math.cos(a) * 78, 0.6, 138 + Math.sin(a) * 48]);
  }

  const poleEntries = lampCoords.map(([x, y, z]) => [x, y + 4.4, z, 0.22, 8.8, 0.22, 0]);
  imesh(cylinder, mat.metal, poleEntries, { shadow: false });

  const haloMat = new T.MeshBasicMaterial({
    color: '#ffd58a',
    transparent: true,
    opacity: 0.85,
    blending: T.AdditiveBlending,
    depthWrite: false
  });
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 64;
  const ctx = glowCanvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, '#fff');
  gradient.addColorStop(.55, '#ffffff66');
  gradient.addColorStop(1, '#ffffff00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const poolMat = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(glowCanvas),
    color: '#ffbe66',
    transparent: true,
    opacity: 0.18,
    blending: T.AdditiveBlending,
    depthWrite: false
  });
  const haloInst = imesh(icoLite, haloMat, lampCoords.map(([x, y, z]) => [x, y + 8.9, z, 0.9, 0.9, 0.9, 0]), { shadow: false, receive: false });
  const poolGeo = new T.PlaneGeometry(24, 24);
  poolGeo.rotateX(-PI / 2);
  const poolInst = imesh(poolGeo, poolMat, lampCoords.map(([x, y, z]) => [x, y + 0.18, z, 1, 1, 1, 0]), { shadow: false, receive: false });

  function updateLamps(lightClock, powerLevel, eclipseAmt = 0) {
    const glow = Math.max(sm(17.85, 18.85, lightClock), eclipseAmt * 0.72) * powerLevel;
    haloInst.visible = poolInst.visible = glow > 0.02;
    haloMat.opacity = 0.88 * glow;
    poolMat.opacity = 0.48 * glow;
  }

  return {driver,
    metroTrains,
    stationGroup,
    updateMetro,
    prepare, updateTraffic,
    updatePedestrians,
    updateLamps,
    getNearestTrain(camPos) {
      let best = null;
      let bestDist = Infinity;
      for (const tr of metroTrains) {
        const d = Math.hypot(tr.x - camPos.x, tr.z - camPos.z);
        if (d < bestDist) {
          bestDist = d;
          best = tr;
        }
      }
      return best;
    }
  };
}

// Activate evenly spaced slots first, including both halves of each bus route.
export function trafficRank(slot,count) {
  let rank=0;
  for(let bit=1;bit<count;bit*=2) rank=2*rank+Number(Boolean(slot&bit));
  return rank/count;
}
