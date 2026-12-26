import { ExtrudeGeometry, Shape } from 'three/webgpu';
import { polar, tau, v } from './geometry.js';

export const steps=64, turns=2, stride=tau*turns/steps, rise=12/steps;
export const landing=Math.PI/2;
// Clear fourteen treads (2.625 metres) below the landing, including the
// underside of the deck and space for a head in front of the eye point.
export const opening=landing-14*stride;
export const inner=1.26, outer=2.56;

export function stair(t, r=1.91, offset=0) {
  return polar(r,landing+tau*turns*t,6+12*t+offset);
}

function sector(r0,r1,a,b,depth,n) {
  const shape=new Shape();
  shape.moveTo(r0*Math.sin(a),r0*Math.cos(a));
  for(let i=0;i<=n;i++){
    const u=a+(b-a)*i/n;
    shape.lineTo(r1*Math.sin(u),r1*Math.cos(u));
  }
  for(let i=n;i>=0;i--){
    const u=a+(b-a)*i/n;
    shape.lineTo(r0*Math.sin(u),r0*Math.cos(u));
  }
  return new ExtrudeGeometry(shape,{depth,bevelEnabled:false}).rotateX(Math.PI/2);
}

export function stairwell(build,{walnut,brass,iron,floor}) {
  const {put,box,drum,pipe}=build;
  const centre=(inner+outer)/2;
  for(let i=0;i<steps;i++){
    const t=i/steps,a=landing+i*stride,y=6+(i+1)*rise;
    put(walnut,sector(inner,outer,a,a+stride,.092,3),v(0,y,0));
    box(iron,.032,rise-.016,outer-inner,polar(centre,a,y-rise/2-.012),a);
    box(brass,.04,.026,outer-inner,polar(centre,a,y-.011),a);
    if(i%2===0) for(const r of [inner+.04,outer-.04]){
      drum(iron,.021,.026,.94,stair(t,r,.64),10);
      drum(brass,.043,.042,.109,stair(t,r,.226),12);
    }
  }
  for(const r of [inner+.04,outer-.04]) {
    const curve=h=>Array.from({length:129},(_,i)=>stair(i/128,r,h));
    pipe(brass,curve(1.087),.043,8);
    pipe(iron,curve(-.042),.081,8);
    pipe(iron,curve(.692),.016,6);
  }
  // A continuous floor outside the cutout, with a framed edge and a guard
  // on the blind end. The last wedge finishes flush with the floor.
  drum(floor,inner,inner,.19,v(0,17.905,0),96);
  put(floor,sector(inner-.004,2.716,landing,opening+tau,.15,68),v(0,18,0));
  box(iron,.07,.17,outer-inner,polar(centre,opening,17.915),opening);
  box(brass,.085,.04,outer-inner,polar(centre,landing,17.982),landing);
  const edge=Array.from({length:25},(_,i)=>polar(inner,landing-i*(landing-opening)/24,18));
  edge.push(polar(outer,opening,18));
  for(const [h,m,r] of [[.058,iron,.039],[.61,iron,.021],[1.087,brass,.043]]){
    const pts=edge.map(p=>p.clone().add(v(0,h,0)));
    pipe(m,pts.slice(0,-1),r,8,48);
    pipe(m,pts.slice(-2),r,8,2);
  }
  for(const i of [0,4,8,12,16,20,24,25]){
    const p=edge[i];
    drum(iron,.023,.032,1.09,v(p.x,18.54,p.z),12);
    drum(brass,.054,.062,.09,v(p.x,18.048,p.z),12);
    if(i===0||i>=24)drum(brass,.054,.068,.11,v(p.x,19.085,p.z),16);
  }
  drum(iron,.029,.034,1.09,polar(outer-.04,landing,18.54),12);
}
