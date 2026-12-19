import { fingerPair, gestureDelta, navigationProfile, wheelTravel } from '../gestures.js?v=46.2026.12.19.13.42';

export function installNavigation(T, camera, ctr, ctx) {
  const { scheduleDraw, pickBuilding, reducedMotion, el, press } = ctx;
  const V = T.Vector3,
    clamp = T.MathUtils.clamp,
    PI = Math.PI;
  const cityPointer = new Map(),
    cityPointerPos = new T.Vector2(),
    cityRay = new T.Raycaster();
  const canvas = ctr.domElement;
  let pair = null,
    pendingTap = null;
  function touchRay(x, y) {
    const r = canvas.getBoundingClientRect();
    cityPointerPos.set(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2);
    cityRay.setFromCamera(cityPointerPos, camera);
    return cityRay.ray.direction.clone();
  }
  function cancelTap() {
    if (pendingTap) clearTimeout(pendingTap.timer);
    pendingTap = null;
  }
  function startPair() {
    pair = null;
    if (cityPointer.size !== 2 || !ctr.enabled || ctx.exporting) return;
    const [a, b] = cityPointer.values();
    if (!a.touch || !b.touch) return;
    beginNavigation();
    const start = fingerPair(a, b);
    pair = {
      start,
      tiltSpeed: navigationProfile(true, camera.position.y, ctr.getDistance(), canvas.clientHeight).tilt,
      eye: camera.position.clone(),
      ray: touchRay(start.x, start.y),
      offset: new T.Spherical().setFromVector3(camera.position.clone().sub(ctr.target)),
    };
  }
  function applyPair() {
    if (!pair?.dirty || !ctr.enabled || ctx.exporting || !manualCamera) return;
    pair.dirty = false;
    const [a, b] = cityPointer.values();
    const { start, eye, ray, offset } = pair;
    const { tilt, turn, zoom } = gestureDelta(start, fingerPair(a, b));
    // Use the pose at contact, not separate incremental transforms for each finger.
    const phi = clamp(offset.phi - tilt * pair.tiltSpeed, 0.035, 0.965 * PI);
    const range = Math.min(offset.radius, 45 + eye.y * 5);
    const travel = clamp(range * (1 - zoom), -3000, offset.radius * 0.95);
    camera.position.copy(eye).addScaledVector(ray, travel);
    camera.position.y = Math.max(1.6, camera.position.y);
    ctr.target
      .setFromSphericalCoords(clamp(offset.radius - travel, 32, 3500), phi, offset.theta + turn)
      .multiplyScalar(-1)
      .add(camera.position);
    rememberCamera();
    ctr.update();
    scheduleDraw();
  }
  // Keep the wheel ray under the cursor. Coalesce fast wheel events into
  // the previous destination so input is not lost between slow frames.
  function wheelZoom(e) {
    if (!ctr.enabled || ctx.exporting || cityPointer.size || !e.deltaY) return;
    e.preventDefault();
    selectInput(false);
    cancelTap();
    const previous = ctx.fly?.wheel ? ctx.fly : null;
    beginNavigation();
    const pos = previous?.pos.clone() ?? camera.position.clone();
    const direction = ctr.target.clone().sub(camera.position).normalize();
    const distance = previous ? previous.pos.distanceTo(previous.target) : ctr.getDistance();
    const step = wheelTravel(e.deltaY, e.deltaMode, pos.y, distance);
    pos.addScaledVector(touchRay(e.clientX, e.clientY), step);
    pos.y = Math.max(1.6, pos.y);
    const target = pos.clone().addScaledVector(direction, clamp(distance - step, 32, 3500));
    ctx.fly = {
      manualZoom: true,
      wheel: true,
      quickStart: true,
      start: camera.position.clone(),
      from: ctr.target.clone(),
      pos,
      target,
      fov: camera.fov,
      wantFov: camera.fov,
      k: 0,
      duration: reducedMotion.matches ? 0.001 : 0.16,
    };
    scheduleDraw();
  }
  function zoomToTap(x, y) {
    beginNavigation();
    const ray = touchRay(x, y),
      distance = ctr.getDistance();
    const step = Math.min(distance, 45 + camera.position.y * 5) * 0.36;
    const pos = camera.position.clone().addScaledVector(ray, step);
    pos.y = Math.max(1.6, pos.y);
    const target = pos.clone().addScaledVector(ray, Math.max(32, distance - step));
    ctx.fly = {
      manualZoom: true,
      start: camera.position.clone(),
      from: ctr.target.clone(),
      pos,
      target,
      fov: camera.fov,
      wantFov: camera.fov,
      k: 0,
      duration: reducedMotion.matches ? 0.001 : 0.32,
    };
    scheduleDraw();
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (cityPointer.size) {
      cancelTap();
      for (const p of cityPointer.values()) p.dragged = true;
    }
    const touch = e.pointerType === 'touch';
    cityPointer.set(e.pointerId, {
      touch,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      t: performance.now(),
      dragged: cityPointer.size > 0,
    });
    if (touch) canvas.setPointerCapture(e.pointerId);
    startPair();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = cityPointer.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX;
    p.y = e.clientY;
    if (Math.hypot(p.startX - p.x, p.startY - p.y) > 8) {
      p.dragged = true;
      cancelTap();
    }
    if (pair) {
      pair.dirty = true;
      scheduleDraw();
    }
  });
  function releaseContact(e) {
    if (!cityPointer.has(e.pointerId)) return;
    if (pair && e.type === 'pointerup') applyPair();
    cityPointer.delete(e.pointerId);
    startPair();
  }
  canvas.addEventListener('pointercancel', releaseContact);
  canvas.addEventListener('lostpointercapture', releaseContact);
  canvas.addEventListener('pointerup', (e) => {
    const p = cityPointer.get(e.pointerId);
    releaseContact(e);
    if (!p || p.dragged || performance.now() - p.t > 650) return;
    const { clientX: x, clientY: y } = e;
    if (ctr.enabled && !ctx.exporting) {
      const twice =
        pendingTap?.touch === p.touch && Math.hypot(x - pendingTap.x, y - pendingTap.y) < (p.touch ? 32 : 8);
      cancelTap();
      if (twice) {
        zoomToTap(x, y);
        return;
      }
      pendingTap = {
        x,
        y,
        touch: p.touch,
        timer: setTimeout(
          () => {
            pendingTap = null;
            if (!cityPointer.size && !ctx.exporting && !document.hidden) pickBuilding(x, y);
          },
          p.touch ? 310 : 245,
        ),
      };
    } else pickBuilding(x, y);
  });
  ctr.screenSpacePanning = false;
  ctr.enableZoom = false;
  ctr.mouseButtons.MIDDLE = T.MOUSE.PAN;
  canvas.addEventListener('wheel', wheelZoom, { passive: false });

  // Select by the actual pointer, independent of viewport width or GPU tier.
  const root = document.documentElement;
  function selectInput(touch) {
    const mode = touch ? 'touch' : 'mouse';
    if (root.dataset.input === mode) return;
    root.dataset.input = mode;
    cancelTap();
    ctx.invalidate();
    scheduleDraw();
  }
  selectInput(matchMedia('(pointer: coarse)').matches);
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target !== canvas) cancelTap();
      if (!cityPointer.size) selectInput(e.pointerType === 'touch');
    },
    true,
  );
  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse' && !cityPointer.size && root.dataset.input === 'touch')
        selectInput(false);
    },
    true,
  );
  // OrbitControls handles one finger and rebases it when the second lifts.
  ctr.touches.TWO = -1;
  ctr.touches.ONE = T.TOUCH.PAN;
  function navigationMode(orbit) {
    ctr.mouseButtons.LEFT = orbit ? T.MOUSE.ROTATE : T.MOUSE.PAN;
    ctr.mouseButtons.RIGHT = T.MOUSE.ROTATE;

    ctr.domElement.style.cursor = orbit ? 'grab' : 'move';
    press('navMove', !orbit);
    press('navOrbit', orbit);
  }
  navigationMode(false);
  el('navMove').addEventListener('click', () => navigationMode(false));
  el('navOrbit').addEventListener('click', () => navigationMode(true));
  let manualCamera = false;
  const lastEye = new V(),
    lastFocus = new V(),
    travel = new V();
  function rememberCamera() {
    lastEye.copy(camera.position);
    lastFocus.copy(ctr.target);
  }
  function beginNavigation() {
    ctx.interrupt();
    manualCamera = true;
    ctr.maxPolarAngle = 0.965 * PI;
    rememberCamera();
    const distance = ctr.getDistance();
    const profile = navigationProfile(
      root.dataset.input === 'touch',
      camera.position.y,
      distance,
      canvas.clientHeight,
    );
    ctr.panSpeed = profile.pan;
    ctr.dampingFactor = reducedMotion.matches ? 1 : profile.damping;
    ctr.rotateSpeed = profile.rotation;
  }
  ctr.addEventListener('start', beginNavigation);
  ctr.addEventListener('change', () => {
    if (!manualCamera || ctx.fly || ctx.exporting) return;
    const eye = camera.position,
      distance = ctr.getDistance();
    // Rotate at the eye instead of swinging the camera around a distant building.
    if (Math.abs(distance - lastEye.distanceTo(lastFocus)) < 1e-6) {
      // Preserve any simultaneous pan, including the tail of a previous gesture.
      travel.subVectors(ctr.target, lastFocus).add(lastEye).sub(eye);
      ctr.target.add(travel);
      eye.add(travel);
    }
    // Keep room for the next wheel or pinch step without changing the sightline.
    const radius = clamp(distance, 32, 3500);
    if (radius !== distance && distance > 0) ctr.target.lerpVectors(eye, ctr.target, radius / distance);
    if (eye.y < 1.6) {
      ctr.target.y += 1.6 - eye.y;
      eye.y = 1.6;
    }
    rememberCamera();
  });

  return {
    applyPair,
    rememberCamera,
    reset() {
      manualCamera = false;
      pair = null;
      cancelTap();
    },
  };
}
