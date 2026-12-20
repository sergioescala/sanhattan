import {connectDistrict,cameraPath,districts,seasonOf} from '../engine/districts.js?v=65.2026.12.19.22.23';
import {seasonalSunDirection} from '../santiago.js?v=65.2026.12.19.22.23';
import {parkClimate} from './climate.js?v=56.2026.12.19.22.23';
import {batchProps} from '../engine/batches.js?v=65.2026.12.19.22.23';
import {createExplorer} from '../explore.js?v=65.2026.12.19.22.23';
import {cockpit} from '../street-detail.js?v=65.2026.12.19.22.23';
import {spine as walkingPath} from './paths.js?v=56.2026.12.19.22.23';
import { cellCulling, detailGroups } from './detail.js?v=56.2026.12.19.22.23';
import { lakeMirror } from './lagoon.js?v=56.2026.12.19.22.23';
import { installNavigation } from './navigation.js?v=56.2026.12.19.22.23';
import { adaptiveLevel, levels } from './quality.js?v=56.2026.12.19.22.23';
import { LANDMARK_INFO, MENU_VIEW_KEYS, SCENE_SHORTCUTS, VIEW_I18N, WEATHER_I18N } from './config.js?v=56.2026.12.19.22.23';
import { applyTranslations, getLang, setLang, t, translations } from './i18n.js?v=56.2026.12.19.22.23';
import { buildShareUrl, loadPrefs, parseUrlState, savePrefs } from './state.js?v=56.2026.12.19.22.23';
import { createParkAudio } from './audio.js?v=56.2026.12.19.22.23';
import { getStoryBeat } from './story.js?v=56.2026.12.19.22.23';
import { buildSkyAndTerrain } from './skyAndAndes.js?v=56.2026.12.19.22.23';
import { SKYLINE_TOWERS } from './skyline.js?v=56.2026.12.19.22.23';
import { buildParkWorld } from './world.js?v=56.2026.12.19.22.23';
import { buildExtraLandmarks } from './landmarks.js?v=56.2026.12.19.22.23';
import { buildTransitAndLife } from './transit.js?v=56.2026.12.19.22.23';
import { buildEventsScene } from './eventsScene.js?v=56.2026.12.19.22.23';

const el = id => document.getElementById(id);
const savedPrefs = loadPrefs();
const urlState = parseUrlState();
let lang = setLang(urlState.lang ?? savedPrefs.lang ?? 1);
let canvasEl = null;

function tr() {
  lang = getLang();
  applyTranslations(canvasEl);
}

function blocker(message) {
  el('fallback').hidden = false;
  el('fallback').querySelector('strong').dataset.i = 'unavailable';
  tr();
  el('fallbackMsg').textContent = t(message);
}

tr();

let THREE, OrbitControls;
try {
  [THREE, { OrbitControls }] = await Promise.all([
    import('three'),
    import('three/addons/controls/OrbitControls.js')
  ]);
} catch (primaryError) {
  console.warn('Primary Three.js CDN failed, trying unpkg fallback:', primaryError);
  try {
    [THREE, { OrbitControls }] = await Promise.all([
      import('https://unpkg.com/three@0.180.0/build/three.module.js'),
      import('https://unpkg.com/three@0.180.0/examples/jsm/controls/OrbitControls.js')
    ]);
  } catch (fallbackError) {
    console.warn('Three.js fallback failed:', fallbackError);
    blocker('cdn');
  }
}

if (THREE) start(THREE, OrbitControls);

function start(T, OrbitControls) {
  const { Vector3: V, Color: C } = T;
  const PI = Math.PI;
  const TAU = PI * 2;
  const clamp = T.MathUtils.clamp;
  const mix = T.MathUtils.lerp;
  const sm = (a, b, v) => {
    const q = clamp((v - a) / (b - a), 0, 1);
    return q * q * (3 - 2 * q);
  };

  function rng(seed) {
    return () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = rng(33467066);
  const dummy = new T.Object3D();
  const mixCol = new C();

  const scene = new T.Scene();
  scene.fog = new T.FogExp2('#9998a6', 0.00034);

  const camera = new T.PerspectiveCamera(43, innerWidth / innerHeight, 0.65, 21000);
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
  } catch (error) {
    console.warn('WebGL:', error);
    blocker('webgl');
    return;
  }
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  canvasEl = renderer.domElement;
  el('viewport').append(renderer.domElement);
  tr();

  renderer.domElement.tabIndex = 0;

  let contextLost = false;
  renderer.domElement.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    contextLost = true;
    blocker('lost');
  });

  const ctr = new OrbitControls(camera, renderer.domElement);
  ctr.enableDamping = true;
  ctr.dampingFactor = 0.077;
  ctr.minDistance = 16;
  ctr.maxDistance = 3800;
  ctr.maxPolarAngle = PI * 0.487;
  ctr.zoomToCursor = true;

  // Lights
  const skyHem = new T.HemisphereLight(0xc1defa, 0xb09c86, 2.0);
  scene.add(skyHem);
  const sun = new T.DirectionalLight(0xffdfbb, 2.65);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -480, right: 480, top: 440, bottom: -440, near: 10, far: 2400 });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.45;
  sun.shadow.bias = -0.00028;
  sun.shadow.radius = 2;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  sun.target.position.set(0, 0, 10);
  scene.add(sun, sun.target);

  renderer.domElement.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    el('fallback').hidden = true;
    sun.shadow.needsUpdate = true;
    lastTs = 0;
    scheduleDraw();
  });

  // Shared shader uniforms
  const uniforms = {
    snowCover: { value: 0 },
    snowfall: { value: 0 },
    night: { value: 0 },
    wet: { value: 0 },
    skyTop: { value: new C() },
    skyLine: { value: new C() },
    skyWarm: { value: new C() },
    sunDir: { value: new V(-0.7, 0.16, -0.45).normalize() },
    lunarDir: { value: new V(0.69, 0.22, 0.69).normalize() },
    moonDir: { value: new V(0, 1, 0) },
    eclipseAmount: { value: 0 },
    eclipseActive: { value: 0 },
    cloudiness: { value: 0.16 },
    sec: { value: 0 },
    cityLightClock: { value: 17.75 },
    blackoutClock: { value: -1 }
  };

  const { skies, addSnow, addSurfaceGrain, makeGlassFacade } = buildSkyAndTerrain(T, scene, uniforms);

  const B = new T.BoxGeometry(1, 1, 1);
  const cylinder = new T.CylinderGeometry(1, 1, 1, 10);
  const ico = new T.IcosahedronGeometry(1, 1);
  const icoLite = new T.IcosahedronGeometry(1, 0);
  const M = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: 0.84, ...extra });

  const mat = {
    sand: M('#999084'),
    concrete: M('#a8a49b'),
    bright: M('#cbc5b8'),
    struct: M('#354652', { metalness: 0.52, roughness: 0.46 }),
    grass: M('#5d6e41'),
    grass2: M('#717e4d'),
    roads: M('#41474c', { roughness: 0.85 }),
    minor: M('#585d60'),
    line: M('#dad3b6'),
    trunk: M('#625044'),
    leaf: M('#687749'),
    metal: M('#7f8a88', { metalness: 0.42 }),
    black: M('#242b2b')
  };
  for (const m of [mat.sand, mat.grass, mat.grass2, mat.concrete, mat.bright]) addSnow(m);
  for (const m of [mat.roads, mat.minor]) addSnow(m, true);
  for (const m of [mat.roads, mat.minor]) addSurfaceGrain(m, 0);
  addSurfaceGrain(mat.concrete, 1);
  addSurfaceGrain(mat.grass, 2);
  addSurfaceGrain(mat.grass2, 2);
  addSurfaceGrain(mat.sand, 1);

  function mesh(g, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, parent = scene, shadow = false) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    o.castShadow = shadow;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  }
  const box = (m, x, y, z, w, h, d, p = scene, s = false) => mesh(B, m, x, y, z, w, h, d, p, s);
  const cells=cellCulling(T);
  function imesh(geo, ma, entries, { shadow = false, receive = true, parent = scene, range=0 } = {}) {
    const o = new T.InstancedMesh(geo, ma, entries.length);
    entries.forEach((k, i) => {
      dummy.position.set(k[0], k[1], k[2]);
      dummy.scale.set(k[3], k[4], k[5]);
      dummy.rotation.set(0, k[6] || 0, k[8] || 0, 'YXZ');
      dummy.updateMatrix();
      o.setMatrixAt(i, dummy.matrix);
      if (k[7]) o.setColorAt(i, mixCol.set(k[7]));
    });
    o.castShadow = shadow;
    o.receiveShadow = receive;
    o.computeBoundingSphere();
    o.userData.packable=!range&&!o.instanceColor&&entries.length<=150;
    if(range)cells.register(o,entries,range);
    parent.add(o);
    return o;
  }

  const swayGroups = [];
  const scenery = detailGroups(T);
  const helpers = { walkers:[],passing:[],detail: scenery.detail, B, cylinder, ico, icoLite, M, mesh, box, imesh, rand, swayGroups, makeGlassFacade };

  // Build world, extra iconic landmarks, transit & special event scenes
  const world = buildParkWorld(T, scene, mat, uniforms, helpers);
  const reflectLake = lakeMirror(T, scene, world.lagunaWater, skies);
  const extraLandmarks = buildExtraLandmarks(T, scene, mat, uniforms, helpers);
  function commute(hour,rush){
    const peak=Math.max(Math.exp(-((hour-8)**2)/3),Math.exp(-((hour-18.5)**2)/4));
    return rush?1.3:.94+.42*peak-.34*Math.exp(-((hour-3)**2)/10);
  }
  const transit = buildTransitAndLife(T, scene, mat, uniforms, helpers);
  const packProps=batchProps(T,scene,[B,cylinder,ico,icoLite]);
  const eventsScene = buildEventsScene(T, scene, mat, helpers);

  // =========================================================================
  // WEATHER EFFECTS (Rain, Storm Lightning & Snowflakes)
  // =========================================================================
  const rainN = 1800;
  const rainData = new Float32Array(rainN * 6);
  const rainInfo = [];
  for (let i = 0; i < rainN; i++) rainInfo.push([rand() * 2 - 1, rand(), rand() * 2 - 1, rand()]);
  const rainGeo = new T.BufferGeometry();
  rainGeo.setAttribute('position', new T.BufferAttribute(rainData, 3));
  const rainMat = new T.LineBasicMaterial({ color: '#d7e6f0', transparent: true, opacity: 0.34, depthWrite: false });
  const rainFx = new T.LineSegments(rainGeo, rainMat);
  rainFx.frustumCulled = false;
  rainFx.visible = false;
  scene.add(rainFx);

  const snowN = 1300;
  const snowData = new Float32Array(snowN * 3);
  const snowInfo = [];
  for (let i = 0; i < snowN; i++) snowInfo.push([rand() * 2 - 1, rand(), rand() * 2 - 1, 0.5 + rand() * 0.9]);
  const snowGeo = new T.BufferGeometry();
  snowGeo.setAttribute('position', new T.BufferAttribute(snowData, 3));
  const snowCv = document.createElement('canvas');
  snowCv.width = 32; snowCv.height = 32;
  const snowCtx = snowCv.getContext('2d');
  const sg = snowCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
  sg.addColorStop(0, 'rgba(255,255,255,1)');
  sg.addColorStop(0.55, 'rgba(242,247,250,0.65)');
  sg.addColorStop(1, 'rgba(242,247,250,0)');
  snowCtx.fillStyle = sg;
  snowCtx.fillRect(0, 0, 32, 32);
  const snowTex = new T.CanvasTexture(snowCv);
  const snowMat = new T.PointsMaterial({ color: '#f2f7fa', map: snowTex, size: 1.45, transparent: true, opacity: 0.78, depthWrite: false });
  const snowFx = new T.Points(snowGeo, snowMat);
  snowFx.frustumCulled = false;
  snowFx.visible = false;
  scene.add(snowFx);

  const boltGeo = new T.BufferGeometry();
  const boltPts = new Float32Array(12 * 3);
  boltGeo.setAttribute('position', new T.BufferAttribute(boltPts, 3));
  const boltMat = new T.LineBasicMaterial({ color: '#e6f4ff', transparent: true, opacity: 0.95 });
  const stormBolt = new T.Line(boltGeo, boltMat);
  stormBolt.frustumCulled = false;
  stormBolt.visible = false;
  scene.add(stormBolt);

  // =========================================================================
  // STATE, CAMERA PRESETS & FILM TOUR
  // =========================================================================
  const mobile = matchMedia('(max-width: 720px)').matches;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const state = {
    clock: 17.75,
    density: 0.65,
    haze: 0.24,
    weather: 'clear',
    rainClear: false,
    view: 'park',
    running: false,
    paused: reducedMotion.matches,
    cin: false,
    labels: true,
    hidden: false,
    quality: 'auto',
    qualityActual: mobile ? 0 : 1,
    real: 0,
    sway: 0
  };

  const presets = {
    park: { eye: [-344, 152, 208], look: [10, 14, -18], fov: 44 },
    air: { eye: [-185, 415, 360], look: [-30, 0, -10], fov: 46 },
    arena: {
      eye: [-34, 42, 30], look: [58, 16, -66], fov: 44,
      portrait: { eye: [-69, 63, 66], look: [58, 14, -66], fov: 47, minHfov: 37 }
    },
    fantasilandia: { eye: [-94, 73, 24], look: [-155, 18, -149], fov: 41, minHfov: 34 },
    metro: {
      eye: [148, 34, 86], look: [228, 4, -14], fov: 45,
      portrait: { eye: [193, 48, 103], look: [227, 0, -7], fov: 45, minHfov: 29 }
    },
    elipse: { eye: [-176, 62, 232], look: [-14, 10, 132], fov: 46 },
    piscina: { eye: [-203, 30, 200], look: [-169, 1, 166], fov: 57, minHfov: 55 },
    cupula: { eye: [78, 17, 79], look: [115, 5, 54], fov: 44, minHfov: 44 },
    jardin: { eye: [-12, 24, 92], look: [-52, 6, 44], fov: 44 },
    hipico: {
      eye: [-636, 62, 169], look: [-405, 14, 51], fov: 46,
      portrait: { eye: [-780, 163, 132], look: [-510, 10, 59], fov: 48, minHfov: 29 }
    },
    militar: { eye: [-64, 47, -120], look: [-19, 13, -308], fov: 49, minHfov: 61 },
    museo: { eye: [35, 22, -215], look: [72, 10, -305], fov: 41, minHfov: 55 },
    laguna: { eye: [-226, 26, 134], look: [-142, 5, 48], fov: 46 },
    pueblito: {
      eye: [24, 30, 212], look: [112, 9, 114], fov: 46,
      portrait: { eye: [150, 93, 38], look: [113, 4, 148], fov: 48, minHfov: 38 }
    },
    street: { eye: [152, 5.8, -14], look: [68, 14, -62], fov: 50 },
    skyline: { eye: [0, 185, 800], look: [495, 117, -620], fov: 31 },
    andes: { eye: [-440, 146, 75], look: [360, 62, -16], fov: 40 }
  };

  const panorama = ['park', 'arena', 'fantasilandia', 'metro', 'elipse', 'jardin', 'hipico', 'militar', 'laguna', 'andes'];
  let filmAt = 0;
  let route=panorama;
  let filmIndex = 0;
  let fly = null, explorer;

  function flyTo(eye, look, fov = 45, duration = 1.05, instant = false, polar = 0.487 * PI) {
    navigation.reset();
    const pos = new V(...eye);
    const target = new V(...look);
    const wantFov = fov * (innerWidth < innerHeight ? 1.12 : 1);
    ctr.maxPolarAngle = polar;
    if (instant || reducedMotion.matches) {
      fly = null;
      camera.position.copy(pos);
      ctr.target.copy(target);
      camera.fov = wantFov;
      camera.updateProjectionMatrix();
      ctr.update();
    } else {
      fly = {
        start: camera.position.clone(),
        from: ctr.target.clone(),
        pos,
        target,
        fov: camera.fov,
        wantFov,
        k: 0,
        duration
      };
    }
  }

  function gotoView(key, instant = false) {
    explorer?.leave();
    const preset = presets[key];
    if (!preset) return;
    const p = (innerWidth < innerHeight && preset.portrait) || preset;
    state.view = key;
    syncViewMenu();
    // Preserve the horizontal composition on narrow screens where requested.
    const minHfov = key === 'skyline' ? p.fov : p.minHfov;
    const fov = minHfov
      ? Math.max(p.fov, 360 / PI * Math.atan(Math.tan(minHfov * PI / 360) / camera.aspect))
      : p.fov;
    flyTo(p.eye, p.look, fov, state.cin?7.8:1.05, instant, (key === 'street' ? 0.499 : 0.487) * PI);
  }

  function updateCamera(dt) {
    if(explorer?.active){fly=null;explorer.update(dt);return;}
    if (activeEvent?.onBoard) {
      const plane = eventsScene.flightPlane;
      // The southern aircraft has a clear view north across the Elipse.
      plane.visible = false;
      plane.getWorldPosition(camera.position);
      camera.position.y += 1.3;
      const progress = activeEvent.elapsed / flightSeconds;
      ctr.target.set(-93 + 129 * progress, 9, -23 + 95 * progress + 55 * sm(.61, .95, progress));
      camera.lookAt(ctr.target);
      const fov = camera.aspect < 1 ? 81 : 55;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      skies.position.copy(camera.position);
      return;
    }
    navigation.applyPair();
    if (fly) {
      fly.k = Math.min(1, fly.k + dt / fly.duration);
      const q = fly.quickStart ? fly.k*(2-fly.k) : sm(0, 1, fly.k);
      if(state.cin){
        if(!fly.path){
          const mid=fly.start.clone().lerp(fly.pos,.5);
          mid.y=Math.max(90,mid.y+55);
          fly.path=cameraPath(T,[fly.start.toArray(),mid.toArray(),fly.pos.toArray()]);
        }
        fly.path.getPointAt(q,camera.position);
      }else camera.position.lerpVectors(fly.start, fly.pos, q);
      ctr.target.lerpVectors(fly.from, fly.target, q);
      camera.fov = mix(fly.fov, fly.wantFov, q);
      camera.updateProjectionMatrix();
      if (fly.manualZoom) navigation.rememberCamera();
      if (fly.k >= 1) fly = null;
    }
    ctr.update();
    skies.position.copy(camera.position);
  }

  // =========================================================================
  // FLOATING LANDMARK LABELS & INFO CARDS
  // =========================================================================
  const labelSpecs = [
    ...SKYLINE_TOWERS.map(({ name, x, z, height }) => [name, new V(x, height + 9, z), 'skyline']),
    ['Movistar Arena', new V(58, 39, -66), 'arena'],
    ['Fantasilandia', new V(-152, 56, -156), 'fantasilandia'],
    ["Metro Parque O'Higgins · L2", new V(228, 17, -14), 'metro'],
    ['Elipse del Parque', new V(-14, 15, 138), 'elipse'],
    ['Jardín Chino', new V(-52, 16, 44), 'jardin'],
    ['Club Hípico de Santiago', new V(-397, 34, 55), 'hipico'],
    ['Ejército Bicentenario', new V(-110, 33, -308), 'militar'],
    ['Museo Histórico Militar', new V(72, 24, -308), 'museo'],
    ['Campus Beauchef · U. de Chile', new V(-306, 33, -148), 'fantasilandia'],
    ['Piscina Municipal', new V(-168, 12, 168), 'piscina'],
    ['Laguna', new V(-152, 13, 48), 'laguna'],
    ["Pueblito Parque O'Higgins", new V(114, 14, 148), 'pueblito'],
    ['Teatro La Cúpula', new V(116, 17, 54), 'cupula'],
    ['Autopista Central', new V(212, 11, 112), 'metro']
  ];

  const labels = labelSpecs.map(([name, at, preset]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'label';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.hidden = true;
    btn.textContent = name;
    document.body.append(btn);
    const entry = { name, at, preset, el: btn, width: null, height: null, _tx: null, _ty: null, _ld: null };
    btn.addEventListener('click', () => openLandmark(entry));
    return entry;
  });

  let activeLandmark = null;
  let landmarkBookmark = null;
  let landmarkOrigin = null;

  function landmarkDetails(l) {
    return LANDMARK_INFO.find(d => l.name.startsWith(d[0])) || [l.name, 25, 14, ...translations.landmarkGeneric];
  }
  function renderLandmark() {
    if (!activeLandmark) return;
    el('landmarkTitle').textContent = activeLandmark.name;
    el('landmarkDescription').textContent = landmarkDetails(activeLandmark)[3 + lang];
    el('landmarkClose').setAttribute('aria-label', lang ? 'Close' : 'Cerrar');
    el('landmarkBack').hidden = !landmarkBookmark;
  }
  function openLandmark(l) {
    if (exporting) return;
    activeLandmark = l;
    landmarkOrigin = l.el;
    el('landmarkCard').hidden = false;
    renderLandmark();
    el('landmarkNear').focus({ preventScroll: true });
    hudDirty = true;
  }
  function closeLandmark(clear) {
    el('landmarkCard').hidden = true;
    activeLandmark = null;
    hudDirty = true;
    if (clear) {
      landmarkBookmark = null;
      landmarkOrigin = null;
    }
  }

  const poseNow = () => ({
    pos: camera.position.clone(),
    target: ctr.target.clone(),
    fov: camera.fov,
    zoom: camera.zoom,
    view: state.view,
    polar: ctr.maxPolarAngle
  });
  function restorePose(pose) {
    navigation.reset();
    const d = ctr.enableDamping;
    ctr.enableDamping = false;
    ctr.update();
    ctr.enableDamping = d;
    fly = null;
    state.view = pose.view;
    syncViewMenu();
    camera.position.copy(pose.pos);
    ctr.target.copy(pose.target);
    camera.fov = pose.fov;
    camera.zoom = pose.zoom;
    camera.updateProjectionMatrix();
    ctr.maxPolarAngle = pose.polar;
    camera.lookAt(ctr.target);
    camera.updateMatrixWorld(true);
  }

  el('landmarkClose').addEventListener('click', () => {
    closeLandmark(false);
    if (landmarkOrigin?.hidden) updateLabels(true);
    const focusTarget = landmarkOrigin && !landmarkOrigin.hidden ? landmarkOrigin : viewSummary;
    focusTarget.focus({ preventScroll: true });
  });
  el('landmarkNear').addEventListener('click', () => {
    if (!activeLandmark) return;
    finishCityEvent();
    toggleFilm(false);
    landmarkBookmark ??= poseNow();
    const l = activeLandmark;
    const [, w, h] = landmarkDetails(l);
    const target = new V(l.at.x, Math.max(4, h * 0.45), l.at.z);
    const offset = camera.position.clone().sub(target);
    offset.y = 0;
    if (offset.lengthSq() < 1) offset.set(-1, 0, 1);
    offset.normalize().multiplyScalar(Math.max(w * 2.0, h * 2.1, 44));
    offset.y = Math.max(18, h * 0.85);
    const pos = target.clone().add(offset);
    flyTo(pos.toArray(), target.toArray(), 44, 0.92, false);
    renderLandmark();
  });
  el('landmarkBack').addEventListener('click', () => {
    if (!landmarkBookmark) return;
    const p = landmarkBookmark;
    landmarkBookmark = null;
    restorePose(p);
    renderLandmark();
    el('landmarkNear').focus({ preventScroll: true });
  });

  // 3D raycast picking

  const ray = new T.Raycaster();
  const pointerPos = new T.Vector2();
  const hitPt = new V();
  const pickBounds = labels.map(l => {
    const [, w, h] = landmarkDetails(l);
    const { x, z } = l.at;
    return [l, new T.Box3(new V(x - w * 0.65, 0, z - w * 0.65), new V(x + w * 0.65, h + 4, z + w * 0.65))];
  });
  function pickBuilding(x,y) {
    if (state.hidden) return;
    const r = renderer.domElement.getBoundingClientRect();
    pointerPos.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);
    ray.setFromCamera(pointerPos, camera);
    let best = null;
    let bestD = Infinity;
    for (const [l, b] of pickBounds) {
      if (!ray.ray.intersectBox(b, hitPt)) continue;
      const d = hitPt.distanceToSquared(camera.position);
      if (d < bestD) { bestD = d; best = l; }
    }
    if (best) openLandmark(best);
    else closeLandmark(false);
    scheduleDraw();
  }

  // =========================================================================
  // UI HELPERS & CLOCK
  // =========================================================================
  function clockText(h) {
    const m = Math.round(((h % 24) + 24) % 24 * 60) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  }
  let lastClockStr = '';
  function syncSceneClock(h = state.clock) {
    const s = clockText(h);
    if (s !== lastClockStr) {
      lastClockStr = s;
      el('sceneClock').value = s;
      if (state.running && !state.paused) {
        el('hour').value = h;
        el('hourOut').value = s;
      }
    }
  }
  function press(id, on) {
    const node = el(id);
    if (node) node.setAttribute('aria-pressed', String(!!on));
  }
  let toastTimer = 0;
  function showToast(key) {
    const node = el('toast');
    node.textContent = t(key);
    node.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (node.hidden = true), 2600);
  }
  function rainLevel() {
    return state.weather === 'rain' ? 0.36 : state.weather === 'heavy' ? 0.78 : state.weather === 'storm' ? 1 : 0;
  }

  // =========================================================================
  // 10 NARRATIVE EVENTS (PARITY WITH SANHATTAN + PARADA MILITAR!)
  // =========================================================================
  const cityEvents = {
    parade: { duration: 44, label: 'paradeEvent' },
    concert: { duration: 36, label: 'concertEvent' },
    fondas: { duration: 36, label: 'fondasEvent' },
    festival: { duration: 36, label: 'festivalEvent' },
    rush: { duration: 32, label: 'rushEvent' },
    sunset: { duration: 30, label: 'sunsetRun' },
    eclipse: { duration: 24, label: 'eclipse' },
    quake27f: { duration: 44, label: 'quake27f' },
    quakeDay: { duration: 44, label: 'quakeDay' },
    blackout: { duration: 24, label: 'blackout' }
  };

  let activeEvent = null;
  let eventGuided = true;
  let concertLevel = 0;
  let fondasLevel = 0;
  let festivalLevel = 0;
  let blackoutAmt = 0;
  let sunCut = 0;
  let paradeAudio = { active: false, heliStrength: 0, jetStrength: 0, marchStrength: 0 };
  let quakeRespAudio = { heliStrength: 0 };

  function applyEventEnv({ hour, weather, haze, density, rainClear }) {
    if (hour !== undefined) {
      state.clock = hour;
      el('hour').value = hour;
      el('hourOut').value = clockText(hour);
      syncSceneClock(hour);
    }
    if (weather !== undefined) {
      state.weather = weather;
      syncWeatherMenu();
    }
    if (rainClear !== undefined) state.rainClear = rainClear;
    if (haze !== undefined) {
      state.haze = haze;
      el('haze').value = Math.round(haze * 100);
      el('hazeOut').value = Math.round(haze * 100) + '%';
    }
    if (density !== undefined) {
      state.density = density;
      el('density').value = Math.round(density * 100);
      el('densityOut').value = Math.round(density * 100) + '%';
    }
  }

  function renderStoryCard(key, elapsed, duration) {
    const card = el('storyCard');
    if (!card) return;
    const progress = clamp(elapsed / Math.max(0.001, duration), 0, 1);
    const beat = getStoryBeat(key, progress, getLang());
    if (!beat) { card.hidden = true; return; }
    card.hidden = false;
    const titleEl = el('storyTitle');
    const subEl = el('storySub');
    const clockEl = el('storyClock');
    const fillEl = el('storyFill');
    if (titleEl.textContent !== beat.title) titleEl.textContent = beat.title;
    if (subEl.textContent !== beat.subtitle) subEl.textContent = beat.subtitle;
    const cStr = clockText(state.clock);
    if (clockEl.value !== cStr) clockEl.value = cStr;
    fillEl.style.width = (progress * 100).toFixed(1) + '%';
  }

  let sunBookmark = null;
  const sunScreen = new V();
  const sunCamAxis = new V();
  const sunButton = el('lookSun');

  function aimAtSun() {
    const d = uniforms.sunDir.value;
    const heading = new V(d.x, 0, d.z).normalize();
    const center = new V(10, 26, 20);
    const pos = center.clone().addScaledVector(heading, -440);
    pos.y = 58;
    const target = center.clone().sub(pos).normalize().lerp(d, 0.48).normalize().multiplyScalar(420).add(pos);
    flyTo(pos.toArray(), target.toArray(), 48, 0.95, false, 0.96 * PI);
  }

  function updateSunControl() {
    if (!sunButton) return;
    if (activeEvent?.key !== 'eclipse') {
      sunButton.hidden = true;
      sunBookmark = null;
      return;
    }
    const sunUp = uniforms.sunDir.value.y > 0.015;
    sunScreen.copy(camera.position).addScaledVector(uniforms.sunDir.value, 700).project(camera);
    camera.getWorldDirection(sunCamAxis);
    const visible = sunCamAxis.dot(uniforms.sunDir.value) > 0 && Math.abs(sunScreen.x) < 0.91 && Math.abs(sunScreen.y) < 0.91;
    const key = sunBookmark ? 'eclipseBack' : 'eclipseLook';
    if (sunButton.dataset.i !== key) {
      sunButton.dataset.i = key;
      sunButton.textContent = translations[key][lang];
    }
    sunButton.hidden = !sunBookmark && (!sunUp || visible);
  }

  sunButton?.addEventListener('click', () => {
    if (sunBookmark) {
      const saved = sunBookmark;
      sunBookmark = null;
      restorePose(saved);
    } else if (activeEvent?.key === 'eclipse') {
      sunBookmark = poseNow();
      aimAtSun();
    }
    updateSunControl();
  });

  function finishCityEvent(keep = false) {
    if (!activeEvent) return;
    sunBookmark = null;
    const prev = activeEvent;
    activeEvent = null;
    concertLevel = 0;
    fondasLevel = 0;
    festivalLevel = 0;
    blackoutAmt = 0;
    sunCut = 0;
    uniforms.blackoutClock.value = -1;
    uniforms.eclipseActive.value = 0;
    uniforms.eclipseAmount.value = 0;
    state.sway = 0;
    for (const s of swayGroups) s.g.rotation.set(0, 0, 0);
    eventsScene.updateParade(false, 0, 1, reducedMotion.matches);
    eventsScene.updateQuakeResponse(false, 0, 1, reducedMotion.matches);
    paradeAudio = { active: false, heliStrength: 0, jetStrength: 0, marchStrength: 0 };
    quakeRespAudio = { heliStrength: 0 };

    if (!keep || prev.key !== 'sunset') {
      applyEventEnv({
        hour: prev.hour,
        weather: prev.weather,
        haze: prev.haze,
        density: prev.density,
        rainClear: prev.rainClear
      });
    }
    state.running = prev.running;
    press('cycle', state.running);
    if (!keep) restorePose(prev.pose);
    el('storyCard').hidden = true;
    el('stopEvent').hidden = true;
    el('lookSun').hidden = true;
    for (const b of document.querySelectorAll('[data-event]')) b.setAttribute('aria-pressed', 'false');
  }

  function beginCityEvent(key) {
    stopClimate();
    explorer?.leave();
    if (exporting || !cityEvents[key]) return;
    finishCityEvent();
    toggleFilm(false);
    closeLandmark(false);
    const guided = eventGuided;
    activeEvent = {
      key,
      guided,
      t: 0,
      cut: false,
      hour: state.clock,
      weather: state.weather,
      haze: state.haze,
      density: state.density,
      rainClear: state.rainClear,
      running: state.running,
      pose: poseNow()
    };
    state.running = false;
    press('cycle', false);

    if (key === 'parade') {
      applyEventEnv({ hour: 11.0, weather: 'clear', haze: 0.08, density: 0.52, rainClear: true });
      if (guided) flyTo([-158, 42, 224], [-8, 18, 134], 45, 1.0, false);
    } else if (key === 'concert') {
      applyEventEnv({ hour: 21.15, weather: 'clear', haze: 0.22, density: 0.86, rainClear: false });
      if (guided) gotoView('arena', reducedMotion.matches);
    } else if (key === 'fondas') {
      applyEventEnv({ hour: 20.5, weather: 'clear', haze: 0.20, density: 0.78, rainClear: false });
      if (guided) gotoView('elipse', reducedMotion.matches);
    } else if (key === 'festival') {
      applyEventEnv({ hour: 19.35, weather: 'clear', haze: 0.22, density: 0.82, rainClear: false });
      if (guided) gotoView('elipse', reducedMotion.matches);
    } else if (key === 'rush') {
      applyEventEnv({ hour: 18.5, weather: 'clear', haze: 0.30, density: 0.96, rainClear: false });
      transit.metroTrains[0].z = -155;
      transit.metroTrains[0].served = false;
      transit.metroTrains[0].dwell = 0;
      transit.metroTrains[2].z = 135;
      transit.metroTrains[2].served = false;
      transit.metroTrains[2].dwell = 0;
      if (guided) gotoView('metro', reducedMotion.matches);
    } else if (key === 'sunset') {
      applyEventEnv({ hour: 16.8, weather: 'clear', haze: 0.24, rainClear: false });
      if (guided) gotoView('park', reducedMotion.matches);
    } else if (key === 'eclipse') {
      applyEventEnv({ hour: 17.35, weather: 'clear', haze: 0.14, rainClear: false });
      applyAtmosphere(0);
      if (guided) aimAtSun();
    } else if (key === 'quake27f') {
      applyEventEnv({ hour: 3 + 34 / 60, weather: 'clear', haze: 0.18, rainClear: false });
      if (guided) gotoView('park', reducedMotion.matches);
    } else if (key === 'quakeDay') {
      applyEventEnv({ hour: 15.5, weather: 'clear', haze: 0.16, rainClear: false });
      if (guided) gotoView('park', reducedMotion.matches);
    } else if (key === 'blackout') {
      applyEventEnv({ hour: 21.3, weather: 'clear', haze: 0.22, rainClear: false });
      if (guided) gotoView('park', reducedMotion.matches);
    }

    el('stopEvent').hidden = false;
    for (const b of document.querySelectorAll('[data-event]')) b.setAttribute('aria-pressed', String(b.dataset.event === key));
    el('eventsMenu').open = false;
    el('eventsMenu').querySelector('summary').focus({ preventScroll: true });
    hudDirty = true;
    renderStoryCard(key, 0, cityEvents[key].duration);
  }

  function advanceCityEvent(dt) {
    if (!activeEvent) return;
    if (activeEvent.onBoard) {
      if (!state.paused) activeEvent.elapsed += dt;
      if (activeEvent.elapsed >= flightSeconds) {
        finishCityEvent();
        return;
      }
      // Replay just the Halcones pass at a slower pace, including the parade below.
      activeEvent.t = cityEvents.parade.duration * (.612 + .169 * activeEvent.elapsed / flightSeconds);
    } else activeEvent.t += dt;
    const { key, t, guided } = activeEvent;
    const dur = cityEvents[key].duration;
    const q = clamp(t / dur, 0, 1);

    concertLevel = key === 'concert' ? sm(0, 0.14, q) * (1 - 0.15 * sm(0.88, 1, q)) : 0;
    fondasLevel = key === 'fondas' ? sm(0, 0.12, q) : 0;
    festivalLevel = key === 'festival' ? sm(0, 0.12, q) : 0;

    if (key === 'parade') {
      paradeAudio = eventsScene.updateParade(true, t, dur, reducedMotion.matches, camera.position);
      if (guided && !activeEvent.cut && q >= 0.44) {
        activeEvent.cut = true;
        // Dramatic wide sky & Andes framing as F-16s and Halcones sweep overhead!
        flyTo([-230, 56, 255], [45, 58, 128], 50, 2.2, false, 0.85 * PI);
      }
    }

    if (key === 'sunset') {
      const h = mix(16.8, 20.1, clamp(q / 0.9, 0, 1));
      state.clock = h;
      el('hour').value = h;
      el('hourOut').value = clockText(h);
      syncSceneClock(h);
    }

    if (key === 'eclipse') {
      const edge = sm(0, 0.08, q) * (1 - sm(0.91, 1, q));
      const align = 1 - Math.abs(2 * q - 1);
      uniforms.eclipseActive.value = uniforms.sunDir.value.y > 0.015 ? edge : 0;
      uniforms.eclipseAmount.value = uniforms.sunDir.value.y > 0.015 ? sm(0.38, 0.99, align) : 0;
      sunCut = mix(-0.042, 0.042, q);
    } else {
      uniforms.eclipseActive.value = 0;
      uniforms.eclipseAmount.value = 0;
      sunCut = 0;
    }

    if (key === 'blackout') {
      uniforms.blackoutClock.value = q;
      blackoutAmt = sm(0.14, 0.38, q) * (1 - sm(0.68, 0.95, q));
    } else if (key === 'quake27f') {
      const bq = clamp((t - 3.5) / 22, 0, 0.46);
      uniforms.blackoutClock.value = bq;
      blackoutAmt = sm(0.08, 0.32, bq) * 0.65;
    } else {
      uniforms.blackoutClock.value = -1;
      blackoutAmt = 0;
    }

    if (key === 'quake27f' || key === 'quakeDay') {
      const shake = reducedMotion.matches ? 0 : sm(0.05, 0.14, q) * (1 - sm(0.36, 0.49, q)) * (0.72 + 0.28 * Math.sin(t * 2.2) ** 2);
      state.sway = shake;
      for (const { g, height, id, kind } of swayGroups) {
        if (kind === 'city') continue;
        const wide = kind === 'ejercito' || kind === 'station' ? 0.25 : 1;
        const k = shake * wide * mix(0.008, 0.018, sm(12, 55, height));
        g.rotation.x = k * Math.sin(t * 4.2 + id * 0.7);
        g.rotation.z = k * 0.85 * Math.sin(t * 3.7 + id * 1.1);
      }
      if (shake > 0.01) sun.shadow.needsUpdate = true;
      quakeRespAudio = eventsScene.updateQuakeResponse(true, t, dur, reducedMotion.matches);
      if (guided && !activeEvent.cut && t >= 17.8) {
        activeEvent.cut = true;
        flyTo([24, 24, 152], [-14, 6, 114], 54, 2.2, false);
      }
    } else if (state.sway > 0) {
      state.sway = 0;
      for (const s of swayGroups) s.g.rotation.set(0, 0, 0);
    }

    if (!activeEvent.onBoard) renderStoryCard(key, t, dur);
    if (t >= dur) finishCityEvent(key === 'sunset');
  }

  // =========================================================================
  // AUDIO
  // =========================================================================
  const parkAudio = createParkAudio({
    T,
    camera,
    state,
    getAudioState: () => {
      const tr = transit.getNearestTrain(camera.position);
      const showIntensity = Math.max(concertLevel, fondasLevel, festivalLevel);
      const showKind = concertLevel > 0.01 ? 'concert' : fondasLevel > 0.01 ? 'fondas' : festivalLevel > 0.01 ? 'festival' : '';
      return {
        nearestTrain: tr,
        coaster: world.getCoasterAudioState(),
        showIntensity,
        showKind,
        showX: showKind === 'concert' ? 58 : -14,
        showZ: showKind === 'concert' ? -66 : 138,
        blackout: blackoutAmt,
        eclipse: uniforms.eclipseAmount.value,
        heliStrength: Math.max(paradeAudio.heliStrength, quakeRespAudio.heliStrength),
        jetStrength: paradeAudio.jetStrength,
        marchStrength: paradeAudio.marchStrength
      };
    },
    rainLevel,
    clamp,
    sm,
    el,
    t,
    showToast
  });

  // =========================================================================
  // ATMOSPHERE, LIGHTING & STORM
  // =========================================================================
  const dayTop = new C('#4778a8');
  const dayLine = new C('#c3d3de');
  const evenTop = new C('#444c71');
  const evenLine = new C('#df996d');
  const nightTop = new C('#0a1220');
  const nightLine = new C('#1c2638');
  const blueTwilight = new C('#1b335c');
  const blueHorizon = new C('#496a95');
  const over = new C('#75818a');
  const warmSun = new C('#ffaa60');
  const whiteSun = new C('#fff3e4');
  const blueH = new C('#b8d7f5');
  const nightH = new C('#728db4');
  const neutralSoil = new C('#9d8f7d');
  const nightSoil = new C('#394361');
  const moonUp = new V(0, 1, 0);
  const moonAxis = new V();

  let shadowHour = -1;
  let stormFlash = 0;
  let nextStrike = 4;

  function updateStorm(simTime, dt) {
    if (state.weather !== 'storm') {
      stormFlash = Math.max(0, stormFlash - dt * 5);
      stormBolt.visible = false;
      return;
    }
    stormFlash = Math.max(0, stormFlash - dt * 3.8);
    if (simTime >= nextStrike) {
      nextStrike = simTime + 3.5 + rand() * 5.5;
      stormFlash = 1;
      const bx = mix(-180, 420, rand());
      const bz = mix(-260, 220, rand());
      for (let i = 0; i < 12; i++) {
        const f = i / 11;
        boltPts[i * 3] = bx + (rand() - 0.5) * 26 * (1 - f);
        boltPts[i * 3 + 1] = mix(360, 12, f);
        boltPts[i * 3 + 2] = bz + (rand() - 0.5) * 26 * (1 - f);
      }
      boltGeo.attributes.position.needsUpdate = true;
      stormBolt.visible = true;
      parkAudio.thunder(0.35 + rand() * 0.7);
    } else if (stormFlash < 0.3) {
      stormBolt.visible = false;
    }
  }

  let settling = false, shadowTick = 0;
  function applyAtmosphere(dt) {
    const hour = state.clock;
    const dir = state.liveSunDir || seasonalSunDirection(hour, seasonOf(state.season || 'auto'), districts.park);
    const elevation = dir[1];
    // Twilight-driven city light clock so lamps follow true seasonal sunrise/sunset.
    uniforms.cityLightClock.value = elevation > 0.08 ? 12 : (hour < 12 ? 24 - hour : hour);
    const sunKey = hour.toFixed(3) + ':' + (state.season || 'auto') + ':' + (state.liveSunDir ? 'L' : 'M');
    if (sunKey !== shadowHour) {
      uniforms.sunDir.value.set(dir[0], dir[1], dir[2]).normalize();
      sun.position.copy(sun.target.position).addScaledVector(uniforms.sunDir.value, 1020);
      shadowHour = sunKey;
      sun.shadow.needsUpdate = true;
    } else if (!state.paused && state.qualityActual >= 1 && (shadowTick += dt) > 0.25) {
      shadowTick = 0;
      sun.shadow.needsUpdate = true;
    }
    moonAxis.crossVectors(uniforms.sunDir.value, moonUp).normalize();
    uniforms.moonDir.value.copy(uniforms.sunDir.value).addScaledVector(moonAxis, sunCut).normalize();

    const lunarTime = (hour + 5.7) % 24;
    const lunarAz = 0.68 - 0.049 * lunarTime;
    uniforms.lunarDir.value.set(Math.sin(lunarAz), 0.105 + 0.135 * Math.sin((PI * lunarTime) / 12.7), Math.cos(lunarAz)).normalize();

    const ecl = uniforms.eclipseAmount.value;
    const daylight = sm(-0.20, 0.22, elevation);
    const warm = 1 - sm(0.03, 0.62, elevation);
    uniforms.night.value = 1 - sm(-0.19, 0.13, elevation);
    const wetTarget = rainLevel() ? 0.76 + 0.24 * rainLevel() : state.rainClear ? 0.66 : 0;
    uniforms.wet.value = mix(uniforms.wet.value, wetTarget, 1 - Math.exp(-dt * 4.7));
    const wantCloud = rainLevel() ? mix(0.86, 1, rainLevel()) : state.weather === 'snow' ? 0.95 : state.weather === 'cloud' ? 0.75 : state.rainClear ? 0.095 : 0.19;
    uniforms.snowfall.value = mix(uniforms.snowfall.value, state.weather === 'snow' ? 1 : 0, 1 - Math.exp(-dt * 4.1));
    uniforms.cloudiness.value = mix(uniforms.cloudiness.value, wantCloud, 1 - Math.exp(-dt * 4.5));

    settling = Math.abs(wetTarget - uniforms.wet.value) > .001 ||
      Math.abs(wantCloud - uniforms.cloudiness.value) > .001 ||
      Math.abs(Number(state.weather === 'snow') - uniforms.snowfall.value) > .001;
    const overcast = sm(0.20, 1, uniforms.cloudiness.value);
    uniforms.skyTop.value.copy(nightTop).lerp(dayTop, daylight).lerp(evenTop, warm * daylight * 0.64).lerp(over, overcast * daylight * 0.52);
    uniforms.skyLine.value.copy(nightLine).lerp(dayLine, daylight).lerp(evenLine, warm * daylight * 0.79).lerp(over, overcast * 0.33);
    const blueHour = sm(-0.28, -0.12, elevation) * (1 - sm(-0.12, 0.13, elevation)) * (1 - overcast * 0.7);
    uniforms.skyTop.value.lerp(blueTwilight, blueHour * 0.62);
    uniforms.skyLine.value.lerp(blueHorizon, blueHour * 0.39);
    uniforms.skyWarm.value.copy(warmSun).lerp(whiteSun, 1 - warm).multiplyScalar(0.92 - overcast * 0.65);

    sun.color.copy(whiteSun).lerp(warmSun, warm * 0.75).lerp(over, overcast * 0.55);
    sun.intensity = (0.34 + 3.25 * sm(-0.10, 0.24, elevation)) * (1 - 0.76 * overcast) * (1 - 0.90 * ecl);
    skyHem.color.copy(nightH).lerp(blueH, daylight * 0.94);
    skyHem.groundColor.copy(neutralSoil).lerp(nightSoil, uniforms.night.value * 0.82);
    skyHem.intensity = (1.38 + daylight * 0.49) * (1 - 0.56 * ecl) + stormFlash * 0.37;

    if (state.weather === 'storm') {
      uniforms.skyTop.value.multiplyScalar(0.68);
      uniforms.skyLine.value.multiplyScalar(0.77);
      uniforms.skyTop.value.lerp(blueH, stormFlash * 0.24);
      uniforms.skyLine.value.lerp(blueH, stormFlash * 0.15);
    } else if (state.weather === 'snow') {
      uniforms.skyTop.value.lerp(mixCol.set('#7e8fa3'), 0.34 * daylight);
      uniforms.skyLine.value.lerp(mixCol.set('#b9c6d4'), 0.42 * daylight);
    }

    scene.fog.color.copy(uniforms.skyLine.value).lerp(uniforms.skyTop.value, 0.14).multiplyScalar(1 - 0.52 * ecl);
    scene.fog.color.lerp(mixCol.set('#ffb275'), warm * daylight * .24 * (1 - overcast));
    renderer.setClearColor(scene.fog.color, 1);
    scene.fog.density = (state.rainClear ? 0.000085 : 0.000165) + 0.00038 * state.haze ** 1.35 + overcast * 0.00015 + Math.max(0, rainLevel() - 0.4) * 0.00016;
    world.lagunaWaterMat.uniforms.fogDensity.value = scene.fog.density;
    renderer.toneMappingExposure = mix(1.06, 1.24, Math.max(uniforms.night.value, ecl * 0.6));
  }

  // Keep the previous coordinates when simulation and camera are still.
  // Opacity changes are independent and still update during weather transitions.
  const rainPose = {}, snowPose = {};
  function particlePositionsChanged(prev, t, x, y, z, n, level) {
    if (prev.t === t && prev.x === x && prev.y === y && prev.z === z && prev.n === n && prev.level === level) return false;
    prev.t = t;
    prev.x = x;
    prev.y = y;
    prev.z = z;
    prev.n = n;
    prev.level = level;
    return true;
  }

  function uploadVisibleParticles(position, componentCount) {
    // The tail isn't drawn. Replace the range even if the geometry hasn't
    // rendered since the last update (for example while switching weather).
    position.clearUpdateRanges();
    if (componentCount < position.array.length) position.addUpdateRange(0, componentCount);
    position.needsUpdate = true;
  }

  function updateWeatherParticles(t, cam = camera) {
    const { x: cx, y: cy, z: cz } = cam.position;
    const level = rainLevel();
    rainFx.visible = level > 0 && uniforms.wet.value > 0.015;
    if (rainFx.visible) {
      const n = Math.min(rainN, Math.round([420, 900, 1400, 1800][state.qualityActual] * (0.45 + 0.55 * level)));
      rainMat.opacity = (0.18 + 0.24 * level) * uniforms.wet.value;
      if (particlePositionsChanged(rainPose, t, cx, cy, cz, n, level)) {
        rainGeo.setDrawRange(0, n * 2);
        const span = 165;
        const floor = Math.max(0.4, cy - 78);
        for (let i = 0; i < n; i++) {
          const [sx, sy, sz, d] = rainInfo[i];
          const k = i * 6;
          const x = cx + sx * span;
          const z = cz + sz * span;
          const y = floor + (((sy * 120 - t * (26 + 15 * d + 18 * level)) % 120) + 120) % 120;
          const len = 1.2 + d * 1.2 + level * 1.1;
          rainData[k] = x;
          rainData[k + 1] = y;
          rainData[k + 2] = z;
          rainData[k + 3] = x - 0.55 * level;
          rainData[k + 4] = y + len;
          rainData[k + 5] = z - 0.25 * level;
        }
        uploadVisibleParticles(rainGeo.attributes.position, n * 6);
      }
    }

    snowFx.visible = uniforms.snowfall.value > 0.02;
    if (snowFx.visible) {
      const n = Math.min(snowN, [350, 680, 1000, 1300][state.qualityActual]);
      snowMat.opacity = 0.72 * uniforms.snowfall.value;
      if (particlePositionsChanged(snowPose, t, cx, cy, cz, n, 0)) {
        snowGeo.setDrawRange(0, n);
        const span = 160;
        const floor = Math.max(0.5, cy - 72);
        for (let i = 0; i < n; i++) {
          const [sx, sy, sz, sp] = snowInfo[i];
          const k = i * 3;
          snowData[k] = cx + sx * span + Math.sin(t * 1.1 + i) * 1.6;
          snowData[k + 1] = floor + (((sy * 115 - t * 6.5 * sp) % 115) + 115) % 115;
          snowData[k + 2] = cz + sz * span + Math.cos(t * 0.9 + i) * 1.4;
        }
        uploadVisibleParticles(snowGeo.attributes.position, n * 3);
      }
    }
  }

  // =========================================================================
  // LABELS COLLISION & PROJECTION
  // =========================================================================
  const projection = new V();
  let labelClock = -1;
  let labelLayoutPasses = 0;
  let hudDirty = true;
  let blockedRects = [];
  const lastLabelView = new T.Matrix4();
  const lastLabelProjection = new T.Matrix4();
  let labelsWereShown = false;
  let lastSkylineLabels = null;

  function setLabelHidden(label, hidden) {
    if (label.el.hidden !== hidden) label.el.hidden = hidden;
  }

  function refreshHudRects() {
    blockedRects = [...document.querySelectorAll('.brand,.navigation,#settings,.views,#settings[open] > .inner,#landmarkCard:not([hidden])')]
      .map(n => n.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
    hudDirty = false;
  }

  function updateLabels(force = false) {
    const now = performance.now();
    if (!force && now - labelClock < 68) return;
    labelClock = now;
    const show = !explorer?.active && !activeEvent?.onBoard && state.labels && !state.hidden && !state.cin && activeEvent?.key !== 'eclipse';
    if (!show) {
      if (labelsWereShown) for (const l of labels) setLabelHidden(l, true);
      labelsWereShown = false;
      return;
    }
    // World-space label anchors are fixed. HUD changes can still affect
    // collisions, even if the view and projection matrices did not move.
    const skyline = state.view === 'skyline';
    if (labelsWereShown && skyline === lastSkylineLabels && !hudDirty &&
        lastLabelView.equals(camera.matrixWorldInverse) &&
        lastLabelProjection.equals(camera.projectionMatrix)) return;
    labelsWereShown = true;
    lastSkylineLabels = skyline;
    lastLabelView.copy(camera.matrixWorldInverse);
    lastLabelProjection.copy(camera.projectionMatrix);
    if (hudDirty) refreshHudRects();
    labelLayoutPasses++;
    const taken = [];
    const collide = (a, b) => a.left < b.right + 3 && a.right > b.left - 3 && a.top < b.bottom + 3 && a.bottom > b.top - 3;

    for (const l of labels) {
      if (skyline !== (l.preset === 'skyline')) { setLabelHidden(l, true); continue; }
      const distSq = camera.position.distanceToSquared(l.at);
      if (distSq <= 45 ** 2 || distSq >= (skyline ? 3350 ** 2 : 2100 ** 2)) {
        setLabelHidden(l, true);
        continue;
      }
      projection.copy(l.at).project(camera);
      const ons = Math.abs(projection.x) < 0.97 && Math.abs(projection.y) < 0.95 && projection.z > -1 && projection.z < 1;
      if (!ons) { setLabelHidden(l, true); continue; }
      // Only reveal a hidden node before collision checks if it needs measuring.
      // Once measured, a blocked label can remain hidden without DOM writes.
      if (l.width == null || l.height == null) {
        setLabelHidden(l, false);
        l.width = l.el.offsetWidth / 2 + 8;
        l.height = l.el.offsetHeight;
      }
      const half = l.width;
      const height = l.height;
      const sx = clamp((projection.x * 0.5 + 0.5) * innerWidth, half, innerWidth - half);
      const sy = (0.5 - projection.y * 0.5) * innerHeight;
      let chosen = null;
      for (const shift of [0, -height - 6, (-height - 6) * 2, (-height - 6) * 3, (-height - 6) * 4]) {
        const boxR = { left: sx - half, right: sx + half, top: sy + shift - height, bottom: sy + shift };
        if (boxR.top < 6 || boxR.bottom > innerHeight - 8 || taken.some(p => collide(p, boxR)) || blockedRects.some(p => collide(p, boxR))) continue;
        chosen = boxR;
        break;
      }
      setLabelHidden(l, !chosen);
      if (!chosen) continue;
      taken.push(chosen);
      const tx = Math.round(sx - half + 8);
      const ty = Math.round(chosen.bottom - height);
      const ld = Math.round(Math.min(120, 12 + sy - chosen.bottom));
      if (l._tx !== tx || l._ty !== ty) {
        l._tx = tx;
        l._ty = ty;
        l.el.style.transform = `translate3d(${tx}px,${ty}px,0)`;
      }
      if (l._ld !== ld) {
        l._ld = ld;
        l.el.style.setProperty('--leader', ld + 'px');
      }
    }
  }

  // =========================================================================
  // QUALITY, RESIZE & MAIN LOOP
  // =========================================================================
  const usableDPR = () => Math.min(devicePixelRatio || 1, mobile && state.quality === 'auto' ? 1 : 2, [0.85, 1.18, 1.65, 2][state.qualityActual]);
  function resize(repaint = false) {
    camera.aspect = innerWidth / Math.max(innerHeight, 1);
    camera.updateProjectionMatrix();
    const dpr = usableDPR();
    const wantW = Math.floor(innerWidth * dpr);
    const wantH = Math.floor(innerHeight * dpr);
    if (renderer.getPixelRatio() !== dpr || renderer.domElement.width !== wantW || renderer.domElement.height !== wantH) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(innerWidth, innerHeight, false);
      if (repaint && !exporting && !document.hidden && !contextLost) renderer.render(scene, camera);
    }
  }
  function renderQuality(q, repaint = false) {
    state.qualityActual = q;
    renderer.shadowMap.enabled = q > 0;
    sun.castShadow = q > 0;
    const r = Math.min(renderer.capabilities.maxTextureSize, q === 3 && !mobile ? 4096 : q >= 2 ? 2048 : 1024);
    if (sun.shadow.mapSize.x !== r) {
      sun.shadow.mapSize.set(r, r);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    if (q > 0) sun.shadow.needsUpdate = true;
    resize(repaint);
  }

  let rafId = 0;
  let lastTs = 0;
  let smoothMS = 19;
  let perfSec = 0;
  let reportedFPS = 60;
  let activeVehicles = 0;

  function scheduleDraw() {
    if (!rafId && !document.hidden && !contextLost) rafId = requestAnimationFrame(draw);
  }

  let activeSeconds = 0, lastChange = -8;
  ctr.addEventListener('change', scheduleDraw);
  for (const event of ['input','click','change','keydown','toggle','pointerdown'])
    document.addEventListener(event, scheduleDraw, true);
  window.addEventListener('resize', scheduleDraw);
  reducedMotion.addEventListener('change', scheduleDraw);

  function draw(timestamp) {
    rafId = 0;
    if (document.hidden || contextLost) return;
    if (exporting) return;

    const ms = lastTs ? Math.min(timestamp - lastTs, 1000) : 16;
    lastTs = timestamp;
    const dt = Math.min(ms / 1000, 0.1);
    if (!state.paused) {
      smoothMS = mix(smoothMS, ms, 0.055);
      perfSec += ms * 0.001;
      activeSeconds += ms * 0.001;
    }

    let simDt = 0;
    if (!state.paused) {
      state.real += dt;
      simDt = dt;
      const snowRate = state.weather === 'snow' ? 0.035 : rainLevel() ? -0.028 : -0.012;
      uniforms.snowCover.value = clamp(uniforms.snowCover.value + snowRate * dt, 0, 1);
      if (state.running && !activeEvent) state.clock = (state.clock + dt * 0.28) % 24;
      if (state.cin) {
        filmAt += dt;
        if (filmAt >= 8) {
          filmAt = 0;
          filmIndex = (filmIndex + 1) % route.length;
          gotoView(route[filmIndex]);
        }
      }
    }
    uniforms.sec.value = state.real;

    updateStorm(state.real, dt);
    advanceCityEvent(simDt);
    applyAtmosphere(dt);
    updateCamera(dt);
    camera.updateMatrixWorld();

    const powerLevel = 1 - 0.96 * blackoutAmt;
    const quakeHold = (activeEvent?.key === 'quake27f' || activeEvent?.key === 'quakeDay') && activeEvent.t > 2.0 && activeEvent.t < 24;
    const rushActive = activeEvent?.key === 'rush' || concertLevel > 0.2 || festivalLevel > 0.2 || activeEvent?.key === 'parade';

    world.updateLandmarks(state.real, simDt, {
      eye: camera.position,
      nightVal: uniforms.night.value,
      lightClock: uniforms.cityLightClock.value,
      powerLevel,
      concertLevel,
      fondasLevel,
      festivalLevel,
      eclipseAmt: uniforms.eclipseAmount.value,
      reducedMotion: reducedMotion.matches,
      onFirework: () => parkAudio.fireworkPop()
    });

    extraLandmarks.updateExtraLandmarks(state.real, simDt, {
      nightVal: uniforms.night.value,
      lightClock: uniforms.cityLightClock.value,
      powerLevel,
      eclipseAmt: uniforms.eclipseAmount.value,
      reducedMotion: reducedMotion.matches
    });

    transit.updateMetro(simDt, state.real, {
      rushActive,
      quakeHold,
      nightVal: uniforms.night.value,
      powerLevel,
      eclipseAmt: uniforms.eclipseAmount.value
    });

    const trafficSpeedScale = quakeHold ? 0.16 : state.weather === 'heavy' || state.weather === 'storm' ? 0.72 : 1;
    cells.update(camera);
    transit.prepare(camera,state.qualityActual);
    const trafficFactor=commute(state.clock,rushActive);
    activeVehicles = transit.updateTraffic(simDt, state.density*trafficFactor, trafficSpeedScale*(1.5-.6*trafficFactor), Math.max(uniforms.night.value, uniforms.eclipseAmount.value * 0.8), camera.position, powerLevel);
    transit.updatePedestrians(simDt, state.real, rushActive ? 1.65 : 1, camera.position);
    transit.updateLamps(uniforms.cityLightClock.value, powerLevel, uniforms.eclipseAmount.value);

    updateWeatherParticles(state.real, camera);
    parkAudio.mix();
    if (activeEvent?.key === 'eclipse' || (sunButton && !sunButton.hidden)) updateSunControl();

    const snowTrack = el('snow-status');
    const snowOut = el('snowOut');
    snowTrack.hidden = state.weather !== 'snow' && uniforms.snowCover.value < 0.005;
    if (!snowTrack.hidden) {
      const pct = Math.round(uniforms.snowCover.value * 100) + '%';
      if (snowOut.value !== pct) snowOut.value = pct;
    }

    if (perfSec > 0.8) {
      perfSec = 0;
      if (state.quality === 'auto' && !activeEvent && !fly) {
        const q = adaptiveLevel(state.qualityActual, 1000 / smoothMS, mobile, activeSeconds, activeSeconds - lastChange);
        if (q !== state.qualityActual) {
          renderQuality(q);
          lastChange = activeSeconds;
          smoothMS = 19;
        }
      }
      reportedFPS = Math.round(Math.min(240, 1000 / smoothMS));
      el('fps').textContent = `${reportedFPS} FPS`;
    }

    scenery.update(camera.position, state.qualityActual);
    world.updateGroves(camera,state.qualityActual);
    packProps(camera);
    reflectLake(renderer, camera, state.qualityActual, state.real);
    renderCabin(explorer.actor,camera,explorer.heading);
    renderer.render(scene, camera);
    updateLabels();
    syncSceneClock();
    if (!state.paused || explorer.moving || fly || (activeEvent && !activeEvent.onBoard) || settling) scheduleDraw();
    if (!rafId) lastTs = 0;
  }

  // =========================================================================
  // HUD WIRING, CONTROLS, KEYBOARD & EXPORT (PNG + GIF)
  // =========================================================================
  const viewMenu = el('viewMenu');
  const viewSummary = viewMenu.querySelector('summary');
  const sceneMenu = el('scenesMenu');
  const sceneButton = sceneMenu.querySelector('summary');
  const dockPanel = el('settings');
  const exportGear = el('exportGear');
  const dockMenus = [viewMenu, sceneMenu, el('weatherMenu'), el('eventsMenu'), dockPanel, exportGear];

  function closeOtherMenus(opened) {
    for (const m of dockMenus) if (m !== opened) m.open = false;
    hudDirty = true;
  }
  for (const m of dockMenus) {
    const summary = m.querySelector('summary');
    m.addEventListener('toggle', () => (hudDirty = true));
    summary.addEventListener('click', () => { if (!m.open) closeOtherMenus(m); });
    summary.addEventListener('keydown', e => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      const opening = !m.open;
      if (opening) closeOtherMenus(m);
      m.open = opening;
    });
  }
  document.addEventListener('pointerdown', e => {
    for (const m of dockMenus) if (m.open && !m.contains(e.target)) { m.open = false; hudDirty = true; }
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    for (const m of dockMenus) {
      if (m.open) {
        m.open = false;
        m.querySelector('summary').focus({ preventScroll: true });
        hudDirty = true;
        e.preventDefault();
        return;
      }
    }
    if (activeLandmark) { e.preventDefault(); el('landmarkClose').click(); return; }
  });

  function syncViewMenu() {
    const key = VIEW_I18N[state.view];
    const n = el('viewTitle');
    if (key) {
      n.dataset.i = key;
      n.textContent = t(key);
    }
    for (const b of viewMenu.querySelectorAll('button[data-view]')) {
      b.setAttribute('aria-pressed', String(b.dataset.view === state.view));
    }
  }
  const flightSeconds = 24;
  function selectView(key) {
    if (key === 'flight') {
      if (exporting) return;
      beginCityEvent('parade');
      Object.assign(activeEvent, { onBoard: true, guided: false, elapsed: 0 });
      fly = null;
      navigation.reset();
      state.view = key;
      syncViewMenu();
      el('storyCard').hidden = true;
      scheduleDraw();
      return;
    }
    if (!presets[key]) return;
    finishCityEvent();
    toggleFilm(false);
    gotoView(key);
  }
  for (const b of viewMenu.querySelectorAll('button[data-view]')) {
    b.addEventListener('click', () => {
      selectView(b.dataset.view);
      viewMenu.open = false;
      viewSummary.focus({ preventScroll: true });
      hudDirty = true;
    });
  }

  function syncWeatherMenu() {
    const status = el('weatherTitle');
    const key = WEATHER_I18N[state.weather];
    if (key) {
      status.dataset.i = key;
      status.textContent = t(key);
    }
    for (const b of document.querySelectorAll('[data-weather-choice]')) {
      b.setAttribute('aria-pressed', String(b.dataset.weatherChoice === state.weather));
    }
  }
  for (const b of document.querySelectorAll('[data-weather-choice]')) {
    b.addEventListener('click', () => {
      state.rainClear = false;
      state.weather = b.dataset.weatherChoice;
      syncWeatherMenu();
      el('weatherMenu').open = false;
      el('weatherMenu').querySelector('summary').focus({ preventScroll: true });
      hudDirty = true;
    });
  }

  for (const b of sceneMenu.querySelectorAll('button[data-scene]')) {
    b.addEventListener('click', () => {
      const p = SCENE_SHORTCUTS[b.dataset.scene];
      if (!p) return;
      finishCityEvent();
      toggleFilm(false);
      state.running = false;
      press('cycle', false);
      applyEventEnv(p);
      if (p.weather === 'storm') nextStrike = Math.min(nextStrike, state.real + 0.8);
      gotoView(p.view, reducedMotion.matches);
      sceneMenu.open = false;
      sceneButton.focus({ preventScroll: true });
      hudDirty = true;
      showToast(p.label);
    });
  }

  for (const b of document.querySelectorAll('[data-event]')) {
    b.addEventListener('click', () => beginCityEvent(b.dataset.event));
  }
  el('eventHere').addEventListener('click', () => {
    eventGuided = false;
    press('eventHere', true);
    press('eventGuided', false);
  });
  el('eventGuided').addEventListener('click', () => {
    eventGuided = true;
    press('eventHere', false);
    press('eventGuided', true);
  });
  el('stopEvent').addEventListener('click', () => {
    finishCityEvent();
    el('eventsMenu').querySelector('summary').focus({ preventScroll: true });
  });

  function togglePause(p) {
    state.paused = !!p;
    scheduleDraw();
    const b = el('pause');
    b.dataset.i = state.paused ? 'play' : 'pause';
    b.textContent = t(b.dataset.i);
    press('pause', state.paused);
  }
  function toggleFilm(on) {
    if(!on&&state.cin){fly=null;route=panorama;}
    state.cin = !!on;
    press('film', state.cin);
    el('filmIcon').textContent = state.cin ? 'Ⅱ' : '▶';
    const lbl = el('filmLabel');
    lbl.dataset.i = state.cin ? 'filmStop' : 'filmStart';
    lbl.textContent = t(lbl.dataset.i);
    if (state.cin) {
      finishCityEvent();
      filmAt = 0;
      filmIndex = (route.indexOf(state.view) + 1) % route.length;
      gotoView(route[filmIndex]);
    }
  }
  function setHidden(h) {
    state.hidden = !!h;
    for (const node of document.querySelectorAll('.hud')) node.hidden = state.hidden;
    el('restore').hidden = !state.hidden;
    if (state.hidden) closeLandmark(false);
    hudDirty = true;
  }

  connectDistrict('park',getLang,()=>state.season);
  const stopClimate=parkClimate({el,state,scene,applyEventEnv,scheduleDraw,press,t,blocked:()=>!!activeEvent||exporting});
  for(const b of document.querySelectorAll('[data-trip]'))b.onclick=()=>{
    const gardens=b.dataset.trip==='gardens';
    finishCityEvent();toggleFilm(false);togglePause(false);
    state.running=false;press('cycle',false);
    route=gardens?['jardin','laguna','pueblito','elipse']:['arena','metro','skyline','fantasilandia'];
    applyEventEnv({hour:gardens?19.4:21.5,weather:'clear',haze:.14});
    el('scenesMenu').open=false;toggleFilm(true);scheduleDraw();
  };
  const renderCabin=cockpit(T,scene,true);
  explorer=createExplorer({camera,ctr,sky:skies,selectView,state,translate:t,scheduleDraw,route:{path:walkingPath,driver:transit.driver}});
  el('navOrbit').addEventListener('click',()=>{if(explorer.active)selectView(state.view)});
  const navigation = installNavigation(T, camera, ctr, {
    get fly() { return fly; },
    set fly(value) { fly = value; },
    get exporting() { return exporting; },
    interrupt() { if (activeEvent?.onBoard) finishCityEvent(); fly = null; if (state.cin) toggleFilm(false); },
    invalidate() { hudDirty = true; },
    scheduleDraw, pickBuilding, reducedMotion, el, press
  });
  el('hour').addEventListener('input', e => {
    state.clock = +e.target.value;
    el('hourOut').value = clockText(state.clock);
    syncSceneClock();
  });
  el('haze').addEventListener('input', e => {
    state.haze = +e.target.value * 0.01;
    el('hazeOut').value = e.target.value + '%';
  });
  el('density').addEventListener('input', e => {
    state.density = +e.target.value * 0.01;
    el('densityOut').value = e.target.value + '%';
  });

  el('audio')?.addEventListener('click', parkAudio.toggle);
  parkAudio.setLabel();
  el('quality').addEventListener('change', e => {
    state.quality = e.target.value;
    savePrefs({ quality: state.quality });
    renderQuality(levels[state.quality] ?? (mobile ? 0 : 1), true);
  });
  el('labelsBtn').addEventListener('click', () => {
    state.labels = !state.labels;
    savePrefs({ labels: state.labels });
    press('labelsBtn', state.labels);
  });
  el('cycle').addEventListener('click', () => {
    state.running = !state.running;
    press('cycle', state.running);
  });
  el('pause').addEventListener('click', () => togglePause(!state.paused));
  el('film').addEventListener('click', () => toggleFilm(!state.cin));
  el('language').addEventListener('click', () => {
    setLang(1 - getLang());
    savePrefs({ lang: getLang() });
    tr();
    syncViewMenu();
    syncWeatherMenu();
    parkAudio.setLabel();
    if (activeLandmark) renderLandmark();
    hudDirty = true;
  });
  el('hide').addEventListener('click', () => setHidden(true));
  el('restore').addEventListener('click', () => setHidden(false));
  el('full').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { showToast('nofull'); }
  });
  el('shareLink')?.addEventListener('click', async () => {
    const url = buildShareUrl({
      season: state.season,
      view: state.view,
      clock: state.clock,
      weather: state.weather,
      haze: state.haze,
      density: state.density,
      lang: getLang()
    });
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(url);
      else {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.append(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      history.replaceState(null, '', url);
      showToast('linkCopied');
    } catch { showToast('linkError'); }
  });
  el('shot').addEventListener('click', () => {
    renderer.render(scene, camera);
    renderer.domElement.toBlob(blob => {
      if (!blob) return;
      const a = document.createElement('a');
      const u = URL.createObjectURL(blob);
      a.href = u;
      a.download = `parque-ohiggins-${clockText(state.clock).replace(':', '')}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 5000);
      showToast('captured');
    }, 'image/png');
  });

  // GIF Export
  let exporting = false;
  let stopExport = false;
  el('gif-cancel').addEventListener('click', () => (stopExport = true));
  async function exportViewGIF() {
    if (exporting) return;
    finishCityEvent();
    exporting = true;
    stopExport = false;
    const key = state.view;
    const view = presets[key] || presets.park;
    const w = 480, h = 270, N = 32, delay = 17;
    const oldDPR = renderer.getPixelRatio();
    const wasShadow = renderer.shadowMap.enabled;
    const exportCam = new T.PerspectiveCamera(view.fov, 16 / 9, 0.65, 16000);
    const eye = new V(...view.eye);
    const target = new V(...view.look);
    const offset = eye.clone().sub(target);
    const axis = new V(0, 1, 0);
    const thumb = document.createElement('canvas');
    thumb.width = w;
    thumb.height = h;
    const g = thumb.getContext('2d', { alpha: false, willReadFrequently: true });
    const statusWrap = el('gif-build');
    const status = el('gif-status');
    statusWrap.hidden = false;
    el('gif-cancel').hidden = false;
    el('gif').disabled = true;
    el('shot').disabled = true;
    status.textContent = `${t('gifRendering')} 0%`;
    let gifSession;
    let outcome = 'gifSaved';
    try {
      // Save the encoder and worker requests for users who actually export.
      const { createGifSession } = await import('../gif.js?v=65.2026.12.19.22.23');
      if (stopExport) throw new Error('cancel');
      gifSession = createGifSession(w, h, delay);
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      renderer.shadowMap.enabled = false;
      for (let i = 0; i < N; i++) {
        if (stopExport) throw new Error('cancel');
        const u = i / N;
        exportCam.position.copy(offset).applyAxisAngle(axis, Math.sin(u * TAU) * 0.035).add(target);
        exportCam.lookAt(target);
        exportCam.updateMatrixWorld();
        skies.position.copy(exportCam.position);
        const step = delay * 0.01;
        state.real += step;
        uniforms.sec.value = state.real;
        world.updateLandmarks(state.real, step, {
          eye: exportCam.position,
          nightVal: uniforms.night.value,
          lightClock: uniforms.cityLightClock.value,
          powerLevel: 1,
          concertLevel: 0,
          fondasLevel: 0,
          festivalLevel: 0,
          eclipseAmt: 0,
          reducedMotion: false
        });
        extraLandmarks.updateExtraLandmarks(state.real, step, {
          nightVal: uniforms.night.value,
          lightClock: uniforms.cityLightClock.value,
          powerLevel: 1,
          reducedMotion: false
        });
        transit.updateMetro(step, state.real, { rushActive: false, quakeHold: false, nightVal: uniforms.night.value, powerLevel: 1 });
        cells.update(exportCam);
        transit.prepare(exportCam,state.qualityActual);
        const factor=commute(state.clock,false);
        transit.updateTraffic(step, state.density*factor, 1.5-.6*factor, uniforms.night.value, exportCam.position);
        transit.updatePedestrians(step, state.real, 1, exportCam.position);
        scenery.update(exportCam.position, state.qualityActual);
        world.updateGroves(exportCam, state.qualityActual);
        reflectLake(renderer, exportCam, state.qualityActual, state.real);
        packProps(exportCam);
        renderer.render(scene, exportCam);
        g.drawImage(renderer.domElement, 0, 0, w, h);
        await gifSession.pushFrame(g.getImageData(0, 0, w, h).data, i);
        status.textContent = `${t('gifRendering')} ${Math.round(((i + 1) * 100) / N)}%`;
        await new Promise(r => setTimeout(r, 0));
      }
      const blob = await gifSession.finish();
      const objectURL = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectURL;
      link.download = `parque-ohiggins-${key}-${clockText(state.clock).replace(':', '')}.gif`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectURL), 10000);
    } catch (err) {
      gifSession?.abort();
      outcome = err.message === 'cancel' ? 'gifStopped' : 'gifError';
    } finally {
      renderer.setPixelRatio(oldDPR);
      renderer.shadowMap.enabled = wasShadow;
      resize();
      el('gif-cancel').hidden = true;
      el('gif').disabled = false;
      el('shot').disabled = false;
      statusWrap.hidden = true;
      exporting = false;
      scheduleDraw();
      lastTs = 0;
      showToast(outcome);
    }
  }
  el('gif').addEventListener('click', exportViewGIF);

  function reset() {
    finishCityEvent();
    closeLandmark(true);
    toggleFilm(false);
    togglePause(reducedMotion.matches);
    setHidden(false);
    uniforms.snowCover.value = 0;
    uniforms.snowfall.value = 0;
    state.clock = 17.75;
    state.density = 0.65;
    state.haze = 0.24;
    state.rainClear = false;
    state.weather = 'clear';
    state.running = false;
    state.labels = true;
    state.quality = 'auto';
    savePrefs({ quality: 'auto', labels: true });
    el('hour').value = state.clock;
    el('hourOut').value = clockText(state.clock);
    syncSceneClock();
    el('density').value = 65;
    el('densityOut').value = '65%';
    el('haze').value = 24;
    el('hazeOut').value = '24%';
    syncWeatherMenu();
    el('quality').value = 'auto';
    press('labelsBtn', true);
    press('cycle', false);
    renderQuality(mobile ? 0 : 1);
    gotoView('park', false);
  }
  el('reset').addEventListener('click', reset);

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (e.target.matches('input,select,button,summary,a') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape' && state.hidden) { setHidden(false); return; }
    if (e.key === ' ') { e.preventDefault(); togglePause(!state.paused); }
    if (e.key.toLowerCase() === 'h') setHidden(!state.hidden);
    if (/^[0-9]$/.test(e.key)) {
      const idx = e.key === '0' ? 9 : +e.key - 1;
      if (MENU_VIEW_KEYS[idx]) selectView(MENU_VIEW_KEYS[idx]);
    }
    if (e.key === '[' || e.key === ']') {
      const cur = MENU_VIEW_KEYS.indexOf(state.view);
      const next = (cur + (e.key === ']' ? 1 : -1) + MENU_VIEW_KEYS.length) % MENU_VIEW_KEYS.length;
      selectView(MENU_VIEW_KEYS[next]);
    }
    if (e.key.startsWith('Arrow') || e.key === '+' || e.key === '-') {
      e.preventDefault();
      fly = null;
      if (state.cin) toggleFilm(false);
      const off = camera.position.clone().sub(ctr.target);
      const s = new T.Spherical().setFromVector3(off);
      if (e.key === 'ArrowLeft') s.theta -= 0.085;
      if (e.key === 'ArrowRight') s.theta += 0.085;
      if (e.key === 'ArrowUp') s.phi -= 0.06;
      if (e.key === 'ArrowDown') s.phi += 0.06;
      if (e.key === '+') s.radius *= 0.91;
      if (e.key === '-') s.radius *= 1.1;
      s.radius = clamp(s.radius, ctr.minDistance, ctr.maxDistance);
      s.phi = clamp(s.phi, 0.07, ctr.maxPolarAngle);
      camera.position.copy(ctr.target).add(off.setFromSpherical(s));
      ctr.update();
    }
  });

  window.addEventListener('resize', () => {
    for (const l of labels) l.width = l.height = null;
    hudDirty = true;
    resize(true);
  });
  document.addEventListener('visibilitychange', () => {
    parkAudio.handleVisibility();
    lastTs = 0;
    smoothMS = 19;
    if (document.hidden) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    } else {
      scheduleDraw();
    }
  });

  // Apply persisted preferences & URL state
  const initialQuality = urlState.quality ?? savedPrefs.quality ?? 'auto';
  state.quality = initialQuality;
  el('quality').value = initialQuality;
  const initialLabels = urlState.labels ?? savedPrefs.labels ?? true;
  state.labels = initialLabels;
  press('labelsBtn', state.labels);
  if (urlState.clock !== undefined) {
    state.clock = urlState.clock;
    el('hour').value = state.clock;
    el('hourOut').value = clockText(state.clock);
    syncSceneClock();
  }
  if (urlState.weather !== undefined) state.weather = urlState.weather;
  if (urlState.haze !== undefined) {
    state.haze = urlState.haze;
    el('haze').value = Math.round(state.haze * 100);
    el('hazeOut').value = Math.round(state.haze * 100) + '%';
  }
  if (urlState.density !== undefined) {
    state.density = urlState.density;
    el('density').value = Math.round(state.density * 100);
    el('densityOut').value = Math.round(state.density * 100) + '%';
  }
  syncWeatherMenu();

  resize();
  renderQuality(levels[state.quality] ?? (mobile ? 0 : 1));
  gotoView(urlState.view === 'flight' ? 'park' : urlState.view || 'park', true);
  if (urlState.view === 'flight') selectView('flight');
  applyAtmosphere(1);
  togglePause(state.paused);
  el('fallback').hidden = true;

  if (new URLSearchParams(location.search).has('diagnostics')) {
    Object.defineProperty(window, 'sceneMetrics', {
      get: () => ({
        fps: reportedFPS, quality: state.qualityActual, paused: state.paused,
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        hour: state.clock,
        view: state.view,
        flying: !!fly,
        weather: state.weather,
        lang: getLang(),
        vehicles: activeVehicles,
        metroTrains: transit.metroTrains.map(tr => ({ dir: tr.dir, z: Math.round(tr.z), speed: Number(tr.speed.toFixed(1)), dwell: Number(tr.dwell.toFixed(1)) })),
        event: activeEvent?.key || null,
        paradeActive: eventsScene.paradeGroup.visible,
        concertLevel,
        fondasLevel,
        festivalLevel,
        eclipse: uniforms.eclipseAmount.value,
        blackout: blackoutAmt,
        sway: state.sway,
        snowCover: uniforms.snowCover.value,
        labels: labels.length,
        labelLayoutPasses,
        audio: parkAudio.diagnostics()
      })
    });
  }

  scheduleDraw();
}
