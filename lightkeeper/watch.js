import { opening, landing, outer, inner } from './stair.js';
// Rules use metres, seconds and compass bearings. North is world -Z.
export const calls = [
  {code:'.-.', bearing: 18}, {code:'-..',bearing:-23}, {code:'..-',bearing:29}, {code:'.--',bearing:-14}
];
export function beginNight(seed=Math.random()) {
  return {number:1,stage:'book',turns:0,cycle:0,seen:0,elapsed:0,reply:'',answered:false,course:null,
    call:calls[Math.floor(seed*calls.length)],lit:false,mistakes:0};
}
export const symbols = code=>Array.from(code,x=>x==='.'?'●':'━').join('  ');
export const dial = time=>.5-.5*Math.cos(time*2.55);
export function kindle(w) {
  if(w.stage!=='kindle') return false;
  if(Math.abs(dial(w.cycle)-.5)>.19) {w.mistakes++;return false;}
  w.lit=true;
  w.stage='scan';
  return true;
}
export function pulse(code, seconds) {
  let s=seconds%5.8;
  for(let i=0;i<code.length;i++) {
    const d=code[i]==='.'?.29:.86;
    if(s<d) return i;
    s-=d+.45;
    if(s<0) break;
  }
  return -1;
}
export function answer(w,symbol) {
  if(w.stage!=='reply'||!['.','-'].includes(symbol))return;
  w.reply+=symbol;
  if(w.reply.length===w.call.code.length) {
    if(w.reply===w.call.code) {w.stage='course';w.answered=true;return true;}
    w.reply='';w.mistakes++;return false;
  }
}
export function direct(w,side) {
  if(!w.answered||w.stage!=='course'||!['east','west'].includes(side))return;
  w.course=side;w.stage='passage';w.elapsed=0;
}
export const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
// Angle of the stove from the south door.
export const stoveAt=.82;
export function allowed(x,z,top) {
  const r=Math.hypot(x,z);
  if(top) {
    if(r<1.09||r>3.86||Math.hypot(x-.84,z+3.56)<.41)return false;
    const a=Math.atan2(x,z);
    const wall=r*Math.cos(a-Math.round(a*6/Math.PI)*Math.PI/6);
    if(wall>2.43&&wall<2.94&&!(z<0&&Math.abs(x)<.47)) return false;
    if(a>opening-.105&&a<landing+.105&&r>inner-.18&&r<outer+.18) return false;
    if(Math.hypot(x+1.94,z-.19)<.36)return false;
    return true;
  }
  if(r>10.96)return false;
  if(x<-6.64&&x>-8.88&&Math.abs(z-4.61)<1.33)return false;
  if(x<-6.54&&x>-7.34&&Math.abs(Math.abs(z-4.61)-1.32)<.35)return false;
  if(r>10.33&&(x<-.46*r||z<0&&x<.57*r))return false;
  if(r>=3.28&&r<=4.3)return z>0&&Math.abs(x)<.58;
  if(r>4.3) return !(z>5.13&&Math.abs(Math.abs(x)-1.51)<.29);
  if(Math.hypot(x-2.95*Math.sin(stoveAt),z-2.95*Math.cos(stoveAt))<.6)return false;
  if(x<-1.83&&Math.abs(z)<1.35)return false;
  if(x>=.38&&z<.41&&r>1.03&&r<2.88)return false;
  if(z<-2.04&&x<.26&&x>-1.93) return false;
  return true;
}

export function returnTask(upstairs,outside){
  if(!upstairs)return outside?'Enter the lighthouse':'Sign the register downstairs';
  return outside?'Go back through the north doorway':'Descend the spiral stair';
}
