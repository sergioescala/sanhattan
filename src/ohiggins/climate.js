import {fetchConditions,santiagoTime} from '../santiago.js?v=65.2026.12.19.22.23';
import {districts,seasonOf,seasons} from '../engine/districts.js?v=65.2026.12.19.22.23';
export function parkClimate({el,state,scene,applyEventEnv,scheduleDraw,press,t,blocked}){
 const season=el('season'),button=el('syncPark'),status=el('parkWeather');
 const initial=new URLSearchParams(location.search).get('season');
 season.value=seasons.includes(initial)?initial:'auto';
 function tint(){
  state.season=season.value;
  scene.userData.foliage.color.set([0xffffff,0xffb474,0xbac1cd,0xeaffe1][seasonOf(state.season)]);
  scheduleDraw();
 }
 season.onchange=tint;tint();
 let controller,refresh,clock;
 function label(node,key){node.dataset.i=key;node.textContent=t(key)}
 function stop(){
  controller?.abort();controller=null;clearTimeout(refresh);clearInterval(clock);
  state.liveSunDir=null;
  label(button,'liveOn');status.textContent='';delete status.dataset.i;
 }
 function tick(){
  const now=santiagoTime(new Date(),districts.park);
  state.liveSunDir=now.direction;
  applyEventEnv({hour:now.hour});scheduleDraw();
 }
 async function sync(){
  if(blocked()){stop();return}
  const request=controller=new AbortController();
  const timer=setTimeout(()=>request.abort(),12000);
  let delay=900000;
  try{
   const c=await fetchConditions(request.signal,districts.park);
   if(controller!==request||blocked())return;
   applyEventEnv(c);scheduleDraw();delete status.dataset.i;
   status.textContent=c.time+' · '+c.temperature+' °C · '+c.rain+' mm';
  }catch{
   if(controller!==request)return;
   label(status,'liveError');delay=120000;
  }finally{clearTimeout(timer)}
  refresh=setTimeout(sync,delay);
 }
 button.onclick=()=>{
  if(controller||blocked()){stop();return}
  state.running=false;press('cycle',false);label(button,'liveOff');label(status,'liveLoading');
  tick();clock=setInterval(tick,30000);sync();
 };
 for(const event of ['click','input'])document.addEventListener(event,e=>{
  if(controller&&e.target.closest('#hour,#cycle,#haze,[data-weather-choice],[data-scene],[data-event],#reset,[data-trip]'))stop();
 },true);
 return stop;
}
