import { waterSurface, poolDeck, gardenDetail } from './water.js?v=56.2026.12.19.22.23';
import { chileanFlagTexture } from '../engine/flags.js?v=65.2026.12.19.22.23';
import { district, grandstand, infield } from './buildings.js?v=56.2026.12.19.22.23';
import { buildRace, club } from './race.js?v=56.2026.12.19.22.23';
export function buildExtraLandmarks(T, scene, mat, uniforms, helpers) {
  const { Color: C } = T;
  const PI = Math.PI;
  const TAU = PI * 2;
  const clamp = T.MathUtils.clamp;
  const mix = T.MathUtils.lerp;
  const sm = (a, b, v) => {
    const q = clamp((v - a) / (b - a), 0, 1);
    return q * q * (3 - 2 * q);
  };
  const { B, cylinder, ico, icoLite, M, mesh, box, imesh, swayGroups, makeGlassFacade } = helpers;

  const extraRoot = new T.Group();
  scene.add(extraRoot);

  // =========================================================================
  // 1. JARDÍN CHINO · PABELLÓN DE LA AMISTAD CHINO-CHILENA (-52, 0, 44)
  // =========================================================================
  const jardin = new T.Group();
  jardin.position.set(-52, 0, 44);
  extraRoot.add(jardin);

  const jCourt = new T.Mesh(new T.CylinderGeometry(24, 24.5, 0.16, 32), M('#c9beab', { roughness: 0.86 }));
  jCourt.position.y = 0.06;
  jCourt.receiveShadow = true;
  jardin.add(jCourt);

  const jPond = new T.Mesh(new T.CircleGeometry(16.5,64),waterSurface(T,uniforms,false));
  jPond.rotation.x=-PI/2;
  jPond.position.y=.19;
  gardenDetail(T,helpers,helpers.detail(jardin,200));
  jardin.add(jPond);

  const jIsland = new T.Mesh(new T.CylinderGeometry(7.2, 7.8, 0.65, 16), M('#d4cec2', { roughness: 0.84 }));
  jIsland.position.y = 0.32;
  jIsland.receiveShadow = true;
  jardin.add(jIsland);

  const pagodaRed = M('#b8252a', { roughness: 0.52, emissive: new C('#c45b40'), emissiveIntensity: 0 });
  const pagodaGold = M('#e3b23c', { metalness: 0.45, roughness: 0.35 });
  // The pavilion has its own trim material so its lighting stays local.
  const jardinGold = pagodaGold.clone();
  jardinGold.emissive.set('#ffb95f');
  jardinGold.emissiveIntensity = 0;
  const pagodaRoof = M('#35483e', { roughness: 0.72 });
  const pagodaWhite = M('#ece6d9', { roughness: 0.78 });

  // 8 vermilion columns (instanced -> 1 draw call)
  const jColEntries = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    jColEntries.push([Math.cos(a) * 5.2, 2.75, Math.sin(a) * 5.2, 0.32, 4.3, 0.32, 0]);
  }
  imesh(cylinder, pagodaRed, jColEntries, { shadow: true, parent: jardin });

  const jCoreMat = M('#d9c9b2', { emissive: new C('#ffaa44'), emissiveIntensity: 0.15 });
  mesh(new T.CylinderGeometry(3.4, 3.6, 3.8, 8), jCoreMat, 0, 2.5, 0, 1, 1, 1, jardin, true);

  // Octagonal eaves: the silhouette lifts at the corner of each roof facet.
  // Vertex tones suggest ceramic tile ribs without extra draw calls or texture assets.
  const roofMat = M('#3b5148', { roughness: 0.72, vertexColors: true, side: T.DoubleSide, emissive: new C('#72705b'), emissiveIntensity: 0 });
  function pavilionRoof(radius, base, rise, curb = false) {
    const positions = [], colors = [], indices = [], edge = [];
    const rimSegments = 40;
    const rings = [0, 0.16, 0.33, 0.55, 0.77, 0.98];
    for (let ring = 0; ring < rings.length; ring++) {
      const t = rings[ring];
      for (let i = 0; i < rimSegments; i++) {
        const facet = Math.floor(i / 5), u = (i % 5) / 5;
        const a = TAU * facet / 8, b = TAU * (facet + 1) / 8;
        const x = mix(Math.cos(a), Math.cos(b), u) * radius * (1 - t);
        const z = mix(Math.sin(a), Math.sin(b), u) * radius * (1 - t);
        const lift = 0.62 * Math.pow(Math.abs(2 * u - 1), 2) * (1 - t) ** 6;
        const y = base + rise * (t ** 1.5) + lift;
        positions.push(x, y, z);
        const tint = (i % 5 === 0 ? 0.83 : i % 5 === 2 ? 1.12 : 1.0) * (ring % 2 ? 0.90 : 1.0);
        colors.push(tint, tint, tint);
        if (ring === 0 && curb) edge.push(new T.Vector3(x, y - 0.03, z));
      }
    }
    for (let r = 0; r < rings.length - 1; r++) {
      for (let i = 0; i < rimSegments; i++) {
        const j = (i + 1) % rimSegments;
        const a = r * rimSegments + i, b = r * rimSegments + j;
        const c = a + rimSegments, d = b + rimSegments;
        indices.push(a, c, b, b, c, d);
      }
    }
    const tip = positions.length / 3;
    positions.push(0, base + rise, 0);
    colors.push(0.89, 0.89, 0.89);
    const inner = (rings.length - 1) * rimSegments;
    for (let i = 0; i < rimSegments; i++) indices.push(inner + i, tip, inner + (i + 1) % rimSegments);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const roof = new T.Mesh(geo, roofMat);
    roof.castShadow = true;
    jardin.add(roof);
    if (curb) {
      const trim = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge, true, 'centripetal'), 48, 0.15, 5, true), jardinGold);
      jardin.add(trim);
    }
  }

  pavilionRoof(8.2, 4.9, 2.6, true);
  mesh(new T.CylinderGeometry(3.2, 3.4, 2.3, 8), pagodaRed, 0, 7.8, 0, 1, 1, 1, jardin, true);
  pavilionRoof(5.6, 8.86, 2.6);
  mesh(cylinder, jardinGold, 0, 12.1, 0, 0.25, 2.0, 0.25, jardin);
  mesh(icoLite, jardinGold, 0, 13.1, 0, 0.55, 0.55, 0.55, jardin);

  // Curved vermilion arched bridge + Paifang gate posts (1 InstancedMesh!)
  const jBridgeEntries = [
    [21, 3.2, -3.2, 0.55, 6.4, 0.55, 0],
    [21, 3.2, 3.2, 0.55, 6.4, 0.55, 0]
  ];
  for (let i = 0; i < 9; i++) {
    const f = i / 8;
    const bx = mix(7.0, 18.2, f);
    const by = 0.35 + Math.sin(f * PI) * 1.9;
    jBridgeEntries.push([bx, by, 0, 1.55, 0.28, 3.1, 0]);
    if (i % 2 === 0) {
      jBridgeEntries.push([bx, by + 0.65, -1.4, 0.18, 1.15, 0.18, 0]);
      jBridgeEntries.push([bx, by + 0.65, 1.4, 0.18, 1.15, 0.18, 0]);
    }
  }
  imesh(B, pagodaRed, jBridgeEntries, { shadow: true, parent: jardin });
  box(pagodaRoof, 21, 6.5, 0, 1.6, 0.75, 8.8, jardin, true);
  box(jardinGold, 21, 5.4, 0, 0.5, 0.7, 6.4, jardin);

  // Stone lantern pillars, glowing bulbs & lotus pads (3 InstancedMeshes total)
  const jPillarEntries = [];
  const jLanternEntries = [];
  const jLotusEntries = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.4;
    const lx = Math.cos(a) * 19.5;
    const lz = Math.sin(a) * 19.5;
    jPillarEntries.push([lx, 1.1, lz, 0.5, 2.2, 0.5, 0]);
    jLanternEntries.push([lx, 2.45, lz, 0.65, 0.65, 0.65, 0]);
    jLotusEntries.push([Math.cos(a + 0.5) * 11.8, 0.21, Math.sin(a + 0.5) * 11.8, 0.95, 0.04, 0.95, 0]);
  }
  imesh(B, pagodaWhite, jPillarEntries, { shadow: false, parent: jardin });
  imesh(new T.ConeGeometry(1, 1, 4), M('#374448'),
    jPillarEntries.map(([x,,z]) => [x, 3, z, .81, .52, .81, PI / 4]), { parent: jardin });
  const blossoms = Array.from({ length: 57 }, (_, i) => {
    const a = i * 2.4, r = 22 + 1.6 * Math.sin(i * 7);
    return [r * Math.cos(a), .68, r * Math.sin(a), 1.8, .9 + .4 * Math.sin(i), 1.35, a];
  }).filter(([x,,z]) => Math.min(Math.abs(x), Math.abs(z)) > 3);
  imesh(new T.IcosahedronGeometry(1), M('#849345'), blossoms, { parent: jardin });
  const jLanternMat = new T.MeshBasicMaterial({ color: '#ffbd59' });
  const jLanternInst = imesh(B, jLanternMat, jLanternEntries, { shadow: false, receive: false, parent: jardin });
  imesh(new T.CylinderGeometry(1, 1, 1, 10), M('#4e7d45'), jLotusEntries, { shadow: false, parent: jardin });

  // =========================================================================
  // 2. PISCINA MUNICIPAL DEL PARQUE O'HIGGINS (-168, 0, 168)
  // =========================================================================
  const piscina = new T.Group();
  piscina.position.set(-168, 0, 168);
  extraRoot.add(piscina);

  box(M('#d4cfc4', { roughness: 0.82 }), 0, 0.1, 0, 56, 0.2, 72, piscina);
  const poolWater = new T.Mesh(new T.PlaneGeometry(26,50),waterSurface(T,uniforms,true));
  poolWater.rotation.x=-PI/2;
  poolWater.position.set(-3,.25,-2);
  piscina.add(poolWater);
  poolDeck(T,helpers,helpers.detail(piscina,250));

  box(M('#e2dfd7'), -3, 2.5, -29.5, 4.5, 5.0, 2.6, piscina, true);
  box(M('#e2dfd7'), -3, 5.1, -27.2, 2.8, 0.35, 4.8, piscina, true);
  box(M('#d8d2c7'), 20, 2.3, 0, 11, 4.6, 44, piscina, true);
  box(M('#2d6da3'), 20, 4.8, 0, 12.2, 0.45, 45.5, piscina, true);

  const paraCols = ['#e63946', '#ffb703', '#2a9d8f', '#4cc9f0', '#f77f00'];
  const paraPoleEntries = [];
  const paraTopEntries = [];
  for (let i = 0; i < 6; i++) {
    const pz = -22 + i * 8.8;
    paraPoleEntries.push([-21, 1.4, pz, 0.16, 2.8, 0.16, 0]);
    paraTopEntries.push([-21, 3.0, pz, 2.3, 1.1, 2.3, 0, paraCols[i % paraCols.length]]);
  }
  imesh(B, mat.metal, paraPoleEntries, { shadow: false, parent: piscina });
  imesh(new T.ConeGeometry(1, 1, 8), M('#ffffff'), paraTopEntries, { shadow: false, parent: piscina });

  // =========================================================================
  // 3. CLUB HÍPICO DE SANTIAGO (-520, 0, 55) · Polished Neoclassical Grandstand
  // =========================================================================
  const hipico = new T.Group();
  hipico.position.set(-520, 0, 55);
  extraRoot.add(hipico);

  const grass = M('#54733c', { roughness: .94 });
  grass.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb*=.94+.055*sin(fieldZ*.47);`);
    shader.vertexShader='varying float fieldZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfieldZ=(modelMatrix*vec4(position,1.)).z;');
    shader.fragmentShader='varying float fieldZ;\n'+shader.fragmentShader;
  };
  box(grass, 0, 0.02, 0, 275, 0.14, club.halfDepth * 2, hipico);

  const outerTurf = new T.Mesh(new T.RingGeometry(0.76, 0.96, 64), M('#456b34', { roughness: 0.88 }));
  outerTurf.rotation.x = -PI / 2;
  outerTurf.scale.set(112, 162, 1);
  outerTurf.position.set(-12, 0.12, 0);
  outerTurf.receiveShadow = true;
  hipico.add(outerTurf);

  const innerSand = new T.Mesh(new T.RingGeometry(0.60, 0.72, 64), M('#c4a982', { roughness: 0.92 }));
  innerSand.rotation.x = -PI / 2;
  innerSand.scale.set(112, 162, 1);
  innerSand.position.set(-12, 0.11, 0);
  hipico.add(innerSand);

  const whiteRail = M('#f4f2eb', { roughness: 0.6 });
  for (const rScale of [0.965, 0.755]) {
    const rail = new T.Mesh(new T.RingGeometry(rScale - 0.0015, rScale + 0.0015, 64), whiteRail);
    rail.rotation.x = -PI / 2;
    rail.scale.set(112, 162, 1);
    rail.position.set(-12, 0.22, 0);
    rail.position.y = 1.15;
    hipico.add(rail);
    imesh(B, whiteRail, Array.from({ length: 64 }, (_, i) => {
      const a = TAU * i / 64;
      return [-12 + 112 * rScale * Math.cos(a), .58, 162 * rScale * Math.sin(a), .16, 1.16, .16, 0];
    }), { parent: hipico, shadow: false });
  }

  // Infield Electronic Tote / Scoreboard (Marcador) & ornamental lagoon pond
  infield(T,helpers,helpers.detail(hipico,370));
  const infieldPond = new T.Mesh(new T.CircleGeometry(18,48),waterSurface(T,uniforms,false));
  infieldPond.rotation.x = -PI/2;
  infieldPond.scale.set(1.2, 1.9, 1);
  infieldPond.position.set(-18, 0.18, -26);
  hipico.add(infieldPond);
  box(mat.struct, -18, 4.5, 42, 1.2, 9.0, 1.2, hipico);
  box(mat.struct, -18, 4.5, 58, 1.2, 9.0, 1.2, hipico);
  const toteMat = new T.MeshStandardMaterial({ color: '#17232c', emissive: new C('#ffca57'), emissiveIntensity: 0.35 });
  box(toteMat, -18, 8.2, 50, 1.8, 6.2, 19, hipico, true);

  // Perimeter ornamental trees around Club Hípico
  const hTreeTrunks = [];
  const hTreeCrowns = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    if (Math.cos(a) > 0.45) continue; // keep grandstand straightaway open
    const tx = -12 + Math.cos(a) * 124;
    const tz = Math.sin(a) * 172;
    hTreeTrunks.push([tx, 2.8, tz, 0.42, 5.6, 0.42, 0]);
    hTreeCrowns.push([tx, 7.0, tz, 3.2, 3.6, 3.2, 0, i % 2 ? '#4c6939' : '#5e7a43']);
  }
  imesh(cylinder, mat.trunk, hTreeTrunks, { shadow: false, parent: hipico });
  imesh(ico, M('#ffffff', { roughness: 0.92 }), hTreeCrowns, { shadow: false, parent: hipico });

  // French Neoclassical Grandstand (east straightaway facing track)
  const stand = new T.Group();
  stand.position.set(club.stand, 0, 0);
  hipico.add(stand);

  const neoStone = M('#e6dfd0', { roughness: 0.72 });
  const mansardCopper = M('#4f7b72', { metalness: 0.35, roughness: 0.48 });
  const neoTrim = M('#cfc4b0', { roughness: 0.78 });
  const standWinMat = M('#2d4354', { emissive: new C('#ffd58c'), emissiveIntensity: 0.18, roughness: 0.3 });

  box(neoStone, 0, 8.5, 0, 24, 17, 142, stand, true);
  // Lower & upper classical glazed gallery bands
  box(standWinMat, -12.1, 8.4, 0, 0.4, 4.8, 132, stand);
  box(standWinMat, -12.1, 14.2, 0, 0.4, 2.8, 128, stand);
  // Roofline classical cornice & balustrade
  box(neoTrim, 0, 17.4, 0, 25.4, 1.0, 144, stand);
  box(neoTrim, -16, 2.2, 0, 10, 4.4, 134, stand, true);
  box(neoStone, -21, 1.1, 0, 5.5, 2.2, 130, stand, true);
  box(M('#d7d2c6'), -18, 12.2, 0, 14, 0.65, 136, stand, true);

  // Classical white colonnade pillars (instanced -> 1 draw call!)
  const standColEntries = [];
  for (let z = -62; z <= 62; z += 12.4) {
    standColEntries.push([-12.8, 8.5, z, 0.62, 16.5, 0.62, 0]);
  }
  imesh(cylinder, neoStone, standColEntries, { shadow: false, parent: stand });

  // 3 signature French mansard copper domes with upper gallery windows
  const domeSpecs = [
    [0, 17, 0, 27, 9.5, 32, 11.5],
    [0, 17, -56, 25, 7.5, 22, 8.0],
    [0, 17, 56, 25, 7.5, 22, 8.0]
  ];
  for (const [dx, dy, dz, dw, dh, dd, domeR] of domeSpecs) {
    box(neoStone, dx, dy + dh * 0.45, dz, dw, dh * 0.9, dd, stand, true);
    box(standWinMat, dx - dw * 0.5 - 0.15, dy + dh * 0.48, dz, 0.35, dh * 0.42, dd * 0.66, stand);
    const dome = new T.Mesh(new T.SphereGeometry(domeR, 18, 12, 0, TAU, 0, PI * 0.5), mansardCopper);
    dome.scale.set(0.85, 1.05, 1.0);
    dome.position.set(dx, dy + dh * 0.85, dz);
    dome.castShadow = true;
    stand.add(dome);
    mesh(cylinder, pagodaGold, dx, dy + dh * 0.85 + domeR * 1.12, dz, 0.35, 3.2, 0.35, stand);
  }
  grandstand(T,helpers,helpers.detail(stand,340));
  swayGroups.push({ g: stand, height: 34, id: 6, kind: 'hipico' });

  // Animated galloping racehorses on the turf oval
  const paddock=helpers.detail(hipico,375);
  const updateRace = buildRace(T,paddock);

  // =========================================================================
  // 4. EDIFICIO EJÉRCITO BICENTENARIO (-110, 0, -308) · Glazed Lobby & Instanced Fins
  // =========================================================================
  const ejercito = new T.Group();
  ejercito.position.set(-110, 0, -308);
  extraRoot.add(ejercito);

  const ejGlass = makeGlassFacade('#496b82', 41.2, 9, 26);
  const ejStone = M('#cbc3b4', { roughness: 0.72 });
  const ejLobbyGlass = M('#4c7b96', {
    metalness: 0.45,
    roughness: 0.22,
    emissive: new C('#ffd496'),
    emissiveIntensity: 0.28
  });

  box(M('#b8b3a8'), 0, 0.1, 24, 156, 0.2, 34, ejercito);
  // Stepped ceremonial granite stairs leading to the lobby
  box(M('#c8c2b6'), 0, 0.45, 23.5, 34, 0.9, 6.5, ejercito);
  box(M('#d4cfc3'), 0, 0.95, 21.8, 30, 0.9, 4.2, ejercito);

  box(ejGlass, 0, 14.5, 0, 144, 29, 34, ejercito, true);
  box(ejStone, 0, 29.6, 0, 147, 1.8, 36.5, ejercito, true);
  box(ejStone, 0, 2.2, 0, 146, 4.4, 36, ejercito, true);

  // Rhythmic vertical travertine brise-soleil fins (1 InstancedMesh -> saves 20 draw calls!)
  const ejFinEntries = [];
  for (let fx = -68; fx <= 68; fx += 6.8) {
    ejFinEntries.push([fx, 16.5, 17.6, 1.15, 25.5, 1.8, 0]);
  }
  imesh(B, ejStone, ejFinEntries, { shadow: true, parent: ejercito });

  // Illuminated glazed ceremonial entrance lobby + architectural canopy + mullions
  box(ejLobbyGlass, 0, 6.4, 19.2, 27, 11.4, 4.6, ejercito, true);
  box(ejStone, 0, 12.6, 21.2, 32, 1.15, 7.6, ejercito, true);
  imesh(B, mat.struct, [
    [-12.5, 6.4, 21.6, 0.55, 11.4, 0.55, 0],
    [-4.2, 6.4, 21.6, 0.42, 11.4, 0.42, 0],
    [4.2, 6.4, 21.6, 0.42, 11.4, 0.42, 0],
    [12.5, 6.4, 21.6, 0.55, 11.4, 0.55, 0]
  ], { shadow: false, parent: ejercito });

  // 3 institutional flagpoles with flags
  imesh(B, mat.metal, [
    [-14, 7.5, 29, 0.22, 15, 0.22, 0],
    [0, 8.2, 29, 0.24, 16.4, 0.24, 0],
    [14, 7.5, 29, 0.22, 15, 0.22, 0]
  ], { shadow: false, parent: ejercito });
  const ejFlag = new T.Mesh(
    new T.PlaneGeometry(3.4, 2.2),
    new T.MeshStandardMaterial({ map: chileanFlagTexture(T), side: T.DoubleSide, roughness: 0.75 }),
  );
  ejFlag.position.set(1.8, 15.1, 29);
  ejercito.add(ejFlag);
  swayGroups.push({ g: ejercito, height: 30, id: 7, kind: 'ejercito' });

  // =========================================================================
  // 5. MUSEO HISTÓRICO MILITAR DE CHILE (72, 0, -308) · Ex Escuela Militar
  // =========================================================================
  const museo = new T.Group();
  museo.position.set(72, 0, -308);
  extraRoot.add(museo);

  const brickOchre = M('#b56c4d', { roughness: 0.78 });
  const creamStone = M('#dfd5c3', { roughness: 0.76 });
  const slateRoof = M('#455059', { roughness: 0.62 });
  const museWin = M('#293c4a', { emissive: new C('#ffcf84'), emissiveIntensity: 0.16, roughness: 0.3 });

  box(M('#c4baaa'), 0, 0.1, 22, 118, 0.2, 32, museo);
  box(brickOchre, 0, 7.2, -4, 96, 14.4, 24, museo, true);
  box(brickOchre, -44, 7.8, 7, 18, 15.6, 26, museo, true);
  box(brickOchre, 44, 7.8, 7, 18, 15.6, 26, museo, true);
  box(creamStone, 0, 14.7, -4, 98, 1.1, 25.5, museo);
  box(creamStone, 0, 1.6, -4, 97, 3.2, 25, museo);
  box(slateRoof, 0, 16.4, -4, 94, 2.4, 22, museo, true);
  box(slateRoof, 0, 18.2, -4, 86, 1.4, 14, museo);
  for (const wx of [-44, 44]) {
    box(slateRoof, wx, 16.9, 7, 17, 2.4, 24, museo, true);
    box(slateRoof, wx, 18.6, 7, 12, 1.4, 18, museo);
  }
  box(creamStone, 0, 8.2, 9.5, 22, 16.4, 5.5, museo, true);
  box(creamStone, 0, 17.6, 9.5, 16, 2.4, 5.2, museo);
  box(creamStone, 0, 19.4, 9.5, 9, 1.6, 5.0, museo);
  box(museWin, 0, 7.6, 8.2, 82, 4.8, 0.5, museo);
  district(T,helpers,helpers.detail(ejercito,410),helpers.detail(museo,410));
  swayGroups.push({ g: museo, height: 22, id: 8, kind: 'museo' });

  // =========================================================================
  // 6. CAMPUS BEAUCHEF 850 & 851 · INGENIERÍA U. DE CHILE (-306, 0, -148)
  // =========================================================================
  const beauchef = new T.Group();
  beauchef.position.set(-306, 0, -148);
  extraRoot.add(beauchef);

  box(creamStone, 24, 8.5, 26, 26, 17, 68, beauchef, true);
  box(museWin, 37.2, 8.8, 26, 0.4, 6.0, 56, beauchef);
  const bColEntries = [];
  for (let bz = -2; bz <= 54; bz += 8) bColEntries.push([38.2, 8.2, bz, 0.52, 16, 0.52, 0]);
  imesh(cylinder, creamStone, bColEntries, { shadow: false, parent: beauchef });

  const b851Glass = makeGlassFacade('#587d96', 85.1, 10, 18);
  box(b851Glass, -14, 15, -18, 36, 30, 58, beauchef, true);
  box(b851Glass, 22, 12, -32, 32, 24, 34, beauchef, true);
  box(M('#b8b4aa'), 22, 24.4, -32, 33, 0.9, 35, beauchef);
  box(M('#b8b4aa'), -14, 30.4, -18, 37, 0.9, 59, beauchef);
  swayGroups.push({ g: beauchef, height: 30, id: 9, kind: 'beauchef' });

  function updateExtraLandmarks(t, simDt, stateInfo) {
    const { lightClock, powerLevel, eclipseAmt = 0, reducedMotion } = stateInfo;
    const eve = Math.max(sm(17.8, 19.0, lightClock), eclipseAmt * 0.85) * powerLevel;

    jCoreMat.emissiveIntensity = (0.06 + eve * 0.95) * powerLevel;
    // A hint of bounced lantern light retains the roof and bridge silhouettes.
    // This uses existing surfaces only, and follows the same power/dusk fade.
    roofMat.emissiveIntensity = eve * 0.16;
    jardinGold.emissiveIntensity = eve * 0.24;
    pagodaRed.emissiveIntensity = eve * 0.14;
    jLanternInst.visible = eve > 0.05;
    jLanternMat.color.set('#ffbd59').multiplyScalar(0.5 + 0.5 * eve);

    standWinMat.emissiveIntensity = (0.08 + eve * 0.85) * powerLevel;
    museWin.emissiveIntensity = (0.06 + eve * 0.72) * powerLevel;
    ejLobbyGlass.emissiveIntensity = (0.14 + eve * 0.92) * powerLevel;
    toteMat.emissiveIntensity = (0.012 + eve * 0.17) * powerLevel;


    if (paddock.visible && !reducedMotion) updateRace(t);
  }

  return { jardin, piscina, hipico, ejercito, museo, beauchef, updateExtraLandmarks };
}
