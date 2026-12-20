// Reflect a second camera across the lake and clip everything below the surface.
export function lakeMirror(T, scene, water, skies, locate, exclude = []) {
  const camera = new T.PerspectiveCamera(),
    target = new T.Vector3(),
    plane = new T.Plane();
  const clip = new T.Vector4(),
    q = new T.Vector4(),
    normal = new T.Vector3(0, 1, 0);
  const projection = new T.Matrix4(),
    center = new T.Vector3(),
    frustum = new T.Frustum();
  const u = water.material.uniforms;
  const buffer = new T.WebGLRenderTarget(512, 320, { type: T.HalfFloatType || T.UnsignedByteType });
  u.mirrorMap = { value: buffer.texture };
  u.mirrorVP = { value: projection };
  u.mirrorAmount = { value: 0 };
  let last = -1,
    quality = -1;
  const lastSky = new T.Color(),
    lastPose = new T.Matrix4(),
    lastProjection = new T.Matrix4();
  return (renderer, eye, level, time) => {
    eye.updateMatrixWorld();
    water.getWorldPosition(center);
    locate?.(center,eye.position);
    const distance = center.distanceTo(eye.position);
    u.mirrorAmount.value = 0;
    if (!level || distance > 245 || eye.position.y <= center.y + 0.1) return;
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    );
    if (!frustum.intersectsObject(water)) return;
    u.mirrorAmount.value = Math.min(1, (245 - distance) / 80);
    if (
      quality === level &&
      lastSky.equals(u.skyTop.value) &&
      lastPose.equals(eye.matrixWorld) &&
      lastProjection.equals(eye.projectionMatrix) &&
      Math.abs(time - last) < 0.12
    ) {
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      return;
    }
    lastSky.copy(u.skyTop.value);
    last = time;
    quality = level;
    lastPose.copy(eye.matrixWorld);
    lastProjection.copy(eye.projectionMatrix);
    const width = [0, 384, 640, 896][level];
    buffer.setSize(width, Math.max(1, Math.min(1024, Math.round(width / eye.aspect))));
    camera.copy(eye, false);
    camera.position.y = 2 * center.y - eye.position.y;
    eye.getWorldDirection(target);
    target.y *= -1;
    camera.up.set(0, -1, 0);
    camera.lookAt(target.add(camera.position));
    camera.updateMatrixWorld();
    plane.setFromNormalAndCoplanarPoint(normal, center).applyMatrix4(camera.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = camera.projectionMatrix.elements;
    q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    e[2] = clip.x;
    e[6] = clip.y;
    e[10] = clip.z + 1;
    e[14] = clip.w;
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const prev = renderer.getRenderTarget(),
      shadows = renderer.shadowMap.autoUpdate;
    const prevVis = exclude.map(o => o.visible);
    for (const o of exclude) o.visible = false;
    water.visible = false;
    renderer.shadowMap.autoUpdate = false;
    try {
      skies.position.copy(camera.position);
      renderer.setRenderTarget(buffer);
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(prev);
      skies.position.copy(eye.position);
      renderer.shadowMap.autoUpdate = shadows;
      water.visible = true;
      for (let i = 0; i < exclude.length; i++) exclude[i].visible = prevVis[i];
    }
  };
}
