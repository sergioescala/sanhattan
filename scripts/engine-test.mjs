import assert from 'node:assert/strict';
import {districts,seasonOf,geoToLocal,localToGeo} from '../src/engine/districts.js';
import {approachSpeed,connectLoop,rightTurn,vehicleProfiles} from '../src/engine/traffic.js';
import {navigationProfile,wheelTravel} from '../src/gestures.js';
import {adaptiveLevel} from '../src/engine/quality.js';
for(const [id,d] of Object.entries(districts)){
 for(const neighbor of d.neighbors)assert.ok(districts[neighbor].neighbors.includes(id));
}
const off=geoToLocal(districts.park.lat,districts.park.lon,districts.sanhattan);
assert.ok(off.x<-4000&&off.z>4000);
const back=localToGeo(off.x,off.z,districts.sanhattan);
assert.ok(Math.abs(back.lat-districts.park.lat)<1e-6&&Math.abs(back.lon-districts.park.lon)<1e-6);
assert.equal(rightTurn({coord:20},[10,20,30]),30);
assert.equal(rightTurn({coord:30},[10,20,30]),10);
assert.ok(approachSpeed(0,10,1,vehicleProfiles.bus)<approachSpeed(0,10,1,vehicleProfiles.emergency));
assert.equal(seasonOf('auto',new Date('2026-03-01T01:00Z')),0);
assert.equal(seasonOf('auto',new Date('2026-03-01T05:00Z')),1);
assert.equal(approachSpeed(10,0,.5),7.1);
assert.equal(adaptiveLevel(2,18,false,10,10),1);
assert.equal(navigationProfile(false,50,100,850).rotation,.5);
assert.equal(wheelTravel(1,1,30,100),wheelTravel(32,0,30,100));
const loop=[{z:0,dir:1},{cx:50,cross:true,dir:1},{z:50,dir:-1},{cx:0,cross:true,dir:-1}];
for(const lane of loop)lane.list=[];
const position=(l,p)=>l.cross?{x:l.cx,z:p}:{x:p,z:l.z};
connectLoop(loop,position);
for(const l of loop){
 const {entry,exit,pose,to}=l.corner;
 for(const [t,point] of [[0,position(l,entry)],[1,position(to,exit)]]){
  const {x,z,yaw}=pose(t);
  assert.deepEqual({x,z},point);
  assert.ok(Number.isFinite(yaw));
 }
}
console.log('Engine checks passed');

import {cityPlan,parkPlan,vehicleLight,pedestrianState,pedestrianGreen,pedestrianVisible,crossPosition,phase,canStart} from '../src/engine/signals.js';
import {crossingTravel,signal} from '../src/ohiggins/streets.js';
for(const plan of [parkPlan,cityPlan]){
 assert.ok(plan.firstEnd/plan.period>=0.4);
 for(let tick=-100*plan.period;tick<200*plan.period;tick++){
  const t=tick/100,q=phase(t,plan);
  const first=vehicleLight(q,plan),second=vehicleLight(q,plan,true);
  assert.ok(first==='red'||second==='red');
  // Pedestrians walking parallel to second axis only walk when first axis is red.
  if(pedestrianGreen(q,plan,true))assert.equal(first,'red');
  // Pedestrians walking parallel to first axis only walk when second axis is red.
  if(pedestrianGreen(q,plan,false))assert.equal(second,'red');
  const p=crossPosition(t,plan,plan===cityPlan?35:16.6,1.6,.9,1,true);
  if(p.moving)assert.ok(pedestrianGreen(q,plan,true));
  if(plan===parkPlan){
   assert.equal(signal(t,'z'),first);
   assert.equal(signal(t,'x'),second);
   assert.equal(crossingTravel(190,50,1,4,1,t),first==='green'?1:0);
   assert.equal(crossingTravel(-253,-257,1,4,1,t,'x'),second==='green'?1:0);
  }
 }
 assert.equal(pedestrianState(plan.firstPedEnd+1,plan,false),'flash');
 assert.equal(pedestrianState(plan.secondPedEnd+1,plan,true),'flash');
 assert.ok(!canStart(plan.secondPedEnd+1,plan,5,true));
 assert.ok(!canStart(plan.firstPedEnd+1,plan,5,false));
 assert.ok(!canStart(plan.close-2,plan,10,true));
 assert.ok(canStart(plan.walk,plan,10,true));
 assert.ok(canStart(0,plan,10,false));
 assert.equal(vehicleLight(plan.firstEnd+3.5,plan,false),'red');
 assert.equal(vehicleLight(plan.firstEnd+3.5,plan,true),'red');
 assert.ok(['green','off'].includes(pedestrianVisible(0.25,plan.secondPedEnd+1,plan,true)));
}
assert.equal(crossingTravel(190,50,1,4,1,1,'z',5),0);
assert.equal(crossingTravel(190,55,1,4,1,32),1);
assert.equal(crossingTravel(190,50,1,4,1,32,'z',Infinity,0.1),1);
console.log('Traffic phases, pedestrian clearance and stop lines passed');

// Stop and restart at 30 Hz, testing every second of the cycle.
{
let count=0,passes=0,stops=0;
for(const [axis,coord,center,offset] of [['z',-239,-12,4],['z',190,56,4],['x',261,190,13],['z',-245,264,14]]){
 for(const len of [4.6,11.4])for(const dir of [-1,1])for(let start=0;start<parkPlan.period;start++){
 const stop=center-dir*(offset+len/2);
 let p=stop-dir*30,v=14;
 for(let i=0;i<30*(parkPlan.period+10);i++){
  const time=start+i/30,gap=crossingTravel(coord,p,dir,len,32,time,axis);
  if(!Number.isFinite(gap))throw Error(JSON.stringify({time,p,stop,gap,dir,len}));
  v=Math.min(gap*30,approachSpeed(v,Math.min(14,Math.sqrt(8*gap)),1/30));
  const prev=p;p+=dir*v/30;
  if(Math.abs(p-stop)<.000001&&v<.01)stops++;
  if((prev-stop)*dir<=.000001&&(p-stop)*dir>.000001){
    assert.equal(signal(time,axis),'green');passes++;break;
  }
 }
 count++;
 }
}
console.log({count,passes,stops});assert.equal(passes,count)
}
