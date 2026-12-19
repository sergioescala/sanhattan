// Times in simulation seconds. The gaps between phases clear the junction.
export const cityPlan={period:86,firstEnd:20,secondStart:29,secondEnd:45,walk:54,close:78};
export const parkPlan={period:60,firstEnd:12,secondStart:21,secondEnd:33,walk:42,close:55};
export function phase(t,plan){
 return ((t%plan.period)+plan.period)%plan.period;
}
export function vehicleLight(q,plan,second=false){
 const start=second?plan.secondStart:0,end=second?plan.secondEnd:plan.firstEnd;
 return q<start||q>=end+3?'red':q<end?'green':'amber';
}
export function pedestrianGreen(q,plan){
 return q>=plan.walk&&q<plan.close;
}
export function canStart(q,plan,duration){
 return pedestrianGreen(q,plan)&&q+duration<=plan.close;
}
export function crossPosition(t,plan,distance,speed,delay,side){
 const dir=(Math.floor(t/plan.period)%2?-1:1)*side;
 const duration=distance/speed;
 const start=plan.walk+Math.max(0,Math.min(delay,plan.close-plan.walk-duration));
 const progress=Math.min(1,Math.max(0,(phase(t,plan)-start)/duration));
 return {dir,progress,moving:progress>0&&progress<1};
}
