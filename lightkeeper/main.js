import { createEngine, createLoader, forgeBatch, LOOKS } from '../vendor/afterglow/index.js';
import { tower } from './tower.js';
import { seascape } from './sea.js';
import { meridian } from './meridian.js';
import { soundscape } from './sound.js';
import { flotilla } from './flotilla.js';
import { watch } from './game.js';

const get=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
async function main() {
  const progress=s=>get('status').textContent=s;
  const prefs={lock:true,flashes:true,markers:true,muted:false,smooth:!matchMedia('(prefers-reduced-motion: reduce)').matches};
  try{Object.assign(prefs,JSON.parse(localStorage.getItem('harrow-options')));}catch{}
  const engine=await createEngine({canvas:get('world'),far:610,forceWebGL:params.has('webgl'),quality:params.get('quality')||prefs.quality||'auto',look:{
    ...LOOKS.harbor, key:-3.45,adapt:.17,exposure:.25,contrast:1.18,bloom:.29,bloomFrom:1.05,grain:.021,vignette:.38
  }});
  // Avoid the wattage of an uncapped 3D title screen in a background tab.
  document.addEventListener('visibilitychange',()=>{engine.paused=document.hidden;});
  const loader=createLoader(engine);
  progress('Polishing the brass and glass…');
  const names=['optic','crown','watchdesk','lantern','barrel','meridian','mariner','semaphore','fogbell','whistler','pinnace','lampboy'];
  const [sets,...models]=await Promise.all([forgeBatch({timber:512,floorboards:512,brick:1024,plaster:1024,paving:512,basalt:768},{seed:64,cache:'harrow-v3'}), ...names.map(n=>loader.loadModel('./models/'+n+'.glb'))]);
  loader.dispose();
  const assets=Object.fromEntries(names.map((k,i)=>[k,models[i]]));
  progress('Setting the lantern…');
  const sound=soundscape();
  const island=tower(engine,sets,assets);
  const sea=seascape(engine,sets,()=>sound.thunder());
  const vessel=meridian(engine.scene,sea.sea,assets);
  const channel=flotilla(engine.scene,sea.sea,assets);
  const game=watch(engine,island,sea,vessel,sound,prefs,channel);
  const {update}=game;
  await engine.warmUp(update,4,{includeOffscreen:true,progress});
  get('load').hidden=true;get('begin').disabled=false;
  engine.start(update);
  if(import.meta.env.DEV) window.watchTest={engine,sea,island,game,vessel,channel};
}
main().catch(e=>{get('status').textContent='The watch could not start. '+e.message;console.error(e);});
