import assert from 'node:assert/strict';
import {districts,seasonOf} from '../src/engine/districts.js';
import {approachSpeed,connectLoop} from '../src/engine/traffic.js';
import {navigationProfile,wheelTravel} from '../src/gestures.js';
import {adaptiveLevel} from '../src/engine/quality.js';
for(const [id,d] of Object.entries(districts)){
 for(const neighbor of d.neighbors)assert.ok(districts[neighbor].neighbors.includes(id));
}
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

import {cityPlan,parkPlan,vehicleLight,pedestrianGreen,crossPosition,phase,canStart} from '../src/engine/signals.js';
import {crossingTravel,signal} from '../src/ohiggins/streets.js';
for(const plan of [parkPlan,cityPlan]){
 for(let tick=-100*plan.period;tick<200*plan.period;tick++){
  const t=tick/100,q=phase(t,plan);
  const first=vehicleLight(q,plan),second=vehicleLight(q,plan,true);
  assert.ok(first==='red'||second==='red');
  if(pedestrianGreen(q,plan))assert.ok(first==='red'&&second==='red');
  const p=crossPosition(t,plan,plan===cityPlan?35:16.6,1.6,.9,1);
  if(p.moving)assert.ok(pedestrianGreen(q,plan));
  if(plan===parkPlan){
   assert.equal(signal(t,'z'),first);
   assert.equal(signal(t,'x'),second);
   assert.equal(crossingTravel(190,50,1,4,1,t),first==='green'?1:0);
   assert.equal(crossingTravel(-253,-257,1,4,1,t,'x'),second==='green'?1:0);
  }
 }
 assert.ok(!canStart(plan.close-2,plan,10));
 assert.ok(canStart(plan.walk,plan,10));
}
assert.equal(crossingTravel(190,50,1,4,1,1,'z',5),0);
assert.equal(crossingTravel(190,55,1,4,1,45),1);
console.log('Traffic phases, pedestrian clearance and stop lines passed');
