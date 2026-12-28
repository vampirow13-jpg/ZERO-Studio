'use strict';
// Storage order is back to front. The timeline displays picture layers in reverse.
window.ZeroTracks=(()=>{
 const rank={audio:0,video:1,text:2,effect:3},prefix={audio:'A',video:'V',text:'T',effect:'FX'};
 const tick=ms=>Math.round(ms*240)/240;
 function snapFrame(ms,fps=P.fps){return tick(Math.round(ms*fps/1000)*1000/fps)}
 const main=(s=P)=>s.tracks.find(t=>t.kind==='video'&&(t.main05||t.isMain))||s.tracks.find(t=>t.kind==='video');
 function type(c,assets,seqs){
  if(c.sequenceId){
   const seq=seqs.get(c.sequenceId);
   if(!seq||c.asset)return;
   return ['video','text','audio','effect'].find(k=>seq.tracks.some(t=>t.kind===k));
  }
  if(!c.asset)return c.kind==='effect'?'effect':c.kind==='text'||typeof c.text==='string'?'text':undefined;
  const a=assets.get(c.asset);if(!a||['text','effect'].includes(c.kind))return;
  if(c.audioOnly05)return a.kind==='video'&&a.hasAudio?'audio':undefined;
  return a.kind==='audio'?'audio':['video','image'].includes(a.kind)?'video':undefined;
 }
 function check(p){
  const assets=new Map(p.assets.map(a=>[a.id,a])),seqs=new Map([p,...(p.sequences||[])].map(s=>[s===p?p.mainSequenceId||'main':s.id,s]));
  for(const s of seqs.values()){
   const tracks=new Map(s.tracks.map(t=>[t.id,t]));
   if(tracks.size!==s.tracks.length||tracks.size>256||s.tracks.some(t=>!Object.hasOwn(rank,t.kind)))throw Error(tr('Неверные дорожки проекта','Invalid project tracks'));
   for(const c of s.clips){
    // Legacy detached pairs kept a movement link. Preserve the restore references only.
    if(c.detach05||c.audioOnly05)delete c.linkId;
    if(c.audioOnly05&&c.linkedPicture05){
     if(c.anchorId05===c.linkedPicture05)delete c.anchorId05;
     if(c.parentClipId===c.linkedPicture05)delete c.parentClipId;
    }
    const t=tracks.get(c.track);
    if(!t||t.kind!==type(c,assets,seqs))throw Error(tr('Клип несовместим с дорожкой ','Incompatible clip on track ')+(t?.name||c.track));
    if(!Number.isFinite(c.start)||c.start<0||!Number.isFinite(c.duration)||c.duration<1/240)throw Error(tr('Неверное время клипа','Invalid clip timing'));
   }
   const m=main(s);
   s.tracks.sort((a,b)=>rank[a.kind]-rank[b.kind]||(s.trackDisplayOrder?.length?0:Number(b===m)-Number(a===m)));
  }
  return p;
 }
 function lane(kind,at,duration,preferred,extra=[]){
  const free=t=>t&&!t.locked&&t.kind===kind&&![P.clips,extra].some(cs=>cs.some(c=>c.track===t.id&&tick(c.start)<tick(at+duration)&&tick(c.start+c.duration)>tick(at)));
  if(free(preferred))return preferred;
  let dest=P.tracks.find(free);if(dest)return dest;
  let n=1;while(P.tracks.some(t=>t.name===prefix[kind]+n))n++;
  const t={id:uid(),name:prefix[kind]+n,kind,auto06:true};P.tracks.push(t);return t;
 }
 // In projects without an explicit magnet setting, close only the seam
 // created by shortening a clip. Keep existing gaps and other lanes intact.
 function trimSeams(previous,m){
  const old=previous.clips.filter(c=>c.track===m.id).sort((a,b)=>a.start-b.start);
  const lane=P.clips.filter(c=>c.track===m.id).sort((a,b)=>a.start-b.start);
  if(old.length!==lane.length||old.some((c,i)=>c.id!==lane[i].id))return;
  const shifts=new Map();
  for(let i=0;i<old.length;i++){
   const a=old[i],c=lane[i],prev=old[i-1];
   const reduced=a.duration-c.duration>.002,stationary=Math.abs(a.start-c.start)<.01;
   const trimmedLeft=reduced&&!stationary&&Math.abs(a.start+a.duration-c.start-c.duration)<.01;
   const touches=prev&&Math.abs(prev.start+prev.duration-a.start)<=1.001;
   let at=c.start;
   if(trimmedLeft&&(touches||a.start<.51))at=a.start;
   if(touches&&(stationary||trimmedLeft)&&(!c.join||c.join.overlay08)){
    const left=lane[i-1];
    if(left.duration<prev.duration-.002||left.start<prev.start-.002||trimmedLeft)at=tick(left.start+left.duration)
   }
   if(at!==c.start){
    c.start=at;
    if(at!==a.start)shifts.set(c.id,at-a.start)
   }
  }
  if(shifts.size){
   const links=new Map(),groups=new Map();
   for(const c of lane)if(shifts.has(c.id)){
    if(c.linkId)links.set(c.linkId,shifts.get(c.id));
    if(c.groupId)groups.set(c.groupId,shifts.get(c.id))
   }
   for(const c of P.clips)if(c.track!==m.id&&!T(c.track)?.locked){
    const delta=shifts.get(c.anchorId05)??links.get(c.linkId)??groups.get(c.groupId);
    if(delta)c.start=Math.max(0,tick(c.start+delta))
   }
  }
 }
 function commit(previous){
  const used=new Set(P.clips.map(c=>c.track));
  const occupied=new Set(previous.clips.map(c=>c.track));
  const m=main();
  P.tracks=P.tracks.filter(t=>t===m||t.keep10||t.locked||used.has(t.id)||!t.auto06&&!occupied.has(t.id)||!t.auto06&&P.tracks.find(v=>v.kind===t.kind)===t);
  if(P.trackDisplayOrder)P.trackDisplayOrder=P.trackDisplayOrder.filter(k=>T(k));
  check(P);
  if(m&&!m.locked&&P.magnetic05==null&&previous.mainSequenceId===P.mainSequenceId)trimSeams(previous,m);
  if(P.magnetic05&&m&&previous.mainSequenceId===P.mainSequenceId){
   const timing=p=>p.clips.filter(c=>c.track===m.id).map(c=>[c.id,c.start,c.duration,c.join?.overlay08?undefined:c.join?.duration]);
   if(JSON.stringify(timing(previous))!==JSON.stringify(timing(P)))window.ZeroEdit?.packMain();
  }
 }
 return {lane,commit,check,snapFrame,main,tick};
})();
