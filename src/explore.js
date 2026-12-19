// Route cameras share the city's coordinates and lane simulation.
export function createExplorer({route,scheduleDraw,camera,ctr,sky,selectView,roadZ,walkTrack,wing,bridges,lanes,state,translate}){
 const panel=document.getElementById('explorer'),keys=new Set();
 const title=document.getElementById('viewTitle'),display=panel.querySelector('output');
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let distance=180,headingAngle=0;
 let mode='',actor=null,x=0,yaw=0,tilt=0,drag=null,pace=0;
 function leave(){
  if(!mode)return;
  for(const b of document.querySelectorAll('[data-explore]'))b.setAttribute('aria-pressed','false');
  if(actor&&route){delete actor.limit;delete actor.controlled;}
  mode='';actor=null;keys.clear();drag=null;panel.hidden=true;
  ctr.enabled=true;
 }
 function start(next){
  leave();
  selectView(next==='walk'?'park':'street');
  mode=next;panel.dataset.mode=mode;ctr.enabled=false;
  for(const b of document.querySelectorAll('#viewMenu button'))b.setAttribute('aria-pressed',String(b.dataset.explore===mode));panel.hidden=false;
  document.getElementById('viewMenu').open=false;
  title.dataset.i=next;title.textContent=translate(next);
  x=-153;yaw=next==='walk'?.28:0;tilt=0;pace=0;
  distance=180;
  if(next==='drive'&&route){
   actor=route.driver;actor.controlled=true;pace=actor.speed*.8;tilt=-.135;
  }else if(next==='drive'){
   const candidates=lanes.find(l=>l.ri===1&&l.dir===1&&l.offset<6).list.filter(v=>!v.bike&&!v.bus&&!v.response);
   actor=candidates.reduce((a,b)=>Math.abs(a.p+240)<Math.abs(b.p+240)?a:b);
   pace=actor.cruise*.68;tilt=-.135;
  }
  document.activeElement?.blur();scheduleDraw();
 }
 for(const button of document.querySelectorAll('[data-explore]'))button.onclick=()=>start(button.dataset.explore);
 const exit=()=>selectView(mode==='drive'?'street':'park');
 panel.querySelector('[data-exit]').onclick=exit;
 const codes={KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
 document.addEventListener('keydown',e=>{
  if(!mode||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select'))return;
  if(e.key==='Escape'){exit();return;}
  if(codes[e.code]){keys.add(codes[e.code]);scheduleDraw();e.preventDefault();e.stopImmediatePropagation();}
 },true);
 window.addEventListener('keyup',e=>keys.delete(codes[e.code]));
 window.addEventListener('blur',()=>{keys.clear();drag=null;});
 for(const button of panel.querySelectorAll('[data-dir]')){
  button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);keys.add(button.dataset.dir);scheduleDraw();};
  button.onlostpointercapture=()=>keys.delete(button.dataset.dir);
 }
 const canvas=ctr.domElement;
 canvas.addEventListener('pointerdown',e=>{
  if(!mode)return;
  canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];
 });
 canvas.addEventListener('pointermove',e=>{
  if(!mode||!drag)return;
  scheduleDraw();yaw+=(e.clientX-drag[0])*.005;tilt=clamp(tilt-(e.clientY-drag[1])*.004,-.85,1);
  drag=[e.clientX,e.clientY];
 });
 canvas.addEventListener('lostpointercapture',()=>drag=null);
 function update(dt){
  const move=Number(keys.has('up'))-Number(keys.has('down'));
  yaw+=(Number(keys.has('right'))-Number(keys.has('left')))*dt*1.55;
  let z,y,heading,readout;
  if(route&&actor){
   pace=clamp(pace+dt*move*(move<0?19:8),0,actor.speed);
   actor.limit=pace;
   if(!actor.pose)return;
   ({x,z}=actor.pose);y=actor.lane.y+1.37;heading=Math.PI/2-actor.pose.yaw;
   readout=Math.round(actor.velocity*3.6)+' / '+Math.round(pace*3.6)+' km/h';
  }else if(route){
   distance=clamp(distance+move*dt*3.2,0,route.path.length);
   const p=route.path.at(distance),a=route.path.at(distance-3),b=route.path.at(distance+3);
   x=p.x;z=p.z;y=1.78;heading=Math.atan2(b.z-a.z,b.x-a.x);
   readout=Math.round(distance)+' m';
  }else if(actor){
   pace=clamp(pace+dt*move*(move<0?19:8),0,actor.cruise);
   x=actor.p;z=roadZ(x,1)+actor.lane.offset;y=1.37;
   heading=Math.atan2(roadZ(x+5,1)-roadZ(x,1),5);
   readout=Math.round(actor.vel*3.6)+' / '+Math.round(pace*3.6)+' km/h';
  }else{
   x=clamp(x+move*dt*3.2,-784,730);
   z=walkTrack(x);
   y=1.76+.25*Math.max(...bridges.map(c=>clamp((10-Math.abs(x-wing(c,z)))/3,0,1)));
   heading=Math.atan2(walkTrack(x+1)-z,1);
   readout=Math.round(x+784)+' m';
  }
  headingAngle=heading;panel.hidden=state.hidden;
  if(display.value!==readout)display.value=readout;
  if(camera.fov!==68){camera.fov=68;camera.updateProjectionMatrix();}
  camera.position.set(x,y,z);
  ctr.target.set(x+22*Math.cos(heading+yaw),y+22*Math.tan(tilt),z+22*Math.sin(heading+yaw));
  camera.lookAt(ctr.target);sky.position.copy(camera.position);
 }
 return {leave,update,get moving(){return !!keys.size},get heading(){return headingAngle},get active(){return !!mode},get actor(){return actor},get limit(){return pace}};
}
