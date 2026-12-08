import { buildSantiagoSkyline, SKYLINE_TOWERS } from './skyline.js?v=12.1111';

export function buildParkWorld(T, scene, mat, uniforms, helpers) {
  const { Vector3: V, Color: C } = T;
  const PI = Math.PI;
  const TAU = PI * 2;
  const clamp = T.MathUtils.clamp;
  const mix = T.MathUtils.lerp;
  const sm = (a, b, v) => {
    const q = clamp((v - a) / (b - a), 0, 1);
    return q * q * (3 - 2 * q);
  };
  const { B, cylinder, ico, icoLite, M, mesh, box, imesh, rand, swayGroups } = helpers;

  const parkRoot = new T.Group();
  scene.add(parkRoot);

  // Broad valley floor & park lawn
  box(M('#777966'), 0, -8.5, 0, 14400, 1, 14400);
  // Urban ground west & east of Autopista Central (leaving trench open at x ∈ [197, 259])
  box(mat.sand, -920, -0.18, 0, 2234, 0.24, 3400);
  box(mat.sand, 1280, -0.18, 0, 2042, 0.24, 3400);

  // Parque O'Higgins lush lawn pad
  box(mat.grass, -25, -0.02, 4, 416, 0.14, 502);
  // Subtle grassy park perimeter mounds/edges
  box(mat.grass2, -25, 0.06, -242, 412, 0.14, 10);
  box(mat.grass2, -25, 0.06, 250, 412, 0.14, 10);

  // Paved main park promenades & connecting walks
  // 1. Main East-West promenade from Metro Parque O'Higgins overpass (x=180, z=-14) to Movistar Arena & heart of park
  const walkwayMat = mat.concrete;
  box(walkwayMat, 140, 0.09, -14, 86, 0.06, 13);
  // Diagonal boulevard from Metro entry toward Movistar Arena plaza
  const metroDiag = box(walkwayMat, 122, 0.09, -36, 76, 0.06, 12);
  metroDiag.rotation.y = 0.42;
  // North-south central avenue inside park between Fantasilandia/Laguna and Movistar Arena/Elipse
  box(walkwayMat, -72, 0.08, -10, 9.5, 0.06, 460);
  // East-west central avenue between Movistar/Fantasilandia and Laguna/Elipse
  box(walkwayMat, -18, 0.08, -12, 375, 0.06, 9);
  // Path to Pueblito & Teatro La Cúpula
  box(walkwayMat, 114, 0.08, 95, 8.5, 0.06, 195);
  box(walkwayMat, 40, 0.08, 54, 150, 0.06, 7.5);
  // Park perimeter sidewalk
  box(walkwayMat, -25, 0.08, -246, 420, 0.06, 4.5);
  box(walkwayMat, -25, 0.08, 254, 420, 0.06, 4.5);
  box(walkwayMat, -232, 0.08, 4, 4.5, 0.06, 504);
  box(walkwayMat, 182, 0.08, 4, 5.5, 0.06, 504);

  // Helper to build crisp canvas signage
  function makeSignTexture(text, subtext, bg, fg, accent) {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 128;
    const c = cv.getContext('2d');
    c.fillStyle = bg;
    c.fillRect(0, 0, 512, 128);
    if (accent) {
      c.fillStyle = accent;
      c.fillRect(0, 0, 512, 12);
      c.fillRect(0, 116, 512, 12);
    }
    c.fillStyle = fg;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = subtext ? '800 44px system-ui, sans-serif' : '800 50px system-ui, sans-serif';
    c.fillText(text, 256, subtext ? 50 : 64);
    if (subtext) {
      c.font = '650 22px system-ui, sans-serif';
      c.fillStyle = accent || '#cde8ff';
      c.fillText(subtext, 256, 93);
    }
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  // =========================================================================
  // 1. MOVISTAR ARENA (x = 58, z = -66)
  // =========================================================================
  const arenaGroup = new T.Group();
  arenaGroup.position.set(58, 0, -66);
  parkRoot.add(arenaGroup);

  // Paved circular plaza / explanada
  const arenaPlaza = new T.Mesh(new T.CylinderGeometry(64, 65, 0.24, 40), mat.concrete);
  arenaPlaza.position.y = 0.08;
  arenaPlaza.receiveShadow = true;
  arenaGroup.add(arenaPlaza);

  const arenaRingPave = new T.Mesh(
    new T.RingGeometry(49.5, 62.5, 44),
    M('#9c634c', { roughness: 0.86, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  );
  arenaRingPave.rotation.x = -PI / 2;
  arenaRingPave.position.y = 0.22;
  arenaGroup.add(arenaRingPave);

  // Concert crowd gathering on the Movistar Arena plaza (1 InstancedMesh, visible during 'concert')
  const concertCrowdEntries = [];
  const concertCols = ['#f8f9fa', '#ff6b6b', '#4cc9f0', '#ffd166', '#c77dff', '#80ed99'];
  for (let i = 0; i < 160; i++) {
    const a = rand() * TAU;
    const r = 51.5 + rand() * 11.5;
    concertCrowdEntries.push([Math.cos(a) * r, 1.02, Math.sin(a) * r, 0.58, 1.65, 0.58, rand() * TAU, concertCols[i % concertCols.length]]);
  }
  const concertCrowd = imesh(B, M('#ffffff', { roughness: 0.8 }), concertCrowdEntries, { shadow: false, parent: arenaGroup });
  concertCrowd.visible = false;

  // Stepped concrete drum base & illuminated glass concourse
  const arenaConcrete = M('#b2afa6', { roughness: 0.78 });
  const arenaDarkMetal = M('#384752', { metalness: 0.58, roughness: 0.36 });
  const arenaTitanium = M('#c8d0d4', { metalness: 0.38, roughness: 0.58 });
  const arenaGlass = M('#294557', {
    metalness: 0.5,
    roughness: 0.25,
    emissive: new C('#38a3dc'),
    emissiveIntensity: 0.08
  });

  const baseDrum = new T.Mesh(new T.CylinderGeometry(48.5, 50.5, 4.4, 36), arenaConcrete);
  baseDrum.position.y = 2.2;
  baseDrum.castShadow = true;
  baseDrum.receiveShadow = true;
  arenaGroup.add(baseDrum);

  const concourseGlass = new T.Mesh(new T.CylinderGeometry(47.2, 47.6, 5.2, 36), arenaGlass);
  concourseGlass.position.y = 6.8;
  concourseGlass.castShadow = true;
  arenaGroup.add(concourseGlass);

  // Perimeter structural buttress fins around concourse (24 fins -> 1 InstancedMesh!)
  const finEntries = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    finEntries.push([Math.cos(a) * 48.2, 5.3, Math.sin(a) * 48.2, 1.4, 10.6, 4.2, -a + PI / 2]);
  }
  imesh(B, arenaConcrete, finEntries, { shadow: true, parent: arenaGroup });

  // Upper cornice collar + signature glowing LED ring
  const arenaUpperRing = new T.Mesh(new T.CylinderGeometry(49.2, 48.8, 2.2, 36), arenaDarkMetal);
  arenaUpperRing.position.y = 10.4;
  arenaUpperRing.castShadow = true;
  arenaGroup.add(arenaUpperRing);

  const arenaLedMat = new T.MeshStandardMaterial({
    color: '#34b4ff',
    emissive: new C('#16a4ff'),
    emissiveIntensity: 0.85,
    roughness: 0.28,
    metalness: 0.2
  });
  const arenaLedRing = new T.Mesh(new T.TorusGeometry(49.35, 0.55, 10, 56), arenaLedMat);
  arenaLedRing.rotation.x = PI / 2;
  arenaLedRing.position.y = 10.65;
  arenaGroup.add(arenaLedRing);

  // Painted sheet-metal courses on the existing dome shell, not extra geometry.
  const roofCanvas = document.createElement('canvas');
  roofCanvas.width = 512;
  roofCanvas.height = 256;
  const roofPaint = roofCanvas.getContext('2d');
  const courseHeight = 32;
  const bayWidth = roofCanvas.width / 18;
  for (let row = 0; row < 8; row++) {
    const y = row * courseHeight;
    const offset = row % 2 ? bayWidth / 2 : 0;
    for (let bay = -1; bay < 18; bay++) {
      const x = bay * bayWidth + offset;
      const wrappedBay = (bay + 18) % 18;
      const shade = 228 + ((row * 11 + wrappedBay * 7) % 22);
      roofPaint.fillStyle = `rgb(${shade},${shade},${shade})`;
      roofPaint.fillRect(x, y, bayWidth + 0.5, courseHeight);
      roofPaint.fillStyle = '#aab3bb';
      roofPaint.fillRect(x, y, 1, courseHeight);
    }
    roofPaint.fillStyle = '#aab3bb';
    roofPaint.fillRect(0, y, roofCanvas.width, 1);
    roofPaint.fillStyle = '#f8fafb';
    roofPaint.fillRect(0, y + 1, roofCanvas.width, 1);
  }
  const roofTexture = new T.CanvasTexture(roofCanvas);
  roofTexture.colorSpace = T.SRGBColorSpace;
  roofTexture.wrapS = T.RepeatWrapping;
  roofTexture.anisotropy = 4;
  arenaTitanium.map = roofTexture;
  const domeGeo = new T.SphereGeometry(47.6, 36, 18, 0, TAU, 0, PI * 0.48);
  const domeMesh = new T.Mesh(domeGeo, arenaTitanium);
  domeMesh.scale.set(1, 0.49, 1);
  domeMesh.position.y = 10.8;
  domeMesh.castShadow = true;
  domeMesh.receiveShadow = true;
  arenaGroup.add(domeMesh);

  // 18 radial sculptural arched ribs on the dome (1 InstancedMesh!)
  const ribCurvePts = [];
  for (let i = 0; i <= 14; i++) {
    const th = (i / 14) * PI * 0.47;
    ribCurvePts.push(new V(Math.sin(th) * 48.1, 10.8 + Math.cos(th) * 47.6 * 0.495, 0));
  }
  const ribGeo = new T.TubeGeometry(new T.CatmullRomCurve3(ribCurvePts), 14, 0.48, 6, false);
  const ribEntries = [];
  for (let i = 0; i < 18; i++) ribEntries.push([0, 0, 0, 1, 1, 1, (i / 18) * TAU]);
  imesh(ribGeo, arenaDarkMetal, ribEntries, { shadow: false, parent: arenaGroup });

  // Crown lantern / oculus ring at the top of the dome
  const arenaCrownMat = new T.MeshStandardMaterial({
    color: '#63d2ff',
    emissive: new C('#2bb8ff'),
    emissiveIntensity: 0.9,
    roughness: 0.25
  });
  const arenaCrown = new T.Mesh(new T.CylinderGeometry(9.5, 11.2, 2.3, 24), arenaDarkMetal);
  arenaCrown.position.y = 33.8;
  arenaGroup.add(arenaCrown);
  const arenaCrownGlow = new T.Mesh(new T.TorusGeometry(10.5, 0.55, 8, 32), arenaCrownMat);
  arenaCrownGlow.rotation.x = PI / 2;
  arenaCrownGlow.position.y = 34.4;
  arenaGroup.add(arenaCrownGlow);

  // Four entrance marquees + illuminated "MOVISTAR ARENA" fascia signs
  const arenaSignTex = makeSignTexture('MOVISTAR ARENA', 'PARQUE O’HIGGINS', '#0d2238', '#ffffff', '#1eb8ff');
  const arenaSignMat = new T.MeshStandardMaterial({
    map: arenaSignTex,
    emissiveMap: arenaSignTex,
    emissive: new C('#ffffff'),
    emissiveIntensity: 0.55,
    roughness: 0.4
  });
  const pCanopies = [], pCols = [];
  for (const ang of [0.35, -1.25, 2.15, 3.55]) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    pCanopies.push([ca * 50.8, 5.6, -sa * 50.8, 5.4, 1.1, 16, ang]);
    for (const dz of [-7.2, 7.2]) {
      pCols.push([ca * 52.8 + sa * dz, 2.8, -sa * 52.8 + ca * dz, 1.0, 5.6, 1.0, ang]);
    }
    const sign = new T.Mesh(new T.PlaneGeometry(14.5, 3.4), arenaSignMat);
    sign.position.set(ca * 53.6, 6.2, -sa * 53.6);
    sign.rotation.y = ang + PI / 2;
    arenaGroup.add(sign);
  }
  imesh(B, arenaDarkMetal, pCanopies, { shadow: true, parent: arenaGroup });
  imesh(B, arenaConcrete, pCols, { shadow: false, parent: arenaGroup });

  // Concert searchlight beams anchored around the Movistar Arena crown (soft volumetric fade shader)
  const arenaBeamsGroup = new T.Group();
  arenaGroup.add(arenaBeamsGroup);
  const arenaBeams = [];
  const beamGeo = new T.ConeGeometry(10.5, 118, 16, 1, true);
  beamGeo.translate(0, 59, 0);
  const beamColors = ['#29c7ff', '#ff4dd2', '#64f0ff', '#a970ff', '#29c7ff', '#ffd166'];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const bm = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: {
        uColor: { value: new C(beamColors[i]) },
        uOpacity: { value: 0.0 }
      },
      vertexShader: `varying vec2 vUv; varying vec3 vNorm; varying vec3 vView;
        void main(){
          vUv=uv;
          vec4 mv=modelViewMatrix*vec4(position,1.);
          vNorm=normalize(normalMatrix*normal);
          vView=normalize(-mv.xyz);
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader: `varying vec2 vUv; varying vec3 vNorm; varying vec3 vView;
        uniform vec3 uColor; uniform float uOpacity;
        void main(){
          float edge=pow(abs(dot(vNorm,vView)),1.35);
          float vert=smoothstep(0.,.14,vUv.y)*pow(1.-vUv.y,1.65);
          float alpha=edge*vert*uOpacity;
          if(alpha<.004)discard;
          gl_FragColor=vec4(uColor,alpha);
        }`
    });
    const cone = new T.Mesh(beamGeo, bm);
    cone.position.set(Math.cos(a) * 14, 33.8, Math.sin(a) * 14);
    arenaBeamsGroup.add(cone);
    arenaBeams.push({ mesh: cone, mat: bm, baseAngle: a, phase: i * 1.13 });
  }
  swayGroups.push({ g: arenaGroup, height: 36, id: 1, kind: 'arena' });

  // =========================================================================
  // 2. FANTASILANDIA (x ∈ [-218, -78], z ∈ [-232, -82])
  // =========================================================================
  const fantaGroup = new T.Group();
  parkRoot.add(fantaGroup);

  // Festive colored plaza paving inside Fantasilandia
  box(M('#87857f', { roughness: 0.85 }), -148, 0.07, -156, 138, 0.10, 148, fantaGroup);
  box(M('#a99e8f', { roughness: 0.84 }), -142, 0.11, -130, 114, 0.05, 84, fantaGroup);

  // Perimeter fence around Fantasilandia
  const fenceMat = M('#32485c', { metalness: 0.45, roughness: 0.5 });
  box(fenceMat, -148, 1.5, -230, 138, 3.0, 0.6, fantaGroup);
  box(fenceMat, -148, 1.5, -82, 138, 3.0, 0.6, fantaGroup);
  box(fenceMat, -217, 1.5, -156, 0.6, 3.0, 148, fantaGroup);
  box(fenceMat, -79, 1.5, -196, 0.6, 3.0, 68, fantaGroup);
  box(fenceMat, -79, 1.5, -100, 0.6, 3.0, 36, fantaGroup);

  // Entrance Portal ("FANTASILANDIA") facing east at x = -79, z = -140
  const portalGroup = new T.Group();
  portalGroup.position.set(-79, 0, -140);
  fantaGroup.add(portalGroup);
  const fantaRed = M('#d93a49', { roughness: 0.48 });
  const fantaGold = M('#f4b942', { roughness: 0.42, metalness: 0.25 });
  const fantaBlue = M('#1f6fd4', { roughness: 0.46 });
  const fantaTeal = M('#18a999', { roughness: 0.45 });
  const fantaPurple = M('#7c4dff', { roughness: 0.45 });

  box(fantaRed, 0, 5.5, -10.5, 3.2, 11, 3.2, portalGroup, true);
  box(fantaRed, 0, 5.5, 10.5, 3.2, 11, 3.2, portalGroup, true);
  mesh(new T.ConeGeometry(2.8, 5.2, 8), fantaGold, 0, 13.5, -10.5, 1, 1, 1, portalGroup, true);
  mesh(new T.ConeGeometry(2.8, 5.2, 8), fantaGold, 0, 13.5, 10.5, 1, 1, 1, portalGroup, true);
  box(fantaBlue, 0, 9.6, 0, 2.8, 3.2, 22, portalGroup, true);

  const fantaSignTex = makeSignTexture('FANTASILANDIA', 'LA DIVERSIÓN TOTAL', '#c9233b', '#fff6d6', '#ffd047');
  const fantaSignMat = new T.MeshStandardMaterial({
    map: fantaSignTex,
    emissiveMap: fantaSignTex,
    emissive: new C('#fff3d1'),
    emissiveIntensity: 0.65,
    roughness: 0.35
  });
  const fantaSignE = new T.Mesh(new T.PlaneGeometry(18.5, 4.4), fantaSignMat);
  fantaSignE.position.set(1.55, 9.8, 0);
  fantaSignE.rotation.y = PI / 2;
  portalGroup.add(fantaSignE);
  const fantaSignW = fantaSignE.clone();
  fantaSignW.position.x = -1.55;
  fantaSignW.rotation.y = -PI / 2;
  portalGroup.add(fantaSignW);

  // 2A. MONTAÑA RUSA (Boomerang / Raptor style) with vertical loop & animated 5-car train
  const coasterGroup = new T.Group();
  fantaGroup.add(coasterGroup);

  // Closed 3D spline inside x ∈ [-208, -104], z ∈ [-222, -148]
  const rawTrackPts = [
    new V(-118, 3.5, -156),  // station
    new V(-138, 3.5, -156),
    new V(-166, 13.0, -158), // lift hill climbing
    new V(-196, 26.5, -165), // crest of lift hill!
    new V(-206, 23.0, -184), // sweeping west turn
    new V(-196, 10.5, -204), // steep first drop!
    new V(-174, 5.0, -210),  // bottom of drop into loop
    // Vertical loop centered around (-160, 12.5, -206)
    new V(-159, 6.2, -209),
    new V(-153, 13.5, -208),
    new V(-161, 20.8, -205),
    new V(-169, 13.8, -202),
    new V(-160, 5.8, -200),
    // High banked east turnaround
    new V(-134, 11.5, -214),
    new V(-110, 19.5, -210),
    new V(-104, 15.0, -190),
    new V(-124, 7.5, -182),
    new V(-146, 13.5, -180), // airtime camelback hill
    new V(-124, 6.8, -168),
    new V(-108, 4.0, -162)
  ];
  const coasterCurve = new T.CatmullRomCurve3(rawTrackPts, true, 'catmullrom', 0.42);
  const trackSpineMat = M('#e34a3c', { metalness: 0.42, roughness: 0.36 });
  const trackRailMat = new T.MeshStandardMaterial({
    color: '#f4d156',
    emissive: new C('#ffbe3b'),
    emissiveIntensity: 0.15,
    metalness: 0.55,
    roughness: 0.30
  });
  const supportMat = M('#385978', { metalness: 0.50, roughness: 0.42 });

  const coasterTube = new T.Mesh(new T.TubeGeometry(coasterCurve, 190, 0.52, 7, true), trackSpineMat);
  coasterTube.castShadow = true;
  coasterGroup.add(coasterTube);

  // Parallel top rail highlight
  const railPts = [];
  for (let i = 0; i < 120; i++) {
    const pt = coasterCurve.getPointAt(i / 120);
    pt.y += 0.62;
    railPts.push(pt);
  }
  const railCurve = new T.CatmullRomCurve3(railPts, true);
  const coasterRail = new T.Mesh(new T.TubeGeometry(railCurve, 140, 0.24, 5, true), trackRailMat);
  coasterGroup.add(coasterRail);

  // Steel support columns along the coaster track
  const colEntries = [];
  for (let i = 0; i < 38; i++) {
    const pt = coasterCurve.getPointAt(i / 38);
    if (pt.y < 2.2) continue;
    // Skip columns right under the upper half of the loop
    if (pt.x > -171 && pt.x < -151 && pt.z < -200 && pt.z > -211 && pt.y > 10) continue;
    colEntries.push([pt.x, pt.y * 0.5, pt.z, 0.55, pt.y, 0.55, 0]);
  }
  imesh(cylinder, supportMat, colEntries, { shadow: true });

  // Coaster boarding station roof
  box(fantaBlue, -128, 5.4, -156, 22, 0.7, 7.6, coasterGroup, true);
  box(arenaConcrete, -128, 1.5, -156, 21, 3.0, 6.2, coasterGroup);

  // Animated 5-car roller coaster train
  const coasterCars = [];
  const carColors = ['#ffcf33', '#ff595e', '#1982c4', '#ffca3a', '#ff595e'];
  for (let i = 0; i < 5; i++) {
    const car = new T.Group();
    box(M(carColors[i], { roughness: 0.35, metalness: 0.2 }), 0, 0.75, 0, 1.65, 1.05, 2.55, car, false);
    box(M('#1e2b36', { roughness: 0.4 }), 0, 1.25, -0.1, 1.32, 0.5, 1.6, car);
    if (i === 0) {
      const noseLight = new T.MeshBasicMaterial({ color: '#fff4be' });
      box(noseLight, 0, 0.72, 1.32, 0.85, 0.32, 0.12, car);
    }
    coasterGroup.add(car);
    coasterCars.push(car);
  }

  // 2B. RUEDA DE LA FORTUNA (Ferris Wheel) at x = -114, z = -114
  const wheelBase = new T.Group();
  wheelBase.position.set(-114, 0, -114);
  wheelBase.rotation.y = 0.38;
  fantaGroup.add(wheelBase);

  const wheelHubY = 20.5;
  const wheelR = 16.5;
  const wheelSteel = M('#e2e6ea', { metalness: 0.52, roughness: 0.35 });
  // Twin A-frame legs
  for (const side of [-1, 1]) {
    for (const splay of [-1, 1]) {
      const leg = new T.Mesh(B, wheelSteel);
      leg.scale.set(0.75, 22.8, 0.75);
      leg.position.set(splay * 4.5, wheelHubY * 0.5, side * 3.1);
      leg.rotation.z = splay * 0.36;
      leg.castShadow = true;
      wheelBase.add(leg);
    }
  }
  box(fantaRed, 0, 0.9, 0, 15, 1.8, 9.5, wheelBase, true);

  const wheelRotor = new T.Group();
  wheelRotor.position.y = wheelHubY;
  wheelBase.add(wheelRotor);

  const wheelRimMat = new T.MeshStandardMaterial({
    color: '#ffe07d',
    emissive: new C('#ffb830'),
    emissiveIntensity: 0.35,
    metalness: 0.45,
    roughness: 0.32
  });
  for (const dz of [-1.45, 1.45]) {
    const outerRim = new T.Mesh(new T.TorusGeometry(wheelR, 0.34, 8, 40), wheelRimMat);
    outerRim.position.z = dz;
    wheelRotor.add(outerRim);
    const innerRim = new T.Mesh(new T.TorusGeometry(wheelR * 0.62, 0.22, 6, 32), wheelSteel);
    innerRim.position.z = dz;
    wheelRotor.add(innerRim);
  }
  const hubAxle = new T.Mesh(cylinder, fantaGold);
  hubAxle.scale.set(1.6, 5.2, 1.6);
  hubAxle.rotation.x = PI / 2;
  wheelRotor.add(hubAxle);

  const gondolaPalette = ['#ff4d6d', '#ffb703', '#2ec4b6', '#4cc9f0', '#9b5de5', '#fb5607'];
  const spokeGeo = new T.BoxGeometry(0.18, wheelR * 2, 0.18);
  const spokeInst = new T.InstancedMesh(spokeGeo, wheelSteel, 16);
  const sD = new T.Object3D();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI;
    for (let s = 0; s < 2; s++) {
      sD.position.set(0, 0, s ? 1.45 : -1.45);
      sD.rotation.set(0, 0, a);
      sD.scale.set(1, 1, 1);
      sD.updateMatrix();
      spokeInst.setMatrixAt(i * 2 + s, sD.matrix);
    }
  }
  wheelRotor.add(spokeInst);

  const wheelGondolaInst = new T.InstancedMesh(B, M('#ffffff', { roughness: 0.36 }), 16);
  const gondolaMatrix = new T.Matrix4();
  const gondolaX = new Float64Array(16);
  const gondolaY = new Float64Array(16);
  const gCol = new C();
  const wheelBulbEntries = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    const gx = Math.cos(a) * wheelR;
    const gy = Math.sin(a) * wheelR;
    const colHex = gondolaPalette[i % gondolaPalette.length];
    gondolaX[i] = gx;
    gondolaY[i] = gy;
    gondolaMatrix.makeScale(2.0, 1.9, 2.3).setPosition(gx, gy - 1.4, 0);
    wheelGondolaInst.setMatrixAt(i, gondolaMatrix);
    wheelGondolaInst.setColorAt(i, gCol.set(colHex));
    wheelBulbEntries.push([gx, gy, 1.75, 0.45, 0.45, 0.45, 0, colHex]);
  }
  wheelRotor.add(wheelGondolaInst);
  const wheelBulbMat = new T.MeshBasicMaterial({ color: '#ffffff' });
  imesh(icoLite, wheelBulbMat, wheelBulbEntries, { shadow: false, receive: false, parent: wheelRotor });
  swayGroups.push({ g: wheelBase, height: 37, id: 2, kind: 'wheel' });

  // 2C. EVOLUTION / KAMIKAZE PENDULUM at x = -176, z = -114
  const evoGroup = new T.Group();
  evoGroup.position.set(-176, 0, -114);
  fantaGroup.add(evoGroup);
  for (const side of [-1, 1]) {
    const post = new T.Mesh(B, fantaBlue);
    post.scale.set(1.1, 22, 1.1);
    post.position.set(side * 4.4, 10.5, 0);
    post.rotation.z = side * 0.20;
    post.castShadow = true;
    evoGroup.add(post);
  }
  box(fantaGold, 0, 21.2, 0, 4.4, 1.8, 2.4, evoGroup);
  const evoArm = new T.Group();
  evoArm.position.y = 21.2;
  evoGroup.add(evoArm);
  box(fantaRed, 0, -6.5, 0, 1.0, 15.5, 1.0, evoArm, true);
  box(fantaGold, 0, 4.2, 0, 2.6, 3.2, 2.6, evoArm);
  const evoStar = new T.Group();
  evoStar.position.y = -14.2;
  evoArm.add(evoStar);
  const evoRingMat = new T.MeshStandardMaterial({
    color: '#ff6bd6',
    emissive: new C('#ff3dc8'),
    emissiveIntensity: 0.55,
    roughness: 0.3
  });
  const evoRing = new T.Mesh(new T.TorusGeometry(4.4, 0.42, 8, 24), evoRingMat);
  evoRing.rotation.x = PI / 2;
  evoStar.add(evoRing);
  const evoSeatEntries = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    evoSeatEntries.push([Math.cos(a) * 4.4, -0.5, Math.sin(a) * 4.4, 1.2, 1.0, 1.2, 0, gondolaPalette[i % gondolaPalette.length]]);
  }
  imesh(B, M('#ffffff'), evoSeatEntries, { shadow: false, parent: evoStar });
  swayGroups.push({ g: evoGroup, height: 24, id: 3, kind: 'ride' });

  // 2D. BARCO PIRATA at x = -145, z = -104
  const pirateGroup = new T.Group();
  pirateGroup.position.set(-145, 0, -104);
  fantaGroup.add(pirateGroup);
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      const leg = new T.Mesh(B, M('#6c5641'));
      leg.scale.set(0.55, 13.5, 0.55);
      leg.position.set(d * 2.5, 6.4, s * 2.2);
      leg.rotation.z = d * 0.24;
      pirateGroup.add(leg);
    }
  }
  const piratePivot = new T.Group();
  piratePivot.position.y = 12.6;
  pirateGroup.add(piratePivot);
  box(M('#8f704e'), 0, -4.5, 0, 0.5, 9.0, 0.5, piratePivot);
  box(M('#7e3d28', { roughness: 0.65 }), 0, -9.2, 0, 11.5, 2.4, 3.4, piratePivot, true);
  box(fantaGold, -5.2, -7.8, 0, 2.2, 1.2, 2.8, piratePivot);
  box(fantaGold, 5.2, -7.8, 0, 2.2, 1.2, 2.8, piratePivot);

  // 2E. CASTILLO ENCANTADO (instanced towers & spires)
  const castle = new T.Group();
  castle.position.set(-200, 0, -106);
  fantaGroup.add(castle);
  const castleWall = M('#807994', { roughness: 0.78 });
  const castleRoof = M('#4c3975', { roughness: 0.55, emissive: new C('#381e6b'), emissiveIntensity: 0.14 });
  box(castleWall, 0, 5.2, 0, 14, 10.4, 12, castle, true);
  const cTowers = [], cRoofs = [];
  for (const [tx, tz, th] of [[-7, -6, 14], [7, -6, 14], [-7, 6, 12.5], [7, 6, 12.5], [0, 0, 17]]) {
    cTowers.push([tx, th * 0.5, tz, 2.2, th, 2.2, 0]);
    cRoofs.push([tx, th + 2.3, tz, 2.8, 4.8, 2.8, 0]);
  }
  imesh(cylinder, castleWall, cTowers, { shadow: true, parent: castle });
  imesh(new T.ConeGeometry(1, 1, 8), castleRoof, cRoofs, { shadow: false, parent: castle });

  // 2F. XTREME FALL (iconic 58m vertical drop tower at x = -188, z = -172)
  const xtremeGroup = new T.Group();
  xtremeGroup.position.set(-188, 0, -172);
  fantaGroup.add(xtremeGroup);
  box(fantaRed, 0, 1.2, 0, 9.5, 2.4, 9.5, xtremeGroup, true);
  const xRedSegs = [], xWhiteSegs = [];
  for (let seg = 0; seg < 7; seg++) {
    (seg % 2 === 0 ? xRedSegs : xWhiteSegs).push([0, 6.2 + seg * 7.6, 0, 2.6, 7.6, 2.6, 0]);
  }
  imesh(B, fantaRed, xRedSegs, { shadow: true, parent: xtremeGroup });
  imesh(B, M('#eceae4', { roughness: 0.45 }), xWhiteSegs, { shadow: true, parent: xtremeGroup });
  box(fantaGold, 0, 57.2, 0, 4.4, 2.8, 4.4, xtremeGroup, false);
  const xtremeBeaconMat = new T.MeshBasicMaterial({ color: '#ff3b30' });
  const xtremeBeacon = new T.Mesh(icoLite, xtremeBeaconMat);
  xtremeBeacon.scale.setScalar(0.85);
  xtremeBeacon.position.set(0, 59.5, 0);
  xtremeGroup.add(xtremeBeacon);
  const xtremeRingMat = new T.MeshStandardMaterial({
    color: '#38e8ff',
    emissive: new C('#00d4ff'),
    emissiveIntensity: 0.75,
    roughness: 0.3
  });
  const xtremeCar = new T.Group();
  const xRing = new T.Mesh(new T.TorusGeometry(3.2, 0.55, 8, 20), xtremeRingMat);
  xRing.rotation.x = PI / 2;
  xtremeCar.add(xRing);
  const xSeatEntries = [];
  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * TAU;
    xSeatEntries.push([Math.cos(a) * 3.2, -0.45, Math.sin(a) * 3.2, 0.95, 1.1, 0.95, 0]);
  }
  imesh(B, fantaGold, xSeatEntries, { shadow: false, parent: xtremeCar });
  xtremeCar.position.y = 14;
  xtremeGroup.add(xtremeCar);
  swayGroups.push({ g: xtremeGroup, height: 58, id: 10, kind: 'xtreme' });

  // Warm ground glow pools inside Fantasilandia for night ambiance
  const fantaPoolMat = new T.MeshBasicMaterial({
    color: '#ffbf69',
    transparent: true,
    opacity: 0.0,
    blending: T.AdditiveBlending,
    depthWrite: false
  });
  const fantaPoolGeo = new T.CircleGeometry(18, 20);
  fantaPoolGeo.rotateX(-PI / 2);
  const fantaPoolInst = imesh(
    fantaPoolGeo,
    fantaPoolMat,
    [[-114, 0.22, -114, 1, 1, 1, 0], [-145, 0.22, -104, 1, 1, 1, 0], [-176, 0.22, -114, 1, 1, 1, 0],
     [-188, 0.22, -172, 1, 1, 1, 0], [-128, 0.22, -156, 1, 1, 1, 0], [-95, 0.22, -140, 1, 1, 1, 0]],
    { shadow: false, receive: false, parent: fantaGroup }
  );

  // Colorful booths / carousels along Fantasilandia midway (instanced!)
  const boothCols = ['#d93a49', '#1f6fd4', '#18a999', '#f4b942', '#7c4dff'];
  const boothBases = [], boothTops = [];
  for (const [i, [bx, bz, bw, bd]] of [
    [-98, -158, 9, 6], [-115, -138, 8, 6], [-136, -130, 9, 7],
    [-162, -134, 8, 6], [-188, -138, 10, 7], [-96, -98, 8, 6]
  ].entries()) {
    boothBases.push([bx, 2.1, bz, bw, 4.2, bd, 0]);
    const r = Math.max(bw, bd) * 0.68;
    boothTops.push([bx, 5.7, bz, r, 3.2, r, 0, boothCols[i % boothCols.length]]);
  }
  imesh(B, M('#e5dfd3'), boothBases, { shadow: false, parent: fantaGroup });
  imesh(new T.ConeGeometry(1, 1, 6), M('#ffffff'), boothTops, { shadow: false, parent: fantaGroup });

  // Twinkling Fantasilandia string lights (36 bulbs -> 1 InstancedMesh!)
  const fantaLightGeo = new T.SphereGeometry(0.45, 6, 6);
  const stringCols = ['#ffd166', '#ff595e', '#4cc9f0', '#b5179e', '#80ed99'];
  const fantaStringEntries = [];
  for (let i = 0; i < 36; i++) {
    const u = i / 36;
    const x = mix(-206, -84, (i % 12) / 11);
    const z = -96 - Math.floor(i / 12) * 38 + Math.sin(u * TAU * 3) * 6;
    fantaStringEntries.push([x, 6.2 + Math.sin(i * 1.3) * 0.5, z, 1, 1, 1, 0, stringCols[i % stringCols.length]]);
  }
  const fantaStringMat = new T.MeshBasicMaterial({ color: '#ffffff' });
  const fantaStringInst = imesh(fantaLightGeo, fantaStringMat, fantaStringEntries, { shadow: false, receive: false, parent: fantaGroup });

  // =========================================================================
  // 3. ELIPSE DEL PARQUE O'HIGGINS (x = -14, z = 138) + FONDAS & FESTIVAL
  // =========================================================================
  const elipseGroup = new T.Group();
  elipseGroup.position.set(-14, 0, 138);
  parkRoot.add(elipseGroup);

  // Outer grassy amphitheater ring & grand asphalt oval
  const elipseRim = new T.Mesh(new T.CylinderGeometry(1, 1.07, 1.3, 48), mat.grass2);
  elipseRim.scale.set(82, 1, 51);
  elipseRim.position.y = 0.32;
  elipseRim.receiveShadow = true;
  elipseGroup.add(elipseRim);

  const elipsePad = new T.Mesh(new T.CylinderGeometry(1, 1, 0.25, 48), mat.minor);
  elipsePad.scale.set(74, 1, 44);
  elipsePad.position.y = 0.88;
  elipsePad.receiveShadow = true;
  elipseGroup.add(elipsePad);

  // Crisp oval parade marking lines
  const ovalTrack = new T.Mesh(new T.RingGeometry(0.91, 0.94, 56), M('#e0d8c0', { roughness: 0.85 }));
  ovalTrack.rotation.x = -PI / 2;
  ovalTrack.scale.set(73, 43, 1);
  ovalTrack.position.y = 1.02;
  elipseGroup.add(ovalTrack);

  // Tribuna Oficial (Grandstand) on north side of Elipse
  const tribuna = new T.Group();
  tribuna.position.set(0, 1.0, -45);
  elipseGroup.add(tribuna);
  box(mat.concrete, 0, 2.2, 0, 48, 4.4, 11, tribuna, true);
  box(M('#8e9396'), 0, 5.0, -2.5, 48, 2.2, 6, tribuna, true);
  // Slanted modernist canopy roof over Tribuna
  const tribRoof = box(M('#d7d2c6', { roughness: 0.65 }), 0, 8.6, 0.6, 52, 0.7, 14, tribuna, true);
  tribRoof.rotation.x = 0.08;
  const tribCols = [];
  for (let i = -3; i <= 3; i++) tribCols.push([i * 7.6, 5.2, -4.4, 0.5, 6.8, 0.5, 0]);
  imesh(B, mat.struct, tribCols, { shadow: false, parent: tribuna });

  // Flagpoles with animated Chilean tricolor flags on north-east & north-west of Elipse
  const elipseFlags = [];
  const flagPoleE = [];
  const flagTex = makeSignTexture('★', '', '#0039a6', '#ffffff', '#d52b1e');
  const flagMat = new T.MeshStandardMaterial({ map: flagTex, side: T.DoubleSide, roughness: 0.75 });
  for (const fx of [-30, -22, 22, 30]) {
    flagPoleE.push([fx, 7.2, -43, 0.24, 14.4, 0.24, 0]);
    const flag = new T.Mesh(new T.PlaneGeometry(3.8, 2.4), flagMat);
    flag.position.set(fx + 1.9, 13.0, -43);
    elipseGroup.add(flag);
    elipseFlags.push(flag);
  }
  imesh(B, mat.metal, flagPoleE, { shadow: false, parent: elipseGroup });

  // 3A. DYNAMIC EVENT LAYER: FONDAS DEL 18 (visible during 'fondas' event)
  const fondasGroup = new T.Group();
  fondasGroup.visible = false;
  elipseGroup.add(fondasGroup);

  const fondaBlue = M('#164ea6', { roughness: 0.65 });
  const fondaRed = M('#c92a2a', { roughness: 0.65 });
  const fondaWhite = M('#f4efe4', { roughness: 0.72 });
  const fondaMats = [fondaRed, fondaWhite, fondaBlue];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.14;
    const rx = 56 * Math.cos(a);
    const rz = 31 * Math.sin(a);
    const tent = new T.Group();
    tent.position.set(rx, 1.0, rz);
    tent.rotation.y = -a + PI / 2;
    box(M('#e7decb'), 0, 2.1, 0, 13, 4.2, 8.5, tent, false);
    const roof = new T.Mesh(new T.ConeGeometry(8.5, 3.6, 4), fondaMats[i % 3]);
    roof.rotation.y = PI / 4;
    roof.position.y = 5.9;
    tent.add(roof);
    const warmPanel = new T.MeshBasicMaterial({ color: '#ffcb74' });
    box(warmPanel, 0, 1.8, 4.3, 9.2, 2.4, 0.12, tent);
    fondasGroup.add(tent);
  }
  box(fondaWhite, 0, 2.8, 0, 28, 5.6, 16, fondasGroup, false);
  const grandRoof = new T.Mesh(new T.ConeGeometry(18.5, 5.4, 4), fondaRed);
  grandRoof.rotation.y = PI / 4;
  grandRoof.position.set(0, 8.2, 0);
  fondasGroup.add(grandRoof);
  const fondaSignTex = makeSignTexture('FONDAS DEL 18', 'PARQUE O’HIGGINS · CHILE', '#0039a6', '#ffffff', '#d52b1e');
  const fondaSign = new T.Mesh(new T.PlaneGeometry(20, 4.2), new T.MeshStandardMaterial({
    map: fondaSignTex, emissiveMap: fondaSignTex, emissive: new C('#ffffff'), emissiveIntensity: 0.7
  }));
  fondaSign.position.set(0, 5.8, 8.15);
  fondasGroup.add(fondaSign);

  // Tricolor guirnaldas radiating across the Elipse (80 pennants -> 1 InstancedMesh!)
  const guirnaldaCols = ['#d52b1e', '#ffffff', '#0039a6', '#ffd166'];
  const pennantEntries = [];
  for (let s = 0; s < 10; s++) {
    const a = (s / 10) * TAU;
    for (let k = 1; k <= 8; k++) {
      const f = k / 9;
      const gx = mix(0, Math.cos(a) * 56, f);
      const gz = mix(0, Math.sin(a) * 31, f);
      const sag = Math.sin(f * PI) * 1.4;
      pennantEntries.push([gx, 7.6 - sag, gz, 0.95, 0.72, 0.2, -a, guirnaldaCols[(s + k) % 4]]);
    }
  }
  imesh(B, new T.MeshBasicMaterial({ color: '#ffffff' }), pennantEntries, { shadow: false, receive: false, parent: fondasGroup });

  // Animated fireworks particle system above Elipse during Fondas
  const fwCount = 180;
  const fwPos = new Float32Array(fwCount * 3);
  const fwCol = new Float32Array(fwCount * 3);
  const fwSeeds = [];
  const fwPalette = [new C('#ff5252'), new C('#ffd166'), new C('#4cc9f0'), new C('#ffffff'), new C('#ff70a6')];
  for (let i = 0; i < fwCount; i++) {
    const burst = Math.floor(i / 45);
    const th = rand() * TAU;
    const ph = Math.acos(2 * rand() - 1);
    const sp = 14 + rand() * 18;
    const cc = fwPalette[(burst + (i % 2)) % fwPalette.length];
    fwSeeds.push({
      burst,
      vx: Math.sin(ph) * Math.cos(th) * sp,
      vy: Math.cos(ph) * sp,
      vz: Math.sin(ph) * Math.sin(th) * sp,
      cx: [-35, 10, 38, -12][burst],
      cy: [52, 62, 50, 68][burst],
      cz: [-12, 16, -8, 6][burst]
    });
    fwCol[i * 3] = cc.r;
    fwCol[i * 3 + 1] = cc.g;
    fwCol[i * 3 + 2] = cc.b;
  }
  const fwGeo = new T.BufferGeometry();
  fwGeo.setAttribute('position', new T.BufferAttribute(fwPos, 3));
  fwGeo.setAttribute('color', new T.BufferAttribute(fwCol, 3));
  const fwMat = new T.PointsMaterial({
    size: 2.3,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false
  });
  const fireworks = new T.Points(fwGeo, fwMat);
  fireworks.frustumCulled = false;
  fondasGroup.add(fireworks);

  // 3B. DYNAMIC EVENT LAYER: FESTIVAL EN LA ELIPSE (Lollapalooza-style)
  const festivalGroup = new T.Group();
  festivalGroup.visible = false;
  elipseGroup.add(festivalGroup);

  const festScreens = [];
  const festBeams = [];
  const festStageSpecs = [
    { x: -46, z: 0, rot: PI / 2, color: '#00f5d4', accent: '#ff006e' },
    { x: 46, z: 0, rot: -PI / 2, color: '#ffbe0b', accent: '#8338ec' }
  ];
  for (const st of festStageSpecs) {
    const sg = new T.Group();
    sg.position.set(st.x, 1.0, st.z);
    sg.rotation.y = st.rot;
    box(M('#222831', { roughness: 0.6 }), 0, 1.6, 0, 34, 3.2, 14, sg, true);
    // Steel truss columns & roof
    for (const sx of [-15.5, 15.5]) {
      box(mat.struct, sx, 9.5, -5.5, 1.4, 19, 1.4, sg);
      box(mat.struct, sx, 9.5, 5.5, 1.4, 19, 1.4, sg);
    }
    box(M('#1a2026'), 0, 19.2, 0, 34, 1.8, 13.5, sg, true);
    // Giant glowing LED screen
    const scrMat = new T.MeshBasicMaterial({ color: st.color });
    const scr = new T.Mesh(new T.PlaneGeometry(26, 11.5), scrMat);
    scr.position.set(0, 10.5, 5.6);
    sg.add(scr);
    festScreens.push({ mat: scrMat, c1: new C(st.color), c2: new C(st.accent) });

    // Sweeping festival stage beams
    for (let b = -1; b <= 1; b++) {
      const bm = new T.MeshBasicMaterial({
        color: b === 0 ? st.accent : st.color,
        transparent: true,
        opacity: 0.24,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending
      });
      const cone = new T.Mesh(beamGeo, bm);
      cone.scale.set(0.62, 0.72, 0.62);
      cone.position.set(b * 10, 18.5, 5.2);
      sg.add(cone);
      festBeams.push({ mesh: cone, mat: bm, phase: b * 1.4 + st.x * 0.05 });
    }
    festivalGroup.add(sg);
  }
  // Festival crowd dots (instanced)
  const crowdEntries = [];
  const crowdCols = ['#ff6b6b', '#4ecdc4', '#ffe66d', '#c77dff', '#f8f9fa', '#48cae4'];
  for (let i = 0; i < 220; i++) {
    const cx = (rand() - 0.5) * 68;
    const cz = (rand() - 0.5) * 52;
    if ((cx / 36) ** 2 + (cz / 28) ** 2 > 1) continue;
    crowdEntries.push([cx, 1.9, cz, 0.65, 1.65, 0.65, rand() * TAU, crowdCols[i % crowdCols.length]]);
  }
  const festCrowd = new T.InstancedMesh(B, M('#ffffff', { roughness: 0.8 }), crowdEntries.length);
  const tmpD = new T.Object3D();
  const tmpC = new C();
  crowdEntries.forEach((k, i) => {
    tmpD.position.set(k[0], k[1], k[2]);
    tmpD.scale.set(k[3], k[4], k[5]);
    tmpD.rotation.set(0, k[6], 0);
    tmpD.updateMatrix();
    festCrowd.setMatrixAt(i, tmpD.matrix);
    festCrowd.setColorAt(i, tmpC.set(k[7]));
  });
  festivalGroup.add(festCrowd);

  // =========================================================================
  // 4. LAGUNA DEL PARQUE O'HIGGINS (x = -152, z = 48) + BOTES A PEDAL
  // =========================================================================
  const lagunaGroup = new T.Group();
  lagunaGroup.position.set(-152, 0, 48);
  parkRoot.add(lagunaGroup);

  // Organic kidney-shaped lagoon geometry
  const lagunaShape = new T.Shape();
  const lagPts = 42;
  const shoreline = [];
  for (let i = 0; i < lagPts; i++) {
    const a = (i / lagPts) * TAU;
    const rMod = 1 + 0.14 * Math.sin(2 * a + 0.6) - 0.09 * Math.cos(3 * a - 0.4);
    const lx = Math.cos(a) * 48 * rMod;
    const lz = Math.sin(a) * 41 * rMod;
    shoreline.push([a, lx, -lz]);
    if (i === 0) lagunaShape.moveTo(lx, lz);
    else lagunaShape.lineTo(lx, lz);
  }
  lagunaShape.closePath();

  // One mesh for the wet interior and gently irregular gravel/stone bank.
  // The inner ring starts below the water; its crest masks the edge of the water polygon.
  const shoreVertices = [], shoreColors = [];
  const shorePalette = [new T.Color('#514c3a'), new T.Color('#8c826a'), new T.Color('#716c46')];
  const rings = shoreline.map(([a, x, z]) => {
    const irregular = 0.5 + 0.3 * Math.sin(a * 5 + 0.4) + 0.2 * Math.sin(a * 13);
    const crest = 0.49 + 0.23 * irregular;
    const width = 1.035 + 0.036 * irregular;
    const tones = [0.92 + 0.16 * irregular, 0.88 + 0.26 * irregular, 0.9 + 0.16 * irregular];
    return [
      [x * 0.984, 0.22, z * 0.984],
      [x * 1.004, crest, z * 1.004],
      [x * width, 0.045, z * width],
    ].map((position, k) => ({ position, color: shorePalette[k].clone().multiplyScalar(tones[k]) }));
  });
  function shoreTriangle(a, b, c) {
    for (const vertex of [a, b, c]) {
      shoreVertices.push(...vertex.position);
      shoreColors.push(vertex.color.r, vertex.color.g, vertex.color.b);
    }
  }
  for (let i = 0; i < rings.length; i++) {
    const a = rings[i], b = rings[(i + 1) % rings.length];
    for (let k = 0; k < 2; k++) {
      shoreTriangle(a[k], a[k + 1], b[k]);
      shoreTriangle(b[k], a[k + 1], b[k + 1]);
    }
  }
  const rimGeo = new T.BufferGeometry();
  rimGeo.setAttribute('position', new T.Float32BufferAttribute(shoreVertices, 3));
  rimGeo.setAttribute('color', new T.Float32BufferAttribute(shoreColors, 3));
  rimGeo.computeVertexNormals();
  const lagunaRim = new T.Mesh(rimGeo, M('#ffffff', { vertexColors: true, roughness: 0.95 }));
  lagunaRim.receiveShadow = true;
  lagunaGroup.add(lagunaRim);

  // Reflective lagoon water shader (cleanly elevated at y=0.30 with polygonOffset -> zero flicker)
  const lagunaWaterMat = new T.ShaderMaterial({
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      sec: uniforms.sec,
      skyTop: uniforms.skyTop,
      skyLine: uniforms.skyLine,
      night: uniforms.night,
      sunDir: uniforms.sunDir,
      fogColor: { value: scene.fog.color },
      fogDensity: { value: scene.fog.density }
    },
    vertexShader: `varying vec3 wp; void main(){
      wp=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
    fragmentShader: `varying vec3 wp;
      uniform vec3 skyTop,skyLine,sunDir,fogColor;
      uniform float sec,night,fogDensity;
      // sin(q+d) - sin(q) = 2*sin(d/2)*cos(q+d/2).
      // The offset is fixed at 0.25 on each axis, so only three cosines vary per fragment.
      vec2 waveDelta(vec2 p){
        float sharedDelta=0.12*sin(.065)*cos((p.x+p.y)*.52+sec*1.6+.065);
        return vec2(
          .24*sin(.035)*cos(p.x*.28+sec*1.1+.035),
          .22*sin(.0425)*cos(p.y*.34-sec*.85+.0425)
        )+vec2(sharedDelta);
      }
      void main(){
        vec3 v=normalize(cameraPosition-wp);
        vec2 g=waveDelta(wp.xz);
        vec3 n=normalize(vec3(-g.x*.9,.45,-g.y*.9));
        float fr=.20+.80*pow(1.-max(0.,dot(v,n)),3.4);
        vec3 sky=mix(skyLine,skyTop,clamp(reflect(-v,n).y,0.,1.));
        vec3 deep=mix(vec3(.045,.14,.145),vec3(.012,.028,.042),night);
        float gl=pow(max(dot(reflect(-sunDir,n),v),0.),38.)*(1.-night);
        vec3 col=mix(deep,sky*vec3(.72,.84,.92),fr*mix(.48,.22,night))+vec3(1.,.74,.45)*gl*.55;
        float dist=length(cameraPosition-wp);
        col=mix(col,fogColor,1.-exp(-pow(dist*fogDensity,2.)));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const waterGeo = new T.ShapeGeometry(lagunaShape, 24);
  waterGeo.rotateX(-PI / 2);
  const lagunaWater = new T.Mesh(waterGeo, lagunaWaterMat);
  lagunaWater.position.y = 0.30;
  lagunaGroup.add(lagunaWater);

  // Central green islote + arched wooden footbridge + jetty/embarcadero
  const islote = new T.Mesh(new T.CylinderGeometry(11.5, 13.5, 1.5, 20), mat.grass2);
  islote.scale.set(1.25, 1, 0.92);
  islote.position.set(4, 0.72, -2);
  islote.receiveShadow = true;
  lagunaGroup.add(islote);

  // Little trees on the islote (instanced!)
  const islTrunks = [], islCrowns = [];
  for (const [ix, iz, s] of [[0, -2, 1.1], [7, 1, 0.95], [5, -6, 1.0], [-2, 3, 0.85]]) {
    islTrunks.push([ix, 2.85, iz, 0.42, 3.6, 0.42, 0]);
    islCrowns.push([ix, 5.55, iz, 2.7 * s, 3.1 * s, 2.7 * s, 0]);
  }
  imesh(cylinder, mat.trunk, islTrunks, { shadow: false, parent: lagunaGroup });
  imesh(ico, mat.leaf, islCrowns, { shadow: true, parent: lagunaGroup });

  // Wooden footbridge & jetty (instanced -> 1 draw call!)
  const woodMat = M('#7c5a3e', { roughness: 0.82 });
  const lagWoodEntries = [[33, 0.56, 24, 15, 0.35, 6.2, 0]];
  for (let i = 0; i < 12; i++) {
    const f = i / 11;
    const bx = mix(15, 45, f);
    const by = 0.60 + Math.sin(f * PI) * 2.1;
    lagWoodEntries.push([bx, by, -2, 2.8, 0.35, 3.6, 0]);
    if (i % 2 === 0) {
      lagWoodEntries.push([bx, by + 0.65, -3.6, 0.2, 1.1, 0.2, 0]);
      lagWoodEntries.push([bx, by + 0.65, -0.4, 0.2, 1.1, 0.2, 0]);
    }
  }
  for (const px of [26.5, 33, 39.5]) {
    for (const pz of [21.3, 26.7]) lagWoodEntries.push([px, 0.28, pz, 0.4, 1.1, 0.4, 0]);
  }
  imesh(B, woodMat, lagWoodEntries, { shadow: true, parent: lagunaGroup });
  imesh(B, mat.metal, [
    [36.5, 1.68, 21.2, 0.22, 2.2, 0.22, 0], [36.5, 1.68, 26.8, 0.22, 2.2, 0.22, 0],
    [41.5, 1.68, 21.2, 0.22, 2.2, 0.22, 0], [41.5, 1.68, 26.8, 0.22, 2.2, 0.22, 0]
  ], { shadow: false, parent: lagunaGroup });
  box(fantaBlue, 39, 2.78, 24, 6.4, 0.35, 6.8, lagunaGroup);

  // Animated colorful pedal boats gliding smoothly in open water (instanced -> 2 draw calls!)
  const boats = [];
  let lastBoatTime = null;
  const boatColors = ['#f94144', '#f9c74f', '#43aa8b', '#4cc9f0', '#f3722c', '#90be6d', '#e5e5e5'];
  const boatHullInst = new T.InstancedMesh(B, M('#ffffff', { roughness: 0.42 }), 7);
  const boatTopInst = new T.InstancedMesh(B, M('#ffffff', { roughness: 0.5 }), 7);
  const boatD = new T.Object3D();
  const boatCol = new C();
  for (let i = 0; i < 7; i++) {
    boatHullInst.setColorAt(i, boatCol.set(boatColors[i]));
    boats.push({
      angle: (i / 7) * TAU,
      speed: (i % 2 ? 1 : -1) * (0.065 + (i % 3) * 0.018),
      rx: 21 + (i % 3) * 4.4,
      rz: 18 + ((i + 1) % 3) * 3.6
    });
  }
  lagunaGroup.add(boatHullInst, boatTopInst);

  // =========================================================================
  // 5. TEATRO LA CÚPULA (x = 116, z = 54) & PUEBLITO PARQUE O'HIGGINS (x = 114, z = 148)
  // =========================================================================
  const cupulaGroup = new T.Group();
  cupulaGroup.position.set(116, 0, 54);
  parkRoot.add(cupulaGroup);
  const cupulaWhite = M('#ebe6dc', { roughness: 0.62 });
  const cupulaBase = new T.Mesh(new T.CylinderGeometry(16, 16.5, 3.2, 28), mat.concrete);
  cupulaBase.position.y = 1.6;
  cupulaBase.castShadow = true;
  cupulaGroup.add(cupulaBase);
  const cupulaDome = new T.Mesh(new T.SphereGeometry(15.2, 28, 14, 0, TAU, 0, PI * 0.5), cupulaWhite);
  cupulaDome.scale.set(1, 0.68, 1);
  cupulaDome.position.y = 3.0;
  cupulaDome.castShadow = true;
  cupulaGroup.add(cupulaDome);
  // Warm glass entry foyer
  box(M('#335061', { emissive: new C('#ffba66'), emissiveIntensity: 0.25 }), -15.5, 2.2, 0, 4.5, 4.2, 9.5, cupulaGroup);

  // Pueblito Parque O'Higgins: colonial Chilean adobe & terracotta-tile pavilions (instanced!)
  const pueblitoGroup = new T.Group();
  pueblitoGroup.position.set(114, 0, 148);
  parkRoot.add(pueblitoGroup);
  box(M('#c4b49a', { roughness: 0.88 }), 0, 0.08, 0, 72, 0.14, 82, pueblitoGroup);
  const adobeMat = M('#dfd2bc', { roughness: 0.85 });
  const terracotta = M('#a44a32', { roughness: 0.78 });
  const pueblitoWings = [
    [-22, -22, 18, 5.2, 11],
    [16, -24, 24, 5.0, 10],
    [-24, 6, 12, 4.8, 28],
    [22, 8, 13, 5.2, 26],
    [-10, 28, 28, 5.0, 11],
    [20, 29, 14, 4.6, 10]
  ];
  const roofSection = new T.Shape();
  roofSection.moveTo(-0.5, -0.5);
  roofSection.lineTo(0.5, -0.5);
  roofSection.lineTo(0, 0.5);
  roofSection.closePath();
  const gabledRoof = new T.ExtrudeGeometry(roofSection, { depth: 1, bevelEnabled: false });
  gabledRoof.translate(0, 0, -0.5);
  const pWalls = [], pRoofs = [];
  for (const [px, pz, pw, ph, pd] of pueblitoWings) {
    pWalls.push([px, ph * 0.5, pz, pw, ph, pd, 0]);
    // The ridge runs along local Z; turn it to follow each pavilion's length.
    const span = Math.min(pw, pd);
    const depth = Math.max(pw, pd);
    const rise = span * 0.24;
    pRoofs.push([px, ph + rise * 0.5 - 0.1, pz, span + 1.4, rise, depth + 1.4, pw >= pd ? PI / 2 : 0]);
  }
  imesh(B, adobeMat, pWalls, { shadow: true, parent: pueblitoGroup });
  imesh(gabledRoof, terracotta, pRoofs, { shadow: false, parent: pueblitoGroup });
  // Central pergola courtyard (instanced!)
  imesh(B, woodMat, [
    [0, 3.4, 2, 12, 0.35, 12, 0],
    [-5.5, 1.7, -3.5, 0.4, 3.4, 0.4, 0], [5.5, 1.7, -3.5, 0.4, 3.4, 0.4, 0],
    [-5.5, 1.7, 7.5, 0.4, 3.4, 0.4, 0], [5.5, 1.7, 7.5, 0.4, 3.4, 0.4, 0]
  ], { shadow: false, parent: pueblitoGroup });

  // Small courtyard-facing lights: two batches, no additional scene lights or shadows.
  const lanterns = [
    [-22, -16.3, -22, -13.5], [16, -18.8, 16, -15.8],
    [-17.8, 1, -14.8, 1], [15.3, 4, 12.3, 4],
    [-10, 22.3, -10, 19.3], [20, 23.8, 20, 20.8],
    [-5.3, 7.5, -5.1, 7.5], [5.3, -3.5, 5.1, -3.5]
  ];
  const pueblitoLampMat = new T.MeshBasicMaterial({ color: '#ffd29b' });
  const pueblitoLampTint = pueblitoLampMat.color.clone();
  const pueblitoLampBatch = imesh(B, pueblitoLampMat, lanterns.map(([x, z]) =>
    [x, 2.8, z, 0.42, 0.65, 0.42, 0]), { receive: false, parent: pueblitoGroup });

  const pueblitoPoolGeo = new T.CircleGeometry(1, 20);
  pueblitoPoolGeo.rotateX(-PI / 2);
  const poolColors = new Float32Array(pueblitoPoolGeo.attributes.position.count * 3);
  // A bright center interpolates to a zero-contribution rim.
  poolColors.fill(1, 0, 3);
  pueblitoPoolGeo.setAttribute('color', new T.BufferAttribute(poolColors, 3));
  const pueblitoPoolMat = new T.MeshBasicMaterial({
    color: '#ffb66b', vertexColors: true, toneMapped: false,
    transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false
  });
  const pueblitoPoolBatch = imesh(pueblitoPoolGeo, pueblitoPoolMat, lanterns.map(([, , x, z]) =>
    [x, 0.156, z, 6, 1, 6, 0]), { receive: false, parent: pueblitoGroup });
  pueblitoLampBatch.visible = pueblitoPoolBatch.visible = false;

  // =========================================================================
  // 6. SKATEPARK & MULTICANCHAS (x = -28, z = -176)
  // =========================================================================
  const sportGroup = new T.Group();
  sportGroup.position.set(-28, 0, -176);
  parkRoot.add(sportGroup);
  box(mat.concrete, -14, 0.12, 0, 32, 0.24, 52, sportGroup); // Skatepark bowl deck
  box(M('#898c8e'), -14, 0.8, -18, 26, 1.6, 8, sportGroup); // quarter pipe
  box(M('#898c8e'), -14, 0.8, 18, 26, 1.6, 8, sportGroup);
  // Two colorful multicanchas
  box(M('#2d6a4f', { roughness: 0.85 }), 17, 0.10, -13, 24, 0.16, 20, sportGroup);
  box(M('#3b6d96', { roughness: 0.85 }), 17, 0.10, 14, 24, 0.16, 20, sportGroup);

  // =========================================================================
  // 7. INSTANCED PARK TREES (Cypresses, pines & broad-leaf trees avoiding landmarks!)
  // =========================================================================
  function isClearForTree(x, z) {
    // Inside park bounds
    if (x < -226 || x > 176 || z < -238 || z > 246) return false;
    // Clear of Fantasilandia
    if (x > -222 && x < -74 && z > -236 && z < -78) return false;
    // Clear of Movistar Arena + plaza
    if (Math.hypot(x - 58, z + 66) < 67) return false;
    // Clear of Skatepark / multicanchas
    if (x > -66 && x < 10 && z > -216 && z < -138) return false;
    // Clear of Laguna (full kidney-shape rim margin)
    if (((x + 152) / 66) ** 2 + ((z - 48) / 57) ** 2 < 1) return false;
    // Clear of Jardín Chino (-52, 44)
    if (Math.hypot(x + 52, z - 44) < 29) return false;
    // Clear of Piscina Municipal (-168, 168)
    if (x > -202 && x < -134 && z > 126 && z < 210) return false;
    // Clear of Elipse + Tribuna
    if (((x + 14) / 86) ** 2 + ((z - 138) / 56) ** 2 < 1) return false;
    // Clear of Teatro La Cúpula
    if (Math.hypot(x - 116, z - 54) < 22) return false;
    // Clear of Pueblito
    if (x > 74 && x < 156 && z > 102 && z < 196) return false;
    // Clear of main promenades
    if (Math.abs(x + 72) < 9 || Math.abs(z + 12) < 9) return false;
    if (x > 92 && Math.abs(z + 14) < 11) return false;
    if (x > 80 && x < 165 && Math.abs((z + 36) + (x - 122) * 0.45) < 12) return false;
    if (Math.abs(x - 114) < 8 && z > -10 && z < 200) return false;
    return true;
  }

  const trunkEntries = [];
  const leafEntries = [];
  const pineEntries = [];
  const leafColors = ['#54683b', '#627642', '#4c6238', '#6f7e48', '#5c7244', '#75824b'];
  const pineColors = ['#3d5334', '#475e3a', '#35492e'];

  // Place dense natural groves throughout Parque O'Higgins
  for (let i = 0; i < 620; i++) {
    const x = mix(-224, 174, rand());
    const z = mix(-236, 244, rand());
    if (!isClearForTree(x, z)) continue;
    const h = 4.2 + rand() * 5.8;
    const isPine = rand() < 0.32;
    trunkEntries.push([x, h * 0.36, z, 0.42, h * 0.72, 0.42, 0]);
    if (isPine) {
      pineEntries.push([x, h * 0.85, z, 1.8 + rand() * 1.1, h * 0.92, 1.8 + rand() * 1.1, rand() * TAU, pineColors[i % pineColors.length]]);
    } else {
      const r = 2.6 + rand() * 2.2;
      leafEntries.push([x, h * 0.78 + r * 0.45, z, r, r * (0.85 + rand() * 0.3), r, rand() * TAU, leafColors[i % leafColors.length]]);
    }
  }
  // Street trees lining Av. Beauchef, Av. Tupper, Av. Rondizzoni & Av. Matta
  for (let z = -240; z <= 240; z += 22) {
    for (const x of [-252, -231, 181, 276]) {
      if (Math.abs(z + 14) < 14 && x > 150) continue;
      trunkEntries.push([x, 2.2, z, 0.34, 4.4, 0.34, 0]);
      leafEntries.push([x, 5.6, z, 2.5, 2.6, 2.5, 0, leafColors[Math.abs(z) % leafColors.length]]);
    }
  }
  // Chilean Palms (Jubaea chilensis) framing Elipse, Jardín Chino & Pueblito
  const palmCoords = [
    [-82, 82], [-66, 82], [-44, 82], [22, 82], [44, 82], [68, 92],
    [-80, 32], [-22, 32], [84, 96], [84, 128], [84, 162], [156, 128],
    [130, -24], [152, -24], [130, -4], [152, -4]
  ];
  const palmCrownEntries = [];
  for (const [px, pz] of palmCoords) {
    trunkEntries.push([px, 6.0, pz, 0.52, 12.0, 0.52, 0]);
    palmCrownEntries.push([px, 12.6, pz, 3.6, 1.35, 3.6, rand() * TAU, '#57733c']);
    palmCrownEntries.push([px, 13.4, pz, 2.6, 1.1, 2.6, rand() * TAU, '#6a8748']);
  }
  imesh(cylinder, mat.trunk, trunkEntries, { shadow: false });
  imesh(ico, M('#ffffff', { roughness: 0.92 }), [...leafEntries, ...palmCrownEntries], { shadow: true });
  imesh(new T.ConeGeometry(1, 1.8, 7), M('#ffffff', { roughness: 0.92 }), pineEntries, { shadow: true });

  // Park wooden benches along main promenades
  const benchEntries = [];
  for (let z = -180; z <= 190; z += 34) {
    if (Math.abs(z + 12) < 18) continue;
    benchEntries.push([-66.2, 0.52, z, 0.9, 0.55, 2.6, 0]);
  }
  for (let x = -170; x <= 140; x += 36) {
    if (Math.abs(x + 72) < 16) continue;
    benchEntries.push([x, 0.52, -6.2, 2.6, 0.55, 0.9, 0]);
  }
  imesh(B, M('#7d5a3b', { roughness: 0.85 }), benchEntries, { shadow: false });

  // =========================================================================
  // 8. SURROUNDING URBAN CONTEXT (Barrio Beauchef, Av. Matta, Santiago Centro)
  // =========================================================================
  const cityMat = M('#ffffff', { roughness: 0.76, metalness: 0.12 });
  cityMat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      uNight: uniforms.night,
      uLightClock: uniforms.cityLightClock,
      blackoutClock: uniforms.blackoutClock
    });
    shader.vertexShader = 'varying vec3 vCityW; varying vec3 vCityN;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 cw=vec4(position,1.);
      #ifdef USE_INSTANCING
      cw=instanceMatrix*cw;
      #endif
      vCityW=(modelMatrix*cw).xyz;
      vCityN=normal;
    `);
    shader.fragmentShader = `varying vec3 vCityW; varying vec3 vCityN; uniform float uNight,uLightClock,blackoutClock;
      float cHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float cityPow(vec2 p){
        if(blackoutClock<0.||blackoutClock>=1.)return 1.;
        float zone=clamp(floor((p.x+420.)/220.),0.,4.);
        float trip=.10+(4.-zone)*.075;
        float back=.62+zone*.065;
        return 1.-.97*smoothstep(trip,trip+.05,blackoutClock)*(1.-smoothstep(back,back+.06,blackoutClock));
      }\n` + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if(abs(vCityN.y)<.5&&vCityW.y>2.2){
        float horiz=abs(vCityN.x)>.5?vCityW.z:vCityW.x;
        vec2 grid=vec2(horiz*.28,vCityW.y*.31);
        vec2 cid=floor(grid), f=fract(grid);
        float win=step(.18,f.x)*step(f.x,.82)*step(.22,f.y)*step(f.y,.78);
        float seed=cHash(cid+floor(vCityW.xz*.02)*17.3);
        float on=step(.67,seed)*smoothstep(18.05+seed*.7,18.55+seed*.7,uLightClock)*cityPow(vCityW.xz);
        vec3 warm=mix(vec3(1.,.81,.52),vec3(.78,.89,1.),step(.78,cHash(cid*1.7)));
        totalEmissiveRadiance+=warm*win*on*.54;
      }
    `);
  };

  const bldEntries = [];
  const urbanPalette = ['#c6b8a6', '#b8aca0', '#a9a49c', '#d0c4b2', '#9ca7b0', '#c0a994', '#8f98a0'];
  const beauchefGlass = ['#7e99ac', '#8aa2b2', '#b9c4cc'];

  // West of Av. Beauchef (excluding detailed Campus Beauchef & Club Hípico footprints!)
  for (let gx = -760; gx <= -280; gx += 46) {
    for (let gz = -660; gz <= 640; gz += 48) {
      if (gx > -375 && gz > -235 && gz < -60) continue; // Campus Beauchef 850/851
      if (gx > -680 && gx < -365 && gz > -78 && gz < 312) continue; // Club Hípico de Santiago
      if (Math.abs(gz + 256) < 24 || Math.abs(gz - 264) < 24) continue;
      if (rand() < 0.16) continue;
      const w = 18 + rand() * 19;
      const d = 18 + rand() * 19;
      const h = 8 + rand() * 24 + (rand() < 0.14 ? 20 : 0);
      bldEntries.push([gx + (rand() - 0.5) * 8, h * 0.5, gz + (rand() - 0.5) * 8, w, h, d, 0, urbanPalette[Math.floor(rand() * urbanPalette.length)]]);
    }
  }

  // East of Autopista Central (Barrio Av. Matta / Santiago Centro)
  for (let gx = 298; gx <= 880; gx += 46) {
    for (let gz = -720; gz <= 680; gz += 48) {
      if (Math.abs(gz + 182) < 25 || Math.abs(gz + 256) < 22 || Math.abs(gz - 264) < 24) continue;
      if (rand() < 0.15) continue;
      const w = 18 + rand() * 20;
      const d = 18 + rand() * 20;
      const nearCenter = gz < -150 ? 1.35 : 1.0;
      const h = (9 + rand() * 24 + (rand() < 0.18 ? 26 : 0)) * nearCenter;
      const col = rand() < 0.25 ? beauchefGlass[Math.floor(rand() * beauchefGlass.length)] : urbanPalette[Math.floor(rand() * urbanPalette.length)];
      bldEntries.push([gx + (rand() - 0.5) * 7, h * 0.5, gz + (rand() - 0.5) * 7, w, h, d, 0, col]);
    }
  }

  // North of Av. Tupper (excluding Ejército Bicentenario & Museo Histórico Militar!) & South of Rondizzoni
  for (let gx = -225; gx <= 165; gx += 46) {
    for (let gz = -740; gz <= -290; gz += 46) {
      if (gz > -365 && gx > -210 && gx < 155) continue; // Eje Militar: Ejército Bicentenario + Museo Histórico Militar
      if (rand() < 0.16) continue;
      const w = 18 + rand() * 18;
      const d = 18 + rand() * 18;
      const h = 11 + rand() * 28 + (gz < -460 && rand() < 0.28 ? 32 : 0);
      bldEntries.push([gx + (rand() - 0.5) * 6, h * 0.5, gz + (rand() - 0.5) * 6, w, h, d, 0, urbanPalette[Math.floor(rand() * urbanPalette.length)]]);
    }
    for (let gz = 296; gz <= 690; gz += 48) {
      if (rand() < 0.18) continue;
      const w = 18 + rand() * 18;
      const d = 18 + rand() * 18;
      const h = 8 + rand() * 19;
      bldEntries.push([gx + (rand() - 0.5) * 6, h * 0.5, gz + (rand() - 0.5) * 6, w, h, d, 0, urbanPalette[Math.floor(rand() * urbanPalette.length)]]);
    }
  }
  const skyline = buildSantiagoSkyline(T, scene, imesh);
  const skylineClearance = ([x, , z, width, , depth]) => SKYLINE_TOWERS.every(tower =>
    Math.abs(x - tower.x) > width / 2 + 30 || Math.abs(z - tower.z) > depth / 2 + 27);
  const cityBuildings = imesh(B, cityMat, bldEntries.filter(skylineClearance), { shadow: false });
  // Second instanced pass for rooftop penthouses, mechanical boxes & stepped crowns (1 draw call!)
  const roofEntries = [];
  for (const [bx, by, bz, bw, bh, bd] of bldEntries) {
    if (rand() < 0.32) continue;
    const rw = bw * (0.42 + rand() * 0.34);
    const rd = bd * (0.42 + rand() * 0.34);
    const rh = 1.6 + rand() * 3.4;
    roofEntries.push([bx + (rand() - 0.5) * bw * 0.14, bh + rh * 0.5, bz + (rand() - 0.5) * bd * 0.14, rw, rh, rd, 0, rand() < 0.5 ? '#8b9296' : '#a8a298']);
  }
  const cityRoofs = imesh(B, M('#ffffff', { roughness: 0.85 }), roofEntries.filter(skylineClearance), { shadow: false });
  swayGroups.push({ g: cityBuildings, height: 32, id: 4, kind: 'city' });
  swayGroups.push({ g: cityRoofs, height: 34, id: 11, kind: 'city' });

  // =========================================================================
  // ANIMATION UPDATERS
  // =========================================================================
  const coasterPos = new V();
  const coasterNext = new V();
  const coasterUp = new V(0, 1, 0);
  const coasterLook = new V();
  const coasterAudio = { position: coasterCars[2].position, speed: 0 };
  let lastFwBurst = -1;

  function updateLandmarks(t, simDt, stateInfo) {
    skyline.update(stateInfo);
    const {
      nightVal,
      powerLevel,
      concertLevel,
      fondasLevel,
      festivalLevel,
      eclipseAmt = 0,
      reducedMotion,
      onFirework
    } = stateInfo;

    const pwr = powerLevel;
    const courtyardGlow = Math.max(sm(18.4, 20.1, stateInfo.lightClock), eclipseAmt * 0.65) * pwr;
    pueblitoLampBatch.visible = pueblitoPoolBatch.visible = courtyardGlow > 0.045;
    if (pueblitoPoolBatch.visible) {
      pueblitoLampMat.color.copy(pueblitoLampTint).multiplyScalar(courtyardGlow);
      pueblitoPoolMat.opacity = 0.31 * courtyardGlow;
    }

    const eve = Math.max(sm(17.7, 19.0, stateInfo.lightClock), eclipseAmt * 0.85) * pwr;

    // 1. Movistar Arena ring, glass, plaza crowd & soft volumetric concert beams
    concertCrowd.visible = concertLevel > 0.02;
    const showPulse = concertLevel > 0.01 ? 0.5 + 0.5 * Math.sin(t * 4.2) : 0;
    const hueShift = concertLevel > 0.01 ? (t * 0.16) % 1 : 0.56;
    if (concertLevel > 0.01) {
      arenaLedMat.emissive.setHSL(hueShift, 0.85, 0.56);
      arenaCrownMat.emissive.setHSL((hueShift + 0.18) % 1, 0.9, 0.58);
    } else {
      arenaLedMat.emissive.set('#16a4ff');
      arenaCrownMat.emissive.set('#2bb8ff');
    }
    arenaLedMat.emissiveIntensity = (0.18 + eve * 1.15 + concertLevel * (0.9 + 0.7 * showPulse)) * pwr;
    arenaCrownMat.emissiveIntensity = (0.15 + eve * 1.0 + concertLevel * 1.2) * pwr;
    arenaGlass.emissiveIntensity = (0.04 + eve * 0.42 + concertLevel * 0.5) * pwr;
    arenaSignMat.emissiveIntensity = (0.2 + eve * 0.85) * pwr;

    const beamVis = concertLevel > 0.02 && pwr > 0.15;
    arenaBeamsGroup.visible = beamVis;
    if (beamVis) {
      const baseOp = concertLevel > 0.02 ? (0.36 + 0.24 * concertLevel) : 0.12 * eve;
      for (const b of arenaBeams) {
        b.mat.uniforms.uOpacity.value = baseOp * pwr;
        const sway = reducedMotion ? 0.22 : Math.sin(t * (0.75 + concertLevel * 0.85) + b.phase) * (0.34 + concertLevel * 0.22);
        b.mesh.rotation.set(sway, b.baseAngle + (reducedMotion ? 0 : t * 0.22), Math.cos(t * 0.62 + b.phase) * 0.26);
      }
    }

    // 2. Fantasilandia rides & twinkling lights
    coasterAudio.speed = 0;
    if (!reducedMotion && pwr > 0.1) {
      const uHead = ((t * 0.068) % 1 + 1) % 1;
      coasterCurve.getPointAt(uHead, coasterPos);
      coasterAudio.speed = clamp(1.18 - (coasterPos.y - 4) / 28, 0.28, 1.0);
      for (let i = 0; i < coasterCars.length; i++) {
        const u = ((uHead - i * 0.011) % 1 + 1) % 1;
        const u2 = ((u + 0.005) % 1 + 1) % 1;
        coasterCurve.getPointAt(u, coasterPos);
        coasterCurve.getPointAt(u2, coasterNext);
        const car = coasterCars[i];
        car.position.copy(coasterPos);
        car.position.y += 0.48;
        coasterLook.copy(coasterNext);
        coasterLook.y += 0.48;
        car.up.copy(coasterUp);
        car.lookAt(coasterLook);
      }

      const wheelAngle = t * 0.24;
      wheelRotor.rotation.z = wheelAngle;
      const gRot = -wheelAngle + Math.sin(t * 1.4) * 0.03;
      // All 16 cabins share the same rotation and scale; only their anchors differ.
      const gs = Math.sin(gRot), gc = Math.cos(gRot);
      const gOx = gs * 1.4, gOy = -gc * 1.4;
      gondolaMatrix.set(
        2.0 * gc, -1.9 * gs, 0, 0,
        2.0 * gs,  1.9 * gc, 0, 0,
        0,         0,        2.3, 0,
        0,         0,        0,   1
      );
      for (let i = 0; i < 16; i++) {
        gondolaMatrix.setPosition(gondolaX[i] + gOx, gondolaY[i] + gOy, 0);
        wheelGondolaInst.setMatrixAt(i, gondolaMatrix);
      }
      wheelGondolaInst.instanceMatrix.needsUpdate = true;

      evoArm.rotation.z = Math.sin(t * 0.92) * 1.18;
      evoStar.rotation.y = t * 1.85;
      piratePivot.rotation.z = Math.sin(t * 1.25) * 0.72;

      const xCycle = t % 14;
      let xY = 5.5;
      if (xCycle < 7.5) xY = mix(5.5, 53.5, xCycle / 7.5);
      else if (xCycle < 10.0) xY = 53.5;
      else if (xCycle < 11.4) {
        const f = (xCycle - 10.0) / 1.4;
        xY = mix(53.5, 5.5, f * f);
      }
      xtremeCar.position.y = xY;
    }

    // Fantasilandia night lighting
    const fantaGlow = (0.12 + eve * 1.1) * pwr;
    wheelRimMat.emissiveIntensity = fantaGlow;
    evoRingMat.emissiveIntensity = fantaGlow * 1.1;
    xtremeRingMat.emissiveIntensity = (0.25 + eve * 1.1) * pwr;
    trackRailMat.emissiveIntensity = (0.06 + eve * 0.72) * pwr;
    fantaSignMat.emissiveIntensity = (0.2 + eve * 0.9) * pwr;
    castleRoof.emissiveIntensity = (0.04 + eve * 0.42) * pwr;
    fantaPoolMat.opacity = 0.14 * eve;
    fantaPoolInst.visible = eve > 0.04;
    const xBlink = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.1), 4);
    xtremeBeaconMat.color.set('#ff3b30').multiplyScalar(nightVal > 0.08 || eclipseAmt > 0.3 ? xBlink : 0.35);

    const wbPulse = eve > 0.05 ? 0.72 + 0.28 * Math.sin(t * 3.8) : 0.45;
    wheelBulbMat.color.setScalar(wbPulse * pwr);
    fantaStringInst.visible = eve > 0.08;
    if (fantaStringInst.visible) {
      const tw = 0.72 + 0.28 * Math.sin(t * 4.5);
      fantaStringMat.color.setScalar(tw * pwr);
    }

    // 3. Elipse flags, Fondas & Festival layers
    for (let i = 0; i < elipseFlags.length; i++) {
      elipseFlags[i].rotation.y = Math.sin(t * 2.2 + i) * 0.18;
    }

    fondasGroup.visible = fondasLevel > 0.01;
    if (fondasGroup.visible) {
      const fwCycle = (t * 0.42) % 4;
      const activeBurst = Math.floor(fwCycle);
      const localPhase = fwCycle - activeBurst;
      if (activeBurst !== lastFwBurst && localPhase < 0.2 && fondasLevel > 0.45) {
        lastFwBurst = activeBurst;
        if (onFirework) onFirework();
      }
      fwMat.opacity = fondasLevel > 0.4 ? clamp(Math.sin(localPhase * PI) * 1.15, 0, 1) * pwr : 0;
      for (let i = 0; i < fwCount; i++) {
        const s = fwSeeds[i];
        const k = i * 3;
        if (s.burst === activeBurst && fondasLevel > 0.4) {
          const age = localPhase * 1.6;
          fwPos[k] = s.cx + s.vx * age;
          fwPos[k + 1] = s.cy + s.vy * age - 4.8 * age * age;
          fwPos[k + 2] = s.cz + s.vz * age;
        } else {
          fwPos[k + 1] = -999;
        }
      }
      fwGeo.attributes.position.needsUpdate = true;
    }

    festivalGroup.visible = festivalLevel > 0.01;
    if (festivalGroup.visible) {
      for (let i = 0; i < festScreens.length; i++) {
        const sc = festScreens[i];
        const blend = 0.5 + 0.5 * Math.sin(t * 3.1 + i * 2.0);
        sc.mat.color.copy(sc.c1).lerp(sc.c2, blend).multiplyScalar(pwr);
      }
      for (const fb of festBeams) {
        fb.mat.opacity = 0.25 * festivalLevel * pwr;
        fb.mesh.rotation.set(
          Math.sin(t * 1.3 + fb.phase) * 0.45,
          0,
          Math.cos(t * 1.1 + fb.phase) * 0.42
        );
      }
    }

    // 4. Laguna boats: both position and bob are constant while paused.
    if (t === lastBoatTime && (simDt === 0 || reducedMotion)) return;
    lastBoatTime = t;
    for (let i = 0; i < boats.length; i++) {
      const b = boats[i];
      if (!reducedMotion) b.angle += b.speed * simDt;
      const bx = Math.cos(b.angle) * b.rx;
      const bz = Math.sin(b.angle) * b.rz;
      const nx = Math.cos(b.angle + Math.sign(b.speed) * 0.05) * b.rx;
      const nz = Math.sin(b.angle + Math.sign(b.speed) * 0.05) * b.rz;
      const by = 0.32 + Math.sin(t * 2.4 + b.rx) * 0.03;
      const yaw = Math.atan2(nx - bx, nz - bz);
      boatD.position.set(bx, by + 0.24, bz);
      boatD.rotation.set(0, yaw, 0);
      boatD.scale.set(1.45, 0.55, 3.1);
      boatD.updateMatrix();
      boatHullInst.setMatrixAt(i, boatD.matrix);
      boatD.position.set(bx - Math.sin(yaw) * 0.2, by + 0.78, bz - Math.cos(yaw) * 0.2);
      boatD.scale.set(1.2, 0.16, 1.6);
      boatD.updateMatrix();
      boatTopInst.setMatrixAt(i, boatD.matrix);
    }
    boatHullInst.instanceMatrix.needsUpdate = true;
    boatTopInst.instanceMatrix.needsUpdate = true;
  }

  return {
    arenaGroup,
    fantaGroup,
    elipseGroup,
    lagunaGroup,
    cupulaGroup,
    pueblitoGroup,
    lagunaWaterMat,
    updateLandmarks,
    getCoasterAudioState: () => coasterAudio
  };
}
