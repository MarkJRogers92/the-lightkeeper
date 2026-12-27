import * as T from 'three/webgpu';
import { addCoast } from './basalt.js';
import { Fn, step, abs, cameraPosition, dot, fog, normalWorld, normalWorldGeometry, texture, smoothstep, mix, max, vec2, vec3, length, positionWorld, sin, uniform } from 'three/tsl';
import { hash12, createGrass, makeWaves, createOcean, createRain, createStorm, hdrFromCanvas, noiseTexture, seeded, world, solid } from '../vendor/afterglow/index.js';
import { builder, add, cable, polar, tau, v, metal } from './geometry.js';

// Cloud sheets projected at two heights. The lower, torn edge travels faster.
// Moving curtains seen through breaks in the cloud deck. Sample along a
// horizontal arc so the fine rays keep their shape as the eye turns.
function polarLights(d,up) {
  const t=world.time.mul(.064);
  const x=d.x.div(d.z.abs().add(.49)).mul(1.48);
  const arc=sin(x.mul(3.2).sub(t)).mul(.061).add(sin(x.mul(5.1).add(t)).mul(.029))
    .add(sin(x.mul(13.8).sub(t.mul(.63))).mul(.018)).add(.177);
  const h=up.sub(arc);
  const col=x.add(up.mul(x).mul(.35)).add(sin(x.mul(7).add(t)).mul(.066));
  const folds=texture(noiseTexture(),vec2(col.mul(.81),t.mul(.14).add(up.mul(.28)))).a;
  const rays=texture(noiseTexture(),vec2(col.mul(4.03).sub(t.mul(.1)),up.mul(.11))).a;
  const broad=texture(noiseTexture(),vec2(col.mul(.74),t.mul(.16).add(up.mul(.42)))).r;
  const finger=folds.mul(.28).add(rays.mul(.12)).add(broad.mul(.6));
  const low=smoothstep(-.045,.045,h).mul(h.max(0).mul(-8.3).exp());
  const high=smoothstep(-.01,.13,h).mul(h.max(0).mul(-5.8).exp());
  // A faint scatter below the arc joins the curtains to the mist.
  const under=vec3(.02,.16,.13).mul(smoothstep(-.01,.18,up)).mul(smoothstep(.34,.05,up)).mul(finger.pow(1.2));
  return vec3(.055,.82,.515).mul(low).add(vec3(.25,.183,.585).mul(high))
    .mul(finger.pow(1.92)).add(under).mul(smoothstep(-.49,.5,d.z.negate()));
}

const moonDir=v(-.78,.235,-1).normalize();
const moonDistance=d=>length(d.sub(vec3(...moonDir)));
const sunsetAt=(d,dusk)=>d.sub(vec3(.4,.015,-.92)).length().mul(-1.8).exp().mul(max(d.y,0).mul(-9).exp()).mul(dusk);
const nightTint=dusk=>mix(vec3(.084,.148,.22),vec3(1),dusk);
// Light scattered along the horizon in a given direction. The sky, the mist and
// the distance fog share it, so the sea dissolves instead of ending at a line.
const horizonLight=(dusk,second)=>d=>{
  const glow=vec3(.145,.264,.325).add(vec3(1.36,.44,.16).mul(sunsetAt(d,dusk))).mul(.82).mul(nightTint(dusk));
  const moon=vec3(.51,.72,.91).mul(moonDistance(d).mul(-4.6).exp()).mul(mix(nightTint(dusk).mul(.3),vec3(.075),second));
  return mix(glow,vec3(.036,.104,.116),second).add(moon);
};
const fromEye=()=>positionWorld.sub(cameraPosition);

function sky(scene,second,dusk,air) {
  scene.backgroundNode=Fn(()=>{
    const d=normalWorldGeometry.normalize(), up=max(d.y,0), t=world.time.mul(.0027);
    const xz=d.xz.div(up.add(.135)), at=xz.mul(.12).add(vec2(t,t.mul(.22)));
    const noise=(p)=>texture(noiseTexture(),p).r;
    const billow=noise(at.mul(.65)).mul(.47).add(noise(at.mul(1.52)).mul(.27)).add(noise(at.mul(3.7).sub(t)).mul(.17)).add(noise(at.mul(9)).mul(.075)).add(noise(at.mul(27)).mul(.042));
    const wisps=noise(at.mul(2.2).add(t.mul(2))).mul(.66).add(noise(at.mul(6.8)).mul(.34));
    const r=moonDistance(d);
    const haze=r.mul(-4.6).exp(), disk=smoothstep(.041,.0395,r);
    const hole=haze.mul(.134).add(.006);
    const cover=smoothstep(.30,.68,billow.sub(hole).sub(second.mul(.188)));
    const dust=texture(noiseTexture(),d.xy.mul(11.9));
    const maria=smoothstep(.21,.76,dust.r.mul(.64).add(dust.b.mul(.36)));
    const lunar=vec3(1.92,2.08,2.1).mul(disk).mul(maria.mul(.93).add(.26))
      .mul(smoothstep(.043,.022,r).mul(.6).add(.4));
    const grid=d.xz.div(up.add(.395)).mul(151), seed=hash12(grid.floor());
    const stars=smoothstep(.15,.015,grid.fract().sub(.5).length()).mul(smoothstep(.967,1,seed)).mul(smoothstep(.06,.35,up));
    const rim=smoothstep(.32,.49,billow).mul(smoothstep(.63,.43,billow));
    const sunset=sunsetAt(d,dusk);
    const horizon=vec3(.145,.264,.325).add(vec3(1.36,.44,.16).mul(sunset));
    const sky=mix(horizon,vec3(.016,.057,.115),smoothstep(0,.52,up).pow(.62)).mul(second.mul(-.73).add(1))
      .add(vec3(.51,.72,.91).mul(haze)).add(lunar).add(r.mul(-19).exp().mul(vec3(.146,.213,.262)));
    const cloud=mix(vec3(.014,.028,.048),vec3(.161,.218,.253),billow.oneMinus().pow(2))
      .add(vec3(.16,.23,.29).mul(rim).mul(haze.add(.13))).add(vec3(.34,.138,.075).mul(sunset));
    const storm=mix(sky,cloud,cover).mul(smoothstep(.35,.79,wisps).mul(-.42).add(1));
    const night=nightTint(dusk);
    const clear=cover.oneMinus().mul(wisps.mul(-.62).add(1));
    const lights=polarLights(d,up).mul(second).add(stars.mul(vec3(.85,.954,1)).mul(dusk.oneMinus())).mul(clear);
    return mix(air(d),storm.mul(night).add(lights),smoothstep(-.004,.128,d.y)).add(vec3(.6,.73,1).mul(world.flash).mul(billow));
  })();
  const canvas=document.createElement('canvas'); canvas.width=512;canvas.height=256;
  const ctx=canvas.getContext('2d'), g=ctx.createLinearGradient(0,0,0,256);
  for(const [s,c] of [[0,'#162d46'],[.32,'#405b73'],[.48,'#95b2c7'],[.51,'#607e8b'],[.68,'#192636'],[1,'#080f17']]) g.addColorStop(s,c);
  ctx.fillStyle=g;ctx.fillRect(0,0,512,256);
  for(const [x,c] of [[64,'#dcefff'],[306,'#ffb46a']]) {
    const glow=ctx.createRadialGradient(x,109,2,x,109,36);
    glow.addColorStop(0,c);glow.addColorStop(1,'transparent');ctx.fillStyle=glow;ctx.fillRect(x-36,73,72,72);
  }
  scene.environment=hdrFromCanvas(canvas,{boost:11});
  scene.environmentIntensity=.65;
}
// Layered sea fret stays below the lantern room, with a clear channel near the tower.
function fogBanks(scene,second,air) {
  const mat=new T.MeshBasicNodeMaterial({transparent:true,side:T.BackSide,depthWrite:false,fog:false});
  const p=positionWorld, drift=world.time.mul(.006);
  const q=vec2(p.x.add(p.z.mul(.67)).mul(.018).sub(drift),p.y.mul(.034).add(p.z.mul(.007)));
  const wisps=texture(noiseTexture(),q).r.mul(.72).add(texture(noiseTexture(),q.mul(2.95).add(drift)).b.mul(.28));
  const threshold=p.y.add(wisps.mul(8)).sub(4);
  mat.opacityNode=smoothstep(13,-1,threshold).mul(smoothstep(-1,4.4,p.y)).mul(wisps).mul(second.mul(.66).add(.28));
  // On the second night the mist is paler than the sky behind it.
  mat.colorNode=mix(air(fromEye().normalize()).mul(1.08),vec3(.135,.232,.25),second.mul(.86));
  for(const r of [73,101,138,210]){
    const bank=add(scene,new T.Mesh(new T.CylinderGeometry(r,r,22,72,1,true),mat),0,7,0);
    bank.renderOrder=1;
  }
}
function coast(scene,sets,sea) {
  const rng=seeded(734), {put,box,drum,pipe,finish}=builder(scene);
  const ground=solid(sets.paving,{tile:3.5,bump:1.2,gloss:.41});
  const turf=solid(sets.plaster,{tint:0x5e6145,tile:1.6,bump:3});
  drum(turf,11.38,12,6.2,v(0,2.88,0),84);
  // The straight path tucks under the round apron, inside a low curb left open for both paths.
  drum(ground,5.56,5.65,.172,v(0,5.92,0),72);
  box(ground,2.65,.15,6.7,v(0,5.918,8.35));
  const dressed=solid(sets.paving,{tint:0xa79c8b,tile:1.4,gloss:.22,bump:1.35});
  box(dressed,1.6,.07,.34,v(0,6.008,3.72));
  const curbs=66,from=.255,span=(tau-.81-from)/curbs;
  const shingle=seeded(219);
  for(let i=0;i<curbs;i++){
    const a=from+(i+.5)*span;
    box(dressed,span*5.6-.014,.17,.19,polar(5.6,a,5.963+shingle.range(-.008,.004)),a);
    if(i%2){
      const s=shingle.range(.05,.115);
      put(dressed,new T.IcosahedronGeometry(s,0).scale(1.3,.62,1),polar(5.76+shingle.range(-.03,.16),a+shingle.range(-.03,.03),5.99),shingle.range(0,tau));
    }
  }
  // Two broken shorelines, with cliff faces in the foreground and softer inland ridges.
  // Integral frequencies keep the profile continuous across the north/south seam.
  for(let layer=0;layer<2;layer++){
    const verts=[],indices=[],n=1536;
    const face=layer ? [[-26,-.2],[-6,.74],[0,1],[14,.84],[48,-.1]] :
                        [[-13,-.2],[-6,.22],[-3,.78],[0,1],[18,.75],[32,-.1]];
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=a+layer*.89;
      const radius=164+layer*112+24*Math.sin(b*6)+17*Math.sin(b*10);
      const slope=.5+.3*Math.sin(4*b-.6)+.2*Math.sin(9*b+1.3);
      const ridge=.18*Math.sin(17*b)+.08*Math.cos(44*b)+.018*Math.sin(99*b)+.008*Math.cos(173*b);
      // Open sea to the north, so the ship's rigging stands against clear mist.
      const gap=T.MathUtils.smoothstep(-Math.cos(a),.66,.9);
      const h=Math.max(-6,(slope+ridge-.43)*(layer?43:32)*(1-gap)-6*gap+rng.range(-.65,.65));
      for(let j=0;j<face.length;j++){
        const [offset,f]=face[j], r=radius+offset+1.32*Math.sin(i*.61+j*.54)+rng.range(-.52,.52);
        const y=f<0?-5:h*f+rng.range(-.42,.42);
        verts.push(Math.sin(a)*r,y,Math.cos(a)*r);
        if(!j)continue;
        const k=i*face.length+j,l=((i+1)%n)*face.length+j;
        indices.push(k-1,k,l-1,l-1,k,l);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    g.setIndex(indices);g.computeVertexNormals();
    scene.add(new T.Mesh(g,new T.MeshStandardMaterial({color:layer?0x46545a:0x354445,roughness:.93})));
  }
  const wood=solid(sets.timber,{gloss:.17}), brass=metal(0x806744), hemp=metal(0x84704f,0,.93);
  for(const side of [-1,1]) {
    for(let i=0;i<5;i++){
      const x=side*1.51,z=5.4+1.48*i;
      drum(wood,.082,.103,.92,v(x,6.41,z),10);
      drum(brass,.091,.094,.068,v(x,6.84,z),10);
      if(i) cable(pipe,hemp,v(x,6.74,z-1.48),v(x,6.74,z),.2);
    }
  }
  // Wind-combed marram grass swept away from the main path.
  // The far blades are nine centimetres wide. Reach past the island keeps them off it.
  const grass=createGrass({ground:5.98,reach:36,count:330000,tall:.47,gust:1.64,
    tip:0x91865d,root:0x202414,dry:0xb59964,dryness:.56,
    where:p=>smoothstep(5.55,6,length(p))
      .mul(max(smoothstep(1.54,1.82,abs(p.y.sub(4.61))),max(smoothstep(-4.3,-3.9,p.x),smoothstep(-8.95,-9.36,p.x))))
      .mul(smoothstep(11.43,10.85,length(p))).mul(max(step(p.y,0),smoothstep(1.32,1.72,abs(p.x))))});
  scene.add(grass.group);
  finish();
  return {surf:addCoast(scene,sea,sets.basalt),grass};
}
export function seascape(engine,sets,thunder) {
  const {scene,camera}=engine;
  const second=uniform(0),dusk=uniform(1),air=horizonLight(dusk,second);
  sky(scene,second,dusk,air);
  fogBanks(scene,second,air);
  const sun=add(scene,new T.DirectionalLight(0xbadfff,1.7),-32,37,-42);
  sun.target.position.y=7;scene.add(sun.target);
  sun.castShadow=true; sun.shadow.mapSize.setScalar(engine.level.shadow);
  Object.assign(sun.shadow.camera,{left:-21,right:21,bottom:-21,top:21,near:17,far:108});
  sun.shadow.bias=-.0004; sun.shadow.normalBias=.032;
  sun.shadow.autoUpdate=false; sun.shadow.needsUpdate=true;
  const hemi=add(scene,new T.HemisphereLight(0xa9c8e1,0x47525c,.56),0,1,0);
  // Nearby spray keeps its own murk. Distance takes on the light behind it.
  const murk=uniform(new T.Color(0x69849a)),density=uniform(.0067),reach=fromEye().length();
  scene.fogNode=fog(mix(murk,air(fromEye().normalize()),smoothstep(40,230,reach)),
    reach.mul(density).pow(2).negate().exp().oneMinus());
  world.wet.value=.88;
  const waves=makeWaves({rough:.94,wind:[.8,.3],count:14,seed:19});
  waves.push(...makeWaves({rough:.66,wind:[-.37,1],longest:24,count:8,seed:13}).map(w=>({...w,high:w.high*.42})));
  const sea=createOcean({waves,rough:.92,deep:0x072536,shallow:0x1d6876,wind:[.8,.3],foam:2.2,sun,reach:560});
  const f=texture(noiseTexture(),positionWorld.xz.mul(.11).add(world.time.mul(.021))).b;
  const margin=length(positionWorld.xz).add(f.mul(4)).add(sin(world.time.mul(1.7)));
  const tide=smoothstep(22,16,margin).mul(smoothstep(.13,.77,f)).mul(.78);
  sea.mesh.material.colorNode=sea.mesh.material.colorNode.add(vec3(.66,.83,.87).mul(tide));
  // Cold light catches the wave faces below the aurora.
  // The wave normal bends the pattern, so it breaks up with the swell.
  const facing=dot(normalWorld,fromEye().normalize().negate()).clamp(0,1).oneMinus().pow(2.5);
  const streak=texture(noiseTexture(),positionWorld.xz.mul(vec2(.086,.16)).add(normalWorld.xz.mul(2.4)).add(world.time.mul(.045))).b;
  const shimmer=smoothstep(.34,.89,streak).mul(facing.mul(1.5).add(.12)).mul(smoothstep(-.25,.45,normalWorld.z.negate()))
    .mul(smoothstep(-6,-45,positionWorld.z)).mul(second);
  sea.mesh.material.emissiveNode=sea.mesh.material.emissiveNode.add(vec3(.02,.17,.14).mul(shimmer));
  scene.add(sea.mesh);
  const {surf,grass}=coast(scene,sets,sea);
  let level=null;
  const rain=engine.rain=createRain({amount:engine.level.rain,wind:[4.6,1.7]});
  scene.add(rain.group);
  const storm=createStorm({every:[13,26],near:100,far:187,toward:-.22,fan:.85,light:sun,onThunder:thunder});
  scene.add(storm.group);
  const midnight=new T.Color(0x223f54);
  return {sea,storm,update(dt,t,amount,sheltered,flashes,polar=false,enclosed=false) {
    second.value=polar?1:0;
    const night=T.MathUtils.smoothstep(amount,.34,.95);
    dusk.value=polar?0:1-night;
    sun.userData.calm=polar?.86:1.55-night*1.09;
    scene.environmentIntensity=T.MathUtils.damp(scene.environmentIntensity,enclosed?.17:polar?.42:.6-night*.31,4,dt);
    murk.value.set(0x69849a).lerp(midnight,night);
    if(polar)murk.value.set(0x21424c);
    world.rain.value=polar?.115:.18+amount*.8;
    rain.group.visible=!sheltered;
    storm.enabled=!polar&&flashes&&amount>.4;
    if(level!==engine.level){level=engine.level;grass.setAmount(level.grass);}
    storm.update(dt); sea.update(camera);surf(dt);
    density.value=polar?.0076:.0041+.0012*amount;
    hemi.intensity=.56-amount*.17+world.flash.value*1.5;
  }};
}
