// Original synthesized Web Audio engine, gearbox and driving effects.
export function createEngineAudioPreview(engine) {
 const AC=globalThis.AudioContext??globalThis.webkitAudioContext;
 if(!AC) throw new Error("Web Audio is not supported in this browser.");
 if(!engine?.sound||!engine.rpmLimit) throw new Error("Engine sound profile is missing.");
 const ctx=new AC(), master=ctx.createGain(), comp=ctx.createDynamicsCompressor(), filter=ctx.createBiquadFilter(), oscs=[];
 const p=engine.sound; let stopped=false;
 master.gain.value=.0001; comp.threshold.value=-22; comp.ratio.value=3.5; filter.type="lowpass"; filter.Q.value=.9;
 filter.connect(comp); comp.connect(master); master.connect(ctx.destination);
 const freq=(rpm,m=1)=>Math.max(24,rpm/60*p.firingRate*m);
 for(const layer of [{type:"sawtooth",m:1,g:.055+p.rasp*.035},{type:"triangle",m:.5,g:.045+p.lowEnd*.075},{type:"square",m:2,g:.008+p.rasp*.012}]){
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=layer.type;o.frequency.value=freq(900,layer.m);g.gain.value=layer.g;o.connect(g);g.connect(filter);o.start();oscs.push({o,layer});
 }
 function tone(f0,f1,dur,vol,type="sawtooth"){if(stopped)return;const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.02);}
 function noise(dur,vol,hz=1400){if(stopped)return;const n=Math.floor(ctx.sampleRate*dur),b=ctx.createBuffer(1,n,ctx.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=b;f.type="highpass";f.frequency.value=hz;g.gain.setValueAtTime(vol,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+dur);s.connect(f);f.connect(g);g.connect(master);s.start();}
 return Object.freeze({
  async start(){if(stopped)throw new Error("Sound session has stopped.");await ctx.resume();master.gain.setTargetAtTime(.7,ctx.currentTime,.1);},
  setRpm(rpm,throttle=0){if(stopped)return;const r=Math.max(750,Math.min(engine.rpmLimit,rpm));for(const {o,layer} of oscs)o.frequency.setTargetAtTime(freq(r,layer.m),ctx.currentTime,.055);filter.frequency.setTargetAtTime(480+r*(1.05+p.rasp)+throttle*900,ctx.currentTime,.09);master.gain.setTargetAtTime(.48+throttle*.22,ctx.currentTime,.12);},
  playEffect(name,intensity=1){const v=Math.max(.2,Math.min(1,intensity));if(name==="shift"){tone(185,68,.13,.22*v);tone(620,260,.07,.09*v,"square");}else if(name==="skid")noise(.24,.12*v,1800);else if(name==="brake")noise(.12,.055*v,900);else if(name==="backfire")tone(95,28,.19,.2*v,"square");},
  async stop(){if(stopped)return;stopped=true;master.gain.setTargetAtTime(.0001,ctx.currentTime,.06);await new Promise(r=>setTimeout(r,220));for(const {o} of oscs)o.stop();await ctx.close();}
 });
}
