export function waterSurface(T, uniforms, pool) {
  return new T.ShaderMaterial({
    defines: pool ? { SWIM: 1 } : {},
    uniforms: { clock: uniforms.sec, night: uniforms.night, sun: uniforms.sunDir, sky: uniforms.skyLine },
    vertexShader: `
      varying vec3 wp;
      varying vec2 p;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        p=position.xy;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader: `
      varying vec3 wp;
      varying vec2 p;
      uniform float clock,night;
      uniform vec3 sun,sky;
      void main(){
        float t=clock*.79;
        vec2 ripple=sin(p.yx*vec2(3.1,4.4)+p*.83+t)+.52*sin(p*6.2-p.yx*1.74-t*1.36);
        vec3 n=normalize(vec3(.032*ripple.x,1.,.037*ripple.y));
        vec3 v=normalize(cameraPosition-wp);
        vec2 q=p+.038*ripple;
        float edge=length(q);
        float fresnel=.10+.55*pow(1.-max(0.,dot(n,v)),3.);
        float shine=pow(max(0.,dot(reflect(-sun,n),v)),112.);
        vec3 water;
        #ifdef SWIM
          float shore=min(13.-abs(q.x),25.-abs(q.y));
          water=mix(vec3(.018,.34,.52),vec3(.095,.73,.77),exp(-max(0.,shore)*.59));
          float lane=abs(mod(q.x+13.,3.25)-1.625);
          float stripe=max((1.-smoothstep(.082,.155,lane))*(1.-smoothstep(22.9,23.,abs(q.y))),
            (1.-smoothstep(.09,.17,abs(abs(q.y)-22.9)))*(1.-smoothstep(.42,.51,lane)));
          water=mix(water,vec3(.014,.09,.154),.8*stripe);
          vec2 tile=abs(fract(q*2.)-.5);
          water*=1.-.17*smoothstep(.46,.5,max(tile.x,tile.y))*(1.-smoothstep(.07,.27,length(fwidth(q))));
          vec2 caustic=sin(q*2.4+sin(q.yx*3.3+t)+t*.6);
          water+=vec3(.28,.55,.49)*pow(1.-abs(caustic.x+caustic.y)*.5,9.)*.42;
        #else
          water=mix(vec3(.012,.12,.135),vec3(.16,.31,.19),smoothstep(12.,16.5,edge));
          vec2 mirrored=wp.xz+reflect(-v,n).xz*6.;
          float canopies=sin(mirrored.x*.57)+cos(mirrored.y*.74);
          water*=.82+.24*smoothstep(-1.,1.,canopies);
          water+=.02*sin(edge*10.-t*2.+ripple.x);
        #endif
        vec3 col=mix(water*(1.-.84*night),sky,fresnel)+vec3(1.,.92,.79)*shine*(1.-night);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export function poolDeck(T, helpers, parent) {
  const { B, M, imesh } = helpers;
  const pieces = [],
    dividers = [];
  for (let i = 0; i < 8; i++) {
    const x = -16 + (i + 0.5) * 3.25;
    pieces.push(
      [x, 0.51, 23.72, 0.45, 0.63, 0.52, 0, '#e9eeed'],
      [x, 0.89, 23.72, 0.84, 0.14, 0.86, 0, '#256493'],
    );
    if (!i) continue;
    for (let j = 0; j < 50; j++)
      dividers.push([
        x - 1.625,
        0.31,
        j - 26.5,
        0.073,
        0.073,
        0.49,
        0,
        j < 5 || j >= 45 ? '#dc3b30' : j % 2 ? '#f5f3dc' : i === 4 ? '#efb627' : '#3173c7',
      ]);
  }
  for (const s of [-1, 1]) {
    pieces.push(
      [-3 + s * 13.23, 0.29, -2, 0.46, 0.19, 51, 0, '#f0e7d6'],
      [-3, 0.29, -2 + s * 25.24, 26, 0.19, 0.46, 0, '#efebdc'],
    );
    if (s === 1)
      for (let k = 0; k < 5; k++) {
        const z = -21 + k * 9;
        pieces.push(
          [14.43, 2.26, z, 0.21, 2.86, 7.6, 0, '#295474'],
          [14, 3.93, z, 1.24, 0.21, 8.2, 0, '#f7f3de'],
        );
      }
  }
  imesh(B, M('#fff'), pieces, { parent, shadow: true });
  imesh(new T.CylinderGeometry(1, 1, 2, 6, 1, true).rotateX(Math.PI / 2), M('#fff'), dividers, { parent });
  const handrail = M('#c6d7dc', { metalness: 0.5 });
  const path = new T.CatmullRomCurve3(
    [
      [-0.45, -0.27],
      [-0.45, 0.74],
      [0, 1.1],
      [0.58, 0.82],
      [0.58, 0.21],
    ].map(([x, y]) => new T.Vector3(x, y, 0)),
  );
  const rail = new T.TubeGeometry(path, 12, 0.061, 6);
  imesh(
    rail,
    handrail,
    [-20, -19, 14, 15].map((z) => [10, 0, z, 1, 1, 1, 0]),
    { parent },
  );
}

export function gardenDetail(T, helpers, parent) {
  const { M, imesh, B, icoLite } = helpers;
  const stones = [],
    blooms = [],
    screens = [],
    rails = [];
  for (let i = 0; i < 96; i++) {
    const a = (i * Math.PI) / 48,
      r = 16.76 + 0.32 * Math.sin(i * 13);
    if (Math.abs(Math.sin(a)) < 0.13) continue;
    stones.push([
      r * Math.cos(a),
      0.24,
      r * Math.sin(a),
      0.81,
      0.4 + 0.21 * Math.cos(i),
      0.99,
      -a,
      i % 2 ? '#7f826d' : '#787367',
    ]);
    if (i % 3 === 0) {
      const x = (r - 2) * Math.cos(a),
        z = (r - 2) * Math.sin(a);
      blooms.push(
        [x, 0.231, z, 0.58, 0.041, 0.51, a, '#52803c'],
        [x, 0.39, z, 0.23, 0.17, 0.23, a, '#f0a2ac'],
      );
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 4;
    const at = (d, y, w, h, r, col) => [
      Math.cos(a) * r - Math.sin(a) * d,
      y,
      Math.sin(a) * r + Math.cos(a) * d,
      w,
      h,
      0.09,
      Math.PI / 2 - a,
      col,
    ];
    screens.push(at(0, 2.57, 2.48, 3.57, 3.38, '#6d3528'));
    for (let j = -3; j <= 3; j++) screens.push(at(j * 0.335, 2.55, 0.053, 3.52, 3.47, '#d9a855'));
    for (let j = 0; j < 5; j++) screens.push(at(0, 1.3 + j * 0.62, 2.46, 0.057, 3.51, '#edbb70'));
    blooms.push([5.8 * Math.cos(a), 4.27, 5.8 * Math.sin(a), 0.32, 0.53, 0.32, a, '#e14327']);
    const f = (i + 0.5) / 8;
    for (const side of [-1, 1])
      rails.push([
        7 + 11.2 * f,
        1.63 + 1.9 * Math.sin(f * Math.PI),
        side * 1.4,
        1.58,
        0.13,
        0.14,
        0,
        '#b82a1c',
        0.5 * Math.cos(f * Math.PI),
      ]);
  }
  const white = M('#fff');
  imesh(icoLite, white, stones, { parent });
  imesh(new T.IcosahedronGeometry(1, 1), white, blooms, { parent });
  imesh(B, white, screens.concat(rails), { parent });
}
