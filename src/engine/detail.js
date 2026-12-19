// Collect small, static decoration separately from silhouettes and moving objects.
export function detailGroups(T) {
  const items = [];
  const center = new T.Vector3();
  function detail(parent, distance) {
    const group = new T.Group();
    parent.add(group);
    items.push({ group, distance });
    return group;
  }
  function update(eye, quality) {
    const scale = [0.72, 1, 1.32, 1.8][quality];
    for (const { group, distance } of items) {
      group.getWorldPosition(center);
      group.visible = eye.distanceToSquared(center) < (distance * scale) ** 2;
    }
  }
  return { detail, update };
}

// Static world-space batches keep one draw call. Copy only visible cells to
// the front of the GPU buffer when the set of cells changes.
export function cellCulling(T) {
  const groups = [],
    frustum = new T.Frustum(),
    vp = new T.Matrix4(),
    previous = new T.Matrix4();
  function register(mesh, entries, range) {
    const cells = new Map();
    entries.forEach(([x, y, z, w, h, d], i) => {
      const key = Math.floor(x / 72) + ':' + Math.floor(z / 72);
      if (!cells.has(key)) cells.set(key, { ids: [], bounds: new T.Box3(), visible: null });
      const cell = cells.get(key);
      cell.ids.push(i);
      const r = Math.max(w, h, d) * 1.35 + 1;
      cell.bounds.expandByPoint(new T.Vector3(x - r, y - r, z - r));
      cell.bounds.expandByPoint(new T.Vector3(x + r, y + r, z + r));
    });
    const data = [mesh.instanceMatrix, mesh.instanceColor]
      .filter(Boolean)
      .map((attr) => ({ attr, original: attr.array.slice() }));
    groups.push({ mesh, cells: [...cells.values()], data, range });
  }
  function update(camera) {
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (previous.equals(vp)) return;
    previous.copy(vp);
    frustum.setFromProjectionMatrix(vp);
    for (const { mesh, cells, data, range } of groups) {
      let dirty = false;
      for (const c of cells) {
        const next = frustum.intersectsBox(c.bounds) && c.bounds.distanceToPoint(camera.position) < range;
        if (c.visible !== next) dirty = true;
        c.visible = next;
      }
      if (!dirty) continue;
      for (const { attr, original } of data) {
        const size = attr.itemSize;
        let k = 0;
        for (const c of cells)
          if (c.visible)
            for (const id of c.ids) {
              for (let j = 0; j < size; j++) attr.array[k++] = original[id * size + j];
            }
        mesh.count = k / size;
        if (k) {
          attr.clearUpdateRanges();
          attr.addUpdateRange(0, k);
          attr.needsUpdate = true;
        }
      }
    }
  }
  return { register, update };
}
