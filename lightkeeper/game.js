import { secondNight } from './channel.js';
import { atGlass, onWatch, secondWatch } from './second.js';
import { MathUtils } from 'three/webgpu';
import { v, tau } from './geometry.js';
import { stair, steps as stairCount } from './stair.js';
import { controls } from './controls.js';
import { interfaceFor } from './interface.js';
import { beginNight, allowed, kindle, answer, dial, direct, angleDelta, symbols, returnTask } from './watch.js';
const get=id=>document.getElementById(id);
const {clamp,damp,smoothstep}=MathUtils;
const bearing=a=>String((Math.round(a*180/Math.PI)%360+360)%360).padStart(3,'0')+'°';
const pinned={book:v(-2.39,7.06,0),foot:v(1.79,6.66,.18),head:v(1.9,18.28,-.18),
  crank:v(.81,18.47,-.18),wick:v(0,19.46,0),gallery:v(0,19.36,-3.26),door:v(0,7.3,3.91),
  hatch:v(0,19.31,-2.68),lamp:v(.84,19.17,-3.54)};
const titles={book:'Read the register at the desk',climb:'Climb the spiral stair',wind:'Wind the clockwork',kindle:'Strike the wick in the green band',
  scan:'Find the ship from the north gallery',reply:'Repeat the ship’s three flashes',course:'Give the ship a course',passage:'Watch the passage'};
function text(id,s){if(get(id).textContent!==s)get(id).textContent=s;}
export function watch(engine,island,ocean,vessel,sound,prefs,channel) {
  const {camera}=engine;
  const keysHeld=code=>Number(input.keys.has(code));
  const player={x:0,z:10.2,yaw:0,pitch:0,top:false};
  let night=null, climb=null, scope=false, prompt='', messageTime=0, message='';
  let sway=0,steps=0,time=0,flashTime=0,replyDelay=0,weather=.35,ready=false;
  let chapter=1,prior='east';
  try{if(localStorage.getItem('harrow-course')==='west')prior='west';}catch{}
  const queue=[];
  const modal=()=>!get('panel').hidden;
  const active=()=>!!night&&!modal()&&ready;
  const outside=()=>player.top?Math.hypot(player.x,player.z)>2.73:Math.hypot(player.x,player.z)>3.92;
  const distance=p=>Math.hypot(player.x-p.x,player.z-p.z);
  const say=(s,duration=3.9)=>{message=s;messageTime=duration;};
  function save(){
    sound.mute(prefs.muted);
    text('volume',prefs.muted?'Sound off':'Sound on');
    try{localStorage.setItem('harrow-options',JSON.stringify(prefs));}catch{}
  }
  function setScope(on){scope=on;get('scopeMask').hidden=!on;text('scope',on?'Lower':'Zoom');}
  function fov(value) {
    if(Math.abs(camera.fov-value)>.01){camera.fov=value;camera.updateProjectionMatrix();}
  }
  const second=secondWatch(player,island,sound,say,setScope,engine);
  function select(n){
    chapter=n;
    get('night1').setAttribute('aria-pressed',n===1);
    get('night2').setAttribute('aria-pressed',n===2);
    text('date',n===1?'October 29, 1912':'October 30, 1912');
    engine.finish.cut();
  }
  function title(n=chapter){
    select(n);
    night=null;climb=null;ready=false;
    queue.length=0;messageTime=flashTime=replyDelay=0;prompt='';
    get('fade').style.opacity=0;
    get('title').hidden=get('shade').hidden=false;get('hud').hidden=true;
    setScope(false);input.unlock();input.release();engine.finish.cut();
  }
  function resume(){
    if(prefs.lock)input.lock();
    input.release();
  }
  function begin(n=chapter) {
    if(night)return;
    sound.unlock();resume();sound.bell();
    select(n);
    night=n===2?secondNight(prior):beginNight();weather=n===2?.95:.34;
    sway=steps=0;
    Object.assign(player,{x:0,z:10.25,yaw:0,pitch:.098,top:false});
    if(n===2)Object.assign(player,{x:-.894,z:.13,yaw:-1.52,pitch:-.342});
    get('title').hidden=get('shade').hidden=true;get('hud').hidden=false;
    get('fade').style.transition='none';get('fade').style.opacity=1;
    get('fade').getBoundingClientRect();
    get('fade').style.transition='opacity 1s';get('fade').style.opacity=0;
    fov(70);engine.finish.cut();ready=true;
    say(n===2?'The wind’s dropped. There’s fresh ink in the register.':'The lamp is out. My first watch, and already a gale.',4);
  }
  const ui=interfaceFor(get,engine,sound,prefs,{
    inGame:()=>!!night, night:()=>night, begin,title,resume,save,select,
    finishBell:ring=>{night.stage='done';sound.signOff(ring);},
    interrupt:()=>{input.release();input.unlock();},
    signIn:()=>{
      setScope(false);
      if(chapter===2){night.stage='bell';say('Out through the door, then west along the paving.');return;}
      night.stage='climb';say('The stair is across from the desk.');},
    route:side=>{direct(night,side);messageTime=0;setScope(false);
      player.yaw=night.call.bearing*Math.PI/180;player.pitch=-.19;}
  });
  function zoom(){if(active()&&!climb&&!onWatch(night)&&!['reply','passage','course','echo'].includes(night.stage)){setScope(!scope);sound.click();}}
  function flash(symbol){
    if(!active()||night.stage!=='reply'||queue.length+night.reply.length>=3)return;
    queue.push(symbol);messageTime=0;
  }
  function use() {
    if(!active()||climb)return;
    const w=night;
    switch(prompt){
      case 'book':ui.journal(true);break;
      case 'sign':
        w.stage='done';prior=w.course;
        try{localStorage.setItem('harrow-course',prior);}catch{}
        ui.end(w);break;
      case 'ring':setScope(false);second.ring(w);break;
      case 'listen':setScope(false);ui.lastBell(w);break;
      case 'ascend':case 'descend':
        setScope(false);messageTime=0;
        climb={time:0,down:player.top,start:v(player.x,player.top?19.61:7.61,player.z),yaw:player.yaw,pitch:player.pitch};
        sound.step(true);break;
      case 'kindle':
        if(kindle(w)){if(prefs.smooth)player.pitch=-.06;sound.spark();sound.bell();say('A horn. Somewhere beyond the north rail.');setScope(false);}
        else{sound.click();say('The match blew out. Strike when the needle is on green.',2);}
        break;
      case 'scope':zoom();input.holding=false;break;

    }
  }
  const input=controls(get,{
    use,zoom,active,flash,journal:()=>ui.journal(),pause:()=>ui.pause(),
    look(dx,dy,touch){
      if(climb||['reply','course','passage','arrival'].includes(night.stage))return;
      if(night.stage==='escort'){player.yaw+=dx*(touch?.0018:.00093);return;}
      const k=(touch ? .005 : .0025)*(scope ? .34 : 1);
      player.yaw+=dx*k;player.pitch=clamp(player.pitch-dy*k,-1.42,1.42);
    }
  });
  save();
  function walk(dt) {
    const p=player, angle=(keysHeld('ArrowRight')-keysHeld('ArrowLeft'))*dt*(scope ? .7 : 1.98);
    p.yaw+=angle;
    p.pitch=clamp(p.pitch+(keysHeld('ArrowUp')-keysHeld('ArrowDown'))*dt*(scope ? .57 : 1.37),-1.4,1.4);
    const f=keysHeld('KeyW')-keysHeld('KeyS')+input.moveY, r=keysHeld('KeyD')-keysHeld('KeyA')+input.moveX;
    const d=dt*(scope ? .82 : keysHeld('ShiftLeft')?4.45:p.top?1.83:2.42)/Math.max(1,Math.hypot(f,r));
    const a=Math.sin(p.yaw), b=Math.cos(p.yaw), dx=(a*f+b*r)*d, dz=(-b*f+a*r)*d;
    const x=p.x,z=p.z;
    const clear=(x,z)=>allowed(x,z,p.top)&&!channel.occupied(x,z,p.top);
    if(clear(x+dx,z))p.x+=dx;
    if(clear(p.x,z+dz))p.z+=dz;
    const travel=Math.hypot(p.x-x,p.z-z);
    steps+=travel;
    if(steps>.79){sound.step(!outside());steps%=.79;}
    sway=damp(sway,travel>.0001&&prefs.smooth&&!scope?1:0,10,dt);
    camera.position.set(p.x,(p.top?19.615:7.632)+Math.sin(steps*tau/.79)*sway*.025,p.z);
    camera.rotation.set(p.pitch,-p.yaw,0,'YXZ');
  }
  function staircase(dt) {
    const c=climb, duration=prefs.smooth?8.4:1.45;
    const last=c.time;c.time+=dt;
    if(Math.floor(last/.27)!==Math.floor(c.time/.27))sound.step(true);
    const k=clamp(c.time/duration,0,1), u=clamp((k-.09)/.82,0,1), a=c.down?1-u:u;
    const p=stair(a,1.91,1.63+Math.sin(u*stairCount*Math.PI)*.028);
    const end=c.down?v(1.61,7.63,.84):v(1.8,19.61,-.54);
    const heading=(c.down?Math.PI+.24:-.24)-tau*2*a;
    const lastYaw=c.down?-1.16:-1.8;
    if(prefs.smooth) {
      const f=smoothstep(k,0,.09), h=smoothstep(k,.91,1);
      camera.position.copy(c.start).lerp(p,f).lerp(end,h);
      const yaw=heading+(1-f)*angleDelta(c.yaw,heading)+h*angleDelta(lastYaw,heading);
      const pitch=stairPitch(c.down?-.48:.24-.37*smoothstep(a,.81,.978),c.pitch,f,h);
      camera.rotation.set(pitch,-yaw,0,'YXZ');
    } else get('fade').style.opacity=String(Math.sin(k*Math.PI));
    if(k>=1){
      Object.assign(player,{x:end.x,z:end.z,yaw:lastYaw,pitch:-.19,top:!c.down});
      if(!c.down&&night.stage==='climb')night.stage=chapter===2?'survey':'wind';
      climb=null;input.release();get('fade').style.opacity=0;
      if(!prefs.smooth)engine.finish.cut();
      walk(0);
    }
  }
  function stairPitch(target,start,f,h){return (start+(target-start)*f)*(1-h)-.19*h;}
  function sceneCue(dt) {
    const w=night;
    if(w.number===2){second.update(w,dt,scope,input);return;}
    if(w.stage==='wind'&&prompt==='wind'&&input.holding) {
      const old=Math.floor(w.turns*21);
      if(prefs.smooth) {
        player.pitch=damp(player.pitch,-.66,4,dt);
        const yaw=Math.atan2(.81-player.x,player.z+.18);
        player.yaw+=angleDelta(yaw,player.yaw)*(1-Math.exp(-dt*4));
      }
      w.turns=Math.min(1,w.turns+dt/3.85);
      if(Math.floor(w.turns*21)>old)sound.ratchet();
      if(w.turns===1){w.stage='kindle';w.cycle=0;sound.click();}
    } else if(w.stage==='kindle')w.cycle+=dt;
    if(w.stage==='scan') {
      const yaw=w.call.bearing*Math.PI/180;
      w.elapsed+=dt;
      if(w.elapsed>=2&&w.elapsed-dt<2)sound.horn();
      const aim=scope&&outside()&&player.top&&player.z<-2.65&&Math.abs(angleDelta(yaw,player.yaw))<.16&&Math.abs(player.pitch+.118)<.128;
      w.seen=clamp(w.seen+(aim?dt:-dt*1.6),0,3.85);
      if(w.seen>=3.85){
        w.stage='reply';w.elapsed=0;setScope(false);messageTime=0;sound.bell();
        player.x=.05;player.z=-3.09;engine.finish.cut();
      }
    }
    if(w.stage==='reply'){
      replyDelay=Math.max(0,replyDelay-dt);
      if(queue.length&&replyDelay<=0){
        const mark=queue.shift();sound.ratchet();
        flashTime=mark==='.'?.24:.73;replyDelay=flashTime+.27;
        const result=answer(w,mark);
        if(result===false){say('No answer. Repeat the whole call.',2.1);replyDelay+=.6;}
        if(result===true){w.elapsed=0;messageTime=0;}
      }
      text('receiver','Incoming  '+symbols(w.call.code)+'     /     Sent  '+(symbols(w.reply)+symbols(queue.join(''))||'…'));
    }
    if(w.stage==='course'){
      w.elapsed+=dt;
      if(w.elapsed>=1.4){sound.horn();ui.course();}
    }
    if(w.stage==='passage'){
      const at=n=>w.elapsed<n&&w.elapsed+dt>=n;
      if(at(.15))sound.horn();
      if(at(2))say('S.S. Meridian. That name is in the wreck ledger.',4.7);
      if(at(6.8))sound.bell();
      if(at(13.3)&&prefs.flashes)ocean.storm.strike({x:54,z:-121});
      if(at(9.8)){
        if(prefs.flashes)ocean.storm.strike({x:-44,z:-83});
        say('They’re standing on the water.',3.2);
      }
      w.elapsed+=dt;
      if(w.elapsed>=14){w.stage='return';sound.bell();say('The register. I can hear the pen scratching.',3.6);}
    }
  }
  function cue() {
    const w=night,top=player.top;
    if(w.number===2){
      const target=second.cue(w,scope,pinned,outside());
      if(target)return target;
    }
    const goal=(spot,key,label)=>({spot:pinned[spot],key,label});
    if(w.stage==='book'||(w.stage==='return'&&!top)){
      if(outside())return goal('door');
      if(distance(pinned.book)<2.68)return goal('book',w.stage==='book'?'book':'sign',w.stage==='book'?'Open register':'Sign the register');
      return goal('book');
    }
    if(!top){
      if(outside())return goal('door');
      return distance(pinned.foot)<2.45?goal('foot','ascend','Climb the stair'):goal('foot');
    }
    if(w.stage==='return'){
      if(outside())return goal('hatch');
      return distance(pinned.head)<1.97?goal('head','descend','Descend the stair'):goal('head');
    }
    if(w.stage==='wind'||w.stage==='kindle'){
      if(outside())return goal('hatch');
      if(distance(pinned.crank)>1.78)return goal('crank');
      return w.stage==='wind'?goal('crank','wind','Hold to wind · '+Math.round(w.turns*100)+'%'):goal('wick','kindle','Strike match');
    }
    if(w.stage==='scan'){
      if(!outside()||player.z>-2.65)return goal('gallery');
      if(scope)return {};
      return {key:'scope',label:'Raise spyglass'};
    }
    return {};
  }
  function mark(spot) {
    const node=get('marker');
    node.hidden=!spot||!prefs.markers||!!climb;
    if(node.hidden)return;
    const dx=spot.x-player.x,dz=spot.z-player.z;
    const angle=angleDelta(Math.atan2(dx,-dz),player.yaw);
    camera.updateMatrixWorld();
    const ndc=spot.clone().project(camera);
    const edge=Math.abs(angle)>Math.PI/2||Math.abs(ndc.x)>.89||Math.abs(ndc.y)>.68;
    node.classList.toggle('edge',edge);
    let x=ndc.x,y=ndc.y,turn=0;
    if(edge){
      if(Math.abs(angle)>.45) {x=Math.sign(angle)*.88;y=0;turn=angle>0?0:180;}
      else{x=0;y=Math.sign(ndc.y)*.6;turn=y>0?-90:90;}
    }
    node.style.cssText='left:'+(x+1)*50+'%;top:'+(1-y)*50+'%;transform:translate(-50%,-50%) rotate('+(45+turn)+'deg)';
  }
  function hud(dt) {
    const w=night,stage=w.stage;
    const action=climb?{}:cue(), old=prompt;
    prompt=action.key||'';
    const place=climb?'Spiral stair':stage==='arrival'?'Harrow Sound':player.top?(outside()?'North gallery':'Lantern room'):outside()?'Harrow Island':'Watch office';
    text('location',place+'   /   Night '+chapter);
    const order=chapter===2?second.hud(w,scope,outside()):{};
    let task=order.task||titles[stage]||'';
    get('hud').classList.toggle('survey',atGlass(w)||onWatch(w));
    if(stage==='scan'&&outside()&&player.z<-2.65) task=(scope?'Hold the ship in view':'Look for the ship')+' · '+bearing(w.call.bearing*Math.PI/180);
    if(stage==='return')task=returnTask(player.top,outside());
    if(stage==='book'&&outside())task='Enter the lighthouse';
    if(climb)task=climb.down?'Descending to the office':'Ascending to the lantern';
    text('task',task);
    text('bearing',bearing(player.yaw)+'   '+['N','NE','E','SE','S','SW','W','NW'][((Math.round(player.yaw*8/tau)%8)+8)%8]);
    get('bearing').hidden=!!climb||stage==='arrival';
    get('use').hidden=!prompt;
    if(prompt){
      if(old!==prompt) get('use').innerHTML='<b>E</b><span></span>'+(prompt==='kindle'?'<div class="track"><div class="zone"></div><em></em></div>':'');
      get('use').querySelector('span').textContent=action.label;
      if(prompt==='kindle')get('use').querySelector('em').style.left=(dial(w.cycle)*100)+'%';
    }
    get('sender').hidden=stage!=='reply';
    get('touch').hidden=!!climb||['reply','course','passage'].includes(stage);
    get('receiver').hidden=!!climb||(!order.message&&stage!=='reply'&&!(scope&&stage==='scan'));
    if(order.message)text('receiver',order.message);
    get('scope').hidden=onWatch(w)||stage==='echo';
    get('pad').hidden=onWatch(w);
    if(scope&&stage==='scan'){
      let recorded='',elapsed=0;
      for(const part of w.call.code) {
        elapsed+=part==='.' ? .29 : .86;
        if(w.seen>=elapsed)recorded+=part;
        elapsed+=.45;
      }
      text('receiver',w.seen>0?'Receiving  '+symbols(recorded)+'  ·  '+Math.floor(w.seen/3.85*100)+'%':'Centre the vessel in the glass');
    }
    get('point').hidden=!!climb||stage==='passage'||stage==='reply'||stage==='arrival';
    text('hint',climb||stage==='arrival'?'':onWatch(w)?'Mouse or arrows   Steer    /    P   Pause':stage==='reply'?'':scope?'Q   Lower spyglass   ·   Arrows   Aim':stage==='passage'?'':'W A S D   Walk    /    Mouse or arrows   Look    /    J   Notes    /    P   Pause');
    for(const [key,mark] of [['short','.'],['long','-']])get(key).classList.toggle('flash',flashTime>0&&w.reply.endsWith(mark));
    messageTime-=dt;
    text('subtitle',messageTime>0?message:'');
    mark(action.spot);
  }
  function update(dt){
    if(modal())dt=0;
    time+=dt;
    if(!night){
      const portrait=camera.aspect<.95;
      fov(portrait?55:42);
      camera.position.set(-19,portrait?8.8:11,portrait?48:42);
      camera.lookAt(portrait?-1:-11,portrait?6.85:11,-5);
    }else if(active()){
      flashTime=Math.max(0,flashTime-dt);
      sceneCue(dt);
      if(climb)staircase(dt);
      else if(onWatch(night))second.cameraFor(night,camera,dt,keysHeld('ArrowRight')-keysHeld('ArrowLeft'));
      else if(['reply','course','passage'].includes(night.stage)){
        const a=night.call.bearing*Math.PI/180;
        const passage=night.stage==='passage';
        const hull=vessel.ship.position;
        const look=passage?Math.atan2(hull.x-player.x,player.z-hull.z):a;
        player.yaw=damp(player.yaw,player.yaw+angleDelta(look,player.yaw),5,dt);
        player.pitch=damp(player.pitch,passage?-.116-.284*smoothstep(night.elapsed,6,10):-.17,4,dt);
        // Look over the operator's shoulder, then follow the ship beyond the railing.
        if(passage||camera.aspect<1)camera.position.set(player.x,19.61,player.z);
        else {
          // Keep the eye outside the glazing even with the lamp swung all the way west.
          const offset=a+.73;
          camera.position.set(.84-.91*Math.sin(offset),19.48,-3.56+Math.min(.61,.91*Math.cos(offset)));
        }
        camera.rotation.set(player.pitch,-player.yaw,0,'YXZ');
      }else walk(dt);
      // Keep the bowsprit and stern in the glass when the vessel is centred.
      const scopeFov=Math.min(58,2*Math.atan(.353/Math.min(1,camera.aspect))*180/Math.PI);
      const closeFov=clamp(2*Math.atan(.327/camera.aspect)*180/Math.PI,22,68);
      const pullBack=closeFov+(Math.max(56,closeFov)-closeFov)*smoothstep(night.elapsed,5,10);
      const buoyFov=clamp(2*Math.atan(.168/Math.min(1,camera.aspect))*180/Math.PI,19,46);
      const target=night.stage==='arrival'?clamp(2*Math.atan(.54/camera.aspect)*180/Math.PI,32,75):
        night.stage==='escort'?clamp(2*Math.atan(.33/camera.aspect)*180/Math.PI,26,64):
        scope?(atGlass(night)?buoyFov:scopeFov):night.stage==='passage'?pullBack:70;
      fov(damp(camera.fov,target,10,dt));
      hud(dt);
    }
    weather=damp(weather,night ? (night.lit ? .98 : .66) : .35,.17,dt);
    const inside=night&&(!!climb||!outside());
    island.update(dt,time,!night||night.lit,night?.turns||0,flashTime>0,(night?.call?.bearing||0)*Math.PI/180,night&&second.focus(night));
    // Little of the sky reaches the masonry shaft. The glazed lantern room keeps its reflections.
    const enclosed=!!night&&(!!climb||(!outside()&&!player.top));
    // Drops this close are out of focus through the glass.
    ocean.update(dt,time,weather,inside||scope,prefs.flashes,chapter===2,enclosed);
    vessel.update(chapter===1?night:null,time,dt);
    channel.update(night,time);
    sound.update(time,inside,chapter===2?.14:weather,night?.lit,player.top);
  }
  title();
  return {update,player,get night(){return night;},get climb(){return climb;},get action(){return prompt;}};
}
