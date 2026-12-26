// The order of the flashes varies between watches. Last night's passage
// determines how many strokes come back from the real boat.
export const bearings=[-24,24];
export const toRad=a=>a*Math.PI/180;
export const sightTime=3.2, focusTime=1.85, crossing=17;
export function secondNight(course,seed=Math.random()){
  const west=course==='west';
  return {number:2,stage:'book',lit:true,turns:1,elapsed:0,prior:west?'west':'east',
    strokes:0,echo:west?3:2,heard:0,counts:seed<.5?[2,3]:[3,2],read:[0,0],
    target:-1,trained:0,chosen:-1,way:0,tracking:false};
}
export function strike(w){
  if(w.stage!=='bell'||(w.strokes>0&&w.elapsed<.76))return false;
  w.elapsed=0;
  if(++w.strokes===3)w.stage='echo';
  return true;
}
export function echo(w,dt){
  if(w.stage!=='echo')return false;
  w.elapsed+=dt;
  const count=Math.min(w.echo,Math.max(0,Math.floor((w.elapsed-1.65)/1.09)+1));
  const sounded=count>w.heard;
  w.heard=count;
  if(w.elapsed>=1.65+w.echo*1.09){w.stage='climb';w.elapsed=0;}
  return sounded;
}
export function lampOn(count,time){
  const t=time%sightTime;
  return t<count*.79&&t%.79<.415;
}
export function observe(w,index,dt){
  if(w.stage!=='survey')return;
  w.target=index;
  if(index===-1||w.read[index]>=sightTime)return;
  w.read[index]=Math.min(sightTime,w.read[index]+dt);
  if(w.read[index]===sightTime){
    if(w.read.every(n=>n===sightTime))w.stage='train';
    return w.counts[index];
  }
}
export function train(w,index,held,dt){
  if(w.stage!=='train')return;
  if(w.target!==index||!held||index===-1)w.trained=0;
  w.target=index;
  if(index<0||!held)return;
  w.trained+=dt;
  if(w.trained>=focusTime){
    w.chosen=index;w.stage='escort';w.elapsed=0;
    return true;
  }
}
// The boat curves across the channel. Pause its progress if
// the beam slips off, so reacquiring it works at any input speed.
export function cutterPose(w){
  const u=w.way/crossing, side=w.chosen===0?-1:1;
  const a=side*toRad(24-34*u+6*Math.sin(2*Math.PI*u)), r=46-24*u;
  return {x:r*Math.sin(a),z:-3.35-r*Math.cos(a),yaw:a,pitch:-Math.atan2(18.25,r),
    turn:-Math.PI/2-side*(.72-.64*Math.cos(2*Math.PI*u))};
}
export function escort(w,yaw,dt) {
  if(w.stage!=='escort')return;
  const a=cutterPose(w).yaw;
  w.tracking=Math.cos(a-yaw)>Math.cos(.129);
  if(w.tracking)w.way=Math.min(crossing,w.way+dt);
  if(w.way===crossing){w.stage='arrival';w.elapsed=0;}
}
export const matched=w=>w.chosen>=0&&w.counts[w.chosen]===w.echo;
