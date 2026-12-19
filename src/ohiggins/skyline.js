// Compressed city distances keep the landmarks legible beyond the park without changing their order.
export const SKYLINE_TOWERS = [
  { key: 'entel', name: 'Torre Entel', x: 140, z: -650, height: 122 },
  { key: 'telefonica', name: 'Torre Telefónica', x: 685, z: -838, height: 132 },
  { key: 'costanera', name: 'Gran Torre Santiago', x: 1410, z: -1450, height: 277 }
];

export function buildSantiagoSkyline(T, scene, imesh) {
  const boxGeo = new T.BoxGeometry(1, 1, 1);
  const materials = [];
  const material = (color, options = {}) => new T.MeshStandardMaterial({ color, roughness: .72, ...options });
  const concrete = material('#aaabab');
  const darkMetal = material('#434e57', { metalness: .28 });
  const trim = material('#a9bdc8');
  const redLight = material('#632534', { emissive: '#ff3340', emissiveIntensity: 0 });
  const mounts = Object.fromEntries(SKYLINE_TOWERS.map(({ key, x, z }) => {
    const group = new T.Group();
    group.name = 'skyline-' + key;
    group.position.set(x, 0, z);
    scene.add(group);
    return [key, group];
  }));
  const box = (parent, mat, x, y, z, w, h, d) => {
    const obj = new T.Mesh(boxGeo, mat);
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    parent.add(obj);
    return obj;
  };
  const ring = (parent, mat, top, bottom, h, y) => {
    const obj = new T.Mesh(new T.CylinderGeometry(top, bottom, h, 20), mat);
    obj.position.y = y;
    parent.add(obj);
    return obj;
  };
  const canvasTexture = tex => {
    const map = new T.CanvasTexture(tex);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  };
  function glazing(cols, rows, shades) {
    const paint = (isLit) => {
      const canvas = document.createElement('canvas');
      canvas.width = 128; canvas.height = 512;
      const g = canvas.getContext('2d');
      g.fillStyle = isLit ? '#000' : '#42596b';
      g.fillRect(0, 0, 128, 512);
      const sw = 128 / cols, sh = 512 / rows;
      for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
        const seed = Math.imul((row + 1) ^ Math.imul(col + 1, 0x45d9f3b), 0x27d4eb2d);
        const n = ((seed ^ (seed >>> 15)) >>> 0) / 4294967296;
        if (isLit && (n > .28 || row === 0 || row === rows - 1)) continue;
        g.fillStyle = isLit ? n < .16 ? '#ffe3b0' : '#c7d8ed' : shades[Math.floor(n * shades.length)];
        g.fillRect(col * sw + 1, row * sh + 1, sw - 1.8, sh - 1.6);
      }
      return canvasTexture(canvas);
    };
    const glass = material('#fff', { metalness: .22, roughness: .38, map: paint(false),
      emissive: '#fff', emissiveMap: paint(true), emissiveIntensity: 0 });
    materials.push(glass);
    return glass;
  }

  const entel = mounts.entel;
  ring(entel, concrete, 6.2, 9, 77, 38.5);
  ring(entel, concrete, 11.6, 8.5, 6, 78);
  ring(entel, darkMetal, 12, 12, 4, 83);
  ring(entel, concrete, 13.8, 12.6, 3, 86.5);
  ring(entel, glazing(18, 3, ['#354e60','#5a7886','#415d71']), 12.8, 12.8, 5, 90);
  ring(entel, concrete, 10.6, 13.4, 4, 94.3);
  ring(entel, darkMetal, 1.25, 2.8, 17, 104);
  ring(entel, trim, .58, 1.2, 9, 117);
  box(entel, redLight, 0, 121.9, 0, 1.35, .9, 1.35);
  const emblem = document.createElement('canvas');
  emblem.width = 256; emblem.height = 128;
  const ink = emblem.getContext('2d');
  ink.fillStyle = '#0756c9';
  ink.fillRect(0, 0, 256, 128);
  ink.fillStyle = '#fff';
  ink.font = 'bold 124px sans-serif';
  ink.textBaseline = 'middle';
  ink.fillText('e', 61, 63);
  ink.strokeStyle = '#ff7624';
  ink.lineWidth = 13;
  ink.lineCap = 'round';
  ink.beginPath();
  ink.moveTo(151, 31);
  ink.quadraticCurveTo(184, 64, 151, 97);
  ink.stroke();
  const icon = canvasTexture(emblem);
  const sign = material('#fff', { map: icon, emissiveMap: icon, emissive: '#fff', emissiveIntensity: .15 });
  const entelSigns = [[0, 89.7, 13.05, 17, 7, 1, 0], [13.05, 89.7, 0, 17, 7, 1, Math.PI / 2],
    [0, 89.7, -13.05, 17, 7, 1, Math.PI], [-13.05, 89.7, 0, 17, 7, 1, -Math.PI / 2]];
  imesh(new T.PlaneGeometry(1, 1), sign, entelSigns, { parent: entel, shadow: false, receive: false });

  const telef = mounts.telefonica;
  // Both broad faces sit outside the structural core, including the rear facade.
  telef.rotation.y = -.29;
  const phoneGlass = glazing(13, 27, ['#467387','#385c72','#7198a6','#51798e']);
  const porcelain = material('#e2e3dd', { metalness: .13, roughness: .44 });
  const shell = [[0, 5, 0, 48, 10, 36, 0], [0, 11, 0, 41, 2, 31, 0]];
  const mullions = [];
  box(telef, phoneGlass, 0, 59, 0, 34, 94, 23);
  for (const side of [-1, 1]) {
    shell.push([side*16, 58, 0, 2.4, 94, 24.4, 0]);
    for (let floor=1; floor<27; floor++) {
      mullions.push([0,12+floor*94/27,side*11.57,30,.29,.23,0]);
    }
    for (let k=-2; k<=2; k++) mullions.push([k*5.7,59,side*11.6,.22,94,.32,0]);
    shell.push([side*17.1,58,0,.58,94,5,0]);
  }
  // Chamfered earpiece and the characteristic offset antenna.
  const profile = new T.Shape();
  profile.moveTo(-17.2,104);
  profile.lineTo(-12,113);
  profile.lineTo(17.2,113);
  profile.lineTo(17.2,104);
  profile.closePath();
  const crown = new T.Mesh(new T.ExtrudeGeometry(profile, { depth:24, bevelEnabled:false }), porcelain);
  crown.position.z=-12;
  telef.add(crown);
  for (let i=0; i<4; i++) box(telef,darkMetal,0,106+i*1.45,0,20,.85,24.3);
  shell.push([14.1,116,0,6.2,18,9,0], [14.1,127,0,4.4,5,6,0]);
  imesh(boxGeo, porcelain, shell, { parent:telef });
  imesh(boxGeo, trim, mullions, { parent:telef, shadow:false });
  box(telef,darkMetal,14.1,130,0,3.8,1.4,5);
  box(telef,redLight,14.1,131.3,0,1.2,1.3,1.2);

  const cost = mounts.costanera;
  cost.rotation.y = -.28;
  const costGlass = glazing(16, 58, ['#375c74','#63879b','#557c93','#8ca6b2']);
  box(cost, concrete, 0, 6.5, 0, 57, 13, 53);
  const taper = new T.BoxGeometry(47, 243, 44);
  const vs = taper.attributes.position;
  for (let i = 0; i < vs.count; i++) {
    const ratio = vs.getY(i) > 0 ? .71 : 1;
    vs.setXYZ(i, vs.getX(i) * ratio, vs.getY(i), vs.getZ(i) * ratio);
  }
  taper.computeVertexNormals();
  const shaft = new T.Mesh(taper, costGlass);
  shaft.position.y = 132.5;
  cost.add(shaft);
  box(cost, darkMetal, 0, 254.8, 0, 34, 2, 32);
  const crownMat = material('#94a8b8', { emissive: '#73a9c8', emissiveIntensity: 0 });
  const ribs = [];
  for (const v of [-15, -10, -5, 0, 5, 10, 15]) {
    const h = 12 + (15 - Math.abs(v)) * .51;
    for (const side of [-1, 1]) {
      ribs.push([v, 255 + h / 2, side * 15.5, .68, h, .68, 0],
        [side * 16.3, 255 + h / 2, v, .68, h, .68, 0]);
    }
  }
  imesh(boxGeo, crownMat, ribs, { parent: cost, shadow: false, receive: false });
  box(cost, trim, 0, 265, 0, 33.6, .8, 32);
  box(cost, darkMetal, 0, 271, 0, 1.1, 8, 1.1);
  box(cost, redLight, 0, 275.35, 0, 1.5, .8, 1.5);

  function update({ lightClock, powerLevel = 1, eclipseAmt = 0 }) {
    const dusk = T.MathUtils.smoothstep(lightClock, 17.8, 20.35);
    const ecl = .62 * eclipseAmt;
    const lit = Math.max(dusk, ecl) * powerLevel;
    for (const glass of materials) glass.emissiveIntensity = lit * .57;
    crownMat.emissiveIntensity = lit * .48;
    sign.emissiveIntensity = .12 + .85 * lit;
    redLight.emissiveIntensity = dusk * .85;
  }
  return { update };
}
