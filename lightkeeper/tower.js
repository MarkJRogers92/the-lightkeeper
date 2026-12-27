import { facade, station, officeDetails, stove } from './station.js';
import * as T from 'three/webgpu';
import { atan, normalMap, normalWorld, positionWorld, positionLocal, cameraPosition, texture, uniform, abs, mix, normalize, dot, fwidth, select, smoothstep, vec2, vec3 } from 'three/tsl';
import { solid, rainGlass, oldMetal, seeded, noiseTexture, world } from '../vendor/afterglow/index.js';
import { add, builder, canvasMap, halo, lit, metal, polar, tau, v } from './geometry.js';
import { stair, stairwell } from './stair.js';
import { stoveAt } from './watch.js';

function label(parent,text,w,h,p,angle=0) {
  const map=canvasMap(1024,256,(c,W,H)=>{
    c.fillStyle='#102729'; c.fillRect(0,0,W,H);
    c.strokeStyle=c.fillStyle='#ebcf97';c.lineWidth=6;
    c.strokeRect(13,13,W-26,H-26);
    c.font='bold 107px Georgia'; c.textAlign='center';c.fillText(text,W/2,167,928);
    for(const i of [33,991]) for(const j of [34,222]) {c.beginPath();c.arc(i,j,8,0,tau);c.fill();}
  });
  const mesh=add(parent,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.48,metalness:.27})),...p);
  mesh.rotation.y=angle; return mesh;
}
function paper(parent,w,h,p,flat) {
  const rng=seeded(71);
  const map=canvasMap(1024,768,(c,W,H)=>{
    c.fillStyle='#cebb92';c.fillRect(0,0,W,H);
    for(let i=0;i<19000;i++){
      c.fillStyle=rng()>.5?'#6e45201a':'#ffeecc44';
      c.fillRect(rng()*W,rng()*H,2,1);
    }
    c.strokeStyle='#4b392a';c.lineWidth=3;c.strokeRect(23,23,W-46,H-46);
    c.fillStyle='#422f22';c.font='bold 38px Georgia';
    c.fillText(flat?'LIGHT  REGISTER      •      1912':'HARROW SOUND',54,80);
    if(flat) {
      c.lineWidth=1;c.strokeStyle='#7d452e';c.font='italic 24px Georgia';
      for(let i=0;i<15;i++){
        const y=117+i*42;
        c.fillRect(53,y,916,1);
        if(i%4===0)c.fillText(['26 Oct.     A hard wind off the west.','27 Oct.     Two bells at midnight.','28 Oct.     N. channel clear.','29 Oct.     Same lights again.'][i/4],66,y-6);
        for(let x=80; x<910 && i%4; x+=rng.range(37,125)){
          c.beginPath();c.moveTo(x,y-9);
          for(let j=0;j<40;j++) c.lineTo(x+j*1.6+rng()*5,y-6-rng()**3*18);
          c.stroke();
        }
      }
      c.fillStyle='#452d2188';c.fillRect(506,0,10,H);
    } else {
      for(let i=0;i<10;i++) {
        c.fillStyle='#4a482a4a';c.fillRect(i*101+55,100,1,624);c.fillRect(52,112+i*64,920,1);
      }
      for(const [x,y,r] of [[90,700,274],[954,210,226],[519,478,41],[286,262,32],[315,228,14]]) {
        for(let j=0;j<4;j++){
          c.beginPath();
          for(let k=0;k<=220;k++){
            const a=tau*k/220,l=(r+j*14)*(1+.15*Math.sin(7*a)+.16*Math.sin(3*a)+rng()*.1);
            c.lineTo(x+l*Math.sin(a),y+l*Math.cos(a));
          }
          if(!j){c.fillStyle='#888864';c.fill();}
          c.lineWidth=j===0?3:1;c.stroke();
        }
      }
      c.fillStyle='#5f3729';c.font='italic 24px Georgia';
      c.fillText('The Teeth',200,190);c.fillText('Harrow Lt.',576,499);c.fillText('Deep Water',456,171);
      c.strokeStyle='#963022';c.setLineDash([9,6]);c.lineWidth=4;c.beginPath();c.moveTo(487,100);c.lineTo(662,342);c.lineTo(719,710);c.stroke();
      c.setLineDash([]);c.translate(855,609);
      for(let i=0;i<16;i++){c.rotate(Math.PI/8);c.beginPath();c.moveTo(-8,0);c.lineTo(0,i%4?53:87);c.lineTo(8,0);c.stroke();}
    }
  });
  const sheet=add(parent,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.85})),...p);
  if(flat) sheet.rotation.x=-Math.PI/2;
}
function assign(model,palette) {
  model.traverse(o=>{
    if(!o.isMesh)return;
    const m=palette[o.material.name];
    if(!m) throw new Error('Unknown finish '+o.material.name);
    if(!o.geometry.attributes.uv && m.normalNode) {
      const pos=o.geometry.attributes.position, uv=[];
      for(let i=0;i<pos.count;i++) uv.push(pos.getX(i)+pos.getZ(i)*.5,pos.getY(i)-pos.getZ(i));
      o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    }
    o.material=m;
    o.castShadow=o.receiveShadow=!m.isMeshBasicMaterial&&!m.transparent;
  });
  return model;
}
// Courses that follow the curve of the tower. Flat projections stretched the
// bricks and changed sides along a visible seam. `around` is a whole number of tiles.
function masonry(set,{tint=0xffffff,around,bump=1,gloss=0,leaks=0,soften=0}) {
  const m=new T.MeshStandardNodeMaterial({metalness:0}), p=positionWorld, tile=tau*3.6/around;
  // The angle wraps in the north and its fraction in the south. Use the one that is continuous here.
  const turn=atan(p.x,p.z).div(tau), other=turn.fract();
  const u=select(fwidth(turn).lessThan(fwidth(other).add(1e-5)),turn,other).mul(around);
  const at=vec2(u,p.y.div(tile)), map=texture(set.color,at), surface=texture(set.surface,at);
  const wet=smoothstep(.52,.75,texture(noiseTexture(),vec2(u.mul(tile/2.3),p.y.div(19))).b).mul(world.wet).mul(leaks);
  // Pull hairline cracks back towards the average colour of the plaster around them.
  const paint=mix(map.rgb,texture(set.color,at).level(6).rgb,soften);
  m.colorNode=paint.mul(uniform(new T.Color(tint))).mul(wet.mul(.45).oneMinus());
  m.roughnessNode=surface.g.sub(gloss).sub(wet.mul(.4)).clamp(.08,1);
  m.aoNode=surface.r;
  m.normalNode=normalMap(texture(set.normal,at),vec2(bump));
  return m;
}
function smoothDistance(p) {
  return T.MathUtils.smoothstep(Math.hypot(p.x,p.z),3,12);
}
// An edge-feathered cone of light along +Z, scattered in salt spray.
function shaft({near,far,length,start,color,edge,fall,brightness}) {
  const g=new T.CylinderGeometry(far,near,length,44,1,true);
  g.translate(0,length/2+start,0).rotateX(Math.PI/2);
  const m=new T.MeshBasicNodeMaterial({blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,fog:false});
  const side=abs(dot(normalWorld,normalize(cameraPosition.sub(positionWorld))));
  const spray=texture(noiseTexture(),positionWorld.xz.mul(.03).add(world.time.mul(.019))).b;
  m.colorNode=color;
  // Attenuate near the eye so crossing the beam never reveals a cone clipped by the camera.
  const scatter=smoothstep(.15,3.2,cameraPosition.sub(positionWorld).length())
    .mul(smoothstep(.06,3.48,positionWorld.y));
  m.opacityNode=side.pow(edge).mul(scatter).mul(smoothstep(length+start,0,positionLocal.z).pow(fall)).mul(spray.mul(.58).add(.7)).mul(brightness);
  const body=new T.Mesh(g,m);
  body.renderOrder=4;
  return body;
}
function beam() {
  // A hot core inside a wide, dim sheath, thrown both ways.
  const group=new T.Group();
  for(const [far,edge,color,brightness] of [[8.5,3.2,vec3(1,.68,.35),.095],[3.8,5.5,vec3(1,.84,.54),.28]]) {
    const body=shaft({near:.41,far,length:132,start:.7,color,edge,fall:1.85,brightness});
    const back=body.clone();
    back.rotation.y=Math.PI;
    group.add(body,back);
  }
  return group;
}
// Fine tarnish for brass seen from half a metre away.
function machinedBrass() {
  const m=new T.MeshStandardNodeMaterial({metalness:.88}), p=positionLocal.mul(7.5);
  const grain=texture(noiseTexture(),p.xy).mul(.5).add(texture(noiseTexture(),p.zy).mul(.5));
  const tarnish=smoothstep(.36,.72,grain.r.mul(.6).add(grain.b.mul(.4)));
  m.colorNode=mix(vec3(.72,.44,.15),vec3(.27,.155,.06),tarnish.mul(.75));
  m.roughnessNode=tarnish.mul(.26).add(grain.a.mul(.1)).add(.2);
  return m;
}
export function tower(engine,sets,assets) {
  const {scene}=engine, {put,box,drum,pipe,finish}=builder(scene);
  const iron=oldMetal({color:0x273336,rust:.28}), brass=oldMetal({color:0xdfa85a,rust:.045,shine:.225});
  const enamel=metal(0x174348,.43,.26),walnut=solid(sets.timber,{gloss:.18});
  const white=solid(sets.plaster,{tint:0xfff6df,leaks:.82,bump:1.65,gloss:.1});
  const render=masonry(sets.plaster,{tint:0xfff6df,around:7,leaks:.82,bump:1.2,gloss:.1,soften:.5});
  const lime=masonry(sets.brick,{tint:0xfff1d8,around:8,bump:.51});
  const block=lime.colorNode.r;
  lime.colorNode=masonry(sets.plaster,{tint:0xfff6df,around:7,leaks:.6,soften:.82}).colorNode.mul(block.mul(1.15).add(.56))
    // Rising damp near the floor, lamp soot under the lantern deck.
    .mul(smoothstep(5.8,8.4,positionWorld.y).mul(.3).add(.7)).mul(smoothstep(13,17.5,positionWorld.y).mul(-.36).add(1));
  const stone=solid(sets.paving,{tint:0xa79c8b,gloss:.22,bump:1.35});
  const red=masonry(sets.plaster,{tint:0xbc3927,around:7,bump:1.1,leaks:.86,soften:.4});
  const floor=solid(sets.floorboards,{gloss:.17});
  const amber=lit(0xffb95b,3.2);
  const panel=metal(0x294347,.21,.44);
  const palettes={iron,brass,enamel,walnut,leather:metal(0x713329,.12,.52),paper:metal(0xe9d5ad,0,.67),
    copper:oldMetal({color:0x793528,rust:.18}),seam:metal(0x452018),
    steel:iron,paint:brass,soot:iron,glass:amber};
  const clear=new T.MeshPhysicalMaterial({color:0xb4d8dd,roughness:.095,metalness:.1,transparent:true,opacity:.135,side:T.DoubleSide,depthWrite:false});
  const drops=rainGlass({size:[1.4,2.55],mist:.019,bend:.18,tint:0xe0f1ff});
  const windows=add(scene,new T.Group());
  const crown=add(scene,assign(assets.crown,palettes),0,18,0);
  const rotor=assets.optic.getObjectByName('Carriage'), handle=assets.optic.getObjectByName('Winder');
  const crystal=new T.MeshPhysicalNodeMaterial({color:0x14262a,metalness:.12,roughness:.075,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.15});
  // The steep faces of each stepped prism interrupt the flame. Moving around
  // the drum reveals bands of polished dark glass between the hot reflections.
  const ray=normalize(cameraPosition.sub(positionWorld));
  const facets=abs(dot(normalWorld,ray));
  const heat=uniform(0);
  // Unlit, each ring bends the view and throws its own small upside-down horizon.
  const bent=ray.y.mul(3.4).add(normalWorld.y.mul(1.5)).add(.12);
  const band=(centre,tight)=>bent.sub(centre).mul(tight).pow(2).negate().exp();
  const inverted=vec3(.003,.009,.011).add(vec3(.018,.036,.042).mul(smoothstep(.05,-1.1,bent)))
    .add(vec3(.17,.27,.26).mul(band(0,7.5))).add(vec3(.15,.082,.027).mul(band(.62,6)))
    .add(vec3(.16,.25,.24).mul(facets.oneMinus().pow(4)));
  // Lit, the bullseye belt burns while the rings above and below stay amber.
  const belt=positionWorld.y.sub(19.99).mul(1.55).pow(2).negate().exp();
  crystal.emissiveNode=vec3(.42,.15,.03).add(vec3(2.6,1.35,.45).mul(facets.pow(8).mul(belt).mul(1.25))).mul(heat)
    .add(inverted.mul(facets.mul(.8).add(.2)).mul(heat.mul(-.72).add(1)));
  const flame=lit(0xffe3ac,4);
  const optic=add(scene,assign(assets.optic,{...palettes,crystal,flame}),0,18,0);
  optic.rotation.y=Math.PI/2+.22;
  const signalGlass=lit(0xffdd8d);
  const shutter=add(scene,assign(assets.semaphore,{...palettes,brass:machinedBrass(),glow:signalGlass,silver:metal(0xbcc7d0,.86,.2)}),.84,18,-3.56);
  shutter.rotation.y=Math.PI;
  const leaves=Array.from({length:7},(_,i)=>shutter.getObjectByName('Blade'+i));
  const send=halo(shutter,0xffda81,2.8,0,1.15,.27);
  // Each flash cuts a short way into the rain.
  const signal=add(shutter,shaft({near:.16,far:1.5,length:16,start:.3,color:vec3(1,.8,.45),edge:2.4,fall:1.6,brightness:.55}),0,1.15,0);
  const reflection=add(scene,new T.PointLight(0xffbf6a,0,4,2),.69,19.24,-3.97);
  const beams=add(scene,beam(),0,19.99,0);
  // The mantle throws two opposing beams. Their lower penumbra sweeps the hull and swells.
  const projectors=[-1,1].map(side=>{
    const beam=add(scene,new T.SpotLight(0xffdb9f,0,192,.156,.81,2),0,19.99,0);
    scene.add(beam.target);
    return {beam,side};
  });
  const flash=halo(scene,0xffc469,10,0,19.99,0,.86);
  const faces=[-1,1].map(sign=>halo(beams,0xffd390,3.4,0,0,sign*.9));
  const fire=add(scene,new T.PointLight(0xffb451,27,12,2),0,20.01,0);
  const upper=add(scene,new T.PointLight(0xffad61,10,6,2),-1.94,18.73,.19);
  for(let j=0;j<12;j++){
    // Blender's open +Y bay is north (-Z) in the exported lantern house.
    if(j===6)continue;
    const a=j*tau/12;
    const pane=add(windows,new T.Mesh(new T.PlaneGeometry(1.4,2.55),clear),...polar(2.69,a,19.995));
    pane.rotation.y=a;
    for(const x of [-.355,.355]){
      const p=polar(2.69,a,20.01).add(polar(x,a+Math.PI/2,0));
      box(iron,.024,2.61,.034,p,a);
    }
  }
  // Tapered masonry and a recessed, walk-through south door.
  const R=h=>4-.077*h;
  function wall(y,h,m,gap=0) {
    const g=new T.CylinderGeometry(R(y+h),R(y),h,96,1,true,gap,tau-2*gap);
    put(m,g,v(0,6+y+h/2,0));
    const inner=new T.CylinderGeometry(R(y+h)-.34,R(y)-.34,h,96,1,true,gap,tau-2*gap);
    const idx=inner.index.array;
    for(let i=0;i<idx.length;i+=3) [idx[i],idx[i+2]]=[idx[i+2],idx[i]];
    const normal=inner.attributes.normal;
    for(let i=0;i<normal.count;i++) normal.setXYZ(i,-normal.getX(i),-normal.getY(i),-normal.getZ(i));
    put(lime,inner,v(0,6+y+h/2,0));
  }
  wall(0,.51,stone,.24);wall(.51,2.24,render,.24);wall(2.75,3.1,render);wall(5.85,2.02,red);wall(7.87,4.04,render);
  for(const [y,r,h,m] of [[9.05,3.85,.108,stone],[11.85,3.61,.045,iron],[13.87,3.45,.045,iron],[17.04,3.22,.15,stone],[17.41,3.32,.25,white],[17.63,3.55,.13,iron]]){
    put(m,new T.TorusGeometry(r,h/2,8,96).rotateX(Math.PI/2),v(0,y,0));
  }
  for(let i=0;i<24;i++){
    const a=i*tau/24;
    box(iron,.108,1.45,.145,polar(3.54,a,17.24),a,.81);
    box(iron,.114,.14,1.17,polar(3.59,a,17.73),a);
  }
  for(const x of [-.94,.94]) {
    box(walnut,.24,2.8,.69,v(x,7.4,3.71));
    box(white,.25,2.87,.255,v(x,7.43,4));
    box(panel,.32,.09,.43,v(x,8.74,4));
  }
  box(walnut,2.12,.22,.61,v(0,8.78,3.68));
  box(iron,2.38,.111,.8,v(0,8.94,3.93));
  box(panel,1.67,2.62,.095,v(-1.61,7.32,3.786),-.35);
  for(let i=-3;i<=3;i++) box(walnut,.194,2.45,.03,v(-1.61+i*.205*.939,7.32,3.85+i*.205*.343),-.35);
  box(brass,.119,.34,.084,v(-2.19,7.12,3.676),-.35);
  drum(brass,.06,.06,.084,v(-2.19,7.12,3.733),20);
  for(const y of [6.45,8.23]) box(iron,1.36,.118,.12,v(-1.62,y,3.857),-.35);
  // Painted name panel and entrance lantern.
  label(scene,'H A R R O W   •   1 8 6 1',1.83,.42,v(0,9.4,3.81));
  facade({put,box,pipe},scene,R,{...palettes,white,stone});
  const lantern=assign(assets.lantern,palettes);
  for(const [x,y,z,s] of [[1.17,7.565,4.05,1.38],[-2.362,6.881,.79,1.26],[-1.94,18.01,.19,1.21],[-1.51,6.88,11.32,1.13],[1.51,6.88,11.32,1.13]]){
    const body=add(scene,lantern.clone(),x,y,z);
    body.scale.setScalar(s);
    // The desk lamp shines from beside this one. Its handle threw a great hoop on the wall.
    if(x===-2.362)body.traverse(o=>{o.castShadow=false;});
    halo(scene,0xffae4b,1.65,x,y+.21*s,z+.081,.52);
  }
  box(iron,.38,.075,.68,v(1.16,7.537,3.944));
  add(scene,new T.PointLight(0xffab58,12,8,2),1.22,7.93,4.39);
  // Spiral stair with timber treads, iron stringers and brass handrails.
  drum(floor,3.748,3.748,.075,v(0,5.989,0));
  stairwell({put,box,drum,pipe},{walnut,brass,iron,floor});
  for(let i=0;i<36;i++) {
    const a=(i+.5)*tau/36;
    if(i===0||i===35)continue;
    box(panel,.644,1.02,.081,polar(3.566,a,6.54),a);
    box(enamel,.061,.985,.098,polar(3.541,a,6.54),a);
    box(walnut,.65,.115,.16,polar(3.52,a,6.096),a);
    box(walnut,.656,.099,.141,polar(3.546,a,7.064),a);
  }
  for(let i=0;i<4;i++) {
    const p=stair((i+.41)/4,2.6,1.65);
    add(scene,new T.PointLight(i%2?0x99ccff:0xffbc73,8,5,2),...p);
    drum(brass,.103,.109,.298,p,16);drum(amber,.116,.116,.20,p,16);
    halo(scene,0xffbf72,1.06,...p,.35);
  }
  const office=add(scene,new T.Group());
  office.rotation.y=Math.PI/2;
  add(office,assign(assets.watchdesk,palettes),0,6.038,-2.583);
  paper(office,.613,.40,v(0,6.927,-2.393),true);
  box(walnut,1.99,1.5,.109,v(-3.125,8.53,0),Math.PI/2);
  paper(office,1.86,1.385,v(0,8.53,-3.066),false);

  const lamp=add(scene,new T.PointLight(0xffb057,10,5.7,2),-2.1,7.26,.69);
  if(engine.quality!=='low'){
    lamp.castShadow=true;
    lamp.shadow.mapSize.set(512,512);
    lamp.shadow.camera.near=.064;
    lamp.shadow.camera.far=5.7;
    lamp.shadow.bias=-.002;lamp.shadow.normalBias=.008;
    lamp.shadow.autoUpdate=false;lamp.shadow.needsUpdate=true;
  }
  add(scene,new T.PointLight(0xffc28b,3.4,6,2),-.1,8.74,.44);
  for(let i=0;i<16;i++){
    const t=i/16, a=Math.PI/2+t*tau*2;
    box(iron,.095,.157,1.56,stair(t,2.08,-.042),a);
    // The lowest struts would end in the wainscot, and the fourth would run through the wall chart.
    const anchor=stair(t,R(t*12)-.29,-.72);
    if(i!==4&&anchor.y>7.25){
      pipe(iron,[stair(t,2.12,-.08),stair(t,2.83,-.64),anchor],.042,6,6);
      box(iron,.18,.22,.06,stair(t,R(t*12)-.31,-.72),a);
    }
    box(brass,.153,.087,.088,stair(t,2.56,-.035),a);
  }
  const chain=v(0,14,0);
  drum(iron,.016,.016,10,chain,10);
  drum(enamel,.11,.35,.24,v(0,8.95,0));
  drum(metal(0xede1c4,0,.65),.105,.343,.24,v(0,8.945,0));
  drum(amber,.12,.105,.18,v(0,8.766,0));
  halo(scene,0xffb453,1.72,0,8.72,0,.35);
  for(const [x,z,s] of [[-.81,-2.76,.93],[-1.47,-2.48,.7],[-.21,-2.91,.86]]){
    add(scene,assign(assets.barrel.clone(),{...palettes,oak:walnut}),x,6.03,z).scale.setScalar(s);
  }
  const build={put,box,drum,pipe};
  const swing=station(build,scene,assets,assign,palettes,stone,lantern,label);
  officeDetails(build,palettes);
  stove(build,palettes);
  // Short enough to stay inside the wall.
  const ember=add(scene,new T.PointLight(0xff7a30,3,1.9,2),...polar(2.42,stoveAt,6.55));
  finish();
  let phase=1.1, bellAge=10;
  return {rotor,handle,crown,optic,ring(){bellAge=0;},update(dt,t,on,turns,blink,aim=0,focus=null) {
    swing(bellAge+=dt);
    const eye=engine.camera.position;
    const wet=engine.quality!=='low'&&eye.y>17&&Math.hypot(eye.x,eye.z)<2.76;
    if(wet){drops.amount.value=.62*world.rain.value;drops.update(dt);}
    for(const pane of windows.children)pane.material=wet?drops.material:clear;
    lamp.intensity=4.6+.44*Math.sin(t*7)+.24*Math.sin(t*17);
    ember.intensity=2.8+.5*Math.sin(t*5.3)+.3*Math.sin(t*12.7);
    upper.intensity=on?7:4.6;
    if(focus){
      // The keeper can release the governor and train the light by hand.
      phase=Math.PI-focus.yaw;
    }else if(on) phase+=dt*.49;
    const angle=focus?focus.pitch:0;
    beams.rotation.order='YXZ';
    beams.rotation.x=-angle;
    rotor.rotation.y=phase-optic.rotation.y;
    beams.rotation.y=phase;
    for(const blade of leaves)blade.rotation.x=T.MathUtils.damp(blade.rotation.x,blink?0:1.26,32,dt);
    shutter.rotation.y=Math.PI-aim;
    signalGlass.color.setScalar(blink?15:.13);
    reflection.intensity=blink?16:0;
    send.visible=signal.visible=blink;
    handle.rotation.z=-turns*tau*3;
    for(const {beam,side} of projectors){
      const x=side*Math.sin(phase),z=side*Math.cos(phase);
      beam.position.set(x*1.16,19.99,z*1.16);
      beam.target.position.set(108*x,focus ? 19.99+side*108*Math.tan(angle) : 12,108*z);
      beam.intensity=on?(focus?4400:12800):0;
    }
    beams.visible=on; flash.visible=on;
    const hot=on?1:0;
    heat.value=hot;
    fire.intensity=hot*12;
    flash.material.opacity=.46*hot*smoothDistance(engine.camera.position);
    for(const f of faces) f.material.opacity=hot*(.14+.44*smoothDistance(eye));
    flame.color.setRGB(8*hot,4*hot,hot);
  }};
}
