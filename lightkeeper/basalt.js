import * as T from 'three/webgpu';
import { attribute, cameraViewMatrix, dot, float, mix, normalWorldGeometry, normalize, positionWorld, smoothstep, texture, vec2, vec3, vec4 } from 'three/tsl';
import { createTrail, noiseTexture, seeded, world } from '../vendor/afterglow/index.js';
import { polar, tau, v } from './geometry.js';

// Project stone on all three axes. The normals follow the slopes, including the
// broken tops, without stretching the mineral seams down near-vertical faces.
function basalt(set) {
  const mat=new T.MeshStandardNodeMaterial();
  const p=positionWorld, n=normalWorldGeometry.normalize(), weights=n.abs().pow(5);
  const w=weights.div(dot(weights,vec3(1)));
  const noise=noiseTexture(),shore=texture(noise,p.xz.mul(.069).add(p.y.mul(.047)));
  const uv=p.div(set.metres).add(shore.rgb.mul(.07));
  const x=vec2(uv.z,uv.y.add(uv.z.mul(.27))),y=uv.xz,z=vec2(uv.x,uv.y.sub(uv.x.mul(.21)));
  const read=tex=>texture(tex,x).mul(w.x).add(texture(tex,y).mul(w.y)).add(texture(tex,z).mul(w.z));
  const texNormal=q=>texture(set.normal,q).xy.mul(2).sub(1);
  const dx=texNormal(x),dy=texNormal(y),dz=texNormal(z);
  const gradient=vec3(0,dx.y,dx.x).mul(w.x).add(vec3(dy.x,0,dy.y).mul(w.y)).add(vec3(dz.x,dz.y,0).mul(w.z));
  const rock=read(set.color).rgb, surf=read(set.surface);
  const strata=p.y.add(p.z.mul(.22)).sub(p.x.mul(.23)).add(shore.r.mul(.31));
  const seam=texture(noise,vec2(p.x.sub(p.z).mul(.032),strata.mul(.145)));
  const open=smoothstep(1.07,2.83,p.y.add(shore.b.mul(.63)));
  const upper=smoothstep(3.4,6.14,p.y);
  const flecks=texture(noise,p.xz.add(p.y.mul(.53)).mul(.44));
  const sheltered=shore.r.mul(.5).add(seam.r.mul(.21)).add(flecks.b.mul(.29));
  const moss=smoothstep(.48,.7,sheltered).mul(upper).mul(smoothstep(-.18,.88,n.y));
  const salt=smoothstep(.62,.78,shore.b.add(flecks.g.mul(.22))).mul(smoothstep(.23,.92,n.y)).mul(open);
  const mineral=rock.mul(seam.b.mul(.98).add(.52)).mul(surf.r.mul(.58).add(.42)).mul(attribute('stoneShade','float'));
  const patina=mix(mineral,vec3(.138,.118,.041).mul(flecks.b.add(.34)),moss.mul(.86));
  mat.colorNode=patina.add(vec3(.055,.054,.045).mul(salt)).mul(open.mul(.36).add(.54));
  mat.roughnessNode=mix(float(.205),surf.g.mul(.84),open).add(flecks.r.mul(.09)).sub(world.wet.mul(.2)).clamp(.14,.95);
  mat.aoNode=surf.r;
  const normal=normalize(n.add(gradient.mul(1.24)));
  mat.normalNode=normalize(cameraViewMatrix.mul(vec4(normal,0)).xyz);
  return mat;
}

// Angular columns have a tilted cap, a chipped rim, an undercut in the face,
// and bevels along the vertical joints. Share a single indexed mesh for the coast.
export function cliffs(seed=734) {
  const rand=seeded(seed),pts=[],colors=[],index=[],breakers=[];
  function rock(x,y,z,width,height,depth,yaw,detail=1) {
    const start=colors.length, sides=rand.pick([5,6,7,8]),face=[];
    const tone=rand.range(.51,1.18), dip=rand.range(-.23,.26),strike=rand.range(-.22,.13);
    const shift=rand.range(-.35,.12), cy=Math.cos(yaw),sy=Math.sin(yaw);
    const cut=rand.range(.28,.64), inset=rand.range(.055,.172);
    const levels=detail===2 ? [[0,.97,.55],[.17,1.04,.86],[cut-.064,1,.97],[cut,.99-inset,.45],
      [cut+.045,1.02,.9],[.8,.94,1],[.933,.85,1.05],[1,.68,1.16]] :
      detail ? [[0,1,.56],[.56,1,.95],[.882,.85,1.04],[1,.585,1.12]] : [[0,1,.5],[.75,.92,.98],[1,.54,1.14]];
    for(let j=0;j<sides;j++){
      const a=(j+rand.range(-.21,.21))*tau/sides,r=rand.range(.79,1.18);
      face.push([Math.sin(a)*r,Math.cos(a)*r,rand.range(-.086,.043)]);
    }
    const corners=[];
    for(let j=0;j<sides;j++){
      const a=face[j],b=face[(j+1)%sides];
      for(const t of detail?[.076,.924]:[0])corners.push(a.map((x,i)=>x+(b[i]-x)*t));
    }
    const count=corners.length;
    const dist=Math.hypot(x,z),nx=x/dist,nz=z/dist;
    const push=(u,h,d,c)=>{
      const px=x+cy*u+sy*d, pz=z+cy*d-sy*u;
      // Erode the inland side down to the grass. A plane shared across each
      // block keeps even large triangles clear of the keeper's walking radius.
      const r=nx*px+nz*pz, high=Math.max(0,y+h-6.24);
      const move=high>0?Math.max(0,11.33-r)*Math.min(1,high/.17):0;
      const slope=Math.max(0,r+move-11.25);
      pts.push(px+nx*move,Math.min(y+h,6.24+slope*.88),pz+nz*move);
      colors.push(c);
    };
    for(let k=0;k<levels.length;k++){
      const [h,r,light]=levels[k];
      for(let j=0;j<count;j++){
        const [a,b,wear]=corners[j], size=r+rand.range(-.053,.052);
        const u=(a*size+h*shift)*width,d=b*size*depth;
        const lift=(dip*a+strike*b)*Math.min(height*.42,width*.56)+wear*height;
        push(u,h*(height+lift)+rand.range(-.013,.013)*height,d,tone*light);
        if(k>0) {
          const i=start+(k-1)*count+j,m=start+(k-1)*count+(j+1)%count;
          index.push(i,m,i+count,i+count,m,m+count);
        }
      }
    }
    const end=colors.length;
    push(shift*width,height*1.017,0,tone*1.16);
    for(let j=0;j<count;j++)index.push(end-count+j,end-count+(j+1)%count,end);
  }
  for(let i=0;i<62;i++){
    const a=tau*(i+rand()*.62)/62,r=rand.range(12.75,13.94),p=polar(r,a,0);
    const h=7.19+Math.sin(a*7)*.45+rand.range(-.47,.73);
    const approach=Math.abs(p.x)<3.55&&p.z>0;
    const angle=a+.3*Math.sin(a*3.4);
    rock(p.x,-.81,p.z,rand.range(1.66,2.56),approach?6.69:h,rand.range(2.07,3.3),angle,2);
    // Narrow split slabs and fallen blocks at the foot of each cliff.
    for(let j=0;j<4;j++){
      const q=polar(r+rand.range(1.16,3.01),a+rand.range(-.062,.062),0);
      rock(q.x,-.77,q.z,rand.range(.35,1.11),rand.range(2.1,6.1),rand.range(.68,1.64),angle+rand.range(-.2,.25),2);
    }
    for(let j=0;j<8;j++){
      const q=polar(r+rand.range(2.8,5.68),a+rand.range(-.062,.062),0);
      const s=rand.range(.34,1.73);
      rock(q.x,-.64,q.z,s,rand.range(.53,2.44),s*rand.range(.46,1.38),angle+rand.range(-.8,.9));
    }
    if(!approach)for(let j=0;j<5;j++){
      const q=polar(rand.range(10.36,12.02),a+rand.range(-.045,.045),0);
      const s=rand.range(.14,.716);
      rock(q.x,5.76,q.z,s,s*rand.range(.54,1.53),s*.93,angle+rand());
    }
    if(i%3===0)breakers.push(polar(r+4.28,a,0));
  }
  // Shingle caught in grass at the margins of the keeper's paved path.
  for(const sign of [-1,1]) for(let i=0;i<128;i++){
    const s=rand.range(.038,.246);
    rock(sign*rand.range(1.31,1.92),5.967,rand.range(5.55,11.35),s,s*rand.range(.41,.97),s*.71,rand()*tau,0);
  }
  // Skerries emerge in reefs with a single strike direction, not isolated cones.
  for(let i=0;i<22;i++) {
    const a=i*tau/22+rand.range(-.09,.09),p=polar(rand.range(46,138),a,0);
    if(p.z<0&&Math.abs(p.x)<-p.z*1.11)continue;
    const h=rand.range(2.8,11.84);
    for(let j=0;j<16;j++){
      const s=rand.range(-1,1), taper=1-.77*Math.abs(s);
      rock(p.x+s*10,-1,p.z+s*6+rand.range(-3,3),rand.range(1.35,4.95),1+h*taper*rand.range(.35,1.09),rand.range(1.43,4.3),a+rand()*.4);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geometry.setAttribute('stoneShade',new T.Float32BufferAttribute(colors,1));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return {geometry,breakers};
}

export function addCoast(scene,sea,set) {
  const {geometry,breakers}=cliffs();
  const mesh=new T.Mesh(geometry,basalt(set));
  mesh.name='Harrow basalt';
  mesh.castShadow=mesh.receiveShadow=true;
  scene.add(mesh);
  const spray=createTrail({kind:'spray',most:306,life:1.21,from:.41,to:3.7,opacity:.54,
    drag:1.42,rise:-7.8,scatter:2.76,wind:[4.6,1.7]});
  scene.add(spray.mesh);
  const breaking=breakers.map(()=>false), velocity=v();
  return dt=>{
    if(!dt)return;
    breakers.forEach((p,i)=>{
      const h=sea.heightAt(p.x,p.z),a=p.y;
      p.y=h;
      if(h<.12)breaking[i]=false;
      if(h>.46&&a<h&&!breaking[i]){
        breaking[i]=true;
        velocity.set(-p.x*.09,5.84,-p.z*.09);
        spray.burst(p,velocity,18);
      }
    });
  };
}
