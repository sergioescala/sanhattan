import {aggregate,slabs} from '../engine/paving.js?v=65.2026.12.19.22.23';
export function buildSkyAndTerrain(T, scene, uniforms) {
  const { Color: C } = T;
  const clamp = T.MathUtils.clamp;
  const mix = T.MathUtils.lerp;
  const sm = (a, b, v) => {
    const q = clamp((v - a) / (b - a), 0, 1);
    return q * q * (3 - 2 * q);
  };

  function geometry(pos, uv, index, colors) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    if (colors) g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }

  // Sky dome shader matching Sanhattan's atmospheric palette, solar eclipse corona, stars & moon
  const skyMat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    depthFunc: T.LessEqualDepth,
    fog: false,
    uniforms: {
      skyTop: uniforms.skyTop,
      skyLine: uniforms.skyLine,
      skyWarm: uniforms.skyWarm,
      sunDir: uniforms.sunDir,
      cloudiness: uniforms.cloudiness,
      sec: uniforms.sec,
      night: uniforms.night,
      lunarDir: uniforms.lunarDir,
      eclipseAmount: uniforms.eclipseAmount,
      eclipseActive: uniforms.eclipseActive,
      moonDir: uniforms.moonDir
    },
    vertexShader: `varying vec3 vPos; void main(){
      vPos=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_Position.z=gl_Position.w*.999999;
    }`,
    fragmentShader: `varying vec3 vPos;
      uniform vec3 skyTop,skyLine,skyWarm,sunDir,moonDir,lunarDir;
      uniform float sec,cloudiness,night,eclipseAmount,eclipseActive;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      float fb(vec2 p){return .55*n(p)+.25*n(p*2.04)+.13*n(p*4.23)+.065*n(p*8.53);}
      void main(){
        vec3 d=normalize(vPos);
        float h=max(0.,d.y), sd=max(0.,dot(d,sunDir));
        vec3 col=mix(skyLine,skyTop,pow(smoothstep(-.04,.76,h),.57));
        float anti=pow(max(0.,dot(d,-sunDir)),3.3);
        col+=skyWarm*(pow(sd,8.)*.42+pow(sd,35.)*.33+(.09+.15*anti)*exp(-pow((h-.09)*9.,2.)))*(1.-night);
        float cloud=0., shade=0.;
        if(h>.022){
          vec2 p=d.xz/max(.16,h+.18)*3.2+vec2(-sec*.002,-sec*.001);
          // Integrate a thin bank of cloud density along the sightline.
          for(int i=0;i<5;i++){
            float layer=float(i)*.25;
            vec2 sampleP=p*vec2(.74,1.15)*(1.-.068*layer)+layer*.12;
            float density=smoothstep(.44-cloudiness*.23,.76-cloudiness*.2,fb(sampleP)-.26*abs(layer-.48));
            float mass=(1.-cloud)*density*.58;
            shade+=mass*(1.-layer);
            cloud+=mass;
          }
          cloud*=smoothstep(.022,.22,h);
        }
        vec3 cloudTone=mix(vec3(.81,.86,.96),vec3(.95,.73,.63),anti*.32);
        col=mix(col,mix(cloudTone,skyLine,.23)*(1.13-.62*shade+.23*pow(sd,5.))*mix(1.,.29,night),cloud*(.63+.34*cloudiness));
        vec3 normalGlow=vec3(1.,.74,.41)*smoothstep(.99952,.99982,sd)*(1.-night)*(1.-.8*cloudiness)*2.;
        if(eclipseActive>0.){
          float dSun=length(d-sunDir), dMoon=length(d-moonDir), radius=.0127;
          float aa=max(.0009,.55*fwidth(dSun));
          float disk=1.-smoothstep(radius-aa,radius+aa,dSun);
          float occl=1.-smoothstep(radius*1.015-aa,radius*1.015+aa,dMoon);
          float crescent=disk*(1.-occl);
          float corona=exp(-abs(dSun-radius)*155.)*(.24+.27*pow(max(0.,sin(atan(d.x-sunDir.x,d.y-sunDir.y)*7.)),7.));
          float halo=exp(-dSun*42.);
          float twilight=pow(eclipseAmount,2.1)*smoothstep(.015,.31,h);
          vec3 eclipsedSky=mix(col*(1.-.54*eclipseAmount),vec3(.016,.029,.059),twilight*.81);
          eclipsedSky+=vec3(.62,.77,1.)*(corona*.9+halo*.18)*pow(eclipseAmount,3.);
          eclipsedSky+=vec3(.22,.084,.042)*eclipseAmount*exp(-h*22.);
          eclipsedSky=mix(eclipsedSky,vec3(.005,.008,.016),occl*pow(eclipseAmount,2.5));
          eclipsedSky+=vec3(1.,.79,.50)*crescent*(1.-.61*cloudiness)*3.6;
          col=mix(col+normalGlow,eclipsedSky,eclipseActive);
        }else{
          col+=normalGlow;
        }
        float starVis=max(night,pow(eclipseAmount,2.4)*.85);
        if(starVis>0.&&h>.05&&cloudiness<.96){
          vec2 sa=floor(vec2(atan(d.z,d.x),asin(d.y))*370.);
          float stars=step(.993,hash(sa))*.42;
          col+=vec3(.30,.39,.56)*stars*starVis*smoothstep(.05,.33,h)*(1.-cloud)*(1.-smoothstep(.13,.96,cloudiness));
        }
        float lunarDistance=length(d-lunarDir);
        float lunarAA=clamp(fwidth(lunarDistance)*.62,.0007,.004);
        float lunarVis=smoothstep(.55,.92,night)*(1.-smoothstep(.39,.91,cloudiness))*(1.-cloud*.80);
        if(lunarDistance<.075&&lunarDir.y>.025&&lunarVis>.001){
          const float lr=.0105;
          float coverage=1.-smoothstep(lr-lunarAA,lr+lunarAA,lunarDistance);
          vec3 right=normalize(cross(vec3(0.,1.,0.),lunarDir)),up=cross(lunarDir,right);
          vec2 q=vec2(dot(d,right),dot(d,up))/lr;
          vec3 normal=vec3(q,sqrt(max(0.,1.-dot(q,q))));
          float phaseLight=smoothstep(-.035,.15,dot(normal,normalize(vec3(-.54,.16,.83))));
          float maria=.72+.28*fb(q*2.75+vec2(5.,2.));
          maria-=.19*exp(-17.*dot(q-vec2(-.27,.24),q-vec2(-.27,.24)));
          maria-=.13*exp(-20.*dot(q-vec2(.27,-.21),q-vec2(.27,-.21)));
          vec3 lunarSurface=vec3(.79,.86,1.)*(.038+phaseLight*maria*1.8);
          col+=vec3(.13,.18,.29)*exp(-lunarDistance*105.)*.40*lunarVis;
          col=mix(col,lunarSurface,coverage*lunarVis);
        }
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });

  const skies = new T.Mesh(new T.SphereGeometry(12500, 40, 24), skyMat);
  skies.frustumCulled = false;
  skies.renderOrder = 1;
  scene.add(skies);

  // Material helpers: snow accumulation & subtle paving/grass surface grain
  function addSnow(mat, asphalt = false, strength = 1) {
    const before = mat.onBeforeCompile;
    const cache = mat.customProgramCacheKey();
    const mode = { value: asphalt ? 1 : 0 };
    const level = { value: strength };
    mat.onBeforeCompile = shader => {
      before.call(mat, shader);
      Object.assign(shader.uniforms, {
        poSnow: uniforms.snowCover,
        poSnowRoad: mode,
        poSnowStrength: level
      });
      shader.vertexShader = 'varying vec3 poSnowPos;varying float poSnowUp;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 snowWorld=vec4(position,1.);
        #ifdef USE_INSTANCING
        snowWorld=instanceMatrix*snowWorld;
        #endif
        poSnowPos=(modelMatrix*snowWorld).xyz;
        vec3 snowN=normal;
        #ifdef USE_INSTANCING
        snowN=mat3(instanceMatrix)*snowN;
        #endif
        poSnowUp=max(0.,normalize(mat3(modelMatrix)*snowN).y);
      `);
      shader.fragmentShader = 'varying vec3 poSnowPos;varying float poSnowUp;uniform float poSnow,poSnowRoad,poSnowStrength;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        if(poSnow>.001&&poSnowUp>.08){
          vec2 sq=poSnowPos.xz;
          float tex=.5+.21*sin(sq.x*.23+sin(sq.y*.39))+.17*sin(sq.y*.25+sq.x*.09)+.11*sin(sq.x*1.1-sq.y*.48);
          float a=clamp(poSnow*(.86+.34*tex),0.,1.);
          float slow=mix(1.,.55,poSnowRoad);
          float slush=smoothstep(.08,.48,(a-.25*tex)*slow)*poSnowUp*poSnowStrength;
          vec3 hue=mix(vec3(.52,.59,.66),vec3(.90,.94,.95),clamp(a*.84+tex*.22,0.,1.));
          diffuseColor.rgb=mix(diffuseColor.rgb,hue,slush);
        }
      `);
    };
    mat.customProgramCacheKey = () => `${cache}-po-snow-${asphalt}-${strength}`;
  }

  function addSurfaceGrain(mat, kind) {
    const old = mat.onBeforeCompile;
    const cache = mat.customProgramCacheKey();
    mat.onBeforeCompile = shader => {
      old.call(mat, shader);
      shader.uniforms.pavingKind = { value: kind };
      shader.uniforms.pavingWet = uniforms.wet;
      shader.fragmentShader = 'uniform float pavingKind,pavingWet;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 floorP=poSnowPos.xz;
        float grain=fract(sin(dot(floor(floorP*6.5),vec2(13.19,77.71)))*4783.8);
        float fine=grain*(1.-smoothstep(.04,.22,length(fwidth(floorP))));
        float broad=.53+.23*sin(floorP.x*.12+sin(floorP.y*.16))+.16*sin(floorP.y*.26+floorP.x*.21);
        ${aggregate}
        float street=(.91+.12*broad+.038*fine+.42*grit)*(1.-.15*pavingWet);
        float walk=.9+.105*broad+.09*fine;
        ${slabs}
        vec2 grove=floorP*.042;
        float patches=.5+.23*sin(grove.x*1.7+sin(grove.y*2.3))+.21*cos(grove.y*3.8+sin(grove.x*4.));
        broad=clamp(.48*broad+.68*patches+.26*(grain-.5)*(1.-smoothstep(.07,.65,length(fwidth(floorP)))),0.,1.);
        vec3 lawn=mix(vec3(.46,.68,.57),vec3(1.37,1.19,.88),broad+fine*.17);
        float worn=1.-smoothstep(.35,2.6,abs(floorP.y+12.+sin(floorP.x*.11)*.32)-5.);
        lawn=mix(lawn,vec3(1.51,1.03,.69),worn*.36*(1.-smoothstep(-36.,-8.,floorP.x)));
        diffuseColor.rgb*=mix(vec3(mix(street,walk,step(.5,pavingKind))),lawn,step(1.5,pavingKind));
      `);
    };
    mat.customProgramCacheKey = () => `${cache}-po-surface-${kind}`;
  }

  // Sanhattan-inspired architectural glass curtain-wall shader for Beauchef 851 & Ejército Bicentenario
  function makeGlassFacade(color, seed, rows, cols) {
    const m = new T.MeshStandardMaterial({ color, metalness: 0.45, roughness: 0.36 });
    m.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, {
        uNight: uniforms.night,
        uLightClock: uniforms.cityLightClock,
        blackoutClock: uniforms.blackoutClock,
        uSkyLine: uniforms.skyLine,
        uSkyTop: uniforms.skyTop,
        uRows: { value: rows },
        uCols: { value: cols },
        uSeed: { value: seed }
      });
      shader.vertexShader = 'varying vec2 vGlUV; varying vec3 vGlW;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlUV=uv; vGlW=(modelMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader = `varying vec2 vGlUV; varying vec3 vGlW;
        uniform float uNight,uLightClock,blackoutClock,uRows,uCols,uSeed;
        uniform vec3 uSkyLine,uSkyTop;
        float glHash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7))+uSeed)*43758.5453);}
        float glPow(vec2 p){
          if(blackoutClock<0.||blackoutClock>=1.)return 1.;
          float zone=clamp(floor((p.x+420.)/220.),0.,4.);
          float trip=.10+(4.-zone)*.075, back=.62+zone*.065;
          return 1.-.97*smoothstep(trip,trip+.05,blackoutClock)*(1.-smoothstep(back,back+.06,blackoutClock));
        }\n` + shader.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 cell=vGlUV*vec2(uCols,uRows); vec2 part=fract(cell); vec2 cid=floor(cell);
          float frame=step(.92,part.x)+step(.88,part.y);
          float pane=glHash(cid);
          diffuseColor.rgb*=mix(.90,1.10,pane);
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45,clamp(frame,0.,1.)*.75);
        `)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vec2 gCell=vGlUV*vec2(uCols,uRows); vec2 gPart=fract(gCell); vec2 gId=floor(gCell);
          float fr=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),2.4);
          vec3 skyRef=mix(uSkyLine,uSkyTop,.45)*fr*.34*(1.-.6*uNight);
          float litSeed=glHash(gId+vec2(3.1,7.4));
          float officeOn=step(.56,litSeed)*smoothstep(18.0+litSeed*.6,18.45+litSeed*.6,uLightClock)*glPow(vGlW.xz);
          float glassBox=step(.12,gPart.x)*step(gPart.x,.88)*step(.18,gPart.y)*step(gPart.y,.82);
          vec3 officeCol=mix(vec3(1.,.86,.62),vec3(.78,.91,1.),step(.65,glHash(gId*1.9)));
          totalEmissiveRadiance+=skyRef+officeCol*glassBox*officeOn*.72;
        `);
    };
    m.customProgramCacheKey = () => `po-glass-${color}-${seed}-${rows}-${cols}`;
    return m;
  }

  // Procedural Cordillera de los Andes (+X)
  function noise(x, y) {
    const a = Math.floor(x), b = Math.floor(y);
    const u = sm(0, 1, x - a), v = sm(0, 1, y - b);
    const h = (i, j) => {
      const r = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
      return r - Math.floor(r);
    };
    return mix(mix(h(a, b), h(a + 1, b), u), mix(h(a, b + 1), h(a + 1, b + 1), u), v);
  }

  const reliefRows = [
    { z: -6350, main: 3410, h: 835, front: 1530, f: 212, far: 4320, r: 920 },
    { z: -5100, main: 3080, h: 1010, front: 1490, f: 315, far: 4010, r: 1080 },
    { z: -4100, main: 3210, h: 1115, front: 1440, f: 350, far: 4250, r: 1240 },
    { z: -3060, main: 2760, h: 1070, front: 1460, f: 420, far: 4010, r: 1170 },
    { z: -2250, main: 2780, h: 1220, front: 1400, f: 385, far: 3850, r: 1240 },
    { z: -1420, main: 2980, h: 1105, front: 1550, f: 355, far: 4110, r: 1175 },
    { z: -510, main: 2750, h: 1055, front: 1520, f: 360, far: 3700, r: 1050 },
    { z: 420, main: 2740, h: 1190, front: 1470, f: 490, far: 3790, r: 1320 },
    { z: 1300, main: 2700, h: 1320, front: 1435, f: 455, far: 3980, r: 1400 },
    { z: 2120, main: 2450, h: 1190, front: 1250, f: 520, far: 3790, r: 1300 },
    { z: 2950, main: 2230, h: 1000, front: 1130, f: 400, far: 3400, r: 1140 },
    { z: 3780, main: 1980, h: 920, front: 1075, f: 375, far: 3250, r: 1120 },
    { z: 4660, main: 1840, h: 995, front: 1040, f: 328, far: 3070, r: 1200 },
    { z: 5550, main: 1690, h: 875, front: 950, f: 290, far: 2860, r: 1050 },
    { z: 6900, main: 1680, h: 750, front: 940, f: 245, far: 2830, r: 915 },
    { z: 8250, main: 1630, h: 680, front: 890, f: 195, far: 2690, r: 780 },
    { z: 10000, main: 1590, h: 430, front: 884, f: 145, far: 2540, r: 550 }
  ];

  function ridgeProfile(z) {
    let i = 0;
    while (i < reliefRows.length - 2 && z > reliefRows[i + 1].z) i++;
    const a = reliefRows[i], b = reliefRows[i + 1];
    const t = clamp((z - a.z) / (b.z - a.z), 0, 1);
    const aa = reliefRows[Math.max(0, i - 1)];
    const bb = reliefRows[Math.min(reliefRows.length - 1, i + 2)];
    const h = k => {
      const d = b.z - a.z;
      const m = (b[k] - aa[k]) * d / (b.z - aa.z);
      const n = (bb[k] - a[k]) * d / (bb.z - a.z);
      return (2 * t ** 3 - 3 * t * t + 1) * a[k] + (t ** 3 - 2 * t * t + t) * m + (-2 * t ** 3 + 3 * t * t) * b[k] + (t ** 3 - t * t) * n;
    };
    return [h('main'), h('h'), h('front'), h('f'), h('far'), h('r')];
  }

  const range = (x, center, left, right, shape) => Math.exp(-(Math.abs((x - center) / (x < center ? left : right)) ** shape));
  function andes(x, z, profile) {
    const broad = noise(x * 0.00083, z * 0.00117);
    const fine = noise(x * 0.0078 + 2.0, z * 0.0074);
    const warp = (broad - 0.5) * 260;
    const [main, h, front, f, far, r] = profile;
    const pleat = 1 - Math.abs(noise(x * 0.002 + fine * 0.24, z * 0.0042 + x * 0.001 + broad * 0.59) * 2 - 1);
    const flank = noise(x * 0.0033, z * 0.0056 + Math.sin(x * 0.0051) * 0.75) - 0.5;
    const crest = range(x, main + warp, 720, 1100, 1.64);
    const fore = range(x, front + warp * 0.48, 430, 680, 2.02);
    const back = range(x, far + warp * 0.43, 890, 745, 1.84);
    const ravine = (pleat ** 3 - 0.31) * 87 + (fine - 0.5) * 51 + flank * 133;
    const branch = Math.sin(z * 0.0107 + x * 0.0023 + broad * 3.9);
    const valley = Math.pow(0.5 + 0.5 * branch, 4.1);
    const rib = Math.sin(z * 0.0061 - x * 0.00185 + fine * 0.72);
    const trunk = Math.sin(z * 0.0037 + x * 0.0019 + broad * 2.4);
    const folds = 48 * rib + 55 * trunk + 23 * Math.sin(z * 0.019 + x * 0.0053 + fine * 1.6);
    const high = Math.max(0, h + ravine * 1.65 + folds * 1.34 - 216 * valley) * crest;
    const shoulder = Math.max(0, f + ravine * 0.57 + folds * 0.52 - 112 * valley) * fore;
    const distant = Math.max(0, r + ravine * 0.82 + folds * 0.63 - 146 * valley) * back;
    const wide = (Math.max(high, shoulder, distant) ** 3 + 0.30 * (high ** 3 + shoulder ** 3 + distant ** 3)) ** (1 / 3);
    const limit = sm(720, 1300, x) * (1 - sm(4850, 5550, x));
    return Math.max(0, wide * limit);
  }

  const terrainMat = new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 1 });
  terrainMat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 ridge;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ridge=position;');
    shader.fragmentShader=`varying vec3 ridge;
      float crag(vec2 p) {
        vec2 cell=floor(p), t=fract(p);
        t=t*t*(3.-2.*t);
        vec4 samples=fract(sin(dot(cell,vec2(17.47,61.21))+vec4(0.,17.47,61.21,78.68))*4731.1);
        return 2.*mix(mix(samples.x,samples.y,t.x),mix(samples.z,samples.w,t.x),t.y)-1.;
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float strata=crag(ridge.zy*vec2(.043,.077)+ridge.x*.019);
      float gully=crag(ridge.xz*vec2(.011,.023)+strata*.46);
      float snow=smoothstep(330.,520.,ridge.y+gully*58.+strata*23.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.96,1.),snow*.53);
      diffuseColor.rgb*=.87+.11*gully+.08*strata;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.46,.61),.31*smoothstep(2400.,5100.,ridge.x));`);
  };
  const nx = 100, nz = 156, x0 = 700, x1 = 5550, z0 = -6200, z1 = 9200;
  const pos = [], col = [], idx = [];
  const a = new C(), rock = new C(), white = new C('#eef0eb'), warm = new C('#8d7f73'), green = new C('#666955'), schist = new C('#6c7c8f');
  for (let j = 0; j <= nz; j++) {
    const z = mix(z0, z1, j / nz);
    const profile = ridgeProfile(z), next = ridgeProfile(z + 30);
    for (let i = 0; i <= nx; i++) {
      const x = mix(x0, x1, i / nx);
      const y = andes(x, z, profile);
      const f = noise(x * 0.013, z * 0.012);
      const dx = andes(x + 30, z, profile) - y;
      const dz = andes(x, z + 30, next) - y;
      const slope = Math.hypot(dx, dz) / 30;
      a.copy(green).lerp(warm, sm(0.22, 0.86, f) * 0.65);
      const seam = noise(x * 0.012 + f * 0.64, z * 0.032);
      const ravine = noise(x * 0.0039, z * 0.017 + x * 0.010);
      const bare = sm(0.36, 0.90, slope);
      const far = sm(2100, 4450, x);
      const grade = sm(150, 515, y);
      rock.set('#666e73').lerp(warm, 0.29 + f * 0.31).lerp(schist, far * 0.36);
      a.lerp(rock, grade).multiplyScalar(clamp(0.89 + (seam - 0.5) * 0.15 + 0.17 * ravine + bare * 0.075, 0.76, 1.14));
      const threshold = 610 + 275 * (ravine - 0.46) + 108 * (seam - 0.47) + bare * 185 + (z - 900) * 0.011;
      const melt = sm(threshold, threshold + 165, y);
      const striped = sm(0.13, 0.58, ravine + f * 0.24 - bare * 0.28);
      a.lerp(white, melt * (0.47 + 0.53 * striped) * (1 - 0.26 * bare));
      const channel = 0.5 + 0.5 * Math.sin(z * 0.0107 + x * 0.0023 + noise(x * 0.00083, z * 0.00117) * 3.9);
      a.multiplyScalar(0.95 - 0.19 * channel ** 3 + 0.085 * sm(-0.6, 0.62, -dx / 30));
      pos.push(x + 760, y * 0.57 - 0.2, z);
      col.push(a.r, a.g, a.b);
      if (i && j) {
        const q = j * (nx + 1) + i;
        idx.push(q - nx - 2, q - 1, q - nx - 1, q - 1, q, q - nx - 1);
      }
    }
  }
function mountainBands(source,nx,nz,alpine){
 const group=new T.Group(),position=source.attributes.position,point=new T.Vector3();
 const frustum=new T.Frustum(),projection=new T.Matrix4();
 const width=Math.ceil(nx/4),rows=4;
 for(let start=0;start<nx;start+=width){
  const end=Math.min(nx,start+width),stride=(end-start)*6;
  const geo=new T.BufferGeometry(),indices=new source.index.array.constructor(stride*nz),boxes=[];
  for(const [key,attribute] of Object.entries(source.attributes))geo.setAttribute(key,attribute);
  const extent=new T.Box3();
  for(let j=0;j<nz;j++){
   const offset=(j*nx+start)*6;
   indices.set(source.index.array.subarray(offset,offset+stride),j*stride);
   if(j%rows)continue;
   const box=new T.Box3();
   for(let y=j;y<=Math.min(nz,j+rows);y++)for(let x=start;x<=end;x++){
    box.expandByPoint(point.fromBufferAttribute(position,y*(nx+1)+x));
   }
   boxes.push(box);extent.union(box);
  }
  geo.setIndex(new T.BufferAttribute(indices,1));
  geo.boundingSphere=extent.getBoundingSphere(new T.Sphere());
  const band=new T.Mesh(geo,alpine);band.receiveShadow=true;group.add(band);
  band.onBeforeRender=(renderer,scene,cam)=>{
   projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
   frustum.setFromProjectionMatrix(projection);
   let first=0,last=boxes.length-1;
   while(first<=last&&!frustum.intersectsBox(boxes[first]))first++;
   while(last>=first&&!frustum.intersectsBox(boxes[last]))last--;
   const from=Math.min(first*rows,nz);
   geo.setDrawRange(from*stride,(Math.min((last+1)*rows,nz)-from)*stride);
  };
 }
 scene.add(group);
 return group;
}
  const cordillera = mountainBands(geometry(pos, null, idx, col),nx,nz,terrainMat);
  // Subtle distant Cerro San Cristóbal silhouette to the NNE (+X, -Z)
  const hillPos = [], hillCol = [], hillIdx = [];
  const hnx = 36, hnz = 36;
  for (let j = 0; j <= hnz; j++) {
    for (let i = 0; i <= hnx; i++) {
      const x = mix(180, 1400, i / hnx);
      const z = mix(-2350, -900, j / hnz);
      const edge = sm(0, 220, x - 180) * sm(0, 220, 1400 - x) * sm(0, 220, z + 2350) * sm(0, 220, -900 - z);
      const h1 = 155 * Math.exp(-((x - 760) ** 2 / (310 ** 2) + (z + 1580) ** 2 / (280 ** 2)));
      const h2 = 95 * Math.exp(-((x - 1050) ** 2 / (240 ** 2) + (z + 1350) ** 2 / (220 ** 2)));
      const y = (h1 + h2) * edge;
      const g = noise(x * 0.014, z * 0.014);
      a.set('#646b51').lerp(warm, g * 0.36).lerp(new C('#777966'), 1 - sm(1, 20, y));
      hillPos.push(x, y - 0.25, z);
      hillCol.push(a.r, a.g, a.b);
      if (i && j) {
        const q = j * (hnx + 1) + i;
        hillIdx.push(q - hnx - 2, q - 1, q - hnx - 1, q - 1, q, q - hnx - 1);
      }
    }
  }
  const sanCristobal = new T.Mesh(geometry(hillPos, null, hillIdx, hillCol), terrainMat);
  scene.add(sanCristobal);

  return { skies, cordillera, addSnow, addSurfaceGrain, makeGlassFacade, geometry };
}
