import { MathUtils } from 'three/webgpu';
import { v } from './geometry.js';
import { angleDelta } from './watch.js';
import { bearings, crossing, cutterPose, echo, escort, focusTime, matched, observe, sightTime, strike, toRad, train } from './channel.js';

const marks=bearings.map(b=>v(55*Math.sin(toRad(b)),3.93,-3.35-55*Math.cos(toRad(b))));
const names=['336° W','024° E'];
const bell=v(-7.74,7.83,4.61),gate=v(0,7.37,4.7);
const pct=f=>Math.min(100,Math.floor(f*100))+'%';
const row=n=>'● '.repeat(n).trim();
export const onWatch=w=>w.stage==='escort'||w.stage==='arrival';
export const atGlass=w=>w.stage==='survey'||w.stage==='train';

export function secondWatch(player,island,sound,say,setScope,engine){
  const byRail=()=>player.top&&player.z< -2.79;
  const range=p=>Math.hypot(player.x-p.x,player.z-p.z);
  const aim=p=>Math.atan2(p.x-player.x,player.z-p.z);
  function ring(w){
    if(strike(w)){island.ring();sound.toll();}
    else say('Let the bell swing back.',.64);
  }
  function update(w,dt,scope,input){
    if(w.stage==='bell')w.elapsed+=dt;
    if(w.stage==='echo'){
      if(echo(w,dt))sound.toll(true);
      if(w.stage==='climb')say(w.echo===2?'Two strokes. The boy said to match them.':'Three strokes. The boy said to match them.',5);
      return;
    }
    if(atGlass(w)){
      const i=scope&&byRail()?marks.findIndex(p=>Math.abs(angleDelta(aim(p),player.yaw))<.088&&
        Math.abs(player.pitch+Math.atan2(19.615-p.y,range(p)))<.095):-1;
      if(w.stage==='survey'){
        const count=observe(w,i,dt);
        if(count){
          setScope(false);sound.click();input.release();
          say(names[i]+' · '+count+' flashes recorded.',2.25);
        }
      }else if(train(w,i,input.holding,dt)){
        setScope(false);sound.horn();input.release();
        player.yaw=cutterPose(w).yaw;
        say('Keep the boat in the beam. Steer left and right.',3.6);
      }
    }else if(w.stage==='escort'){
      const prior=w.way;
      escort(w,player.yaw,dt);
      if(w.way>=9&&prior<9)say(matched(w)?'There’s a child in the bow. Who’s rowing?':'The oars are tied down. There’s nobody aboard.',4);
      if(w.stage==='arrival'){engine.finish.cut();sound.toll(true);say('',0);}
    }else if(w.stage==='arrival'){
      w.elapsed+=dt;
      if(w.elapsed>=6.96){
        engine.finish.cut();
        w.stage='lastBell';island.ring();sound.toll();
        say('That came from the west bell. Someone’s ashore.',4.7);
      }
    }
  }
  function cue(w,scope,pinned,outside){
    if(w.stage==='bell'||w.stage==='lastBell'){
      if(player.top){
        if(outside)return {spot:pinned.hatch};
        return {spot:pinned.head,key:range(pinned.head)<1.97?'descend':'',label:'Descend the stair'};
      }
      if(range(bell)<2.92)return w.stage==='bell'?
        {spot:bell,key:'ring',label:'Pull the bell rope · '+w.strokes+' / 3'}:
        {spot:bell,key:'listen',label:'Listen at the bell'};
      if(!outside||player.x>-.7&&player.z<4.37)return {spot:gate};
      return {spot:bell};
    }
    if(w.stage==='climb'&&outside&&Math.abs(player.x)>.45)return {spot:gate};
    if(atGlass(w)){
      if(!byRail())return {spot:pinned.gallery};
      const next=w.stage==='survey'?w.read.findIndex(t=>t<sightTime):-1;
      const spot=next<0?null:marks[next];
      if(!scope)return {spot,key:'scope',label:'Raise spyglass'};
      if(w.stage==='train'&&w.target>=0)return {key:'train',label:'Hold to aim the beam · '+pct(w.trained/focusTime)};
      return {spot:w.target===-1?spot:null};
    }
    if(w.stage==='echo'||onWatch(w))return {};
  }
  function hud(w,scope,outside){
    const s=w.stage;
    if(s==='bell'||s==='lastBell'){
      if(player.top)return {task:outside?'Go back through the north doorway':'Descend the spiral stair'};
      return {task:range(bell)<2.92?(s==='bell'?'Sound three slow strokes':'Find the voice at the bell'):
        outside?'Follow the path west to the bell':'Go out the south door to the bell'};
    }
    if(s==='echo')return {task:'Count the answering strokes',message:w.heard?'From the sea   '+row(w.heard):'Listening…'};
    if(s==='climb'&&outside)return {task:'Return to the lighthouse'};
    if(atGlass(w)){
      if(!byRail())return {task:'Step out onto the north gallery'};
      const i=w.target;
      if(s==='survey'){
        const seen=w.read.filter(t=>t===sightTime).length, next=w.read.findIndex(t=>t<sightTime);
        return {task:seen?'Read the other buoy · '+names[next]:'Read both buoys · 336° and 024°',
          message:i>=0?names[i]+'  ·  '+(w.read[i]===sightTime?w.counts[i]+' flashes logged':pct(w.read[i]/sightTime)+'   '+row(Math.min(w.counts[i],1+Math.floor(w.read[i]/.79)))):
            scope?'Centre a buoy in the glass':'Look just below the horizon'};
      }
      return {task:'Choose the light that answered · '+w.echo+' strokes',
        message:names[0]+'  '+row(w.counts[0])+'     /     '+names[1]+'  '+row(w.counts[1])};
    }
    if(s==='escort')return {task:'Guide the boat in · '+pct(w.way/crossing),message:w.tracking?'On course  ·  Steer left and right':
      angleDelta(cutterPose(w).yaw,player.yaw)>0?'Turn right   ⟶':'⟵   Turn left'};
    if(s==='arrival')return {task:'Watch the boat'};
    return {};
  }
  function cameraFor(w,camera,dt,turn){
    const pose=cutterPose(w);
    // Keep the vertical range set mechanically. The player controls azimuth.
    if(w.stage==='arrival'){
      // Move down to water level for the arrival.
      const t=w.elapsed;
      player.yaw=pose.yaw;
      player.pitch=-.29;
      camera.position.set(pose.x+9.35-t*.177,3.22,pose.z+6.27+t*.19);
      camera.lookAt(pose.x,1.32,pose.z);
      return;
    }
    player.yaw+=turn*dt*.54;
    player.pitch=MathUtils.damp(player.pitch,pose.pitch-.038,8,dt);
    const reach=MathUtils.smoothstep(w.way,0,2.6);
    camera.position.set(player.x*(1-reach),19.76+.34*reach,player.z+(-4.04-player.z)*reach);
    camera.rotation.set(player.pitch,-player.yaw,0,'YXZ');
  }
  function focus(w){
    if(w.stage==='train'&&w.trained>0)return {yaw:player.yaw,pitch:player.pitch};
    if(onWatch(w))return {yaw:player.yaw,pitch:cutterPose(w).pitch};
    return null;
  }
  return {update,ring,cue,hud,cameraFor,focus};
}
