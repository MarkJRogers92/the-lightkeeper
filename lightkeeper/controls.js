export function controls(get,actions) {
  const canvas=get('world'), keys=new Set(), pad=get('pad'), stick=pad.firstElementChild;
  const input={keys,moveX:0,moveY:0,holding:false};
  let drag=null,joy=null;
  const up=()=>input.holding=false;
  const release=()=>{
    keys.clear(); up();drag=null;joy=null;
    input.moveX=input.moveY=0;
    stick.style.transform='';
  };
  input.release=release;
  document.addEventListener('pointerlockchange',()=>{
    if(!document.pointerLockElement&&actions.active()) actions.pause();
  });
  input.unlock=()=>{if(document.pointerLockElement===canvas)document.exitPointerLock();};
  input.lock=()=>{
    if(matchMedia('(pointer:coarse)').matches||!canvas.requestPointerLock||document.pointerLockElement)return;
    try{canvas.requestPointerLock()?.catch(()=>{});}catch{}
  };
  canvas.addEventListener('pointerdown',e=>{
    if(!actions.active())return;
    if(e.pointerType==='mouse'&&e.button===2) {actions.zoom();return;}
    canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas && actions.active()) actions.look(e.movementX,e.movementY);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!actions.active()||document.pointerLockElement||drag?.id!==e.pointerId)return;
    actions.look(e.clientX-drag.x,e.clientY-drag.y,e.pointerType!=='mouse');
    drag.x=e.clientX;drag.y=e.clientY;
  });
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.onlostpointercapture=()=>drag=null;
  function joystick(e){
    if(e.pointerId!==joy)return;
    const rect=pad.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width-.5,y=(e.clientY-rect.top)/rect.height-.5;
    const len=Math.max(.28,Math.hypot(x,y));
    input.moveX=x/len;input.moveY=-y/len;
    stick.style.transform='translate('+input.moveX*32+'px,'+(-input.moveY)*32+'px)';
  }
  pad.onpointerdown=e=>{joy=e.pointerId;pad.setPointerCapture(joy);joystick(e);};
  pad.onpointermove=joystick;
  pad.onlostpointercapture=()=>{if(joy!==null){joy=null;input.moveX=input.moveY=0;stick.style.transform='';}};
  const use=()=>{if(actions.active()){input.holding=true;actions.use();}};
  get('use').onpointerdown=e=>{e.preventDefault();get('use').setPointerCapture(e.pointerId);use();};
  get('use').onpointerup=get('use').onpointercancel=get('use').onlostpointercapture=up;
  get('use').onclick=e=>{if(e.detail===0){use();up();}};
  get('scope').onclick=actions.zoom;
  get('short').onclick=()=>actions.flash('.');
  get('long').onclick=()=>actions.flash('-');
  get('pause').onclick=actions.pause;
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==='Escape'&&!e.repeat){actions.pause();return;}
    if(!actions.active())return;
    keys.add(e.code);
    if(['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space'].includes(e.code))e.preventDefault();
    if(e.repeat)return;
    switch(e.code){
      case 'KeyE':case 'Space': use();break;
      case 'KeyQ': actions.zoom();break;
      case 'KeyJ': actions.journal();break;
      case 'KeyP': actions.pause();break;
      case 'Digit1':actions.flash('.');break;
      case 'Digit2':actions.flash('-');break;
    }
  });
  addEventListener('keyup',e=>{keys.delete(e.code);if(['KeyE','Space'].includes(e.code))up();});
  addEventListener('blur',()=>{release();if(actions.active())actions.pause();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&actions.active())actions.pause();});
  return input;
}
