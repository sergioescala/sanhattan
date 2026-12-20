// Use the same silhouette at every distance. Small crowns and forks are
// additional layers, grouped by location so distant detail stays off the GPU.
export function groves(T, scene, mat, helpers, trunks, leaves, palms, pines, clock) {
  const { imesh, M } = helpers;
  const bark = new T.CylinderGeometry(0.55, 1, 1, 6, 3, true);
  const wood = bark.attributes.position;
  for (let j = 0; j < wood.count; j++) {
    const h = wood.getY(j) + 0.5;
    const r = 1 + 0.08 * Math.cos(wood.getZ(j) * 13 + h * 3);
    wood.setX(j, wood.getX(j) * r + 0.19 * Math.sin(h * 4));
    wood.setZ(j, wood.getZ(j) * r + 0.12 * h);
  }
  bark.computeVertexNormals();
  const foliage = M('#ffffff', { vertexColors: true, roughness: 0.95 });
  scene.userData.foliage=foliage;
  foliage.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = clock;
    shader.vertexShader =
      'uniform float breeze; varying vec3 canopyP;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      canopyP=position;
      float windPhase=dot(instanceMatrix[3].xz,vec2(.12,.073))+breeze*1.6;
      transformed.z+=.024*(position.y+1.)*cos(windPhase*1.3+position.x*3.);
      transformed.x+=.049*(position.y+1.)*(sin(windPhase)+.32*sin(2.2*windPhase+position.z*4.));`,
      );
    shader.fragmentShader =
      'varying vec3 canopyP;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float crownShade=sin(canopyP.x*22.+canopyP.z*19.+4.*sin(canopyP.y*12.))*sin(canopyP.y*30.-canopyP.x*17.+2.*sin(canopyP.z*15.));
      diffuseColor.rgb*=1.+.095*crownShade*(1.-smoothstep(.025,.14,length(fwidth(canopyP))));`,
      );
  };
  function canopy(g) {
    const p = g.attributes.position,
      colors = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const variation = Math.sin(8 * x + 19 * y + 15 * z);
      const light = 0.88 + 0.43 * y + 0.12 * variation;
      p.setXYZ(i, x * (1.1 + 0.14 * variation), y + 0.11 * variation, z * (1 + 0.15 * variation));
      colors.push(light * (1 + 0.1 * y), light, light * 0.94);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    if (g.type === 'IcosahedronGeometry') {
      for (let i = 0; i < p.count; i++) {
        const v = new T.Vector3().fromBufferAttribute(p, i).normalize();
        g.attributes.normal.setXYZ(i, v.x, v.y, v.z);
      }
    } else g.computeVertexNormals();
    return g;
  }
  const distant = canopy(new T.OctahedronGeometry(1));
  const crown = canopy(new T.IcosahedronGeometry(1, 0));
  const fine = canopy(new T.IcosahedronGeometry(1, 1));
  const needle = canopy(new T.ConeGeometry(1, 1.8, 7));
  const bins = new Map();
  function bin(x, z) {
    const key = Math.floor(x / 136) + ':' + Math.floor(z / 136);
    if (!bins.has(key)) bins.set(key, { leaves: [], extras: [], forks: [] });
    return bins.get(key);
  }
  const shade = [];
  // Arch each palm frond outward from the top of the trunk.
  const blade = new T.BufferGeometry(),
    vertices = [],
    colors = [];
  for (let j = 0; j < 14; j++) {
    const a = j * 2.4,
      reach = 3.7 + 0.6 * Math.sin(j);
    const point = (u, s) => {
      const r = u * reach,
        w = 0.51 * Math.sin(u * Math.PI) * s;
      return [
        r * Math.cos(a) - w * Math.sin(a),
        Math.sin(u * 2.8) * 1.4 - u * (j % 3),
        r * Math.sin(a) + w * Math.cos(a),
      ];
    };
    for (let k = 0; k < 6; k++) {
      const u = k / 6,
        v = (k + 1) / 6;
      vertices.push(
        ...point(u, -1),
        ...point(v, -1),
        ...point(v, 1),
        ...point(u, -1),
        ...point(v, 1),
        ...point(u, 1),
      );
      for (let i = 0; i < 6; i++) colors.push(0.65 + u * 0.5, 0.72 + u * 0.45, 0.65);
    }
  }
  blade.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  blade.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  blade.computeVertexNormals();
  const palmMat = foliage.clone();
  palmMat.onBeforeCompile = foliage.onBeforeCompile;
  palmMat.customProgramCacheKey = () => 'palm-foliage-v1';
  palmMat.side = T.DoubleSide;
  imesh(
    blade,
    palmMat,
    palms.map(([x, y, z, , , , a, tint]) => [x, y - 0.6, z, 1, 1, 1, a, tint]),
  );
  const brush = [],
    grass = [];
  for (const [x, , z, r] of leaves) {
    if (Math.abs(x + 72) < 8 || Math.abs(z + 12) < 8 || Math.abs(x) > 200 || Math.abs(z) > 220) continue;
    for (let j = 0; j < 6; j++) {
      const a = x + j * 2.4,
        dx = Math.cos(a),
        dz = Math.sin(a);
      if (j < 2) brush.push([x + dx * r * 0.62, 0.48, z + dz * r * 0.62, 1.14, 0.63, 0.97, a, '#668342']);
      for (let k = 0; k < 3; k++)
        grass.push([
          x + dx * r + k * 0.16,
          0.23,
          z + dz * r,
          0.12,
          0.34 + 0.22 * dx + 0.09 * Math.sin(x + j),
          0.13,
          a,
          j % 2 ? '#8eaa51' : '#a4ac61',
          dz * 0.52,
        ]);
    }
  }
  const shrubs = imesh(crown, foliage, brush, { range: 125 });
  const blades = imesh(canopy(new T.ConeGeometry(1, 1, 3, 1, true)), foliage, grass, { range: 65 });
  for (const entry of leaves) {
    const [x, y, z, r, h, , angle, tint] = entry;
    const group = bin(x, z);
    group.leaves.push(entry);
    for (let j = 0; j < 4; j++) {
      const a = angle + j * 2.4,
        k = 0.49 + 0.12 * Math.sin(x + j);
      const dx = Math.cos(a) * r * 0.58,
        dz = Math.sin(a) * r * 0.58;
      group.extras.push([
        x + dx,
        y + h * (0.29 * Math.sin(z + j * 5) - 0.07),
        z + dz,
        k * r,
        h * k,
        k * r,
        a,
        j % 2 ? tint : new T.Color(tint).offsetHSL(0.016, 0.055, 0.043),
      ]);
      if (j < 3)
        group.forks.push([x + dx * 0.54, y - h * 0.82, z + dz * 0.54, 0.15, h * 1.1, 0.15, -a, null, -0.51]);
    }
    shade.push([x, 0.065, z, r * 1.55, r * 1.55, 1, 0]);
  }
  for (const [x, y, z, r, h, , angle, tint] of pines) {
    bin(x, z).extras.push([x, y - 0.23 * h, z, r * 0.94, h * 0.46, r * 0.94, angle, tint]);
    shade.push([x, 0.065, z, r * 1.65, r * 1.65, 1, 0]);
  }
  const plane = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const shadow = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 coord;
    void main(){coord=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 coord;
    void main(){gl_FragColor=vec4(.028,.04,.02,.51*(1.-smoothstep(0.,.49,length(coord))));}`,
  });
  imesh(
    plane,
    shadow,
    shade.map(([x, y, z, r]) => [x, y, z, r, 1, r]),
    { receive: false, range: 480 },
  );
  const stems = imesh(bark, mat.trunk, trunks, { range: 800 });
  const simpleBark = new T.CylinderGeometry(0.56, 1, 1, 5, 1, true);
  imesh(
    needle,
    foliage,
    pines.flatMap(([x, y, z, r, h, d, a, c]) =>
      [0, 1, 2].map((i) => [
        x,
        y + h * (i * 0.46 - 0.45),
        z,
        r * (1 - i * 0.19),
        h * 0.58,
        d * (1 - i * 0.19),
        a + i,
        c,
      ]),
    ),
    { shadow: true },
  );
  const groups = [];
  for (const group of bins.values()) {
    if (!group.leaves.length && !group.extras.length) continue;
    const base = group.leaves.length ? imesh(crown, foliage, group.leaves, { shadow: true }) : null;
    const extra = group.extras.length ? imesh(distant, foliage, group.extras) : null;
    const forks = group.forks.length ? imesh(bark, mat.trunk, group.forks) : null;
    const ref = base || extra;
    const bounds = ref.boundingSphere.clone();
    bounds.radius += 3;
    ref.boundingSphere.copy(bounds);
    groups.push({ base, extra, forks, bounds });
  }
  return (camera, quality) => {
    stems.geometry = camera.position.y < 39 && quality > 0 ? bark : simpleBark;
    blades.visible = quality > 0 && camera.position.y < 47;
    shrubs.visible = quality > 0 && camera.position.y < 125;
    for (const { base, extra, forks, bounds } of groups) {
      const d = bounds.distanceToPoint(camera.position);
      if (base) base.geometry = d < [0, 82, 155, 270][quality] ? fine : d > 235 ? distant : crown;
      if (extra) extra.visible = quality > 0 && d < [0, 66, 135, 275][quality];
      if (forks) forks.visible = Boolean(extra?.visible) && d < 50;
    }
  };
}
