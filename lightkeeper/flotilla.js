import * as T from 'three/webgpu';
import { abs, positionLocal, positionWorld, smoothstep, texture, uniform, vec2, vec3 } from 'three/tsl';
import { oldMetal, noiseTexture, world } from '../vendor/afterglow/index.js';
import { add, canvasMap, halo, lit, metal } from './geometry.js';
import { bearings, cutterPose, lampOn, matched, sightTime, toRad } from './channel.js';

function paint(group,palette){
  group.traverse(o=>{if(o.isMesh)o.material=palette[o.material.name];});
  return group;
}

// Foam skirts and broken lamp reflections follow the water surface.
function pool(sea,x,z,r){
  const centre=uniform(new T.Vector2(x,z)), hot=uniform(0), power=uniform(0);
  const p=positionWorld.xz.sub(centre), at=positionWorld.xz.mul(vec2(.15,.54)).add(world.time.mul(.06));
  const wave=texture(noiseTexture(),at).b;
  const d=p.length().add(wave.mul(2.36));
  const foam=smoothstep(r+3.3,r,d).mul(smoothstep(.25,.81,wave)).mul(power);
  const streak=smoothstep(2.1,.16,abs(p.x.add(wave).sub(.5))).mul(smoothstep(11,0,abs(p.y))).mul(wave.pow(3));
  const m=sea.mesh.material;
  m.emissiveNode=m.emissiveNode.add(vec3(.124,.321,.34).mul(foam)).add(vec3(1.65,.707,.19).mul(streak).mul(hot));
  return (visible,light,pos)=>{
    power.value=visible?1:0;hot.value=visible?light:0;
    if(pos)centre.value.set(pos.x,pos.z);
  };
}
function oilcloth(color,inscription=false){
  const m=new T.MeshStandardNodeMaterial({roughness:.52,metalness:.075});
  const at=positionLocal.xy, wear=texture(noiseTexture(),at.mul(vec2(4.1,1.58)));
  const wash=wear.g.mul(.44).add(wear.b.mul(.46)).add(.49);
  m.colorNode=uniform(new T.Color(color)).mul(wash);
  m.roughnessNode=wear.a.mul(.24).add(.16);
  if(inscription){
    const thread=canvasMap(384,96,c=>{
      c.fillStyle='#fff';c.font='bold 56px Georgia';c.textAlign='center';c.fillText('M E R I D I A N',192,70,357);
    });
    const uv=vec2(at.x.div(.227),at.y.sub(1.145).div(.056)).add(.5);
    m.colorNode=m.colorNode.add(vec3(.684,.398,.124).mul(texture(thread,uv).a).mul(wash));
  }
  return m;
}
export function flotilla(scene,sea,assets){
  const iron=oldMetal({color:0x363e43,rust:.26}), brass=oldMetal({color:0xeab063,rust:.15});
  const m={iron,brass,hull:oldMetal({color:0xca3e2c,rust:.17}),ivory:oldMetal({color:0xffe4bb,rust:.125,shine:.58}),
    paint:metal(0x20424b,.16,.41),oak:metal(0xac7240,.13,.36),rope:metal(0xb89868,.09,.84)};
  const buoys=bearings.map((b,i)=>{
    const a=toRad(b), x=55*Math.sin(a), z=-3.35-55*Math.cos(a);
    const lamp=lit(0xffffb1), body=add(scene,paint(assets.whistler.clone(),{...m,glass:lamp}),x,0,z);
    const flare=halo(body,0xffc975,6.3,0,6.024,0);
    const splash=pool(sea,x,z,1.45);
    return (w,t)=>{
      const active=w?.number===2;
      body.visible=active;
      const seconds=active&&w.stage==='survey'&&w.target===i&&w.read[i]<sightTime?w.read[i]:t;
      const on=active&&lampOn(w.counts[i],seconds);
      splash(active,on?1.75:.016);
      if(!active)return;
      body.position.y=sea.heightAt(x,z)*.83-1.61;
      body.rotation.set(Math.sin(t*1.74+i)*.112,t*.05,Math.sin(t*1.26+i)*.132);
      lamp.color.setRGB(on?11:.24,on?6:.091,on?2:.018);
      flare.material.opacity=on?1:.086;
    };
  });
  const boat=add(scene,paint(assets.pinnace,{...m,glass:lit(0xffbb4d,8)}));
  halo(boat,0xffb458,4.1,-2.79,2.51,0,.91);
  const person=add(boat,paint(assets.lampboy,{
    tar:metal(0x101b24,.05,.66),trim:oilcloth(0x714a27,true),oilskin:oilcloth(0xc78827),
    shade:lit(0x0d1016),wool:oilcloth(0x712920),leather:metal(0x38291e,.04,.41),brass
  }),1.123,.519,0);
  const glow=add(scene,new T.PointLight(0xffb85e,0,7,2));
  const sheen=pool(sea,0,0,2.85);
  const onShore=add(scene,person.clone(),-6.63,6.063,3.857);
  onShore.rotation.y=1.22;
  onShore.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});
  // Rainwater pooled around his boots grounds him on the slate.
  const pooled=new T.MeshBasicNodeMaterial({color:0x04080b,transparent:true,depthWrite:false});
  pooled.opacityNode=smoothstep(.46,.1,positionLocal.xy.length()).mul(.72);
  const puddle=add(scene,new T.Mesh(new T.CircleGeometry(.46,40),pooled),-6.63,6.068,3.857);
  puddle.rotation.x=-Math.PI/2;
  return {boat,occupied(x,z,upstairs){
    return !upstairs&&onShore.visible&&Math.hypot(x-onShore.position.x,z-onShore.position.z)<.56;
  },update(w,t){
    for(const buoy of buoys)buoy(w,t);
    const active=w?.number===2;
    onShore.visible=puddle.visible=active&&w.stage==='lastBell'&&matched(w);
    onShore.rotation.z=Math.sin(t*1.4)*.015;
    boat.visible=active&&['escort','arrival'].includes(w.stage);
    if(!boat.visible){glow.intensity=0;sheen(false,0);return;}
    const {x,z,turn}=cutterPose(w);
    const bow=sea.heightAt(x+Math.cos(turn)*3,z-Math.sin(turn)*3);
    const stern=sea.heightAt(x-Math.cos(turn)*3,z+Math.sin(turn)*3);
    const sink=w.stage==='arrival'?T.MathUtils.smoothstep(w.elapsed,4.1,6.68):0;
    const height=sea.heightAt(x,z);
    const pitch=(bow-stern)*.143;
    // Keep both ends clear of the short, steep waves as the bow rises.
    const waterline=Math.max((bow+stern)*.5,height-.09,bow-3*pitch-.08,stern+3*pitch-.08);
    boat.position.set(x,waterline-.417-sink*4.85,z);
    sheen(sink<.7,(1-sink)*.62,boat.position);
    boat.rotation.set(Math.sin(t*1.69)*.119,turn,pitch+sink*.45,'YZX');
    boat.localToWorld(glow.position.set(-2.56,2.37,.079));
    glow.intensity=12+Math.sin(t*11)*.6;
    person.visible=matched(w);
    person.rotation.y=Math.atan2(-x,-z)-turn+(w.stage==='arrival'?.57*T.MathUtils.smoothstep(w.elapsed,0,2.3):0);
  }};
}
