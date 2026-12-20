// A single atlas keeps all street-level displays in one draw call.
const DEFAULT_TENANTS=[
 ['CAFÉ  ·  EL GOLF','#225650','#e7ae6e'],
 ['LIBRERÍA  SUR','#913f30','#e7cb91'],
 ['PAN  DE  BARRIO','#654738','#ffba59'],
 ['FLORERÍA  ALBA','#324556','#a7ba85']
];
export function shopWindows(T,scene,night,blackoutClock,powerGridGLSL,tenants=DEFAULT_TENANTS){
 const canvas=document.createElement('canvas');
 canvas.width=1024;canvas.height=2048;
 const ctx=canvas.getContext('2d');
 const pos=[],uv=[],index=[];
 function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
 tenants.forEach(([name,paint,accent],row)=>{
  ctx.save();ctx.translate(0,row*512);
  rect(0,0,1024,512,paint);
  ctx.font='bold 53px Georgia';ctx.fillStyle='#fff1d4';ctx.textAlign='center';ctx.fillText(name,512,75);
  for(const x of [55,824])rect(x,53,145,3,accent);
  const wall=ctx.createLinearGradient(0,109,0,500);
  wall.addColorStop(0,'#162831');wall.addColorStop(.68,'#785643');wall.addColorStop(1,'#252529');
  rect(0,110,1024,390,wall);
  for(const x of [115,344,680,909]){
   rect(x,114,3,63,'#282326');
   rect(x-36,175,74,12,accent);
   const beam=ctx.createRadialGradient(x,194,3,x,213,128);
   beam.addColorStop(0,'#ffdd94ca');beam.addColorStop(1,'#ffb15c00');
   rect(x-128,187,256,170,beam);
   for(let j=0;j<2;j++){
    const y=313+j*77;
    rect(x-92,y,184,9,'#b5875a');
    for(let k=0;k<8;k++){
     const h=19+(k*13+j*7)%31;
     const c=[accent,'#b35439','#f7dfb5','#526963'][(k+j)%4];
     if(row===2){
      ctx.fillStyle=accent;ctx.beginPath();ctx.ellipse(x-76+22*k,y-8,12,8,-.4,0,Math.PI*2);ctx.fill();
     }else if(row===3){
      rect(x-78+22*k,y-21,16,21,'#bd6442');
      ctx.fillStyle=k%2?'#83aa76':'#486640';ctx.beginPath();ctx.arc(x-70+22*k,y-h,17,0,Math.PI*2);ctx.fill();
     }else rect(x-84+22*k,y-h,16,h,c);
    }
   }
  }
  rect(420,121,184,375,'#1d3034');rect(434,137,156,348,'#445250');
  rect(449,288,6,83,'#dfbc8e');
  for(const x of [0,220,410,601,794,1012])rect(x,110,12,400,'#1b292c');
  ctx.fillStyle='#bbdded27';ctx.beginPath();ctx.moveTo(0,121);ctx.lineTo(975,121);ctx.lineTo(0,456);ctx.fill();
  rect(0,494,1024,18,'#1d282d');ctx.restore();
 });
 return {
  add(x,z,angle,side,offset,depth,width,type){
   const i=pos.length/3,co=Math.cos(angle),si=Math.sin(angle);
   for(const v of [0,1])for(const u of [0,1]){
    const dx=offset-side*(u-.5)*width;
    pos.push(x+co*dx+si*depth,.35+v*3.83,z-si*dx+co*depth);
    uv.push(.003+u*.994,1-(type+1-.004-v*.992)/4);
   }
   index.push(i,i+1,i+2,i+2,i+1,i+3);
  },
  build(){
   const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);geo.computeVertexNormals();
   const mat=new T.MeshStandardMaterial({map:texture,roughness:.42});
   mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{nightShop:night,blackoutClock});
    s.vertexShader='varying vec2 shopPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nshopPos=position.xz;');
    s.fragmentShader=powerGridGLSL+'varying vec2 shopPos;uniform float nightShop;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
     '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(.28+.76*nightShop)*cityPower(shopPos);');
   };
   mat.customProgramCacheKey=()=>'shop-windows-v1';
   const mesh=new T.Mesh(geo,mat);scene.add(mesh);return mesh;
  }
 };
}

// Local axes follow the car, independently of the driver's gaze.
export function cockpit(T,scene,hood=false){
 const group=new T.Group();scene.add(group);group.visible=false;
 const dark=new T.MeshStandardMaterial({color:0x242933,roughness:.8});
 const trim=new T.MeshStandardMaterial({color:0x879297,metalness:.38,roughness:.43});
 const leather=new T.MeshStandardMaterial({color:0x181b21,roughness:.94});
 const box=new T.BoxGeometry();
 function piece(material,x,y,z,w,h,d,rot=0){
  const o=new T.Mesh(box,material);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=rot;group.add(o);return o;
 }
 if(hood)piece(trim,0,-.5,-1.55,1.79,.115,1.08);
 piece(dark,0,-.72,-.97,2.7,.63,.45);
 piece(trim,0,-.49,-.74,2.7,.013,.012);
 piece(leather,-.08,-.396,-.91,.61,.145,.36);
 for(const side of [-1,1]){
  piece(dark,side*1.12,.02,-1,.085,1.39,.105,side*.33);
  piece(trim,side*1.078,.02,-1,.012,1.39,.11,side*.33);
 }
 const wheel=new T.Mesh(new T.TorusGeometry(.247,.027,9,52),leather);
 wheel.position.set(-.08,-.538,-.718);group.add(wheel);
 piece(dark,-.08,-.538,-.712,.15,.11,.06);
 for(const s of [-1,1])piece(trim,-.08+s*.151,-.527,-.71,.15,.036,.025,s*.17);
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;
 const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 const panel=new T.Mesh(new T.PlaneGeometry(.52,.13),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
 panel.position.set(-.08,-.392,-.719);group.add(panel);
 let previous=-1, prevGear='', prevAngle=null, steerSmooth=0;
 return function update(actor,camera,angle){
  group.visible=!!actor;
  if(!actor){prevAngle=null;steerSmooth=0;return;}
  group.position.copy(camera.position);group.rotation.y=-Math.PI/2-angle;
  if(prevAngle!==null){
   let dAngle=angle-prevAngle;
   while(dAngle>Math.PI)dAngle-=Math.PI*2;
   while(dAngle<-Math.PI)dAngle+=Math.PI*2;
   const targetSteer=Math.max(-1.1,Math.min(1.1,-dAngle*18));
   steerSmooth+=(targetSteer-steerSmooth)*.22;
   wheel.rotation.z=steerSmooth;
  }
  prevAngle=angle;
  const speed=Math.round((actor.vel??actor.velocity)*3.6);
  const gear=speed===0?'P':'D';
  if(speed===previous&&gear===prevGear)return;
  previous=speed;prevGear=gear;
  ctx.fillStyle='#0c141a';ctx.fillRect(0,0,768,192);
  ctx.textAlign='center';ctx.font='bold 93px monospace';ctx.fillStyle='#f7f8ee';ctx.fillText(String(speed),384,108);
  ctx.font='28px sans-serif';ctx.fillStyle='#8fcfca';ctx.fillText('km/h',384,149);
  for(const x of [177,591]){
   for(let k=0;k<33;k++){
    const a=Math.PI*(.78+1.44*k/33);
    ctx.strokeStyle=k<speed/3?'#77ded1':'#456075';
    ctx.lineWidth=6;ctx.beginPath();ctx.arc(x,102,79,a,a+.085);ctx.stroke();
   }
   ctx.fillStyle='#eedebf';ctx.fillText(x<384?gear:'AUTO',x,114);
  }
  texture.needsUpdate=true;
 };
}
