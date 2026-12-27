import * as T from 'three/webgpu';
import { mix, positionLocal, smoothstep, texture, vec3 } from 'three/tsl';
import { add, canvasMap, halo, lit, metal, polar, tau, v } from './geometry.js';
import { stoveAt } from './watch.js';
import { seeded, oldMetal, noiseTexture } from '../vendor/afterglow/index.js';

// A lintel, brick voussoirs and deep reveals for each cut-stone window.
export function facade({box,pipe,put},scene,R,{iron,brass,white,stone,walnut,copper}){
  const panes=[lit(0xffb868,1.31),lit(0xffdfa1,2.12),lit(0xffaa65,.79)];
  const rng=seeded(87);
  for(const [y,a] of [[10.65,.12],[12.86,1.87],[15.22,-.41],[10.8,3.52],[15.15,3.01],[13.05,-1.42],[9.95,-1.16]]){
    const p=(x,h,d)=>polar(R(y+h-6)+d,a,y+h).add(polar(x,a+tau/4,0));
    box(iron,.88,1.22,.175,p(0,-.19,.019),a,-.077);
    for(const s of [-1,1]){
      for(let i=0;i<3;i++){
        const h=i*.389-.58;
        box(i===1?stone:white,.159,.378,.25,p(.463*s,h,.02),a,-.077);
        box(rng.pick(panes),.32,.345,.035,p(.179*s,h,.117),a,-.077);
      }
      box(walnut,.066,1.2,.125,p(.366*s,-.19,.1),a,-.077);
    }
    const crown=p(0,.405,.121);
    put(panes[0],new T.CircleGeometry(.374,28,0,Math.PI),crown,a,-.077);
    for(let i=0;i<9;i++){
      const b=(i+.5)*Math.PI/9;
      box(i===4?white:stone,.18,i===4?.233:.166,.266,p(.452*Math.cos(b),.405+.452*Math.sin(b),.027),a,-.077, b-Math.PI/2);
      if(i%2)pipe(iron,[crown,p(.38*Math.cos(b),.405+.38*Math.sin(b),.164)],.017,6,2);
    }
    pipe(iron,Array.from({length:25},(_,i)=>p(.37*Math.cos(i*Math.PI/24),.405+.37*Math.sin(i*Math.PI/24),.151)),.036,8,28);
    for(const h of [-.39,0,.39])box(iron,.742,.041,.086,p(0,h,.142),a,-.077);
    box(iron,.043,1.56,.088,p(0,0,.143),a,-.077);
    box(white,1.196,.111,.46,p(0,-.825,.066),a);
    box(stone,1.061,.128,.29,p(0,-.932,.04),a);
    halo(scene,0xffb568,3.45,...p(0,0,.345),.27);
  }
  // Drainpipes and cleats, following the batter of the tower.
  for(const a of [-.84,1.19,3.88]){
    const p=(y,d)=>polar(R(y-6)+d,a,y);
    pipe(copper,[p(6.18,.48),p(6.38,.132),p(6.72,.094),p(16.91,.094),p(17.37,.396),p(17.81,.49)],.067,12,56);
    for(let y=6.78;y<17;y+=1.52){
      box(iron,.264,.094,.128,p(y,.048),a);
      pipe(brass,[p(y-.035,.094),p(y+.035,.094)],.079,12,2);
    }
  }
  for(let j=0;j<48;j++){
    const a=(j+.5)*tau/48;
    if(Math.abs(Math.sin(a/2))<.13)continue;
    for(let i=0;i<2;i++)box(stone,.513,.246,.142,polar(3.99-i*.021,a+i*.047,6.129+i*.254),a+i*.047);
  }
}

// Sea-green verdigris over dark bronze, rubbed bright around the lip.
function patinatedBronze(){
  const m=new T.MeshStandardNodeMaterial(), p=positionLocal.mul(.9);
  const wear=texture(noiseTexture(),p.xy).mul(.5).add(texture(noiseTexture(),p.zy).mul(.5));
  const fine=texture(noiseTexture(),positionLocal.xy.mul(3.7)).mul(.5).add(texture(noiseTexture(),positionLocal.zy.mul(3.7)).mul(.5));
  const green=smoothstep(.3,.62,wear.r.mul(.62).add(fine.b.mul(.38)));
  const lip=smoothstep(-.74,-.9,positionLocal.y).mul(smoothstep(.3,.66,fine.r)).mul(.75);
  const tone=hex=>vec3(...new T.Color(hex).toArray());
  m.colorNode=mix(mix(tone(0x1d1b16),tone(0x4f8773),green.mul(.88).add(.06)),tone(0xb58b4c),lip);
  m.metalnessNode=mix(green.mul(-.4).add(.7),.9,lip);
  m.roughnessNode=mix(green.mul(.24).add(.38),.3,lip).add(fine.g.mul(.1));
  return m;
}
export function station(build,scene,assets,assign,palette,stone,lantern,label){
  const {box,pipe,drum,put}=build, {iron,walnut,brass}=palette;
  const rope=metal(0xb1976b,.025,.91);
  const bronze=patinatedBronze();
  const bell=add(scene,assign(assets.fogbell,{...palette,rope,bronze}),-7.74,6.064,4.61);
  bell.rotation.y=Math.PI/2;
  const yoke=bell.getObjectByName('Yoke'),clapper=bell.getObjectByName('Clapper');
  // Slate approach and plinth, laid just under the round apron where they meet. Keep the gate open between the entry and the first rope post.
  for(let i=0;i<10;i++){
    box(stone,.766,.157,1.41,v(-.62-i*.79,5.918,4.61),0);
  }
  box(stone,2.51,.19,3.03,v(-7.76,5.968,4.61));
  label(scene,'F O G    •    1 8 7 3',1.12,.172,v(-7.573,8.758,4.61),Math.PI/2);
  for(const z of [3.29,5.93]){
    drum(walnut,.123,.142,.984,v(-6.94,6.51,z),12);
    drum(iron,.143,.14,.072,v(-6.94,6.962,z),16);
    add(scene,lantern.clone(),-6.94,6.993,z).scale.setScalar(1.31);
    halo(scene,0xffb450,2.76,-6.81,7.26,z,.72);
  }
  add(scene,new T.PointLight(0xffbc76,14,6.4,2),-6.17,8.02,5.83);
  // A low boundary of chained moorings on the exposed edge.
  for(let i=0;i<21;i++){
    const a=-.476-i*.155;
    const p=(b,h)=>polar(10.635,b,h);
    drum(iron,.078,.146,.872,p(a,6.344),10);
    for(const h of [6.124,6.765])drum(brass,.108,.103,.05,p(a,h),12);
    if(i)pipe(iron,[p(a,6.69),p(a+.0775,6.42),p(a+.155,6.69)],.019,6,9);
  }
  // Tightly laid hemp, then a flyaway end. Red cork life rings lashed to the rail.
  function coil(x,y,z,size){
    const points=Array.from({length:146},(_,i)=>{
      const a=tau*i/16,r=size*(.122+.00212*i);
      return v(x+r*Math.cos(a),y+i*.00017,z+r*.84*Math.sin(a));
    });
    points.push(v(x+.43,y,z+.16),v(x+.51,y,z-.04),v(x+.76,y,z-.12));
    pipe(rope,points,.016*size,6,221);
  }
  coil(-5.77,6.006,5.81,1.29);
  coil(2.135,6.018,4.29,1);
  for(const [p,a] of [[v(2.06,7.278,3.467),.533],[v(-1.56,18.868,-3.55),.416]]){
    for(let i=0;i<4;i++){
      put(palette.leather,new T.TorusGeometry(.354,.079,12,16,1.565).rotateZ(i*tau/4),p,a);
      put(rope,new T.TorusGeometry(.354,.082,10,6,.228).rotateZ(i*tau/4-.114),p,a);
    }
    put(rope,new T.TorusGeometry(.463,.013,6,48),p,a);
    for(let i=0;i<4;i++)box(rope,.094,.055,.037,p.clone().add(polar(.434*Math.cos(i*tau/4),a+tau/4,.434*Math.sin(i*tau/4))),a,0,i*tau/4);
  }
  // The speaking trumpet, with its flared mouth pointed back at the operator.
  pipe(brass,[v(1.289,18,-3.42),v(1.289,19.19,-3.42),v(1.283,19.29,-3.387),v(1.22,19.333,-3.246)],.034,12,24);
  const mouth=v(1.22,19.333,-3.246);
  const horn=new T.LatheGeometry([[.032,0],[.044,.071],[.056,.096],[.112,.156],[.123,.166],[.122,.179],[.106,.174],[.037,.109],[.028,.02]].map(([x,y])=>new T.Vector2(x,y)),32);
  put(brass,horn,mouth,-.57,1.15);
  put(iron,new T.CircleGeometry(.04,24),mouth.clone().add(v(-.043,.037,.071)),-.57,-.421);
  return t=>{
    yoke.rotation.x=Math.sin(t*4.3)*Math.exp(-t*1.48)*.54;
    clapper.rotation.x=-Math.sin(t*6.3)*Math.exp(-t*1.67)*.47;
  };
}

// A pot-bellied stove in the corner by the door, its flue turned out through the wall.
export function stove({put,box,drum,pipe},{brass}){
  const iron=metal(0x1b1f20,.55,.5);
  const at=(r,y,side=0)=>polar(r,stoveAt,y).add(polar(side,stoveAt+tau/4,0)), c=2.95;
  const profile=[[.17,0],[.2,.04],[.19,.1],[.255,.24],[.275,.36],[.245,.5],[.18,.6],[.215,.63],[.215,.665],[0,.68]];
  put(iron,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),32),at(c,6.2));
  for(let i=0;i<3;i++){
    const a=stoveAt+i*tau/3;
    pipe(iron,[at(c,6.26).add(polar(.15,a,0)),at(c,6.16).add(polar(.24,a,0)),at(c,6.03).add(polar(.27,a,0))],.024,8,8);
  }
  box(iron,.23,.2,.05,at(c-.262,6.53),stoveAt);
  const coals=lit(0xff6420,2.6);
  for(let i=0;i<3;i++)box(coals,.15,.017,.012,at(c-.29,6.485+i*.045),stoveAt);
  drum(brass,.014,.014,.05,at(c-.29,6.6,.07),10);
  pipe(iron,[at(c,6.86),at(c,8.4),at(c,8.78),at(c+.1,8.95),at(c+.28,9),at(3.5,9)],.062,14,40);
  for(const y of [6.9,7.8])drum(iron,.075,.075,.04,at(c,y),20);
}
export function officeDetails({box,put,pipe,drum},{iron,walnut,brass,paper,leather,enamel}){
  const dial=canvasMap(512,512,c=>{
    c.fillStyle='#ead5a2';c.fillRect(0,0,512,512);c.translate(256,256);c.textAlign='center';
    c.fillStyle=c.strokeStyle='#352616';
    for(let i=0;i<121;i++){
      c.save();c.rotate(-2.26+i*4.52/120);
      c.fillRect(-1.3,-236,2.6,i%5?14:32);
      if(i%10===0){c.font='24px Georgia';c.fillText(String(25+i/20),0,-177);}
      c.restore();
    }
    c.font='bold 26px Georgia';c.fillText('STORM      FAIR',0,-91);
    c.font='italic 30px Georgia';c.fillText('Harrow Lt.',0,97);
    for(let r of [242,161,44]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke();}
    c.rotate(-1.45);c.fillRect(-4,-219,8,295);c.beginPath();c.arc(0,0,19,0,tau);c.fill();
  });
  const a=2.13, at=(r,h)=>polar(r,-a,h), rot=Math.PI-a;
  for(const [m,r,d,h] of [[walnut,.356,3.52,.19],[brass,.3,3.38,.111],[iron,.276,3.325,.031]]){
    put(m,new T.CylinderGeometry(r,r,h,56),at(d,7.711),rot,Math.PI/2);
  }
  put(new T.MeshStandardMaterial({map:dial,roughness:.52}),new T.CircleGeometry(.26,64),at(3.305,7.711),rot);
  const rng=seeded(251);
  for(const [x,y,z,s] of [[-2.287,6.885,-.81,.74],[-2.292,6.885,.523,.52],[-2.265,6.054,1.57,1.32]]){
    for(let i=0;i<5;i++){
      const yaw=rng.range(-.19,.19);
      const pos=v(x,y+i*.061*s,z);
      for(const d of [-1,1])box(i%3?leather:enamel,.226*s,.009*s,.312*s,pos.clone().add(v(0,(.032+d*.026)*s,0)),yaw);
      box(paper,.215*s,.051*s,.295*s,pos.clone().add(v(0,.03*s,0)),yaw);
    }
  }
  const p=v(-2.188,6.883,.363);
  drum(enamel,.058,.051,.132,p.clone().add(v(0,.066,0)),24);
  drum(brass,.061,.061,.008,p.clone().add(v(0,.134,0)),24);
  drum(iron,.054,.054,.007,p.clone().add(v(0,.136,0)),24);
  pipe(enamel,[v(-2.144,6.996,.344),v(-2.091,6.98,.344),v(-2.093,6.927,.344),v(-2.144,6.919,.344)],.009,7,12);
}
