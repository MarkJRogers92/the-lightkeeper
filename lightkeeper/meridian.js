import * as T from 'three/webgpu';
import { abs, cameraPosition, dot, max, mix, normalWorld, positionLocal, positionWorld, smoothstep, texture, uniform, vec2, vec3 } from 'three/tsl';
import { createTrail, noiseTexture, oldMetal, seeded, world } from '../vendor/afterglow/index.js';
import { pulse } from './watch.js';
import { add, canvasMap, halo, lit, metal, v } from './geometry.js';

// These coordinates stay fixed to the iron plates as the hull pitches and rolls.
function ironwork(){
  const m=new T.MeshStandardNodeMaterial({metalness:.42,roughness:.39});
  const p=positionLocal.xy;
  const streaks=texture(noiseTexture(),p.mul(vec2(.57,.08))).a;
  const blotches=texture(noiseTexture(),p.mul(.19)).b;
  const rust=smoothstep(.54,.91,streaks.mul(.52).add(blotches.mul(.48)));
  const seams=abs(p.mul(vec2(.48,1.2)).fract().sub(.5));
  const joint=smoothstep(.47,.5,max(seams.x,seams.y));
  m.colorNode=mix(vec3(.018,.029,.039),vec3(.163,.061,.022),rust)
    .mul(blotches.mul(.8).add(.55)).mul(joint.mul(.61).oneMinus());
  m.roughnessNode=blotches.mul(.34).add(.13);
  // Paint follows the changing flare of the stem instead of hovering on a flat sign.
  const letters=canvasMap(512,80,(c,w,h)=>{
    c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';
    c.font='bold 65px Georgia';c.fillText('M E R I D I A N',w/2,h/2+2,466);
  });
  const at=vec2(p.x.sub(16.16).div(5.9),p.y.sub(3.89).sub(p.x.sub(16.16).mul(.092)).div(.87)).add(.5);
  const gold=texture(letters,at).a;
  m.colorNode=mix(m.colorNode,vec3(.87,.59,.27),gold);
  m.emissiveNode=vec3(.14,.088,.028).mul(gold);
  return m;
}

// The strip of turbulent water and broken light ride the displaced ocean surface.
function wake(sea){
  const centre=uniform(new T.Vector2()),axis=uniform(new T.Vector2(1,0)),power=uniform(0);
  const rel=positionWorld.xz.sub(centre),x=dot(rel,axis);
  const z=dot(rel,vec2(axis.y.negate(),axis.x)),side=abs(z);
  const water=texture(noiseTexture(),positionWorld.xz.mul(.073).add(world.time.mul(.041)));
  const ripple=water.r.sub(.5).mul(2.8);
  const width=smoothstep(22,10,abs(x)).mul(3.2).add(.9);
  const churn=smoothstep(2.35,0,abs(side.add(ripple).sub(width))).mul(smoothstep(25,19,abs(x)));
  const aft=max(x.negate().sub(16),0);
  const wash=smoothstep(4.3,.15,abs(side.sub(aft.mul(.22)).sub(3).add(ripple)))
    .mul(smoothstep(0,7,aft)).mul(smoothstep(56,8,aft));
  const froth=churn.add(wash).mul(smoothstep(.25,.74,water.b)).mul(power);
  const mat=sea.mesh.material;
  mat.colorNode=mat.colorNode.add(vec3(.61,.79,.82).mul(froth));
  const glint=smoothstep(6,2,abs(x.add(16).add(ripple))).mul(smoothstep(0,5,z)).mul(smoothstep(24,4,z));
  mat.emissiveNode=mat.emissiveNode.add(vec3(.075,.123,.158).mul(froth)).add(vec3(1,.46,.13).mul(glint).mul(smoothstep(.56,.89,water.g)).mul(power));
  return (ship,intensity)=>{
    centre.value.set(ship.position.x,ship.position.z);
    axis.value.set(Math.cos(ship.rotation.y),-Math.sin(ship.rotation.y));
    power.value=intensity;
  };
}

export function meridian(scene,sea,assets) {
  const ship=assets.meridian, rng=seeded(1872);
  const paints={
    hull:ironwork(),iron:metal(0x26323b,.34),red:metal(0x962e1c,.18),timber:metal(0x79492d,.08),
    deck:metal(0x94694a,.05,.68),rope:metal(0x251d19,0,.94),glass:metal(0x143044,.51,.15),
    ochre:oldMetal({color:0xffb543,rust:.073,shine:.46}),canvas:metal(0xc6b496,0,.93),
    ivory:metal(0xdfd3b9,.09,.5),brass:metal(0xd59945,.67),light:lit(0xffbd63,3.5),
    dim:lit(0xff953d,.63),starboard:lit(0x41ffc2,5.1),port:lit(0xff3016,4.6)
  };
  const deck=positionLocal;
  const pool=x=>deck.sub(vec3(x,7.6,3)).length().mul(-.84).exp();
  const glow=pool(-11.48).add(pool(1.06)).add(pool(11.05));
  for(const name of ['ivory','deck','timber']){
    const base=paints[name],m=new T.MeshStandardNodeMaterial();
    m.color.copy(base.color);m.roughness=base.roughness;m.metalness=base.metalness;
    m.emissiveNode=vec3(1,.42,.115).mul(glow).mul(name==='ivory' ? .64 : .29);
    paints[name]=m;
  }
  ship.traverse(o=>{
    if(!o.isMesh)return;
    const m=paints[o.material.name];
    if(!m)throw Error('Missing steamer finish '+o.material.name);
    o.material=m;
  });
  scene.add(ship);
  ship.rotation.order='YXZ';
  const signal=halo(ship,0xffdf9f,13,20.18,8.5,.45,2.4);
  const lamp=add(ship,new T.Mesh(new T.SphereGeometry(.39,12,8),lit(0xffedd0,12)),20.18,8.50,.26);
  halo(ship,0x52ffb8,4.2,6.6,8.72,2.94,.88);
  halo(ship,0xffac54,5.3,4.35,9.02,2.1,.45);
  for(let i=0;i<5;i++)halo(ship,0xffb569,3.55,-19.24+i*1.63,6.65,3.15,.43);
  // Small pools of lamplight on the boats and wheelhouse, sharing the ship transform.
  for(const [x,y,z] of [[-11.48,7.56,2.77],[1.06,7.73,3.18],[11.05,7.92,3.37]]){
    add(ship,new T.Mesh(new T.SphereGeometry(.087,8,6),lit(0xffbe62,5)),x,y,z);
    halo(ship,0xffad52,3.85,x,y,z,.62);
  }
  const foam=wake(sea);
  const smoke=createTrail({kind:'smoke',most:140,life:4.5,from:1.95,to:10.9,wind:[4.6,1.7],
    rise:.78,drag:1.56,opacity:.51,color:0x36373b,scatter:1.44});
  scene.add(smoke.mesh);
  const vent=v(),steam=v(-.84,4.8,.46);
  const passengers=[];
  assets.mariner.traverse(o=>{if(o.isMesh)passengers.push(o.geometry);});
  // A cold edge separates the drowned from the black water behind them.
  const drowned=new T.MeshStandardNodeMaterial({color:0x091620,metalness:.085,roughness:.61});
  const edge=abs(dot(normalWorld,cameraPosition.sub(positionWorld).normalize())).oneMinus();
  drowned.emissiveNode=vec3(.07,.15,.175).mul(edge.pow(3.4));
  const figures=new T.InstancedMesh(passengers[0],drowned,92);
  figures.frustumCulled=false;
  scene.add(figures);
  const poses=Array.from({length:figures.count},(_,i)=>{
    const p=new T.Object3D(), a=rng.range(-1,1), r=24+i*.64+rng()*7;
    p.position.set(Math.sin(a)*r,0,-Math.cos(a)*r);
    p.rotation.y=-a;p.scale.setScalar(rng.range(.89,1.22));return p;
  });
  return {
    ship,figures,
    update(w,t,dt) {
      ship.visible=!!w?.lit&&w.stage!=='return'&&w.stage!=='done';
      smoke.mesh.visible=ship.visible;
      if(ship.visible) {
        const a=w.call.bearing*Math.PI/180, east=w.course==='east';
        const travel=w.course?w.elapsed:0;
        const turn=T.MathUtils.smoothstep(travel,0,5);
        const forward=travel*(east?3.72:-1.62), offshore=travel*(east?1.7:-.42)*turn;
        const x=Math.sin(a)*(107+offshore)+Math.cos(a)*forward;
        const z=-Math.cos(a)*(107+offshore)+Math.sin(a)*forward;
        const yaw=-a+turn*(east ? .43 : -.24), ca=Math.cos(yaw), sa=Math.sin(yaw);
        // Sample at both ends and over the beam. Short waves cannot lift the whole keel.
        const bow=sea.heightAt(x+ca*15,z-sa*15),stern=sea.heightAt(x-ca*15,z+sa*15);
        const port=sea.heightAt(x-sa*3.7,z-ca*3.7),starboard=sea.heightAt(x+sa*3.7,z+ca*3.7);
        const sinking=east?0:Math.max(0,travel-4);
        ship.position.set(x,(bow+stern)*.18+(port+starboard)*.24-2.13-Math.max(0,sinking-1)*2.55,z);
        ship.rotation.set((port-starboard)*.047+Math.sin(t*.79)*.031+sinking*.15,yaw,(bow-stern)*.029);
        const surface=1-T.MathUtils.smoothstep(sinking,.8,3.2);
        foam(ship,surface*(.55+.87*turn));
        ship.localToWorld(vent.set(-2.68,12.6,0));
        smoke.pour(vent,steam,18*surface,dt);
        lamp.visible=signal.visible=!w.course&&pulse(w.call.code,w.stage==='scan'&&w.seen>0 ? w.seen : t)>=0;
      } else {
        foam(ship,0);
        smoke.pour(vent,steam,0,dt);
      }
      figures.visible=!!w?.course&&w.elapsed>=7.6;
      if(figures.visible){
        poses.forEach((p,i)=>{
          const {x,z}=p.position;
          p.position.y=sea.heightAt(x,z)*.82-.2-Math.max(0,8.85-w.elapsed+i*.009)*1.42;
          p.updateMatrix(); figures.setMatrixAt(i,p.matrix);
        });
        figures.instanceMatrix.needsUpdate=true;
      }
    }
  };
}
