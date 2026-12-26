// Synthesize the wind, swells and mechanical sounds from noise and resonances.
// No recordings, network requests or permission to access a microphone.
export function soundscape() {
  let ctx, master, effects, weather, noise, outdoor, muted=false, paused=false, nextTick=0;
  const partials=[[116,.145],[234,.205],[277,.084],[351,.069],[478,.051],[636,.039],[1029,.017]];
  const target=(p,value,time=.11)=>p.setTargetAtTime(value,ctx.currentTime,time);
  function volume() {
    if(!ctx)return;
    target(master.gain,muted||paused?0:.69);
    target(effects.gain,muted?0:.66);
  }
  function voice(freq,volume,duration,type='sine',delay=0,fall=1,output=master) {
    if(!ctx||muted||(paused&&output===master))return;
    const now=ctx.currentTime+delay, g=ctx.createGain(), o=ctx.createOscillator();
    o.type=type;o.frequency.setValueAtTime(freq,now);
    o.frequency.exponentialRampToValueAtTime(freq*fall,now+duration);
    g.gain.setValueAtTime(0,now);
    g.gain.linearRampToValueAtTime(volume,now+Math.min(.08,duration*.065));
    g.gain.exponentialRampToValueAtTime(.0001,now+duration);
    o.connect(g).connect(output);o.start(now);o.stop(now+duration+.1);
  }
  function wash(band,width,gain,seconds,output,delay=0) {
    const now=ctx.currentTime+delay;
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),mix=ctx.createGain();
    src.buffer=noise;src.loop=true;
    filter.type='bandpass';filter.frequency.value=band;filter.Q.value=width;
    src.connect(filter).connect(mix).connect(output);src.start(now,Math.random()*4);
    if(seconds){
      mix.gain.setValueAtTime(0,now);
      mix.gain.linearRampToValueAtTime(gain,now+Math.min(seconds/9,.16));
      mix.gain.exponentialRampToValueAtTime(.0001,now+seconds);
      src.stop(now+seconds+.06);
    } else mix.gain.value=gain;
    return {filter,mix};
  }
  return {
    unlock() {
      if(!ctx) {
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio)return;
        ctx=new Audio();effects=ctx.createGain();effects.gain.value=.66;effects.connect(ctx.destination);master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
        noise=ctx.createBuffer(2,ctx.sampleRate*8,ctx.sampleRate);
        for(let i=0;i<2;i++) {
          const data=noise.getChannelData(i);
          for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1;
        }
        outdoor=ctx.createGain();outdoor.connect(master);
        weather=[wash(230,.54,.46,0,outdoor),wash(645,3.2,.09,0,outdoor),wash(3400,.5,.047,0,outdoor)];
        wash(83,.66,.26,0,master);
        volume();
      }
      ctx.resume().catch(()=>{});
    },
    mute(flag){muted=flag;volume();},
    pause(flag){paused=flag;volume();},
    update(t,inside,storm,lit,top) {
      if(!ctx||muted||paused)return;
      target(outdoor.gain,inside ? .22 : .9,.3);
      target(weather[0].mix.gain,.38+.18*Math.sin(t*.85)+storm*.2);
      target(weather[1].filter.frequency,450+Math.sin(t*.76)*120+Math.sin(t*.23)*141);
      target(weather[2].mix.gain,.022+storm*.081);
      if(t>nextTick&&lit&&top) {voice(1470,.013,.056);voice(633,.028,.072);nextTick=t+.69;}
    },
    step(wood) {
      if(!ctx)return;
      voice(wood?109:72,.085,.16,'sine',0,.59);
      wash(wood?526:1830,.7,.075,.17,master);
    },
    click(){voice(520,.035,.069,'triangle');voice(133,.085,.12);},
    spark(){if(ctx)wash(3100,.92,.19,.65,master);voice(82,.145,1.5);},
    ratchet(){voice(846,.04,.108,'triangle');voice(1720,.023,.063);voice(276,.069,.142,'sine',0,.55);},
    // The last choice is made with the game paused and the wind faded out.
    signOff(ring){
      if(!ctx||muted)return;
      if(ring)for(const [f,g] of partials)
        voice(f,g,5.2,'sine',0,.995,effects);
      else wash(616,.91,.18,.72,effects);
    },
    toll(distant=false){
      if(!ctx)return;
      const level=distant?.39:1;
      if(!distant)wash(1367,.81,.17,.34,master);
      for(const [f,g] of partials)
        voice(f,level*g,distant?3.4:5.2,'sine',0,.995);
    },
    bell(){for(const [f,g] of [[484,.09],[731,.044],[1021,.028],[1477,.017],[2911,.009]]) voice(f,g,3.6);},
    horn(){for(const f of [87,91,174,261])voice(f,.068,4.3,'triangle',.08,.967);},
    thunder() {if(!ctx)return;wash(114,.35,1.06,3.6,master);wash(64,.72,1.53,6.5,master,.3);wash(780,.45,.125,1.43,master);},
  };
}
