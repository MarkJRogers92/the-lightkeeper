import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const tau = Math.PI * 2;
export const v = (...coords) => new T.Vector3(...coords);
export const polar = (r, angle, y) => v(r * Math.sin(angle), y, r * Math.cos(angle));
export const metal = (color, metalness = .5, roughness = .36) => new T.MeshStandardMaterial({color, metalness, roughness});
export const lit = (color, power = 1) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power) });
export function add(parent, mesh, x=0, y=0, z=0) {
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}
export function canvasMap(w,h,paint) {
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  paint(canvas.getContext('2d'),w,h);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
let radial;
export function halo(parent, color, size, x, y, z, opacity=1) {
  radial ??= canvasMap(256,256,g=>{
    const light=g.createRadialGradient(128,128,0,128,128,128);
    for(const [t,a] of [[0,1],[.035,.95],[.1,.48],[.22,.21],[.48,.062],[.77,.019],[1,0]]) light.addColorStop(t,'rgba(255,255,255,'+a+')');
    g.fillStyle=light; g.fillRect(0,0,256,256);
  });
  const sprite=add(parent,new T.Sprite(new T.SpriteMaterial({map:radial,color,opacity,transparent:true,fog:false,depthWrite:false,blending:T.AdditiveBlending})),x,y,z);
  sprite.scale.setScalar(size);
  return sprite;
}
// Three laid strands, sagging between two points.
export function cable(pipe,mat,from,to,sag=.2,r=.036) {
  const n=30, length=from.distanceTo(to);
  const side=to.clone().sub(from).setY(0).normalize().applyAxisAngle(v(0,1,0),Math.PI/2);
  for(let s=0;s<3;s++) pipe(mat,Array.from({length:n+1},(_,i)=>{
    const t=i/n, a=tau*(s/3+t*length/.31);
    return from.clone().lerp(to,t).addScaledVector(side,Math.cos(a)*r*.52)
      .add(v(0,Math.sin(a)*r*.52-4*sag*t*(1-t),0));
  }),r*.62,6,n*2);
}
// The stationary pieces of each set use one draw per finish.
export function builder(parent) {
  const batches=new Map();
  function put(mat, geo, p, y=0, x=0, z=0) {
    if(!batches.has(mat)) batches.set(mat,[]);
    geo.rotateX(x).rotateZ(z).rotateY(y).translate(p.x,p.y,p.z);
    batches.get(mat).push(geo);
  }
  const box=(mat,w,h,d,p,y,x,z)=>put(mat,new T.BoxGeometry(w,h,d),p,y,x,z);
  const drum=(mat,rt,rb,h,p,n=64)=>put(mat,new T.CylinderGeometry(rt,rb,h,n),p);
  const pipe=(mat,points,r=.025,n=8,steps=points.length*2)=>put(mat,new T.TubeGeometry(new T.CatmullRomCurve3(points),steps,r,n),v());
  function finish() {
    for(const [m,geos] of batches) {
      const indexed = geos.map(g=>g.index ? g : g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i)));
      const mesh=new T.Mesh(mergeGeometries(indexed),m);
      mesh.castShadow=mesh.receiveShadow=!m.isMeshBasicMaterial&&!m.transparent;
      parent.add(mesh);
      for(const g of geos) g.dispose();
    }
    batches.clear();
  }
  return {put,box,drum,pipe,finish};
}
