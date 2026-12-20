const defaultLoop = [-239, -253, 190, 261];
export function rightTurn(lane, loop = defaultLoop) {
  const i = loop.indexOf(lane.coord);
  return i < 0 ? null : loop[(i + 1) % loop.length];
}
export function arcPose(lane, exit, progress) {
  const axisZ = lane.axis === 'z',
    dir = lane.dir;
  const yaw = axisZ ? (dir === 1 ? 0 : Math.PI) : (dir * Math.PI) / 2;
  const a = (progress * Math.PI) / 2;
  const along = exit - dir * 7 * (1 - Math.sin(a)),
    across = lane.coord + (axisZ ? -dir : dir) * 7 * (1 - Math.cos(a));
  return { x: axisZ ? across : along, z: axisZ ? along : across, yaw: yaw - a };
}
export const vehicleProfiles = {
  bike: { accel: 1.9, decel: 4.5 },
  car: { accel: 2.6, decel: 5.8 },
  bus: { accel: 1.4, decel: 4.1 },
  emergency: { accel: 3.4, decel: 6.8 },
};
export function approachSpeed(speed, target, dt, profile = vehicleProfiles.car) {
  return speed + Math.max(-profile.decel * dt, Math.min(profile.accel * dt, target - speed));
}

// Join lane centrelines even when the two roads aren't perpendicular.
export function connectLoop(loop,position){
 for(const [i,from] of loop.entries()){
  const to=loop[(i+1)%loop.length];
  let x=from.cross?from.cx:to.cx,z=0;
  for(let k=0;k<5;k++){
   z=position(from.cross?to:from,x).z;
   x=position(from.cross?from:to,z).x;
  }
  const entry=(from.cross?z:x)-from.dir*7,exit=(to.cross?z:x)+to.dir*7;
  const a=position(from,entry),b=position(to,exit);
  from.corner={entry,exit,to,pose(t){
   const u=1-t;
   return {x:u*u*a.x+2*u*t*x+t*t*b.x,z:u*u*a.z+2*u*t*z+t*t*b.z,
    yaw:Math.atan2(u*(x-a.x)+t*(b.x-x),u*(z-a.z)+t*(b.z-z))};
  }};
 }
 for(const [i,l] of loop.entries()){
  const start=loop[(i+loop.length-1)%loop.length].corner.exit;
  for(const v of l.list)if(!v.bus&&!v.bike&&!v.response&&v.seed<.45&&
   (v.p-start)*l.dir>0&&(l.corner.entry-v.p)*l.dir>0)v.loop=true;
 }
}
