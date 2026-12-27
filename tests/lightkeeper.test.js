import { secondNight, strike, echo, lampOn, observe, train, escort, matched, cutterPose, crossing, sightTime } from '../lightkeeper/channel.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DoubleSide, Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three/webgpu';
import { builder } from '../lightkeeper/geometry.js';
import { stairwell, stair, steps, rise } from '../lightkeeper/stair.js';
import { cliffs } from '../lightkeeper/basalt.js';
import { allowed, answer, beginNight, calls, dial, direct, kindle, pulse, returnTask } from '../lightkeeper/watch.js';

test('The wick can only catch when wound and in the safe band',()=>{
  const w=beginNight(0);
  assert.equal(kindle(w),false);
  w.stage='kindle';w.turns=1;
  assert.equal(kindle(w),false);
  assert.equal(w.lit,false);
  w.cycle=Math.PI/5.1;
  assert.ok(Math.abs(dial(w.cycle)-.5)<1e-7);
  assert.equal(kindle(w),true);
  assert.equal(w.stage,'scan');
});
test('Every signal has three distinct flashes followed by a dark interval',()=>{
  for(const {code} of calls){
    const lit=[0,0,0];
    for(let ms=0;ms<5800;ms++){
      const i=pulse(code,ms/1000);
      if(i>=0)lit[i]++;
    }
    assert.equal(lit.map(n=>n<500?'.':'-').join(''),code);
    assert.ok(lit.every(n=>n>250));
    assert.equal(pulse(code,5.6),-1);
    assert.equal(pulse(code,5.8),0);
  }
});
test('A bad reply is retryable, an unanswered ship cannot be routed, and a course is final',()=>{
  for(const [i,call] of calls.entries())for(const side of ['west','east']){
    const w=beginNight((i+.5)/calls.length); w.stage='reply';
    direct(w,side);assert.equal(w.course,null);
    for(const s of '---')answer(w,s);
    assert.equal(w.reply,'');assert.equal(w.mistakes,1);
    for(const s of call.code) answer(w,s);
    assert.equal(w.stage,'course');
    direct(w,side);direct(w,'west');direct(w,'east');
    assert.equal(w.course,side);
    assert.equal(w.stage,'passage');
  }
});
test('Walkable round trip from path through office and upper landing to signal rail',()=>{
  for(const [top,route] of [[false,[[0,10.25],[0,0],[-1.4,0],[-1.3,.83],[1.61,.84]]],
    [true,[[1.8,-.54],[1.8,-1.5],[0,-1.5],[0,-3.5]]]]) {
    for(let j=1;j<route.length;j++){
      const [x,z]=route[j-1], [x1,z1]=route[j];
      for(let i=0;i<=100;i++)assert.ok(allowed(x+(x1-x)*i/100,z+(z1-z)*i/100,top));
    }
  }
  for(const [x,z,top] of [[0,0,true],[0,-4.15,true],[.8,-2.71,true],[3.62,0,false],[2.16,2.01,false],[0,-11.4,false],[.84,-3.56,true]])assert.equal(allowed(x,z,top),false);
});
test('GLBs retain pivots and group each independently moving assembly',()=>{
  for(const [name,parts] of [['fogbell',['Yoke','Clapper']],['optic',['Winder','Carriage']],['semaphore',Array.from({length:7},(_,i)=>'Blade'+i)]]){
    const data=readFileSync(new URL('../public/models/'+name+'.glb',import.meta.url));
    const {nodes}=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString());
    for(const part of parts){
      const joint=nodes.find(n=>n.name===part);
      assert.ok(joint?.children.length,part);
      assert.ok(joint.translation.some(t=>Math.abs(t)>.1));
      assert.ok(joint.children.every(k=>nodes[k].mesh!==undefined));
    }
  }
});

test('The return instructions follow the keeper from gallery to register',()=>{
  assert.match(returnTask(true,true),/doorway/);
  assert.match(returnTask(true,false),/Descend/);
  assert.match(returnTask(false,false),/Sign the register/);
  assert.match(returnTask(false,true),/Enter/);
});

test('Both edges of the walking line have solid treads and overhead clearance through the landing',()=>{
  const group=new Group(), build=builder(group);
  const mat=new MeshBasicMaterial({side:DoubleSide});
  stairwell(build,{walnut:mat,brass:mat,iron:mat,floor:mat});
  build.finish();
  group.updateMatrixWorld();
  const ray=new Raycaster(), up=new Vector3(0,1,0), down=up.clone().negate();
  for(let i=0;i<=steps;i++)for(const radius of [1.65,1.91,2.17]){
    const t=(i+.5)/steps;
    const foot=stair(t,radius,Math.min(steps,i+1)*rise-t*12+.01);
    ray.set(foot,down);ray.far=.025;
    assert.ok(ray.intersectObjects(group.children).length,'missing tread '+i);
    ray.set(foot,up);ray.far=2.1;
    assert.equal(ray.intersectObjects(group.children).length,0,'obstruction above tread '+i);
    if(i>=steps-13&&i<steps)assert.equal(allowed(foot.x,foot.z,true),false);
  }
  assert.equal(allowed(1.8,-.54,true),true);
});

test('No cliff face crosses the playable island above ankle height',()=>{
  const {geometry}=cliffs();
  const p=geometry.attributes.position, indices=geometry.index.array;
  // Clip the inland faces to the walking volume and test the closest point of
  // every remaining edge. Vertices alone miss wedges that cut across the path.
  let nearest=Infinity;
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    const low=6.42;
    if(Math.max(p.getY(a),p.getY(b),p.getY(c))<low)continue;
    const triangle=[a,b,c].map(k=>new Vector3().fromBufferAttribute(p,k));
    const clipped=[];
    triangle.forEach((q,j)=>{
      const r=triangle[(j+1)%3];
      if(q.y>=low)clipped.push(q);
      if((q.y>=low)!==(r.y>=low))clipped.push(q.clone().lerp(r,(low-q.y)/(r.y-q.y)));
    });
    clipped.forEach((q,j)=>{
      const r=clipped[(j+1)%clipped.length],x=r.x-q.x,z=r.z-q.z;
      const t=Math.min(1,Math.max(0,-(q.x*x+q.z*z)/(x*x+z*z||1)));
      nearest=Math.min(nearest,Math.hypot(q.x+x*t,q.z+z*t));
    });
  }
  assert.ok(nearest>=10.96&&Number.isFinite(nearest),'closest high rock was '+nearest+' m from the tower');
  geometry.dispose();
});

test('The bell and its channel can be reached from both ends of the stair',()=>{
  for(const [x,z] of [[-.894,.13],[1.61,.84]]){
    const path=[[x,z],[0,z],[0,4.62],[-6.4,4.62]];
    for(let i=1;i<path.length;i++){
      const [x0,z0]=path[i-1],[x1,z1]=path[i];
      for(let j=0;j<=100;j++)assert.ok(allowed(x0+(x1-x0)*j/100,z0+(z1-z0)*j/100,false));
    }
  }
  assert.equal(allowed(-7.74,4.61,false),false);
  assert.equal(allowed(-6.94,3.29,false),false);
});

test('Night two carries forward the signed course and cannot count a held pull twice',()=>{
  for(const prior of ['east','west']){
    const w=secondNight(prior);
    assert.equal(w.echo,prior==='west'?3:2);
    assert.equal(strike(w),false);
    w.stage='bell';
    for(let i=1;i<=3;i++){
      assert.equal(strike(w),true);
      assert.equal(strike(w),false);
      assert.equal(w.strokes,i);
      if(i<3)w.elapsed+=.8;
    }
    assert.equal(w.stage,'echo');
    let n=0;
    for(let j=0;j<200;j++)if(echo(w,.05))n++;
    assert.equal(n,w.echo);assert.equal(w.stage,'climb');
    assert.equal(strike(w),false);
  }
});
test('Both buoy patterns can be counted in one observation through the spyglass',()=>{
  for(const count of [2,3]){
    let n=0,prior=false;
    for(let i=0;i<sightTime*100;i++){
      const on=lampOn(count,i/100);
      if(on&&!prior)n++;
      prior=on;
    }
    assert.equal(n,count);
    assert.equal(prior,false);
  }
});
test('Both readings are required and light selection needs an uninterrupted hold',()=>{
  for(const prior of ['east','west'])for(const order of [.2,.8])for(const pick of [0,1]){
    const w=secondNight(prior,order);w.stage='survey';
    assert.equal(observe(w,pick,sightTime),w.counts[pick]);
    assert.equal(observe(w,pick,sightTime),undefined);
    train(w,pick,true,3);
    assert.equal(w.stage,'survey');
    observe(w,-1,sightTime);
    assert.equal(observe(w,1-pick,sightTime),w.counts[1-pick]);
    assert.equal(w.stage,'train');
    train(w,pick,true,1.7);train(w,-1,true,1);
    train(w,pick,true,.48);train(w,pick,false,.1);
    assert.equal(w.trained,0);
    train(w,pick,true,1.4);train(w,1-pick,true,1.3);
    assert.equal(w.stage,'train');
    assert.ok(train(w,pick,true,2));
    assert.equal(matched(w),w.echo===w.counts[pick]);
    assert.equal(w.stage,'escort');
    const pose=cutterPose(w);
    escort(w,pose.yaw+.23,4);
    assert.equal(w.way,0);
    for(let j=0;j<400;j++)escort(w,cutterPose(w).yaw+Math.PI*2,.05);
    assert.equal(w.stage,'arrival');assert.equal(w.way,crossing);
    assert.ok(Math.abs(cutterPose(w).z)<Math.abs(pose.z));
    assert.equal(w.chosen,pick);
  }
});
