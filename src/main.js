import {cityPlan,phase as cyclePhase,vehicleLight,pedestrianGreen,pedestrianVisible,canStart,crossPosition} from './engine/signals.js?v=65.2026.12.19.22.23';
import {adaptiveLevel} from './engine/quality.js?v=65.2026.12.19.22.23';
import {connectDistrict,seasonOf,seasons} from './engine/districts.js?v=65.2026.12.19.22.23';
import {aggregate,slabs} from './engine/paving.js?v=65.2026.12.19.22.23';
import { people } from './engine/people.js?v=65.2026.12.19.22.23';
import { dogWalks } from './engine/dogs.js?v=65.2026.12.19.22.23';
import { lakeMirror } from './engine/reflections.js?v=65.2026.12.19.22.23';
import { cellCulling } from './engine/detail.js?v=65.2026.12.19.22.23';
import { approachSpeed,connectLoop } from './engine/traffic.js?v=65.2026.12.19.22.23';
import { shopWindows, cockpit } from './street-detail.js?v=65.2026.12.19.22.23';
import { createExplorer } from './explore.js?v=65.2026.12.19.22.23';
import { defaultLook, fingerPair, gestureDelta, navigationProfile, wheelTravel } from './gestures.js?v=65.2026.12.19.22.23';
import { fetchConditions, santiagoTime } from './santiago.js?v=65.2026.12.19.22.23';
import { createTracks, tours } from './tours.js?v=65.2026.12.19.22.23';
import { LANDMARK_INFO, MENU_VIEW_KEYS, SCENE_SHORTCUTS, VIEW_I18N, WEATHER_I18N } from './config.js?v=65.2026.12.19.22.23';
import { applyTranslations, getLang, setLang, t, translations } from './i18n.js?v=65.2026.12.19.22.23';
import { buildShareUrl, loadPrefs, parseUrlState, savePrefs } from './state.js?v=65.2026.12.19.22.23';
import { createCityAudio } from './audio.js?v=65.2026.12.19.22.23';
import { createGifSession } from './gif.js?v=65.2026.12.19.22.23';
import { getStoryBeat } from './story.js?v=65.2026.12.19.22.23';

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
const {Vector3:V,Color:C}=T, PI=Math.PI, TAU=PI*2, clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp;
const sm=(a,b,v)=>{const q=clamp((v-a)/(b-a),0,1);return q*q*(3-2*q)};
function rng(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let x=Math.imul(seed^seed>>>15,1|seed);x=x+Math.imul(x^x>>>7,61|x)^x;return ((x^x>>>14)>>>0)/4294967296}}
const rand=rng(333706), dummy=new T.Object3D(), mixCol=new C();
const scene=new T.Scene();scene.fog=new T.FogExp2('#9998a6',.00039);
const camera=new T.PerspectiveCamera(43,innerWidth/innerHeight,0.65,21000);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false});}
catch(error){console.warn('WebGL:',error);blocker('webgl');return;}
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
canvasEl=renderer.domElement;
el('viewport').append(renderer.domElement);
tr();
renderer.domElement.tabIndex=0;
let contextLost=false;
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;blocker('lost');});
const ctr=new OrbitControls(camera,renderer.domElement);ctr.enableDamping=true;ctr.dampingFactor=.21;ctr.minDistance=14;ctr.maxDistance=4600;ctr.maxPolarAngle=PI*.487;
const skyHem=new T.HemisphereLight(0xc1defa,0xb09c86,2.0);scene.add(skyHem);
const sun=new T.DirectionalLight(0xffdfbb,2.65);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-560,right:560,top:490,bottom:-570,near:10,far:2300});sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.45;sun.shadow.bias=-.00028;sun.shadow.radius=2;
// Rebuild the map when sunlight or a shadow caster changes.
sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
renderer.domElement.addEventListener('webglcontextrestored',()=>{contextLost=false;el('fallback').hidden=true;sun.shadow.needsUpdate=true;lastTs=0;scheduleDraw();});
sun.target.position.set(35,0,118);scene.add(sun,sun.target);
const eclipseAmount={value:0},eclipseActive={value:0},sunCut={value:0},moonDir={value:new V(0,1,0)},snowCover={value:0}, snowfall={value:0}, night={value:0}, wet={value:0}, skyTop={value:new C()}, skyLine={value:new C()}, skyWarm={value:new C()}, sunDir={value:new V(-.7,.16,-.45).normalize()}, cloudiness={value:.15}, sec={value:0};
// The visible night Moon is an illustrative orbit, separate from the eclipse.
const lunarDir={value:new V(.69,.22,.69).normalize()};
const duskLight={value:0},cityGlow={value:0},cloudLayers={value:0};
const skyMat=new T.ShaderMaterial({
side:T.BackSide,depthWrite:false,depthFunc:T.LessEqualDepth,fog:false,
uniforms:{cityGlow,cloudLayers,duskLight,skyTop,skyLine,skyWarm,sunDir,cloudiness,sec,night,eclipseAmount,eclipseActive,moonDir,lunarDir},
vertexShader:`varying vec3 vPos; void main(){
 vPos=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 gl_Position.z=gl_Position.w*.999999;
}`,
fragmentShader:`varying vec3 vPos; uniform vec3 skyTop,skyLine,skyWarm,sunDir,moonDir,lunarDir;uniform float cityGlow,cloudLayers,duskLight,sec,cloudiness,night,eclipseAmount,eclipseActive;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float fb(vec2 p){return .55*n(p)+.25*n(p*2.04)+.13*n(p*4.23)+.065*n(p*8.53);}
 void main(){vec3 d=normalize(vPos);float h=max(0.,d.y),sd=max(0.,dot(d,sunDir));
 vec3 col=mix(skyLine,skyTop,pow(smoothstep(-.04,.76,h),.57));
 float anti=pow(max(0.,dot(d,-sunDir)),3.3);
 col+=skyWarm*(pow(sd,8.)*.42+pow(sd,35.)*.33
 +(.09+.15*anti)*exp(-pow((h-.09)*9.,2.)))*(1.-night);
 // Scattered sodium light pools above the valley and under low clouds.
 float halo=exp(-h*7.)*(.74+.26*cos(4.*d.x+2.*d.z));
 vec3 spill=vec3(.15,.064,.024)*halo*cityGlow;
 col+=spill;
 float cloud=0.,edgeLight=0.,shaft=0.;
 if(h>.022){
  vec2 p=d.xz/max(.16,h+.18)*3.2+vec2(-sec*.002,-sec*.001);
  vec2 sampleP=p*vec2(.74,1.15);
  float density=fb(sampleP);
  cloud=smoothstep(.48-cloudiness*.25,.78-cloudiness*.24,density)*smoothstep(.022,.22,h);
  float sunSample=fb(sampleP+sunDir.xz*.16);
  edgeLight=clamp(.54+3.6*(density-sunSample),.12,1.);
  // Integrate opacity through a shallow cloud deck, front to back.
  if(cloudLayers>0.){
   float opacity=0.,lit=0.;
   for(int i=0;i<8;i++){
    if(float(i)>=cloudLayers)break;
    float t=(float(i)+.5)/cloudLayers;
    vec2 at=sampleP*(.92+.17*t)+vec2(.17,-.08)*t;
    float shape=fb(at)-.35*pow(abs(t-.5),2.);
    float mass=smoothstep(.44-.24*cloudiness,.72-.19*cloudiness,shape);
    float weight=(1.-opacity)*(1.-exp(-3.4*mass/cloudLayers));
    lit+=weight*clamp(.65+3.2*(shape-sunSample)-.32*opacity,.10,1.);
    opacity+=weight;
   }
   edgeLight=mix(edgeLight,lit/max(.001,opacity),.78);
   cloud=opacity*smoothstep(.022,.19,h);
  }
  // Project gaps in the cloud deck along the solar direction.
  if(sd>.72&&sunDir.y>0.&&sunDir.y<.56&&duskLight>.01){
   vec3 radial=d-sunDir*sd;
   vec3 gap=normalize(sunDir+.23*radial/max(.025,length(radial)));
   vec2 uv=gap.xz/max(.16,gap.y+.18)*3.2+vec2(-sec*.002,-sec*.001);
   shaft=smoothstep(.68,.96,sd)*(1.-smoothstep(.32,.61,fb(uv*vec2(.74,1.15))));
   shaft*=smoothstep(.02,.14,h)*(1.-smoothstep(.28,.56,sunDir.y));
  }
 }
 vec3 cloudTone=mix(vec3(.81,.86,.96),vec3(.95,.73,.63),anti*.32);
 float lowSun=1.-smoothstep(.04,.46,sunDir.y);
 cloudTone=mix(cloudTone,vec3(1.,.52,.32),lowSun*(.3+.65*sd));
 vec3 vapor=mix(skyLine*.61,cloudTone*1.23,edgeLight*(1.-cloudiness*.48));
 vapor+=vec3(1.,.42,.13)*duskLight*edgeLight*pow(sd,5.)*.84;
 col=mix(col,mix(vapor,skyLine*.59+spill*1.55,night),cloud*(.61+.36*cloudiness));
 col+=vec3(1.,.57,.26)*shaft*duskLight*(1.-cloud)*.49;
 vec3 normalGlow=vec3(1.,.74,.41)*smoothstep(.99952,.99982,sd)*(1.-night)*(1.-.8*cloudiness)*2.;
 if(eclipseActive>0.){
  float dSun=length(d-sunDir),dMoon=length(d-moonDir),radius=.0127;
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
 if(night>0.&&h>.05&&cloudiness<.96){
  vec2 sa=floor(vec2(atan(d.z,d.x),asin(d.y))*370.);float stars=step(.993,hash(sa))*.38;
  col+=vec3(.28,.36,.53)*stars*night*smoothstep(.05,.33,h)*(1.-cloud)*(1.-smoothstep(.13,.96,cloudiness));
 }
 // A spherical illuminated side, dark maria and a subtle halo. Weather
 // attenuates the disc without letting stars shine through its dark limb.
 float lunarDistance=length(d-lunarDir);
 float lunarAA=clamp(fwidth(lunarDistance)*.62,.0007,.004);
 float lunarVis=smoothstep(.55,.92,night)*(1.-smoothstep(.39,.91,cloudiness))*(1.-cloud*.80);
 if(lunarDistance<.075 && lunarDir.y>.025 && lunarVis>.001){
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
 }`});
// Draw the sky at the far plane after opaque geometry, before transparency.
const skies=new T.Mesh(new T.SphereGeometry(12500,40,24),skyMat);skies.frustumCulled=false;skies.renderOrder=1;scene.add(skies);
const B=new T.BoxGeometry(1,1,1), cylinder=new T.CylinderGeometry(1,1,1,8), ico=new T.IcosahedronGeometry(1,1), icoLite=new T.IcosahedronGeometry(1,0);
const M=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.84,...extra});
const mat={sand:M('#999084'),soil:M('#626747'),concrete:M('#a19e95'),bright:M('#c6c1b5'),roof:M('#555f65'),struct:M('#354652',{metalness:.52,roughness:.47}),grass:M('#616b43'),grass2:M('#777b50'),roads:M('#41474c',{roughness:.85}),minor:M('#555a5d'),line:M('#dad3b6'),yellow:M('#d1a049'),trunk:M('#625044'),leaf:M('#6f794e'),metal:M('#7f8a88',{metalness:.4}),black:M('#242b2b'),glassRoof:M('#547481',{metalness:.55,roughness:.25}),signal:M('#303339'),busGlass:M('#26394b',{roughness:.4})};
function addSnow(ma,asphalt=false,strength=1){
 const before=ma.onBeforeCompile;
 const cache=ma.customProgramCacheKey(), mode={value:asphalt?1:0}, level={value:strength};
 ma.onBeforeCompile=shader=>{
  before.call(ma,shader);
  Object.assign(shader.uniforms,{sanhSnow:snowCover,sanhSnowRoad:mode,sanhSnowStrength:level});
  shader.vertexShader='varying vec3 sanhSnowPos;varying float sanhSnowUp;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec4 snowWorld=vec4(position,1.);
   #ifdef USE_INSTANCING
   snowWorld=instanceMatrix*snowWorld;
   #endif
   sanhSnowPos=(modelMatrix*snowWorld).xyz;
   vec3 snowN=normal;
   #ifdef USE_INSTANCING
   snowN=mat3(instanceMatrix)*snowN;
   #endif
   sanhSnowUp=max(0.,normalize(mat3(modelMatrix)*snowN).y);
  `);
  shader.fragmentShader='varying vec3 sanhSnowPos;varying float sanhSnowUp;uniform float sanhSnow,sanhSnowRoad,sanhSnowStrength;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(sanhSnow>.001&&sanhSnowUp>.08){
    vec2 sq=sanhSnowPos.xz;
    float tex=.5+.21*sin(sq.x*.27+sin(sq.y*.44))+.17*sin(sq.y*.27+sq.x*.09)+.11*sin(sq.x*1.35-sq.y*.52);
    float zA=-78.+30.*sin((sq.x+165.)/370.)+sq.x*.045+25.+4.*cos(sq.x/190.)+3.*sin(sq.x/80.)+28.;
    float zB=141.+.055*sq.x+11.*sin(sq.x/500.);
    float zC=264.+.09*sq.x+13.*sin((sq.x+300.)/700.);
    float verge=max(1.-smoothstep(.6,5.2,abs(abs(sq.y-zA)-14.)),max(1.-smoothstep(.5,4.5,abs(abs(sq.y-zB)-11.4)),1.-smoothstep(.6,4.7,abs(abs(sq.y-zC)-13.))));
    float ruts=1.-smoothstep(.15,1.10,min(min(abs(abs(sq.y-zA)-7.1),abs(abs(sq.y-zB)-6.0)),abs(abs(sq.y-zC)-6.7)));
    float a=clamp(sanhSnow*(.87+.34*tex),0.,1.);
    float slow=mix(1.,.44+.41*verge-.20*ruts,sanhSnowRoad);
    float slush=smoothstep(.08,.48,(a-.26*tex)*slow)*sanhSnowUp*sanhSnowStrength;
    vec3 hue=mix(vec3(.49,.57,.63),vec3(.89,.93,.94),clamp(a*.82+tex*.25,0.,1.));
    diffuseColor.rgb=mix(diffuseColor.rgb,hue,slush);
   }
  `);
 };
 ma.customProgramCacheKey=()=>cache+'-sanh-snow-'+asphalt;
}
for(const m of [mat.sand,mat.grass,mat.concrete,mat.roof,mat.bright])addSnow(m);
for(const m of [mat.roads,mat.minor])addSnow(m,true);
const rainImpact={value:0},ultraDetail={value:0};
function addSurfaceGrain(material,kind){
 const old=material.onBeforeCompile,cache=material.customProgramCacheKey();
 material.onBeforeCompile=shader=>{
  old.call(material,shader);
  if(kind===0)Object.assign(shader.uniforms,{rainTime:sec,rainAmount:rainImpact,roadSky:skyLine,roadNight:night});
  shader.uniforms.fineDetail=ultraDetail;shader.uniforms.pavingKind={value:kind};shader.uniforms.pavingWet=wet;
  shader.fragmentShader='uniform float fineDetail,pavingKind,pavingWet;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 floorP=sanhSnowPos.xz;
   float grain=fract(sin(dot(floor(floorP*7.5),vec2(13.19,77.71)))*4783.8);
   float fine=grain*(1.-smoothstep(.04,.21,length(fwidth(floorP))));
   float broad=.53+.23*sin(floorP.x*.14+sin(floorP.y*.18))+.16*sin(floorP.y*.29+floorP.x*.25);
   float seams=abs(sin(floorP.x*.27+sin(floorP.y*.59)*.14+.05*grain));
   float crack=(1.-smoothstep(.004,.027,seams))*(1.-smoothstep(.06,.23,length(fwidth(floorP))));
${aggregate}
   float street=(.98+.24*(broad-.5)+.16*fine+(.38+.14*fineDetail)*grit-.25*crack)*(1.-.23*pavingWet);
   float axis=141.+.055*floorP.x+11.*sin(floorP.x/500.);
   float lane=abs(floorP.y-axis);
   float track=abs(abs(lane-(lane<5.75?2.875:8.625))-.79);
   float wear=(1.-smoothstep(.09,.41,track))*(1.-smoothstep(11.,12.5,lane));
   float repair=abs(fract((floorP.x+.08*sin(floorP.y*3.))*.059)-.5);
   street*=1.-closeRange*(.11*wear+.21*(1.-smoothstep(.001,.005,repair)));
   street+=pavingWet*wear*.18;

   float walk=.955+.072*broad+.041*fine;
${slabs}
   vec3 lawn=mix(vec3(.78,.88,.73),vec3(1.08,1.10,.95),broad+fine*.17);
   diffuseColor.rgb*=mix(vec3(mix(street,walk,step(.5,pavingKind))),lawn,step(1.5,pavingKind));
  `);
  if(kind===0){
   shader.fragmentShader='uniform float rainTime,rainAmount,roadNight; uniform vec3 roadSky;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float rangeFade=1.-smoothstep(42.,155.,length(vViewPosition));
    float pool=0.;
    if(pavingWet>.01&&rangeFade>0.){
     float basin=broad+.115*sin(floorP.x*1.7+sin(floorP.y*1.3))+.093*cos(floorP.y*2.8+floorP.x*.45);
     pool=smoothstep(.60,.74,basin)*pavingWet*rangeFade;
     roughnessFactor=mix(roughnessFactor,.085,pool);
    }
   `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(pool>.002){
     vec2 tile=floorP*1.52;
     float seed=fract(sin(dot(floor(tile),vec2(43.9,13.7)))*5743.2);
     float phase=fract(rainTime*1.9+seed*11.);
     float ring=length(fract(tile)-.5)-phase*.48;
     float ripple=exp(-abs(ring)*63.)*(1.-phase)*rainAmount*step(.53,seed);
     vec3 ray=normalize(sanhSnowPos-cameraPosition);
     float sheen=pow(1.-abs(ray.y),3.);
     // Project the sky and a broken skyline onto shallow patches of water.
     vec2 hit=floorP+ray.xz*(3.+ripple*.55)/max(.045,abs(ray.y));
     float roof=fract(sin(dot(floor(hit*.055),vec2(16.7,71.4)))*3784.);
     float openSky=smoothstep(.02,.43,abs(ray.y)+.30-roof*.64);
     vec3 reflection=roadSky*(.17+.72*openSky);
     reflection+=vec3(1.,.56,.22)*roadNight*step(.86,roof)*.44;
     totalEmissiveRadiance+=pool*(reflection*(.27+.69*sheen)+ripple*.18);
    }
   `);
  }
 };
 material.customProgramCacheKey=()=>cache+'-sanh-pools-'+kind;
}
for(const m of [mat.roads,mat.minor])addSurfaceGrain(m,0);
addSurfaceGrain(mat.concrete,1);addSurfaceGrain(mat.grass,2);

function mesh(g,m,x=0,y=0,z=0,sx=1,sy=1,sz=1,parent=scene,shadow=false){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}
const box=(m,x,y,z,w,h,d,p=scene,s=false)=>mesh(B,m,x,y,z,w,h,d,p,s);
function imesh(geo,ma,entries,{shadow=false,receive=true}={}){const o=new T.InstancedMesh(geo,ma,entries.length);entries.forEach((k,i)=>{dummy.position.set(k[0],k[1],k[2]);dummy.scale.set(k[3],k[4],k[5]);dummy.rotation.set(0,k[6]||0,0);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);if(k[7])o.setColorAt(i,mixCol.set(k[7]));});o.castShadow=shadow;o.receiveShadow=receive;o.computeBoundingSphere();o.matrixAutoUpdate=false;scene.add(o);return o;}
function geometry(pos,uv,index,colors){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();return g;}
box(M('#777966'),0,-8,0,14400,1,14400);
const riverZ=x=>-78+30*Math.sin((x+165)/370)+x*.045;
const riverHalf=x=>25+4*Math.cos(x/190)+3*Math.sin(x/80);
const roadZ=(x,which)=>which===0?riverZ(x)+riverHalf(x)+28:which===1?141+0.055*x+11*Math.sin(x/500):264+.09*x+13*Math.sin((x+300)/700);
const roadName=['Av. Andrés Bello','Av. Vitacura','Av. Apoquindo'];
const roads=[{half:15,id:0},{half:12.5,id:1},{half:14,id:2}];
const crossing=[-570,-375,-218,11,173,298,488,658];
const bridges=[-570,-218,173,488];
const wing=(x,z)=>x+(z-120)*.055;
const streetSlope=.055;
// Interpretive southern neighborhoods. Run new collectors from the end of
// existing streets, following the same grid shear rather than painting over it.
const outerColumns=[...crossing.filter(x=>x>=-375),809,954,1065];
const outerRows=[515,627,756,864,987,1117,1249,1378,1461];
const outerLimits=[-350,1157,511,1465];
function outerUse(x,z){
 const [a,b,c,d]=outerLimits;
 if(x<a||x>b||z<c||z>d)return '';
 if(outerRows.some((row,i)=>Math.abs(z-row)<(i===0?4.05:7.45)))return 'colector de barrio';
 if(outerColumns.some(col=>Math.abs(x-wing(col,z))<7.65))return 'calle de barrio';
 return '';
}

// One corridor definition is used both to lay out buildings and to audit the roads.
const parcels=[], landBuffer=.9, alleyBuffer=10.8;
const streetLimits=(cx)=>[bridges.includes(cx)?-239:roadZ(cx,0)-7,511];
function landUseAt(x,z){
 if(z>=riverZ(x)-riverHalf(x)-6.6&&z<=riverZ(x)+riverHalf(x)+6.6)return 'river-bank';
 if(Math.abs(x)<=1454){
  for(const {half,id} of roads)if(Math.abs(z-roadZ(x,id))<half+4.8+landBuffer)return roadName[id];
 }
 for(const cx of crossing){
  if(z<streetLimits(cx)[0]-1.0||z>512)continue;
  if(Math.abs(x-wing(cx,z))<alleyBuffer)return 'crossing '+cx;
 }
 return outerUse(x,z);
}
function footprint(x,z,w,d,angle=0,tag='') {return {x,z,w,d,angle,tag,ca:Math.cos(angle),sa:Math.sin(angle),radius:Math.hypot(w,d)/2};}
function atLot(q,u,v){
 const a=Math.cos(q.angle),b=Math.sin(q.angle);
 return [q.x+u*a+v*b,q.z-u*b+v*a];
}
function insideLot(q,x,z,margin=0){
 const dx=x-q.x,dz=z-q.z;if(Math.abs(dx)>q.radius+margin||Math.abs(dz)>q.radius+margin)return false;
 const a=q.ca,b=q.sa;
 return Math.abs(dx*a-dz*b)<q.w/2+margin&&Math.abs(dx*b+dz*a)<q.d/2+margin;
}
function scanLot(q,step=3){
 const nx=Math.ceil(q.w/step),nz=Math.ceil(q.d/step);
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
  const [x,z]=atLot(q,mix(-q.w/2,q.w/2,i/nx),mix(-q.d/2,q.d/2,j/nz)), hit=landUseAt(x,z);
  if(hit)return {lot:q.tag,x,z,hit};
 }
 return null;
}
function reserve(q){
 parcels.push(q);return !scanLot(q);
}
function overlapLot(a,b,extra=.7){
 // Separating-axis test of the two rotated rectangles; broad phase first.
 if(Math.abs(a.x-b.x)>a.radius+b.radius+extra||Math.abs(a.z-b.z)>a.radius+b.radius+extra)return false;
 for(const angle of [a.angle,a.angle+PI/2,b.angle,b.angle+PI/2]){
  const edge=q=>Math.abs(Math.cos(q.angle-angle))*q.w/2+Math.abs(Math.sin(q.angle-angle))*q.d/2;
  const gap=Math.abs((a.x-b.x)*Math.cos(angle)-(a.z-b.z)*Math.sin(angle));
  if(gap>=edge(a)+edge(b)+extra)return false;
 }
 return true;
}
function planLot(tag,x,z,w,d,angle=0,shift=32){
 let attempt=footprint(x,z,w,d,angle,tag);
 const usable=q=>!scanLot(q)&&!parcels.some(p=>overlapLot(p,q));
 if(usable(attempt)){parcels.push(attempt);return attempt;}
 for(let r=4;r<=shift;r+=4)for(let n=0;n<16;n++){
  const a=n*TAU/16;
  attempt=footprint(x+r*Math.cos(a),z+r*Math.sin(a),w,d,angle,tag);
  if(usable(attempt)){parcels.push(attempt);return attempt;}
 }
 return null;
}
function verifyRegisteredLots(){
 return parcels.map(p=>scanLot(p,1.45)).filter(Boolean);
}

const cableBend=[-162,56,-113,.5], stationAnchor=[-26,12,65,0], endCable=[-1021,159,-965,39];
// Supports on each side of the deflection house are collinear in plan.
const trackPier=(a,b,f,y,ground=0)=>[mix(a[0],b[0],f),y,mix(a[2],b[2],f),ground];
const lineFrom=[stationAnchor,trackPier(stationAnchor,cableBend,.105,24.5),
 trackPier(stationAnchor,cableBend,.34,49),cableBend,
 trackPier(cableBend,endCable,.124,57),trackPier(cableBend,endCable,.22,64),
 trackPier(cableBend,endCable,.37,74),trackPier(cableBend,endCable,.53,94),
 trackPier(cableBend,endCable,.68,125,10),trackPier(cableBend,endCable,.843,151,27),endCable];
for(let i=1;i<lineFrom.length-1;i++){
 if(i===3)continue;
 const [x,,z]=lineFrom[i],lot=footprint(x,z,4.4,4.4,0,'Pilar del teleférico '+i);
 reserve(lot);
}
function terrainStrips(x0,x1,slices,y,lower,upper,ma){const pp=[],uv=[],ii=[];for(let i=0;i<=slices;i++){const x=mix(x0,x1,i/slices);pp.push(x,y,lower(x),x,y,upper(x));uv.push(x*.01,0,x*.01,1);const j=i*2;if(i)ii.push(j-2,j-1,j,j-1,j+1,j)}return mesh(geometry(pp,uv,ii),ma);}
const valleyGround=mat.sand.clone();
valleyGround.customProgramCacheKey=()=>'sanh-valley-ground';
valleyGround.onBeforeCompile=shader=>{
 const edge=new C('#777966');
 shader.uniforms.valleyEdge={value:edge};
 shader.vertexShader='varying vec2 vValley;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvValley=position.xz;');
 shader.fragmentShader='varying vec2 vValley;uniform vec3 valleyEdge;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 float fadeX=max(1.-smoothstep(-2295.,-1780.,vValley.x),smoothstep(1450.,2275.,vValley.x));
 float fadeZ=smoothstep(1230.,1477.,vValley.y);
 diffuseColor.rgb=mix(diffuseColor.rgb,valleyEdge,max(fadeX,fadeZ));
 `);
};
terrainStrips(-2300,2280,108,-.12,x=>riverZ(x)+riverHalf(x)+2,()=>1480,valleyGround);
terrainStrips(-2300,2280,108,-.12,()=>-1320,x=>riverZ(x)-riverHalf(x)-2,mat.grass);
for(const side of [-1,1]){
 const pos=[],uv=[],ix=[];
 for(let i=0;i<=120;i++){const x=mix(-2200,2200,i/120), z=riverZ(x)+side*riverHalf(x);pos.push(x,-5,z,x,.52,z+side*5.5);uv.push(i,0,i,1);let j=i*2;if(i)ix.push(j-2,j,j-1,j-1,j,j+1)}
 const mm=mat.concrete.clone();mm.side=T.DoubleSide;
 mm.customProgramCacheKey=()=>'sanh-river-bank';
 mm.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vBank;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBank=position;');
  shader.fragmentShader='varying vec3 vBank;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float high=smoothstep(-3.8,-.6,vBank.y);
   float seam=1.-smoothstep(.005,.038,fract(abs(vBank.x)*.043));
   float bankGrain=sin(vBank.x*.30+vBank.y*1.91)*sin(vBank.z*.17+vBank.x*.07);
   diffuseColor.rgb*=mix(.53,.98,high)*(1.-seam*.14)+bankGrain*.065;
  `);
 };mesh(geometry(pos,uv,ix),mm);
 const margin=x=>riverZ(x)+side*(riverHalf(x)+5.3);
 terrainStrips(-1870,1840,120,.56,x=>margin(x)-.38,x=>margin(x)+.38,mat.bright);
 const shelf=x=>riverZ(x)+side*(riverHalf(x)+2.65);
 terrainStrips(-1870,1840,120,-1.9,x=>shelf(x)-.58,x=>shelf(x)+.58,mat.struct);
}
// Index two rows of actual river-side lamp coordinates, including gaps at bridges.
// Equal hours always give equal lighting: positions and floor groups are
// wired once, not selected by random timers during a scene or an export.
const cityLightClock={value:0};
const blackoutClock={value:-1},floodStrength={value:0},floodDrift={value:0};
const riverRestY=-2.8, floodMaxRise=2.54;
const spillFlow={value:0},spillCenter=-112;
// Same profiles on the CPU and GLSL so gauges and optional traffic response
// agree with the water surface. Cars remain on their routes.
function spillBankProfile(x){return 1-sm(23,74,Math.abs(x-spillCenter));}
function floodLaneDepth(x,z){
 const width=spillFlow.value;if(width<=.001)return 0;
 const lateral=z-riverZ(x)-riverHalf(x),along=Math.abs(x-spillCenter+8*width);
 const reach=mix(9,28.1,width)*(1-.31*sm(26,63,along));
 if(lateral<13||lateral>reach||along>mix(14,70,width))return 0;
 const y=mix(.385,.217,sm(13.5,28.1,lateral))-.16*(1-width);
 return Math.max(0,y-.09);
}
const powerGridGLSL=`uniform float blackoutClock;
 float cityPower(vec2 p){
  if(blackoutClock<0.||blackoutClock>=1.)return 1.;
  float zone=clamp(floor((p.x+675.)/265.),0.,4.);
  float side=step(186.,p.y)*.033;
  float trip=.105+(4.-zone)*.066+side;
  float back=.60+zone*.065+side;
  return 1.-.98*smoothstep(trip,trip+.046,blackoutClock)*(1.-smoothstep(back,back+.061,blackoutClock));
 }`;
function cityPowerLevel(x,z){
 const q=blackoutClock.value;if(q<0||q>=1)return 1;
 const k=clamp(Math.floor((x+675)/265),0,4),side=z>=186?.033:0;
 const trip=.105+(4-k)*.066+side,back=.60+k*.065+side;
 return 1-.98*sm(trip,trip+.046,q)*(1-sm(back,back+.061,q));
}
// Pure event inputs make manual replay and reduced motion predictable. No
// weather mode, astronomical time, vehicle lighting or signals are changed.
function updateCityNatureEvent(key,elapsed=0,duration=20){
 const q=clamp(elapsed/Math.max(.001,duration),0,1);
 blackoutClock.value=key==='blackout'?q:key==='quake27f'?clamp((elapsed-4.5)/24,0,.46):-1;
 const amount=key==='flood'?sm(.035,.54,q)*(1-sm(.73,1,q)):0;
 floodStrength.value=amount;
 floodDrift.value=key==='flood'?18*Math.sin(PI*q)**2:0;
 riverSurface.position.y=floodMaxRise*amount;
 spillFlow.value=key==='flood'?sm(.90,.995,amount)*(1-.14*sm(.75,.91,q)):0;
 spillSurface.visible=spillFlow.value>.002;
 crownGlow.emissiveIntensity=.02+1.07*sm(18.62,19.03,cityLightClock.value)*cityPowerLevel(-104,47);
}
const lightSeed=(a,b)=>{const h=Math.sin(a*32.89+b*18.19)*15973.137;return h-Math.floor(h);};
function lampSwitchHour(x,zone,side){
 const sector=Math.floor((x+648)/144);
 // Major avenues first; the riverside walkway waits for deeper twilight.
 const delay=[.04,.23,.38,.51][zone];
 return 17.985+delay+lightSeed(sector,zone+.71)*.542+lightSeed(sector,side+zone*4.7)*.085;
}
const lampLevelGLSL=powerGridGLSL+'uniform float cityLightClock,eclipseAmount; float lampLevel(float start,vec2 p){return max(smoothstep(start,start+.17,cityLightClock),.55*eclipseAmount)*cityPower(p);}';
const riverLanternData=new Float32Array(40*2*4);
const riverLanterns=new T.DataTexture(riverLanternData,40,2,T.RGBAFormat,T.FloatType);
// The Andes are at positive model X; the Mapocho runs toward negative X.
const mapochoCurrent=4.4;
const waterMat=new T.ShaderMaterial({
uniforms:{sec,skyTop,skyLine,night,sunDir,wet,cityLightClock,eclipseAmount,blackoutClock,floodStrength,floodDrift,riverLanterns:{value:riverLanterns},fogColor:{value:scene.fog.color},fogDensity:{value:scene.fog.density}},
vertexShader:`varying vec3 wp;uniform float floodStrength;
 void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  float x=wp.x,center=-78.+30.*sin((x+165.)/370.)+x*.045;
  float width=25.+4.*cos(x/190.)+3.*sin(x/80.);
  float margin=smoothstep(-.28,1.,(wp.z-center)/width);
  float sector=1.-smoothstep(23.,74.,abs(x-(${spillCenter.toFixed(1)})));
  wp.y+=.88*sector*margin*smoothstep(.69,1.,floodStrength);
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
fragmentShader:`varying vec3 wp;uniform vec3 skyTop,skyLine,sunDir,fogColor;uniform float sec,night,wet,fogDensity,floodStrength,floodDrift;uniform sampler2D riverLanterns,mirrorMap; uniform mat4 mirrorVP; uniform float mirrorAmount;
${lampLevelGLSL}
float rZ(float x){return -78.+30.*sin((x+165.)/370.)+x*.045;}
float rW(float x){return 25.+4.*cos(x/190.)+3.*sin(x/80.);}
// Sample a moving parcel in coordinates that follow the channel centerline.
// Adding time to texture X moves the visible pattern toward smaller world X.
vec2 riverParcel(vec2 p){
 return vec2(p.x+sec*${mapochoCurrent.toFixed(2)}+floodDrift,p.y-rZ(p.x));
}
float wave(vec2 world){
 vec2 p=riverParcel(world);
 float w=sin(p.x*.16-p.y*.38)*.18+sin(p.x*.34+p.y*.60)*.12;
 w+=sin(p.y*1.39+p.x*.19)*.068+sin(p.x*.83-p.y*1.13)*.042;
 return w+sin(p.x*1.47+p.y*.91-w*2.)*.021;
}
void main(){vec3 v=normalize(cameraPosition-wp);float a=wave(wp.xz),x=wave(wp.xz+vec2(.28,0.)),z=wave(wp.xz+vec2(0.,.28));
float dist=length(cameraPosition-wp);
vec3 n=normalize(vec3((a-x)*.69,.36,(a-z)*.69));float fr=.18+.82*pow(1.-max(0.,dot(v,n)),3.7);
vec3 sky=mix(skyLine,skyTop,clamp(reflect(-v,n).y,0.,1.));
vec2 drift=riverParcel(wp.xz);
float zig=sin(wp.x*.018+a*.64+sin(drift.y*.057));
float bank=abs(drift.y)/rW(wp.x);
vec3 silt=mix(vec3(.035,.071,.070),vec3(.10,.103,.078),.55+.45*zig);
silt=mix(silt,mix(vec3(.075,.047,.026),vec3(.24,.154,.069),.52+.48*zig),floodStrength*.92);
vec3 base=mix(silt,vec3(.005,.009,.013),night)*(1.-.32*smoothstep(.77,1.08,bank));
float gl=pow(max(dot(reflect(-sunDir,n),v),0.),34.);
float rip=(.63+.37*sin(drift.x*.59+drift.y*.80+a*.92))*(1.-smoothstep(190.,1090.,dist));
float rougher=sin(drift.y*.77-drift.x*.29+a*3.6)*sin(drift.x*.081+drift.y*.172);
float thread=sin(drift.y*.82+sin(drift.x*.041+drift.y*.16)*.49);
float streak=smoothstep(.83,.99,thread)*smoothstep(.22,.87,sin(drift.x*.105+drift.y*.41)*sin(drift.x*.051-drift.y*.49));
float breakers=smoothstep(.74,.99,rougher)*(.29+.71*thread*thread);
float foam=(smoothstep(.73,.975,sin(drift.x*.137-drift.y*.73))*smoothstep(.89,1.,bank)+.39*breakers+.82*streak)*(1.-smoothstep(140.,660.,dist));
vec3 reflectedLamp=vec3(0.);
if((cityLightClock>17.96||eclipseAmount>.03)&&dist<870.){
 // In a horizontal mirror, trace toward the virtual source below the water.
 // Taking the short list near the back-projected x keeps the cost independent of lamp count.
 float eye=max(.1,cameraPosition.y-wp.y);
 for(int row=0;row<2;row++){
  float h=(row==0?9.56:3.92)-wp.y;
  float sourceX=wp.x+(wp.x-cameraPosition.x)*h/eye;
  float idx=floor((sourceX+(row==0?630.:718.))/(row==0?36.:39.)+.5);
  for(int off=-1;off<=1;off++){
   float slot=idx+float(off);
   if(slot<0.||slot>39.)continue;
   vec4 lamp=texture2D(riverLanterns,vec2((slot+.5)/40.,(float(row)+.5)*.5));
   if(lamp.w<.5)continue;
   float switched=lampLevel(lamp.w,lamp.xz);
   if(switched<.001)continue;
   float t=eye/(eye+lamp.y-wp.y);
   vec2 center=mix(cameraPosition.xz,lamp.xz,t);
   vec2 along=normalize(lamp.xz-cameraPosition.xz+vec2(.001));
   vec2 delta=wp.xz-center;
   float crossFlow=dot(delta,vec2(-along.y,along.x))+.65*a;
   float rippleDistance=dot(delta,along);
   float spread=1.+dist*.0015;
   float gx=crossFlow/spread,gy=rippleDistance/(spread*5.5);
   float shimmer=exp(-gx*gx-gy*gy);
   float flash=smoothstep(-.35,.92,sin(rippleDistance*2.2+a*13.+sec*3.));
   vec3 tint=row==0?vec3(1.,.51,.13):vec3(.46,.75,1.);
   reflectedLamp+=tint*shimmer*flash*switched*(row==0?.31:.28);
  }
 }
}
float shoal=smoothstep(.62,.99,bank);
float eddy=sin(drift.x*.19+sin(drift.y*.85)+a*4.);
foam+=shoal*smoothstep(.54,.98,eddy)*(.25+.75*breakers);
base=mix(base,vec3(.21,.119,.052),(.13+.18*shoal+.08*eddy)*(1.-night));
float turbulence=(.50+.50*sin(drift.y*.44+drift.x*.054))*.018+streak*.031;
vec3 riverBase=mix(base,vec3(.24,.18,.13)*(1.-.68*night),clamp(floodStrength*.88+wet*.20,0.,.88));
vec3 col=mix(riverBase,sky*vec3(.64,.79,.88),fr*mix(.61,.24,night))+vec3(1.,.70,.39)*gl*(1.-night)*.54+(a*.046+rip*.014+foam*(.135+.10*floodStrength))*(1.-.69*night);
if(mirrorAmount>0.){
 vec4 clip=mirrorVP*vec4(wp,1.);
 vec2 uv=clip.xy/max(clip.w,.001)*.5+.5+vec2(eddy,a)*.006;
 if(clip.w>0.&&all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.))))
  col=mix(col,texture2D(mirrorMap,uv).rgb,fr*.48*mirrorAmount*(1.-.65*floodStrength));
}
col+=floodStrength*turbulence*vec3(1.,.90,.72)*(1.-smoothstep(250.,900.,dist))*(1.-.70*night);
col+=reflectedLamp*fr*(.85+.15*wet)*(1.-smoothstep(340.,870.,dist));
col=mix(col,fogColor,1.-exp(-pow(dist*fogDensity,2.)));
gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const riverSurface=terrainStrips(-2200,2200,248,riverRestY,x=>riverZ(x)-riverHalf(x)-3,x=>riverZ(x)+riverHalf(x)+3,waterMat);
const mirrorRiver=lakeMirror(T,scene,riverSurface,skies,(center,eye)=>{
 center.set(eye.x,riverRestY+riverSurface.position.y,riverZ(eye.x));
});
// Build a close follower of the local river bank and road: +5.5 is
// the modeled crest, +13 is the road edge (28 - 15), y=.09 is asphalt.
const spillGeometry=(()=>{
 const p=[],uv=[],idx=[],rows=17,cols=36;
 for(let j=0;j<=rows;j++){
  const d=2.7+j/rows*26.0;
  for(let i=0;i<=cols;i++){
   const x=spillCenter+(i/cols*2-1)*77;
   const z=riverZ(x)+riverHalf(x)+d;
   const peak=d<=5.5?mix(.617,.642,sm(2.7,5.5,d)):d<13.5?mix(.642,.385,sm(5.5,13.5,d)):mix(.385,.217,sm(13.5,28.1,d));
   p.push(x,peak,z);uv.push(x,d);
   if(i&&j){const k=j*(cols+1)+i;idx.push(k-cols-2,k-1,k-cols-1,k-cols-1,k-1,k);}
  }
 }
 return geometry(p,uv,idx);
})();
const spillMaterial=new T.ShaderMaterial({
 transparent:true,depthWrite:false,side:T.DoubleSide,
 uniforms:{sec,spillFlow,night,fogColor:{value:scene.fog.color},fogDensity:waterMat.uniforms.fogDensity},
 vertexShader:`varying vec2 spillUV;varying vec3 wp;uniform float spillFlow;
 void main(){spillUV=uv;wp=position;
 wp.y-=.16*(1.-spillFlow)*smoothstep(4.9,13.5,spillUV.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:`varying vec2 spillUV;varying vec3 wp;uniform vec3 fogColor;
 uniform float spillFlow,sec,night,fogDensity;
 void main(){
  float along=abs(spillUV.x-(${spillCenter.toFixed(1)})+8.*spillFlow);
  float lengthwise=mix(14.,70.,spillFlow);
  float edge=mix(9.,28.1,spillFlow)*(1.-.31*smoothstep(26.,63.,along));
  edge+=.39*sin(spillUV.x*.19)+.26*sin(spillUV.x*.47);
  float foot=smoothstep(0.,1.25,edge-spillUV.y)*(1.-smoothstep(lengthwise-9.,lengthwise,along));
  if(foot<.012)discard;
  float stream=sin(spillUV.x*.32+spillUV.y*.75-sec*3.90)*sin(spillUV.x*.64-spillUV.y*.27+sec*.69);
  float lip=(1.-smoothstep(.04,2.0,abs(spillUV.y-5.5))),breakers=smoothstep(.63,.92,stream)*(.24+.76*lip);
  float rim=(1.-smoothstep(.1,.78,abs(edge-spillUV.y)))*.19;
  float fresnel=pow(1.-abs(normalize(cameraPosition-wp).y),3.);
  vec3 water=mix(vec3(.13,.095,.052),vec3(.32,.28,.19),.32+fresnel*.39+stream*.08);
  water+=vec3(.32,.28,.20)*(breakers+rim);
  float d=length(wp-cameraPosition);
  water=mix(water*(1.-.78*night),fogColor,1.-exp(-pow(d*fogDensity,2.)));
  gl_FragColor=vec4(water,foot*(.67+.17*lip)*smoothstep(0.,.21,spillFlow));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
});
const spillSurface=mesh(spillGeometry,spillMaterial);
spillSurface.visible=false;
// Fixed water-level markings on two bank faces. They are visible before,
// during and after the rise so the camera has an unchanging reference.
const gaugeVertices=[],gaugeColors=[],gaugeIndex=[];
for(const [x,side] of [[-288,1],[-95,-1],[103,1],[262,-1]]){
 const base=riverZ(x)+side*riverHalf(x);
 const paint=(dx,y,w,h,tint,shift)=>{
  const k=gaugeVertices.length/3,c=new C(tint),at=u=>base+side*((u+5)*5.5/5.52-shift);
  gaugeVertices.push(x+dx-w/2,y,at(y),x+dx+w/2,y,at(y),x+dx-w/2,y+h,at(y+h),x+dx+w/2,y+h,at(y+h));
  gaugeIndex.push(k,k+1,k+2,k+1,k+3,k+2);
  for(let j=0;j<4;j++)gaugeColors.push(c.r,c.g,c.b);
 };
 paint(0,-2.83,.94,3.17,'#dedad0',.24);
 for(let j=0;j<8;j++)paint(j%2?.19:0,-2.56+j*.36,j%2?.39:.72,.076,'#8d3d31',.27);
}
mesh(geometry(gaugeVertices,null,gaugeIndex,gaugeColors),M('#ffffff',{vertexColors:true,side:T.DoubleSide,roughness:.86}));

function noise(x,y){const a=Math.floor(x),b=Math.floor(y),u=sm(0,1,x-a),v=sm(0,1,y-b);const h=(i,j)=>{const r=Math.sin(i*127.1+j*311.7)*43758.5453;return r-Math.floor(r)};return mix(mix(h(a,b),h(a+1,b),u),mix(h(a,b+1),h(a+1,b+1),u),v)}
const terrainMat=M('#ffffff',{vertexColors:true,roughness:1});
const hill=(x,z,r,h,cx,cz=0)=>h*Math.exp(-((x-cx)**2+((z-cz)*.78)**2)/(r*r));
// Sculpted ridgelines, inspired by the foothills and the distant Andean massif.
// Not a DEM and not a scale map: clear foreground uses the existing scene coordinates.
const reliefRows=[
 {z:-6350,main:3410,h:835,front:1530,f:212,far:4320,r:920},
 {z:-5100,main:3080,h:1010,front:1490,f:315,far:4010,r:1080},
 {z:-4100,main:3210,h:1115,front:1440,f:350,far:4250,r:1240},
 {z:-3060,main:2760,h:1070,front:1460,f:420,far:4010,r:1170},
 {z:-2250,main:2780,h:1220,front:1400,f:385,far:3850,r:1240},
 {z:-1420,main:2980,h:1105,front:1550,f:355,far:4110,r:1175},
 {z:-510, main:2750,h:1055,front:1520,f:360,far:3700,r:1050},
 {z:420,  main:2740,h:1190,front:1470,f:490,far:3790,r:1320},
 {z:1300, main:2700,h:1320,front:1435,f:455,far:3980,r:1400},
 {z:2120, main:2450,h:1190,front:1250,f:520,far:3790,r:1300},
 {z:2950, main:2230,h:1000,front:1130,f:400,far:3400,r:1140},
 {z:3780, main:1980,h:920, front:1075,f:375,far:3250,r:1120},
 {z:4660, main:1840,h:995, front:1040,f:328,far:3070,r:1200},
 {z:5550, main:1690,h:875, front:950, f:290,far:2860,r:1050},
 {z:6900, main:1680,h:750, front:940, f:245,far:2830,r:915},
 {z:8250, main:1630,h:680, front:890,f:195,far:2690,r:780},
 {z:10000,main:1590,h:430, front:884,f:145,far:2540,r:550}
];
function ridgeProfile(z){
 let i=0;while(i<reliefRows.length-2&&z>reliefRows[i+1].z)i++;
 const a=reliefRows[i],b=reliefRows[i+1],t=clamp((z-a.z)/(b.z-a.z),0.,1.);
 const aa=reliefRows[Math.max(0,i-1)],bb=reliefRows[Math.min(reliefRows.length-1,i+2)];
 const h=(k)=>{const d=(b.z-a.z), m=(b[k]-aa[k])*d/(b.z-aa.z),n=(bb[k]-a[k])*d/(bb.z-a.z);
   return (2*t**3-3*t*t+1)*a[k]+(t**3-2*t*t+t)*m+(-2*t**3+3*t*t)*b[k]+(t**3-t*t)*n;};
 return [h('main'),h('h'),h('front'),h('f'),h('far'),h('r')];
}
const range=(x,center,left,right,shape)=>Math.exp(-(Math.abs((x-center)/(x<center?left:right))**shape));
function andes(x,z,profile){
 const broad=noise(x*.00083,z*.00117), fine=noise(x*.0078+2.0,z*.0074), warp=(broad-.5)*260;
 const [main,h,front,f,far,r]=profile;
 const pleat=1.-Math.abs(noise(x*.0020+fine*.24,z*.0042+x*.0010+broad*.59)*2.-1.);
 const flank=noise(x*.0033,z*.0056+Math.sin(x*.0051)*.75)-.5;
 const crest=range(x,main+warp,720,1100,1.64);
 const fore=range(x,front+warp*.48,430,680,2.02);
 const back=range(x,far+warp*.43,890,745,1.84);
 const ravine=(pleat**3-.31)*111+(fine-.5)*68+flank*165;
 const branch=Math.sin(z*.0107+x*.0023+broad*3.9);
 const valley=Math.pow(.5+.5*branch,4.1);
 const rib=Math.sin(z*.0061-x*.00185+fine*.72);
 const trunk=Math.sin(z*.0037+x*.0019+broad*2.4);
 const folds=48*rib+55*trunk+23*Math.sin(z*.019+x*.0053+fine*1.6);
 const high=Math.max(0,h+ravine*1.54+folds-216*valley)*crest;
 const shoulder=Math.max(0,f+ravine*.57+folds*.52-112*valley)*fore;
 const distant=Math.max(0,r+ravine*.82+folds*.63-146*valley)*back;
 const wide=(Math.max(high,shoulder,distant)**3+.30*(high**3+shoulder**3+distant**3))**(1/3);
 const limit=sm(705,1240,x)*(1.-sm(4850,5550,x));
 return Math.max(0,wide*limit);
}
function land(x0,x1,z0,z1,nx,nz,fn,type){
 const p=[],c=[],index=[],a=new C(),rock=new C(),white=new C('#eef0eb'),warm=new C('#8d7f73'),green=new C('#666955'),schist=new C('#6c7c8f');
 const alpineGrid=type==='andes',baseColor=new C('#777966');
 for(let j=0;j<=nz;j++){
 const z=mix(z0,z1,j/nz);
 // These spline heights are shared by every vertex across the same row.
 const profile=alpineGrid?ridgeProfile(z):null,next=alpineGrid?ridgeProfile(z+30):null;
 for(let i=0;i<=nx;i++){
 const x=mix(x0,x1,i/nx),y=fn(x,z,profile);
 const f=noise(x*.013,z*.012),dx=fn(x+30,z,profile)-y,dz=fn(x,z+30,next)-y,slope=Math.hypot(dx,dz)/30;
 a.copy(green).lerp(warm,sm(.22,.86,f)*.65);
 if(type==='andes'){
  const seam=noise(x*.012+f*.64,z*.032), ravine=noise(x*.0039,z*.017+x*.010);
  const bare=sm(.36,.90,slope),far=sm(2100,4450,x), grade=sm(150,515,y);
  rock.set('#465572').lerp(warm,.29+f*.31).lerp(schist,far*.36);
  a.lerp(rock,grade).multiplyScalar(clamp(.89+(seam-.5)*.15+.17*ravine+bare*.075,.76,1.14));
  // Snow remains in gullies below adjacent exposed rock. Steep walls clear first.
  const threshold=696+280*(ravine-.46)+111*(seam-.47)+bare*190+(z-900)*.011;
  const melt=sm(threshold,threshold+109,y);
  const striped=sm(.13,.58,ravine+f*.24-bare*.28);
  a.lerp(white,melt*(.47+.53*striped)*(1.-.26*bare));
  const channel=.5+.5*Math.sin(z*.0107+x*.0023+noise(x*.00083,z*.00117)*3.9);
  a.multiplyScalar(.95-.19*channel**3+.085*sm(-.6,.62,-dx/30.));}
 else {
  const weathered=noise(x*.016+.2,z*.012), shrub=noise(x*.027,z*.029);
  const gravel=sm(.34,.68,slope)*sm(.28,.78,weathered);
  a.set('#62684d').lerp(green,shrub*.48).lerp(warm,gravel*.77+(1-gravel)*f*.20);
  a.lerp(baseColor,1-sm(.15,14.5,y)).multiplyScalar(mix(1.,.88+.22*weathered,sm(1.5,38,y)));
 }
 p.push(type==='andes'?x+490:x,y*(type==='andes'?.61:1)-.17,z);c.push(a.r,a.g,a.b);
 if(i&&j){const q=j*(nx+1)+i;index.push(q-nx-2,q-1,q-nx-1,q-1,q,q-nx-1)}
 }
 }
 const geo=geometry(p,null,index,c);
 if(!alpineGrid)return mesh(geo,terrainMat);
 return mountainBands(geo,nx,nz);
}

// Share vertex data and full-grid normals. Each band submits a contiguous
// span of rows intersecting the current camera, including the GIF camera.
function mountainBands(source,nx,nz){
 const group=new T.Group(),position=source.attributes.position,point=new V();
 const frustum=new T.Frustum(),projection=new T.Matrix4();
 const width=Math.ceil(nx/4),rows=8;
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
  const band=new T.Mesh(geo,alpine);group.add(band);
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
// World-space strata keep rock detail stable while the camera orbits.
const alpine=M('#ffffff',{vertexColors:true,roughness:1});
alpine.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,{rockDetail:ultraDetail,winter:snowfall,accumulation:snowCover,solar:sunDir});
 shader.vertexShader='varying vec3 ridge;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 ridge=position;`);
 shader.fragmentShader=`varying vec3 ridge;
 uniform float winter,rockDetail,accumulation;
 uniform vec3 solar;
 float rockHash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float ridgeNoise(vec2 uv){
  vec2 a=floor(uv),f=fract(uv);
  f=f*f*(3.-2.*f);
  return mix(mix(rockHash(a),rockHash(a+vec2(1.,0.)),f.x),
             mix(rockHash(a+vec2(0.,1.)),rockHash(a+1.),f.x),f.y);
 }
 `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 rockUV=ridge.xz*.008+ridge.y*vec2(.011,-.005);
  float fold=2.*ridgeNoise(rockUV)-1.;
  float grit=2.*ridgeNoise(rockUV*3.7+fold)-1.;
  float facing=clamp(inverseTransformDirection(normalize(vNormal),viewMatrix).y,0.,1.);
  if(rockDetail>.5){
   float shelf=ridgeNoise(rockUV*vec2(9.,18.)+fold);
   float fissure=ridgeNoise(rockUV*vec2(33.,27.)+grit);
   grit+=(shelf-.5)*.88+(fissure-.5)*.5;
  }
  float cap=smoothstep(432.,532.,ridge.y+fold*68.+grit*38.+max(winter,accumulation)*149.-(1.-facing)*162.);
  diffuseColor.rgb=mix(diffuseColor.rgb*mix(.58,1.,facing),vec3(.91,.94,1.),cap);
  diffuseColor.rgb*=1.+.22*fold+.14*grit;
  diffuseColor.rgb*=mix(vec3(.80,.79,1.),vec3(1.),smoothstep(.01,.41,solar.y));
 `);
};
const mobile=matchMedia('(max-width:620px)').matches;
const compactTerrain=mobile||urlState.quality==='low';
const cordillera=land(690,5550,-6350,9600,compactTerrain?136:192,compactTerrain?205:312,andes,'andes');
// Blend the hills down to the surrounding valley, instead of truncating
// elevated meshes at vertical seams. The river and road corridors stay clear.
const hillDomains=[
 {a:-2250,b:-370,c:150,d:1770,nx:50,nz:50,peaks:[[380,202,-970,655],[255,111,-1390,760]]},
 {a:-2200,b:-645,c:-1600,d:-215,nx:60,nz:49,peaks:[[335,107,-1210,-510],[240,63,-945,-390]]}
];
function hillClearance(x,z){
 let f=sm(riverHalf(x)+50,riverHalf(x)+115,Math.abs(z-riverZ(x)));
 if(Math.abs(x)<1530)for(const {half,id} of roads)f*=sm(half+57,half+118,Math.abs(z-roadZ(x,id)));
 for(const cx of crossing){
  if(z<streetLimits(cx)[0]-55||z>566)continue;
  const end=sm(506,566,z);
  f*=mix(sm(alleyBuffer+39,alleyBuffer+93,Math.abs(x-wing(cx,z))),1,end);
 }
 return f;
}
const hillMeshes=hillDomains.map(g=>{
 const {a,b,c,d,nx,nz,peaks}=g;
 return land(a,b,c,d,nx,nz,(x,z)=>{
  const edge=sm(0,280,x-a)*sm(0,254,b-x)*sm(0,240,z-c)*sm(0,210,d-z);
  const y=peaks.reduce((v,[r,h,cx,cz])=>v+hill(x,z,r,h,cx,cz),0);
  const seams=noise(x*.0076,z*.0072)-.5;
  const runoff=.5+.5*Math.sin(z*.021+x*.013+3.8*noise(x*.0027,z*.0031));
  return Math.max(0,y*(1.+seams*.29)-runoff**3*Math.min(y*.077,9.4))*edge*hillClearance(x,z);
 },'cerro');
});
function hillY(x,z){
 let y=-.12;
 for(const [k,{a,b,c,d,nx,nz}] of hillDomains.entries()){
  if(x<a||x>b||z<c||z>d)continue;
  const u=(x-a)/(b-a)*nx,v=(z-c)/(d-c)*nz,i=Math.min(nx-1,Math.floor(u)),j=Math.min(nz-1,Math.floor(v));
  const s=u-i,t=v-j,yPos=hillMeshes[k].geometry.attributes.position;
  const q=j*(nx+1)+i, A=yPos.getY(q), B=yPos.getY(q+1), C=yPos.getY(q+nx+1), D=yPos.getY(q+nx+2);
  y=Math.max(y,s+t<=1 ? A+(B-A)*s+(C-A)*t : D+(C-D)*(1-s)+(B-D)*(1-t));
 }
 return y;
}
const mountFoot=(x,z,rx,rz)=>Math.min(...[-rx,0,rx].flatMap(dx=>[-rz,0,rz].map(dz=>hillY(x+dx,z+dz))))-.1;
const supportGrounds=[];

function glass(color,seed,rows,columns,tone=.74,crown=0){
 const m=M(color,{metalness:.42,roughness:.44});
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{uUltra:ultraDetail,uNight:night,uLightClock:cityLightClock,uElapsed:sec,uDusk:duskLight,blackoutClock,uTwilight:skyLine,uSkyTop:skyTop,uSunDir:sunDir,uWarm:skyWarm,uWell:{value:seed},uRows:{value:rows},uCols:{value:columns},uTint:{value:new C(color)},uReflect:{value:tone},uCrown:{value:crown}});
  shader.vertexShader='varying vec2 vFacade; varying vec3 vFaPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFacade=uv;vFaPos=(modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader=powerGridGLSL+'varying vec2 vFacade; varying vec3 vFaPos; uniform float uUltra,uNight,uLightClock,uElapsed,uDusk,uWell,uRows,uCols,uReflect,uCrown;uniform vec3 uTwilight,uTint,uSkyTop,uSunDir,uWarm; float rF(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7))+uWell)*43758.5453);}\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 cell=vFacade*vec2(uCols,uRows);vec2 part=fract(cell);vec2 cid=floor(cell);
  float aa=min(.44,fwidth(cell.x)),bb=min(.44,fwidth(cell.y));
  float farFade=1.-smoothstep(.20,.76,max(fwidth(cell.x),fwidth(cell.y)));
  float frame=(smoothstep(.95-aa,.95+aa,part.x)+smoothstep(.92-bb,.92+bb,part.y))*farFade;
  float spandrel=smoothstep(.79-bb,.79+bb,part.y)*farFade;
  float bands=.95+.05*sin(vFaPos.y*.045+1.4*rF(vec2(cid.x*.07,0.)));
  float pane=rF(cid);
  diffuseColor.rgb*=mix(.94,1.08,mix(.5,pane,farFade))*bands;
  diffuseColor.rgb=mix(diffuseColor.rgb,uTint*.46,clamp(frame+spandrel*.46,0.,1.)*.8);
  `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  float az=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),2.);
  vec3 worldRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  float rise=worldRay.y;
  vec3 upperGlass=mix(uTwilight,uSkyTop,smoothstep(.01,.76,rise));
  float skylineY=-.146+.035*sin(worldRay.x*15.+worldRay.z*9.)+.023*sin(worldRay.z*29.);
  vec3 belowGlass=mix(uTint*.25,uTwilight*.48,smoothstep(skylineY-.20,skylineY+.02,rise));
  // Reflect a stepped urban horizon with subtly misaligned panes.
  float bearing=atan(worldRay.x,worldRay.z)*7.;
  float roof=-.27+.32*rF(vec2(floor(bearing),2.));
  float silhouette=1.-smoothstep(roof-.028,roof+.028,rise+.018*(pane-.5)*farFade);
  belowGlass=mix(belowGlass,uTint*.20,silhouette*.81);
  float cloudVeil=.78+.17*sin(worldRay.x*12.+worldRay.z*9.+rise*12.)+.065*(pane-.5)*farFade;
  float glint=pow(max(0.,dot(worldRay,uSunDir)),115.)*1.42;
  vec3 bounced=mix(belowGlass,upperGlass*cloudVeil,smoothstep(skylineY-.045,.15,rise))+uWarm*glint;
  // Intersect the reflected view ray with approximate landmark volumes.
  // Retain the nearest hit, skipping the tower containing the current pane.
  if(uUltra>.5){
   vec3 invRay=sign(worldRay+1.e-7)/max(abs(worldRay),vec3(.00001));
   float closest=1200.;
   for(int j=0;j<4;j++){
    vec3 center=j==0?vec3(-104.,150.,47.):j==1?vec3(234.,96.,77.):
                j==2?vec3(367.,56.,214.):vec3(365.,49.,64.);
    vec3 extent=j==0?vec3(22.,145.,18.):j==1?vec3(26.,94.,19.):
                j==2?vec3(18.,56.,17.):vec3(51.,47.,16.);
    vec3 delta=center-vFaPos;
    vec3 mid=delta*invRay,halfSpan=extent*abs(invRay);
    vec3 entry=mid-halfSpan,exitPoint=mid+halfSpan;
    float hit=max(max(entry.x,entry.y),entry.z);
    if(hit>4.&&hit<closest&&hit<min(min(exitPoint.x,exitPoint.y),exitPoint.z)){
     closest=hit;
     vec3 point=vFaPos+worldRay*hit;
     vec2 windowID=floor(vec2((point.x+point.z)*.35,point.y*.24));
     float lamps=step(.71,rF(windowID));
     bounced=mix(bounced,uTint*(.32+.31*pane)+vec3(.9,.62,.3)*lamps*uNight*cityPower(point.xz),.68);
    }
   }
   bounced+=uWarm*.43*pow(max(0.,dot(worldRay,uSunDir)),420.);
  }
  // The western sky warms the horizon band even outside the solar glint.
  float westGlow=pow(max(0.,dot(worldRay,uSunDir)),5.);
  float horizonBand=exp(-abs(rise-.045)*5.8);
  bounced+=vec3(1.,.29,.065)*uDusk*horizonBand*(.45+1.85*westGlow)*cloudVeil;
  totalEmissiveRadiance+=mix(uTint,bounced,.77)*(1.-uNight*.92)*uReflect*(.24+.52*az)*(1.-clamp(frame,0.,1.)*.68);
  float officeWing=rF(vec2(floor(cid.x*.25),cid.y));
  // Each suite spans two panes. Project the back wall behind the glass.
  vec2 suite=vec2(floor(cid.x*.5),cid.y);
  float tenant=rF(suite+vec2(13.,59.));
  vec2 room=vec2(fract(cell.x*.5),part.y);
  vec3 sight=normalize(vViewPosition);
  vec3 roomAxis=normalize(cross((mat3(viewMatrix)*vec3(0.,1.,0.)),normal)+vec3(.00001));
  float sightY=-(transpose(mat3(viewMatrix))*sight).y;
  vec2 back=room-vec2(dot(sight,roomAxis)*.32,sightY*.54)/max(.32,dot(sight,normal));
  float walls=step(.04,back.x)*step(back.x,.96)*step(.04,back.y)*step(back.y,.80);
  float divider=step(.94,fract(back.x*3.+tenant));
  float deskY=.16+.09*tenant;
  float desk=step(back.y,deskY)*step(.09,back.x)*step(back.x,.91);
  float screenX=abs(back.x-.24-.50*tenant);
  float monitor=step(screenX,.082)*step(deskY+.045,back.y)*step(back.y,deskY+.22);
  monitor+=step(screenX,.012)*step(back.y,deskY+.045);
  float cabinet=step(.67,tenant)*step(.78,back.x)*step(back.y,.56);
  float blind=step(.78-.39*step(.68,tenant)*pane,part.y);
  float depth=mix(.43,1.,walls)*(1.-.52*divider)*(1.-.81*max(cabinet,max(desk,monitor)));
  float aperture=smoothstep(.03,.09,part.x)*(1.-smoothstep(.87,.96,part.x))
                *smoothstep(.04,.14,part.y)*(1.-smoothstep(.72,.80,part.y));
  float interior=mix(depth,.27,blind)*aperture;
  diffuseColor.rgb*=1.-.42*(1.-interior)*farFade*(1.-az);
  vec3 practical=mix(vec3(1.,.65,.32),vec3(.65,.83,1.),step(.57,officeWing));
  // Offset transitions per tenant, including when the simulation hour is fixed.
  float cycle=fract(uElapsed/(45.+65.*tenant)+rF(suite+27.));
  float activity=smoothstep(.01,.025,cycle)*(1.-smoothstep(.80,.82,cycle));
  float opening=smoothstep(17.4+tenant,17.65+tenant,uLightClock);
  float closing=smoothstep(20.+5.*tenant,20.3+5.*tenant,uLightClock);
  float occupied=opening*mix(activity,1.,step(.83,tenant))*(1.-closing*.88);
  float office=mix(.065*opening,interior*occupied,farFade);
  totalEmissiveRadiance+=practical*office*(.54+.66*tenant)*cityPower(vFaPos.xz);
  float stripe=smoothstep(.09,.22,part.x)*(1.-smoothstep(.64,.89,part.x));
  float litRow=smoothstep(282.65,283.4,vFaPos.y)*(1.-smoothstep(286.6,287.2,vFaPos.y));
  totalEmissiveRadiance+=vec3(.51,.76,1.)*uCrown*smoothstep(18.62,19.03,uLightClock)*litRow*(.21+.74*mix(.35,stripe,farFade))*cityPower(vFaPos.xz);
  
  `);
 };
 m.customProgramCacheKey=()=>'sanhattan-facade-v6';
 return m;
}
function towerProfile(parent,levels,ma,roofMat,bevel=0,round=false,design=null){
 const rounded=round?[[1,-1,0],[1,1,90],[-1,1,180],[-1,-1,270]].flatMap(([x,z,a])=>Array.from({length:5},(_,k)=>{
  const b=(a+k*22.5-90)*PI/180;return [x*(1-bevel)+bevel*Math.cos(b),z*(1-bevel)+bevel*Math.sin(b)];
 })):null;
 const corners=design?.points??rounded??(bevel>0?[[-1+bevel,-1],[1-bevel,-1],[1,-1+bevel],[1,1-bevel],[1-bevel,1],[-1+bevel,1],[-1,1-bevel],[-1,-1+bevel]]:[[-1,-1],[1,-1],[1,1],[-1,1]]);
 const pp=[],uv=[],ix=[],n=corners.length, hh=levels.at(-1)[0];
 const ring=(l,k)=>[corners[k][0]*l[1]/2+(l[3]||0),l[0],corners[k][1]*l[2]/2+(l[4]||0)];
 let perimeter=0;
 for(let face=0;face<n;face++){
  const offset=pp.length/3, next=(face+1)%n, a=ring(levels[0],face), b=ring(levels[0],next);
  const span=Math.hypot(a[0]-b[0],a[2]-b[2])/Math.max(levels[0][1],levels[0][2]);
  const start=design?.smooth?perimeter:face*1.27;
  perimeter+=span;
  for(let i=0;i<levels.length;i++){
   const l=levels[i];pp.push(...ring(l,face),...ring(l,next));uv.push(start,l[0]/hh,start+span,l[0]/hh);
   if(i){const q=offset+i*2;ix.push(q-2,q,q-1,q-1,q,q+1);}
  }
 }
 const wallGeo=geometry(pp,uv,ix);
 if(design?.smooth){
  const nrm=wallGeo.attributes.normal,v=new V();
  for(let face=0;face<n;face++)for(let y=0;y<levels.length;y++){
   const a=(face*levels.length+y)*2,b=(((face+n-1)%n)*levels.length+y)*2+1;
   if(design.sharp?.includes(face))continue;
   v.set(nrm.getX(a)+nrm.getX(b),nrm.getY(a)+nrm.getY(b),nrm.getZ(a)+nrm.getZ(b)).normalize();
   nrm.setXYZ(a,v.x,v.y,v.z);nrm.setXYZ(b,v.x,v.y,v.z);
  }
 }
 const body=mesh(wallGeo,ma,0,0,0,1,1,1,parent,true);
 const top=levels.at(-1),cap=pp.length/3;
 for(let k=0;k<n;k++)pp.push(...ring(top,k));
 const cr=[];
 if(design?.concave){
  const outline=corners.map(([x,z])=>new T.Vector2(x,z));
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(outline,[])){
   const p=outline[a],q=outline[b],r=outline[c],cross=(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
   if(cross>0)cr.push(a,c,b);else cr.push(a,b,c);
  }
 }else for(let k=1;k+1<n;k++)cr.push(0,k+1,k);
 mesh(geometry(pp.slice(cap*3),null,cr),roofMat,0,.055,0,1,1,1,parent,true);
 return body;
}
// The Gran Torre has a fold down the centerline of each narrowing facade.
const foldedTorre={points:[],smooth:true,sharp:[]};
for(let side=0;side<4;side++){
 const a=side*PI/2;
 foldedTorre.sharp.push(foldedTorre.points.length);
 // Keep the central crease crisp and soften the shoulders of each face.
 for(const [x,z] of [[0,-1],[.63,-.958],[.77,-.933],[.865,-.865],[.933,-.77],[.958,-.63]]){
  foldedTorre.points.push([x*Math.cos(a)-z*Math.sin(a),x*Math.sin(a)+z*Math.cos(a)]);
 }
}
// Plan bulges toward the river on the primary volume. Its companion wing's
// outer edge is concave; the short joins keep the silver and blue volumes legible.
function titaniumPlan(concave=false){
 const p=[];for(let i=0;i<=10;i++){
  const x=mix(-1,1,i/10),b=Math.sqrt(Math.max(0,1-x*x));
  p.push([x,-.31-(concave?.22:.69)*b]);
 }
 for(let i=10;i>=0;i--){
  const x=mix(-1,1,i/10),b=Math.sqrt(Math.max(0,1-x*x));
  p.push([x,concave?.76-.54*b:.28+.68*b]);
 }
 return {points:p,smooth:true,concave,sharp:[0,10,11,21]};
}
const primaryTitanium=titaniumPlan(),smallTitanium=titaniumPlan(true);
const parqueOval={points:Array.from({length:20},(_,i)=>{const a=-PI*.5+i*TAU/20;return [Math.cos(a),Math.sin(a)];}),smooth:true};
function group(x,z,y=0,angle=0){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=angle;scene.add(g);return g}
function band(g,ma,y,w,d,ox=0,oz=0,h=.64){box(ma,ox,y,oz,w,h,d,g)}
const swayGroups=[], stableFootings=[];
function flexible(g,height,name='',cohort=''){
 swayGroups.push({g,height,id:swayGroups.length,name,cohort});return g;
}
// Existing model coordinates stay unchanged. Separate fixed foundation meshes
// from the visible shaft, then re-base that shaft on its own footing.
function mountShaft(g,pivotY,footingCount=0){
 if(footingCount){
  const base=group(g.position.x,g.position.z,g.position.y,g.rotation.y);base.scale.copy(g.scale);
  for(const obj of g.children.slice(0,footingCount))base.add(obj);
  stableFootings.push(base);
 }
 if(pivotY!==g.position.y){
  const dy=(pivotY-g.position.y)/g.scale.y;
  for(const obj of g.children)obj.position.y-=dy;
  g.position.y=pivotY;
 }
}
// Roof fittings are parented to their actual shafts, including during a quake.
const beaconPhases=Array.from({length:5},(_,k)=>({
 offset:k*.47, lens:new T.MeshBasicMaterial({color:'#571c25',toneMapped:false}),
 halo:new T.SpriteMaterial({color:'#ff2b36',depthWrite:false,transparent:true,opacity:0,blending:T.AdditiveBlending,fog:true,toneMapped:false})
}));
const roofGlowCanvas=document.createElement('canvas');roofGlowCanvas.width=roofGlowCanvas.height=32;
const roofGlowCtx=roofGlowCanvas.getContext('2d'),roofGradient=roofGlowCtx.createRadialGradient(16,16,0,16,16,16);
roofGradient.addColorStop(0,'rgba(255,255,255,0.95)');roofGradient.addColorStop(.29,'rgba(255,255,255,0.56)');roofGradient.addColorStop(1,'rgba(255,255,255,0)');
roofGlowCtx.fillStyle=roofGradient;roofGlowCtx.fillRect(0,0,32,32);
const roofGlowTexture=new T.CanvasTexture(roofGlowCanvas);
for(const p of beaconPhases)p.halo.map=roofGlowTexture;
const roofBeacons=[],roofRed=new C('#ff3039'),roofOff=new C('#4e2128');
function addRoofBeacon(g,x,y,z,phase=0,s=1){
 const b=beaconPhases[phase%5];
 box(mat.struct,x,y+.32*s,z,.29*s,.64*s,.29*s,g);
 const lamp=mesh(ico,b.lens,x,y+.70*s,z,.31*s,.32*s,.31*s,g);
 const halo=new T.Sprite(b.halo);halo.position.copy(lamp.position);halo.scale.setScalar(6.0*s);g.add(halo);
 roofBeacons.push(halo);
}
function updateRoofLights(t){
 const visibility=sm(.35,.82,night.value);
 if(visibility<=.022&&!roofBeacons[0]?.visible)return;
 for(const p of beaconPhases){
  const frac=(t+p.offset)%2.55;
  const pulse=reducedEvent.matches?.72:.30+.70*(sm(.03,.22,frac)*(1-sm(.51,.83,frac)));
  const power=visibility*pulse;
  p.lens.color.copy(roofOff).lerp(roofRed,power);
  p.halo.opacity=power*.72;
 }
 for(const g of roofBeacons)g.visible=visibility>.022;
}
const landmarks=[], label=(name,x,y,z,preset)=>landmarks.push({name,at:new V(x,y,z),preset});
// Reference: public Wendy's Chile locator (Encomenderos 300) and the 2015
// storefront photo. This small structure is a visual cue, not a measured plan.
const ENCOMENDEROS_CORNER=Object.freeze({width:18.8,depth:13.8,height:7.37});
function buildEncomenderosCorner({x,z,angle=0}){
 const {width,depth,height}=ENCOMENDEROS_CORNER;
 const q=footprint(x,z,width,depth,angle,"Wendy's · Encomenderos 300");
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(angle)||scanLot(q,.95)||parcels.some(p=>overlapLot(p,q,.34)))return null;
 reserve(q);
 const g=group(x,z,0,angle);g.name="Wendy's · Encomenderos 300";
 const concrete=M('#9f9384',{roughness:.86}),red=M('#a92136',{roughness:.52,metalness:.27});
 const fascia=M('#542b35',{roughness:.64}),mullion=M('#283139',{roughness:.46,metalness:.31});
 const pale=M('#b1b0a4',{roughness:.84}),glassRear=M('#384752',{roughness:.61});
 const bronze=M('#684331',{roughness:.72});
 const floor=M('#665953',{roughness:.67});
 const glassDeep=M('#344f61',{roughness:.28,metalness:.43});
 const litWindow=glass('#567987',38,3,7,.41);
 const lamp=new T.MeshBasicMaterial({color:'#efc880',toneMapped:false});
 const ss=(mat,x,y,z,w,h,d,shadow=false)=>box(mat,x,y,z,w,h,d,g,shadow);
 // The front faces local −Z and the glazed corner returns along local +X.
 ss(concrete,0,.09,0,18.0,.34,13.06);
 ss(floor,0,.27,.23,16.42,.20,10.91);
 ss(glassRear,0,3.54,.77,16.05,6.58,9.26);
 ss(bronze,-.56,3.12,4.50,14.51,5.96,1.81);
 ss(red,-8.31,3.78,.21,.90,6.96,11.82,true);
 ss(fascia,0,6.94,.1,15.90,.73,11.76);
 ss(red,0,7.22,.06,17.76,.30,12.73,true);
 ss(red,8.43,3.50,5.23,.52,6.66,.88,true);
 // Glass corner and a dark horizontal sill at the mezzanine. A recessed
 // strip of lower panes suggests lobby depth without creating a new route.
 ss(litWindow,.16,4.79,-5.13,16.28,2.87,.13);
 ss(litWindow,8.28,4.79,.19,.13,2.87,10.51);
 ss(glassDeep,-.10,1.61,-5.09,15.82,2.35,.13);
 ss(glassDeep,8.20,1.61,.13,.13,2.35,10.03);
 ss(mullion,0,3.12,-5.21,16.64,.46,.19);
 ss(mullion,8.36,3.12,.13,.19,.46,10.72);
 for(const xx of [-7.82,-5.71,-3.60,-1.42,.78,2.88,5.01,7.14,8.27]){
  ss(mullion,xx,4.74,-5.223,.081,2.90,.122);
  ss(mullion,xx,1.61,-5.194,.081,2.38,.096);
 }
 for(const zz of [-4.95,-2.79,-.67,1.53,3.72,5.10]){
  ss(mullion,8.374,4.74,zz,.125,2.90,.074);
  ss(mullion,8.295,1.61,zz,.102,2.38,.074);
 }
 ss(pale,8.19,3.53,-5.19,.17,6.53,.20);
 ss(pale,2.7,.282,-5.69,4.12,.036,1.03);
 ss(mullion,2.7,1.15,-5.213,2.18,1.96,.103);
 ss(litWindow,2.7,1.21,-5.276,1.88,1.72,.072);
 for(const xx of [2.56,2.84])ss(pale,xx,1.20,-5.326,.034,.34,.048);
 // Soffit lights are small fixed dots, not exposure-raising point lights.
 for(let i=0;i<8;i++)ss(lamp,-6.5+i*1.86,6.833,-5.52,.12,.013,.12);
 for(let i=0;i<5;i++)ss(lamp,8.49,6.833,-3.72+i*1.83,.12,.013,.12);
 const front=document.createElement('canvas');front.width=384;front.height=96;
 const p=front.getContext('2d');p.clearRect(0,0,384,96);
 p.font='italic 800 62px Georgia,serif';p.textAlign='center';p.textBaseline='middle';
 p.strokeStyle='#f9e9df';p.lineWidth=8;p.strokeText("Wendy’s",192,49);
 p.fillStyle='#b52435';p.fillText("Wendy’s",192,49);
 const tx=new T.CanvasTexture(front);tx.colorSpace=T.SRGBColorSpace;
 const logoM=new T.MeshBasicMaterial({map:tx,transparent:true,alphaTest:.15,depthWrite:true});
 const addSign=(w,h,x,y,z,a,m=logoM)=>{const o=mesh(new T.PlaneGeometry(w,h),m,x,y,z,1,1,1,g);o.rotation.y=a;return o;};
 addSign(5.47,1.34,-5.0,5.99,-5.257,PI);
 addSign(4.56,1.15,8.393,5.94,-2.83,PI/2);
 const address=document.createElement('canvas');address.width=416;address.height=48;
 const a=address.getContext('2d');a.fillStyle='#29353b';a.fillRect(0,0,416,48);
 a.font='600 23px system-ui';a.fillStyle='#ede3d2';a.textAlign='center';a.textBaseline='middle';a.fillText('ENCOMENDEROS 300',208,24,370);
 const addressTexture=new T.CanvasTexture(address);addressTexture.colorSpace=T.SRGBColorSpace;
 const addressM=new T.MeshBasicMaterial({map:addressTexture});
 addSign(4.52,.49,4.05,3.12,-5.31,PI,addressM);
 label("Wendy's · Encomenderos 300",x,height+2.15,z,'street');
 return {lot:q,group:g,width,depth,height};
}
const gran=flexible(group(-104,47,0,.075),300,'Gran Torre Santiago');gran.scale.set(1,1,.84);
reserve(footprint(-106,59,117,86,.075,'Gran Torre y Costanera Center'));
const podiumGlass=glass('#5d7781',39,3,25,.73);
towerProfile(gran,[[.3,104,96,-3,15],[3.6,113,99,-4,15],[13.6,113,99,-4,15],[15.1,105,92,-1,15]],podiumGlass,mat.roof,.18);
towerProfile(gran,[[14.7,94,77,2,19],[19.3,93,75,2,19]],glass('#827f73',29,2,19,.41),mat.roof,.23);
for(const y of [3.9,8.5,13.5])towerProfile(gran,[[y-.25,113.8,99.9,-4,15],[y+.28,113.8,99.9,-4,15]],mat.bright,mat.bright,.18);
for(let j=0;j<8;j++){
 const x=-42+j*12;
 box(mat.concrete,x,2.05,-34,.68,4.1,.58,gran);
 box(mat.glassRoof,x,3.92,-36.3,11.2,.24,5.4,gran);
}
box(mat.struct,19,19.8,38,23,1.7,17,gran,true);
const granFootingCount=gran.children.length;
towerProfile(gran,[[17,52,49],[54,51.8,48.9],[121,49.8,47.3],[190,45.7,43.5],[244,41.1,38.9,1,0],[272,39.8,37.9,2,0],[288,37.6,35.7,3,0],[293,35.6,33.8,3,0]],glass('#376e89',44,60,21,1.46),mat.bright,.27,false,foldedTorre);
// The main rises almost continuously; its strip at the top is a shallow crown.
for(const [y,w,d,x] of [[120,49.84,47.34,0],[190,45.7,43.5,0],[244,41.1,38.9,1],[272,39.8,37.9,2]]){
 towerProfile(gran,[[y-.32,w+.32,d+.32,x],[y+.32,w+.32,d+.32,x]],mat.struct,mat.struct,0,false,foldedTorre);
}
towerProfile(gran,[[282.6,38.75,36.95,2.6,0],[287.2,38.1,36.25,2.9,0]],glass('#88b5c7',75,2,12,1.32,1.32),mat.struct,.27,false,foldedTorre);
const crownGlow=new T.MeshStandardMaterial({color:'#568b98',emissive:'#5d9dad',emissiveIntensity:.03,roughness:.4,metalness:.35});
towerProfile(gran,[[292.95,35.55,33.8,3,0],[293.27,35.08,33.3,3,0]],mat.struct,mat.struct,.27,false,foldedTorre);
box(mat.struct,3,294.5,0,17.4,2.7,17.4,gran,true);
const crownWing=glass('#628497',847,7,8,.85,0);
crownWing.side=T.DoubleSide;
for(let q=0;q<4;q++){
 const a=q*PI/2,wing=group(0,0,0,a);gran.add(wing);wing.position.x=3;
 const p=[],uv=[],ix=[],N=24;
 for(let j=0;j<=N;j++){
  const x=mix(-12.05,12.05,j/N),u=1-Math.abs(x)/12.05,y=295.2+4.8*(1-(1-u)**2);
  p.push(x,292.96,-16.25-.66*u,x*.94,y,-15.10-.69*u);uv.push(j/N,0,j/N,1);
  if(j){const k=j*2;ix.push(k-2,k,k-1,k-1,k,k+1);}
 }
 mesh(geometry(p,uv,ix),crownWing,0,0,0,1,1,1,wing);
 const grid=new T.BufferGeometry(),pts=[];
 for(let j=-5;j<=5;j++)pts.push(j*1.69,293.15,-10.7,j*1.69,299.64-.11*j*j,-10.7);
 for(let y=293.25;y<=297;y+=.91)pts.push(-9.3,y,-10.7,9.3,y,-10.7);
 grid.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const lattice=new T.LineSegments(grid,new T.LineBasicMaterial({color:'#627d86'}));wing.add(lattice);
 box(crownGlow,0,293.92,-10.85,18.8,.27,.38,wing);
 box(crownGlow,0,297.10,-10.78,17.2,.24,.36,wing);
}
box(mat.bright,5,299.2,-4,.54,4.8,.54,gran);
addRoofBeacon(gran,5,301.60,-4,0,1.40);
for(const [i,z] of [-11,11].entries())addRoofBeacon(gran,14,293.74,z,i+1,1.08);
mountShaft(gran,17,granFootingCount);
label('Gran Torre Santiago',-104,315,47,'sky');
const titanium=flexible(group(234,77,0,-.083),194,'Titanium La Portada');
reserve(footprint(234,82,76,61,-.083,'Titanium La Portada'));
const blueT=glass('#4a778e',72,49,14,1.2), silverT=glass('#74939f',185,44,8,.86);
box(mat.concrete,-5,2.6,5,71,5.2,58,titanium,true);
const titaniumFootingCount=titanium.children.length;
const barrel=[[4.45,51,43,-4,0],[41,57,45,-3,0],[102,57,44,-2,0],[151,56,43,-1,0],[181,54,42,0,1],[188,52,41,.8,1]];
towerProfile(titanium,barrel,blueT,mat.struct,.53,true,primaryTitanium);
towerProfile(titanium,[[4.45,17.5,29,24,5],[88,18.3,31,24,5],[145,17,29,22,5],[167,14,27,21,5]],silverT,mat.struct,.38,true,smallTitanium);
towerProfile(titanium,[[188,52.2,41.2,.8,1],[190.25,53.5,42.2,.8,1],[191.50,46.1,37.2,.8,1]],mat.bright,mat.bright,.52,true,primaryTitanium);
// Mechanical belts follow the curved river facade.
for(const [y,w,d,x,z] of barrel.slice(1,-1)){
 towerProfile(titanium,[[y-.54,w+.42,d+.42,x,z],[y+.54,w+.42,d+.42,x,z]],mat.struct,mat.struct,0,false,primaryTitanium);
}
for(const side of [-1,1])for(const j of [0,1,2]){
 const u=side*.68+(j-1)*.033,i=Math.floor((u+1)*5),p=primaryTitanium.points;
 const v=mix(p[i][1],p[i+1][1],(u+1)*5-i);
 const levels=barrel.map(([y,w,d,x,z])=>[y,(x||0)+u*w*.5,(z||0)+d*.5*v-.28]);
 for(let i=1;i<levels.length;i++){
  const p=new V(levels[i-1][1],levels[i-1][0],levels[i-1][2]),q=new V(levels[i][1],levels[i][0],levels[i][2]);
  const axis=q.clone().sub(p),mid=p.lerp(q,.5),bar=box(mat.bright,mid.x,mid.y,mid.z,.42,axis.length(),.39,titanium);
  bar.quaternion.setFromUnitVectors(new V(0,1,0),axis.normalize());
 }
}
box(mat.struct,-8,191.7,6,23,.72,16,titanium);
box(mat.bright,-6,193.05,2,32,.82,20,titanium);
box(mat.struct,6,194.2,2,.35,2.4,.5,titanium);
addRoofBeacon(titanium,6,195.41,2,1,1.30);
for(const [i,[x,z]] of [[-15,-12],[16,-10],[15,12],[-12,13]].entries())addRoofBeacon(titanium,x,191.55,z,i+1,.96);
mountShaft(titanium,5,titaniumFootingCount);
label('Titanium La Portada',234,206,77,'river');

// Interpretive rooftop helipad; markings and skids use the same deck datum.
const helipad={x:-12,y:193.479,z:2,yaw:-.083};
const padMountOffset=titanium.position.y;
const padMarks=M('#f4eee1',{roughness:.8}),padBorder=M('#e9b45b',{roughness:.81});
const padSurface=new T.Mesh(new T.CylinderGeometry(7.1,7.1,.025,32),M('#333d42',{roughness:.88}));
padSurface.position.set(helipad.x,193.48-padMountOffset,helipad.z);titanium.add(padSurface);
const padLoop=new T.Mesh(new T.RingGeometry(6.78,6.98,48),padBorder);
padLoop.rotation.x=-PI/2;padLoop.position.set(helipad.x,193.501-padMountOffset,helipad.z);titanium.add(padLoop);
for(const x of [-1.32,1.32])box(padMarks,helipad.x+x,193.503-padMountOffset,helipad.z,.25,.005,3.55,titanium);
box(padMarks,helipad.x,193.503-padMountOffset,helipad.z,2.7,.005,.25,titanium);
const padWorld=new V(helipad.x,helipad.y,helipad.z).applyAxisAngle(new V(0,1,0),-.083).add(new V(234,0,77));
const heliFlight=new T.Group();scene.add(heliFlight);heliFlight.visible=false;
const heliCream=M('#e6e7e0',{roughness:.59,metalness:.18}),heliBlue=M('#254e6d',{roughness:.44,metalness:.21});
const heliGlass=M('#25323b',{roughness:.29,metalness:.54}),heliMetal=M('#56646b',{roughness:.33,metalness:.64});
// A shared sky reflection for moving objects, without extra scene renders.
function skyGlazing(material){
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{glassSky:skyTop,glassHorizon:skyLine,glassSun:sunDir});
  shader.fragmentShader='uniform vec3 glassSky,glassHorizon,glassSun;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float edge=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
   vec3 light=mix(glassHorizon,glassSky,smoothstep(0.,.6,ray.y));
   totalEmissiveRadiance+=light*(.07+.29*edge*edge)*smoothstep(-.32,.05,ray.y)
    +vec3(1.,.83,.59)*pow(max(0.,dot(ray,glassSun)),96.)*smoothstep(0.,.16,glassSun.y);
  `);
 };
}
skyGlazing(heliGlass);
skyGlazing(mat.busGlass);
const heliRotor=M('#293038',{roughness:.70}),planeWhite=M('#f0f1eb',{roughness:.54,metalness:.14});
const planeBlue=M('#637685',{roughness:.52,metalness:.16}),engineDark=M('#161f26',{roughness:.8});
const flightSphere=new T.SphereGeometry(1,14,9);
function hull(parent,mat,x,y,z,w,h,d){
 const o=new T.Mesh(flightSphere,mat);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;
}
function flightRod(parent,mat,a,b,r1,r2=r1){
 const x=new V(...a),y=new V(...b),axis=y.clone().sub(x);
 const o=new T.Mesh(new T.CylinderGeometry(r2,r1,axis.length(),8),mat);
 o.position.copy(x).lerp(y,.5);o.quaternion.setFromUnitVectors(new V(0,1,0),axis.normalize());parent.add(o);return o;
}
hull(heliFlight,heliCream,0,1.50,.31,1.25,1.10,2.23);
hull(heliFlight,heliBlue,0,1.10,.34,1.27,.52,2.04);
hull(heliFlight,heliGlass,0,1.91,1.35,1.15,.74,1.30);
hull(heliFlight,heliCream,0,2.48,-.45,.70,.43,.94);
flightRod(heliFlight,heliCream,[0,1.70,-1.15],[0,2.40,-5.85],.52,.14);
box(heliBlue,0,2.83,-5.87,.13,1.35,.67,heliFlight);
box(heliCream,0,2.42,-4.78,2.06,.10,.52,heliFlight);
for(const x of [-.93,.93]){
 flightRod(heliFlight,heliMetal,[x,.10,-1.92],[x,.10,1.84],.086);
 flightRod(heliFlight,heliMetal,[x,.10,1.84],[x,.39,2.15],.085,.063);
 for(const z of [-1.25,1.12])flightRod(heliFlight,heliMetal,[x,.146,z],[x*.72,1.06,z],.077,.066);
}
flightRod(heliFlight,heliMetal,[0,2.75,-.06],[0,3.28,-.06],.10);
const mainRotorGroup=new T.Group();mainRotorGroup.position.set(0,3.28,-.06);heliFlight.add(mainRotorGroup);
for(let i=0;i<4;i++){const blade=new T.Group();blade.rotation.y=i*PI/2;mainRotorGroup.add(blade);box(heliRotor,2.64,0,0,5.22,.060,.24,blade);box(padBorder,5.01,.033,0,.26,.020,.246,blade);}
const tailRotorGroup=new T.Group();tailRotorGroup.position.set(.20,2.71,-5.90);heliFlight.add(tailRotorGroup);
box(heliRotor,0,0,0,.053,1.06,.115,tailRotorGroup);box(heliRotor,0,0,0,.055,.108,1.06,tailRotorGroup);

const planePort=new T.MeshBasicMaterial({color:'#f65756',toneMapped:false});
const planeStarboard=new T.MeshBasicMaterial({color:'#62c59a',toneMapped:false});
const planeTail=new T.MeshBasicMaterial({color:'#e8ebdd',toneMapped:false});
function fixedWing(){
 const p=new T.Group();scene.add(p);p.visible=false;
 hull(p,planeWhite,0,0,.30,1.72,1.72,16.30);hull(p,heliGlass,0,.72,13.96,1.24,.53,1.32);
 for(const side of [-1,1]){
  const wing=new T.Shape();wing.moveTo(0,3);wing.lineTo(15.6,-5.8);wing.lineTo(16.2,-7);wing.lineTo(0,-3.4);wing.closePath();
  const w=new T.Mesh(new T.ShapeGeometry(wing),new T.MeshStandardMaterial({color:'#d7dada',side:T.DoubleSide,roughness:.68}));
  w.rotation.x=PI/2;w.scale.x=side;w.position.y=-.48;p.add(w);
  const tail=new T.Mesh(w.geometry,w.material);tail.rotation.x=PI/2;tail.scale.set(.38*side,.41,.41);tail.position.set(0,.21,-12.6);p.add(tail);
  flightRod(p,planeBlue,[side*5.0,-1.34,-.80],[side*5.0,-1.25,2.05],.82,.98);
  flightRod(p,engineDark,[side*5.0,-1.25,2.05],[side*5.0,-1.25,2.12],.73);
  box(heliGlass,side*1.58,.55,0,.15,.14,15.0,p);
  hull(p,side>0?planePort:planeStarboard,side*15.72,-.44,-5.96,.53,.23,.32);
 }
 const fin=flightRod(p,planeBlue,[0,0,-13.8],[0,4.40,-15.2],1.45,.32);fin.scale.z=.59;
 hull(p,planeTail,0,.48,-16.08,.26,.26,.26);
 return p;
}
const passengerPlanes=[fixedWing(),fixedWing()];
const flightMotion=matchMedia('(prefers-reduced-motion: reduce)');
let heliStart=null,heliElapsed=0,heliPhase='idle';
const heliDuration=42;
const flightFrom=[
 [0,270,265,240],
 [6,138,243,81],
 [11,20,223,20],
 [14,0,215,0],
 [16,0,206,0],
 [22,0,helipad.y,0],
 [27,0,helipad.y,0],
 [30,0,216,0],
 [36,64,247,-116],
 [42,174,266,-177]
];
const flightAxis=new V(0,1,0);
// Time-weighted Hermite segments retain forward speed at navigation points.
// Flatten extrema and hover intervals so the skids never dip below the pad.
function flightCoordinate(i,k,t){
 const a=flightFrom[i-1],b=flightFrom[i],dt=b[0]-a[0],u=(t-a[0])/dt;
 const rate=(p,q)=>(q[k]-p[k])/(q[0]-p[0]);
 const slope=j=>{
  const p=flightFrom[j-1],q=flightFrom[j],r=flightFrom[j+1];
  if(!p)return rate(q,r);
  if(!r)return rate(p,q);
  const left=rate(p,q),right=rate(q,r);
  return left*right<=0?0:2*left*right/(left+right);
 };
 return mix(a[k],b[k],u*u*(3-2*u))+dt*u*(1-u)*((1-u)*slope(i-1)-u*slope(i));
}
function poseAircraft(t,hTime){
 const reduced=flightMotion.matches;
 for(const [i,p] of passengerPlanes.entries()){
  // Long spacing makes the commercial airliners occasional, not a continuous queue.
  const range=182+21*i,lifetime=29+2*i,a=((t+7+77*i)%range+range)%range;
  p.visible=!reduced&&a<lifetime;
  if(!p.visible)continue;
  const direction=i===0?1:-1;
  p.position.set(-220+direction*mix(-1710,1710,a/lifetime),660+72*i,3490+direction*mix(-220,180,a/lifetime));
  p.rotation.y=Math.atan2(3420*direction,400*direction);
 }
 const visible=hTime!==null&&hTime>=0&&hTime<heliDuration;
 heliFlight.visible=visible;
 if(!visible){heliPhase='idle';return;}
 const n=flightFrom.findIndex(q=>q[0]>hTime);
 const x=flightCoordinate(n,1,hTime),y=flightCoordinate(n,2,hTime),z=flightCoordinate(n,3,hTime);
 heliFlight.position.set(x,y,z).applyAxisAngle(flightAxis,helipad.yaw);heliFlight.position.x+=padWorld.x;heliFlight.position.z+=padWorld.z;
 heliPhase=hTime<16?'approach':hTime<22?'descend':hTime<27?'parked':'depart';
 // Turn through the short arc after lifting clear of the pad.
 const turn=sm(1,10,hTime),leave=sm(27,32,hTime),bank=sm(32,41,hTime);
 heliFlight.rotation.order='YXZ';
 heliFlight.rotation.y=helipad.yaw-2.38+.34*turn-1.62*leave-.58*bank;
 heliFlight.rotation.z=reduced?0:.095*Math.sin(PI*turn)-.12*Math.sin(PI*bank);
 heliFlight.rotation.x=reduced?0:.043*(1-sm(9,15,hTime))+.044*sm(30,42,hTime);

 // Integrate the reduced rpm on the pad to avoid reversing the blades.
 const ramp=(start,end)=>{
  const u=clamp((hTime-start)/(end-start),0,1);
  return (end-start)*u*u*(1-.5*u)+Math.max(0,hTime-end);
 };
 const rotorPhase=hTime-.36*(ramp(21.4,22.8)-ramp(26.2,28.5));
 mainRotorGroup.rotation.y=reduced?0:rotorPhase*23;
 tailRotorGroup.rotation.x=reduced?0:rotorPhase*34;
}
function cancelRooftopFlight(){heliStart=null;heliElapsed=0;heliPhase='idle';heliFlight.visible=false;}
function startRooftopFlight(guided=true){
 if(exporting)return;
 if(state.phenomenon!=='none')setPhenomenon('none');
 toggleFilm(false);
 const menus=['#scenesMenu'];
 for(const selector of menus){const menu=document.querySelector(selector);if(menu?.tagName==='DETAILS')menu.open=false;}
 heliElapsed=flightMotion.matches?22.1:0;
 heliStart=state.real;
 if(guided)gotoView('helipad',flightMotion.matches);
 poseAircraft(state.real,heliElapsed);
}

// ASL's coordinated pair is not the Gran Torre / Costanera Center.
// Reserve each parcel before its pavilion or shaft is constructed.
function buildVitacuraPair(specs){
 const skins=[glass('#365976',1119,25,16,1.17),glass('#344f70',1137,24,15,1.13)];
 const edgeStone=M('#a8a39b',{roughness:.66}),edgeSilver=M('#a5b2b7',{roughness:.51,metalness:.18});
 const baseStone=M('#716f68',{roughness:.82}),roofStone=M('#414b54',{roughness:.78});
 return specs.slice(0,2).map((spec,i)=>{
  if(!spec)return null;
  const height=spec.h??(i===0?96:89),a=spec.angle??0,w=spec.w??(i===0?30:29),d=spec.d??(i===0?29:28);
  const tag=i===0?'Torre de la Costanera':'Torre de Vitacura';
  const parcel=planLot(tag,spec.x,spec.z,w,d,a,spec.shift??0);
  if(!parcel)return null;
  const {x,z}=parcel, g=flexible(group(x,z,0,a),height,tag,'vitacuraPair');
  const sign=spec.wing??(i===0?-1:1),coreW=w*.91,coreD=d*.90;
  const foundation=1.25;
  box(baseStone,0,foundation*.5,0,w*.98,foundation,d*.98,g,true);
  box(edgeStone,0,1.18,0,w*.99,.23,d*.99,g);
  const baseCount=g.children.length;
  const blue=skins[i],top=i===0?.969:.942;
  // Seven photo-matched lateral setbacks along one edge; the mirrored
  // companion opens its stepped facade toward the common block.
  const steps=i===0?[.30,.392,.47,.55,.63,.702,.776]:[.28,.367,.443,.53,.615,.696,.795];
  const slope=i===0?.037:.042;
  let width=coreW,ox=0;
  const levels=[[foundation-.06,width,coreD,ox,0],[height*.16,width,coreD,ox,0]];
  for(const [j,f] of steps.entries()){
   const y=height*f;
   levels.push([y-.03,width,coreD*(1-j*.014),ox,0]);
   ox+=sign*coreW*slope*.50;width-=coreW*slope;
   levels.push([y+.03,width,coreD*(1-(j+1)*.014),ox,0]);
  }
  levels.push([height*top,width,coreD*.902,ox,0]);
  towerProfile(g,levels,blue,roofStone,i===0?.085:.046);
  const zfront=-coreD/2-.11, zback=coreD/2+.11;
  // Pale framing along recessed stone-and-glass side of each tower.
  for(const side of [-1,1]){
   const face=side===-1?zfront:zback;
   for(let col=0;col<7;col++){
    const xx=sign*coreW*(.384-col*.105),ends=height*steps[Math.min(col,steps.length-1)];
    const foot=foundation+.15, barb=.27+col*.06;
    const narrow=.70+.14*col,endz=face-side*(narrow-.42)*.5,tint=(col%3===0||i===1&&col===1)?edgeStone:edgeSilver;
    box(tint,xx,(foot+ends)/2,endz,barb,ends-foot,narrow,g);
    box(tint,xx-sign*.31,ends-.1,endz,.86,.34,narrow+.04,g);
   }
   for(const f of i===0?[.14,.215]:[.158,.262]){
    box(edgeStone,-sign*coreW*.09,height*f,face,coreW*.70,.52,.5,g);
   }
  }
  box(edgeStone,sign*width*.423+ox,height*.53,0,.64,height*.80,coreD*.12,g);
  if(i===0){
   towerProfile(g,[[height*.968,width*.99,coreD*.88,ox,0],[height*.987,width*.88,coreD*.84,ox,0],[height,width*.77,coreD*.80,ox,0]],edgeSilver,roofStone,.08);
   for(const rel of [-.29,.28])box(roofStone,ox+width*rel,height+.87,0,.125,2.05,.125,g);
  }else{
   towerProfile(g,[[height*.941,width*.94,coreD*.83,ox,0],[height*.975,width*.85,coreD*.70,ox-sign*.18,0]],blue,roofStone,.03);
   box(edgeStone,ox+sign*width*.31,height*.946,coreD*.07,1.31,height*.107,coreD*.68,g);
   box(roofStone,ox+sign*width*.31,height+.96,coreD*.19,.13,2.12,.13,g);
   box(roofStone,ox-sign*width*.26,height*.998,-coreD*.22,.12,1.22,.12,g);
  }
  addRoofBeacon(g,ox,height+.92,-coreD*.20,1+i,.58);
  mountShaft(g,foundation,baseCount);
  label(i===0?tag:tag+' · 2736',x,height+10,z,spec.view??'sky');
  return {parcel,g,height,name:tag};
 });
}
const parkCores=['#4c7385','#426778','#527583'].map((c,i)=>glass(c,36+i*13,23,10,1.03));
// Real-world references: the three oval towers are a distinct Costanera
// Sur cluster, not another wing of the Costanera Center mall.
const parkSite={x:365,z:64,w:112,d:40,a:.025};
const parkCenter=group(parkSite.x,parkSite.z,0,parkSite.a);stableFootings.push(parkCenter);
reserve(footprint(parkSite.x,parkSite.z,parkSite.w,parkSite.d,parkSite.a,'Parque Titanium y zócalo'));
towerProfile(parkCenter,[[.25,112,40],[5.5,112,40],[6.2,111,39]],glass('#6d7e7e',78,2,22,.79),mat.grass,.21,true);
for(let i=0;i<3;i++){
 const x=parkSite.x+(i-1)*36.2,z=parkSite.z+(i-1)*1.1,h=93+i*.67,g=flexible(group(x,z,6,.019+i*.012),h+6,'Parque Titanium '+(i+1),'park');
 towerProfile(g,[[-.55,31.0,28],[17,32.3,30],[h-4,32.1,29.6],[h,30,28]],parkCores[i],mat.struct,.61,true,parqueOval);
 for(const y of [7.5,48,89])
  towerProfile(g,[[y-.16,32.4,30.2],[y+.1,32.4,30.2]],mat.bright,mat.bright,.61,true,parqueOval);
 box(mat.struct,1,h+1.4,1,15,2.8,15,g,true);
 addRoofBeacon(g,1,h+2.83,-4,i+2,.94);
}
label('Parque Titanium',parkSite.x,112,parkSite.z,'air');
// New Tajamar's block sits diagonally to the model's east–west spine.
// Keep the recognizable open portal, aligned to the mapped block.
const wtcSite={x:61,z:81,w:86,d:32,a:-.94};
const wtc=flexible(group(wtcSite.x,wtcSite.z,0,wtcSite.a),72,'World Trade Center');
wtc.scale.set(.75,1,.65);
reserve(footprint(wtcSite.x,wtcSite.z,wtcSite.w,wtcSite.d,wtcSite.a,'World Trade Center Santiago'));
const wtcStone=M('#c2bec3'),wtcShadow=M('#837e81'),wtcGlass=glass('#4b7786',188,18,22,1.38),wtcMirror=glass('#405c62',92,11,24,1.75),wtcSide=glass('#547589',992,20,5,1.19);
addSnow(wtcStone,false,.82);
box(mat.concrete,0,1.1,1,110,2.2,44,wtc,true);
const wtcFootingCount=wtc.children.length;
// Two wide stone jambs and a continuous lintel make the portal a real opening.
for(const sign of [-1,1]){
 const px=sign*43;
 towerProfile(wtc,[[1,19,36,px,1],[65,19,36,px,1],[67,18,34,px,1]],wtcStone,wtcStone,.34,true);
 towerProfile(wtc,[[4,10,6,px-sign*3,-14.7],[54,10,6,px-sign*3,-14.7]],wtcSide,wtcShadow,.22,true);
}
towerProfile(wtc,[[46,104,37,0,1],[64.8,104,37,0,1],[67,100,35,0,1]],wtcStone,wtcStone,.23,true);
towerProfile(wtc,[[37.5,74,6,1,-13.5],[56.7,88,6,0,-13.5]],wtcGlass,wtcShadow,.16);
towerProfile(wtc,[[3.8,62,21,2,1],[33.8,67,21,2,-.3],[40,66,19,2,-.8]],wtcMirror,wtcShadow,.16);
for(let i=-3;i<=3;i++)box(wtcStone,i*8.4,40.8,-6.9,.84,9.7,.88,wtc,true);
for(const y of [50.4,54.5,58.6]){
 box(wtcStone,0,y,-16.65,85,.46,.55,wtc);
}
for(const x of [-22,23])box(wtcShadow,x,67.9,5,20,2.3,19,wtc,true);
mountShaft(wtc,1,wtcFootingCount);
label('World Trade Center Santiago',wtcSite.x,80,wtcSite.z,'tajamar');
label('Costanera Center',-126,28,53,'station');
const mut=group(83,215,0,.055);stableFootings.push(mut);
reserve(footprint(83,215,100,53.2,.055,'Mercado Urbano Tobalaba'));
const mutBase=glass('#616764',128,5,31,.64),mutOffice=glass('#526d7d',134,21,12,1.12),mutSteel=M('#777874'), plantersMut=M('#5f7350'),mutAmber=M('#82816e');
addSnow(mutSteel);addSnow(plantersMut,false,.61);
towerProfile(mut,[[.3,99,53],[4.2,99,53],[13.6,97,50],[15.2,94,47]],mutBase,mutSteel,.15);
for(const [i,[x,z,h,w,d,lean]] of [[-29,-9,75,25,24,.6],[-5,8,52,21,19,2.2],[20,-10,66,22,22,2.7],[35,7,40,16,16,1.3]].entries()){
 const a=mut.rotation.y,px=mut.position.x+x*Math.cos(a)+z*Math.sin(a),pz=mut.position.z+z*Math.cos(a)-x*Math.sin(a);
 const shaft=flexible(group(px,pz,15,a),h,'Edificio MUT '+(i+1),'mut');
 towerProfile(shaft,[[-.45,w,d],[h-23,w,d],[h-15,w-3,d-1.5,lean]],mutOffice,mutSteel,.11);
 for(const y of [h-7,h-18])box(mutSteel,0,y-15,0,w+.35,.31,d+.35,shaft);
 box(mutSteel,lean,h-14.35,0,w*.61,1.3,d*.67,shaft);
}
box(mutSteel,0,15.5,20,88,1.05,9.6,mut,true);box(plantersMut,-2,16.08,19,85,.42,8.25,mut);
for(const x of [-40,-28,-16,-4,8,20,33,43]) {
 mesh(cylinder,mat.trunk,x,17.2,21.4,.17,2.6,.17,mut);
 mesh(ico,mat.leaf,x,18.6,21.4,1.55,1.5,1.45,mut);
 box(mutAmber,x,.62,-27.4,7.2,1.24,1.13,mut);
}
for(const x of [-38,13,37])box(mat.black,x,2.6,-26.64,7.1,4.6,.3,mut);
box(mat.struct,-25,10.3,-25.87,29,2.15,.19,mut,true);
const mutSignCanvas=document.createElement('canvas');mutSignCanvas.width=448;mutSignCanvas.height=64;
const mutSignCtx=mutSignCanvas.getContext('2d');mutSignCtx.fillStyle='#263131';mutSignCtx.fillRect(0,0,448,64);mutSignCtx.fillStyle='#f3bab3';mutSignCtx.font='600 31px system-ui';mutSignCtx.textAlign='center';mutSignCtx.textBaseline='middle';mutSignCtx.fillText('MERCADO URBANO TOBALABA',224,32);
const mutSignTexture=new T.CanvasTexture(mutSignCanvas);mutSignTexture.colorSpace=T.SRGBColorSpace;
const mutSign=mesh(new T.PlaneGeometry(29,2.1),new T.MeshBasicMaterial({map:mutSignTexture,toneMapped:false}),-25,10.3,-26.01,1,1,1,mut);mutSign.rotation.y=PI;
label('MUT · Mercado Urbano Tobalaba',83,87,215,'street');

const industrial=flexible(group(212,221,0,-.085),123,'Torre de la Industria');
reserve(footprint(212,221,34,36,-.085,'Torre de la Industria'));
const industryGlass=glass('#477688',198,26,10,1.24);
box(mat.concrete,0,.72,0,33.2,1.44,35,industrial,true);
const industryFootingCount=industrial.children.length;
towerProfile(industrial,[[1,33.2,35],[7.2,30,32],[72,30,30],[73,26,28,.9,0],[91,26,28,.9,0],[92,22,25,1.6,0],[106,22,25,1.6,0]],industryGlass,mat.struct,.055);
towerProfile(industrial,[[106.1,22.6,25.1,1.6,0],[118.9,.62,.72,1.2,-.35]],M('#958266',{metalness:.49,roughness:.52}),mat.struct);
box(mat.struct,1.2,121.3,-.34,.28,5.1,.30,industrial);
addRoofBeacon(industrial,1.2,123.85,-.34,4,.92);
mountShaft(industrial,1,industryFootingCount);
label('Torre de la Industria',212,136,221,'street');
// Dedicated landmarks first. Nearby infill adjusts with the same parcel
// reservation system as the rest of the city, never over the sidewalks.
const vitacuraPair=buildVitacuraPair([
 {x:112,z:60,w:31,d:28,angle:-.19,h:88.4,view:'tajamar'},
 {x:139,z:94,w:28,d:24,angle:-.97,h:82,view:'tajamar'}
]);
const wendysCorner=buildEncomenderosCorner({x:147,z:187,angle:-.82});
function buildTajamarAnchor(tag,x,z,w,d,a,h,ccu){
 const parcel=planLot(tag,x,z,w,d,a,0);
 if(!parcel)return null;
 const o=flexible(group(x,z,0,a),h,tag,'tajamarNeighbor'),core=glass(ccu?'#78909a':'#667b8b',ccu?1221:1249,ccu?25:17,ccu?14:12,1.09);
 const stone=M(ccu?'#a39d90':'#a2a49e',{roughness:.67});
 box(stone,0,.74,0,w*.98,1.48,d*.98,o,true);
 const baseCount=o.children.length;
 if(ccu){
  towerProfile(o,[[1.46,w*.91,d*.80],[h-6,w*.91,d*.81],[h,w*.88,d*.78]],core,mat.roof,.055);
  towerProfile(o,[[1.5,w*.31,d*.19,-w*.28,d*.37],[h,w*.31,d*.19,-w*.28,d*.37]],stone,stone,.018);
  for(const x of [-w*.39,w*.39])box(stone,x,h*.53,d*.408,.31,h*.88,.33,o);
 }else{
  towerProfile(o,[[1.48,w*.94,d*.94],[5,w*.93,d*.94],[h-3,w*.90,d*.73],[h,w*.89,d*.73]],core,mat.roof,.075);
  for(const sign of [-1,1])box(stone,sign*w*.421,h*.49,-d*.34,.42,h*.96,.32,o,true);
 }
 mountShaft(o,1.48,baseCount);
 label(tag,x,h+8,z,'tajamar');
 return parcel;
}
const tajamarCcu=buildTajamarAnchor('Edificio CCU',116,117,21,16,-.93,85,true);
const tajamarHotel=buildTajamarAnchor('Hotel DoubleTree',149,217,18,19,-.56,59,false);
// W Santiago / Isidora 3000. Reuse the reserved El Golf lot and its pivot.
function hotelW(g,w,d,h,base){
 const bronze=M('#947058',{metalness:.52,roughness:.36});
 const stone=M('#d3c6ac',{roughness:.64});
 const facade=glass('#304756',816,30,16,1.15);
 towerProfile(g,[[base-.3,w,d],[22,w,d],[23,w*.91,d*.90],[h-7,w*.91,d*.90]],facade,mat.roof,.04);
 towerProfile(g,[[h-7,w*.78,d*.74],[h,w*.78,d*.74]],glass('#42616b',817,25,14),mat.roof,.04);
 band(g,stone,22,w+.8,d+.8,0,0,1.2);
 band(g,bronze,h-6.6,w*.94,d*.94,0,0,1.2);
 box(stone,0,h+.25,0,w*.85,.5,d*.8,g);
 const sign=document.createElement('canvas');sign.width=sign.height=128;
 const ctx=sign.getContext('2d');
 ctx.fillStyle='#262a31';ctx.fillRect(0,0,128,128);
 ctx.fillStyle='#fff';ctx.font='bold 108px serif';ctx.textAlign='center';ctx.fillText('W',64,101);
 const map=new T.CanvasTexture(sign);map.colorSpace=T.SRGBColorSpace;
 const logo=new T.MeshBasicMaterial({map});
 for(const side of [-1,1]){
  const z=side*d*.454;
  for(const x of [-.41,-.31,.31,.41])box(bronze,x*w,(h+15)/2,z,1.15,h-29,.8,g,true);
  for(let y=26;y<h-9;y+=7.6)box(stone,0,y,z,w*.59,.35,1.18,g);
  mesh(new T.PlaneGeometry(6,6),logo,0,h-3.5,side*d*.371,1,1,1,g).rotation.y=side<0?PI:0;
 }
 addRoofBeacon(g,0,h+.65,0,4,.8);
 mountShaft(g,base,1);
}
const villaGlasses=['#587984','#6c8491','#4f6c7d','#8a9a99','#7c8588'].map((c,i)=>glass(c,i*39,18+i*2,7+i,.61));
function office(x,z,w,d,h,i,angle=0,hotel=false){
 const plot=planLot('office '+i,x,z,w+5.5,d+6.5,angle,34);
 if(!plot)return null;
 const g=flexible(group(plot.x,plot.z,0,angle),h,hotel?'Hotel W Santiago':'Edificio El Golf '+i),base=5+rand()*3,top=h-3.5;
 box(i%3?mat.concrete:mat.bright,0,base*.5,0,w+4,base,d+5,g,true);
 if(hotel){
   hotelW(g,w,d,h,base);
   label('Hotel W Santiago',plot.x,h+7,plot.z,'air');
   return g;
 }
 const cut=i%3===1?.25:i%3===0?.36:.09;
 const variant=i%5;
 const heights=[[base-.6,w,d],[h*.48,w,d],[h*.5,w*(variant===1?.82:1),d*(variant===2?.85:1),variant===1?w*.055:0,0],[top,w*(variant===1?.82:1),d*(variant===2?.85:1),variant===1?w*.055:0,0],[h,w*(variant===1?.74:variant===0?.79:.96),d*(variant===2?.80:.92),variant===1?w*.1:0,0]];
 towerProfile(g,heights,villaGlasses[i%5],mat.roof,cut);
 // Recessed lobby and vertical sun screens on the street frontage.
 box(mat.glassRoof,0,base*.46,-d*.5-2.55,w*.68,base*.84,.25,g);
 box(mat.bright,0,base*.84,-d*.5-2.85,w*.73,.32,.76,g);
 for(let k=-3;k<=3;k++)box(mat.struct,k*w*.09,(base+h*.48)/2,-d*.5-.16,.36,h*.48-base,.62,g);
 if(variant===3){
   for(const sign of [-1,1]){
     const shaft=box(mat.concrete,sign*w*.42,(h+base)*.49,sign*d*.40,.6,h-base-1,d*.16,g,true);
     shaft.rotation.y=.07*sign;
   }
 }
 if(variant===2)for(let y=base+3;y<h-4;y+=5.2){
   const setback=sm(h*.48,h*.50,y);
   box(mat.bright,0,y,-d*(.50-.075*setback),w*.63,.22,1.05,g);
 }
 box(mat.struct,w*.12,h+1.9,0,w*.35,3.2,d*.41,g,true);
 if(i%4<2){
   band(g,mat.bright,base+1,w+.65,d+.75,0,0,.62);
   const [,tw,td,tx]=heights[3];
   band(g,mat.bright,top-1,tw+.65,td+.75,tx,0,.62);
 }
 if(i%4===1){for(const sign of [-1,1])box(mat.bright,w*.48*sign,(h+base)/2,d*.502,.48,top-base,.88,g)}
 if(h>=88)addRoofBeacon(g,w*.12,h+3.55,-d*.12,i,.80);
 mountShaft(g,base,1);return g;
}
office(-147,184,34,35,91,2,.08);office(-184,47,42,31,70,4,.13);
office(120,184,36,31,84,1,-.09);office(259,112,34,25,80,8,-.1);
office(-33,169,44,32,69,7);office(134,179,47,35,122,12,.08);office(27,209,43,39,82,2,.07);office(226,210,42,42,107,7,.12);
office(311,179,37,34,93,3);office(367,214,40,37,113,4,0,true);office(448,183,51,46,92,2);
label('El Golf',265,138,202,'street');label('Río Mapocho',46,8,riverZ(46),'river');
const paintedStops=[];
const roadPos=[],walkP=[],walkUV=[],walkInd=[],crossWalkBoxes=[],bridgeRails=[];
// Clear pedestrian lane between the curb and the line of street furniture.
const shops=shopWindows(T,scene,night,blackoutClock,powerGridGLSL);
const sidewalkOffset=2.5;
const cityRamps=[],cityTactile=[],citySeams=[],cityBollards=[],cityBenches=[],cityTreePits=[],streetLeaves=[];
const frontage=[],frontGlass=[],frontDetail=[],fronts=[];
const nearJunction=(x,z)=>crossing.some(q=>Math.abs(x-wing(q,z))<16);
const footCenter=(x,r,side)=>roadZ(x,r)+side*(roads[r].half+sidewalkOffset);

const dash=[],trees=[],trunks=[],lampPosts=[],lampArms=[],lampBulbs=[],nightPools=[],stems=[],crossbars=[],distant=[],blocks=[],zebra=[],sideFurniture=[],chairs=[],stopGlass=[];
function shoulderSurface(x0,x1,r,side,ramp){
 const half=roads[r].half, p=[],uv=[],idx=[];
 const n=Math.ceil((x1-x0)/(ramp?1.8:12));
 
 for(let i=0;i<=n;i++){
  const x=mix(x0,x1,i/n),z=roadZ(x,r),edge=z+side*half;
  const du=Math.min(...crossing.flatMap(cx=>{
   const q=wing(cx,z+side*(half+.8));return [Math.abs(x-(q-9.6)),Math.abs(x-(q+9.6))];
  }));
  const y=(!ramp||i===0||i===n)?.29:mix(.13,.29,sm(1.42,4.1,du));
  // The short inner ramp rises to the uninterrupted walking strip.
  for(const [off,h] of side===1?[[0,y],[2,.29],[4.8,.29]]:[[4.8,.29],[2,.29],[0,y]]){
   p.push(x,h,edge+side*off);uv.push(x*.52,off*.65);
  }
  if(i)for(let j=0;j<2;j++){const k=(i-1)*3+j;idx.push(k,k+1,k+3,k+1,k+4,k+3);}

 }
 const at=walkP.length/3;walkP.push(...p);walkUV.push(...uv);walkInd.push(...idx.map(k=>k+at));
}
for(const [r,{half}] of roads.entries()){
 const z=x=>roadZ(x,r);
 terrainStrips(-1450,1450,145,.09,x=>z(x)-half,x=>z(x)+half,mat.roads);
 for(const side of [-1,1]){
  const intervals=[-1450,...crossing.flatMap(cx=>{
   const x=wing(cx,z(cx)+side*(half+2.4));return [x-6.85,x+6.85];
  }),1450];
  for(let k=0;k+1<intervals.length;k+=2){
   const a=intervals[k],b=intervals[k+1];
   shoulderSurface(a,b,r,side,r===1&&a>=-410&&b<=440);
  }
  terrainStrips(-1450,1450,145,.102,x=>z(x)+side*(half-.68)-.15,x=>z(x)+side*(half-.68)+.15,mat.line);
 }
 for(let x=-1430;x<1430;x+=9){
  if(crossing.some(q=>Math.abs(wing(q,z(x))-x)<11))continue;
  for(const zOff of [-half*.46,0,half*.46]){
   const direction=Math.atan2(1,(z(x+1)-z(x-1))*.5);
   dash.push([x,.105,z(x)+zOff,zOff===0?.27:.18,.035,zOff===0?4:3,direction,zOff===0?'#e1b86b':'#e6e4d8']);
  }
 }
 for(const cx of crossing){
  const zc=z(cx);
  for(let i=-4;i<=4;i++)for(const xOff of [-9.6,9.6])zebra.push([wing(cx,zc)+xOff,.15,zc+i*(half*2/10),3.2,.035,1.18,0]);
  for(const dir of [-1,1]){
   const x=wing(cx,zc)-dir*13.65;
   paintedStops.push([x,.112,z(x)+dir*half*.475,.25,.025,half*.88,0,'#e1ded1']);
  }
 }
 for(let x=-630;x<=700;x+=36)for(const side of [-1,1]){
  const xx=x+(side===1?8:0),zz=z(xx)+side*(half+4.7);
  if(crossing.some(q=>Math.abs(wing(q,zz)-xx)<11))continue;
  const hh=9+[.7,-.2,.2][r];
  lampPosts.push([xx,hh/2,zz,.21,hh,.21]);lampArms.push([xx,hh,zz-side*1.8,.24,.24,3.8]);
  const amber=r===0||((x+630)/36)%3!==1;
  const switchHour=lampSwitchHour(x,r,side);
  lampBulbs.push([xx,hh-.14,zz-side*3.4,.85,.17,1.3,0,amber?'#ffcf8b':'#c2deff',switchHour]);
  nightPools.push([xx,.128,zz-side*6.7,16.3,1,10.8,0,amber?'#ffc296':'#a5ceeb',switchHour]);
  if(r===0&&side===-1)riverLanternData.set([xx,hh-.14,zz-side*3.4,switchHour],Math.round((x+630)/36)*4);
 }
}
for(const cx of crossing){
 const bridge=bridges.includes(cx), za=bridge?-239:roadZ(cx,0)-7,zb=511;
 const dz=zb-za, len=dz*Math.hypot(1,streetSlope), mid=(za+zb)/2, grade=.115;
 const ang=Math.atan(streetSlope);
 const r=box(mat.minor,wing(cx,mid),.002,mid,13.3,.22,len);r.rotation.y=ang;
 for(const s of [-1,1]){
 const gaps=roads.map(({half,id})=>[roadZ(cx,id)-half-5.02,roadZ(cx,id)+half+5.02]);
 if(bridge){const path=riverZ(cx)-riverHalf(cx);gaps.push([path-18,path-8.05]);}
 const cuts=[za,...gaps.sort((u,v)=>u[0]-v[0]).flat(),zb];
 for(let i=0;i+1<cuts.length;i+=2){
  const lo=Math.max(za,cuts[i]),hi=Math.min(zb,cuts[i+1]);if(hi-lo<.12)continue;
  const cc=(lo+hi)*.5;
  crossWalkBoxes.push([wing(cx,cc)+s*8.08,.185,cc,2.68,.205,(hi-lo)*Math.hypot(1,streetSlope),ang]);
 }
 if(bridge){const rz=riverZ(cx), width=2*riverHalf(cx)+18;
 // Rail posts meet the sidewalk at y=.29. Batch all four bridges.
 const length=width*Math.hypot(1,streetSlope);
 for(const y of [.72,1.12,1.57])bridgeRails.push([wing(cx,rz)+s*8.9,y,rz,.12,.10,length,ang]);
 const girder=box(mat.struct,wing(cx,rz)+s*7.7,-.45,rz,.46,1.4,length);girder.rotation.y=ang;
 const bays=Math.ceil(width/3);
 for(let i=0;i<=bays;i++){
  const z=rz+width*(i/bays-.5);
  bridgeRails.push([wing(cx,z)+s*8.9,.93,z,.14,1.29,.14,ang]);
 }
 }
 }
 for(let z=za+8;z<zb;z+=10){
 if(roads.some((_,i)=>Math.abs(roadZ(cx,i)-z)<18))continue;
 dash.push([wing(cx,z),.123,z,.20,.025,3.5,ang,'#d3c299']);
 }
 for(const [ri,{half}] of roads.entries()){
 const z=roadZ(cx,ri),xx=wing(cx,z);
  for(const dir of [-1,1]){
   const stop=z-dir*(half+6.35);
   paintedStops.push([wing(cx,stop)-dir*3.21,.135,stop,5.91,.019,.26,ang,'#e1ded1']);
  }
 for(let a=-5;a<=5;a++)for(const side of [-1,1])zebra.push([xx+a*1.02,0.135,z+side*(half+1),.47,.023,3.1,ang]);
 // Yellow diagonal box-junction grid ("no bloquear cruce") inside each intersection
 const boxW=13.2,boxD=half*2;
 for(let d=-boxW-boxD;d<=boxW+boxD;d+=3.2){
  for(const s of [-1,1]){
   const pts=[];
   for(const [xa,za] of [[-boxW/2,s*(-boxW/2-d)],[boxW/2,s*(boxW/2-d)],[d-s*boxD/2,-boxD/2],[d+s*boxD/2,boxD/2]]){
    if(xa>=-boxW/2-.01&&xa<=boxW/2+.01&&za>=-boxD/2-.01&&za<=boxD/2+.01){
     if(!pts.some(([px,pz])=>Math.hypot(px-xa,pz-za)<.05))pts.push([xa,za]);
    }
   }
   if(pts.length===2){
    const [[x1,z1],[x2,z2]]=pts,cl=Math.hypot(x2-x1,z2-z1);
    if(cl>.8)paintedStops.push([xx+(x1+x2)/2,.128,z+(z1+z2)/2,.18,.016,cl,Math.atan2(x2-x1,z2-z1),'#dfc438']);
   }
  }
 }
 // Rotational pinwheel mast-arm signals: 1 clean galvanized pole per corner extending over the oncoming lane
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const px=xx+sx*8.4,pz=z+sz*(half+2.8);
  const isNS=sx*sz<0; // NE(+1,-1) arm West facing +Z; SW(-1,+1) arm East facing -Z; SE arm North facing -X; NW arm South facing +X
  stems.push([px,2.82,pz,.11,5.74,.11]);
  crossbars.push([px,.34,pz,.38,.12,.38,0,'#2b3136']);
  if(isNS){
   const armLen=5.1,hx=px-sx*(armLen-0.25);
   crossbars.push([px-sx*(armLen*0.5),5.55,pz,armLen,.15,.15,0,'#9aa3a8'],[hx,5.28,pz,.08,.48,.08,0,'#9aa3a8']);
   roadPos.push({x:hx,z:pz,y:4.78,sign:sz,intersection:crossing.indexOf(cx),street:ri,cross:true});
  }else{
   const armLen=6.2,hz=pz-sz*(armLen-0.3);
   crossbars.push([px,5.55,pz-sz*(armLen*0.5),.15,.15,armLen,0,'#9aa3a8'],[px,5.28,hz,.08,.48,.08,0,'#9aa3a8']);
   roadPos.push({x:px,z:hz,y:4.78,sign:sx,intersection:crossing.indexOf(cx),street:ri,cross:false});
  }
 }
 }
}
mesh(geometry(walkP,walkUV,walkInd),mat.concrete);
imesh(B,mat.concrete,crossWalkBoxes);
imesh(B,mat.metal,bridgeRails);
imesh(B,mat.line,paintedStops);
// Interpreted Vitacura / El Golf corridor: shaded benches, small stone tree pits
// and tactile pavers at crossings, all outside the walking strip and traffic lanes.
for(const side of [-1,1]){
 for(const cx of crossing.filter(x=>x>-405&&x<425)){
  const z=roadZ(cx,1)+side*(roads[1].half+2.30),xc=wing(cx,z);
  for(const offset of [-9.6,9.6]){
   const x=xc+offset;
   cityRamps.push([x,.296,z,3.2,.012,.81,.035,'#bfb49b']);
   for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)cityTactile.push([x+i*.47,.309,z+j*.25,.13,.024,.13,0,'#d4ad67']);
   if(Math.abs(x-xc)>9.5)cityBollards.push([x+Math.sign(offset)*2.9,.52,z-side*.46,.14,.78,.14,0,'#777c72']);
  }
 }
 for(let x=-396+side*4;x<427;x+=13){
  const z=roadZ(x,1)+side*(roads[1].half+4.03);
  if(nearJunction(x,z))continue;
  const stopAt=[131,380].some(p=>Math.abs(p-x)<9)&&side>0;
  if(stopAt)continue;

  if(Math.abs(Math.round(x/13))%3===0){
   const xx=x+3.7;
   cityBenches.push([xx,.79,z,1.86,.11,.43,.065,'#8c6951'],[xx,.99,z+side*.17,1.86,.26,.087,.065,'#927059']);
   cityBollards.push([xx-.64,.46,z,.09,.61,.29,0,'#555955'],[xx+.64,.46,z,.09,.61,.29,0,'#555955']);
  }
 }
}
function urbanTree(x,z,s=1){
 const form=rand(), h=(5.3+rand()*2.1)*s, crown=(1.95+rand()*.90)*s;
 const greens=['#557049','#6e7b50','#556d4c','#748254','#516b50','#818356','#616e44'];
 const c=greens[Math.floor(rand()*greens.length)], rot=rand()*4;
 // Keep trunks and crowns out of both carriageways and the cycle path.
 const bank=riverZ(x)-riverHalf(x);
 if(Math.abs(z-roadZ(x,0))<roads[0].half+2.8)z=roadZ(x,0)-roads[0].half-4.1;
 if(x>-230&&x<155&&Math.abs(z-(bank-21.35))<5.4)z=bank-27.4;
 trunks.push([x,h*.37,z,.25*s,h*.74,.25*s,rot]);
 if(form<.12){
  trees.push([x,h*.81,z,crown*.62,h*.47,crown*.57,rot,c],[x+.48*s,h*1.06,z+.12*s,crown*.42,h*.29,crown*.43,rot+.8,c]);
 } else {
  trees.push([x,h,z,crown,h*.34,crown*.83,rot,c],[x-crown*.49,h*.89,z+crown*.25,crown*.61,h*.27,crown*.67,rot+.8,c]);
  if(form>.46)trees.push([x+crown*.37,h*.93,z-crown*.41,crown*.66,h*.26,crown*.64,rot+1.1,c]);
 }
}
for(let x=-970;x<=1040;x+=12+rand()*14){
 for(const side of [-1,1]){
 const lateral=rand(),z=riverZ(x)+side*(riverHalf(x)+(side<0?(x>-230&&x<155?39:19)+lateral*2:7.9+lateral*.7));
 if(!bridges.some(cx=>Math.abs(wing(cx,z)-x)<20))urbanTree(x,z,.75+rand()*.65);
 }
}
for(let x=-625;x<670;x+=14){
 for(const k of [1,2])for(const side of [-1,1]){
 const z=roadZ(x,k)+side*(roads[k].half+4.9);
 if(!crossing.some(q=>Math.abs(x-wing(q,z))<16)&&rand()>.23){
  const mark=trees.length;urbanTree(x,z,.65+rand()*.45);
  if(k===1&&x>-398&&x<432){
   streetLeaves.push(...trees.splice(mark));
   cityTreePits.push([x,.296,z-side*.20,2.25,.065,1.42,.061,'#78695b']);
   citySeams.push([x-1.1,.334,z-side*.20,.075,.028,1.42,.06,'#a9a190'],[x+1.1,.334,z-side*.20,.075,.028,1.42,.06,'#a9a190']);
  }
 }
 }
}
for(let i=0;i<28;i++){
 const x=320+rand()*146,z=16-rand()*29;
 if(z>riverZ(x)+riverHalf(x)+7)urbanTree(x,riverZ(x)+riverHalf(x)+7.9,.6+rand()*.42);
}
for(const [x,r,side] of [[-150,0,1],[-85,2,-1],[512,2,-1]]){
 const z=roadZ(x,r)+side*(roads[r].half+2.9);
 sideFurniture.push([x,3.25,z,9,.20,2.35],[x-4.2,1.6,z,.24,3.2,.25],[x+4.2,1.6,z,.24,3.2,.25],[x+5.4,2,z,.29,3.6,.29]);
 stopGlass.push([x,1.55,z+side*.95,8.4,2.55,.09]);
 chairs.push([x,.60,z+.18,4.6,.20,.55],[x-1.5,.3,z+.18,.20,.6,.42],[x+1.5,.3,z+.18,.20,.60,.42]);
}
const roofs=[],decor=[],parapets=[],hardscape=[],plantbeds=[],blockRand=rng(9123057);
const facRng=rng(71101);

const wallColors=['#8c8579','#aaa598','#beb4a2','#9e958b','#a58b78','#a2a4a0','#848f96','#768a90','#8d8178'];
const roofColors=['#665b53','#715748','#786b60','#80756b','#7f6553','#716d63'];
function placeOn(out,x,y,z,w,h,d,rot,c,ox=0,oz=0){
 out.push([x+ox*Math.cos(rot)+oz*Math.sin(rot),y,z-ox*Math.sin(rot)+oz*Math.cos(rot),w,h,d,rot,c]);
}
function building(x,z,w,d,h,angle,remote=false,kind=0){
 const lot=planLot(remote?'backdrop':'neighborhood',x,z,w+3.6,d+4.1,angle,remote?0:8);
 if(!lot)return;
 x=lot.x;z=lot.z;
 const q=blockRand, c=wallColors[Math.floor(q()*wallColors.length)], dark=roofColors[Math.floor(q()*roofColors.length)];
 const add=(out,y,w,h,d,c,ox=0,oz=0)=>placeOn(out,x,y,z,w,h,d,angle,c,ox,oz);
 if(remote){add(distant,h/2,w,h,d,c); if(h<14&&kind<.48)add(roofs,h+.66,w*1.02,1.32,d*1.03,dark); return;}
 const podium=kind>.42?h<20?Math.min(3.1,h*.3):4.1:2.05;
 add(hardscape,.04,w+3,.22,d+2.5,'#a69f8e');
 add(decor,podium/2,w*1.06,podium,d*1.06,kind>.67?'#8f8981':'#b1a496');
 if(h<13||kind<.25){
  const apex=Math.min(3.2,w*.21,h*.39), upper=Math.max(podium+1,h-apex);
  add(blocks,(upper+podium)*.5,w,upper-podium,d,c);
  add(roofs,upper+apex*.45,w*1.08,apex,d*1.10,dark);
  if(q()>.62)add(decor,upper+apex*.93,1.12,Math.min(1.55,apex),1.23,'#8b7869',w*.19,-d*.16);
 }else if(kind<.63){
  const base=kind<.43?h*.62:h*.78;
  add(blocks,(base+podium)*.5,w,base-podium,d,c);
  add(blocks,(h+base)*.5,w*.74,h-base,d*.86,c,-w*.065,-d*.045);
  add(decor,base+.18,w*1.014,.36,d*1.014,'#9f988c');
  add(decor,h+.52,w*.54,1.05,d*.66,dark,-w*.045,-d*.025);
 }else{
  const terrace=kind>.81&&h>19, step=terrace?h*.56:h*.73;
  add(blocks,(step+podium)*.5,w,step-podium,d,c);
  add(blocks,(h+step)*.5,w*(terrace?.67:.91),h-step,d*(terrace?.74:.95),c,terrace?w*.11:0,-d*.025);
  add(decor,step+.22,w*1.02,.43,d*1.018,'#aba193');
  add(decor,h+.64,w*.59,1.27,d*.46,'#686b68');
  if(terrace&&h<48)for(let y=podium+2.9;y<step;y+=3.51)
   add(parapets,y,w*.61,.29,1.26,'#b3a99a',w*.08,-d*.51);
 }
 if(q()<.5)add(plantbeds,.075,w*.52,.16,2.45,'#6a7551',w*.19,d*.55);
 if(q()<.42)add(decor,2.01,w*.38,.24,1.37,'#66777a',-w*.12,-d*.52);
}
// Walkable frontages inspired by El Golf: street-facing shopfront floors and
// apartment setbacks. Reserve the entire footprint before adding any façade.
for(const side of [-1,1])for(let tx=-353+side*5;tx<=426;tx+=29){
 const z=roadZ(tx,1)+side*(31.2+facRng()*1.8),w=17+facRng()*7,d=21+facRng()*6,a=-.057;
 const h=17+facRng()*30,material=['#b4a899','#a4968b','#b89c84','#a9aeae','#849498','#a1816e'][Math.floor(facRng()*6)];
 const q=planLot('frente peatonal de El Golf',tx,z,w+2.9,d+2.7,a,0);
 if(!q)continue;
 const {x,z:zz}=q;fronts.push(q);
 const face=-side*d/2;
 const add=(out,y,w,h,d,c,v=0,u=0)=>placeOn(out,x,y,zz,w,h,d,a,c,u,v);
 add(frontage,2.3,w,4.6,d,material);
 add(blocks,4.6+(h-4.6)*.5,w*.94,h-4.6,d*.95,material,-side*.25);
 add(frontDetail,h+.25,w*.68,.52,d*.71,'#726e64',side*.85);
 add(frontDetail,4.44,w*1.035,.29,.63,'#c7bfb2',face);
 const bay=w/2;
 for(const sign of [-1,1]){
  const u=sign*bay*.5,type=(fronts.length+(sign>0?1:0))%4;
  const color=['#225650','#913f30','#654738','#324556'][type];
  shops.add(x,zz,a,side,u,face-side*.09,bay-.36,type);
  add(frontDetail,3.43,bay-.31,.12,1.11,color,face-side*.61,u);
  add(frontDetail,3.32,bay-.31,.18,.10,color,face-side*1.12,u);
  for(const edge of [-1,1]){
   add(frontDetail,2.22,.17,4.05,.36,'#726a60',face-side*.14,u+edge*(bay/2-.092));
   add(frontDetail,1.41,.045,.61,.083,'#cba677',face-side*.154,u+edge*bay*.073);
  }
 }
 if(facRng()<.73)for(let y=7.55;y<h-.8;y+=3.24){
  add(frontDetail,y,w*.80,.23,1.02,'#beb1a0',face+.13);
  if(y<h-1.4)add(frontGlass,y+.52,w*.79,.88,.13,'#687b7c',face-side*.32);
 }
}
for(let x=-1460;x<1500;x+=30){
 for(let z=-630;z<878;z+=42){
 const xx=x+(rand()-.5)*17,zz=z+(rand()-.5)*19,rz=riverZ(xx);
 if(zz>rz-riverHalf(xx)-31 && zz<rz+riverHalf(xx)+27)continue;
 if(roads.some(({half},i)=>Math.abs(zz-roadZ(xx,i))<half+14)||crossing.some(q=>Math.abs(xx-wing(q,zz))<17))continue;
 const openPark=xx>-530&&xx<420&&zz<rz&&zz>rz-288;
 if(openPark){
  if((Math.floor(xx/30)+Math.floor(zz/42))%2===0){
   for(let i=0;i<3;i++)urbanTree(xx+(rand()-.5)*17,zz+(rand()-.5)*17,1.08+rand()*.62);
   plantbeds.push([xx,.07,zz,18,.15,12,.25,'#646e49']);
  }
  if(rand()<.92)continue;
 }
 if((xx>-216&&xx<505&&zz>-10&&zz<244)||rand()<.21)continue;
 if((xx < -425&&zz>338&&zz<1510)|| (xx<-700&&zz<-335))continue;
 if(zz>507&&xx>=outerLimits[0]-12&&xx<outerLimits[1]+12)continue;
 const far=Math.abs(xx)>665||zz<-355||zz>450;
 const h=5+rand()**1.55*(openPark?8:far?26:46),w=12+rand()*13,d=13+rand()*12;
 const angle=-.042+(rand()-.5)*.058;
 building(xx,zz,w,d,h,angle,far,blockRand());
 if(!far&&rand()<.29)urbanTree(xx+(rand()-.5)*12,zz+12,.59+rand()*.34);
 }
}
const concretePave=M('#b1a995'), edgeGreen=M('#778363'), softPark=M('#78865e'), redPath=M('#916455');
const lowerPark=(x,y)=>riverZ(x)-riverHalf(x)-y;
const cycleMin=-796,cycleMax=742,bikeTrack=x=>lowerPark(x,16.05), walkTrack=x=>lowerPark(x,10.8);
const cycleBand=(x,dir)=>bikeTrack(x)+dir*.57;
const parkRail=M('#9e584f',{roughness:.68,metalness:.30});
const railSpan=[-812,...bridges.flatMap(cx=>{const x=wing(cx,lowerPark(cx,7.48));return [x-10.4,x+10.4]}),764];
for(let i=0;i<railSpan.length;i+=2){
 const a=railSpan[i],b=railSpan[i+1];
 if(!Number.isFinite(b)||b<=a)continue;
 const n=Math.ceil((b-a)/15);
 terrainStrips(a,b,n,1.15,x=>lowerPark(x,7.55),x=>lowerPark(x,7.39),parkRail);
 terrainStrips(a,b,n,.61,x=>lowerPark(x,7.55),x=>lowerPark(x,7.43),mat.metal);
}
const seated=[],parkLights=[],parkPosts=[],parkBenches=[];
for(let x=-792;x<=745;x+=8){
 const z=lowerPark(x,7.48);
 if(crossing.some(c=>Math.abs(x-wing(c,z))<11)&&bridges.some(c=>Math.abs(x-wing(c,z))<11))continue;
 parkPosts.push([x,.62,z,.09,1.24,.09,.03]);
}
for(let x=-718;x<674;x+=39){
 const z=lowerPark(x,13.5);
 if(bridges.some(c=>Math.abs(x-wing(c,z))<16))continue;
 parkLights.push([x,2.0,z,.14,4,.14],[x,3.98,z+.36,.15,.15,.82]);
 const switchHour=lampSwitchHour(x,3,0);
 lampBulbs.push([x,3.92,z+.69,.39,.135,.38,0,'#c4e5ff',switchHour]);nightPools.push([x,.116,z+.41,4.0,1,5.2,0,'#afd8fa',switchHour]);
 riverLanternData.set([x,3.92,z+.69,switchHour],(40+Math.round((x+718)/39))*4);
 if(x%3){
  if(parkBenches.length%12===0)seated.push([x,lowerPark(x,8.45)]);
  parkBenches.push([x,.55,lowerPark(x,8.45),1.96,.13,.43],[x,.91,lowerPark(x,8.13),1.95,.35,.10]);
  for(const dx of [-.72,.72]){
   parkBenches.push([x+dx,.28,lowerPark(x,8.42),.15,.55,.40]);
   parkBenches.push([x+dx,.67,lowerPark(x,8.16),.096,.69,.12]);
  }
 }
}
const parkMarkings=[];
for(const q of bridges){
 const x=wing(q,bikeTrack(q));
 for(let i=-6;i<=6;i++){
  parkMarkings.push([x+i*.94,.304,bikeTrack(x),.51,.035,2.25,.01,'#dcd3b6']);
  parkMarkings.push([x+i*.94,.306,walkTrack(x),.51,.035,2.70,.01,'#dfdacc']);
 }
}
const shoreRipples=[],srng=rng(204482);
for(let i=0;i<218;i++){
 const x=-852+srng()*1694,side=i%2?-1:1;
 const z=riverZ(x)+side*(riverHalf(x)+.5+srng()*1.85);
 const size=.43+srng()*1.23;
 shoreRipples.push([x,-2.88+srng()*.42,z,size,.19+srng()*.32,size*.78,srng()*PI,'#8f837a']);
}
// Irregular planting beds above the flood line, with gravel bars at the toe.
const bankRand=rng(19403);
for(const side of [-1,1]){
 for(let center=-810;center<750;center+=12+bankRand()*23){
  const length=5+bankRand()*14;
  for(let j=0;j<length;j+=1.5){
   const x=center+j,edge=riverZ(x)+side*riverHalf(x);
   if(bridges.some(c=>Math.abs(x-wing(c,edge))<14))continue;
   const r=.38+bankRand()*.64;
   const foliage=['#455e39','#667d43','#89934f','#a79955','#38584a'];
   shoreRipples.push([x,.25,edge+side*(6.12+bankRand()*.47),r*1.65,r*1.32,.62,bankRand()*.3,foliage[Math.floor(bankRand()*5)]]);
   if(j%4.5===0)shoreRipples.push([x,.51,edge+side*6.14,.39,r*1.95,.38,0,'#547049']);
   if(j<length*.67)shoreRipples.push([x,-2.83,edge+side*(1.7-bankRand()*1.9),r*1.65,r*.81,r,bankRand()*PI,Math.floor(j)%2?'#77695d':'#ac9981']);
  }
 }
}
// Shade the outer promenade in clusters, leaving sightlines across the lawns.
for(let center=-480;center<420;center+=29+bankRand()*27){
 const depth=46+bankRand()*20;
 for(let j=0;j<8;j++){
  const x=center+bankRand()*22,z=lowerPark(x,depth+bankRand()*17);
  if(crossing.some(c=>Math.abs(x-wing(c,z))<19))continue;
  const h=5+bankRand()*6,r=2+bankRand()*2.3;
  trunks.push([x,h*.42,z,.41,h*.84,.41,0]);
  shoreRipples.push([x,h,z,r,r*1.24,r,bankRand()*PI,j%2?'#536d43':'#79874f'],
   [x+r*.52,h*.81,z,r*.79,r*.88,r*.82,0,'#496344']);
 }
}
label('Paseo del Mapocho',65,4.6,walkTrack(65),'river');

addSnow(concretePave);addSurfaceGrain(concretePave,1);
terrainStrips(-838,775,96,.076,x=>lowerPark(x,12.8),x=>lowerPark(x,9.1),concretePave);
terrainStrips(-815,760,94,.058,x=>lowerPark(x,17.2),x=>lowerPark(x,14.9),redPath);
terrainStrips(-490,445,62,.049,x=>lowerPark(x,31)-6*Math.sin(x/46),x=>lowerPark(x,29)-6*Math.sin(x/46),concretePave);
for(let x=-700;x<760;x+=9.5){
 const z=lowerPark(x,16.05);dash.push([x,.088,z,1.8,.019,.085,.043,'#e1c8b3']);
 if(x%4<2)sideFurniture.push([x,.72,lowerPark(x,8.7),.100,1.4,.108,.02]);
}
for(const [x,z,w,h] of [[-131,64,32,21],[-211,58,27,14],[-237,113,30,42],[190,113,24,23],[306,85,34,23],[410,77,47,24],[-77,208,34,45],[-153,187,37,43],[-205,205,32,49],[70,199,38,48],[183,206,25,55],[418,215,39,29],[498,126,25,35],[-285,119,22,29],[-302,162,24,34],[534,97,29,55],[567,96,22,35],[365,104,18,34],[-330,64,28,32],[103,224,19,28]]){
 building(x,z,w,15+rand()*9,h,.035,false,blockRand());
}
for(const [x,z,w,d] of [[-161,93,28,17],[102,32,26,6],[273,41,26,12],[347,92,26,24],[452,76,37,22],[194,190,27,19]]){
 if(scanLot(footprint(x,z,w,d)))continue;
 box(edgeGreen,x,.07,z,w,.21,d);box(softPark,x,.19,z,w*.82,.11,d*.79);
 for(let i=0;i<5;i++)urbanTree(x+(rand()-.5)*w*.8,z+(rand()-.5)*d*.76,.48+rand()*.3);
}
const roofGeo=geometry(
 [-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5,-.29,.57,0,.29,.57,0],
 null,[0,4,1,1,4,5,1,5,2,2,5,3,3,5,4,3,4,0]
);
function signage(text,x,z,angle=0,parent=scene,overhead=false){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=88;
 const g=canvas.getContext('2d');
 g.fillStyle='#15537a';g.fillRect(0,0,512,88);
 g.strokeStyle='#ebf1ed';g.lineWidth=4;g.strokeRect(5,5,502,78);
 g.fillStyle='#faf6ec';g.font='600 42px system-ui';g.textAlign='center';g.textBaseline='middle';
 g.fillText(text,256,45,472);
 const tx=new T.CanvasTexture(canvas);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 const holder=new T.Group();holder.position.set(x,0,z);holder.rotation.y=angle;parent.add(holder);
 const faceMat=new T.MeshBasicMaterial({map:tx});
 const w=overhead?6.4:4.6,h=overhead?1.12:.80,y=overhead?6.35:4.15;
 // Backing plate + front and back readable faces (never mirrored)
 box(mat.struct,0,y,0,w+.08,h+.08,.08,holder);
 mesh(new T.PlaneGeometry(w,h),faceMat,0,y,.045,1,1,1,holder);
 const back=mesh(new T.PlaneGeometry(w,h),faceMat,0,y,-.045,1,1,1,holder);back.rotation.y=PI;
 if(overhead){
  for(const s of [-1,1])box(mat.struct,s*4.55,3.45,0,.24,7.0,.24,holder);
  box(mat.struct,0,y,0,9.3,.20,.20,holder);
 }else{
  box(mat.struct,0,y*.5-.025,0,.14,y+.05,.14,holder);
  box(mat.signal,0,.33,0,.26,.10,.26,holder);
 }
}
for(const [i,x] of [[0,-80],[0,240],[1,85],[1,390],[2,-100],[2,235]]){
 const ang=-Math.atan2(roadZ(x+2,i)-roadZ(x-2,i),4);
 signage(roadName[i],x,roadZ(x,i)+(roads[i].half+2.55),ang);
}
function batchBins(es,geo,ma,size=300,cast=false){
 const bins=new Map();
 for(const e of es){const key=Math.floor(e[0]/size)+','+Math.floor(e[2]/size);if(!bins.has(key))bins.set(key,[]);bins.get(key).push(e)}
 return [...bins.values()].map(a=>imesh(geo,ma,a,{shadow:cast}));
}
const blockMat=M('#dddddd');
blockMat.customProgramCacheKey=()=>'sanh-block-mat';
blockMat.onBeforeCompile=shader=>{
 shader.uniforms.uLightClock=cityLightClock;shader.uniforms.blackoutClock=blackoutClock;
 shader.vertexShader='varying vec2 vBrick;varying vec2 vSeed;varying float vWall;varying vec2 vSize;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBrick=uv;vSeed=instanceMatrix[3].xz;vWall=1.-abs(normal.y);vSize=vec2(length(instanceMatrix[0].xyz)*(1.-abs(normal.x))+length(instanceMatrix[2].xyz)*abs(normal.x),length(instanceMatrix[1].xyz));');
 shader.fragmentShader=powerGridGLSL+'varying vec2 vBrick;varying vec2 vSeed;varying float vWall;varying vec2 vSize;uniform float uLightClock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 div=max(vec2(2.,1.),floor(vSize/vec2(3.15,3.55)));
 vec2 q=vBrick*div;vec2 f=fract(q);vec2 fw=min(fwidth(q),vec2(.28));
 float fade=1.-smoothstep(.48,1.22,max(fwidth(q.x),fwidth(q.y)));
 float typing=fract(sin(dot(vSeed,vec2(.127,.933)))*917.4);
 float frame=.11+typing*.15;
 float win=smoothstep(frame-fw.x,frame+fw.x,f.x)*(1.-smoothstep(1.-frame-fw.x,1.-frame+fw.x,f.x))
 *smoothstep(.25-fw.y,.25+fw.y,f.y)*(1.-smoothstep(.80-fw.y,.80+fw.y,f.y))*fade*vWall;
 float sill=(1.-smoothstep(.035,.06+fw.y,abs(f.y-.20)))*fade*vWall;
 float recess=1.-smoothstep(.0,.18,vBrick.y);
 diffuseColor.rgb*=1.-.37*recess*vWall;
 vec3 glazing=mix(vec3(.044,.079,.108),vec3(.18,.25,.31),vBrick.y);
 diffuseColor.rgb=mix(diffuseColor.rgb,glazing,win*.9);
 diffuseColor.rgb*=1.-.14*vWall*(1.-fade);
 diffuseColor.rgb*=1.+sill*.23;
 `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 float a=fract(sin(dot(floor(q)+vSeed,vec2(17.13,41.77)))*4414.4);
 float houseSeed=fract(sin(dot(floor(vSeed*.012),vec2(45.79,19.14)))*8345.34);
 float start=18.12+.69*houseSeed+.44*a;
 float home=smoothstep(start,start+.19,uLightClock);
 totalEmissiveRadiance+=vec3(.6,.42,.22)*win*step(.77,a)*home*.84*cityPower(vSeed);
 `);
};
const cityNeutral=M('#ffffff');addSnow(cityNeutral,false,.91);
// Lots, courtyards and their routes share the same boundary data. These roads
// visibly connect but are decorative: the simulated fleet keeps its own lanes.
const suburbRoads=[],suburbPads=[],suburbWalls=[],suburbRoofs=[],suburbLeaf=[],suburbTrunks=[],suburbYards=[],suburbPlans=[];
const subR=rng(51384893), subAngle=Math.atan(streetSlope);
const [outerA,outerB,outerC,outerD]=outerLimits;
const placeStrip=(out,x,z,y,w,d,a,c)=>out.push([x,y,z,w,.12,d,a,c]);
for(const [i,z] of outerRows.entries()){
 const a=i===0?leftOfGrid(z):outerA,b=outerB;
 placeStrip(suburbRoads,(a+b)/2,z,.065,b-a,i===0?8:9.7,0,i%3===1?'#747775':'#777875');
 const cuts=[a,...outerColumns.map(cx=>wing(cx,z)).filter(x=>x>a+8&&x<b-8).flatMap(x=>[x-6.2,x+6.2]),b];
 for(let j=0;j+1<cuts.length;j+=2) if(cuts[j+1]-cuts[j]>1)
  for(const side of [-1,1])if(z+side*5.82>outerC)
   placeStrip(suburbPads,(cuts[j]+cuts[j+1])/2,z+side*5.82,.129,cuts[j+1]-cuts[j],2.30,0,'#b7b0a3');
}
function leftOfGrid(z){return Math.min(outerA,wing(outerColumns[0],z)-6);}
for(const [i,col] of outerColumns.entries()){
 const a=i>=7?outerRows[1]-3:outerC,b=outerD,m=(a+b)/2;
 placeStrip(suburbRoads,wing(col,m),m,.03,i<7?10:8.3,(b-a)*Math.hypot(1,streetSlope),subAngle,'#737673');
 for(let j=0;j<outerRows.length-1;j++){
  const lo=outerRows[j]+5.1,hi=outerRows[j+1]-5.1,z=(lo+hi)/2;
  if(lo<a)continue;
  for(const side of [-1,1])if(wing(col,z)+side*6.0>=outerA)
   placeStrip(suburbPads,wing(col,z)+side*6,z,.128,2.3,(hi-lo)*Math.hypot(1,streetSlope),subAngle,'#b9b4a6');
 }
}
const subWall=['#d4c4ac','#b2aa9a','#baa899','#b7b6ad','#c4b59d','#a8adb0','#af9b86','#b8b7a9','#968980'];
const subRoof=['#886752','#8a7f6c','#9a7760','#88867c','#8a7368','#a88768','#8e7d71'];
const subLeaf=['#657657','#6c7656','#78815f','#5b6951','#81866a'];
const nearHills = (x,z)=>x< -365 || (x>1135&&z>930);
function addSubBlock(q,h,form){
 const {x,z,w:qw,d:qd}=q,w=qw-2,d=qd-2;
 const c=subWall[Math.floor(subR()*subWall.length)],r=subRoof[Math.floor(subR()*subRoof.length)];
 const h0=form>.68&&h>16 ? h*.67:h;
 placeOn(suburbWalls,x,h0/2,z,w,h0,d,subAngle,c);
 if(h0<h){
  placeOn(suburbWalls,x,h0+(h-h0)/2,z,w*.81,h-h0,d*.73,subAngle,c,-w*.037,d*.03);
  placeOn(suburbRoofs,x,h+.25,z,w*.50,.5,d*.46,subAngle,r);
 }else if(h<12&&form<.52){
  placeOn(suburbRoofs,x,h+.24,z,w*1.045,.48,d*1.045,subAngle,r);
  placeOn(suburbRoofs,x,h+.87,z,w*.80,1.1,d*.84,subAngle,r);
 }else{
  placeOn(suburbRoofs,x,h+.23,z,w*1.02,.46,d*1.02,subAngle,r);
  if(h>11&&form<.68)placeOn(suburbRoofs,x,h+.86,z,w*.22,1.35,d*.27,subAngle,r,w*.26,-d*.15);
 }
}
for(let j=0;j<outerRows.length-1;j++)for(let i=0;i<outerColumns.length;i++){
 const south=outerRows[j]+8.8,north=outerRows[j+1]-8.8,z0=(south+north)/2;
 const lo=Math.max(outerA+4,wing(outerColumns[i],z0)+8.4),hi=i+1<outerColumns.length?wing(outerColumns[i+1],z0)-8.4:outerB-5;
 if(hi-lo<23)continue;
 const lawn=(i*7+j*5)%17===0, rich=.44+noise(i*.56,j*.72)*.65;
 const subC=(i+j)%4===2?'#a29d85':(i+j)%3===1?'#ada58f':'#b1a58f';
 placeOn(suburbYards,(lo+hi)/2,.018,z0,hi-lo,.14,north-south,subAngle,lawn?'#778363':subC);
 // Two street-facing rows, with an open interior for planted courts.
 for(const side of [-1,1]){
  const n=Math.floor((hi-lo)/24),stride=(hi-lo)/n;
  for(let k=0;k<n;k++){
   const u=lo+(k+.5)*stride,v=z0+side*((north-south)/2-13.2);
   const x=u+(v-z0)*streetSlope,z=v+(subR()-.5)*2.2;
   if(lawn||(j>5&&subR()<.14+j*.036)||nearHills(x,z))continue;
   const w=stride*(.56+subR()*.28),d=14+subR()*7;
   const form=subR(), t=sm(660,1435,z), local=1-sm(720,1050,Math.abs(x-120));
   const h=4.9+subR()**1.44*(9+local*(14-7*t)*rich)+(form>.87?7*local:0);
   const q=planLot('manzana de fondo',x,z,w+2,d+2,subAngle,0);
   if(q){suburbPlans.push(q);addSubBlock(q,h,form);}
  }
 }
 for(let k=0;k<Math.floor((hi-lo)/13);k++){
  const x=mix(lo+7,hi-7,subR()),z=z0+(subR()-.5)*(lawn?(north-south)*.7:18);
  const width=2.15+subR()*2.5, h=2.9+subR()*3.1;
  if(nearHills(x,z)||outerUse(x,z)||suburbPlans.some(q=>insideLot(q,x,z,width*.75)))continue;
  placeOn(suburbTrunks,x,h*.31,z,.24,h*.62,.24,0,'#766655');
  placeOn(suburbLeaf,x,h*.74,z,width,h*.63,width*.94,subR()*TAU,subLeaf[Math.floor(subR()*subLeaf.length)]);
 }
}
imesh(B,M('#ffffff',{roughness:.95}),suburbRoads);
imesh(B,M('#ffffff'),suburbPads);
batchBins(suburbYards,B,M('#ffffff'),725);
batchBins(suburbWalls.concat(distant),B,blockMat,520);
batchBins(suburbRoofs,B,cityNeutral,660);
batchBins(suburbTrunks,B,M('#ffffff'),800);
batchBins(suburbLeaf,icoLite,M('#ffffff',{roughness:.93}),660);
batchBins(blocks,B,blockMat,325,true);
batchBins(roofs,roofGeo,cityNeutral,500,true);batchBins(decor,B,cityNeutral,350,true);
batchBins(hardscape.concat(plantbeds,frontDetail),B,cityNeutral,480);
// Preserve the canopy silhouettes from afar, simplify the low banks.
const shoreFine=batchBins(shoreRipples,icoLite,cityNeutral,210);
const shoreCoarse=batchBins(shoreRipples.filter((q,i)=>q[1]>2||i%4===0),icoLite,cityNeutral,475);
const parkProps=[];
function parkBlock(x,y,z,w,h,d,c,angle=0){parkProps.push([x,y,z,w,h,d,angle,c]);}
// Play terraces next to the outer path, with timber towers and swings.
for(const x of [-136,90,267]){
 const z=lowerPark(x,43)+Math.sin(x/46)*-6;
 parkBlock(x,.055,z,19,.13,11,'#c09766');
 parkBlock(x+6,.062,z+8,2,.13,6,'#cfb893');
 for(const s of [-1,1]){
  for(const b of [-1,1])parkBlock(x-4+s*1.05,1.55,z+b*1.05,.18,3.1,.18,'#805335');
  parkBlock(x+4+s*2.7,1.63,z,.18,3.26,.18,'#247575');
  for(const b of [-1,1])parkBlock(x+4+s*1.2+b*.35,2,z,.047,2.43,.047,'#434750');
  parkBlock(x+4+s*1.2,.78,z,.83,.14,.44,'#ce5831');
 }
 parkBlock(x+4,3.23,z,5.7,.19,.23,'#eda53b');
 parkBlock(x-4,3.17,z,2.9,.27,2.9,'#277a79');
 parkBlock(x-4,1.45,z,2.3,.24,2.3,'#cb5739');
 for(let k=0;k<8;k++)parkBlock(x-5.3-.34*k,1.34-.16*k,z,.37,.22,1.43,'#dc963a');
 for(let k=0;k<7;k++)parkBlock(x-2.84,.32+k*.30,z,.10,.09,1.54,'#39878a');
 for(const side of [-1,1])parkBlock(x-2.84,1.13,z+side*.77,.12,2.26,.12,'#39878a');
}
// Basketball courts, painted perimeter, key, backboards and rims.
for(const x of [-72,358]){
 const z=lowerPark(x,48);
 parkBlock(x,.07,z,29,.15,16,'#446f71');
 parkBlock(x,.151,z,.12,.02,15,'#f3e9d0');
 for(const s of [-1,1]){
  parkBlock(x,.151,z+s*7.5,28,.02,.13,'#f3e9d0');
  parkBlock(x+s*14,.151,z,.13,.02,15,'#f3e9d0');
  parkBlock(x+s*11,.155,z,5.8,.02,4.9,'#b86445');
  parkBlock(x+s*14.3,1.91,z,.19,3.82,.19,'#374b52');
  parkBlock(x+s*13.65,3.5,z,1.4,.12,.12,'#374b52');
  parkBlock(x+s*13,3.58,z,.11,1.16,1.87,'#ece5d9');
  for(let k=0;k<12;k++){
   const a=k*PI/6;
   parkBlock(x+s*12.66+.27*Math.sin(a),3.22,z+.27*Math.cos(a),.16,.05,.05,'#ef6238',a);
  }
 }
}
const parkCells=cellCulling(T);
const parkPropsMesh=imesh(B,cityNeutral,parkProps);
parkCells.register(parkPropsMesh,parkProps,430);
const shopDisplay=shops.build();
batchBins(frontage,B,cityNeutral,430,true);

const groundGlass=M('#ffffff',{roughness:.35,metalness:.24,emissive:'#c4a177',emissiveIntensity:.015});
batchBins(frontGlass,B,groundGlass,430);
for(const e of [cityRamps,cityTactile,citySeams,cityBollards,cityBenches,cityTreePits])if(e.length)imesh(B,cityNeutral,e);

batchBins(parkPosts.concat(parkLights,lampArms),B,mat.metal,430);
batchBins(parkBenches,B,M('#776258'),430);
batchBins(parkMarkings,B,M('#ffffff'),550);
const closeParapets=batchBins(parapets,B,cityNeutral,380);

batchBins(dash,B,M('#ffffff'),520);batchBins(zebra,B,mat.line,410);
// Wind bends the crown more than the base. Reuse one clock across batches.
const leafWind={value:0},seasonIndex={value:0};
function selectSeason(value){
 state.season=value;
 el('season').value=value;
 // Meteorological seasons in the southern hemisphere, December through February first.
 const index=seasonOf(value);
 seasonIndex.value=index;
 mat.grass.color.set(['#777641','#827041','#596643','#619143'][index]);
 mat.grass2.color.set(['#948451','#947749','#697356','#789c54'][index]);
 sun.shadow.needsUpdate=true;
}
function canopyMotion(material){
 const previous=material.onBeforeCompile;
 const key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'-canopy-season';
 material.onBeforeCompile=shader=>{
  previous.call(material,shader);
  shader.uniforms.gustTime=sec;
  shader.uniforms.gustScale=leafWind;
  shader.uniforms.seasonIndex=seasonIndex;
  shader.fragmentShader='varying float deciduous; uniform float seasonIndex;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 leaves=diffuseColor.rgb;
   if(seasonIndex==1.)leaves=mix(vec3(.32,.064,.014),vec3(.72,.37,.044),deciduous);
   if(seasonIndex==2.)leaves=vec3(.094,.102,.063);
   if(seasonIndex==3.)leaves=diffuseColor.rgb*vec3(1.32,1.72,1.06)+vec3(.018,.046,.003);
   diffuseColor.rgb=mix(diffuseColor.rgb,leaves,smoothstep(.19,.54,deciduous));
  `);
  shader.vertexShader='varying float deciduous;uniform float gustTime,gustScale,seasonIndex;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #ifdef USE_INSTANCING
    vec2 root=instanceMatrix[3].xz;
    deciduous=fract(sin(dot(floor(root*.65),vec2(11.7,37.1)))*43758.54);
    if(seasonIndex==2.)transformed*=1.-.34*smoothstep(.19,.54,deciduous);
    float wave=sin(dot(root,vec2(.093,.042))+gustTime*1.41);
    transformed.x+=wave*gustScale*smoothstep(-.8,.92,position.y);
   #endif
   #include <project_vertex>`);
 };
}
canopyMotion(mat.leaf);
const canopiesHi=batchBins(trees,ico,mat.leaf,290,true),canopiesLow=batchBins(trees,icoLite,mat.leaf,290);
canopiesLow.forEach(o=>o.visible=false);
const streetLeafGeo=new T.IcosahedronGeometry(1,2), leafPos=streetLeafGeo.attributes.position;
for(let i=0;i<leafPos.count;i++){
 const x=leafPos.getX(i),y=leafPos.getY(i),z=leafPos.getZ(i);
 const q=.96+.09*Math.sin(21*x+9*y)*Math.cos(12*z-5*y)+.115*Math.sin(8*z+5*x)*Math.cos(6*y+3*x);
 leafPos.setXYZ(i,x*q,y*q,z*q);
}
streetLeafGeo.computeVertexNormals();
const leafyQuality=M('#819375',{roughness:.94});
leafyQuality.customProgramCacheKey=()=>'sanh-leafy-quality';
leafyQuality.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 twig;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntwig=position;');
 shader.fragmentShader='varying vec3 twig;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float flora=.54+.19*sin(twig.x*50.+twig.z*66.)*sin(twig.y*35.)+.16*sin(twig.y*7.+twig.x*13.);
  diffuseColor.rgb*=mix(vec3(.73,.77,.63),vec3(1.25,1.18,.94),flora);
 `);
};
canopyMotion(leafyQuality);
const streetLeafClose=batchBins(streetLeaves,streetLeafGeo,leafyQuality,180,true);
const streetLeafFar=batchBins(streetLeaves,ico,mat.leaf,180);streetLeafFar.forEach(t=>t.visible=false);
const terrainLOD=[...canopiesHi.map((o,i)=>[o,canopiesLow[i],o.boundingSphere.center.clone(),false]),...streetLeafClose.map((o,i)=>[o,streetLeafFar[i],o.boundingSphere.center.clone(),true])];batchBins(trunks,cylinder,mat.trunk,350);
batchBins(lampPosts,cylinder,mat.metal,430);
imesh(B,mat.metal,sideFurniture);imesh(B,mat.glassRoof,stopGlass);imesh(B,mat.struct,chairs);
imesh(cylinder,M('#9aa3a8',{metalness:.45,roughness:.42}),stems);imesh(B,M('#ffffff',{metalness:.42,roughness:.45}),crossbars);
const switchAttrib=(entries,instanced)=>new (instanced?T.InstancedBufferAttribute:T.Float32BufferAttribute)(new Float32Array(entries.map(s=>s[8])),1);
const bulbMat=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false});
bulbMat.customProgramCacheKey=()=>'sanh-lamp-bulb';
bulbMat.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,{cityLightClock,eclipseAmount,blackoutClock});
 shader.vertexShader='attribute float switchHour;varying float lampStart;varying vec2 gridPlace;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlampStart=switchHour;gridPlace=instanceMatrix[3].xz;');
 shader.fragmentShader=lampLevelGLSL+'varying float lampStart;varying vec2 gridPlace;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.39,1.,lampLevel(lampStart,gridPlace));');
};
const bulbGeo=B.clone();bulbGeo.setAttribute('switchHour',switchAttrib(lampBulbs,true));
imesh(bulbGeo,bulbMat,lampBulbs);
riverLanterns.needsUpdate=true;
const ppool=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{wet,cityLightClock,eclipseAmount,blackoutClock},
vertexShader:`attribute float switchHour;varying float lampStart;varying vec2 st,gridPlace;varying vec3 glowTint;void main(){st=uv;glowTint=instanceColor;lampStart=switchHour;gridPlace=instanceMatrix[3].xz;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position.x,0.,position.y,1.);}`,
fragmentShader:`${lampLevelGLSL}varying float lampStart;varying vec2 st,gridPlace;varying vec3 glowTint;uniform float wet;void main(){float d=length(st-.5)*2.;gl_FragColor=vec4(glowTint,pow(max(0.,1.-d),2.)*lampLevel(lampStart,gridPlace)*(.57+wet*.17));
#include <colorspace_fragment>
}`});
const poolGeo=new T.PlaneGeometry(1,1);poolGeo.setAttribute('switchHour',switchAttrib(nightPools,true));
const poolMesh=imesh(poolGeo,ppool,nightPools,{receive:false});

// Optics for existing emitters, not extra scene lights. Depth testing hides each
// halo behind buildings or trees, and projected size decreases with distance.
const haloGeo=new T.BufferGeometry(), haloPos=[],haloTint=[];
for(const s of lampBulbs){haloPos.push(s[0],s[1]-.13,s[2]);const c=new C(s[7]);haloTint.push(c.r,c.g,c.b);}
haloGeo.setAttribute('position',new T.Float32BufferAttribute(haloPos,3));haloGeo.setAttribute('tint',new T.Float32BufferAttribute(haloTint,3));haloGeo.setAttribute('switchHour',switchAttrib(lampBulbs,false));
const haloSize={value:1};
const haloMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{wet,haloSize,cityLightClock,eclipseAmount,blackoutClock},
vertexShader:`attribute float switchHour;attribute vec3 tint;varying vec3 lampTint;varying float attenuation,lampStart;varying vec2 gridPlace;uniform float haloSize;void main(){
 vec4 mv=modelViewMatrix*vec4(position,1.);float d=max(1.,-mv.z);lampTint=tint;lampStart=switchHour;gridPlace=position.xz;attenuation=1.-smoothstep(420.,1820.,d);
 gl_Position=projectionMatrix*mv;gl_PointSize=clamp(haloSize*8.2/d,4.5,33.);
}`,
fragmentShader:`${lampLevelGLSL}varying vec3 lampTint;varying float attenuation,lampStart;varying vec2 gridPlace;uniform float wet;void main(){
 float r=length(gl_PointCoord-.5)*2.;float a=(.31*exp(-r*r*7.)+.71*exp(-r*r*44.))*(1.-smoothstep(.67,1.,r));
 gl_FragColor=vec4(lampTint,a*attenuation*lampLevel(lampStart,gridPlace)*(.82+.18*wet));
 #include <colorspace_fragment>
}`});
const lampHalos=new T.Points(haloGeo,haloMat);scene.add(lampHalos);
lampHalos.onBeforeRender=(rr,ss,cc)=>{haloSize.value=rr.domElement.height*.5*cc.projectionMatrix.elements[5];};
const redMat=new T.MeshBasicMaterial({color:'#9c2728'}), greenMat=new T.MeshBasicMaterial({color:'#3a8159'}), goldMat=new T.MeshBasicMaterial({color:'#b47736'});
const signals=[];
const signalGlass=new T.SphereGeometry(1,5,4);
for(const s of roadPos){
 const {x,z,sign,y:sy=4.78}=s;box(mat.signal,x,sy,z,s.cross?.46:.34,1.16,s.cross?.34:.46);
 const lens=(m,dy)=>s.cross?mesh(signalGlass,m,x,sy+dy,z-sign*.19,.135,.135,.075):mesh(signalGlass,m,x-sign*.19,sy+dy,z,.075,.135,.135);
 signals.push({...s,lamps:[lens(redMat,.34),lens(goldMat,0),lens(greenMat,-.34)]});
}
const signalColors=['#ff5146','#ffbe44','#65ffac'].map(x=>new C(x));
const signalDim=['#4e2223','#453821','#26543b'].map(x=>new C(x));
const signalBatch=new T.InstancedMesh(signalGlass,new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false}),signals.length*3);
signals.forEach((a,i)=>a.lamps.forEach((l,j)=>{
 l.updateMatrix();signalBatch.setMatrixAt(i*3+j,l.matrix);signalBatch.setColorAt(i*3+j,signalDim[j]);l.removeFromParent();
}));
signalBatch.computeBoundingSphere();scene.add(signalBatch);

// Only the segment visible in this scale model is reconstructed. No service status is implied.
const cableSteel=M('#626e74',{metalness:.32,roughness:.64}),cableDark=M('#303b42',{metalness:.26,roughness:.52}), shelter=M('#a6b0ad',{metalness:.39,roughness:.52}), stationCurtain=glass('#465e6d',35,3,12,.71);
const stationRoof=M('#59676e',{metalness:.53,roughness:.47});addSnow(stationRoof,false,.9);
const lightM=new T.MeshBasicMaterial({color:'#ffe5bc',toneMapped:false});
function brace(m,a,b,w,d=w,parent=scene){
 const aa=new V(...a),bb=new V(...b),mid=aa.clone().lerp(bb,.5);
 const beam=box(m,mid.x,mid.y,mid.z,w,aa.distanceTo(bb),d,parent,true);
 beam.quaternion.setFromUnitVectors(new V(0,1,0),bb.sub(aa).normalize());return beam;
}
const shell=group(stationAnchor[0],stationAnchor[2],0,Math.atan2(stationAnchor[0]-cableBend[0],stationAnchor[2]-cableBend[2]));
reserve(footprint(-22.4,72.6,24.5,28.5,.652,'Acceso Canal San Carlos'));
box(mat.concrete,-2.1,1.45,8.6,23.6,2.9,27.2,shell,true);
box(mat.bright,-7,5.1,12,9,7.8,13,shell,true);
box(stationCurtain,-7,5.2,4.8,8.3,6.1,.35,shell);
box(mat.bright,-7,9.1,12,10,.55,14,shell,true);
box(mat.concrete,4,4.25,15,4.2,8.5,8,shell,true);
box(cableDark,4,5.65,18.1,3.4,5.9,1.2,shell);
for(const side of [-1,1])for(const az of [-13,4,22]){
 const sx=side*7.1;
 box(mat.concrete,sx,4.8,az,1.13,9.6,.95,shell,true);
 brace(cableSteel,[sx,6,az],[sx*.87,10,az+3.7],.38,.30,shell);
}
box(cableSteel,0,9.31,3,17.65,.39,45.6,shell,true);
// Shallow barrel roof over the long glazed boarding hall.
const canopySpan=17.8, canopyDepth=44;
const canopyRise=x=>.88*Math.sqrt(Math.max(0,1-(x/(canopySpan*.5))**2));
function platformCanopy(){
 const n=18,p=[],uv=[],ix=[];
 for(let i=0;i<=n;i++){
  const x=mix(-canopySpan/2,canopySpan/2,i/n),y=13.21+canopyRise(x);
  p.push(x,y,2-canopyDepth/2,x,y,2+canopyDepth/2);
  uv.push(i/n,0,i/n,1);
  if(i){const j=i*2;ix.push(j-2,j-1,j,j-1,j+1,j);}
 }
 const ma=stationRoof.clone();ma.side=T.DoubleSide;
 mesh(geometry(p,uv,ix),ma,0,0,0,1,1,1,shell,true);
}
platformCanopy();
for(const side of [-1,1]){
 box(cableSteel,side*8.90,13.15,2,.19,.26,44,shell,true);
 box(shelter,side*8.89,13.27,2,.105,.11,44.05,shell);
}
for(const z of [-19.96,23.96])for(let j=0;j<18;j++){
 const a=mix(-8.9,8.9,j/18),b=mix(-8.9,8.9,(j+1)/18);
 brace(shelter,[a,13.21+canopyRise(a),z],[b,13.21+canopyRise(b),z],.095,.11,shell);
}
box(stationCurtain,-8.55,11.25,-.9,.27,2.8,42,shell,true);
box(stationCurtain,8.55,11.25,-.9,.27,2.8,42,shell,true);
// A near-side board and matching fascia signs identify the terminal without
// a billboard or a route/pylon change. Keep all panels inside the canopy eaves.
const canalBoard=document.createElement('canvas');canalBoard.width=1024;canalBoard.height=192;
const cb=canalBoard.getContext('2d');
cb.fillStyle='#182b36';cb.fillRect(0,0,1024,192);
cb.strokeStyle='#748f96';cb.lineWidth=4;cb.strokeRect(5,5,1014,182);
cb.fillStyle='#e8af75';cb.fillRect(0,0,10,192);cb.fillRect(154,30,2,132);
cb.strokeStyle='#f6eee2';cb.lineWidth=6;cb.lineJoin='round';cb.lineCap='round';
cb.beginPath();cb.moveTo(37,78);cb.lineTo(124,45);cb.moveTo(81,62);cb.lineTo(81,91);cb.stroke();
cb.beginPath();cb.roundRect(51,91,60,42,9);cb.moveTo(52,107);cb.lineTo(110,107);cb.stroke();
cb.fillStyle='#f4eee4';cb.font='700 56px system-ui';cb.fillText('CANAL SAN CARLOS',190,92,800);
cb.fillStyle='#e0b586';cb.font='650 31px system-ui';cb.fillText('TOBALABA  ·  TELEFÉRICO BICENTENARIO',193,144,772);
const canalSignTex=new T.CanvasTexture(canalBoard);canalSignTex.colorSpace=T.SRGBColorSpace;canalSignTex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
const canalSignMat=M('#ffffff',{map:canalSignTex,emissive:'#b4bebd',emissiveMap:canalSignTex,emissiveIntensity:.22,roughness:.84});
for(const side of [-1,1]){
 const board=mesh(new T.PlaneGeometry(13.3,2.494),canalSignMat,side*8.78,11.24,-9.3,1,1,1,shell);
 board.rotation.y=side*PI/2;
}
const entrySign=mesh(new T.PlaneGeometry(7.7,1.444),canalSignMat,-7,7.97,4.57,1,1,1,shell);entrySign.rotation.y=PI;

for(let z=-19;z<23;z+=3.15){
 for(const side of [-1,1])box(cableSteel,side*8.58,11.25,z,.29,3.0,.18,shell);
 for(let j=0;j<10;j++){const a=mix(-8.88,8.88,j/10),b=mix(-8.88,8.88,(j+1)/10);const roll=Math.atan2(canopyRise(b)-canopyRise(a),b-a);const rib=box(shelter,(a+b)/2,13.25+(canopyRise(a)+canopyRise(b))/2,z,Math.hypot(b-a,canopyRise(b)-canopyRise(a)),.066,.086,shell);rib.rotation.z=roll;}
}
for(let i=0;i<14;i++)box(mat.concrete,6.4,.13+i*.18,23-i*.39,4.2,.27,1.0,shell);
for(const side of [-1,1])box(lightM,side*7.45,10.02,-19.2,.25,.25,9,shell);
const p0=lineFrom[3], deflection=group(p0[0],p0[2],0,.56);
for(const side of [-1,1])box(mat.concrete,side*7.2,21.48,0,1.22,42.96,1.48,deflection,true);
box(stationRoof,0,49.8,0,19,2.5,35,deflection,true);
box(stationCurtain,-9.2,46.1,0,.40,5.2,35,deflection,true);
box(shelter,0,42.8,0,18,.5,36,deflection,true);
for(let i=1;i<lineFrom.length-1;i++){
 if(i===3)continue;
 const [x,y,z]=lineFrom[i], prev=lineFrom[i-1],next=lineFrom[i+1];
 const ground=mountFoot(x,z,2.5,2.5);supportGrounds.push([x,ground,z,y]);
 const heading=Math.atan2(next[0]-prev[0],next[2]-prev[2]);
 const g=group(x,z,ground,heading),h=y-ground;
 box(mat.concrete,0,.74,0,3.8,1.48,3.9,g,true);
 mesh(new T.CylinderGeometry(.56,1.08,h-1.6,11),cableSteel,0,(h-1.6)*.5+1,0,1,1,1,g,true);
 box(cableSteel,0,h-.45,0,7.35,.46,1.15,g,true);
 for(const side of [-1,1]){
  brace(cableSteel,[0,h-2.8,0],[side*3.1,h-.40,0],.19,.18,g);
  box(cableDark,side*2.93,h-.27,0,.67,.19,3.65,g);
  for(let j=-2;j<=2;j++){
   const wheel=mesh(cylinder,cableDark,side*2.94,h-.07,j*.57,.19,.23,.19,g);
   wheel.rotation.z=PI/2;
  }
 }
}
const far=lineFrom.at(-1), second=group(far[0],far[2],0,.68);
const farGrade=mountFoot(far[0],far[2],18,18);
box(mat.concrete,0,farGrade+3,0,25,6,22,second,true);
box(stationRoof,0,far[1]+1.5,0,22,2.7,45,second,true);
box(stationCurtain,-10.1,far[1]-2.2,0,.3,4.5,43,second,true);
second.updateWorldMatrix(true,false);
for(const x of [-7,7])for(const z of [-13,13]){
 const p=second.localToWorld(new V(x,0,z));
 const g=mountFoot(p.x,p.z,1.35,1.35), y=far[1]-4.32;
 box(mat.concrete,x,g+.44,z,1.65,.88,1.65,second,true);
 box(cableSteel,x,(y+g)/2,z,1.1,y-g,1.1,second,true);
 supportGrounds.push([p.x,g,p.z,y]);
}
label('Estación Tobalaba · Canal San Carlos', stationAnchor[0],22,stationAnchor[2],'station');
const wireMaterial=new T.MeshBasicMaterial({color:'#333a3f',fog:true});
const wirePaths=[[],[]];
for(let i=0;i<lineFrom.length-1;i++){
 const [x0,y0,z0]=lineFrom[i], [x1,y1,z1]=lineFrom[i+1];
 const length=Math.hypot(x1-x0,z1-z0),nx=(z1-z0)/length,nz=-(x1-x0)/length;
 const sag=clamp(length*.035,1.8,6.5);
 for(const [lane,side] of [-1,1].entries()){
  const dx=nx*side*2.88,dz=nz*side*2.88;
  const p=[];
  for(let j=0;j<=16;j++){
   const q=j/16;
   p.push(new V(mix(x0,x1,q)+dx,mix(y0,y1,q)-sag*(4*q*(1-q)),mix(z0,z1,q)+dz));
  }
  wirePaths[lane].push(...(i?p.slice(1):p));
 }
}
const gondolaPaths=wirePaths.map(positions=>{
 const path=new T.CatmullRomCurve3(positions,false,'centripetal');
 const wire=new T.Mesh(new T.TubeGeometry(path,165,.073,4,false),wireMaterial);
 scene.add(wire);return path;
});
// The glazing is the body, not a painted strip over a box. Slightly bowed
// sides follow the shape of the MOP prototype. All geometry shares the clamp
// as its origin, so the hanger and cabin swing together without separating.
const cabinTotal=38, cabinSeg=24;
const glazing=[[-2.97,.85,.91],[-2.71,1.02,1.12],[-2.36,1.10,1.249],[-1.94,1.10,1.249],[-1.64,1.04,1.18],[-1.39,.86,1.02]];
const cabinGlassMat=M('#18242c',{metalness:.34,roughness:.17,vertexColors:true});
cabinGlassMat.customProgramCacheKey=()=>'sanh-cabin-glass';
cabinGlassMat.onBeforeCompile=shader=>{
 shader.uniforms.cabinSky=skyLine;shader.uniforms.cabinNight=night;
 shader.vertexShader='varying vec3 vCabin;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCabin=position;');
 shader.fragmentShader='varying vec3 vCabin;uniform vec3 cabinSky;uniform float cabinNight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
 #include <emissivemap_fragment>
 float edge=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),2.3);
 float ridge=smoothstep(-2.20,-2.04,vCabin.y+vCabin.x*.12-vCabin.z*.055);
 totalEmissiveRadiance+=cabinSky*(.038+.23*edge+.105*ridge)*(1.-.82*cabinNight);
 `);
};
function gondolaRing(y,rx,rz,ang){
 const c=Math.cos(ang),s=Math.sin(ang);
 return [Math.sign(c)*Math.sqrt(Math.abs(c))*rx,y,Math.sign(s)*Math.sqrt(Math.abs(s))*rz];
}
function gondolaSurface(parts,colors=false){
 const p=[],ii=[],cl=[],col=new C();
 for(const [rings,start,end,n] of parts){
  const base=p.length/3;
  for(const [j,[y,rx,rz]] of rings.entries())for(let i=0;i<=n;i++){
   const ang=mix(start,end,i/n),v=gondolaRing(y,rx,rz,ang);
   p.push(...v);
   if(colors){col.set('#ecf2ee').lerp(new C('#909d9d'),(.5+.5*Math.cos(ang-1.6))*.47+.2*(j===0?1:0));cl.push(col.r,col.g,col.b);}
   if(i&&j){const k=base+j*(n+1)+i;ii.push(k-n-2,k-1,k-n-1,k-n-1,k-1,k);}
  }
 }
 return geometry(p,null,ii,colors?cl:null);
}
const full=r=>[r,0,TAU,cabinSeg];
const silver=[full([[-3.10,.80,.84],[-3.08,.91,.96],[-2.96,.87,.93]]),full([[-1.43,.89,1.04],[-1.36,.91,1.06],[-1.29,.75,.94],[-1.28,.002,.002]])];
for(const a of [PI*.18,PI*.82,PI*1.18,PI*1.82]){
 const ribs=glazing.map(([y,x,z])=>[y,x*1.008,z*1.008]);
 silver.push([ribs,a-.075,a+.075,3]);
}
const black=[],gondolaGeo=gondolaSurface([full(glazing)],true);
for(const y of [-2.71,-1.64]){
 const h=glazing.find(r=>r[0]===y);
 black.push(full([[y-.035,h[1]*.996,h[2]*.996],[y+.033,h[1]*1.011,h[2]*1.011]]));
}
for(const a of [0,PI])black.push([glazing.map(([y,x,z])=>[y,x*1.01,z*1.007]),a-.026,a+.026,2]);
black.push(full([[-3.10,.0001,.0001],[-3.10,.795,.826],[-3.075,.804,.84]]));
const pinGeo=new T.CylinderGeometry(.063,.071,1.40,7).translate(0,-.68,0);
const cabinsCable=[
 new T.InstancedMesh(gondolaGeo,cabinGlassMat,cabinTotal),
 new T.InstancedMesh(gondolaSurface(silver),M('#e2e4de',{metalness:.34,roughness:.33}),cabinTotal),
 new T.InstancedMesh(gondolaSurface(black),M('#252e31',{metalness:.24,roughness:.58}),cabinTotal),
 new T.InstancedMesh(pinGeo,cableDark,cabinTotal)
];
cabinsCable.forEach(x=>{x.frustumCulled=false;x.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(x)});
const cableLoc=new V(),cableTangent=new V(), cableSpan=gondolaPaths[0].getLength();
function cableCabinPose(path,k,t,i){
 path.getPointAt(k,cableLoc);path.getTangentAt(k,cableTangent);
 const a=Math.atan2(cableTangent.x,cableTangent.z);
 const warm=sm(.004,.014,k)*(1-sm(.986,.997,k));
 const swing=(.027*Math.sin(t*.8+i*3)+stationGust*(.025+.038*Math.sin(t*2.3+i*.58)))*warm;
 return [a,warm,swing];
}
function updateCable(t){
 let visible=0;
 for(let i=0;i<cabinTotal;i++){
  const half=cabinTotal/2, j=i%half, dir=i<half?1:-1,path=gondolaPaths[i<half?0:1];
  const x=(j/half+(t*4.0/cableSpan))%1,k=dir>0?x:1-x;
  const [a,warm,swing]=cableCabinPose(path,k,t,i);
  if(warm<.004||visibleDistance(cableLoc.x,cableLoc.y,cableLoc.z,5)<0)continue;
  dummy.position.copy(cableLoc);dummy.rotation.set(0,a,swing,'YXZ');dummy.scale.setScalar(warm);dummy.updateMatrix();
  for(const o of cabinsCable)o.setMatrixAt(visible,dummy.matrix);
  visible++;
 }
 dummy.rotation.order='XYZ';
 cabinsCable.forEach(o=>finishBatch(o,visible));
}
const cabinFocus=gondolaPaths[0].getPointAt(1/19),cabinAim=gondolaPaths[0].getTangentAt(1/19);
// Keep the building district in view behind a cab leaving the station.
const cabinEye=cabinFocus.clone().add(new V(-cabinAim.z*16-cabinAim.x*6,-1.7,cabinAim.x*16-cabinAim.z*6));
// Costanera pedestrian walkway: elevated deck, clear crossing below, supports outside carriageway.
const plazaX=30,plazaZ=86, plazag=group(plazaX,plazaZ);
const bridgeDeck=M('#898e8c'), bridgeFrame=M('#94a4aa',{roughness:.32,metalness:.49});
const bridgeGlass=M('#5d8f9f',{transparent:true,opacity:.4,depthWrite:false,roughness:.33,metalness:.31});
const walkwayA=[-56,16.6,80],walkwayB=[24,16.0,86],walkwayClear=Math.min(walkwayA[1],walkwayB[1])-.72;
const estra=(f,x=0,y=0,z=0)=>[mix(walkwayA[0],walkwayB[0],f)+x,mix(walkwayA[1],walkwayB[1],f)+y,mix(walkwayA[2],walkwayB[2],f)+z];
for(const side of [-1,1]){
 brace(bridgeFrame,estra(0,0,1.2,side*1.86),estra(1,0,1.2,side*1.86),.15,.14);
 brace(bridgeFrame,estra(0,0,-.6,side*1.88),estra(1,0,-.6,side*1.88),.24,.46);
 for(let i=0;i<21;i++){
  const a=estra(i/21,0,.78,side*1.82), b=estra((i+1)/21,0,.78,side*1.82);
  brace(bridgeGlass,a,b,1.02,.10);
  brace(bridgeFrame,estra(i/21,0,-.10,side*1.9),estra(i/21,0,1.49,side*1.9),.15,.15);
  if(i%2===0)brace(bridgeFrame,estra(i/21,0,-.58,side*1.88),estra((i+1)/21,0,1.44,side*1.88),.14,.16);
 }
}
brace(bridgeDeck,estra(0,0,-.34,0),estra(1,0,-.34,0),.49,3.50);
for(const [x,y,z] of [[-44,16.25,80.9],[24,15.75,86]]){
 const p=footprint(x,z,1.4,1.5,0,'Pilar pasarela');
 if(scanLot(p))continue;
 reserve(p);box(mat.concrete,x,y/2,z,1.28,y,1.42,scene,true);
}
// The overhead walkway passes above, not through, the 14.09-unit hall.
 // Longer flight with a landing and overlapping tread volumes to the plaza.
 const stairCount=80,stairRun=.265,stairRise=15.7/stairCount;
 for(let i=0;i<stairCount;i++){
  const run=(i+1)*stairRun+(i>=40?2.1:0),h=15.7-(i+1)*stairRise;
  box(mat.concrete,24,h-.13,86+run,2.95,.26,.29,scene,true);
 }
 const stairMid=15.7-40*stairRise,stairLanding=86+40*stairRun;
 box(mat.concrete,24,stairMid-.13,stairLanding+1.12,2.95,.26,2.20,scene,true);
 box(mat.concrete,24,15.55,86.1,3.45,.32,1.15,scene,true);
 for(const side of [-1,1]){
  const x=24+1.36;
  const bx=x-(side===-1?2.72:0);
  const rail=[[bx,16.75,86.11],[bx,stairMid+1.07,stairLanding],[bx,stairMid+1.07,stairLanding+2.1],[bx,1.10,86+stairCount*stairRun+2.1]];
  for(let j=0;j<3;j++){
   brace(bridgeFrame,rail[j],rail[j+1],.065,.065);
   for(let k=0;k<=(j===1?2:6);k++){
    const u=k/(j===1?2:6),z=mix(rail[j][2],rail[j+1][2],u),y=mix(rail[j][1],rail[j+1][1],u);
    box(bridgeFrame,bx,y-.51,z,.055,1.02,.055);
   }
  }
 }
 
box(mat.bright,0,.09,9,8.3,.18,23,plazag);
box(plantersMut,4,.18,9,1.5,.35,17,plazag,true);
label('Pasarela Costanera',-1,21.0,84,'station');

function combineStatic(){
 const bins=new Map(), rooted=new Set(swayGroups.map(s=>s.g));
 scene.updateMatrixWorld(true);
 // Moving aircraft must retain their children in local coordinates.
 const aircraft=new Set([heliFlight,...passengerPlanes]);
 const exclude=new Set([redMat,greenMat,goldMat]);
 scene.traverse(o=>{
 if(!o.isMesh||o.isInstancedMesh||(o.geometry!==B&&o.geometry!==cylinder&&o.geometry!==signalGlass)||exclude.has(o.material))return;
 for(let node=o.parent;node;node=node.parent)if(aircraft.has(node))return;
 const e=o.matrixWorld.elements;
 let owner=o.parent;while(owner&&owner!==scene&&!rooted.has(owner))owner=owner.parent;owner=owner||scene;
 const key=[o.geometry.id,o.material.id,+o.castShadow,owner.id,Math.floor(e[12]/380),Math.floor(e[14]/380)].join(':');
 if(!bins.has(key))bins.set(key,{owner,a:[]});
 bins.get(key).a.push(o);
 });
 const inverse=new T.Matrix4(),local=new T.Matrix4();
 for(const {owner,a} of bins.values()){
  if(a.length<2)continue;const f=a[0];
  const inst=new T.InstancedMesh(f.geometry,f.material,a.length);inst.castShadow=f.castShadow;inst.receiveShadow=true;
  inverse.copy(owner.matrixWorld).invert();
  a.forEach((o,i)=>{local.multiplyMatrices(inverse,o.matrixWorld);inst.setMatrixAt(i,local);o.removeFromParent();});
  inst.computeBoundingSphere();inst.matrixAutoUpdate=false;owner.add(inst);
 }
}
combineStatic();
const bounds=[-1020,1040];
const fleet=[], lanes=[];
const responseSpecs={
 police:{color:'#245838',stripe:'#edf0ea',width:1.92,len:4.65,height:1.23,voice:0},
 ambulance:{color:'#f4f1e4',stripe:'#cf302d',width:2.30,len:6.05,height:2.28,voice:1},
 fire:{color:'#c23b33',stripe:'#edcc5e',width:2.56,len:8.35,height:2.68,voice:2}
};
for(let ri=0;ri<3;ri++)for(const dir of [-1,1])for(let j=0;j<2;j++){
 const half=roads[ri].half;
 lanes.push({ri,dir,offset:dir*(j===0?.23:.69)*half,start:bounds[0],end:bounds[1],cross:false,list:[]});
}
for(const cx of crossing)for(const dir of [-1,1]){
 const start=bridges.includes(cx)?-228:roadZ(cx,0)+19;
 lanes.push({cx,dir,offset:-dir*3.2, start,end:493,cross:true,list:[]});
}
function auditVehiclePaths(){
 const hits=[];
 for(const lane of lanes)for(let p=lane.start;p<=lane.end;p+=3.0){
  const x=lane.cross?wing(lane.cx,p)+lane.offset:p,z=lane.cross?p:roadZ(p,lane.ri)+lane.offset;
  for(const q of parcels)if(insideLot(q,x,z,1.40)){hits.push({tag:q.tag,x,z});break;}
 }
 return hits;
}
function addVehicle(lane,i){
 const bus=!lane.cross&&(i%10===5||i%30===10)&&Math.abs(lane.offset)>6, bike=!bus&&i%13===5, taxi=!bus&&i%11===2&&!bike;
 const color=bus?'#d83f35':taxi?'#101116':['#bcc6c8','#887a72','#345263','#bfc5bd','#a24f46','#34414a','#c4b29b'][i%7];
 const model=bus||bike?'other':taxi?'taxi':['sedan','suv','pickup','sedan'][fleet.length%4];
 const width=bus?2.62:bike?.51:model==='pickup'?2:model==='suv'?1.96:1.84;
 const len=bus?11.5:bike?1.74:model==='pickup'?5.06:model==='suv'?4.65:4.28;
 const v={model,lane,width,len,bus,bike,taxi,color,threshold:bus?.18+rand()*.25:rand(),cruise:bus?12.6:bike?6.8:16.5+rand()*5,
  p:mix(lane.start,lane.end,i/lane.count)+rand()*2,vel:10,seed:rand(),i:fleet.length};
 lane.list.push(v);fleet.push(v);
}
for(let i=0;i<lanes.length;i++){
 const l=lanes[i];l.count=i<12?10+(i%3):4+(i%4===0?1:0);
 for(let j=0;j<l.count;j++)addVehicle(l,j*5);
 // Use equally spaced initial positions independent of body type.
 l.list.forEach((v,k)=>v.p=mix(l.start,l.end,(k+.4)/(l.count))+(rand()-.5)*9);
 // Substitute a few existing vehicles; they use the same lane following and crossings.
 const cases={1:['police',5,2],3:['fire',6,24],5:['ambulance',6,0],
  7:['police',6,30],9:['ambulance',5,32],11:['fire',4,19]};
 if(cases[i]){
  const [type,k,phase]=cases[i],v=l.list[k],spec=responseSpecs[type];
  Object.assign(v,{response:type,phase,slot:-1,bus:false,bike:false,taxi:false,
   width:spec.width,len:spec.len,color:spec.color,cruise:type==='fire'?13.5:16.4,threshold:.20+i*.022});
 }
}
const responders=fleet.filter(v=>v.response);
responders.forEach((v,i)=>v.slot=i);
function responseActive(v,t){const q=(t+v.phase)%39;return q>3&&q<13;}
const responseStripe=new T.InstancedMesh(B,M('#ffffff'),responders.length*2);
const responseCabs=new T.InstancedMesh(B,mat.busGlass,responders.length*4);
const responseRoof=new T.InstancedMesh(B,M('#d8e0dc',{metalness:.38,roughness:.39}),responders.length*5);
const responseMark=new T.InstancedMesh(B,M('#fef8e0'),responders.length*4);
const responseBumper=new T.InstancedMesh(B,M('#374147',{roughness:.55}),responders.length*5);
const responseHardware=new T.InstancedMesh(B,M('#aab9bb',{metalness:.35,roughness:.44}),responders.length*6);
const responseBeacon=new T.InstancedMesh(B,new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false}),responders.length*2);
const responseRed=new C('#bc312e');
const responseHot=[new C('#ff5852'),new C('#27a5ff')],responseCold=new C('#492935');
responders.forEach((v,i)=>{for(let s=0;s<2;s++){
 responseStripe.setColorAt(i*2+s,new C(responseSpecs[v.response].stripe));
 const marker=v.response==='ambulance'?responseRed:new C('#fffbe8');
 responseMark.setColorAt(i*4+s,marker);responseMark.setColorAt(i*4+2+s,marker);
 responseBeacon.setColorAt(i*2+s,responseCold);
}});
const carBody=new T.InstancedMesh(B,M('#dddddd',{metalness:.32,roughness:.31}),fleet.length);
// Narrow the roof and slope both windscreens, keeping the bus glazing separate.
const glassShape=B.clone(), glassVertices=glassShape.attributes.position;
for(let i=0;i<glassVertices.count;i++){
 const top=glassVertices.getY(i)>0;
 glassVertices.setX(i,glassVertices.getX(i)*(top?.90:1.06));
 glassVertices.setZ(i,glassVertices.getZ(i)*(top?.82:1.34)-(top?.04:0));
}
glassShape.computeVertexNormals();
const carDetails=new T.InstancedMesh(B,M('#222a32',{metalness:.35}),fleet.length*8);
const cabins=new T.InstancedMesh(glassShape,mat.busGlass,fleet.length);
const trim=new T.InstancedMesh(B,M('#ecebe0'),fleet.length);
const busBand=new T.InstancedMesh(B,M('#e8e9e5'),fleet.length);
const hubs=new T.InstancedMesh(cylinder,M('#a6a7a3',{metalness:.56,roughness:.44}),fleet.length*4);
const busFleet=fleet.filter(v=>v.bus);
const redStops=[];
for(const L of lanes.filter(l=>!l.cross&&l.list.some(v=>v.bus))){
 const x=L.dir>0?[-150,131,-85][L.ri]:[262,380,553][L.ri];
 const curb=x=>roadZ(x,L.ri)+L.dir*roads[L.ri].half;
 const post=curb(x)+L.dir*3.18, key=redStops.length;
 L.stop={key,L,x,curb,post,active:null,served:0,lastServed:-Infinity};
 redStops.push(L.stop);
}
const redMain=redStops.find(s=>s.L.ri===1&&s.L.dir===1);
if(redMain){
 const L=redMain.L, v=L.list.filter(v=>v.bus&&v.p<=redMain.x-30).sort((a,b)=>b.p-a.p)[0];
 const clear=L.list.every(w=>w===v||Math.abs(w.p-(redMain.x-32))>(w.len+11.5)*.5+7);
 if(v&&clear)v.p=redMain.x-32;
}
const shelterFrame=M('#38464b',{metalness:.47,roughness:.5}),shelterBack=M('#66858d',{metalness:.30,roughness:.39,transparent:true,opacity:.42,depthWrite:false});
const platform=M('#adada1'),shelterSign=M('#c63b31'),shelterPale=M('#e8e8d5'),shelterBench=M('#846a58');
const signCanvas=document.createElement('canvas');signCanvas.width=192;signCanvas.height=112;
const sc=signCanvas.getContext('2d');sc.fillStyle='#f1eee0';sc.fillRect(0,0,192,112);sc.fillStyle='#bd352c';sc.fillRect(0,0,192,48);
sc.font='700 29px system-ui';sc.fillStyle='#ffffff';sc.fillText('RED',13,34);sc.fillStyle='#253946';sc.font='700 23px system-ui';sc.fillText('PARADERO',13,82);
const stopTexture=new T.CanvasTexture(signCanvas);stopTexture.colorSpace=T.SRGBColorSpace;
const signPanel=new T.MeshBasicMaterial({map:stopTexture,side:T.DoubleSide});
for(const a of redStops){
 const {x,post,L}=a,d=L.dir;
 box(platform,x,.223,a.curb(x)+d*.34,12.2,.24,.78);
 for(const u of [-3.1,3.1])box(shelterFrame,x+u,1.36,post,.105,2.64,.105);
 box(shelterBack,x,1.48,post,6.14,1.56,.062);
 box(shelterFrame,x,2.72,post-d*.62,6.78,.13,1.57);
 box(shelterSign,x,2.68,post-d*1.36,6.78,.22,.10);
 box(shelterBench,x,.67,post-d*.35,3.40,.15,.40);
 for(const u of [-1.4,1.4])box(shelterFrame,x+u,.42,post-d*.35,.11,.44,.13);
 box(shelterFrame,x+d*4.3,1.55,a.curb(x)+d*2.23,.075,2.82,.075);
 box(shelterPale,x+d*4.3,2.82,a.curb(x)+d*2.23,.72,.43,.08);
 const board=mesh(new T.PlaneGeometry(.68,.4),signPanel,x+d*4.3,2.82,a.curb(x)+d*2.18);
 if(d>0)board.rotation.y=PI;
}
// Av. Vitacura: band the public sidewalk with flatter utility paving,
 // textured slabs and curb-facing tactile indicators; keep the lane clear.
const vitacuraPortals=[];
const vitacuraSet={x0:103,x1:153,walk0:1.82,walk1:3.63,plazas:0,tiles:0};
if(redMain){
 const p=[],uv=[],i=[],co=[],tone=new C();
 const curb=x=>redMain.curb(x);
 const corner=(x,y,z)=>[x,y,curb(x)+z];
 function tile(x0,x1,z0,z1,y,color){
  const j=p.length/3;
  p.push(...corner(x0,y,z0),...corner(x0,y,z1),...corner(x1,y,z0),...corner(x1,y,z1));
  uv.push(x0*.9,z0,x0*.9,z1,x1*.9,z0,x1*.9,z1);
  i.push(j,j+1,j+2,j+2,j+1,j+3);
  tone.set(color);for(let k=0;k<4;k++)co.push(tone.r,tone.g,tone.b);
  vitacuraSet.tiles++;
 }
 tile(103,153,0.43,4.72,.295,'#7d7670');
 const stone=['#b0a69c','#aea198','#a2988f','#b8aea0','#acaaa3','#bbb2a5'];
 for(let row=0;row<4;row++)for(let xx=103-(row%2)*.78;xx<153;xx+=1.56){
  const x0=Math.max(103,xx+.022),x1=Math.min(153,xx+1.535);
  if(x1<=x0)continue;
  const a=.46+row*1.055,b=a+1.018;
  const k=Math.floor((xx-100)*7+row*17);
  tile(x0,x1,a,b,.298,stone[Math.abs(k)%stone.length]);
 }
 // Caution tile only in the boarding bay. The uninterrupted walking
 // strip remains behind it; the route never cuts across either carriageway.
 const amber=['#bd9c55','#c09c52','#b59658'];
 for(let x=124;x<139.4;x+=.42)tile(x,x+.396,.21,.64,.337,amber[Math.floor(x*63)%3]);
 for(let x=117.6;x<143.2;x+=.43)tile(x,x+.28,-.49,-.41,.133,'#e1bc65');
 const terrainM=M('#ffffff',{vertexColors:true,roughness:.91});
 addSnow(terrainM,false,.61);
 mesh(geometry(p,uv,i,co),terrainM);
 const batches=new Map();
 function streetBox(material,x,y,z,w,h,d,parent=scene,shadow=false){
  const o=new T.Object3D();o.position.set(x,y,z);o.scale.set(w,h,d);
  const key=material.id+':'+shadow;
  if(!batches.has(key))batches.set(key,{material,shadow,items:[]});
  batches.get(key).items.push([o,parent]);return o;
 }
 const planter=M('#6e716a',{roughness:.86}),soil=M('#66584b',{roughness:.99});
 const blades=M('#708256',{roughness:.9}),cover=M('#41474a',{roughness:.81});
 for(const x of [105.7,145.2,150.0]){
  const z=curb(x)+4.52,ang=-.057;
  const vessel=streetBox(planter,x,.51,z,1.68,.42,.56);vessel.rotation.y=ang;
  const bed=streetBox(soil,x,.735,z,1.48,.04,.45);bed.rotation.y=ang;
  for(let k=0;k<9;k++)for(const d of [-1,1]){
   const gx=x+(k-4)*.153, gz=z+d*.111;
   const o=streetBox(blades,gx,.82+(k%3)*.03,gz,.047,.24+(k%3)*.05,.065);o.rotation.z=(k%3-1)*.23;
  }
 }
 for(const x of [114.4,142.7]){
  const z=curb(x)+4.20, grate=streetBox(cover,x,.314,z,.68,.027,.62);
  grate.rotation.y=-.057;
  for(let j=-3;j<=3;j++)streetBox(shelterFrame,x+j*.079,.331,z,.013,.013,.46);
 }
 // Compact street-front access pavilions in unused lots. Their
 // foundations remain stable; the modeled landmarks and tower lots don't change.
 const terraceStone=M('#a69d90',{roughness:.86});
 const bronze=M('#a7957e',{metalness:.39,roughness:.49}),bronzeDark=M('#4c504d',{metalness:.44,roughness:.51});
 const glazing=M('#4d686e',{roughness:.33,metalness:.39}),lightBar=M('#f3e0af',{emissive:'#ffcd72',emissiveIntensity:.26});
 for(const [i,[x,w,d,h,name]] of [[116.0,10.1,5.0,4.5,'ACCESO · VITACURA'],[144.4,7.3,4.2,3.7,'GALERÍA']].entries()){
  const z=curb(x)+7.2+d/2, ang=-.057;
  const q=planLot('acceso de Vitacura '+(i+1),x,z,w+.74,d+1.24,ang,0);
  if(!q)continue;
  const g=group(q.x,q.z,0,ang),f=-d/2,front=h-.43;
  const shade=i?M('#66777a',{roughness:.72}):M('#b8ad9e',{roughness:.77});
  streetBox(shade,0,.27+h/2,0,w,h,d,g,true);
  streetBox(terraceStone,0,.11,f-.77,w+.48,.36,2.2,g);
  streetBox(bronzeDark,0,.275+front/2,f-.06,w*.8,front,.16,g);
  streetBox(glazing,0,.28+front*.455,f-.151,w*.745,front*.89,.076,g);
  for(let j=-2;j<=2;j++)streetBox(bronzeDark,j*w*.174,.3+front*.455,f-.191,.076,front*.90,.077,g);
  for(const sign of [-1,1])streetBox(bronze,sign*.145,1.31,f-.243,.03,.36,.08,g);
  streetBox(bronzeDark,0,h-.02,f-.46,w*.9,.18,1.14,g,true);
  streetBox(lightBar,0,h-.12,f-.91,w*.75,.023,.047,g);
  for(const side of [-1,1])streetBox(terraceStone,side*w*.47,.57,f-.63,.6,.5,.52,g);
  const c=document.createElement('canvas');c.width=384;c.height=62;
  const a=c.getContext('2d');a.fillStyle=i?'#e2d9c6':'#ddd3bd';a.fillRect(0,0,384,62);
  a.fillStyle='#353636';a.font='600 27px system-ui';a.textAlign='center';a.textBaseline='middle';a.fillText(name,192,31,354);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  const b=mesh(new T.PlaneGeometry(w*.73,.54),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}),0,h-.45,f-.195,1,1,1,g);b.rotation.y=PI;
  streetBox(bronzeDark,w/2+.039,.28+front*.492,-d*.085,.115,front*.965,d*.71,g);
  streetBox(glazing,w/2+.102,.28+front*.472,-d*.092,.073,front*.903,d*.64,g);
  for(const off of [-.19,.14])streetBox(bronzeDark,w/2+.146,.32+front*.47,d*off,.065,front*.907,.055,g);
  const returnSign=mesh(new T.PlaneGeometry(d*.66,.51),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}),w/2+.152,h-.39,-d*.12,1,1,1,g);returnSign.rotation.y=PI/2;
  vitacuraPortals.push({x:q.x,z:q.z,width:w,depth:d});
 }
 for(const {material,shadow,items} of batches.values()){
  const batch=new T.InstancedMesh(B,material,items.length),x=new T.Matrix4();
  for(const [i,[o,parent]] of items.entries()){
   o.updateMatrix();parent.updateWorldMatrix(true,false);
   batch.setMatrixAt(i,x.multiplyMatrices(parent.matrixWorld,o.matrix));
  }
  batch.castShadow=shadow;batch.receiveShadow=true;batch.computeBoundingSphere();scene.add(batch);
 }
 // Procedural analog shelter map. This is illustrative, not a trip planner.
 const posterCanvas=document.createElement('canvas');posterCanvas.width=208;posterCanvas.height=272;
 const c=posterCanvas.getContext('2d');c.fillStyle='#efe9db';c.fillRect(0,0,208,272);
 c.fillStyle='#bc392f';c.fillRect(0,0,208,57);c.fillStyle='#fff5df';c.font='700 25px system-ui';c.fillText('AV. VITACURA',10,36);
 c.fillStyle='#36474b';c.font='700 22px system-ui';c.fillText('C03 · TOBALABA',10,93);
 c.strokeStyle='#507c7d';c.lineWidth=6;c.beginPath();c.moveTo(23,121);c.lineTo(23,215);c.lineTo(123,215);c.lineTo(123,244);c.stroke();
 for(const [x,y] of [[23,124],[23,151],[23,179],[23,213],[78,215],[123,243]]){
  c.fillStyle='#f6f0d9';c.strokeStyle='#405b59';c.lineWidth=2;c.beginPath();c.arc(x,y,5,0,2*PI);c.fill();c.stroke();
 }
 c.fillStyle='#435353';c.font='15px system-ui';c.fillText('Combinación Metro',41,180);
 const mapTex=new T.CanvasTexture(posterCanvas);mapTex.colorSpace=T.SRGBColorSpace;
 const poster=mesh(new T.PlaneGeometry(.65,.89),new T.MeshBasicMaterial({map:mapTex,side:T.DoubleSide}),redMain.x-2.52,1.61,redMain.post-.063);
 poster.rotation.y=PI;
}
const busDoors={opening:new T.InstancedMesh(B,M('#171e25',{roughness:.89}),busFleet.length*2),
 leaves:new T.InstancedMesh(B,M('#242d34',{roughness:.54,metalness:.39}),busFleet.length*4),
 sill:new T.InstancedMesh(B,M('#d6b744'),busFleet.length*2)};
const vitacuraVisitor=redStops.length*3;
const rushQueueN=6,rushFigureBase=vitacuraVisitor+1;
const rushBoarding={active:false,actor:null,old:null,progress:0,phase:'idle',queued:0,leaving:false};
const passengerColors=['#345e7a','#d5a477','#9b5752','#546f61','#b18a63','#795f85'];
const dwellBus=8.8;
const rushWindow={from:-63,to:38};
function rushLaneHidden(v){
 return rushBoarding.active&&v!==rushBoarding.actor&&v.lane===redMain.L&&v.p>redMain.x+rushWindow.from&&v.p<redMain.x+rushWindow.to;
}
function rushPerson(j,p){
 const door=redMain.x+11.5*.330;
 const t=.493+j*.033, u=clamp((p-t)/.063,0,1);
 const left=door-.80-j*.47,x=mix(left,door,sm(0,.75,u));
 const z=mix(redMain.curb(left)+.88+.08*(j%2),redMain.curb(door)-.46,sm(.23,1,u));
 return {x,z,feet:mix(.29,.45,sm(.58,.89,u)),show:u<.994,walk:u>0&&u<.994,a:PI};
}
function updateRushEvent(active,elapsed=0,duration=32){
 const r=rushBoarding;
 if(!active||!redMain){
  if(r.active&&r.actor){Object.assign(r.actor,r.old);redMain.active=r.startActive;}
  Object.assign(r,{active:false,actor:null,old:null,progress:0,phase:'idle',queued:0,leaving:false,startActive:null});
  return;
 }
 if(!r.active){
  const goal=redMain.x-41;
  const bus=redMain.L.list.filter(v=>v.bus).sort((a,b)=>Math.abs(a.p-goal)-Math.abs(b.p-goal))[0];
  if(!bus)return;
  Object.assign(r,{active:true,actor:bus,old:{p:bus.p,vel:bus.vel,dwell:bus.dwell,stopServed:bus.stopServed,dock:bus.dock},startActive:redMain.active});
 }
 const p=r.progress=clamp(elapsed/Math.max(1,duration),0,1),v=r.actor;
 if(p<.085){v.p=redMain.x-47;v.vel=0;v.dwell=0;r.phase='queue';}
 else if(p<.372){
  const u=clamp((p-.085)/.287,0,1);
  v.p=redMain.x-47*(1-u)**2;v.vel=94*(1-u)/(.287*duration);v.dwell=0;r.phase='approach';
 }else if(p<.777){
  v.p=redMain.x;v.vel=0;v.dwell=dwellBus*(p-.372)/.405;
  r.phase=p<.489?'alight':'board';
 }else{
  // Leave the frame before the actual signalized zebra. The ordinary
  // avenue and all cross streets continue their live signals independently.
  const u=clamp((p-.777)/.223,0,1);
  v.p=redMain.x+23*u*u;v.vel=46*u/(.223*duration);v.dwell=0;r.phase='depart';
 }
 r.queued=Array.from({length:rushQueueN},(_,j)=>rushPerson(j,p).show?1:0).reduce((a,b)=>a+b,0);
 r.leaving=p>=.409&&p<.743;
}
function poseRushPerson(i,x,z,feet,angle,walk,t){
 if(visibleDistance(x,feet+1,z,3)<0)return;
 drawWalker(pedestrians.length+parkPedN+i,x,feet,z,angle,passengerColors[i%6],t*6.2+i,walk);
}
function renderRushPassengers(t){
 const r=rushBoarding;if(!r.active)return;
 for(let j=0;j<rushQueueN;j++){
  const {x,z,feet,show,walk,a}=rushPerson(j,r.progress);
  if(show)poseRushPerson(rushFigureBase+j,x,z,feet,a,walk,t);
 }
 if(r.leaving){
  const rear=redMain.x-11.5*.173;
  const q=clamp((r.progress-.409)/.117,0,1);
  const x=rear-1.45*sm(.38,1,q)-4.1*sm(.52,1,clamp((r.progress-.43)/.26,0,1));
  const z=redMain.curb(x)+mix(-.41,2.34,sm(0,.76,q))+.96*sm(.55,.73,r.progress);
  poseRushPerson(rushFigureBase+rushQueueN,x,z,mix(.45,.29,sm(0,.31,q)),r.progress>.524?-PI/2:0,true,t);
 }
}
// C03 on Av. Vitacura: continuous dark side glazing, black windscreen
// between the red cap and skirt. Geometry sits outside the opaque shell.
function redBusGlazing(){
 const p=[],uv=[],type=[],idx=[];
 function pane(side,a,b){
  const i=p.length/3;const sideWindow=side>0, rear=side<0;
  const low=sideWindow?.548:rear?.657:.569, high=sideWindow?.925:rear?.899:.927;
  p.push(a[0],low,a[1],b[0],low,b[1],b[0],high,b[1],a[0],high,a[1]);
  uv.push(0,0,1,0,1,1,0,1);type.push(side,side,side,side);
  idx.push(i,i+1,i+2,i,i+2,i+3);
 }
 pane(1,[.504,.493],[.504,-.493]);
 pane(2,[-.504,-.493],[-.504,.493]);
 pane(0,[-.469,.503],[.469,.503]);
 pane(-1,[.451,-.503],[-.451,-.503]);
 const g=geometry(p,uv,idx);
 g.setAttribute('busSide',new T.Float32BufferAttribute(type,1));return g;
}
const redBusGlass=new T.MeshBasicMaterial({color:'#161c20'});
redBusGlass.customProgramCacheKey=()=>'sanh-red-bus-glass';
redBusGlass.onBeforeCompile=sh=>{
 sh.uniforms.busSky=skyLine;sh.uniforms.busNight=night;
 sh.vertexShader='attribute float busSide;varying float vBusSide;varying vec2 vBusUv;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBusSide=busSide;vBusUv=uv;');
 sh.fragmentShader='uniform vec3 busSky;uniform float busNight;varying float vBusSide;varying vec2 vBusUv;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 p=vBusUv;
  float edge=min(min(p.x,1.-p.x),min(p.y,1.-p.y));
  float rim=smoothstep(.013,.029,edge);
  bool lateral=vBusSide>.5;
  float cell=fract(p.x*(lateral?7.:2.));
  float mullion=smoothstep(.022,.059,min(cell,1.-cell));
  if(!lateral&&vBusSide<-.5)mullion=1.;
  float aisle=1.;
  if(vBusSide>1.5){
   float door=min(min(abs(p.x-.805),abs(p.x-.881)),min(abs(p.x-.231),abs(p.x-.306)));
   aisle=smoothstep(.005,.013,door);
  }
  float frame=rim*mullion*aisle;
  float reflection=smoothstep(.32,.85,p.y+.065*sin(p.x*12.+vBusSide*.67));
  vec3 subtleTint=mix(vec3(.215,.285,.340),max(busSky,vec3(.035)),.59);
  diffuseColor.rgb*=.55+.45*frame;
  diffuseColor.rgb+=subtleTint*frame*(.011+.037*reflection)*(1.-.77*busNight);
 `);
};
const busWindows=new T.InstancedMesh(redBusGlazing(),redBusGlass,busFleet.length);
const destCanvas=document.createElement('canvas');destCanvas.width=224;destCanvas.height=48;
const destCtx=destCanvas.getContext('2d');destCtx.fillStyle='#201811';destCtx.fillRect(0,0,224,48);destCtx.font='700 32px ui-monospace,monospace';destCtx.fillStyle='#ffce7e';destCtx.textAlign='center';destCtx.textBaseline='middle';destCtx.fillText('RED · TOBALABA',112,24,202);
const destTex=new T.CanvasTexture(destCanvas);destTex.colorSpace=T.SRGBColorSpace;
const busDisplay=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:destTex,toneMapped:false}),busFleet.length);
busFleet.forEach((v,i)=>v.detailIndex=i);

const rearGlow=new T.MeshBasicMaterial({color:'#b47764',toneMapped:false}),headGlow=new T.MeshBasicMaterial({color:'#d7d7c6',toneMapped:false});
const headlights=new T.InstancedMesh(B,headGlow,fleet.length*2),taillights=new T.InstancedMesh(B,rearGlow,fleet.length*2);
const wheelGeo=new T.CylinderGeometry(1,1,1,12);
const rubber=M('#202328',{vertexColors:true,roughness:.62});
const wheelColors=[];
for(let i=0;i<wheelGeo.attributes.position.count;i++){
 const pos=wheelGeo.attributes.position;
 const center=Math.hypot(pos.getX(i),pos.getZ(i))<.1;
 wheelColors.push(...(center?[25,24,22]:[1,1,1]));
}
wheelGeo.setAttribute('color',new T.Float32BufferAttribute(wheelColors,3));
const tires=new T.InstancedMesh(wheelGeo,rubber,fleet.length*4);
const pendHeads=[],pedestrians=[];
const {period:crossingTiming,walk:walkStart}=cityPlan;
// Coordinate eastbound greens at 43 km/h. Anchor the cycle at Vitacura.
const signalTime=(t,i,r)=>t+12+r*1.7+(173-crossing[i])/12;
const walkPhase=(t,i,r)=>cyclePhase(signalTime(t,i,r),cityPlan);
function crossFoot(i,r,side){
 const pivot=crossing[i],x=wing(pivot,roadZ(pivot,r))+side*9.6;
 return { x,z:roadZ(x,r),half:roads[r].half };
}
const crossingArms=[],pedLightData=[];
for(const [i,cx] of crossing.entries())for(const [r,{half}] of roads.entries())for(const side of [-1,1]){
 const q=crossFoot(i,r,side);
 for(const bank of [-1,1]){
  const x=q.x+side*2.62,z=q.z+bank*(half+2.75),a=bank===1?PI:0;
  crossingArms.push([x,1.35,z,.10,2.80,.10,0,'#566064'],[x,.31,z,.20,.08,.20,0,'#3b4347'],[x,2.45,z,.44,.55,.19,0,'#2e3437']);
  pedLightData.push({x,y:2.45,z:z-bank*.105,a,i,r,second:true});
  crossingArms.push([x,2.45,z,.19,.55,.44,0,'#2e3437']);
  pedLightData.push({x:x-side*.105,y:2.45,z,a:side===1?-PI/2:PI/2,i,r,second:false});
 }
}
imesh(B,mat.metal,crossingArms);
const pedCanvas=document.createElement('canvas');pedCanvas.width=192;pedCanvas.height=64;
const pxCtx=pedCanvas.getContext('2d');
function pictogram(x,paint,walking){
 pxCtx.fillStyle='#171d20';pxCtx.fillRect(x,0,64,64);if(!paint)return;pxCtx.strokeStyle=paint;pxCtx.fillStyle=paint;
 pxCtx.beginPath();pxCtx.arc(x+32,14,5.5,0,TAU);pxCtx.fill();pxCtx.lineWidth=5;pxCtx.lineCap='round';pxCtx.lineJoin='round';
 const path=(p)=>{pxCtx.beginPath();p.forEach(([xx,y],k)=>k?pxCtx.lineTo(x+xx,y):pxCtx.moveTo(x+xx,y));pxCtx.stroke();};
 if(walking){path([[17,39],[25,26],[33,25],[42,33],[48,34]]);path([[33,26],[30,39],[39,46],[48,53]]);path([[30,39],[23,50],[15,53]]);}
 else{path([[21,38],[23,26],[31,24],[40,26],[42,38]]);path([[31,24],[31,39],[25,52]]);path([[31,39],[38,52]]);}
}
pictogram(0,'#fc514e',false);pictogram(64,'#79fcb1',true);pictogram(128,null,false);
const pedTex=new T.CanvasTexture(pedCanvas);pedTex.colorSpace=T.SRGBColorSpace;
const pedGeo=new T.PlaneGeometry(1,1);
const pedBits=new T.InstancedBufferAttribute(new Float32Array(pedLightData.length),1);pedGeo.setAttribute('pedState',pedBits);
const pedMat=new T.MeshBasicMaterial({map:pedTex,toneMapped:false});
pedMat.customProgramCacheKey=()=>'sanh-ped-signal-v2';
pedMat.onBeforeCompile=shader=>{
 shader.vertexShader='attribute float pedState;varying float vPed;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPed=pedState;');
 shader.fragmentShader='varying float vPed;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
 diffuseColor *= texture2D(map,vec2((vMapUv.x+vPed)/3.,vMapUv.y));
 #endif`);
};
const pedSigns=imesh(pedGeo,pedMat,pedLightData.map(s=>[s.x,s.y,s.z,.41,.48,1,s.a]));
function lightSignals(t){
 signals.forEach((s,j)=>{
  const pwr=cityPowerLevel(s.x,s.z);
  const k=pwr<.22?-1:pwr<.55?(Math.floor(t*2)%2===0?1:-1):status(t,s.intersection,s.street,s.cross?1:0);
  for(let i=0;i<3;i++)signalBatch.setColorAt(j*3+i,(i===k?signalColors:signalDim)[i]);
 });
 signalBatch.instanceColor.needsUpdate=true;
 for(const [k,p] of pedLightData.entries()){
  const pwr=cityPowerLevel(p.x,p.z);
  if(pwr<.35){pedBits.setX(k,2);continue;}
  const q=walkPhase(t,p.i,p.r);
  const vis=pedestrianVisible(t,q,cityPlan,p.second);
  pedBits.setX(k,vis==='green'?1:vis==='off'?2:0);
 }
 pedBits.needsUpdate=true;
}
for(let k=0;k<84;k++){
 const r=k%3,x=k<15?mix(-72,109,rand()):mix(-610,652,rand()),side=k%2===0?1:-1;
 const walk=k%4===0, j=Math.floor(k/4);
 const seed=rand()*TAU,speed=.9+rand()*.65,bias=rand()*70;
 const ix=(4+j*3)%crossing.length;
 pedestrians.push({r:walk?(1+j*2)%3:r,x,side:walk?(j%2?1:-1):side,seed,speed,walk,ix,bias});
 pendHeads.push(['#485369','#b48d72','#79938d','#aa735c','#d3ccba','#536863','#77676f'][k%7]);
}
// Pairs along the commercial frontage use a separate seed to keep the city stable.
const frontageRng=rng(4157);
for(let i=0;i<32;i++){
 const side=i%4<2?1:-1;
 pedestrians.push({r:1,x:36+Math.floor(i/2)*13.4,side,seed:frontageRng()*TAU,speed:1.08+.23*Math.sin(Math.floor(i/2)),walk:false,lateral:i%2?.52:-.45});
 pendHeads.push(['#3d566b','#dba24d','#7c3945','#537f77'][i%4]);
}
const limb=new T.CylinderGeometry(1,1,1,5);
const parkPedN=42,parkBikePerDirection=9,parkBikeN=parkBikePerDirection*2;
const parkPeds=[],parkBikes=[];
const parkRng=rng(592433);
for(let i=0;i<parkPedN;i++)parkPeds.push({dir:i%2?-1:1,p:mix(cycleMin,cycleMax,(i+.4)/parkPedN),speed:.84+parkRng()*.72,phase:parkRng()*TAU});
for(let d=0;d<2;d++)for(let i=0;i<parkBikePerDirection;i++)parkBikes.push({dir:d?-1:1,p:mix(cycleMin,cycleMax,(i+.73+d*.17)/parkBikePerDirection),speed:3.7+parkRng()*1.49,v:1.4,phase:parkRng()*TAU});
parkBikes[3].p=-242;parkBikes[12].p=-234;parkPeds[8].p=-246;parkPeds[7].p=-238;
const roadBikes=fleet.filter(v=>v.bike),riderN=parkBikeN+roadBikes.length;
roadBikes.forEach((v,i)=>v.rider=parkBikeN+i);
const riderBodies=new T.InstancedMesh(ico,M('#ffffff'),riderN),riderHeads=new T.InstancedMesh(ico,M('#b8a28e'),riderN);
const bikeFrame=new T.InstancedMesh(B,M('#9ba7a7',{metalness:.41}),riderN*4),
 bikeWheels=new T.InstancedMesh(new T.TorusGeometry(1,.086,6,13),mat.black,riderN*2);
const riderLimbs=new T.InstancedMesh(limb,M('#333b48'),riderN*6);
const helmets=new T.InstancedMesh(ico,M('#f0b644'),riderN);
const taxiPlate=document.createElement('canvas');taxiPlate.width=144;taxiPlate.height=48;
const ink=taxiPlate.getContext('2d');
ink.fillStyle='#ffcf32';ink.fillRect(0,0,144,48);ink.fillStyle='#191917';
ink.font='900 44px sans-serif';ink.textAlign='center';ink.fillText('TAXI',72,40);
const taxiMap=new T.CanvasTexture(taxiPlate);taxiMap.colorSpace=T.SRGBColorSpace;
const taxiSigns=new T.InstancedMesh(B,new T.MeshBasicMaterial({map:taxiMap}),fleet.filter(v=>v.taxi).length);
const wingShape=new T.BufferGeometry();
wingShape.setAttribute('position',new T.Float32BufferAttribute([
 0,0,.15, .45,.08,.13, .99,.04,-.19, .42,0,-.13, 0,0,-.075
],3));
wingShape.setIndex([0,1,3,1,2,3,0,3,4]);wingShape.computeVertexNormals();
const birdWings=new T.InstancedMesh(wingShape,M('#46505b',{side:T.DoubleSide}),48);
const birdBodies=new T.InstancedMesh(ico,M('#c6c4bc'),24);
const redLogo=document.createElement('canvas');redLogo.width=192;redLogo.height=64;
const redInk=redLogo.getContext('2d');
redInk.fillStyle='white';redInk.font='italic bold 58px sans-serif';redInk.fillText('RED',24,54);
const redMap=new T.CanvasTexture(redLogo);redMap.colorSpace=T.SRGBColorSpace;
const redPanels=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:redMap,alphaTest:.45}),busFleet.length*2);
const pathsMovables=[redPanels,taxiSigns,riderLimbs,helmets,birdWings,birdBodies,riderBodies,riderHeads,bikeFrame,bikeWheels];
const pathColors=['#547280','#c08b58','#946668','#727b58','#cac2af','#6e7475'];
for(let i=0;i<riderN;i++)riderBodies.setColorAt(i,new C(pathColors[(i*2+1)%6]));
const walkers=people(T,scene,pedestrians.length+parkPedN+rushFigureBase+rushQueueN+seated.length+6);
const dogPath={length:339,ground:.08,at(d,offset){
 const x=-196+clamp(d,0,339);
 return {x,z:walkTrack(x)+offset*.34,yaw:Math.atan2(2,walkTrack(x+1)-walkTrack(x-1))};
}};
const walkDogs=dogWalks(T,scene,M,dogPath,walkers,pathColors);
function drawWalker(id,x,y,z,angle,shirt,phase,moving){
 const range=visibleDistance(x,y+1,z,3);
 if(range<0||(!batchExport&&range>footDetailRanges[batchQuality]**2))return;
 const near=range<[48,80,110,155][batchQuality]**2;
 const far=range>[90,150,235,380][batchQuality]**2;
 walkers.draw(id,x,y,z,angle,shirt,phase,far?'distant':moving?'walk':'stand',near);
}
const movables=[carDetails,...pathsMovables,...Object.values(busDoors),carBody,cabins,trim,busBand,busWindows,busDisplay,responseStripe,responseCabs,responseRoof,responseMark,responseBumper,responseHardware,responseBeacon,headlights,taillights,tires,hubs];
movables.forEach(o=>{o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(o)});
fleet.forEach((v,i)=>{carBody.setColorAt(i,new C(v.color));trim.setColorAt(i,new C(v.taxi?'#ffbf00':v.bus?'#c63d29':v.color));});
// Simulation retains stable entity IDs. Each view uploads only its packed
// render instances; the GIF uses its own camera and retains full visible detail.
const objectBatches=new Map(movables.map(o=>[o,{count:0,colors:null}]));
const viewProjection=new T.Matrix4(),instanceFrustum=new T.Frustum(),instanceSphere=new T.Sphere(new V());
const previousInstanceView=new T.Matrix4();
let batchEye=null,batchQuality=2,batchExport=false,lastBatchQuality=-1;
const queuedDetailRanges=[125,260,420,650],footDetailRanges=[370,570,820,1150];
function newInstanceView(cam,q){
 viewProjection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
 return !viewProjection.equals(previousInstanceView)||lastBatchQuality!==q;
}
function prepareBatches(cam,q,exportPass=false){
 walkers.reset();
 viewProjection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
 const moved=!viewProjection.equals(previousInstanceView)||lastBatchQuality!==q;
 if(!exportPass){previousInstanceView.copy(viewProjection);lastBatchQuality=q;}
 instanceFrustum.setFromProjectionMatrix(viewProjection);
 batchEye=cam.position;batchQuality=q;batchExport=exportPass;
 for(const [o,b] of objectBatches){
  b.count=0;
  if(!b.colors&&o.instanceColor&&o!==responseBeacon){
   b.colors=o.instanceColor.array.slice();o.instanceColor.setUsage(T.DynamicDrawUsage);
  }
 }
 return moved;
}
function visibleDistance(x,y,z,r){
 if(!batchEye)return 0;
 instanceSphere.center.set(x,y,z);instanceSphere.radius=r;
 return instanceFrustum.intersectsSphere(instanceSphere)?batchEye.distanceToSquared(instanceSphere.center):-1;
}
function finishBatch(o,n,color=false){
 o.count=n;
 // Empty batches are skipped by the scene traversal entirely.
 o.visible=n>0;
 // Keep the allocation fixed, and upload just the populated prefix.
 if(n){
  o.instanceMatrix.clearUpdateRanges();o.instanceMatrix.addUpdateRange(0,n*16);o.instanceMatrix.needsUpdate=true;
  if(color){o.instanceColor.clearUpdateRanges();o.instanceColor.addUpdateRange(0,n*3);o.instanceColor.needsUpdate=true;}
 }
}
function flushBatches(){
 walkers.finish();
 for(const [o,b] of objectBatches)finishBatch(o,b.count,!!b.colors||o===responseBeacon);
}
function pose(o,i,x,y,z,w,h,d,aa=0,rx=0,rz=0){
 const b=objectBatches.get(o);
 if(b&&(!w||!h||!d))return -1;
 const slot=b?b.count++:i;
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,aa,rz,'YXZ');dummy.updateMatrix();o.setMatrixAt(slot,dummy.matrix);
 if(b?.colors){
  const k=i*3,j=slot*3,c=o.instanceColor.array;
  c[j]=b.colors[k];c[j+1]=b.colors[k+1];c[j+2]=b.colors[k+2];
 }
 return slot;
}
function status(t,idx,r,direction){
 const q=walkPhase(t,idx,r);
 const color=vehicleLight(q,cityPlan,direction===1);
 return color==='green'?2:color==='amber'?1:0;
}
// Stop lines are fixed. Evaluate the signal once per lane, not per vehicle.
for(const lane of lanes){
 const {dir,ri,cross,cx}=lane;
 lane.active=[];
 lane.order=(a,b)=>dir*(a.p-b.p);
 if(!cross){
  lane.lights=crossing.map((q,i)=>({p:wing(q,roadZ(q,ri))-dir*13.65,i,r:ri}));
 }else{
  const i=crossing.indexOf(cx);
  lane.lights=roads.map(({half},r)=>({p:roadZ(cx,r)-dir*(half+6.35),i,r}));
  if(bridges.includes(cx))lane.lights.unshift({p:(dir>0?bikeTrack(cx):walkTrack(cx))-dir*4.65,i,r:0});
 }
}
const outer=(ri,dir)=>lanes.find(l=>l.ri===ri&&l.dir===dir&&Math.abs(l.offset)>6);
const sideStreet=(cx,dir)=>lanes.find(l=>l.cx===cx&&l.dir===dir);
connectLoop([outer(1,1),sideStreet(488,1),outer(2,-1),sideStreet(298,-1)],
 (l,p)=>l.cross?{x:wing(l.cx,p)+l.offset,z:p}:{x:p,z:roadZ(p,l.ri)+l.offset});
function updateFleet(dt,t,density,detail){
 const transfers=[];
 const peak=Math.max(1-sm(.35,1.85,Math.abs(state.clock-8)),1-sm(.35,1.85,Math.abs(state.clock-18.5)));
 const congestion=peak*density*density;
 for(const stop of redStops)stop.active=null;
 for(const lane of lanes){
  const {list,dir,start,end,ri,offset,cross,cx,stop}=lane,len=end-start;
  const {active,lights}=lane;
  active.length=0;
  for(const v of list)if((v===explorer.actor||v===rushBoarding.actor||v.threshold<=density)&&!rushLaneHidden(v))active.push(v);
  active.sort(lane.order);
  for(const light of lights)light.stop=status(t,light.i,light.r,cross?1:0)!==2;
  for(let j=0;j<active.length;j++){
   const v=active[j],ahead=active[(j+1)%active.length];
   if(v===rushBoarding.actor){if(v.dwell>0)stop.active=v;continue;}
   if(v.turn!=null){
    if(!batchExport){
     v.turn=Math.min(1,v.turn+dt*.5);
     if(v.turn===1)transfers.push(v);
    }
    continue;
   }
   let gap=ahead===v?len:(((ahead.p-v.p)*dir+len)%len)-ahead.len*.5-v.len*.5;
   if(!cross){
    if(v.bus&&stop&&!v.stopServed){
     const delta=(stop.x-v.p)*dir;
     if(delta>=-.16&&delta<gap&&delta<.70&&v.vel<1.15){
      v.p=stop.x;v.vel=0;
      v.dwell=(v.dwell||0)+dt;
      if(v.dwell<dwellBus){stop.active=v;continue;}
      v.stopServed=true;v.dwell=0;stop.served++;stop.lastServed=t;
      if(stop===redMain&&(!Number.isFinite(stop.visitorStart)||!vitacuraVisitorPose(t).show))stop.visitorStart=t;
     }
     if(!v.stopServed&&delta>=0)gap=Math.min(gap,delta+.57);
    }
   }
   for(const light of lights){
    const lx=cross?cx:light.p,lz=cross?light.p:roadZ(lx,ri)+offset;
    const pwr=cityPowerLevel(lx,lz);
    if(pwr<.22||v.response)continue;
    // Enter only if there is room for the rear bumper beyond the far zebra.
    const clearance=(cross?2*(roads[light.r].half+6.35):27.3)+v.len+1;
    if(!light.stop&&gap>=(light.p-v.p)*dir-v.len*.5+clearance)continue;
    const d=(light.p-v.p)*dir-v.len*.5;
    if(d>=-.05&&d<gap)gap=Math.min(gap,Math.max(0,d)+.43);
   }
   const corner=v.loop&&!batchExport?lane.corner:null;
   const remaining=corner?(corner.entry-v.p)*dir:Infinity;
   if(remaining<32&&corner.to.list.some(o=>o.threshold<=density&&Math.abs(o.p-corner.exit)<17))
    gap=Math.min(gap,Math.max(0,remaining-1)+.43);
   // Shorter headways at low speeds let queues form without overlap.
   const headway=.72+v.seed*.42;
   const following=ahead===v?Infinity:Math.max(0,(gap-.65)/headway+ahead.vel*.24);
   const comfortable=Math.sqrt(2*2.3*Math.max(0,gap-.58));
   // Slow traffic shortly before it reaches the shallow water. Keep lane
   // order, signals and normal stopping-distance constraints intact.
   let floodCap=Infinity;
   if(spillFlow.value>.04&&!cross&&ri===0){
    const d=Math.max(floodLaneDepth(v.p,roadZ(v.p,ri)+offset),floodLaneDepth(v.p+dir*10,roadZ(v.p+dir*10,ri)+offset));
    if(d>.025)floodCap=mix(6,2.8,sm(.025,.28,d));
   }
   const weatherFactor=state.weather==='snow'?.65:state.weather==='storm'?.72:state.weather==='heavy'?.76:state.weather==='rain'?.88:1;
   const quakeFactor=state.sway>.12?mix(1,.08,sm(.12,.85,state.sway)):1;
   const target=Math.min(Math.sqrt(30+6*Math.max(0,remaining)),v===explorer.actor?explorer.limit:Infinity,v.cruise*weatherFactor*quakeFactor*(v.bike||v.response?1:1-.38*congestion),floodCap,following,comfortable,Math.max(0,(gap-.51)*1.35));
   v.braking=target<v.vel-.4;
   v.vel=Math.min(approachSpeed(v.vel,target,dt),dt>0?Math.max(0,gap-.42)/dt:Infinity);
   const step=Math.min(v.vel*dt,Math.max(0,gap-.42));
   const p0=v.p;
   v.p=start+((v.p+step*dir-start+len)%len);
   if(remaining>=0&&remaining<=step&&step>0){v.p=corner.entry;v.turn=0;v.vel=5.5;}
   if(v.bus&&(v.p-p0)*dir< -1){v.stopServed=false;v.dwell=0;}
  }
  for(const v of list){
   const i=v.i,p=v.p,show=(v===explorer.actor||v===rushBoarding.actor||v.threshold<=density)&&!rushLaneHidden(v);
   const fromStop=v.bus&&stop?(stop.x-p)*dir:Infinity;
   const dock=v.bus&&stop?(1-sm(1,26,Math.abs(fromStop))):0;
   v.dock=dir*Math.max(0,roads[ri]?.half-Math.abs(offset)-v.width*.5-.23||0)*dock;
   const bend=v.turn!=null?lane.corner.pose(v.turn):null;
   const x=bend?.x??(cross?wing(cx,p)+offset:p),z=bend?.z??(cross?p:roadZ(p,ri)+offset+v.dock);
   if(!show)continue;
   if(v===explorer.actor){
    // The traffic step runs after the camera. Anchor the hood to the eye
    // position so low frame rates cannot pull it away from the windshield.
    const eye=camera.position,heading=Math.atan2(5,roadZ(eye.x+5,1)-roadZ(eye.x,1));
    const hood=(o,y,forward,w,h,d,lateral=0)=>pose(o,i,
     eye.x+Math.sin(heading)*forward+Math.cos(heading)*lateral,y,
     eye.z+Math.cos(heading)*forward-Math.sin(heading)*lateral,w,h,d,heading);
    hood(carBody,.868,1.55,1.79,.115,1.08);

    for(const side of [-1,1]){
     hood(trim,.931,1.55,.048,.022,.96,side*.68);
     hood(carDetails,.963,1.045,.64,.028,.04,side*.395);
    }
    continue;
   }
   const renderDistance=visibleDistance(x,1.45,z,v.bus?8:6);
   if(renderDistance<0)continue;
   const near=batchExport||renderDistance<queuedDetailRanges[batchQuality]**2;
   const h=v.response?responseSpecs[v.response].height:v.bus?2.96:v.bike?1.15:v.model==='suv'?1.31:v.model==='pickup'?1.24:1.07,w=v.width,d=v.len;
   const grade=cross?.112:.09;
   const dz=cross?1:(roadZ(p+1,ri)-roadZ(p-1,ri))*.5;
   const a=bend?.yaw??Math.atan2(dir*(cross?streetSlope:1),dir*dz),si=Math.sin(a),co=Math.cos(a),q=show?1:0;
   const bodyY=grade+h*(v.bus?.58:.54);
   const part=(o,id,xx,yy,zz,sx,sy,sz)=>pose(o,id,x+xx*co+zz*si,yy,z-xx*si+zz*co,sx*q,sy*q,sz*q,a);
   if(v.bike){
    renderRider(v.rider,x,grade,z,a,dir*p*1.85,near);
    continue;
   }
   if(v.taxi&&near)part(taxiSigns,i,0,grade+1.56,.29,.61,.21,.22);
   part(carBody,i,0,bodyY,0,w,h*.69,d);
   const pickup=v.model==='pickup'&&!v.response,suv=v.model==='suv'&&!v.response;
   const cabinZ=pickup?d*.105:suv?-d*.09:-.12,span=pickup?.35:suv?.59:.51;
   part(cabins,i,0,grade+h*1.02,cabinZ,v.bus?0:w*.89,v.bus?0:h*.49,v.bus?0:d*span);
   part(trim,i,0,grade+h*(v.bus?.972:1.31),v.bus?0:cabinZ-d*span*.04,w*(v.bus?.99:.82),h*(v.bus?.126:.10),d*(v.bus?.992:span*.84));
   if(near&&!v.bus&&!v.bike&&!v.response){
    if(pickup)part(carDetails,i,0,grade+h*.89,-d*.322,w*.83,.08,d*.306);
    if(suv)for(const side of [-1,1])part(carDetails,i,side*w*.334,grade+h*1.39,cabinZ,.065,.074,d*.4);
    part(carDetails,i,0,grade+h*.50,d*.504,w*.44,.19,.052);
    part(carDetails,i,0,grade+h*.31,-d*.503,w*.91,.09,.045);
    part(carDetails,i,0,grade+h*1.07,cabinZ-.06,w*.924,h*.39,.092);
    for(const side of [-1,1])part(carDetails,i,side*w*.516,grade+h*.96,cabinZ+d*span*.395,.19,.105,.15);
   }
   if(v.bus&&near)part(busBand,i,0,grade+h*.205,0,v.bus?w*1.006:0,v.bus?.54:0,v.bus?d*1.003:0);
   if(v.response){
    const k=v.slot, type=v.response, tall=type!=='police', roof=grade+h*(tall?1.14:1.39);
    const beaconZ=d*(tall?.32:.015);
    if(tall){
     part(carBody,i,0,grade+h*.56,0,w,h*.86,d);
     part(cabins,i,0,grade,0,0,0,0);
     part(trim,i,0,grade,0,0,0,0);
    }
    for(let s=0;s<2;s++){
     const sign=s?1:-1,b=s+k*2,q=s+k*4,mid=-.11*d;
     part(responseStripe,b,sign*w*.501,grade+h*.365,mid,.032,h*.082,d*.77);
     part(responseBumper,k*5+s,0,grade+h*.22,sign*d*.503,w*.97,h*.092,.14);
     part(responseBumper,k*5+2+s,sign*w*.516,grade+h*.67,d*.38,tall?.21:0,.14,.27);
     if(near)part(responseHardware,k*6+s,sign*w*.512,grade+h*.37,-d*.24,type==='fire'?.038:0,h*.32,d*.29);
     if(near)part(responseHardware,k*6+2+s,sign*w*.521,grade+h*.44,-d*.222,type==='fire'?.044:0,.055,d*.22);
     if(near)part(responseHardware,k*6+4+s,sign*w*.511,grade+h*.64,mid+.39*d,tall?.037:0,.048,.20);
     part(responseCabs,q,sign*w*.504,grade+h*.80,d*.30,tall?.04:0,h*.20,d*.189);
     part(responseCabs,q+2,0,grade+h*.81,sign*d*.503,tall?w*.78:0,h*.20,.04);
     part(responseMark,q,sign*w*.512,grade+h*.49,mid,.032,h*.092,type==='ambulance'?.61:.42);
     part(responseMark,q+2,sign*w*.512,grade+h*.49,mid,.031,h*.285,type==='ambulance'?.12:0);
     const beaconSlot=part(responseBeacon,b,sign*w*.20,roof,beaconZ,w*.32,.17,.28);
     const flash=responseActive(v,t)&&!reducedEvent.matches&&Math.sin((t+v.phase)*2.2*PI+s*PI)>.1;
     responseBeacon.setColorAt(beaconSlot,flash?responseHot[type==='police'?s:0]:responseCold);
     part(responseRoof,k*5+s,sign*w*.15,roof,-d*.16,type==='fire'?.09:0,.09,d*.50);
     part(responseRoof,k*5+2+s,0,roof,-d*(s?.29:.07),type==='fire'?w*.35:0,.08,.10);
    }
    part(responseRoof,k*5+4,0,roof-.095,beaconZ,w*.80,.10,.38);
    part(responseBumper,k*5+4,0,grade+h*.40,d*.505,w*.55,h*.11,.055);
   }
   if(v.bus){
    if(near)for(const side of [-1,1]){
     const dx=side*(w*.5+.025);
     pose(redPanels,2*v.detailIndex+(side>0?1:0),x+co*dx,grade+.986,z-si*dx,1.54,.46,1,a+side*PI/2);
    }
    part(busWindows,v.detailIndex,0,grade,0,w,h,d);
    const progress=sm(.07,.9,v.dwell||0)*(1-sm(7.65,8.6,v.dwell||0));
    if(near)for(let j=0;j<2;j++){
     const k=v.detailIndex*2+j,dz=d*(j===0?.330:-.173),doorX=-w*.507;
     part(busDoors.opening,k,doorX,grade+1.44,dz,.038,2.02,1.18);
     part(busDoors.sill,k,doorX-.09,grade+.45,dz,.19,.073,1.14);
     for(let side=0;side<2;side++){
      const u=side?1:-1;
      part(busDoors.leaves,k*2+side,doorX-.032,grade+1.46,dz+u*(.29+progress*.54),.060,1.96,.55);
     }
    }
    if(near)part(busDisplay,v.detailIndex,0,grade+h*.864,d*.506,1.97,.30,1);
   }

   for(let s=0;s<2;s++){
    const side=s?1:-1;
    part(headlights,2*i+s,side*w*.32,grade+h*(v.bus?.345:.54),d*.503,w*.15,h*(v.bus?.093:.14),.055);
    part(taillights,2*i+s,side*w*.33,grade+h*(v.bus?.405:.55),-d*.503,w*(v.braking?.22:.14),h*(v.bus?.096:.12),.055);
    if(near)for(let f=0;f<2;f++){
     const sz=show?(v.bus?.48:.33):0;
     const xx=side*w*.48,zz=(f?1:-1)*d*.31;
     pose(tires,4*i+s*2+f,x+xx*co+zz*si,grade+sz,z-xx*si+zz*co,sz,sz*.40,sz,a,0,PI/2);
     if(!v.bike){const hxx=xx+side*sz*.19;
      pose(hubs,4*i+s*2+f,x+hxx*co+zz*si,grade+sz,z-hxx*si+zz*co,sz*.57,.07*q,sz*.57,a,0,PI/2);
     }
    }
   }
  }
 }
 for(const v of transfers){
  const {to,exit}=v.lane.corner;
  if(to.list.some(o=>o.threshold<=density&&Math.abs(o.p-exit)<(o.len+v.len)*.5+1))continue;
  v.lane.list.splice(v.lane.list.indexOf(v),1);
  v.lane=to;v.p=exit;v.turn=null;to.list.push(v);
 }
}
responseMark.instanceColor.needsUpdate=true;
function vitacuraVisitorPose(t){
 if(!redMain||!Number.isFinite(redMain.visitorStart)||t<redMain.visitorStart)return {show:false};
 const elapsed=t-redMain.visitorStart,r=redMain.L.ri;
 const cross=crossing.findIndex(x=>x>redMain.x),foot=crossFoot(cross,r,-1),edge=foot.half+2.50;
 const from=redMain.x-11.5*.173-5.65,to=foot.x-.39;
 const travel=(to-from)/1.61,arrived=redMain.visitorStart+travel;
 const phase=walkPhase(arrived,cross,r);
 const start=arrived+(phase<walkStart+.22?walkStart+.22-phase:phase<=walkStart+2.4?0:crossingTiming-phase+walkStart+.22);
 const u=clamp((t-start)/(2*edge/1.73),0,1);
 const x=mix(from,to,Math.min(1,elapsed/travel));
 const curb=redMain.curb(x),offset=mix(2.20,3.77,sm(0,3.35,elapsed))-.89*sm(travel-5,travel,elapsed);
 if(t>start+2*edge/1.73+2.0)return {show:false};
 if(t<start)return {x,z:curb+offset,y:.29,angle:PI/2,walk:elapsed<travel,show:true,cross,r,onRoad:false};
 const z=foot.z+edge*(1-2*u);
 return {x:to,z,y:mix(.29,.09,1-sm(foot.half-.45,foot.half+1.9,Math.abs(z-foot.z))),angle:PI,walk:u<1,show:true,cross,r,onRoad:Math.abs(z-foot.z)<foot.half};
}
function updateVitacuraVisitor(t){
 const f=vitacuraVisitorPose(t),i=vitacuraVisitor,q=f.show?1:0,x=f.x||0,z=f.z||0,y=f.y||0,a=f.angle||0;
 if(!q||visibleDistance(x,y+1,z,3)<0) return;
 poseRushPerson(i,x,z,y,a,f.walk,t);
}
function updateStopPassengers(t){
 updateVitacuraVisitor(t);
 renderRushPassengers(t);
 for(const stop of redStops){
  if(stop===redMain&&rushBoarding.active)continue;
  const {L,x,curb,key,active}=stop,d=L.dir,phase=active?.dwell||0;
  const vis=visibleDistance(x,1,curb(x),19);
  if(vis<0||(!batchExport&&vis>footDetailRanges[batchQuality]**2))continue;
  const front=x+d*(active?.len||11.5)*.330,rear=x-d*(active?.len||11.5)*.173;
  for(let j=0;j<3;j++){
   const i=key*3+j;
   const gettingOff=j===2;
   const waitX=front-d*(j===0?.85:2.15),waitZ=curb(waitX)+d*(1.05+(j===1?.55:0));
   let q=0,px=waitX,pz=waitZ,feet=.24,show=1,walking=false;
   if(gettingOff){
    q=clamp((phase-1.0)/2.7,0,1);show=phase>=1.0&&phase<dwellBus?1:0;walking=show>0;
    px=rear-d*(2.15*sm(.40,1,q)+3.5*sm(3.7,7.6,phase));
    pz=curb(rear)+d*mix(-.41,2.20,sm(0,.79,q));
    feet=mix(.44,.24,sm(0,.29,q));
   }else{
    const start=3.30+(j===0?0:1.60);
    q=clamp((phase-start)/1.74,0,1);show=q>=.995?0:1;walking=q>0&&q<1;
    px=mix(waitX,front,sm(0,.62,q));pz=mix(waitZ,curb(front)-d*.48,sm(.10,1,q));
    feet=mix(.24,.44,sm(.63,.94,q));
    if(!active){
     const elapsed=t-stop.lastServed-j*.6, incoming=sm(2.7,5.6,elapsed);
     show=elapsed<2.7?0:1;walking=incoming>0&&incoming<1;
     px-=d*3.1*(1-incoming);pz+=d*1.20*(1-incoming);
    }
   }
   const angle=gettingOff?(d>0?0:PI):(d>0?PI:0);
   if(show)poseRushPerson(i,px,pz,feet,angle,walking,t);
  }
 }
}
function renderRider(i,x,y,z,a,phase,near){
 const sa=Math.sin(a),ca=Math.cos(a);
 const at=(o,j,dz,h,w,sy,sz,rx=0,ay=a,dx=0)=>pose(o,j,x+sa*dz+ca*dx,y+h,z+ca*dz-sa*dx,w,sy,sz,ay,rx);
 for(let k=0;k<2;k++){
  const side=k*2-1;
  at(bikeWheels,2*i+k,.54*side,.34,.34,.34,.072,0,a+PI*.5);
  if(!near)continue;
  const segment=(id,z0,y0,z1,y1,dx,r)=>at(riderLimbs,6*i+3*k+id,(z0+z1)/2,(y0+y1)/2,r,Math.hypot(z1-z0,y1-y0),r,Math.atan2(z1-z0,y1-y0),a,dx*side);
  const pedal=.165*Math.sin(phase)*side,foot=.36+.165*Math.cos(phase)*side;
  const knee=.16+.10*side*Math.cos(phase),bend=.61+.085*side*Math.cos(phase);
  segment(0,-.19,.96,knee,bend,.104,.071);
  segment(1,knee,bend,pedal,foot,.104,.056);
  segment(2,.052,1.31,.39,1.03,.184,.052);
 }
 at(bikeFrame,4*i,0,.68,.075,.087,1.04,-.2);
 at(bikeFrame,4*i+1,-.235,.6,.069,.073,.77,.56);
 at(bikeFrame,4*i+2,.43,.66,.054,.75,.068,-.22);
 at(bikeFrame,4*i+3,.36,1.03,.53,.05,.055);
 at(riderBodies,i,-.074,1.14,.232,.35,.178,.46);
 at(riderHeads,i,.117,1.51,.145,.17,.135);
 if(near)at(helmets,i,.13,1.63,.17,.094,.18);
}
const flockOffsets=[125,452,821,568];
function riverBirds(t,detail){
 if(flightMotion.matches||state.weather==='storm'||state.weather==='heavy')return;
 const count=detail?24:10;
 for(let i=0;i<count;i++){
  const flock=Math.floor(i/6),k=i%6,side=k%2?1:-1;
  const phase=(t*(8+flock*.55)+flockOffsets[flock]-k*2.1)%1660;
  const x=(flock%2?1:-1)*(phase-830),z=riverZ(x)+6*Math.sin(x*.024)+side*k*1.08;
  const y=17+flock*4+3*Math.sin(x*.031)+.45*Math.cos(t*1.7+i);
  if(visibleDistance(x,y,z,2)<0)continue;
  const a=Math.atan2(flock%2?1:-1,(flock%2?1:-1)*(riverZ(x+1)-riverZ(x)+.144*Math.cos(x*.024)));
  const flap=.15+.69*Math.sin(t*12+i*1.6)*sm(-.44,.44,Math.sin(t*1.2+i*.5));
  pose(birdBodies,i,x,y,z,.102,.108,.35,a);
  for(let j=0;j<2;j++)pose(birdWings,i*2+j,x,y,z,.81,1,1,a+j*PI,0,flap);
 }
}
const roadStops=bridges.map(cx=>({cx,i:crossing.indexOf(cx),
 bike:wing(cx,bikeTrack(cx)),walk:wing(cx,walkTrack(cx))}));
const cycleLanes=[-1,1].map(dir=>({dir,list:parkBikes.filter(v=>v.dir===dir),
 prior:new Float64Array(parkBikePerDirection),order:(a,b)=>dir*(a.p-b.p)}));
function progressBikeWalk(dt,t,detail){
 walkDogs(t,batchEye);
 seated.forEach(([x,z],i)=>{
  const d=visibleDistance(x,1,z,2);
  if(d>=0&&d<190**2)walkers.draw(i,x,.08,z,PI,pathColors[i%6],0,'bench',d<85**2);
 });
 riverBirds(t,detail);
 const span=cycleMax-cycleMin;
 for(const stop of roadStops){
  const pwr=cityPowerLevel(stop.walk,riverZ(stop.walk));
  stop.red=pwr>=.22&&status(t,stop.i,0,0)!==2;
 }
 const getStop=(p,dir,fn)=>{
  let near=Infinity;
  for(const stop of roadStops){
   if(!stop.red)continue;
   const xx=(fn===bikeTrack?stop.bike:stop.walk)-dir*8.5,dist=(xx-p)*dir;
   if(dist>=0&&dist<near)near=dist;
  }
  return near;
 };
 const wrap=p=>cycleMin+(((p-cycleMin)%span)+span)%span;
 const height=(x,z)=>{
  let lift=0;
  for(const {cx} of roadStops)lift=Math.max(lift,1-sm(6.8,9.5,Math.abs(x-wing(cx,z))));
  return .08+.251*lift;
 };
 for(let i=0;i<parkPeds.length;i++){
  const obj=parkPeds[i],{dir,speed,phase}=obj,passed=getStop(obj.p,dir,walkTrack);
  const dx=Math.min(speed*dt,Math.max(0,passed-.24))*dir;obj.p=wrap(obj.p+dx);obj.phase+=Math.abs(dx)*TAU/1.52;
  const x=obj.p,z=walkTrack(x)+dir*.71,a=Math.atan2(dir,(walkTrack(x+1)-walkTrack(x-1))*.5*dir);
  const vis=visibleDistance(x,1,z,4);
  if(vis<0||(!batchExport&&vis>footDetailRanges[batchQuality]**2))continue;
  if(!camDensity(detail,i,parkPedN))continue;
  drawWalker(pedestrians.length+i,x,height(x,z),z,a,pathColors[i%6],obj.phase,passed>.25);
 }
 for(const {dir,list:lane,prior,order} of cycleLanes){
  lane.sort(order);
  for(let i=0;i<lane.length;i++)prior[i]=lane[i].p;
  for(let i=0;i<lane.length;i++){
   const v=lane[i],ahead=prior[(i+1)%lane.length],g=((ahead-prior[i])*dir+span)%span;
   const room=Math.min(g-2.2,getStop(v.p,dir,bikeTrack)),speed=Math.min(v.speed,Math.max(0,(room-.46)*1.43));
   v.v=mix(v.v,speed,1-Math.exp(-dt*(speed<v.v?7:2.4)));
   v.p=wrap(v.p+dir*Math.min(v.v*dt,Math.max(0,room-.31)));
  }
 }
 for(let i=0;i<parkBikes.length;i++){
  const v=parkBikes[i],x=v.p,z=cycleBand(x,v.dir),y=height(x,z),a=Math.atan2(v.dir,(bikeTrack(x+1)-bikeTrack(x-1))*.5*v.dir);
  const vis=visibleDistance(x,1,z,4);
  if(vis<0||(!batchExport&&vis>footDetailRanges[batchQuality]**2))continue;
  if(camDensity(detail,i,parkBikeN))renderRider(i,x,y,z,a,v.phase+x*v.dir*1.85,batchExport||vis<queuedDetailRanges[batchQuality]**2);
 }

}
function camDensity(detail,i,n){return detail||i<n*.75?1:0}
function pedestrianPose(p,t){
 const foot=crossFoot(p.ix,p.r,p.side),edge=foot.half+2.5;
 const {dir,progress,moving}=crossPosition(signalTime(t,p.ix,p.r),cityPlan,2*edge,1.66+p.speed*.14,.12+p.bias/86,p.side,true);
 return {x:foot.x,z:foot.z+dir*edge*(1-2*progress),center:foot.z,half:foot.half,dir,active:moving};
}
// Sidewalk traffic also crosses side streets. Wait on the curb unless
// there is enough time to reach the opposite sidewalk in the same phase.
function alongSidewalk(p,t){
 const dt=Math.max(0,t-(p.lastTime??t));
 p.lastTime=t;
 const speed=Math.max(1.12,p.speed),dir=p.side;
 let x=p.at??p.x,advance=speed*dt;
 for(let i=0;i<crossing.length;i++){
  const cx=crossing[i];
  if(Math.abs(cx-x)>48)continue;
  const pz=roadZ(cx,p.r)+dir*(roads[p.r].half+2.7+(p.lateral||0));
  const center=wing(cx,pz);
  const gap=(center-x)*dir-8.3;
  if(gap<0&&gap> -16.6&&p.at===undefined)x=center-dir*8.3;
  if(gap>=-.0001&&gap<=advance&&cityPowerLevel(center,pz)>=.22&&!canStart(walkPhase(t,i,p.r),cityPlan,16.6/speed,false))
   advance=Math.max(0,gap);
 }
 p.at=x+dir*advance;
 if(p.at>710)p.at=-650;
 if(p.at< -650)p.at=710;
 p.distance=(p.distance||0)+advance;
 return {x:p.at,moving:advance>0};
}
function updatePeople(t,detail){
 for(let i=0;i<pedestrians.length;i++){
 const p=pedestrians[i],visible=detail||i<46||p.lateral!==undefined;
 let x,z,angle,y=.29,step=t*p.speed*TAU/1.52+p.seed,moving=true;
 if(p.walk){
  const p2=pedestrianPose(p,t);
  x=p2.x;z=p2.z;angle=p2.dir===1?PI:0;
  y=mix(.29,.09,1-sm(p2.half-.45,p2.half+1.9,Math.abs(z-p2.center)));
  moving=p2.active;step=(p2.half+2.5-p2.dir*(z-p2.center))*TAU/1.52;
 }else{
  ({x,moving}=alongSidewalk(p,t));
  step=p.distance*TAU/1.52+p.seed;
  z=roadZ(x,p.r)+p.side*(roads[p.r].half+2.7+(p.lateral||0));angle=Math.atan2(2*p.side,p.side*(roadZ(x+1,p.r)-roadZ(x-1,p.r)));
   if(redMain&&p.r===redMain.L.ri&&p.side===redMain.L.dir){
    // Through movement goes behind the waiting zone, never through the bus.
    const bypass=1-sm(5.0,10.2,Math.abs(x-redMain.x));
    z+=p.side*.88*bypass;
   }
 }
 const vis=visibleDistance(x,1,z,3);
 if(!visible||vis<0||(!batchExport&&vis>footDetailRanges[batchQuality]**2))continue;
 drawWalker(i,x,y,z,angle,pendHeads[i],step,moving);
 }
}
const flakeMax=1800,flakeSeeds=[];
const flakePos=new Float32Array(flakeMax*3),flakeSizes=new Float32Array(flakeMax);
const snowRnd=rng(776632);
for(let i=0;i<flakeMax;i++){flakeSeeds.push([snowRnd(),snowRnd(),snowRnd(),snowRnd()]);flakeSizes[i]=.72+snowRnd()*1.2;}
const snowGeo=new T.BufferGeometry();
snowGeo.setAttribute('position',new T.BufferAttribute(flakePos,3).setUsage(T.DynamicDrawUsage));
snowGeo.setAttribute('flakeSize',new T.BufferAttribute(flakeSizes,1));
const snowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{snowfall,night},
vertexShader:`attribute float flakeSize; varying float fFade; void main(){vec4 v=modelViewMatrix*vec4(position,1.);float depth=-v.z;gl_Position=projectionMatrix*v;gl_PointSize=clamp(flakeSize*145./max(1.,depth),1.,5.1);fFade=smoothstep(.3,6.,depth)*(1.-smoothstep(85.,158.,depth));}`,
fragmentShader:`varying float fFade;uniform float snowfall,night;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),1.5)*snowfall*fFade;gl_FragColor=vec4(mix(vec3(.92,.96,1.),vec3(.58,.72,.88),.56*night),a*.90);}`});
const snowFx=new T.Points(snowGeo,snowMat);snowFx.frustumCulled=false;scene.add(snowFx);
const snowForward=new V();
function renderFlakes(t){
 snowFx.visible=snowfall.value>.013;
 if(!snowFx.visible)return;
 const n=[430,780,1220,flakeMax][state.qualityActual];
 camera.getWorldDirection(snowForward);
 const cx=camera.position.x+snowForward.x*53,cz=camera.position.z+snowForward.z*53,cy=camera.position.y+snowForward.y*34;
 const period=132,m=(a,p)=>((a%p)+p)%p;
 for(let i=0;i<n;i++){
  const [x,y,z,d]=flakeSeeds[i],k=i*3;
  flakePos[k]=cx+m(x*156-t*(.55+d*.81)+Math.sin(t*.9+d*TAU)*2.1,156)-78;
  flakePos[k+1]=Math.max(.85,cy+m(y*period-t*(1.4+d*2.5),period)-62);
  flakePos[k+2]=cz+m(z*156+Math.sin(t*.65+d*19)*2.7,156)-78;
 }
 const position=snowGeo.attributes.position;
 position.clearUpdateRanges();position.addUpdateRange(0,n*3);position.needsUpdate=true;
 snowGeo.setDrawRange(0,n);
}
const rainN=3200, rainData=new Float32Array(rainN*6), rainInfo=[];
for(let i=0;i<rainN;i++)rainInfo.push([rand()*2-1,rand(),rand()*2-1,rand()]);
const rainGeo=new T.BufferGeometry();
rainGeo.setAttribute('position',new T.BufferAttribute(rainData,3).setUsage(T.DynamicDrawUsage));
const rainMat=new T.LineBasicMaterial({color:'#cfdfed',transparent:true,opacity:.28,depthWrite:false});
const rainFx=new T.LineSegments(rainGeo,rainMat);rainFx.frustumCulled=false;scene.add(rainFx);
const rainStrength={clear:0,cloud:0,snow:0,rain:.40,heavy:.81,storm:1};
const rainLevel=()=>rainStrength[state.weather]||0;
const boltGeometry=new T.BufferGeometry(),boltData=new Float32Array(16*6);
boltGeometry.setAttribute('position',new T.BufferAttribute(boltData,3).setUsage(T.DynamicDrawUsage));
const boltMaterial=new T.LineBasicMaterial({color:'#c6dcff',transparent:true,opacity:0,depthWrite:false,fog:false,toneMapped:false});
const stormBolt=new T.LineSegments(boltGeometry,boltMaterial);
stormBolt.frustumCulled=false;stormBolt.visible=false;scene.add(stormBolt);
// Directional fill from the actual strike, without a second shadow pass.
const flashLight=new T.DirectionalLight(0xc6dcff,0);
scene.add(flashLight);
const weatherRand=rng(4399),stormAt=new V();
let activeWeather='',nextStrike=Infinity,strikeAt=-Infinity,stormFlash=0,lastThunderDelay=0,strikeCount=0;
function makeBolt(){
 stormAt.set(420,17,670+weatherRand()*285);
 stormAt.x+=weatherRand()*360;
 const peak=stormAt.y+310+weatherRand()*115;
 let x=stormAt.x,y=peak,z=stormAt.z,i=0;
 for(;i<10;i++){
  const target=(i+1)/10, xx=i===9?stormAt.x:x+(weatherRand()-.5)*47,
    yy=mix(peak,stormAt.y,target),zz=i===9?stormAt.z:z+(weatherRand()-.5)*39;
  boltData.set([x,y,z,xx,yy,zz],i*6);
  x=xx;y=yy;z=zz;
 }
 for(let j=0;j<3;j++){
  const k=(2+j*2)*6, dir=weatherRand()<.5?-1:1,w=22+weatherRand()*33;
  x=boltData[k];y=boltData[k+1];z=boltData[k+2];
  boltData.set([x,y,z,x+dir*w*.62,y-19,z+6,x+dir*w*.62,y-19,z+6,x+dir*w,y-39,z-6],i*6);
  i+=2;
 }
 boltGeometry.attributes.position.needsUpdate=true;
}
function updateStorm(t){
 if(activeWeather!==state.weather){
  activeWeather=state.weather;strikeAt=-Infinity;
  nextStrike=activeWeather==='storm'?t+2.25:Infinity;
 }
 if(activeWeather==='storm'&&t>=nextStrike){
  strikeAt=t;nextStrike=t+12+weatherRand()*8;
  makeBolt();strikeCount++;flashLight.position.set(stormAt.x,560,stormAt.z);
  lastThunderDelay=camera.position.distanceTo(stormAt)/343;
  thunderAudio(lastThunderDelay);
 }
 const q=t-strikeAt, reduced=reducedEvent.matches;
 stormFlash=q>=0&&!reduced ? sm(0,.07,q)*(1-sm(.12,1.45,q)) : 0;
 flashLight.intensity=stormFlash*2.45;
 stormBolt.visible=q>=0&&q<.39&&!reduced;
 boltMaterial.opacity=q>=0 ? .80*sm(0,.045,q)*(1-sm(.09,.39,q)):0;
}
let cityAudio=null;
const thunderAudio=delay=>cityAudio?.thunder(delay);
const mixCityAudio=()=>cityAudio?.mix();
const setAudioLabel=()=>cityAudio?.setLabel();
const toggleCityAudio=()=>cityAudio?.toggle();
const wetStripeMat=new T.MeshBasicMaterial({color:'#8399ad',transparent:true,opacity:0,depthWrite:false});wetStripeMat.polygonOffset=true;wetStripeMat.polygonOffsetFactor=-1;
for(let r=0;r<3;r++)terrainStrips(-1450,1450,145,.122,x=>roadZ(x,r)-roads[r].half+.2,x=>roadZ(x,r)+roads[r].half-.2,wetStripeMat);
const presets={
 sky:{eye:[-618,206,-813],look:[101,123,100],fov:38},
 air:{eye:[-365,830,-450],look:[128,42,108],fov:41},
 tajamar:{eye:[-185,372,-83],look:[61,18,111],fov:48},
 river:{eye:[-458,27,-274],look:[57,142,51],fov:49},
 street:{eye:[197,1.98,footCenter(197,1,1)],look:[-20,1.24,roadZ(-20,1)+3.2],fov:64},
 busstop:{eye:[141.4,2.30,redMain.curb(141.4)+4.30],look:[127.0,1.87,redMain.curb(127)+1.04],fov:66},
 helipad:{eye:[padWorld.x+45,234,padWorld.z-78],look:[padWorld.x+4,198,padWorld.z+2],fov:49},
 andes:{eye:[-1100,480,-558],look:[470,155,440],fov:45},
 hd:{eye:[-660,244,-364],look:[278,154,303],fov:42},
 station:{eye:[-79,52,-115],look:[29,33,72],fov:52},
 cabincam:{eye:cabinEye.toArray(),look:[cabinFocus.x,cabinFocus.y-2.25,cabinFocus.z],fov:55},
 park:{eye:[-257,1.86,walkTrack(-257)+.2],look:[-115,1.39,walkTrack(-115)+4.3],fov:62},
 quakeFrame:{eye:[-148,242,-792],look:[119,105,57],fov:38.2}
};
const fps=el('fps');
const labels=landmarks.map(l=>{
 const n=document.createElement('button');n.type='button';n.className='label hud';n.textContent=l.name;n.hidden=true;document.body.append(n);
 const node={...l,el:n};n.addEventListener('click',()=>openLandmark(node));return node;
});
const state={season:'auto',view:'sky',clock:17+40/60,weather:'clear',haze:.28,rainClear:false,density:.65,quality:'auto',qualityActual:mobile?0:1,labels:true,running:false,phenomenon:'none',eventTime:0,sway:0,paused:matchMedia('(prefers-reduced-motion: reduce)').matches,hidden:false,cin:false,real:0};
let speedDt=0,smoothMS=19,perfSec=0,autoWarm=0,perfLast=0,fly=null,filmAt=0,filmIndex=0,qualityDetail=1,reportedFPS=0,lastTs=0,lastSignal=-1,toastTimer=0;
const renderCabin=cockpit(T,scene);
const explorer=createExplorer({camera,ctr,sky:skies,scheduleDraw,selectView,roadZ,walkTrack,wing,bridges,lanes,state,translate:t});
const route=['sky','river','park','station','street','air','andes'];
const projection=new V();
function setSantiagoHd(){
 disableLive();
 finishCityEvent();
 setPhenomenon('none');
 dryingSince=state.real;state.rainClear=true;state.weather='clear';state.running=false;
 syncSunsetTime(13.42);state.haze=.035;
 el('haze').value=3.5;el('hazeOut').value='4%';syncWeatherMenu();press('cycle',false);
}
function gotoView(key,instant=false){
 explorer.leave();
 const d=presets[key]; if(!d)return;manualCamera=false;sunsetFramed=false;if(key==='hd')setSantiagoHd();
 if(key!=='quakeFrame'){if(!activeCityEvent&&isQuake(state.phenomenon)&&quakeGuided)setPhenomenon('none');leaveSunView(false);quakeFramed=false;state.view=key;syncViewMenu();}
 const pos=new V(...d.eye),target=new V(...d.look);let viewFov=d.fov;
 // Fit the reference's skyline across the Mapocho; preserve the five tower
 // silhouettes in a tall phone viewport instead of orbiting to another angle.
 if(key==='quakeFrame'){
  const aspect=innerWidth/Math.max(1,innerHeight);
  const scale=Math.max(1,.80/aspect);
  viewFov=2*Math.atan(Math.tan(d.fov*PI/360)*scale)*180/PI;
 }
 if(innerWidth/innerHeight<.98&&key!=='street'&&key!=='busstop'&&key!=='park'&&key!=='quakeFrame'){
  const portrait=1+(.98-innerWidth/innerHeight)*.6;
  const a=pos.clone().sub(target);a.x*=1.17*portrait;a.z*=1.29*portrait;a.y*=1.23*portrait;pos.copy(target).add(a);
 }

 if(instant){ctr.maxPolarAngle=(key==='quakeFrame'?.66:key==='street'||key==='busstop'||key==='park'?.4999:.487)*PI;camera.position.copy(pos);ctr.target.copy(target);camera.fov=viewFov;camera.updateProjectionMatrix();ctr.update();fly=null;}
 else fly={start:camera.position.clone(),from:ctr.target.clone(),target,pos,fov:camera.fov,wantFov:viewFov,k:0,duration:state.cin?5.1:1.36};
}
function updateCamera(dt){
 if(explorer.active){fly=null;explorer.update(dt);return;}
 if(pair)applyPair();
 if((fly&&!fly.manualZoom)||tour||eventPoseLocked||landmarkPose||sunBookmark||sunsetFramed)manualCamera=false;
 if(tour){showTourFrame();return;}
 if(fly){fly.k=Math.min(1,fly.k+dt/fly.duration);
 let q=fly.k;q=fly.quickStart?q*(2-q):q<.5?4*q*q*q:1-((-2*q+2)**3)/2;
 camera.position.lerpVectors(fly.start,fly.pos,q);
 ctr.target.lerpVectors(fly.from,fly.target,q);
 camera.fov=mix(fly.fov,fly.wantFov,q);camera.updateProjectionMatrix();
 if(fly.manualZoom)rememberCamera();
 if(fly.k>=1)fly=null;
 }
 const firstPerson=state.view==='street'||state.view==='busstop'||state.view==='park'||state.view==='cabincam';
 const poseLocked=eventPoseLocked||isQuake(state.phenomenon)&&quakeGuided&&!fly;
 ctr.maxPolarAngle=(manualCamera||eventPoseLocked||landmarkPose?.965:sunBookmark||sunsetFramed?.965:quakeFramed?.66:firstPerson?.4999:.487)*PI;
 if(fly||!poseLocked)ctr.update();else camera.lookAt(ctr.target);
 skies.position.copy(camera.position);
}
function press(id,status){el(id).setAttribute('aria-pressed',status);}
function showToast(key){el('toast').textContent=t(key);el('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el('toast').hidden=true,2900);}
function getEventAudioState(){
 let heliStrength=0, heliIdle=false;
 if(heliFlight.visible){
  const d=camera.position.distanceTo(heliFlight.position);
  heliStrength=1-sm(18,320,d);
  heliIdle=heliPhase==='parked';
 }else if(rescueHelicopter?.visible){
  const d=camera.position.distanceTo(rescueHelicopter.position);
  heliStrength=1-sm(22,300,d);
 }
 const blk=blackoutClock.value>=0?sm(.10,.36,blackoutClock.value)*(1-sm(.62,.95,blackoutClock.value)):0;
 return {gust:stationGust,flood:floodStrength.value,eclipse:eclipseAmount.value,blackout:blk,heliStrength,heliIdle};
}
cityAudio=createCityAudio({T,camera,state,roads,roadZ,wing,streetSlope,fleet,responseActive,rainLevel,getEventAudioState,clamp,sm,el,t,showToast});
function setHidden(val){
 state.hidden=val;el('landmarkCard').hidden=val||!activeLandmark;document.querySelectorAll('.hud:not(.label):not(#landmarkCard)').forEach(n=>n.hidden=val);el('restore').hidden=!val;hudDirty=true;
}
// A short, illustrative north-bank carriageway for the highway shot.
// Keep the rest of the model, including the walking and cycle paths, unchanged.
const northRoad=x=>lowerPark(x,21.35);
const sampleTour=createTracks(T,gondolaPaths[1],riverZ,northRoad);
let tour=null,carriageway=null;
function buildCarriageway(){
 const group=new T.Group();
 const strip=(z,w,y,m)=>group.add(terrainStrips(-221,147,84,y,x=>northRoad(x)+z-w/2,x=>northRoad(x)+z+w/2,m));
 strip(0,7.7,.24,mat.roads);
 const paint=M('#ebe6cf'),rails=[],lines=[];
 for(const side of [-1,1])strip(side*3.42,.13,.257,paint);
 for(let x=-218;x<145;x+=4){
  const yaw=-Math.atan((northRoad(x+2)-northRoad(x-2))/4);
  if((x+218)%8===0)lines.push([x,.26,northRoad(x),3,.018,.135,yaw]);
  for(const side of [-1,1]){
   const z=northRoad(x)+side*3.75;
   rails.push([x,.67,z,4.13,.75,.26,yaw],[x,1.16,z,4.13,.085,.12,yaw],[x,1.09,z,.1,.3,.1,yaw]);
  }
 }
 for(const [list,matl] of [[rails,mat.metal],[lines,paint]]){
  const batch=new T.InstancedMesh(B,matl,list.length);
  list.forEach(([x,y,z,w,h,d,a],i)=>{
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,a,0);dummy.updateMatrix();
   batch.setMatrixAt(i,dummy.matrix);
  });
  group.add(batch);
 }
 signage('Costanera Norte  ↑',-150,northRoad(-150),-PI/2-Math.atan((northRoad(-148)-northRoad(-152))/4),group,true);
 const portal=new T.Group();group.add(portal);
 portal.position.set(143,0,northRoad(143));
 portal.rotation.y=-Math.atan((northRoad(144)-northRoad(142))/2);
 box(mat.concrete,0,5.98,0,9,.74,10,portal);
 box(mat.black,3,2.85,0,.4,5.65,8.6,portal);
 for(const side of [-1,1])box(mat.concrete,0,2.85,side*4.25,9,5.7,.61,portal);
 const cars=['#a63a2b','#b8c5ca','#31435b'].map(color=>{
  const car=new T.Group(),body=M(color,{metalness:.27,roughness:.31});
  group.add(car);
  box(body,0,.58,0,1.84,.74,4.3,car,true);
  mesh(glassShape,mat.busGlass,0,1.09,-.12,1.63,.52,2.2,car);
  box(body,0,1.37,-.12,1.5,.09,1.9,car);
  for(const side of [-1,1]){
   box(rearGlow,side*.61,.69,-2.16,.4,.17,.035,car);
   for(const end of [-1,1])mesh(wheelGeo,rubber,side*.89,.33,end*1.34,.33,.13,.33,car).rotation.z=PI/2;
  }
  return car;
 });
 group.userData.drive=u=>{
  cars.forEach((car,i)=>{
   const x=-208+303*u+[24,49,73][i]-u*[7,18,34][i];
   car.position.set(x,.24,northRoad(x)+(i===1?-1.65:1.65));
   car.rotation.y=Math.atan2(1,(northRoad(x+1)-northRoad(x-1))/2);
  });
 };
 scene.add(group);
 return group;
}
function syncTourControls(){
 const key=state.paused?'tourResume':'tourPause';
 el('filmIcon').textContent=state.paused?'▶':'Ⅱ';
 el('filmLabel').dataset.i=key;
 el('filmLabel').textContent=el('film').title=t(key);
 el('tourName').dataset.i=tour.title;
 el('tourName').textContent=t(tour.title);
}
function showTourFrame(){
 const u=tour.time/tour.duration;
 sampleTour(tour.key,u,camera,ctr.target);
 if(tour.key==='highway')carriageway.userData.drive(u);
 skies.position.copy(camera.position);
 el('tourSeek').value=Math.round(u*1000);
 const clock=Math.floor(tour.time)+' / '+tour.duration+' s';
 if(el('tourClock').value!==clock)el('tourClock').value=clock;
 el('tourSeek').setAttribute('aria-valuetext',clock);
}
function startTour(key){
 if(explorer.active)selectView(state.view);
 if(exporting||!tours[key])return;
 disableLive();
 finishCityEvent();toggleFilm(false);setPhenomenon('none');closeLandmark(true);
 const before={pose:poseNow(),paused:state.paused,running:state.running,hour:state.clock,
  weather:state.weather,haze:state.haze,rainClear:state.rainClear,dryingSince,landmarkPose};
 tour={...tours[key],key,time:0,before};
 if(key==='highway'){
  carriageway??=buildCarriageway();
  carriageway.visible=true;
 }
 fly=null;state.cin=true;state.running=false;press('cycle',false);press('film',true);
 applyEventEnv({...tour,rainClear:false});
 camera.zoom=1;
 togglePause(false);
 sceneMenu.open=false;el('tourBar').hidden=false;el('film').focus({preventScroll:true});
 showTourFrame();hudDirty=true;
}
function endTour(){
 const before=tour.before;
 tour=null;state.cin=false;
 if(carriageway)carriageway.visible=false;
 el('tourBar').hidden=true;
 state.running=before.running;press('cycle',before.running);
 applyEventEnv(before);dryingSince=before.dryingSince;
 landmarkPose=before.landmarkPose;restorePose(before.pose);
 togglePause(before.paused);hudDirty=true;
}
for(const button of document.querySelectorAll('[data-tour]')){
 button.addEventListener('click',()=>startTour(button.dataset.tour));
}
el('tourSeek').addEventListener('input',e=>{
 if(!tour||exporting)return;
 tour.time=tour.duration*Number(e.target.value)/1000;
 showTourFrame();
});
el('tourEnd').addEventListener('click',()=>{toggleFilm(false);el('film').focus({preventScroll:true});});
function toggleFilm(on){
 if(!on&&tour)endTour();
 const was=state.cin;
 if(on&&was)return;
 if(on)finishCityEvent();
 if(!on&&was)fly=null;
 if(on){setPhenomenon('none');if(state.paused)togglePause(false);}
 state.cin=on;press('film',on);
 const label=el('filmLabel'),key=on?'filmStop':'filmStart';
 el('filmIcon').textContent=on?'Ⅱ':'▶';label.dataset.i=key;label.textContent=translations[key][lang];
 el('film').title=translations[key][lang];
 if(!on)return;
 filmAt=0;
 // Do not spend the first leg travelling to the view already on screen.
 const here=route.indexOf(state.view);
 filmIndex=here<0?0:(here+1)%route.length;
 gotoView(route[filmIndex]);
 if(fly){fly.quickStart=true;fly.duration=2.15;}
}
function togglePause(on){if(on&&state.cin&&!tour)toggleFilm(false);state.paused=on;scheduleDraw();if(tour)syncTourControls();el('pause').dataset.i=on?'play':'pause';press('pause',on);tr();}
function clockText(t){const m=Math.round(t*60)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
function syncSceneClock(h=state.clock){
 const clock=el('sceneClock'), current=clockText(h);
 if(clock.value!==current)clock.value=current;
}
const dayTop=new C('#346fa4'),dayLine=new C('#accbdc'),evenTop=new C('#45477e'),evenLine=new C('#ff9356'),nightTop=new C('#0b1528'),nightLine=new C('#34405c'),blueTwilight=new C('#295789'),blueHorizon=new C('#557e9a'),warmSun=new C('#ed9b60'), whiteSun=new C('#fff0d9'), blueH=new C('#bdd7ff'),nightH=new C('#809dc1'), over=new C('#888f9c'), neutralSoil=new C('#c0aca0');
const moonAxis=new V(),moonUp=new V(0,1,0);
const sunScreen=new V(), sunCameraAxis=new V();
let sunBookmark=null,quakeGuided=false,quakeFramed=false;
const sunButton=el('lookSun')||Object.assign(document.createElement('button'),{id:'lookSun',type:'button',hidden:true});
if(!sunButton.isConnected)el('phenomenon-status').after(sunButton);
function updateSunControl(){
 camera.updateMatrixWorld(true);
 const sunUp=sunDir.value.y>.016;
 sunScreen.copy(camera.position).addScaledVector(sunDir.value,700).project(camera);
 camera.getWorldDirection(sunCameraAxis);
 const visible=sunCameraAxis.dot(sunDir.value)>0&&Math.abs(sunScreen.x)<.91&&Math.abs(sunScreen.y)<.91;
 const key=sunBookmark?'eclipseBack':'eclipseLook';
 if(sunButton.dataset.i!==key){sunButton.dataset.i=key;sunButton.textContent=translations[key][lang];}
 sunButton.hidden=!!activeCityEvent||state.phenomenon!=='eclipse'||(!sunBookmark&&(!sunUp||visible));
}
function leaveSunView(restore){
 if(!sunBookmark)return;
 const saved=sunBookmark;sunBookmark=null;
 if(!restore)return;
 fly=null;ctr.maxPolarAngle=(quakeFramed?.66:state.view==='street'||state.view==='busstop'||state.view==='park'||state.view==='cabincam'?.4999:.487)*PI;
 camera.position.copy(saved.pos);ctr.target.copy(saved.target);
 camera.fov=saved.fov;camera.updateProjectionMatrix();ctr.update();
}
// Pick an eye on the sunward side of the district and aim between the
// horizon and the existing Sun. The light direction and clock never change.
function eclipseCityShot(){
 const d=sunDir.value, heading=new V(d.x,0,d.z).normalize();
 const across=new V(-heading.z,0,heading.x);
 const portrait=innerWidth/innerHeight<.98;
 const center=new V(47,41,104);
 const anchor=center.clone().addScaledVector(heading,portrait?-840:-690);
 anchor.y=(portrait?63:53)+36*(1-sm(.045,.24,d.y));
 const along=Math.hypot(d.x,d.z), rise=d.y/Math.max(.001,along);
 const offsets=portrait?[68,-68,132,-132,197,-197,260,-260]:[84,-84,145,-145,210,-210,270,-270];
 function clearSky(o){
  return !swayGroups.some(({g,height})=>{
   const x=g.position.x-o.x,z=g.position.z-o.z;
   const ahead=x*heading.x+z*heading.z;
   const beside=Math.abs(x*across.x+z*across.z);
   return ahead>0&&beside<52&&o.y+Math.max(0,ahead-40)*rise<height+12;
  });
 }
 const options=offsets.map(shift=>anchor.clone().addScaledVector(across,shift));
 const pos=options.find(clearSky)||options.at(-1);
 const altitude=Math.asin(d.y);
 const cityDirection=center.clone().sub(pos).normalize();
 const target=cityDirection.lerp(d,.44).normalize().multiplyScalar(440).add(pos);
 const fov=(portrait?54:47)+Math.max(0,altitude-.12)*(portrait?46:44);
 return {pos,target,fov};
}
function aimSun(){
 if(state.phenomenon!=='eclipse'||sunBookmark||sunDir.value.y<=.016)return;
 sunBookmark={pos:camera.position.clone(),target:ctr.target.clone(),fov:camera.fov};
 const {pos,target,fov}=eclipseCityShot();
 if(reducedEvent.matches){fly=null;camera.position.copy(pos);ctr.target.copy(target);camera.fov=fov;camera.updateProjectionMatrix();ctr.maxPolarAngle=.965*PI;ctr.update();}
 else fly={start:camera.position.clone(),from:ctr.target.clone(),pos,target,fov:camera.fov,wantFov:fov,k:0,duration:.96};
 updateSunControl();
}
sunButton.addEventListener('click',()=>{if(sunBookmark){leaveSunView(true);updateSunControl();}else aimSun();});
const reducedEvent=matchMedia('(prefers-reduced-motion: reduce)');
const isQuake=kind=>kind==='quake'||kind==='quake27f';
const quakeModes={
 quake:{duration:12,decay:4.15,sustain:4.4,fall:11.8,rise:1.5,strength:1},
 quake27f:{duration:23,decay:10.8,sustain:11.4,fall:22.8,rise:2.15,strength:2.12}
};
let eventLabel=null;
let sunsetPass=null,sunsetFramed=false;
function syncSunsetStop(key){
 const b=el('stopEvent');b.dataset.i=key;b.textContent=translations[key][lang];
}
function stopSunset(){
 if(!sunsetPass)return;
 sunsetPass=null;
 const n=el('sunsetStatus');n.hidden=true;delete el('sunsetPhase').dataset.i;
 syncSunsetStop('endEvent');el('stopEvent').hidden=state.phenomenon==='none';
}
function syncSunsetTime(h){
 state.clock=h;el('hour').value=h;el('hourOut').value=clockText(h);syncSceneClock(h);
}
function beginSunset(guided=true){
 setPhenomenon('none');toggleFilm(false);
 state.running=false;press('cycle',false);
 syncSunsetTime(16.72);
 sunsetPass={elapsed:0};
 applyAtmosphere(1);
 const {pos,target,fov}=eclipseCityShot();
 if(guided){
 state.view='sky';syncViewMenu();sunsetFramed=true;quakeFramed=false;
 if(reducedEvent.matches){
  fly=null;camera.position.copy(pos);ctr.target.copy(target);
  camera.fov=fov;camera.updateProjectionMatrix();ctr.maxPolarAngle=.965*PI;ctr.update();
 }else fly={start:camera.position.clone(),from:ctr.target.clone(),pos,target,fov:camera.fov,wantFov:fov,k:0,duration:.96};
 }
 syncSunsetStop('endSunset');el('stopEvent').hidden=false;
 sceneMenu.open=false;
 if(innerWidth<700)el('settings').open=false;
 sceneButton.focus({preventScroll:true});
 updateSunset(0);
}
function updateSunset(dt){
 if(!sunsetPass)return;
 const t=(sunsetPass.elapsed+=dt),q=clamp(t/26,0,1);
 syncSunsetTime(mix(16.72,19.34,q));
 const label=q<.54?'sunsetGlow':q<1?'sunsetLights':'sunsetEnd';
 const n=el('sunsetPhase');
 if(n.dataset.i!==label){el('sunsetStatus').hidden=false;n.dataset.i=label;n.textContent=translations[label][lang];}
 el('sunsetClock').value=clockText(state.clock);
 if(t>=30&&!activeCityEvent)stopSunset();
}
function setPhenomenon(kind){
 if(!['none','eclipse','quake','quake27f'].includes(kind))return;
 stopSunset();
 const previous=state.phenomenon;
 if(previous==='eclipse'&&kind!=='eclipse')leaveSunView(true);
 if(isQuake(previous)&&quakeGuided){fly=null;ctr.enabled=true;}
 quakeGuided=false;
 state.phenomenon=kind;state.eventTime=0;
 if(kind==='eclipse')for(const l of labels)l.el.hidden=true;
 el('stopEvent').hidden=kind==='none';
 if(kind==='none'){const node=el('phenomenon-status');node.hidden=true;delete node.dataset.i;eventLabel=null;}
 for(const b of document.querySelectorAll('button[data-event]'))b.setAttribute('aria-pressed',String(b.dataset.event===kind));
 if(kind!=='none'){
  toggleFilm(false);
  // An explicitly triggered demonstration can run even if the city is paused.
  if(isQuake(kind)&&(!activeCityEvent||activeCityEvent.guided)){quakeGuided=quakeFramed=true;ctr.enabled=false;gotoView('quakeFrame',reducedEvent.matches);}
  if(kind==='eclipse'&&(!activeCityEvent||activeCityEvent.guided))aimSun();
 }
 updateSunControl();
}
function progressPhenomenon(dt){
 const ph=state.phenomenon;
 if(ph==='eclipse'||(isQuake(ph)&&(!quakeGuided||!fly||activeCityEvent?.cut)))state.eventTime+=dt;
 const t=state.eventTime, q=clamp(t/23.5,0,1);
 if(ph==='eclipse'){
   const edge=sm(0,.07,q)*(1-sm(.92,1,q)),align=1-Math.abs(2*q-1);
   eclipseActive.value=sunDir.value.y>.016?edge:0;eclipseAmount.value=sunDir.value.y>.016?sm(.39,.994,align):0;
   sunCut.value=mix(-.042,.042,q);
 }else {eclipseAmount.value=eclipseActive.value=0;sunCut.value=0;}
 const mode=quakeModes[ph], strong=ph==='quake27f';
 const burst=strong ? .70+.30*Math.sin(t*.79+.28*Math.sin(t*.51))**2 : .75+.25*Math.sin(t*1.41)**2;
 const shake=mode&&!reducedEvent.matches
  ? sm(.05,mode.rise,t)*(1-sm(mode.decay,mode.fall,t))*burst*mode.strength : 0;
 if(shake||state.sway){
  sun.shadow.needsUpdate=true;
  for(const {g,height,id,cohort} of swayGroups){
   if(cohort==='park'){
    // Close neighbours share the wave direction but retain individual timing
    // and amplitudes, keeping their narrow separation even in the strong mode.
    const i=id%3, phase=t*3.88+(i-1)*.085;
    const gain=shake*(.0129+i*.00019),common=t*2.34;
    g.rotation.x=gain*(.73*Math.sin(phase)+.25*Math.sin(common+.34));
    g.rotation.z=gain*(.79*Math.sin(phase*.91+.7)+.19*Math.sin(common+.95));
    continue;
   }
   const w=mix(4.95,2.75,sm(55,260,height));
   const low=cohort==='mut'?.0049:.0085;
   const k=shake*mix(low,.0102,sm(60,270,height));
   if(strong){
    // A smooth shared lateral pulse plus each tower's damped visual response.
    const common=t*2.65+.22*Math.sin(t*1.21),local=t*w+id*.31;
    g.rotation.x=k*(.47*Math.sin(common)+.56*Math.sin(local)+.17*Math.sin(local*.62+id*.5));
    g.rotation.z=k*(.52*Math.sin(common*.78+.9)+.49*Math.sin(local*.83+id*.19));
   }else{
    g.rotation.x=k*(Math.sin(t*w+id*.31)+Math.sin(t*w*.58+id)*.3);
    g.rotation.z=k*(.70*Math.sin(t*w*.81+id*.53)+.22*Math.sin(t*w*1.65));
   }
  }
 }
 state.sway=shake;
 const desc=ph==='eclipse'?(sunDir.value.y<=.016?'eclipseNight':q<.43?'eclipseIn':q<.58?'eclipseTotal':'eclipseOut'):mode?(activeCityEvent?.key==='quake27f'&&t>=23?'responsePhase':quakeGuided&&fly?'quakeFrame':reducedEvent.matches?'reduced':strong?(t<mode.sustain?'quake27fIn':'quake27fOut'):(t<mode.sustain?'quakeIn':'quakeOut')):null;
 if(desc!==eventLabel){
  eventLabel=desc;const node=el('phenomenon-status');node.hidden=!desc;
  if(desc){node.dataset.i=desc;node.textContent=translations[desc][lang];}else delete node.dataset.i;
 }
 if(!activeCityEvent&&((ph==='eclipse'&&q===1)||(mode&&t>=mode.duration)))setPhenomenon('none');
}
let shadowHour;

// Staged gust at Canal San Carlos; only the cloth and cable suspension respond.
let stationGust=0;
const stationWind=new T.Group();shell.add(stationWind);stationWind.visible=false;
const gustStainless=M('#a3a9a3',{metalness:.37,roughness:.5});
const gustCloths=[],gustCrowns=[],gustMatrix=new T.Matrix4();
for(const [hi,lo] of terrainLOD)for(const treeBatch of [hi,lo]){
 const rad=treeBatch.boundingSphere;
 if(rad&&Math.hypot(rad.center.x-stationAnchor[0],rad.center.z-stationAnchor[2])>rad.radius+136)continue;
 const leaves=[];
 for(let i=0;i<treeBatch.count;i++){
  treeBatch.getMatrixAt(i,gustMatrix);const e=gustMatrix.elements;
  const radius=Math.hypot(e[12]-stationAnchor[0],e[14]-stationAnchor[2]);
  if(radius>=136)continue;
  leaves.push({i,original:gustMatrix.clone(),strength:(1-sm(45,136,radius))*.106*e[13],phase:e[12]*.11+e[14]*.16});
 }
 if(leaves.length)gustCrowns.push([treeBatch,leaves]);
}
function swayStationCrowns(t,amplitude){
 const phase=t*2.02;
 for(const [treeBatch,leaves] of gustCrowns){
  for(const leaf of leaves){
   gustMatrix.copy(leaf.original);
   const e=gustMatrix.elements,k=amplitude*leaf.strength;
   e[12]+=k*(.61+.39*Math.sin(phase+leaf.phase));
   e[14]-=k*(.72+.25*Math.cos(phase*.76+leaf.phase*.86));
   treeBatch.setMatrixAt(leaf.i,gustMatrix);
  }
  treeBatch.instanceMatrix.needsUpdate=true;
 }
}
for(const [x,z,color] of [[8.1,-16,'#ef9555'],[-8.15,-14,'#f4e4c5'],[8.1,15,'#dc7849']]){
 box(gustStainless,x,14.5,z,.13,3.4,.13,stationWind);
 const pts=[],uv=[],idx=[],N=14;
 for(let i=0;i<=N;i++){
  const u=i/N;pts.push(x,16.13,z-u*3.2,x,15.63,z-u*3.2);uv.push(u,1,u,0);
  if(i){const j=i*2;idx.push(j-2,j-1,j,j-1,j+1,j);}
 }
 const g=geometry(pts,uv,idx);
 const cloth=mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.93}),0,0,0,1,1,1,stationWind);
 cloth.frustumCulled=false;gustCloths.push([x,z,g,N]);
}
const gustDebrisCount=90, gustDebrisPos=new Float32Array(gustDebrisCount*3), gustDebrisSeed=[];
for(let i=0;i<gustDebrisCount;i++)gustDebrisSeed.push([(rand()-.5)*46,3+rand()*18,(rand()-.5)*52,.65+rand()*.9]);
const gustDebrisGeo=new T.BufferGeometry();gustDebrisGeo.setAttribute('position',new T.BufferAttribute(gustDebrisPos,3));
const gustDebrisMat=new T.PointsMaterial({color:'#dfd4be',size:.45,transparent:true,opacity:.48,depthWrite:false});
const gustDebris=new T.Points(gustDebrisGeo,gustDebrisMat);gustDebris.frustumCulled=false;stationWind.add(gustDebris);
function updateStationGust(t,duration){
 const u=clamp(t/Math.max(1,duration),0,1);
 stationGust=reducedEvent.matches?0:sm(.04,.22,u)*(1-sm(.65,.95,u))*(.63+.37*Math.sin(t*1.18)**2);
 stationWind.visible=true;
 swayStationCrowns(t,stationGust);
 gustDebrisMat.opacity=stationGust*.58;
 for(let i=0;i<gustDebrisCount;i++){
  const [bx,by,bz,sp]=gustDebrisSeed[i], k=i*3;
  const flow=((bz-t*15*sp*(.4+stationGust))%52+52)%52-26;
  gustDebrisPos[k]=bx+Math.sin(t*2.4+i)*1.4*stationGust;
  gustDebrisPos[k+1]=by+Math.cos(t*3.1+i*.7)*.9*stationGust;
  gustDebrisPos[k+2]=flow;
 }
 gustDebrisGeo.attributes.position.needsUpdate=true;
 for(const [x,z,g,N] of gustCloths){
  const pos=g.attributes.position;
  for(let i=0;i<=N;i++){
   const f=i/N,sag=f*f*(.55-.42*stationGust),a=reducedEvent.matches?0:f*(.08+stationGust*.29);
   const wave=a*Math.sin(t*(3+stationGust*2)-f*7+z*.07),width=.58*(1-f*.36);
   for(let j=0;j<2;j++)pos.setXYZ(i*2+j,x+.34*f*stationGust+wave,16.08-sag-j*width+wave*.24,z-3.25*f*(.45+.55*stationGust));
  }
  pos.needsUpdate=true;g.computeVertexNormals();
 }
}

// The first responders approach on a separate closed service apron, never in
// a pedestrian group or the through lane. The painted point is event-only.
const evacuation=new T.Group();scene.add(evacuation);evacuation.visible=false;
function evacuationLocation(){
 // Simulated forecourt beside Costanera Center and the Canal San Carlos station.
 return {x:-23,z:108};
}
const evacuationSite=evacuationLocation();
const responseCars=[], assemblyPeople=[];
let rescueHelicopter=null, rescueRotor=null,rescueTail=null;
function makeEvacuation(site){
 const {x,z}=site,routeStart=17.2;
 evacuation.position.set(x,.04,z);
 const mark=M('#eeeccd',{roughness:.72}),rubber=M('#202729',{roughness:.94});
 for(const side of [-1,1]){
  box(mark,11.2,.073,-3.7+side*6.3,17.7,.025,.15,evacuation);
  box(mark,11.2+side*8.8,.073,-3.7,.15,.025,12.7,evacuation);
 }
 const board=document.createElement('canvas');board.width=768;board.height=384;const c=board.getContext('2d');
 c.fillStyle='#24513d';c.fillRect(0,0,768,384);c.strokeStyle='#e9f0dd';c.lineWidth=9;c.strokeRect(12,12,744,360);
 c.fillStyle='#f1f3e3';c.font='750 51px sans-serif';c.textAlign='center';c.fillText('PUNTO DE ENCUENTRO',384,72);
 c.font='650 34px sans-serif';c.fillText('COSTANERA · SIMULACIÓN',384,318);
 for(const dx of [-79,0,79]){
  c.beginPath();c.arc(384+dx,153,15,0,TAU);c.fill();
  c.fillRect(369+dx,177,30,52);c.fillRect(369+dx,220,12,31);c.fillRect(387+dx,220,12,31);
 }
 const tex=new T.CanvasTexture(board);tex.colorSpace=T.SRGBColorSpace;
 const placard=M('#ffffff',{map:tex,side:T.DoubleSide,roughness:.92});
 box(mark,8,1.24,-10.0,.09,2.48,.09,evacuation);
 box(mark,14,1.24,-10.0,.09,2.48,.09,evacuation);
 mesh(new T.PlaneGeometry(6.25,3.125),placard,11,2.77,-10,1,1,1,evacuation);
 const floorSigns=new T.Mesh(new T.PlaneGeometry(4.1,2.05),placard);
 floorSigns.rotation.x=-PI/2;floorSigns.position.set(17,.075,-3);evacuation.add(floorSigns);
 const safetyStripe=new T.MeshBasicMaterial({color:'#fff5d9'}),workGlass=M('#2a3e44',{roughness:.38,metalness:.21});
 const paints=['#245638','#f6f3e8','#bb3d34'];
 for(const [i,name] of ['police','ambulance','fire'].entries()){
  const v=new T.Group();evacuation.add(v);v.visible=false;
  const dims=responseSpecs[name],{width:w,len:d,height:h}=dims,b=M(paints[i],{roughness:.45,metalness:.29});
  const st=M(i===0?'#f3eee5':i===1?'#bd3132':'#f8c568');
  box(b,0,h*.57,0,w,h*.71,d,v,true);
  box(workGlass,0,h*.92,d*.24,w*.86,h*.31,d*.44,v,true);
  if(i)box(b,0,h*1.02,-d*.15,w*.98,h*.47,d*.59,v,true);
  for(const side of [-1,1]){
   box(st,side*w*.502,h*.56,0,.036,.17,d*.87,v);
   box(safetyStripe,side*w*.29,h*.46,d*.505,.26,.16,.063,v);
   for(const off of [-.30,.31]){
    const wheel=mesh(cylinder,rubber,side*w*.49,.40,d*off,.393,.23,.393,v);wheel.rotation.z=PI/2;
   }
  }
  if(i===1){
   for(const side of [-1,1]){box(st,side*w*.505,h*1.08,-d*.24,.034,.33,.089,v);box(st,side*w*.506,h*1.08,-d*.24,.034,.10,.30,v);}
  }
  if(i===2)for(const side of [-1,1])box(gustStainless,side*w*.15,h*1.30,-d*.17,.075,.085,d*.53,v);
  const lampMat=new T.MeshBasicMaterial({color:i===0?'#35657b':'#743832'});
  box(lampMat,0,h*(i?1.29:1.13),d*.06,w*.66,.18,.32,v);
  responseCars.push({g:v,material:lampMat,type:name,delay:[27,31,35][i],from:routeStart,dest:[-7,2,11][i],z:6.3});
 }
 const shirts=['#efbe7c','#b1c6a3','#c16d5f','#668eb0','#dddfd7','#616774'].map(c=>M(c)), skin=M('#ba8e71'),dark=M('#343a40');
 for(let i=0;i<18;i++){
  const p=new T.Group();evacuation.add(p);p.visible=false;
  box(shirts[i%shirts.length],0,1.12,0,.33,.52,.22,p);
  mesh(icoLite,skin,0,1.55,0,.16,.22,.163,p);
  const feet=[-1,1].map(side=>box(dark,side*.106,.37,0,.118,.65,.14,p));
  const hands=[-1,1].map(side=>box(shirts[i%shirts.length],side*.225,.99,.018,.096,.45,.09,p));
  assemblyPeople.push({g:p,feet,hands,delay:23+(i%5)*.32+Math.floor(i/6)*.20,sourceX:-21+(i%6)*.80,sourceZ:-8.3+Math.floor(i/6)*2.4,targetX:4.4+(i%6)*1.48,targetZ:-8.3+Math.floor(i/6)*2.4});
 }
 rescueHelicopter=heliFlight.clone(true);rescueHelicopter.visible=false;scene.add(rescueHelicopter);
 rescueRotor=rescueHelicopter.children[heliFlight.children.indexOf(mainRotorGroup)];
 rescueTail=rescueHelicopter.children[heliFlight.children.indexOf(tailRotorGroup)];
}
if(evacuationSite)makeEvacuation(evacuationSite);
function updateEvacuation(t,duration){
 if(!evacuationSite)return;
 const reduced=reducedEvent.matches;
 evacuation.visible=t>=22.9;
 for(const p of assemblyPeople){
  const progress=clamp((t-p.delay)/9.0,0,1),w=reduced?1:sm(0,1,progress);
  p.g.visible=t>=p.delay;
  p.g.position.set(mix(p.sourceX,p.targetX,w),.09,mix(p.sourceZ,p.targetZ,w));
  p.g.rotation.y=progress>=1?PI*.06:PI*.5;
  const step=reduced||progress>=1?0:Math.sin((t-p.delay)*11.1)*.31;
  for(let j=0;j<2;j++){p.feet[j].rotation.x=step*(j?1:-1);p.hands[j].rotation.x=-step*(j?1:-1)*.72;}
 }
 for(const v of responseCars){
  const a=clamp((t-v.delay)/5.8,0,1);v.g.visible=t>=v.delay;
  v.g.position.set(mix(v.from,v.dest,reduced?1:sm(0,1,a)),.04,v.z);
  v.g.rotation.y=-PI*.5;
  const q=(t-v.delay)%1.02,visiblePulse=!reduced&&q>.26&&q<.76;
  v.material.color.set(visiblePulse?(v.type==='police'?'#39aeef':'#ef644d'):(v.type==='police'?'#365a6d':'#743832'));
 }
 if(!rescueHelicopter)return;
 const u=clamp((t-39)/Math.max(1,duration-39),0,1);
 rescueHelicopter.visible=t>=39&&(!reduced||t<duration);
 if(rescueHelicopter.visible){
  const {x,z}=evacuationSite,v=reduced?.63:u;
  rescueHelicopter.position.set(x-18+24*v,31+4*Math.sin(v*PI),z+14-4*Math.sin(v*PI));
  rescueHelicopter.rotation.set(0,PI/2,reduced?0:.05*Math.sin(v*TAU));
  if(!reduced){rescueRotor.rotation.y=t*10.9;rescueTail.rotation.x=t*14.2;}
 }
}
function updateCityMotionEvent(key,elapsed,duration){
 if(key==='wind')updateStationGust(elapsed,duration);else if(stationWind.visible){stationWind.visible=false;stationGust=0;swayStationCrowns(0,0);}
 if(key==='quake')updateEvacuation(elapsed,duration);
 else{
  if(evacuation.visible){
   evacuation.visible=false;
   for(const p of assemblyPeople)p.g.visible=false;
   for(const v of responseCars)v.g.visible=false;
  }
  if(rescueHelicopter)rescueHelicopter.visible=false;
 }
}

// Live time is opt-in. Manual controls always win over a pending network response.
const live={on:false,minute:-1,next:0,request:null,solar:null,conditions:null,status:''};
function liveStatus(){
 const data=live.conditions;
 const text=data
  ? data.temperature.toFixed(1)+' °C · '+data.cloud+'% '+t('liveClouds')+' · '+data.rain+' mm · '+data.time
  : t(live.status);
 el('liveInfo').textContent=text;
 el('liveBadge').hidden=!live.on;
 el('liveBadge').textContent=data?data.temperature.toFixed(1)+' °C · '+t(WEATHER_I18N[data.weather]):t('liveTime');
 const key=live.on?'liveOff':'liveOn';
 el('liveToggle').textContent=t(key);
 press('liveToggle',live.on);
}
function disableLive(){
 if(!live.on)return;
 live.on=false;live.request?.abort();live.request=null;live.conditions=null;
 live.solar=null;live.status='liveHint';shadowHour=undefined;
 liveStatus();
}
async function refreshWeather(){
 const request=new AbortController();
 live.request=request;
 const timeout=setTimeout(()=>request.abort(),10000);
 try{
  const data=await fetchConditions(request.signal);
  if(live.request!==request)return;
  live.conditions=data;
  const clearing=!!rainLevel()&&data.weather==='clear';
  applyEventEnv({weather:data.weather,haze:data.haze,rainClear:clearing});
  live.next=Date.now()+900000;
 }catch{
  if(live.request!==request)return;
  live.conditions=null;live.status='liveError';live.next=Date.now()+120000;
 }finally{
  clearTimeout(timeout);
  if(live.request===request){live.request=null;liveStatus();scheduleDraw();}
 }
}
function syncLive(){
 const now=Date.now(),minute=Math.floor(now/60000);
 if(live.minute!==minute){
  live.minute=minute;live.solar=santiagoTime(new Date(minute*60000));
  syncSunsetTime(live.solar.hour);shadowHour=undefined;
 }
 if(now>=live.next&&!live.request)refreshWeather();
}
el('liveToggle').addEventListener('click',()=>{
 if(exporting)return;
 if(live.on){disableLive();return;}
 finishCityEvent();toggleFilm(false);setPhenomenon('none');
 state.running=false;press('cycle',false);
 live.on=true;live.minute=-1;live.next=0;live.status='liveLoading';
 liveStatus();syncLive();
});
live.status='liveHint';liveStatus();

let dryingSince=0;
let atmosphereMoving=false;
function applyAtmosphere(dt){
 const hour=state.clock;
 cityLightClock.value=hour<12?25.0-hour:hour;
 const a=(hour-6.2)/24*TAU;
 const elevation=live.solar?.direction[1]??Math.sin(a);
 if(live.on)cityLightClock.value=18.3-Math.asin(elevation)*12/PI;
 if(hour!==shadowHour){
  const phi=(hour-12)*.15;
  if(live.solar)sunDir.value.fromArray(live.solar.direction);
  else sunDir.value.set(-Math.sin(phi)*.86,elevation*.82,-.47-Math.cos(phi)*.34).normalize();
  sun.position.copy(sun.target.position).addScaledVector(sunDir.value,1030);
  shadowHour=hour;sun.shadow.needsUpdate=true;
 }
 moonAxis.crossVectors(sunDir.value,moonUp).normalize();
 moonDir.value.copy(sunDir.value).addScaledVector(moonAxis,sunCut.value).normalize();
 const lunarTime=(hour+5.7)%24,lunarAz=.68-.049*lunarTime;
 lunarDir.value.set(Math.sin(lunarAz),.105+.135*Math.sin(Math.PI*lunarTime/12.7),Math.cos(lunarAz)).normalize();
 const daylight=sm(-.20,.22,elevation), warm=1-sm(.03,.62,elevation);
 night.value=1-sm(-.19,.13,elevation);
 const wantWet=rainLevel()?(.76+.24*rainLevel()):state.rainClear?.85*(1-sm(0,95,state.real-dryingSince)):0;
 wet.value=mix(wet.value,wantWet,1-Math.exp(-dt*4.7));
 const wantCloud=live.conditions?live.conditions.cloud/100:rainLevel()?mix(.86,1,rainLevel()):state.weather==='snow'?.95:state.weather==='cloud'?.75:state.rainClear?.095:.19;
 snowfall.value=mix(snowfall.value,state.weather==='snow'?1:0,1-Math.exp(-dt*4.1));
 cloudiness.value=mix(cloudiness.value,wantCloud,1-Math.exp(-dt*4.5));
 atmosphereMoving=Math.abs(wet.value-wantWet)>.001||Math.abs(cloudiness.value-wantCloud)>.001||
  Math.abs(snowfall.value-(state.weather==='snow'?1:0))>.001;
 const overcast=sm(.20,1,cloudiness.value);
 const valley=warm*daylight*(1-overcast)*(state.rainClear?.12:1);
 duskLight.value=warm*daylight*(1-.88*overcast)*(1-eclipseAmount.value);
 cloudLayers.value=[0,3,5,8][state.qualityActual];
 const grid=(cityPowerLevel(-400,0)+cityPowerLevel(0,0)+cityPowerLevel(420,0))/3;
 cityGlow.value=night.value*grid*(.62+.56*overcast+.48*state.haze);
 // Keep the filter width in world units as the shadow atlas changes size.
 sun.shadow.radius=(.82+.64*warm+1.04*overcast)*sun.shadow.mapSize.x/1024;
 leafWind.value=reducedEvent.matches||!qualityDetail?0:.026+.045*overcast;
 skyTop.value.copy(nightTop).lerp(dayTop,daylight).lerp(evenTop,warm*daylight*.64).lerp(over,overcast*daylight*.52);
 skyLine.value.copy(nightLine).lerp(dayLine,daylight).lerp(evenLine,warm*daylight*.79).lerp(over,overcast*.33);
 const blueHour=sm(-.28,-.12,elevation)*(1.-sm(-.12,.13,elevation))*(1.-overcast*.70);
 skyTop.value.lerp(blueTwilight,blueHour*.62);skyLine.value.lerp(blueHorizon,blueHour*.39);
 skyWarm.value.copy(warmSun).lerp(whiteSun,1-warm).multiplyScalar(.92-overcast*.65);
 sun.color.copy(whiteSun).lerp(warmSun,warm*.71).lerp(over,overcast*.55);
 sun.color.lerp(mixCol.set('#ff9249'),.48*duskLight.value);
 sun.intensity=(.13+3.38*sm(-.10,.24,elevation)+.59*duskLight.value)*(1-.76*overcast)*(1-.91*eclipseAmount.value);
 skyHem.color.copy(nightH).lerp(blueH,daylight*.94);skyHem.groundColor.copy(neutralSoil).lerp(nightTop,night.value*.71);
 skyHem.intensity=(.88+daylight*.81)*(1-.58*eclipseAmount.value)+stormFlash*.86;
 if(state.weather==='storm'){
  skyTop.value.multiplyScalar(.68);skyLine.value.multiplyScalar(.77);
  skyTop.value.lerp(blueH,stormFlash*.24);skyLine.value.lerp(blueH,stormFlash*.15);
 }else if(state.weather==='snow'){
  skyTop.value.lerp(mixCol.set('#7e8fa3'),.34*daylight);
  skyLine.value.lerp(mixCol.set('#b9c6d4'),.42*daylight);
 }
 scene.fog.color.copy(skyLine.value).lerp(skyTop.value,.14).multiplyScalar(1-.53*eclipseAmount.value);
 scene.fog.color.lerp(mixCol.set('#ffb37a'),.25*valley);
 scene.fog.color.add(mixCol.setRGB(.084,.038,.016).multiplyScalar(cityGlow.value));
 renderer.setClearColor(scene.fog.color,1);
 scene.fog.density=(state.rainClear?.000065:.000125)+(state.rainClear?.00011:.00035+.00039*valley)*state.haze**1.35+overcast*.00016+Math.max(0,rainLevel()-.4)*.00017;
 rainImpact.value=reducedEvent.matches?0:rainLevel();
 mat.roads.roughness=mix(.85,.23,wet.value);
 mat.minor.roughness=mix(.84,.31,wet.value);
 waterMat.uniforms.fogDensity.value=scene.fog.density;
 updateRoofLights(sec.value);
 crownGlow.emissiveIntensity=.02+1.07*sm(18.62,19.03,cityLightClock.value)*cityPowerLevel(-104,47);
 groundGlass.emissiveIntensity=.015+.14*sm(17.76,18.67,cityLightClock.value);
 lampHalos.visible=poolMesh.visible=cityLightClock.value>17.96||eclipseAmount.value>.026;
 headGlow.color.set('#c5c3b9').lerp(mixCol.set('#fff0bb'),night.value);
 rearGlow.color.set('#a65342').lerp(mixCol.set('#ff483d'),night.value);
 wetStripeMat.visible=wet.value>.001;
 wetStripeMat.opacity=wet.value*(.12+.17*night.value);
 renderer.toneMappingExposure=mix(1.06,1.24,night.value);
}
const usable=()=>{
 const pr=devicePixelRatio||1;
 const fs=state.qualityActual;
 if(fs===3){
  // Limit the multisampled backbuffer on phones and high-density displays.
  const budget=mobile?3200000:9400000;
  const limit=renderer.capabilities.maxTextureSize;
  return Math.min(Math.max(pr,1.35),mobile?1.75:2.25,
   Math.sqrt(budget/Math.max(1,innerWidth*innerHeight)),limit/Math.max(1,innerWidth,innerHeight));
 }
 return Math.min(pr,[.85,1.18,1.65][fs])*(mobile&&fs===0?.92:1);
};

function resize(repaint=false){
 camera.aspect=innerWidth/Math.max(innerHeight,1);camera.updateProjectionMatrix();
 const dpr=usable();
 const wantW=Math.floor(innerWidth*dpr), wantH=Math.floor(innerHeight*dpr);
 if(renderer.getPixelRatio()!==dpr||renderer.domElement.width!==wantW||renderer.domElement.height!==wantH){
  renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight,false);
  if(repaint&&!exporting&&!document.hidden&&!contextLost)renderer.render(scene,camera);
 }
}
const qualityLevels={low:0,med:1,high:2,ultra:3,auto:mobile?0:1};
const textureDefaults=new Map();
function renderQuality(q,repaint=false){
 const ultra=q===3;
 if(ultra!==!!ultraDetail.value){
  ultraDetail.value=Number(ultra);
  if(ultra){
   scene.traverse(o=>{
    const tex=o.material?.map;
    if(tex?.isCanvasTexture&&!textureDefaults.has(tex))textureDefaults.set(tex,tex.anisotropy);
   });
  }
  for(const [tex,base] of textureDefaults){
   tex.anisotropy=ultra?Math.min(16,renderer.capabilities.getMaxAnisotropy()):base;
   tex.needsUpdate=true;
  }
 }
 state.qualityActual=q;qualityDetail=q>0;
 renderer.shadowMap.enabled=q>0;
 sun.castShadow=q>0;
 const r=Math.min(renderer.capabilities.maxTextureSize,ultra&&!mobile?4096:q>=2?2048:1024);
 if(sun.shadow.mapSize.x!==r){sun.shadow.mapSize.set(r,r);sun.shadow.map?.dispose();sun.shadow.map=null;}
 if(q>0)sun.shadow.needsUpdate=true;
 resize(repaint);
}
let labelClock=-1, hudDirty=true, blockedRects=[];
function refreshHudRects(){
 blockedRects=[...document.querySelectorAll('.brand,.navigation,#settings,.views,#settings[open] > .inner,#landmarkCard:not([hidden])')].map(node=>node.getBoundingClientRect());
 hudDirty=false;
}
function updateLabels(){
 const now=performance.now();
 if(now-labelClock<68)return;
 labelClock=now;
 const show=!explorer.active&&state.labels&&!state.hidden&&!state.cin&&state.phenomenon!=='eclipse';
 if(!show){for(const l of labels)l.el.hidden=true;return;}
 if(hudDirty)refreshHudRects();
 const taken=[];
 const collide=(a,b)=>a.left<b.right+3&&a.right>b.left-3&&a.top<b.bottom+3&&a.bottom>b.top-3;
 const zoomDistrict=state.view==='tajamar'||state.view==='station';
 const focusRank=l=>l.name.startsWith('Estación Tobalaba')?0:l.name.startsWith('World Trade')?1:l.name.startsWith("Wendy's")?2:l.preset==='tajamar'?3:4;
 const activeLabels=zoomDistrict?[...labels].sort((a,b)=>focusRank(a)-focusRank(b)):labels;
 for(const l of activeLabels){
  const active=activeCityEvent;
  if(active?.guided&&(active.key==='quake27f'||active.key==='quakeDay')&&active.cut&&!['Costanera Center','Gran Torre Santiago','Estación Tobalaba · Canal San Carlos'].includes(l.name)){l.el.hidden=true;continue;}
  if(active?.guided&&active.key==='flood'&&!['Río Mapocho','Costanera Center'].includes(l.name)){l.el.hidden=true;continue;}
  const cornerDetail=l.name.startsWith("Wendy's")||l.name==='Edificio CCU'||l.name==='Hotel DoubleTree';
  if(cornerDetail&&state.view!=='tajamar'&&state.view!=='air'){l.el.hidden=true;continue;}
  projection.copy(l.at).project(camera);
  const dist=camera.position.distanceTo(l.at);
  const ons=dist>70&&dist<2350&&Math.abs(projection.x)<.98&&Math.abs(projection.y)<.96&&projection.z>-1&&projection.z<1;
  l.el.hidden=!ons;if(!ons)continue;
  const half=(l.width??=l.el.offsetWidth/2+8),height=(l.height??=l.el.offsetHeight);
  const sx=clamp((projection.x*.5+.5)*innerWidth,half,innerWidth-half),sy=(.5-projection.y*.5)*innerHeight;
  let chosen=null;
  const proposals=[0,-height-6,(-height-6)*2,(-height-6)*3,(-height-6)*4,(-height-6)*5];
  for(const shift of proposals){
   const box={left:sx-half,right:sx+half,top:sy+shift-height,bottom:sy+shift};
   if(box.top<5||box.bottom>innerHeight-8||taken.some(p=>collide(p,box))||blockedRects.some(p=>collide(p,box)))continue;
   chosen=box;break;
  }
  if(!chosen){l.el.hidden=true;continue;}
  taken.push(chosen);
  const tx=Math.round(sx-half+8), ty=Math.round(chosen.bottom-height), ld=Math.round(Math.min(130,13+sy-chosen.bottom));
  if(l._tx!==tx||l._ty!==ty){l._tx=tx;l._ty=ty;l.el.style.transform=`translate3d(${tx}px,${ty}px,0)`;}
  if(l._ld!==ld){l._ld=ld;l.el.style.setProperty('--leader',ld+'px');}
 }
}
// Screen-space beads use one instanced draw and the active camera aspect,
// so stills and GIF exports retain the same lens effect as the viewport.
const lensMaterial=new T.ShaderMaterial({
 transparent:true,depthWrite:false,depthTest:false,toneMapped:false,
 uniforms:{lensTime:{value:0},aspect:{value:1},strength:{value:0}},
 vertexShader:`uniform float aspect,lensTime,strength;
 varying vec2 p; varying float alpha;
 float randDrop(float i){return fract(sin(i*17.317+1.76)*3419.13);}
 void main(){
  float id=float(gl_InstanceID),seed=randDrop(id);
  float age=fract(lensTime*(.085+.16*seed)+randDrop(id+40.));
  float cycle=floor(lensTime*(.085+.16*seed)+randDrop(id+40.));
  vec2 center=vec2(randDrop(id+cycle*83.),randDrop(id+cycle*71.+197.))*2.-1.;
  float slide=smoothstep(.38,1.,age)*pow(seed,4.);
  center.y-=slide*.74;
  center.x+=sin(age*14.+id)*slide*.018;
  p=position.xy*2.;
  vec2 radius=(.003+.016*seed*seed)*vec2(1./aspect,1.+slide*1.7);
  alpha=smoothstep(.0,.10,age)*(1.-smoothstep(.72,1.,age))*strength;
  gl_Position=vec4(center+p*radius,0.,1.);
 }`,
 fragmentShader:`varying vec2 p;varying float alpha;
 void main(){
  vec2 q=p*vec2(1.+p.y*.17,1.);
  float r=length(q);
  float rim=smoothstep(.49,.88,r)*(1.-smoothstep(.86,1.,r));
  float glint=1.-smoothstep(.04,.34,length(q-vec2(-.26,.48)));
  float edge=smoothstep(-.25,.42,-q.y);
  gl_FragColor=vec4(mix(vec3(.035,.09,.14),vec3(.89,.97,1.),max(edge,glint)),alpha*(.48*rim+.66*glint));
 }`
});
const beads=new T.InstancedMesh(new T.PlaneGeometry(1,1),lensMaterial,140);
beads.frustumCulled=false;beads.renderOrder=10000;beads.visible=false;scene.add(beads);
function rain(t,cam=camera){
 const level=rainLevel();
 beads.visible=level>0&&!reducedEvent.matches;
 if(beads.visible){
  beads.count=Math.round((qualityDetail?140:65)*level);
  lensMaterial.uniforms.lensTime.value=t;
  lensMaterial.uniforms.aspect.value=cam.aspect;
  lensMaterial.uniforms.strength.value=.42+.52*level;
 }
 rainFx.visible=level>0&&wet.value>.012;
 if(!rainFx.visible)return;
 const reduced=reducedEvent.matches;
 const n=Math.min(rainN,Math.round([450,950,1550,2250][state.qualityActual]*(.47+.93*level)*(reduced?.56:1)));
 rainGeo.setDrawRange(0,n*2);
 rainMat.opacity=(.17+.25*level)*wet.value*(reduced?.63:1);
 const span=qualityDetail?170:132, floor=Math.max(.42,cam.position.y-76), wind=.12+.65*level;
 if(reduced)t*=.45;
 for(let i=0;i<n;i++){
  const [sx,sy,sz,d]=rainInfo[i], k=i*6;
  const x=cam.position.x+sx*span,z=cam.position.z+sz*span,
  y=floor+((sy*119-t*(24+16*d+18*level))%119+119)%119;
  const align=(.40+d*.58)*wind,len=1.1+d*1.24+level*1.17;
  rainData[k]=x;rainData[k+1]=y;rainData[k+2]=z;
  rainData[k+3]=x-align;rainData[k+4]=y+len;rainData[k+5]=z-.34*wind;
 }
 const position=rainGeo.attributes.position;
 position.clearUpdateRanges();position.addUpdateRange(0,n*6);position.needsUpdate=true;
}
const V34_RESPONSE_CAMERA={eye:[12,20,145],look:[-40,13,103],fov:62};
const V34_FLOOD_CAMERA={eye:[-222,38,-115],look:[-87,2,-24],fov:52};
const cityEvents={
 sunset:{duration:30,label:'sunsetRun'},
 eclipse:{duration:24,label:'eclipse'},
 quake27f:{duration:48,label:'quake27f'},
 quakeDay:{duration:48,label:'quakeDay'},
 blackout:{duration:24,label:'blackout'},
 flood:{duration:24,label:'flood'},
 wind:{duration:20,label:'windEvent'},
 rush:{duration:32,label:'rushEvent'},
 flight:{duration:44,label:'helicopterScene'},
};
function applyEventEnv({hour,weather,haze,density,rainClear}){
 if(hour!==undefined)syncSunsetTime(hour);
 if(weather!==undefined){state.weather=weather;syncWeatherMenu();}
 if(rainClear&&!state.rainClear)dryingSince=state.real;
 if(rainClear!==undefined)state.rainClear=rainClear;
 if(haze!==undefined){state.haze=haze;el('haze').value=Math.round(haze*100);el('hazeOut').value=Math.round(haze*100)+'%';}
 if(density!==undefined){state.density=density;el('density').value=Math.round(density*100);el('densityOut').value=Math.round(density*100)+'%';speedDt=0;}
}
function hideStoryCard(){
 const card=el('storyCard');if(card)card.hidden=true;
}
function renderStoryCard(key,elapsed,duration){
 const card=el('storyCard');if(!card)return;
 const progress=clamp(elapsed/Math.max(.001,duration),0,1);
 const beat=getStoryBeat(key,progress,getLang());
 if(!beat){card.hidden=true;return;}
 card.hidden=false;
 el('phenomenon-status').hidden=true;
 el('sunsetStatus').hidden=true;
 const titleEl=el('storyTitle'), subEl=el('storySub'), clockEl=el('storyClock'), fillEl=el('storyFill');
 if(titleEl.textContent!==beat.title)titleEl.textContent=beat.title;
 if(subEl.textContent!==beat.subtitle)subEl.textContent=beat.subtitle;
 const clockStr=clockText(state.clock);
 if(clockEl.value!==clockStr)clockEl.value=clockStr;
 fillEl.style.width=(progress*100).toFixed(1)+'%';
}
let activeCityEvent=null,eventPoseLocked=false,landmarkPose=false,eventGuided=true;
let activeLandmark=null,landmarkBookmark=null,landmarkOrigin=null;
const poseNow=()=>({pos:camera.position.clone(),target:ctr.target.clone(),fov:camera.fov,zoom:camera.zoom,view:state.view,polar:ctr.maxPolarAngle});
function restorePose(pose){
 manualCamera=false;
 const damping=ctr.enableDamping;ctr.enableDamping=false;ctr.update();ctr.enableDamping=damping;
 fly=null;state.view=pose.view;syncViewMenu();camera.position.copy(pose.pos);ctr.target.copy(pose.target);
 camera.fov=pose.fov;camera.zoom=pose.zoom;camera.updateProjectionMatrix();
 ctr.maxPolarAngle=pose.polar;camera.lookAt(ctr.target);camera.updateMatrixWorld(true);
}
function directCityCamera(key,spec=null,seconds=0){
 if(spec){const {eye,look,fov}=spec;
  const p=poseNow();p.pos.set(...eye);p.target.set(...look);p.fov=fov;p.polar=.965*PI;
  if(innerWidth<innerHeight&&key!=='wind'){
   p.fov*=1.10;
   if(key==='response'){p.pos.set(19,23,155);p.target.set(-24,10,107);p.fov=67;}
  }
  eventPoseLocked=true;
  if(seconds&&!reducedEvent.matches){fly={start:camera.position.clone(),from:ctr.target.clone(),pos:p.pos,target:p.target,fov:camera.fov,wantFov:p.fov,k:0,duration:seconds};}
  else restorePose(p);
  return;
 }
 gotoView(key,reducedEvent.matches);
}
function finishCityEvent(keep=false){
 if(!activeCityEvent)return;
 const prev=activeCityEvent;activeCityEvent=null;eventPoseLocked=false;ctr.enabled=true;
 if(prev.key==='rush'&&typeof updateRushEvent==='function'){updateRushEvent(false,0,0);speedDt=0;}
 if((prev.key==='blackout'||prev.key==='flood'||prev.key==='quake27f')&&typeof updateCityNatureEvent==='function')updateCityNatureEvent(null,0,0);
 if((prev.key==='wind'||prev.key==='quake27f'||prev.key==='quakeDay')&&typeof updateCityMotionEvent==='function')updateCityMotionEvent(null,0,0);
 if(prev.key==='flight')cancelRooftopFlight();
 if(prev.key==='eclipse'&&!prev.guided)sunBookmark=null;
 setPhenomenon('none');
 // Reset lighting immediately, even if simulation is paused.
 if(prev.key==='eclipse'){eclipseActive.value=eclipseAmount.value=sunCut.value=0;}
 if(prev.key==='sunset')stopSunset();
 if(prev.key==='quake27f'||prev.key==='quakeDay')quakeFramed=prev.guided&&keep;
 if(!keep||prev.key!=='sunset'){
  applyEventEnv({hour:prev.hour,weather:prev.weather,haze:prev.haze,density:prev.density,rainClear:prev.rainClear});
 }
 state.running=prev.running;press('cycle',state.running);
 if(!keep){landmarkPose=prev.landmarkPose;restorePose(prev.pose);}
 hideStoryCard();
 for(const b of document.querySelectorAll('[data-event]'))b.setAttribute('aria-pressed','false');
 el('stopEvent').hidden=true;
}
function beginCityEvent(key){
 if(explorer.active)selectView(state.view);
 if(exporting||!cityEvents[key])return;
 disableLive();
 finishCityEvent();toggleFilm(false);fly=null;
 closeLandmark(false);
 const guided=eventGuided;
 const resume=activeCityEvent={
  key,guided,t:0,
  hour:state.clock,weather:state.weather,haze:state.haze,density:state.density,rainClear:state.rainClear,
  running:state.running,pose:poseNow(),landmarkPose
 };
 state.running=false;press('cycle',false);
 if(key==='eclipse'){
  applyEventEnv({hour:17.5,weather:'clear',haze:.14,rainClear:false});
  applyAtmosphere(0);
  setPhenomenon('eclipse');
 }else if(key==='quake27f'){
  // Historic 27F: 03:34 pre-dawn with clear sky and partial sector power outages.
  applyEventEnv({hour:3+34/60,weather:'clear',haze:.18,rainClear:false});
  applyAtmosphere(0);
  if(!guided)landmarkPose=true;
  setPhenomenon('quake27f');
 }else if(key==='quakeDay'){
  // Same 27F shaking & Costanera response sequence in full daylight (15:30).
  applyEventEnv({hour:15.5,weather:'clear',haze:.16,rainClear:false});
  applyAtmosphere(0);
  if(!guided)landmarkPose=true;
  setPhenomenon('quake27f');
 }else if(key==='sunset'){
  applyEventEnv({weather:'clear',haze:.26,rainClear:false});
  beginSunset(guided);
 }else if(key==='flight'){
  applyEventEnv({hour:17+20/60,weather:state.weather==='storm'||state.weather==='heavy'||state.weather==='snow'?'clear':state.weather,haze:.22,rainClear:false});
  startRooftopFlight(guided);
 }else if(key==='blackout'){
  applyEventEnv({hour:21.25,weather:'clear',haze:.22,rainClear:false});
  if(guided)directCityCamera('sky');
 }else if(key==='flood'){
  applyEventEnv({hour:15.5,weather:'heavy',haze:.56,rainClear:false});
  if(guided)directCityCamera('flood',V34_FLOOD_CAMERA);
 }else if(key==='wind'){
  applyEventEnv({hour:16.75,weather:'cloud',haze:.34,rainClear:false});
  if(guided)directCityCamera('wind',{eye:[-15,19,1],look:[-26,9,65],fov:49});
 }else if(key==='rush'){
  applyEventEnv({hour:18.5,weather:'clear',haze:.34,density:.94,rainClear:false});
  if(guided)directCityCamera('busstop');
 }
 if(key!=='sunset')syncSunsetStop('endEvent');
 el('stopEvent').hidden=false;
 for(const b of document.querySelectorAll('[data-event]'))b.setAttribute('aria-pressed',String(b.dataset.event===resume.key));
 el('eventsMenu').open=false;el('eventsMenu').querySelector('summary').focus({preventScroll:true});hudDirty=true;
 renderStoryCard(key,0,cityEvents[key].duration);
}
function advanceCityEvent(dt){
 const item=activeCityEvent;if(!item)return;
 if(!(item.guided&&fly&&!item.cut))item.t+=dt;
 if((item.key==='quake27f'||item.key==='quakeDay')&&item.guided&&!item.cut&&state.eventTime>=22.65&&typeof evacuationSite!=='undefined'&&evacuationSite){
  item.cut=true;
  directCityCamera('response',V34_RESPONSE_CAMERA,2.35);
 }
 if(item.t>=cityEvents[item.key].duration)finishCityEvent(item.key==='sunset');
}
function driveCityEvent(){
 const item=activeCityEvent;if(!item)return;
 const {key,t}=item,duration=cityEvents[key].duration;
 const isQuakeEv=key==='quake27f'||key==='quakeDay';
 if((key==='blackout'||key==='flood'||key==='quake27f')&&typeof updateCityNatureEvent==='function')updateCityNatureEvent(key,isQuakeEv?state.eventTime:t,duration);
 if((key==='wind'||isQuakeEv)&&typeof updateCityMotionEvent==='function')updateCityMotionEvent(isQuakeEv?'quake':key,isQuakeEv?state.eventTime:t,duration);
 if(key==='rush'&&typeof updateRushEvent==='function')updateRushEvent(true,t,duration);
 renderStoryCard(key,isQuakeEv?state.eventTime:t,duration);
}
for(const b of document.querySelectorAll('[data-event]'))b.addEventListener('click',()=>beginCityEvent(b.dataset.event));
el('eventHere').addEventListener('click',()=>{eventGuided=false;press('eventHere',true);press('eventGuided',false);});
el('eventGuided').addEventListener('click',()=>{eventGuided=true;press('eventHere',false);press('eventGuided',true);});
el('stopEvent').addEventListener('click',()=>{finishCityEvent();el('eventsMenu').querySelector('summary').focus({preventScroll:true});});
function landmarkDetails(l){return LANDMARK_INFO.find(d=>l.name.startsWith(d[0]))||[l.name,15,Math.max(3,l.at.y-8),...translations.landmarkGeneric];}
function renderLandmark(){
 el('landmarkTitle').textContent=activeLandmark.name;el('landmarkDescription').textContent=landmarkDetails(activeLandmark)[3+lang];
 el('landmarkClose').setAttribute('aria-label',lang?'Close':'Cerrar');
 el('landmarkBack').hidden=!landmarkBookmark;
}
function openLandmark(l){
 if(exporting)return;
 activeLandmark=l;landmarkOrigin=l.el;el('landmarkCard').hidden=false;renderLandmark();hudDirty=true;
}
function closeLandmark(clear){
 el('landmarkCard').hidden=true;activeLandmark=null;hudDirty=true;
 if(clear){landmarkBookmark=null;landmarkOrigin=null;landmarkPose=false;}
}
el('landmarkClose').addEventListener('click',()=>{closeLandmark(false);if(landmarkOrigin&&!landmarkOrigin.hidden)landmarkOrigin.focus({preventScroll:true});});
el('landmarkNear').addEventListener('click',()=>{
 if(!activeLandmark)return;
 finishCityEvent();toggleFilm(false);landmarkBookmark??=poseNow();
 const l=activeLandmark, [,w,h]=landmarkDetails(l);
 const target=new V(l.at.x,Math.max(2,h*.46),l.at.z);
 const offset=camera.position.clone().sub(target);offset.y=0;
 if(offset.lengthSq()<1)offset.set(-1,0,-1);
 offset.normalize().multiplyScalar(Math.max(w*2.6,h*1.60,27));offset.y=Math.max(11,h*.27);
 const pos=target.clone().add(offset), fov=44;
 landmarkPose=true;
 if(reducedEvent.matches){const p=poseNow();Object.assign(p,{pos,target,fov,polar:.965*PI});restorePose(p);}
 else fly={start:camera.position.clone(),from:ctr.target.clone(),pos,target,fov:camera.fov,wantFov:fov,k:0,duration:.92};
 renderLandmark();
});
el('landmarkBack').addEventListener('click',()=>{
 if(!landmarkBookmark)return;
 const p=landmarkBookmark;landmarkBookmark=null;landmarkPose=true;restorePose(p);renderLandmark();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&activeLandmark&&!e.defaultPrevented)el('landmarkClose').click()});
const cityPointer=new Map(),cityRay=new T.Raycaster(),cityPointerPos=new T.Vector2(),cityHit=new V();
const cityPickBounds=labels.filter(l=>l.at.y>12).map(l=>{
 const [,w,h]=landmarkDetails(l),{x,z}=l.at;
 return [l,new T.Box3(new V(x-w*.62,0,z-w*.62),new V(x+w*.62,h+1,z+w*.62))];
});
const canvas=renderer.domElement;
let pair=null,pendingTap=null;
function touchRay(x,y){
 const r=canvas.getBoundingClientRect();
 cityPointerPos.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);
 cityRay.setFromCamera(cityPointerPos,camera);
 return cityRay.ray.direction.clone();
}
function cancelTap(){
 if(pendingTap)clearTimeout(pendingTap.timer);
 pendingTap=null;
}
function startPair(){
 pair=null;
 if(cityPointer.size!==2||!ctr.enabled||exporting)return;
 const [a,b]=cityPointer.values();
 if(!a.touch||!b.touch)return;
 beginNavigation();
 const start=fingerPair(a,b);
 pair={start,tiltSpeed:navigationProfile(true,camera.position.y,ctr.getDistance(),canvas.clientHeight).tilt,eye:camera.position.clone(),ray:touchRay(start.x,start.y),
  offset:new T.Spherical().setFromVector3(camera.position.clone().sub(ctr.target))};
}
function applyPair(){
 if(!pair?.dirty||!ctr.enabled||exporting||!manualCamera)return;
 pair.dirty=false;
 const [a,b]=cityPointer.values();
 const {start,eye,ray,offset}=pair;
 const {tilt,turn,zoom}=gestureDelta(start,fingerPair(a,b));
 // Use the pose at contact, not separate incremental transforms for each finger.
 const phi=clamp(offset.phi-tilt*pair.tiltSpeed,.035,.965*PI);
 const range=Math.min(offset.radius,45+eye.y*5);
 const travel=clamp(range*(1-zoom),-3000,offset.radius*.95);
 camera.position.copy(eye).addScaledVector(ray,travel);
 camera.position.y=Math.max(1.6,camera.position.y);
 ctr.target.setFromSphericalCoords(clamp(offset.radius-travel,32,3500),phi,offset.theta+turn)
  .multiplyScalar(-1).add(camera.position);
 rememberCamera();
 ctr.update();
 scheduleDraw();
}
// Keep the wheel ray under the cursor. Coalesce fast wheel events into
// the previous destination so input is not lost between slow frames.
function wheelZoom(e){
 if(!ctr.enabled||exporting||cityPointer.size||!e.deltaY)return;
 e.preventDefault();
 selectInput(false);
 cancelTap();
 const previous=fly?.wheel?fly:null;
 beginNavigation();
 const pos=previous?.pos.clone()??camera.position.clone();
 const direction=ctr.target.clone().sub(camera.position).normalize();
 const distance=previous?previous.pos.distanceTo(previous.target):ctr.getDistance();
 const step=wheelTravel(e.deltaY,e.deltaMode,pos.y,distance);
 pos.addScaledVector(touchRay(e.clientX,e.clientY),step);
 pos.y=Math.max(1.6,pos.y);
 const target=pos.clone().addScaledVector(direction,clamp(distance-step,32,3500));
 fly={manualZoom:true,wheel:true,quickStart:true,start:camera.position.clone(),from:ctr.target.clone(),
  pos,target,fov:camera.fov,wantFov:camera.fov,k:0,duration:reducedEvent.matches?.001:.16};
 scheduleDraw();
}
function zoomToTap(x,y){
 beginNavigation();
 const ray=touchRay(x,y),distance=ctr.getDistance();
 const step=Math.min(distance,45+camera.position.y*5)*.36;
 const pos=camera.position.clone().addScaledVector(ray,step);
 pos.y=Math.max(1.6,pos.y);
 const target=pos.clone().addScaledVector(ray,Math.max(32,distance-step));
 fly={manualZoom:true,start:camera.position.clone(),from:ctr.target.clone(),pos,target,
  fov:camera.fov,wantFov:camera.fov,k:0,duration:reducedEvent.matches?.001:.32};
 scheduleDraw();
}
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 if(cityPointer.size){
  cancelTap();
  for(const p of cityPointer.values())p.dragged=true;
 }
 const touch=e.pointerType==='touch';
 cityPointer.set(e.pointerId,{touch,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,
  t:performance.now(),dragged:cityPointer.size>0});
 if(touch)canvas.setPointerCapture(e.pointerId);
 startPair();
});
canvas.addEventListener('pointermove',e=>{
 const p=cityPointer.get(e.pointerId);
 if(!p)return;
 p.x=e.clientX;p.y=e.clientY;
 if(Math.hypot(p.startX-p.x,p.startY-p.y)>8){p.dragged=true;cancelTap();}
 if(pair){pair.dirty=true;scheduleDraw();}
});
function releaseContact(e){
 if(!cityPointer.has(e.pointerId))return;
 if(pair&&e.type==='pointerup')applyPair();
 cityPointer.delete(e.pointerId);
 startPair();
}
canvas.addEventListener('pointercancel',releaseContact);
canvas.addEventListener('lostpointercapture',releaseContact);
canvas.addEventListener('pointerup',e=>{
 const p=cityPointer.get(e.pointerId);
 releaseContact(e);
 if(!p||p.dragged||performance.now()-p.t>650)return;
 const {clientX:x,clientY:y}=e;
 if(ctr.enabled&&!exporting){
  const twice=pendingTap?.touch===p.touch&&Math.hypot(x-pendingTap.x,y-pendingTap.y)<(p.touch?32:8);
  cancelTap();
  if(twice){zoomToTap(x,y);return;}
  pendingTap={x,y,touch:p.touch,timer:setTimeout(()=>{
   pendingTap=null;
   if(!cityPointer.size&&!exporting&&!document.hidden)pickBuilding(x,y);
  },p.touch?310:245)};
 }else pickBuilding(x,y);
});
function pickBuilding(x,y){
 if(explorer.active||state.hidden)return;
 touchRay(x,y);
 let best=null,dist=Infinity;
 for(const [l,box] of cityPickBounds){
  if(!cityRay.ray.intersectBox(box,cityHit))continue;
  const d=cityHit.distanceToSquared(camera.position);if(d<dist){best=l;dist=d;}
 }
 if(best)openLandmark(best);else closeLandmark(false);
 scheduleDraw();
}

let lastFleetDensity=-1, rafId=0, liveWake=0;
// OrbitControls emits change while damping, including after the gesture ends.
ctr.addEventListener('change',scheduleDraw);
for(const event of ['click','input','change','keydown','toggle','pointerdown'])
 document.addEventListener(event,scheduleDraw,true);
window.addEventListener('resize',scheduleDraw);
reducedEvent.addEventListener('change',scheduleDraw);
function scheduleDraw(){
 if(!rafId&&!document.hidden&&!contextLost)rafId=requestAnimationFrame(draw);
}
function draw(timestamp){
 rafId=0;
 if(document.hidden||contextLost)return;
 clearTimeout(liveWake);
 if(exporting)return;
 const ms=lastTs?Math.min(timestamp-lastTs,1000):16;lastTs=timestamp;
 const dt=Math.min(ms/1000,.10);
 if(!state.paused){smoothMS=mix(smoothMS,ms,.055);perfSec+=ms*.001;autoWarm+=ms*.001;}
 let simDt=0;
 if(!state.paused){
  state.real+=dt;simDt=dt;
  const rate=state.weather==='snow'?.035:rainLevel()?-.025-.013*rainLevel():-.012;
  snowCover.value=clamp(snowCover.value+rate*dt,0,1);
  if(state.running&&!activeCityEvent&&state.phenomenon!=='eclipse')state.clock=(state.clock+dt*.28)%24;
  if(tour){
   tour.time+=dt;
   if(tour.time>=tour.duration)toggleFilm(false);
  }else if(state.cin){filmAt+=dt;
    if(filmAt>=8){filmAt=0;filmIndex=(filmIndex+1)%route.length;gotoView(route[filmIndex]);}
  }
 }
 sec.value=state.real;
 if(heliStart!==null){
  if(isQuake(state.phenomenon)){cancelRooftopFlight();}
  else if(!flightMotion.matches){heliElapsed+=simDt;if(heliElapsed>=heliDuration)cancelRooftopFlight();}
 }
 poseAircraft(state.real,heliStart===null?null:heliElapsed);
 if(live.on)syncLive();
 updateStorm(state.real);
 updateSunset(simDt);
 advanceCityEvent(simDt);
 progressPhenomenon(simDt);
 applyAtmosphere(dt);
 updateCamera(dt);camera.updateMatrixWorld();
 const carX=camera.position.x;
 renderCabin(explorer.actor,camera,Math.atan2(roadZ(carX+5,1)-roadZ(carX,1),5));
 shopDisplay.visible=camera.position.y<260&&Math.abs(camera.position.z-141)<610;
 driveCityEvent();
 // Rebuild on camera changes even when simulation is paused.
 const renderView=newInstanceView(camera,state.qualityActual);
 if(simDt||renderView||speedDt===0||lastFleetDensity!==state.density||activeCityEvent?.key==='rush'||activeCityEvent?.key==='wind'){
  prepareBatches(camera,state.qualityActual);lastFleetDensity=state.density;
  updateFleet(simDt,state.real,state.density,qualityDetail);updateStopPassengers(state.real);updatePeople(state.real,qualityDetail);progressBikeWalk(simDt,state.real,qualityDetail);updateCable(state.real);
  flushBatches();speedDt=1;
 }
 const signalKey=Math.floor(state.real*4)+':'+Math.round(blackoutClock.value*100);
 if(signalKey!==lastSignal){lastSignal=signalKey;
  lightSignals(state.real);}
 rain(state.real);
 mixCityAudio();if(state.phenomenon!=='none'||!sunButton.hidden)updateSunControl();renderFlakes(state.real);
 const track=document.getElementById('snow-status'), amount=document.getElementById('snowOut');
 track.hidden=state.weather!=='snow'&&snowCover.value<.005;
 if(!track.hidden){const formatted=Math.round(snowCover.value*100)+'%';if(amount.value!==formatted)amount.value=formatted;}

 const detailRadius=[160,280,430,620][state.qualityActual];
 const nearRiver=camera.position.y<detailRadius&&Math.abs(camera.position.z-riverZ(camera.position.x))<detailRadius+180;
 for(const batch of shoreFine)batch.visible=nearRiver;
 for(const batch of shoreCoarse)batch.visible=!nearRiver;
 parkCells.update(camera);
 for(const p of closeParapets)p.visible=camera.position.distanceToSquared(p.boundingSphere.center)<880**2;
 for(const [hi,lo,center,streetLeaf] of terrainLOD){
  const d=camera.position.distanceToSquared(center);
  const showDetail=(streetLeaf&&d<215**2)||(state.qualityActual>0&&d<(streetLeaf?(ultraDetail.value?740:470)**2:[0,680,1150,1650][state.qualityActual]**2));
  if(hi.visible!==showDetail&&(hi.castShadow||lo.castShadow))sun.shadow.needsUpdate=true;
  hi.visible=showDetail;lo.visible=!showDetail;
 }
 if(perfSec>.8){
  perfSec=0;reportedFPS=Math.round(Math.min(240,1000/smoothMS));fps.textContent=reportedFPS+' FPS';
  if(state.quality==='auto'&&autoWarm>4.5&&timestamp-perfLast>8000){
   const q=adaptiveLevel(state.qualityActual,reportedFPS,mobile,autoWarm,(timestamp-perfLast)/1000);
   if(q!==state.qualityActual){renderQuality(q);perfLast=timestamp;smoothMS=19;}
  }
 }
 const hadBeads=beads.visible;beads.visible=false;
 mirrorRiver(renderer,camera,state.qualityActual>=2?(explorer.actor?2:state.qualityActual):0,state.real);
 beads.visible=hadBeads;
 renderer.render(scene,camera);updateLabels();
 if(state.running&&!state.paused){el('hour').value=state.clock;el('hourOut').value=clockText(state.clock);}
 syncSceneClock();
 if(!state.paused||explorer.moving||fly||activeCityEvent||state.phenomenon!=='none'||sunsetPass||
    (heliStart!==null&&!flightMotion.matches)||atmosphereMoving)scheduleDraw();
 if(!rafId){
  lastTs=0;
  if(live.on)liveWake=setTimeout(scheduleDraw,60000-Date.now()%60000);
 }
}
function selectView(key){
 if(!presets[key])return;
 finishCityEvent();landmarkPose=false;leaveSunView(false);toggleFilm(false);gotoView(key);
}
function selectWeather(choice){
 disableLive();
 if(tour)toggleFilm(false);
 if(!WEATHER_I18N[choice])return;
 const clearing=choice==='clear'&&rainLevel()>0;
 state.rainClear=clearing;
 if(clearing)dryingSince=state.real;
 state.weather=choice;syncWeatherMenu();
}
// Keep drags parallel to the streets, even with a low camera angle.
ctr.screenSpacePanning=false;
ctr.enableZoom=false;
ctr.mouseButtons.MIDDLE=T.MOUSE.PAN;
canvas.addEventListener('wheel',wheelZoom,{passive:false});

// Select by the actual pointer, independent of viewport width or GPU tier.
const root=document.documentElement;
function selectInput(touch){
 const mode=touch?'touch':'mouse';
 if(root.dataset.input===mode)return;
 root.dataset.input=mode;
 cancelTap();
 hudDirty=true;
 scheduleDraw();
}
selectInput(matchMedia('(pointer: coarse)').matches);
document.addEventListener('pointerdown',e=>{
 if(e.target!==canvas)cancelTap();
 if(!cityPointer.size)selectInput(e.pointerType==='touch');
},true);
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'&&!cityPointer.size&&root.dataset.input==='touch')selectInput(false);
},true);
// OrbitControls handles one finger and rebases it when the second lifts.
ctr.touches.TWO=-1;
ctr.touches.ONE=T.TOUCH.PAN;
defaultLook(T,ctr);
 el('navOrbit').addEventListener('click',()=>{if(explorer.active)selectView(state.view)});
let manualCamera=false;
const lastEye=new V(),lastFocus=new V(),travel=new V();
function rememberCamera(){
 lastEye.copy(camera.position);
 lastFocus.copy(ctr.target);
}
function beginNavigation(){
 fly=null;landmarkPose=false;leaveSunView(false);if(state.cin)toggleFilm(false);
 manualCamera=true;
 ctr.maxPolarAngle=.965*PI;
 rememberCamera();
 const distance=ctr.getDistance();
 const profile=navigationProfile(root.dataset.input==='touch',camera.position.y,distance,canvas.clientHeight);
 ctr.panSpeed=profile.pan;
 ctr.dampingFactor=reducedEvent.matches?1:profile.damping;
 ctr.rotateSpeed=profile.rotation;
}
ctr.addEventListener('start',beginNavigation);
ctr.addEventListener('change',()=>{
 if(!manualCamera||fly||tour||exporting)return;
 const eye=camera.position,distance=ctr.getDistance();
 // Rotate at the eye instead of swinging the camera around a distant building.
 if(Math.abs(distance-lastEye.distanceTo(lastFocus))<1e-6){
  // Preserve any simultaneous pan, including the tail of a previous gesture.
  travel.subVectors(ctr.target,lastFocus).add(lastEye).sub(eye);
  ctr.target.add(travel);
  eye.add(travel);
 }
 // Keep room for the next wheel or pinch step without changing the sightline.
 const radius=clamp(distance,32,3500);
 if(radius!==distance&&distance>0)ctr.target.lerpVectors(eye,ctr.target,radius/distance);
 if(eye.y<1.6){ctr.target.y+=1.6-eye.y;eye.y=1.6;}
 rememberCamera();
});
el('hour').addEventListener('input',e=>{const hour=+e.target.value;disableLive();if(tour)toggleFilm(false);stopSunset();state.clock=hour;el('hour').value=hour;el('hourOut').value=clockText(state.clock);syncSceneClock()});
el('haze').addEventListener('input',e=>{disableLive();state.haze=+e.target.value*.01;el('hazeOut').value=e.target.value+'%'});
el('density').addEventListener('input',e=>{state.density=+e.target.value*.01;el('densityOut').value=e.target.value+'%';speedDt=0});
el('season').addEventListener('change',e=>selectSeason(e.target.value));
function syncWeatherMenu(){
 const status=el('weatherTitle'), key=WEATHER_I18N[state.weather];
 if(key){status.dataset.i=key;status.textContent=t(key);}
 for(const b of document.querySelectorAll('[data-weather-choice]'))b.setAttribute('aria-pressed',String(b.dataset.weatherChoice===state.weather));
}
for(const b of document.querySelectorAll('[data-weather-choice]'))b.addEventListener('click',()=>{
 selectWeather(b.dataset.weatherChoice);
 el('weatherMenu').open=false;el('weatherMenu').querySelector('summary').focus({preventScroll:true});hudDirty=true;
});

el('audio')?.addEventListener('click',toggleCityAudio);
setAudioLabel();
const sceneMenu=el('scenesMenu'),sceneButton=sceneMenu.querySelector('summary');
const viewMenu=el('viewMenu'),viewSummary=viewMenu.querySelector('summary');
function syncViewMenu(){
 const key=VIEW_I18N[state.view], n=el('viewTitle');
 if(key){n.dataset.i=key;n.textContent=t(key);}
 for(const b of viewMenu.querySelectorAll('button[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===state.view));
}
for(const b of viewMenu.querySelectorAll('button[data-view]'))b.addEventListener('click',()=>{
 selectView(b.dataset.view);
 viewMenu.open=false;
 viewSummary.focus({preventScroll:true});hudDirty=true;
});

const dockPanel=el('settings'), exportGear=el('exportGear'), dockMenus=[viewMenu,sceneMenu,el('weatherMenu'),el('eventsMenu'),dockPanel,exportGear];
function closeOtherMenus(opened){for(const m of dockMenus)if(m!==opened)m.open=false;hudDirty=true;}
for(const m of dockMenus){
 const summary=m.querySelector('summary');
 m.addEventListener('toggle',()=>{hudDirty=true;});
 summary.addEventListener('click',()=>{if(!m.open)closeOtherMenus(m);});
 summary.addEventListener('keydown',e=>{
  if(e.key!==' '&&e.key!=='Enter')return;
  e.preventDefault();
  const opening=!m.open;if(opening)closeOtherMenus(m);m.open=opening;
 });
}
document.addEventListener('pointerdown',e=>{
 for(const m of dockMenus)if(m.open&&!m.contains(e.target)){m.open=false;hudDirty=true;}
});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 if(tour&&!dockMenus.some(m=>m.open)){toggleFilm(false);e.preventDefault();return;}
 for(const m of dockMenus){
  if(m.open){m.open=false;m.querySelector('summary').focus({preventScroll:true});hudDirty=true;e.preventDefault();return;}
 }
});
for(const b of sceneMenu.querySelectorAll('button[data-scene]'))b.addEventListener('click',()=>{
 disableLive();
 const p=SCENE_SHORTCUTS[b.dataset.scene];
 finishCityEvent();
 setPhenomenon('none');toggleFilm(false);
 state.running=false;press('cycle',false);
 applyEventEnv({hour:p.hour,weather:p.weather,haze:p.haze,density:p.density,rainClear:p.rainClear});
 if(p.weather==='storm'){nextStrike=Math.min(nextStrike,state.real+.9);}
 gotoView(p.view,reducedEvent.matches);
 sceneMenu.open=false;
 if(innerWidth<700)el('settings').open=false;
 sceneButton.focus({preventScroll:true});hudDirty=true;showToast(p.label);
});
el('quality').addEventListener('change',e=>{state.quality=e.target.value;savePrefs({quality:state.quality});renderQuality(qualityLevels[state.quality],true);autoWarm=0;});
el('labelsBtn').addEventListener('click',()=>{state.labels=!state.labels;savePrefs({labels:state.labels});press('labelsBtn',state.labels);});
el('cycle').addEventListener('click',()=>{disableLive();if(tour)toggleFilm(false);state.running=!state.running;press('cycle',state.running)});
el('pause').addEventListener('click',()=>togglePause(!state.paused));
el('film').addEventListener('click',()=>tour?togglePause(!state.paused):toggleFilm(!state.cin));
el('language').addEventListener('click',()=>{setLang(1-getLang());savePrefs({lang:getLang()});tr();liveStatus();if(activeLandmark)renderLandmark();});
el('hide').addEventListener('click',()=>setHidden(true));
el('restore').addEventListener('click',()=>setHidden(false));
el('full').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{showToast('nofull')}});
el('shareLink')?.addEventListener('click',async()=>{
 const url=buildShareUrl({view:state.view,season:state.season,rainClear:state.rainClear,clock:state.clock,weather:state.weather,haze:state.haze,density:state.density,lang:getLang()});
 try{
  if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(url);
  else{const ta=document.createElement('textarea');ta.value=url;ta.style.position='fixed';ta.style.opacity='0';document.body.append(ta);ta.select();document.execCommand('copy');ta.remove();}
  history.replaceState(null,'',url);
  showToast('linkCopied');
 }catch{showToast('linkError');}
});
el('shot').addEventListener('click',()=>{
 renderer.render(scene,camera);
 renderer.domElement.toBlob(blob=>{
 if(!blob)return;const a=document.createElement('a'),u=URL.createObjectURL(blob);
 a.href=u;a.download='sanhattan-'+clockText(state.clock).replace(':','')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);showToast('captured');},'image/png');
});

// Exported content uses a loopable camera move, with no interface drawn into the image.
let exporting=false, stopExport=false;
el('gif-cancel').addEventListener('click',()=>stopExport=true);
async function exportViewGIF(){
 if(exporting)return;
 finishCityEvent();
 exporting=true;stopExport=false;
 const clip=tour?.key,key=state.view, view=presets[key]||presets.sky, w=480,h=270,N=36,delay=17;
 const oldDPR=renderer.getPixelRatio(), wasShadow=renderer.shadowMap.enabled, wasRain=rainFx.visible, wasSnow=snowFx.visible, wasBolt=stormBolt.visible, originalFog=scene.fog.color.clone(), phase=state.real;
 const exportCam=new T.PerspectiveCamera(view.fov,16/9,.65,16000), eye=new V(...view.eye), target=new V(...view.look), offset=eye.clone().sub(target), axis=new V(0,1,0);
 const thumb=document.createElement('canvas');thumb.width=w;thumb.height=h;const g=thumb.getContext('2d',{alpha:false,willReadFrequently:true});
 const settings=el('gif-build'),status=el('gif-status');settings.hidden=false;el('gif-cancel').hidden=false;el('gif').disabled=true;el('shot').disabled=true;
 const sleep=()=>new Promise(r=>setTimeout(r,0));
 const last=state.real, particlesClock=sec.value;
 const savedWalk=pedestrians.map(p=>[p.at,p.lastTime,p.distance]);
 const saved=fleet.map(v=>[v.p,v.vel,v.dwell,v.stopServed,v.dock]),savedStops=redStops.map(s=>[s.active,s.served,s.lastServed,s.visitorStart]),savedPark=parkPeds.map(v=>[v.p,v.phase]),savedBikes=parkBikes.map(v=>[v.p,v.v]);
 function restoreFleet(){pedestrians.forEach((p,i)=>{[p.at,p.lastTime,p.distance]=savedWalk[i]});fleet.forEach((v,i)=>{[v.p,v.vel,v.dwell,v.stopServed,v.dock]=saved[i]});redStops.forEach((s,i)=>{[s.active,s.served,s.lastServed,s.visitorStart]=savedStops[i]});parkPeds.forEach((v,i)=>{[v.p,v.phase]=savedPark[i]});parkBikes.forEach((v,i)=>{v.p=savedBikes[i][0];v.v=savedBikes[i][1];});}
 const gifSession=createGifSession(w,h,delay);
 let outcome='gifSaved';
 try{
  renderer.setPixelRatio(1);renderer.setSize(w,h,false);renderer.shadowMap.enabled=false;
  for(let i=0;i<N;i++){
   if(stopExport)throw new Error('cancel');
   const u=i/N, wobble=Math.sin(u*TAU)*(key==='street'?.013:.039);
   const drift=Math.sin(u*TAU+PI/4)*.010;
   exportCam.position.copy(offset).applyAxisAngle(axis,wobble).multiplyScalar(1+drift).add(target);
   if(clip){
    sampleTour(clip,i/(N-1),exportCam);
    if(clip==='highway')carriageway.userData.drive(i/(N-1));
   }
   else{exportCam.lookAt(target);exportCam.updateMatrixWorld();}
   const frameTime=phase+i*delay*.01;
   prepareBatches(exportCam,2,true);
   sec.value=frameTime;updateFleet(i?delay*.01:0,frameTime,state.density,true);updateStopPassengers(frameTime);
   lightSignals(frameTime);updatePeople(frameTime,true);progressBikeWalk(i?delay*.01:0,frameTime,true);updateCable(frameTime);flushBatches();
   poseAircraft(frameTime,heliStart===null?null:flightMotion.matches?heliElapsed:heliElapsed+i*delay*.01);
   skies.position.copy(exportCam.position);updateRoofLights(frameTime);
   rain(frameTime,exportCam);snowFx.visible=false;stormBolt.visible=false;
   renderer.render(scene,exportCam);
   g.drawImage(renderer.domElement,0,0,w,h);
   await gifSession.pushFrame(g.getImageData(0,0,w,h).data,i);
   status.textContent=t('gifRendering')+' '+Math.round((i+1)*100/N)+'%';
   await sleep();
  }
  const blob=await gifSession.finish();
  const objectURL=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=objectURL;link.download='sanhattan-'+key+'-'+clockText(state.clock).replace(':','')+'.gif';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(objectURL),10000);
 }catch(e){gifSession.abort();outcome=e.message==='cancel'?'gifStopped':'gifError';if(outcome==='gifError')console.warn(e);}
 finally{
  poseAircraft(last,heliStart===null?null:heliElapsed);
  restoreFleet();state.real=last;sec.value=particlesClock;renderer.setPixelRatio(oldDPR);resize();renderer.shadowMap.enabled=wasShadow;
  lightSignals(last);updateRoofLights(last);rainFx.visible=wasRain;snowFx.visible=wasSnow;stormBolt.visible=wasBolt;scene.fog.color.copy(originalFog);speedDt=0;lastTs=0;
  el('gif-cancel').hidden=true;el('gif').disabled=false;el('shot').disabled=false;exporting=false;scheduleDraw();settings.hidden=true;showToast(outcome);
 }
}
el('gif').addEventListener('click',exportViewGIF);

function reset(){
 disableLive();
 finishCityEvent();closeLandmark(true);
 cancelRooftopFlight();
 setPhenomenon('none');toggleFilm(false);togglePause(matchMedia('(prefers-reduced-motion: reduce)').matches);setHidden(false);
 selectSeason('auto');snowCover.value=0;snowfall.value=0;state.clock=17+40/60;state.density=.65;state.haze=.28;state.rainClear=false;state.weather='clear';state.running=false;state.labels=true;state.quality='auto';autoWarm=0;
 savePrefs({quality:'auto',labels:true});
 el('hour').value=state.clock;el('hourOut').value=clockText(state.clock);syncSceneClock();el('density').value=65;el('densityOut').value='65%';el('haze').value=28;el('hazeOut').value='28%';
 syncWeatherMenu();el('quality').value='auto';sceneMenu.open=false;press('labelsBtn',true);press('cycle',false);renderQuality(mobile?0:1);gotoView('sky',false);speedDt=0;
}
el('reset').addEventListener('click',reset);
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,select,button,summary,a')||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.key==='Escape'&&state.hidden){setHidden(false);return;}
 if(e.key===' '){e.preventDefault();togglePause(!state.paused);}
 if(e.key.toLowerCase()==='h')setHidden(!state.hidden);
 if(/^[0-9]$/.test(e.key)){
  const idx=e.key==='0'?9:+e.key-1;
  if(MENU_VIEW_KEYS[idx]){selectView(MENU_VIEW_KEYS[idx]);}
 }
 if(e.key==='['||e.key===']'){
  const cur=MENU_VIEW_KEYS.indexOf(state.view);
  const next=(cur+(e.key===']'?1:-1)+MENU_VIEW_KEYS.length)%MENU_VIEW_KEYS.length;
  selectView(MENU_VIEW_KEYS[next]);
 }
 if(e.key.startsWith('Arrow')||e.key==='+'||e.key==='-'){
  e.preventDefault();fly=null;if(state.cin)toggleFilm(false);
  const off=camera.position.clone().sub(ctr.target),s=new T.Spherical().setFromVector3(off);
  if(e.key==='ArrowLeft')s.theta-=.085;if(e.key==='ArrowRight')s.theta+=.085;
  if(e.key==='ArrowUp')s.phi-=.06;if(e.key==='ArrowDown')s.phi+=.06;
  if(e.key==='+')s.radius*=.91;if(e.key==='-')s.radius*=1.1;
  s.radius=clamp(s.radius,ctr.minDistance,ctr.maxDistance);s.phi=clamp(s.phi,.07,ctr.maxPolarAngle);
  camera.position.copy(ctr.target).add(off.setFromSpherical(s));ctr.update();
 }
});
window.addEventListener('resize',()=>{for(const l of labels){l.width=l.height=null;}hudDirty=true;resize(true);});
document.addEventListener('visibilitychange',()=>{
 cityAudio.handleVisibility();
 lastTs=0;smoothMS=19;
 if(document.hidden){
  if(rafId){cancelAnimationFrame(rafId);rafId=0;}
 }else{
  scheduleDraw();
 }
});

// Apply persisted preferences and shareable URL state.
const initialQuality=urlState.quality??(Object.hasOwn(qualityLevels,savedPrefs.quality)?savedPrefs.quality:'auto');
state.quality=initialQuality;
el('quality').value=initialQuality;
const initialLabels=urlState.labels??savedPrefs.labels??true;
state.labels=initialLabels;
press('labelsBtn',state.labels);
if(urlState.clock!==undefined){state.clock=urlState.clock;el('hour').value=state.clock;el('hourOut').value=clockText(state.clock);syncSceneClock();}
selectSeason(urlState.season??'auto');
connectDistrict('sanhattan',getLang,()=>state.season);

if(urlState.rainClear){state.rainClear=true;dryingSince=state.real;}
if(urlState.weather!==undefined){state.weather=urlState.weather;}
if(urlState.haze!==undefined){state.haze=urlState.haze;el('haze').value=Math.round(state.haze*100);el('hazeOut').value=Math.round(state.haze*100)+'%';}
if(urlState.density!==undefined){state.density=urlState.density;el('density').value=Math.round(state.density*100);el('densityOut').value=Math.round(state.density*100)+'%';}
syncWeatherMenu();

// Open on demand so the title and scene stay uncluttered on every screen.
resize();
renderQuality(qualityLevels[state.quality]);
if(mobile&&state.quality==='auto'){renderer.shadowMap.enabled=false;sun.castShadow=false;qualityDetail=0}
gotoView(urlState.view||'sky',true);
applyAtmosphere(1);
togglePause(state.paused);
el('fallback').hidden=true;
if(new URLSearchParams(location.search).has('diagnostics'))Object.defineProperty(window,'sceneMetrics',{get:()=>({live:live.on,temperature:live.conditions?.temperature,sun:sunDir.value.toArray(),shadowSize:sun.shadow.mapSize.x,cloudSamples:cloudLayers.value,pixelRatio:renderer.getPixelRatio(),tour:tour?.key,tourTime:tour?.time,paused:state.paused,fps:reportedFPS,drawCalls:renderer.info.render.calls,activeInstances:movables.reduce((n,o)=>n+o.count,0),triangles:renderer.info.render.triangles,hour:state.clock,lunarDirection:lunarDir.value.toArray(),lunarScreen:camera.position.clone().addScaledVector(lunarDir.value,900).project(camera).toArray(),lunarNight:night.value,roofBeacons:roofBeacons.length,approvedDistrict:{park:[parkSite.x,parkSite.z],parkToGran:Math.hypot(parkSite.x-gran.position.x,parkSite.z-gran.position.z),wtc:[wtcSite.x,wtcSite.z,wtcSite.a],pair:vitacuraPair.map(i=>i?.name||null),wendys:!!wendysCorner,ccu:!!tajamarCcu,hotel:!!tajamarHotel,station:stationAnchor.slice(),parcelClearance:()=>{const filter=q=>['World Trade Center Santiago','Parque Titanium y zócalo','Torre de la Costanera','Torre de Vitacura','Edificio CCU','Hotel DoubleTree',"Wendy's · Encomenderos 300"].includes(q.tag);return parcels.filter(filter).flatMap(q=>parcels.filter(p=>p!==q&&overlapLot(p,q,0)).map(p=>[q.tag,p.tag]));}},mapochoVelocityX:-mapochoCurrent,roofGlow:Math.max(...beaconPhases.map(b=>b.halo.opacity)),quality:state.qualityActual,time:state.real,vehicles:fleet.filter(v=>v.threshold<=state.density).length,local:Array.from(camera.position),view:state.view,weather:state.weather,season:seasons[seasonIndex.value],drops:beads.visible?beads.count:0,wetness:wet.value,flash:flashLight.intensity,lang:getLang(),haze:scene.fog.density,rain:rainFx.visible,rainStreaks:rainFx.visible?rainGeo.drawRange.count/2:0,stormFlash,stormStrikes:strikeCount,lastThunderDelay,audio:cityAudio.diagnostics(),response:responders.map(v=>({type:v.response,lane:lanes.indexOf(v.lane),p:v.p,active:!state.paused&&responseActive(v,state.real),visible:v.threshold<=state.density})),vitacura:{tiles:vitacuraSet.tiles,entries:vitacuraPortals.length,walkingInterval:[vitacuraSet.walk0,vitacuraSet.walk1]},rushHour:{active:rushBoarding.active,phase:rushBoarding.phase,queued:rushBoarding.queued,alighting:rushBoarding.leaving,busP:rushBoarding.actor?.p??null,doors:rushBoarding.actor?.dwell||0},redStops:redStops.map(a=>({road:roadName[a.L.ri],x:a.x,dir:a.L.dir,phase:a.active?.dwell||0,shown:!!a.active,served:a.served,velocity:a.active?.vel||0,dock:a.active?.dock||0})),flights:{heliPhase,heliElapsed,heliVisible:heliFlight.visible,passenger:passengerPlanes.filter(p=>p.visible).length,pad:padWorld.toArray()},nature:{blackout:blackoutClock.value,flood:floodStrength.value,waterY:riverRestY+riverSurface.position.y,spill:spillFlow.value,laneDepth:floodLaneDepth(spillCenter,roadZ(spillCenter,0)-8)},riverBirds:birdBodies.count,streetCyclists:roadBikes.length,parkPedestrians:parkPedN,parkCyclists:parkBikeN,phenomenon:state.phenomenon,phenomenonTime:state.eventTime,eclipse:eclipseAmount.value,sway:state.sway,cable:cabinTotal,cableFootings:supportGrounds.length,pasarelaClearance:walkwayClear,lots:parcels.length,roadConflicts:()=>verifyRegisteredLots(),laneConflicts:()=>auditVehiclePaths(),suburbLots:suburbPlans.length,suburbRoads:suburbRoads.length,urbanFrontages:fronts.length,urbanFurniture:cityBenches.length+cityTreePits.length+cityBollards.length,snow:snowFx.visible,snowCover:snowCover.value,shadows:renderer.shadowMap.enabled})});
scheduleDraw();
}
