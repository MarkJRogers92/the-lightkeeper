import { matched, sightTime } from './channel.js';
const help=`<div class="row"><span>W A S D</span> Walk · Shift to hurry</div>
<div class="row"><span>Mouse / arrows</span> Look around</div>
<div class="row"><span>E / Space</span> Use the marked object</div>
<div class="row"><span>Q / right click</span> Raise the spyglass</div>
<div class="row"><span>1 / 2</span> Send short / long</div>
<div class="row"><span>J / P</span> Notes / pause</div>
<p>Follow the gold diamond. On a touch screen, walk with the left pad, drag to look and tap the prompts.</p>`;
const notes=`<p>Wind the clockwork fully, then strike the wick when the needle crosses the green band.</p>
<p>Look north from the gallery. If a vessel calls, hold her in the spyglass. Repeat her three flashes with the shutter lamp before giving a course.</p>
<p><strong>The western shoals are called the Teeth.</strong> A packet went down there forty years ago tonight. There’s deep water to the east.</p>`;
export function interfaceFor(get,engine,sound,prefs,actions){
  const panel=get('panel');
  let back=null;
  function hide(){
    panel.hidden=true;
    back=null;
    sound.pause(false);
    if(actions.inGame())actions.resume();
  }
  function show(tag,title,body,buttons,escape=hide){
    actions.interrupt();
    back=escape;
    sound.pause(true);
    get('tag').textContent=tag;
    get('heading').textContent=title;
    get('copy').innerHTML=body;
    const group=get('actions');group.replaceChildren();
    buttons.forEach(([text,run],i)=>{
      const b=document.createElement('button');
      b.textContent=text;
      if(!i)b.className='primary';
      b.onclick=()=>{sound.unlock();run();};
      group.append(b);
    });
    panel.hidden=false;
    panel.scrollTop=0;
    group.firstElementChild.focus({preventScroll:true});
  }
  function guide(){
    const close=actions.inGame()?pause:hide;
    show('Field guide','Keeping watch',help,[['Understood',close]],close);
  }
  function journal(first=false) {
    const w=actions.night();
    if(w?.number===2){
      const course=w.prior==='west'?'My name is still in the list of the drowned.':'All ninety-two names are gone.';
      const count=i=>w.read[i]===sightTime?w.counts[i]+' flashes':'—';
      const track=w.heard===w.echo?'<p><strong>Answer from the sea · '+w.echo+' strokes</strong></p><div class="row"><span>West · 336°</span>'+count(0)+'</div><div class="row"><span>East · 024°</span>'+count(1)+'</div>':'';
      const close=()=>{if(first)actions.signIn();hide();};
      show('Watch register   /   30 October','The answering bell',
        '<p>Last night I sent the Meridian '+w.prior+'. '+course+' A boy has written in the margin.</p>'+
        '<p>“Three pulls on the west bell, please. Count what comes back. I’ll flash the same number from my buoy.”</p>'+
        '<p>Take both readings with the spyglass on the north gallery. Hold the light on one buoy, then steer it left and right to bring the boat in.</p>'+track,
        [[first?'Take the watch':'Close journal',close]],first?null:close);
      return;
    }
    const close=()=>{if(first)actions.signIn();hide();};
    show('Watch register   /   29 October','Orders for the night',notes,[[first?'Take the watch':'Close journal',close]],first?null:close);
  }
  function setting(){
    const close=actions.inGame()?pause:hide;
    show('Afterglow   /   '+(engine.webgpu?'WebGPU':'WebGL 2'),'Settings',
      '<label>Detail<select id="detail">'+['low','medium','high','ultra'].map(q=>'<option '+(engine.quality===q?'selected':'')+'>'+q+'</option>').join('')+'</select></label>'+
      [['muted','Mute sound'],['flashes','Lightning flashes'],['smooth','Camera sway & stair turns'],['lock','Capture mouse for free look'],['markers','Objective markers']].map(([k,l])=>'<label>'+l+'<input id="'+k+'" type="checkbox" '+(prefs[k]?'checked':'')+'></label>').join(''),
      [['Done',close]], close);
    get('detail').onchange=e=>{engine.setQuality(e.target.value);prefs.quality=engine.quality;actions.save();};
    for(const box of get('copy').querySelectorAll('input'))box.onchange=()=>{prefs[box.id]=box.checked;actions.save();};
  }
  function pause(){
    show('Harrow Light','Watch paused','',[
      ['Resume',hide],['Settings',setting],['Controls',guide],['Notes',()=>journal()],
      ['End watch',()=>show('Leave the station','End this watch?','<p>Your progress on this night will be lost.</p>',[['Keep playing',hide],['Return to title',()=>{actions.title();hide();}]],pause)]
    ]);
  }
  function course(){
    show('Incoming   /   S.S. Meridian','“Which passage?”',`<p>The voice tube on the gallery crackles. A boy speaks through it, although the other end is downstairs.</p><p>“Ninety-two souls aboard. The master wants to know which way to turn.”</p>`,
    [['Signal east',()=>{actions.route('east');hide();}],['Signal west',()=>{actions.route('west');hide();}],['Check notes',()=>show('Watch register','Orders for the night',notes,[['Back to lamp',course]],course)]],null);
  }
  function restart(n){
    actions.title(n);hide();actions.begin(n);
  }
  function finishTwo(w,ring){
    const found=matched(w);
    actions.finishBell(ring);
    const headline=ring?(found?'One more aboard':'The relief keeper'):(found?'A light offshore':'The empty coat');
    const last=ring?(found?
      'A small wet hand takes mine. By morning there are two sets of footprints on the steps and a boy asleep by the stove. He gives his name as Tom Vale, lamp boy. No one thought to put him on the manifest.':
      'Something pulls back. Through the office window I see myself at the desk, signing the register. He closes the door against the cold. My hands pass straight through the latch.'):
      (found?'I bind the rope tight. The boy nods once and steps backward into the dark. At dawn there is a third light in the channel. It moves a little closer every time I blink.':
      'I lash the rope to the post. At dawn I find my own coat, buttoned up and soaked through, hanging from the clapper. Far out in the fog, a boy is still counting.');
    const change=found&&ring?(w.prior==='west'?'In the wreck ledger my name is crossed out.':'The corrected passenger count reads ninety-three.'):'The bell is quiet now.';
    show('Night two complete   /   Harrow Light',headline,'<p>'+last+'</p><p><strong>'+change+'</strong></p>',
      [['Replay night two',()=>restart(2)],['Return to title',()=>{actions.title();hide();}]],null);
  }
  function lastBell(w){
    show('The west bell   /   04.16','One final pull?',
      '<p>'+(matched(w)?'The boy stands beside the bell. On his collar, in faded gold thread, I can just make out the word Meridian.':'No one came ashore. My own voice calls to me from the fog.')+'</p><p>“Ring once and I can come inside.”</p>',
      [['Ring the bell',()=>finishTwo(w,true)],['Tie off the rope',()=>finishTwo(w,false)],['Step away',hide]]);
  }
  function end(w){
    const safe=w.course==='east';
    const last=safe?
      'The register is open to 29 October 1872. The entry for the Meridian has changed. Where it once read “lost with all hands”, the ink now reads “passed safely east”.':
      'The register is open to 29 October 1872. The Meridian went down on the Teeth with ninety-two aboard. The order that sent her west is signed in your hand.';
    show('Night one complete   /   '+(safe?'East passage':'The Teeth'),safe?'A fair passage':'The ninety-third',
    '<p>'+last+'</p><p><strong>'+(safe?'Ninety-two names slowly fade from the page.':'A fresh line appears below the list of the dead. It bears your name.')+'</strong></p>',
    [['Continue to night two',()=>restart(2)],['Replay night one',()=>restart(1)],['Return to title',()=>{actions.title();hide();}]],null);
  }
  get('settings').onclick=setting;
  get('guide').onclick=guide;
  get('volume').onclick=()=>{prefs.muted=!prefs.muted;actions.save();sound.unlock();sound.bell();};
  get('night1').onclick=()=>actions.select(1);
  get('night2').onclick=()=>actions.select(2);
  get('begin').onclick=()=>actions.begin();
  return {journal,course,end,lastBell,pause:()=>{if(!panel.hidden)back?.();else if(actions.inGame())pause();}};
}
