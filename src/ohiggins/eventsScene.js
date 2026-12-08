export function buildEventsScene(T, scene, mat, helpers) {
  const { Vector3: V, Color: C } = T;
  const PI = Math.PI;
  const TAU = PI * 2;
  const clamp = T.MathUtils.clamp;
  const mix = T.MathUtils.lerp;
  const sm = (a, b, v) => {
    const q = clamp((v - a) / (b - a), 0, 1);
    return q * q * (3 - 2 * q);
  };
  const { B, cylinder, icoLite, M, mesh, box, rand } = helpers;

  const eventsRoot = new T.Group();
  scene.add(eventsRoot);

  // =========================================================================
  // HELPER: DETAILED MILITARY / RESCUE HELICOPTER BUILDER (Sanhattan-inspired)
  // =========================================================================
  function makeHelicopter(bodyHex, stripeHex) {
    const g = new T.Group();
    const bodyMat = M(bodyHex, { roughness: 0.45, metalness: 0.35 });
    const stripeMat = M(stripeHex, { roughness: 0.42 });
    const glassMat = M('#1f3242', { metalness: 0.5, roughness: 0.22 });
    const rotorMat = M('#22272c', { roughness: 0.5 });

    // Fuselage & nose cockpit
    box(bodyMat, 0, 1.4, 0, 2.3, 1.9, 6.2, g, true);
    box(glassMat, 0, 1.55, 2.75, 2.05, 1.25, 2.1, g);
    box(stripeMat, 0, 1.15, 0.1, 2.38, 0.34, 6.0, g);
    // Tail boom & fin
    box(bodyMat, 0, 1.75, -5.8, 0.72, 0.85, 6.6, g, true);
    box(bodyMat, 0, 2.55, -8.8, 0.28, 2.2, 1.4, g);
    // Landing skids
    for (const sx of [-1.15, 1.15]) {
      box(rotorMat, sx, 0.2, 0.2, 0.18, 0.18, 5.4, g);
      box(rotorMat, sx, 0.65, 1.5, 0.14, 0.9, 0.14, g);
      box(rotorMat, sx, 0.65, -1.2, 0.14, 0.9, 0.14, g);
    }
    // Main rotor
    const mainRotor = new T.Group();
    mainRotor.position.set(0, 2.85, 0.3);
    box(rotorMat, 0, -0.25, 0, 0.35, 0.65, 0.35, mainRotor);
    box(rotorMat, 0, 0, 0, 10.6, 0.08, 0.36, mainRotor);
    box(rotorMat, 0, 0, 0, 0.36, 0.08, 10.6, mainRotor);
    g.add(mainRotor);
    // Tail rotor
    const tailRotor = new T.Group();
    tailRotor.position.set(0.32, 2.65, -8.8);
    box(rotorMat, 0, 0, 0, 0.08, 1.9, 0.22, tailRotor);
    box(rotorMat, 0, 0, 0, 0.08, 0.22, 1.9, tailRotor);
    g.add(tailRotor);
    // Navigation strobe
    const strobe = new T.Mesh(icoLite, new T.MeshBasicMaterial({ color: '#ff3b30' }));
    strobe.scale.setScalar(0.28);
    strobe.position.set(0, 3.65, -8.8);
    g.add(strobe);

    return { g, mainRotor, tailRotor };
  }

  // =========================================================================
  // HELPER: F-16 FIGHTER JET & HALCONES AEROBATIC PLANE BUILDERS
  // =========================================================================
  function makeFighterJet(bodyHex = '#6e7c85', accentHex = '#2c3d4f', isHalcon = false) {
    const g = new T.Group();
    const hull = M(bodyHex, { metalness: 0.52, roughness: 0.34 });
    const accent = M(accentHex, { roughness: 0.42 });
    const canopy = M('#22384c', { metalness: 0.6, roughness: 0.18 });

    if (isHalcon) {
      // Extra 300L aerobatic plane (Escuadrilla Halcones: blue/white/red livery)
      box(hull, 0, 0, 0, 1.15, 1.05, 6.8, g, true);
      box(accent, 0, 0, 0.8, 8.6, 0.16, 1.75, g, true); // straight aerobatic wings
      box(M('#d62828'), 0, 0.1, 0.8, 8.7, 0.18, 0.42, g);
      box(hull, 0, 0.95, -2.9, 0.18, 1.75, 1.35, g);
      box(hull, 0, 0.1, -2.9, 3.1, 0.14, 0.9, g);
      box(canopy, 0, 0.65, 0.4, 0.78, 0.55, 2.2, g);
      // Spinning propeller disc
      const prop = new T.Mesh(new T.CylinderGeometry(1.05, 1.05, 0.06, 12), M('#d8dee3', { transparent: true, opacity: 0.45 }));
      prop.rotation.x = PI / 2;
      prop.position.z = 3.55;
      g.add(prop);
    } else {
      // F-16 Fighting Falcon delta silhouette
      box(hull, 0, 0, 0, 1.5, 1.25, 11.2, g, true);
      box(hull, 0, -0.05, 5.2, 0.85, 0.85, 2.6, g); // nose cone
      box(canopy, 0, 0.78, 2.4, 0.95, 0.62, 3.2, g);
      // Swept delta wings (left & right)
      for (const s of [-1, 1]) {
        const wing = box(hull, s * 2.9, -0.05, -0.9, 5.2, 0.16, 3.6, g, true);
        wing.rotation.y = s * 0.42;
        const hStab = box(accent, s * 1.65, -0.05, -4.6, 2.6, 0.14, 1.5, g);
        hStab.rotation.y = s * 0.35;
      }
      // Tall vertical tail fin
      box(accent, 0, 1.65, -4.2, 0.22, 3.1, 2.2, g);
      // Glowing afterburner nozzle
      const burner = new T.Mesh(new T.ConeGeometry(0.55, 2.6, 8), new T.MeshBasicMaterial({ color: '#ff9f43', transparent: true, opacity: 0.85 }));
      burner.rotation.x = -PI / 2;
      burner.position.z = -6.8;
      g.add(burner);
    }
    return g;
  }

  // =========================================================================
  // 1. GRAN PARADA MILITAR · 19 DE SEPTIEMBRE (centered on Elipse: -14, 0, 138)
  // =========================================================================
  const paradeGroup = new T.Group();
  paradeGroup.visible = false;
  eventsRoot.add(paradeGroup);

  // 1A. Ground Ceremonial Marching Battalions (4 units x 48 soldiers = 192 instanced)
  const unitSpecs = [
    { name: 'Escuela Militar', uniform: '#23324a', helmet: '#e8e4d8', flag: '#0039a6', offset: 0 },
    { name: 'Armada de Chile', uniform: '#1b263b', helmet: '#ffffff', flag: '#1d4ed8', offset: -36 },
    { name: 'Fuerza Aérea', uniform: '#3b4d63', helmet: '#d9e2ec', flag: '#38bdf8', offset: -72 },
    { name: 'Carabineros', uniform: '#2c4a34', helmet: '#1f3626', flag: '#2f855a', offset: -108 }
  ];
  const soldiersPerUnit = 48; // 6 rows x 8 cols
  const totalSoldiers = unitSpecs.length * soldiersPerUnit;
  const soldierBody = new T.InstancedMesh(B, M('#ffffff', { roughness: 0.72 }), totalSoldiers);
  const soldierHead = new T.InstancedMesh(icoLite, M('#ffffff', { roughness: 0.65 }), totalSoldiers);
  paradeGroup.add(soldierBody, soldierHead);

  const tmpD = new T.Object3D();
  const tmpC = new C();
  const soldierMeta = [];
  for (let u = 0; u < unitSpecs.length; u++) {
    const spec = unitSpecs[u];
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 8; c++) {
        const idx = u * soldiersPerUnit + r * 8 + c;
        soldierBody.setColorAt(idx, tmpC.set(spec.uniform));
        soldierHead.setColorAt(idx, tmpC.set(spec.helmet));
        soldierMeta.push({
          idx,
          baseX: spec.offset - r * 2.4,
          z: 138 + (c - 3.5) * 2.1,
          phase: (r + c) * 0.35
        });
      }
    }
  }
  if (soldierBody.instanceColor) soldierBody.instanceColor.needsUpdate = true;
  if (soldierHead.instanceColor) soldierHead.instanceColor.needsUpdate = true;

  // Battalion ceremonial standards (flags carried ahead of each unit)
  const unitStandards = unitSpecs.map(spec => {
    const fg = new T.Group();
    box(mat.metal, 0, 2.4, 0, 0.12, 4.8, 0.12, fg);
    box(M(spec.flag, { roughness: 0.65 }), -0.9, 4.2, 0, 1.8, 1.15, 0.12, fg);
    paradeGroup.add(fg);
    return { g: fg, baseX: spec.offset + 3.2, z: 138 };
  });

  // 4 Armored Leopard Tanks / Blindados rolling behind infantry battalions
  const paradeTanks = [];
  const tankMat = M('#4b5642', { roughness: 0.72, metalness: 0.25 });
  const treadMat = M('#222629', { roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const tk = new T.Group();
    box(tankMat, 0, 1.15, 0, 6.2, 1.35, 3.2, tk, true);
    box(treadMat, 0, 0.55, -1.55, 6.0, 0.9, 0.55, tk);
    box(treadMat, 0, 0.55, 1.55, 6.0, 0.9, 0.55, tk);
    box(tankMat, -0.3, 2.05, 0, 3.1, 0.95, 2.3, tk, true); // turret
    box(tankMat, 2.4, 2.1, 0, 4.2, 0.24, 0.24, tk); // main cannon barrel
    paradeGroup.add(tk);
    paradeTanks.push({ g: tk, baseX: -146 - (i % 2) * 14, z: 138 + (i < 2 ? -4.5 : 4.5) });
  }

  // Spectator crowd filling Tribuna Oficial & north/south edges of the Elipse (1 InstancedMesh!)
  const specEntries = [];
  const specCols = ['#f8f9fa', '#e63946', '#1d3557', '#ffb703', '#457b9d', '#2a9d8f', '#d62828'];
  for (let i = 0; i < 110; i++) {
    const sx = -36 + (i % 22) * 2.1 + (rand() - 0.5) * 0.4;
    const row = Math.floor(i / 22);
    specEntries.push([sx, 2.6 + row * 0.55, 95.5 - row * 1.4, 0.52, 1.35, 0.48, 0, specCols[i % specCols.length]]);
  }
  for (let i = 0; i < 90; i++) {
    const a = mix(0.25, PI - 0.25, i / 89);
    specEntries.push([-14 + Math.cos(a) * 76, 1.75, 138 + Math.sin(a) * 46, 0.55, 1.55, 0.55, 0, specCols[(i + 3) % specCols.length]]);
  }
  const paradeSpecsInst = new T.InstancedMesh(B, M('#ffffff', { roughness: 0.8 }), specEntries.length);
  specEntries.forEach((k, i) => {
    tmpD.position.set(k[0], k[1], k[2]);
    tmpD.scale.set(k[3], k[4], k[5]);
    tmpD.rotation.set(0, k[6], 0);
    tmpD.updateMatrix();
    paradeSpecsInst.setMatrixAt(i, tmpD.matrix);
    paradeSpecsInst.setColorAt(i, tmpC.set(k[7]));
  });
  paradeGroup.add(paradeSpecsInst);

  // 1B. Helicopter Formation (6 helicopters in V-formation)
  const paradeHelis = [];
  const heliFormOffsets = [
    [0, 0, 0, '#3a4a3d', '#d62828'],
    [-22, 2, -16, '#3a4a3d', '#d62828'],
    [-22, 2, 16, '#2d3f54', '#f4f4f0'],
    [-44, 4, -32, '#2d3f54', '#f4f4f0'],
    [-44, 4, 32, '#4a5864', '#38bdf8'],
    [-64, 5, 0, '#3a4a3d', '#e3b23c']
  ];
  for (const [ox, oy, oz, bodyH, stripeH] of heliFormOffsets) {
    const h = makeHelicopter(bodyH, stripeH);
    h.g.rotation.y = PI / 2; // flying East (+X) toward the Andes!
    paradeGroup.add(h.g);
    paradeHelis.push({ ...h, ox, oy, oz });
  }

  // 1C. F-16 Fighter Jets (5 jets in delta V-formation)
  const f16Jets = [];
  const f16Offsets = [
    [0, 0, 0],
    [-16, 1.5, -14],
    [-16, 1.5, 14],
    [-32, 3.0, -28],
    [-32, 3.0, 28]
  ];
  for (const [ox, oy, oz] of f16Offsets) {
    const jet = makeFighterJet('#6e7c85', '#2a3947', false);
    jet.rotation.y = PI / 2;
    paradeGroup.add(jet);
    f16Jets.push({ g: jet, ox, oy, oz });
  }

  // 1D. Escuadrilla Halcones (3 aerobatic planes + tricolor smoke trails!)
  const halcones = [];
  const halconSpecs = [
    { ox: 0, oy: 0, oz: -11, smokeColor: '#ffffff' },   // Blanco
    { ox: 6, oy: 1.5, oz: 0, smokeColor: '#1d6bff' },   // Azul
    { ox: 0, oy: 0, oz: 11, smokeColor: '#e63946' }     // Rojo
  ];
  const smokePerPlane = 55;
  const totalSmoke = halconSpecs.length * smokePerPlane;
  const smokePos = new Float32Array(totalSmoke * 3);
  const smokeCol = new Float32Array(totalSmoke * 3);
  for (let p = 0; p < halconSpecs.length; p++) {
    const sp = halconSpecs[p];
    const plane = makeFighterJet('#1b499e', '#ffffff', true);
    plane.rotation.y = PI / 2;
    paradeGroup.add(plane);
    halcones.push({ g: plane, ...sp });
    const cc = new C(sp.smokeColor);
    for (let k = 0; k < smokePerPlane; k++) {
      const i = (p * smokePerPlane + k) * 3;
      smokeCol[i] = cc.r;
      smokeCol[i + 1] = cc.g;
      smokeCol[i + 2] = cc.b;
      smokePos[i + 1] = -999;
    }
  }
  const smokeGeo = new T.BufferGeometry();
  smokeGeo.setAttribute('position', new T.BufferAttribute(smokePos, 3));
  smokeGeo.setAttribute('color', new T.BufferAttribute(smokeCol, 3));
  const smokeMat = new T.PointsMaterial({
    size: 5.2,
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false
  });
  const tricolorSmoke = new T.Points(smokeGeo, smokeMat);
  tricolorSmoke.frustumCulled = false;
  paradeGroup.add(tricolorSmoke);

  // =========================================================================
  // 2. RESPUESTA 27F / SISMO DÍA EN LA ELIPSE (-14, 0.9, 108)
  // =========================================================================
  const evacGroup = new T.Group();
  evacGroup.position.set(-14, 0.92, 114);
  evacGroup.visible = false;
  eventsRoot.add(evacGroup);

  // Painted safety box on the Elipse pavement
  const safetyMark = M('#eeeccd', { roughness: 0.72 });
  for (const s of [-1, 1]) {
    box(safetyMark, 0, 0.06, s * 8.5, 24, 0.03, 0.25, evacGroup);
    box(safetyMark, s * 12, 0.06, 0, 0.25, 0.03, 17, evacGroup);
  }
  // Green "PUNTO DE ENCUENTRO · PARQUE O'HIGGINS" board
  const signCv = document.createElement('canvas');
  signCv.width = 768;
  signCv.height = 384;
  const sc = signCv.getContext('2d');
  sc.fillStyle = '#24513d';
  sc.fillRect(0, 0, 768, 384);
  sc.strokeStyle = '#e9f0dd';
  sc.lineWidth = 10;
  sc.strokeRect(14, 14, 740, 356);
  sc.fillStyle = '#f1f3e3';
  sc.font = '750 50px system-ui, sans-serif';
  sc.textAlign = 'center';
  sc.fillText('PUNTO DE ENCUENTRO', 384, 82);
  sc.font = '650 32px system-ui, sans-serif';
  sc.fillText("PARQUE O'HIGGINS · SIMULACIÓN", 384, 322);
  for (const dx of [-80, 0, 80]) {
    sc.beginPath();
    sc.arc(384 + dx, 162, 16, 0, TAU);
    sc.fill();
    sc.fillRect(368 + dx, 186, 32, 54);
  }
  const signTex = new T.CanvasTexture(signCv);
  signTex.colorSpace = T.SRGBColorSpace;
  const signMat = M('#ffffff', { map: signTex, side: T.DoubleSide, roughness: 0.9 });
  box(safetyMark, -3.5, 1.4, -10.5, 0.12, 2.8, 0.12, evacGroup);
  box(safetyMark, 3.5, 1.4, -10.5, 0.12, 2.8, 0.12, evacGroup);
  mesh(new T.PlaneGeometry(7.8, 3.9), signMat, 0, 3.2, -10.5, 1, 1, 1, evacGroup);

  // 3 Emergency Responder Vehicles (Carabineros, SAMU, Bomberos)
  const respVehicles = [];
  const respSpecs = [
    { type: 'police', color: '#245638', stripe: '#f3eee5', w: 2.1, h: 1.7, d: 4.8, destX: -18, z: 12, delay: 20 },
    { type: 'ambulance', color: '#f6f3e8', stripe: '#c92a2a', w: 2.3, h: 2.4, d: 5.8, destX: -5, z: 12, delay: 23 },
    { type: 'fire', color: '#bb3d34', stripe: '#f8c568', w: 2.55, h: 3.0, d: 8.4, destX: 10, z: 12, delay: 26 }
  ];
  for (const rs of respSpecs) {
    const v = new T.Group();
    v.visible = false;
    box(M(rs.color, { roughness: 0.45 }), 0, rs.h * 0.5, 0, rs.w, rs.h * 0.72, rs.d, v, true);
    box(M('#25394a', { roughness: 0.3 }), 0, rs.h * 0.82, rs.d * 0.22, rs.w * 0.86, rs.h * 0.32, rs.d * 0.44, v);
    box(M(rs.stripe), 0, rs.h * 0.48, 0, rs.w + 0.06, 0.22, rs.d * 0.88, v);
    const beaconMat = new T.MeshBasicMaterial({ color: rs.type === 'police' ? '#38bdf8' : '#ff4d4d' });
    box(beaconMat, 0, rs.h * 1.05, rs.d * 0.1, rs.w * 0.65, 0.22, 0.36, v);
    evacGroup.add(v);
    respVehicles.push({ g: v, beaconMat, ...rs, startX: 48 });
  }

  // 18 Evacuees assembling
  const evacPeople = [];
  const shirtCols = ['#efbe7c', '#b1c6a3', '#c16d5f', '#668eb0', '#dddfd7', '#7b8794'];
  for (let i = 0; i < 18; i++) {
    const p = new T.Group();
    p.visible = false;
    const sMat = M(shirtCols[i % shirtCols.length]);
    box(sMat, 0, 1.1, 0, 0.36, 0.56, 0.24, p);
    mesh(icoLite, M('#c29474'), 0, 1.56, 0, 0.17, 0.2, 0.17, p);
    const legs = [-1, 1].map(side => box(M('#343a40'), side * 0.11, 0.38, 0, 0.13, 0.68, 0.15, p));
    evacGroup.add(p);
    evacPeople.push({
      g: p,
      legs,
      delay: 18 + (i % 6) * 0.35 + Math.floor(i / 6) * 0.25,
      sx: -36 + (i % 6) * 1.4,
      sz: -5 + Math.floor(i / 6) * 2.5,
      tx: -6.5 + (i % 6) * 2.5,
      tz: -4 + Math.floor(i / 6) * 2.6
    });
  }

  // Rescue helicopter hovering over Elipse during emergency response
  const rescueHeli = makeHelicopter('#245638', '#ffffff');
  rescueHeli.g.visible = false;
  eventsRoot.add(rescueHeli.g);

  // =========================================================================
  // UPDATERS
  // =========================================================================
  let paradeAudioInfo = { active: false, heliStrength: 0, jetStrength: 0, marchStrength: 0 };

  function updateParade(active, elapsed, duration, reducedMotion) {
    paradeGroup.visible = active;
    if (!active) {
      paradeAudioInfo = { active: false, heliStrength: 0, jetStrength: 0, marchStrength: 0 };
      return paradeAudioInfo;
    }

    const q = clamp(elapsed / Math.max(1, duration), 0, 1);

    // 1. Marching columns moving steadily East (+X) across Elipse
    const marchShift = mix(-14, 152, q);
    for (const s of soldierMeta) {
      const sx = s.baseX + marchShift;
      const visible = sx > -82 && sx < 56;
      const bounce = reducedMotion ? 0 : Math.abs(Math.sin(elapsed * 7.8 + s.phase)) * 0.14;
      if (visible) {
        tmpD.position.set(sx, 1.65 + bounce, s.z);
        tmpD.rotation.set(0, 0, 0);
        tmpD.scale.set(0.52, 1.25, 0.42);
        tmpD.updateMatrix();
        soldierBody.setMatrixAt(s.idx, tmpD.matrix);

        tmpD.position.set(sx, 2.48 + bounce, s.z);
        tmpD.scale.set(0.26, 0.28, 0.26);
        tmpD.updateMatrix();
        soldierHead.setMatrixAt(s.idx, tmpD.matrix);
      } else {
        tmpD.position.set(0, -50, 0);
        tmpD.scale.set(0.01, 0.01, 0.01);
        tmpD.updateMatrix();
        soldierBody.setMatrixAt(s.idx, tmpD.matrix);
        soldierHead.setMatrixAt(s.idx, tmpD.matrix);
      }
    }
    soldierBody.instanceMatrix.needsUpdate = true;
    soldierHead.instanceMatrix.needsUpdate = true;

    for (const st of unitStandards) {
      const sx = st.baseX + marchShift;
      st.g.visible = sx > -82 && sx < 58;
      st.g.position.set(sx, 1.0, st.z);
    }
    for (const tk of paradeTanks) {
      const tx = tk.baseX + marchShift * 1.15;
      tk.g.visible = tx > -84 && tx < 56;
      tk.g.position.set(tx, 1.0, tk.z);
    }

    // 2. Helicopters V-formation flyover (q ∈ [0.18, 0.62])
    const heliPhase = clamp((q - 0.18) / 0.44, 0, 1);
    const heliVis = q >= 0.16 && q <= 0.65;
    const heliLeadX = mix(-480, 620, heliPhase);
    for (const h of paradeHelis) {
      h.g.visible = heliVis;
      if (heliVis) {
        h.g.position.set(heliLeadX + h.ox, 56 + h.oy + Math.sin(elapsed * 1.8 + h.oz) * 0.8, 128 + h.oz);
        if (!reducedMotion) {
          h.mainRotor.rotation.y = elapsed * 18.5;
          h.tailRotor.rotation.x = elapsed * 24.0;
        }
      }
    }

    // 3. F-16 Jets high-speed pass (q ∈ [0.46, 0.78])
    const jetPhase = clamp((q - 0.46) / 0.30, 0, 1);
    const jetVis = q >= 0.45 && q <= 0.80;
    const jetLeadX = mix(-680, 960, jetPhase);
    for (const j of f16Jets) {
      j.g.visible = jetVis;
      if (jetVis) {
        j.g.position.set(jetLeadX + j.ox, 88 + j.oy, 118 + j.oz);
      }
    }

    // 4. Escuadrilla Halcones + Tricolor Smoke Ribbons (q ∈ [0.56, 0.96])
    const halPhase = clamp((q - 0.56) / 0.38, 0, 1);
    const halVis = q >= 0.55 && q <= 0.98;
    const halLeadX = mix(-560, 760, halPhase);
    tricolorSmoke.visible = halVis;
    for (let p = 0; p < halcones.length; p++) {
      const h = halcones[p];
      h.g.visible = halVis;
      if (halVis) {
        const px = halLeadX + h.ox;
        const py = 68 + h.oy + Math.sin(halPhase * PI) * 8;
        const pz = 136 + h.oz;
        h.g.position.set(px, py, pz);
        for (let k = 0; k < smokePerPlane; k++) {
          const i = (p * smokePerPlane + k) * 3;
          const trailX = px - 4.5 - k * 5.8;
          if (trailX > -320 && trailX < 420) {
            smokePos[i] = trailX;
            smokePos[i + 1] = py + Math.sin(k * 0.25 + elapsed * 2.0) * (0.3 + k * 0.04);
            smokePos[i + 2] = pz + Math.cos(k * 0.21 + p) * (0.2 + k * 0.05);
          } else {
            smokePos[i + 1] = -999;
          }
        }
      }
    }
    if (halVis) smokeGeo.attributes.position.needsUpdate = true;

    const heliStrength = heliVis ? Math.sin(heliPhase * PI) : 0;
    const jetStrength = Math.max(jetVis ? Math.sin(jetPhase * PI) : 0, halVis ? Math.sin(halPhase * PI) * 0.7 : 0);
    paradeAudioInfo = { active: true, heliStrength, jetStrength, marchStrength: sm(0, 0.1, q) * (1 - sm(0.88, 1, q)) };
    return paradeAudioInfo;
  }

  function updateQuakeResponse(active, elapsed, duration, reducedMotion) {
    evacGroup.visible = active && elapsed >= 17.5;
    rescueHeli.g.visible = active && elapsed >= 28.0;
    if (!active) return { heliStrength: 0 };

    if (evacGroup.visible) {
      for (const p of evacPeople) {
        p.g.visible = elapsed >= p.delay;
        if (!p.g.visible) continue;
        const prog = clamp((elapsed - p.delay) / 7.5, 0, 1);
        const w = reducedMotion ? 1 : sm(0, 1, prog);
        p.g.position.set(mix(p.sx, p.tx, w), 0.05, mix(p.sz, p.tz, w));
        p.g.rotation.y = prog >= 1 ? 0 : PI / 2;
        const stride = reducedMotion || prog >= 1 ? 0 : Math.sin((elapsed - p.delay) * 10.5) * 0.35;
        p.legs[0].rotation.x = stride;
        p.legs[1].rotation.x = -stride;
      }
      for (const rv of respVehicles) {
        rv.g.visible = elapsed >= rv.delay;
        if (!rv.g.visible) continue;
        const prog = clamp((elapsed - rv.delay) / 5.5, 0, 1);
        rv.g.position.set(mix(rv.startX, rv.destX, reducedMotion ? 1 : sm(0, 1, prog)), 0.04, rv.z);
        rv.g.rotation.y = -PI / 2;
        const flash = !reducedMotion && ((elapsed - rv.delay) % 0.9) < 0.45;
        rv.beaconMat.color.set(flash ? (rv.type === 'police' ? '#38bdf8' : '#ff4d4d') : '#2a3742');
      }
    }

    let heliStrength = 0;
    if (rescueHeli.g.visible) {
      const u = clamp((elapsed - 28.0) / Math.max(1, duration - 28.0), 0, 1);
      const v = reducedMotion ? 0.55 : u;
      rescueHeli.g.position.set(-44 + 62 * v, 34 + 4 * Math.sin(v * PI), 116 + 12 * Math.cos(v * PI));
      rescueHeli.g.rotation.set(0, PI / 2, reducedMotion ? 0 : 0.05 * Math.sin(v * TAU));
      if (!reducedMotion) {
        rescueHeli.mainRotor.rotation.y = elapsed * 16.5;
        rescueHeli.tailRotor.rotation.x = elapsed * 22.0;
      }
      heliStrength = Math.sin(v * PI);
    }
    return { heliStrength };
  }

  return {
    paradeGroup,
    evacGroup,
    updateParade,
    updateQuakeResponse
  };
}
