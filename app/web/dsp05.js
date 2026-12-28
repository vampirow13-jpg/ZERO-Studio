/* One media-element route only. Side chains are fed from pre-fader buses (no feedback). */
(()=>{
'use strict';
let monitorMute=false;let ctx=null,master=null,fader=null,starting=null,ready=false,active=false,reported=false,generation=0;const edges=new WeakMap(),clips=new Map(),buses=new Map(),meters=new Map();
let desiredOutput='';async function setOutput(id=''){desiredOutput=String(id||'');if(!ctx)return;if(!ctx.setSinkId){if(desiredOutput)status(tr('Выбор выхода недоступен; используется системный выход','Device selection unavailable; system output is active'));return}try{if(ctx.sinkId!==desiredOutput)await ctx.setSinkId(desiredOutput)}catch{try{await ctx.setSinkId('')}catch{}status(tr('Выбранный аудиовыход недоступен. Используется системный; проверьте настройки звука.','Selected output is unavailable. Using the system output; check audio settings.'))}}
const kernel=()=>globalThis.ZeroAudioKernel,db=x=>20*Math.log10(Math.max(1e-7,x));
function config(owner,meta){return kernel().settings(owner,meta)}
function mk(owner,info={},isMaster=false){let params=config(owner,info),n=new AudioWorkletNode(ctx,'zero-rack-05',{numberOfInputs:2,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,channelCountMode:'explicit',processorOptions:{settings:params,ms:info.ms||0,master:isMaster}}),o={n,owner,info,id:isMaster?'master':owner.id,stamp:JSON.stringify(params),param:params};n.port.onmessage=e=>{let d=e.data;meters.set(o.id,{reduction20:d.reduction20,channels:[db(d.left??d.peak),db(d.right??d.peak)],peak:d.peak,rms:d.rms,db:db(d.rms),peakDb:db(d.peak),at:performance.now()})};return o}
function update(o,owner,meta,now){o.owner=owner;o.info={...o.info,...meta};let p=config(owner,o.info),key=JSON.stringify(p);if(key!==o.stamp){o.stamp=key;o.param=p;o.n.port.postMessage({p,immediate:!!now})}}
function ensureBus(t){let b=buses.get(t.id);if(!b){b=mk(t,{ms:pos});b.input=ctx.createGain();b.input.channelCount=2;b.input.connect(b.n);b.n.connect(master.n);buses.set(t.id,b)}return b}
function sidechain(b,t){let id=t.audio05?.duckSource;if(id===b.side)return;if(b.side&&buses.has(b.side)){try{buses.get(b.side).input.disconnect(b.n,0,1)}catch{}}b.side=null;let other=P.tracks.find(x=>x.id===id&&x.id!==t.id);if(other){ensureBus(other).input.connect(b.n,0,1);b.side=id}}
function onError(e){if(!reported){reported=true;status(tr('Звук не запущен: ','Audio could not start: ')+(e.message||e))}}
async function start(){active=true;let g=++generation;try{if(!ctx){ctx=new AudioContext({sampleRate:48000,latencyHint:'interactive'});void setOutput(window.ZeroSettings?.values.outputId||desiredOutput);starting=ctx.audioWorklet.addModule('/worklet05.js').then(()=>{master=mk(P.master||{}, {},true);fader=ctx.createGain();fader.gain.value=0;master.n.connect(fader).connect(ctx.destination);ready=true})}let resume=ctx.resume();await Promise.all([starting,resume]);if(g!==generation||!active)return;fader.gain.cancelScheduledValues(ctx.currentTime);fader.gain.setTargetAtTime(monitorMute?0:1,ctx.currentTime,.004);update(master,P.master||{},{});master.n.port.postMessage({ms:pos,reset:true});for(let b of buses.values())b.n.port.postMessage({ms:pos,reset:true});}catch(e){onError(e)}}
function stop(){for(const id of activeBeds.keys())stopBed(id);active=false;generation++;if(fader){fader.gain.cancelScheduledValues(ctx.currentTime);fader.gain.setTargetAtTime(0,ctx.currentTime,.002)}for(let c of clips.values()){c.running=false;c.n.port.postMessage({active:false})}}
function route(m,c,t,a,local,joins,shouldPlay){if(a.kind!=='audio'&&!a.hasAudio)return false;if(c.detach05||c.muted||t.muted){
  const e=edges.get(m);if(e?.running){e.running=false;e.n.port.postMessage({active:false})}
  m.muted=true;return true
 }if(!ready){if(shouldPlay)m.muted=true;return !!shouldPlay}const solo=P.tracks.some(r=>r.solo);let enabled=shouldPlay&&!c.detach05&&!c.muted&&c.enabled!==false&&!t.muted&&(!solo||t.solo),meta={duration:c.duration,joinIn:joins?.incoming?.get(c.id)?.duration||0,joinOut:joins?.outgoing?.get(c.id)||0};let e=edges.get(m),b=ensureBus(t);
 if(!e){try{e=mk(c,{...meta,ms:local});let source=ctx.createMediaElementSource(m);source.connect(e.n).connect(b.input);e.src=source;e.bus=t.id;e.running=false;e.last=null;let prev=clips.get(c.id);if(prev){prev.src.disconnect();prev.n.disconnect();prev.n.port.close()}clips.set(c.id,e);edges.set(m,e)}catch(x){onError(x);m.muted=true;return true}}
 if(e.bus!==t.id){e.n.disconnect();e.n.connect(b.input);e.bus=t.id}
 let now=ctx.currentTime,change=(!e.last||Math.abs(local-(e.last.pos+1000*(now-e.last.t)))>75||e.running!==enabled);
 if(change||e.owner!==c){update(e,c,meta);if(change)e.n.port.postMessage({ms:local,active:enabled,reset:true});e.last={pos:local,t:now}}e.running=enabled;
 if(b.owner!==t||!b.checked||now-b.checked>.17){update(b,t,{});sidechain(b,t);b.checked=now}if(!e.checked||now-e.checked>.1){update(e,c,meta);e.checked=now}
 // createMediaElementSource reroutes the element; muting its element would mute the only signal.
 m.muted=false;m.volume=1;return true
}
/* Weather is a property of its FX layer. Splits, edits, mute and undo keep the same source clock. */
const beds=new Map(),loading=new Set(),activeBeds=new Map();let bedWorker;
function preloadWeather(mode){
 if(beds.has(mode)||loading.has(mode))return;
 if(!bedWorker){
  bedWorker=new Worker('/weather-audio19.js');
  bedWorker.onmessage=({data})=>{
   loading.delete(data.mode);beds.set(data.mode,data.channels);
   if(beds.size>6){
    const busy=new Set(P.clips.filter(c=>c.weather17?.sound19&&c.enabled!==false&&pos>=c.start&&pos<c.start+c.duration).map(c=>c.weather17.mode));
    for(const key of beds.keys())if(!busy.has(key)&&key!==data.mode){beds.delete(key);break}
   }
  };
  bedWorker.onerror=()=>{loading.clear();bedWorker.terminate();bedWorker=null;onError(Error('Фон погоды недоступен'))}
 }
 loading.add(mode);bedWorker.postMessage(mode)
}
function stopBed(id){
 const o=activeBeds.get(id);if(!o)return;
 const now=ctx.currentTime;o.g.gain.cancelScheduledValues(now);o.g.gain.setTargetAtTime(0,now,.003);
 o.node.stop(now+.017);activeBeds.delete(id)
}
function weather(c,lane,ms,used,rate){
 const w=c.weather17;
 if(!w.sound19||lane.hidden||lane.muted||c.muted||P.tracks.some(t=>t.solo&&t.id!==lane.id))return;
 let o=activeBeds.get(c.id);
 if(!o)preloadWeather(w.mode);
 if(!active||!ready||!playing||rate<=0)return;
 const now=ctx.currentTime,offset=ms/1000,level=10**(clamp(w.db19??-9,-48,6)/20);
 if(o&&(o.mode!==w.mode||o.bus!==lane.id||o.rate!==rate||Math.abs(offset-o.offset-(now-o.at)*rate)>.115)){
  stopBed(c.id);o=null
 }
 if(!o){
  const samples=beds.get(w.mode);if(!samples)return;
  if(Array.isArray(samples)){
   const b=ctx.createBuffer(2,samples[0].length,48000);b.copyToChannel(samples[0],0);b.copyToChannel(samples[1],1);beds.set(w.mode,b)
  }
  const node=ctx.createBufferSource(),g=ctx.createGain();
  node.buffer=beds.get(w.mode);node.loop=true;node.playbackRate.value=rate;
  node.connect(g);g.connect(ensureBus(lane).input);g.gain.value=0;node.onended=()=>{node.disconnect();g.disconnect()};
  node.start(now,offset%node.buffer.duration);
  o={node,g,bus:lane.id,mode:w.mode,offset,at:now,rate};activeBeds.set(c.id,o)
 }
 if(o.level!==level){o.level=level;o.g.gain.setTargetAtTime(level,now,.01)}
 used.add(c.id)
}
function endFrame(ids){for(const id of activeBeds.keys())if(!ids.has(id))stopBed(id);if(!ready)return;for(let [id,e] of clips){if(!ids.has(id)&&e.running){e.running=false;e.n.port.postMessage({active:false})}if(!ids.has(id)&&!P.clips.some(x=>x.id===id)){e.n.disconnect();e.src.disconnect();e.n.port.close();clips.delete(id);meters.delete(id)}}for(let [id,b] of buses)if(!P.tracks.some(t=>t.id===id)){b.input.disconnect();b.n.disconnect();b.n.port.close();buses.delete(id);meters.delete(id)}}
function set(owner){if(!ready||!owner)return;let e=clips.get(owner.id)||buses.get(owner.id)||(owner===P.master?master:null);if(e){update(e,owner,e.info);if(buses.has(owner.id))sidechain(e,owner)}}
function meter(id='master'){const v=meters.get(id);return active&&v&&performance.now()-v.at<300?v:{peak:0,rms:0,db:-140,peakDb:-140}}
function release07(m){
 const e=edges.get(m);if(!e)return;
 e.src.disconnect();e.n.disconnect();e.n.port.close();edges.delete(m);
 if(clips.get(e.id)===e){clips.delete(e.id);meters.delete(e.id)}
}
function transfer09(m,next,local,parked=false){
 const e=edges.get(m);if(!e||e.id===next)return;
 if(clips.get(e.id)===e)clips.delete(e.id);
 meters.delete(e.id);e.id=next;clips.set(next,e);
 if(parked){e.running=false;e.last=null;e.n.port.postMessage({active:false,ms:0});return}
 e.last={pos:local,t:ctx.currentTime};e.n.port.postMessage({ms:local})
}
window.ZeroDSP={weather,setOutput,release07,transfer09,setMonitorMute05(value){monitorMute=!!value;if(ctx&&fader)fader.gain.setTargetAtTime(active&&!monitorMute?1:0,ctx.currentTime,.01)},start,stop,set,route,endFrame,meter,measure:async(asset,start=0,length=0,progress=null,signal=null)=>{let j=await(await api('/api/zero/dsp/start',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({asset,start,length})})).json(),cancel=()=>fetch('/api/zero/dsp/cancel?id='+j.id,{method:'POST',body:'{}'}).catch(()=>{});if(signal?.aborted)cancel();signal?.addEventListener('abort',cancel,{once:true});try{while(j.status==='running'){progress?.(j.progress);await new Promise(r=>setTimeout(r,90));j=await(await api('/api/zero/dsp/job?id='+j.id)).json()}if(j.status!=='done')throw Error(j.error||tr('Анализ отменён','Analysis cancelled'));progress?.(1);return j.result}finally{signal?.removeEventListener('abort',cancel)}},get ready(){return ready},get audioContext(){return ctx},get outputNode(){return fader},get diagnostic(){return {ready,active,sampleRate:ctx?.sampleRate||0,weather:activeBeds.size,state:ctx?.state||'cold',clips:clips.size,buses:buses.size}}};
})();
