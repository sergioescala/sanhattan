// Measure both contacts together. A symmetric pinch must not tilt the camera.
export function fingerPair(a,b){
 const dx=b.x-a.x,dy=b.y-a.y;
 return {dy,x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(12,Math.hypot(dx,dy)),angle:Math.atan2(dy,dx)};
}

function deadZone(value,threshold){
 return Math.sign(value)*Math.max(0,Math.abs(value)-threshold);
}

export function gestureDelta(start,current){
 const angle=current.angle-start.angle;
 return {
  // Only the shared vertical travel tilts. A stationary thumb can anchor a pinch.
  tilt:deadZone(current.y-start.y,5+Math.abs(current.dy-start.dy)/2),
  turn:deadZone(Math.atan2(Math.sin(angle),Math.cos(angle)),.045),
  zoom:Math.exp(deadZone(Math.log(start.span/current.span),.035))
 };
}

// Wheel units can be pixels, lines or pages. Bound a single notch so a
// high-resolution trackpad and a stepped mouse both work at street level.
export function wheelTravel(delta,mode,height,distance){
 const pixels=delta*(mode===1?32:mode===2?400:1);
 const range=Math.min(distance,32+Math.max(0,height)*4);
 return -range*Math.tanh(pixels/350)*.34;
}

export function navigationProfile(touch,height,distance,viewportHeight){
 const reach=Math.min(1,(35+Math.max(0,height)*4)/Math.max(distance,1));
 return {
  pan:reach*(touch?1.14:1),
  damping:touch?.31:.23,
  // OrbitControls already divides mouse deltas by the canvas height.
  rotation:Math.min(.72,Math.max(.22,viewportHeight/1700)),
  tilt:2.5/Math.max(550,viewportHeight)
 };
}

export function defaultLook(T,ctr){
  ctr.mouseButtons.LEFT=T.MOUSE.ROTATE;
  ctr.mouseButtons.RIGHT=T.MOUSE.ROTATE;
  ctr.domElement.style.cursor='grab';
}
