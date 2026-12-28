'use strict';
// No external modules. Used by the bundled Electron in Node mode, not another GUI window.
const fs=require('node:fs'),{Rack,settings}=require('./web/dsp05-kernel.js');
const weather=require('./web/weather-audio19.js'),beds=new Map();
const p=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),rate=48000,block=512;
const stereo=()=>[new Float32Array(block),new Float32Array(block)],inputs=new Map(),buses=new Map(),tmap=new Map();
const usedTracks=new Set(p.clips.map(c=>c.owner.track));for(const t of p.tracks.filter(t=>usedTracks.has(t.id))){inputs.set(t.id,stereo());let b=new Rack(rate,settings(t));b.resetTime(p.startMs);buses.set(t.id,b);tmap.set(t.id,t)}
const out=fs.openSync(p.output,'w'),master=new Rack(rate,settings(p.master),true);master.resetTime(p.startMs);let clips=p.clips.map(c=>({...c,fd:null,k:null})),temp=Buffer.alloc(block*8),inter=new Float32Array(block*2),mix=stereo(),work=stereo(),processed=stereo();
let lastProgress=0;let order=clips.sort((a,b)=>a.lo-b.lo),pending=0,active=[],decayUntil=0;fs.ftruncateSync(out,p.samples*8);
for(let off=0;off<p.samples;off+=block){
 if(Date.now()-lastProgress>125){fs.writeFileSync(p.progress,String(off/p.samples));lastProgress=Date.now()}
 while(pending<order.length&&order[pending].lo<off+block){active.push(order[pending++])}active=active.filter(c=>c.lo+c.size>off);
 if(!active.length && off>=decayUntil){const next=pending<order.length?order[pending].lo:p.samples;if(next>=off+block){const skip=Math.floor((next-off)/block)*block;if(skip){for(let b of buses.values())b.resetTime(p.startMs+(off+skip)/48);master.resetTime(p.startMs+(off+skip)/48);off+=skip-block;continue}}}
 if(active.length){decayUntil=off+block+(p.tracks.some(t=>t.audio05?.echo||t.audio05?.reverb||t.audio04?.space)||p.master?.audio05?.reverb||p.master?.audio05?.echo?rate*8:0)}
 let n=Math.min(block,p.samples-off);mix[0].fill(0);mix[1].fill(0);for(let b of inputs.values()){b[0].fill(0);b[1].fill(0)}
 for(let c of active){let start=Math.max(off,c.lo),end=Math.min(off+n,c.lo+c.size);if(start>=end)continue;if(c.fd===null){if(c.mode19){
   if(!beds.has(c.mode19))beds.set(c.mode19,weather.render(c.mode19));
   c.bed=beds.get(c.mode19);c.fd=-1;
  }else c.fd=fs.openSync(c.file,'r');c.k=new Rack(rate,settings(c.owner,c));c.k.resetTime(c.localMs)}
  let count=end-start,sz=count*8;
  if(c.bed){
   const first=Math.round(c.localMs*48)+start-c.lo,length=c.bed[0].length;
   for(let i=0;i<count;i++){const ix=(first+i)%length;work[0][i]=c.bed[0][ix];work[1][i]=c.bed[1][ix]}
  }else{temp.fill(0,0,sz);fs.readSync(c.fd,temp,0,sz,null);for(let i=0;i<count;i++){work[0][i]=temp.readFloatLE(i*8);work[1][i]=temp.readFloatLE(i*8+4)}}c.k.process(work[0],work[1],processed[0],processed[1],count);
  let dst=inputs.get(c.owner.track),o=start-off;for(let i=0;i<count;i++){dst[0][o+i]+=processed[0][i];dst[1][o+i]+=processed[1][i]}
  if(end===c.lo+c.size){if(c.fd!==-1)fs.closeSync(c.fd);c.k=null}
 }
 for(let [id,b] of buses){let x=inputs.get(id),key=b.p.duckSource,side=key&&key!==id?inputs.get(key):null;b.process(x[0],x[1],processed[0],processed[1],n,side?.[0],side?.[1]);for(let i=0;i<n;i++){mix[0][i]+=processed[0][i];mix[1][i]+=processed[1][i]}}
 master.process(mix[0],mix[1],work[0],work[1],n);for(let i=0;i<n;i++){inter[i*2]=work[0][i];inter[i*2+1]=work[1][i]}fs.writeSync(out,Buffer.from(inter.buffer,0,n*8),0,n*8,off*8)
}fs.closeSync(out);
