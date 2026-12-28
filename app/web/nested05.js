/* Each edit view activates one sequence; a compound is a reference, never a rendered proxy. */
(()=>{'use strict';
const N=window.ZeroCmd,L=tr,parts=['tracks','clips','markers','captions','trackDisplayOrder'],clock=c=>typeof c.speed==='number'?c.speed:c.speed?.rate||1;
function active(p){let o={id:p.mainSequenceId||'main',name:p.nestedName05||p.name};for(let k of parts)if(p[k]!==undefined)o[k]=p[k];return o}
function switchTo(id){let old=active(P),seqs=P.sequences||[],s=seqs.find(z=>z.id===id);if(!s)return false;
 for(let k of parts){if(s[k]!==undefined)P[k]=s[k];else delete P[k]}
 P.sequences=[...seqs.filter(x=>x!==s),old];P.mainSequenceId=s.id;P.nestedName05=s.name;return true}
function choose(ids){sel=ids[0]||null;window.ZeroSelection?.set(ids,sel)}
const selected=ctx=>P.clips.filter(c=>ctx.ids.includes(c.id)),locked=c=>!c||!!T(c.track)?.locked;
function why(ctx,n=1){let items=selected(ctx);return items.length<n?L('Выберите клипы на таймлайне','Select timeline clips'):items.some(locked)?L('Выбранный клип заблокирован','A selected clip is locked'):true}
function command(id,title,shortcut,enabled,run){N.register({id,title,shortcut,group:'sequence',undo:true,enabled,run})}
function compound(ctx){let picks=selected(ctx),set=new Set(picks.map(c=>c.id));let st=Math.min(...picks.map(c=>c.start)),end=Math.max(...picks.map(c=>c.start+c.duration)),tid=picks.find(c=>T(c.track)?.kind==='video')?.track||picks[0].track;
 change(()=>{let sid=uid(),lid=uid(),name=L('Составной ','Compound ')+String((P.sequences||[]).length+1).padStart(2,'0'),used=new Set(picks.map(x=>x.track)),sequence={id:sid,name,tracks:structuredClone(P.tracks.filter(t=>used.has(t.id))),clips:picks.map(x=>({...structuredClone(x),start:x.start-st})),markers:[],captions:[]},order=P.clips.map(x=>x.id);
 let wrap={id:lid,track:tid,start:st,duration:end-st,in:0,sequenceId:sid,name,originalExtent05:end-st,nestedOrder05:order};
 P.sequences=[...(P.sequences||[]),sequence];let at=P.clips.findIndex(x=>set.has(x.id));P.clips=P.clips.flatMap((x,i)=>i===at?[wrap]:set.has(x.id)?[]:[x]);choose([lid])})}
function losses(c){let a=[];if(c.in||c.duration!==c.originalExtent05)a.push(L('обрезка оболочки','outer trim'));if(clock(c)!==1||c.speed05)a.push(L('скорость оболочки','outer speed'));if(c.studioFX?.length||c.packFX04?.length||c.motion04||c.color04||c.key04||c.studioTransform||c.filter||c.effect||c.opacity!=null&&c.opacity!==1||c.scale&&c.scale!==1||c.x||c.y||c.rotation||c.audio05)a.push(L('обработка оболочки','outer processing'));return a}
function uncompound(ctx){let c=ctx.clip,s=P.sequences?.find(x=>x.id===c.sequenceId);if(!s)return;let lost=losses(c);if(lost.length&&!confirm(L('Разобрать полный исходный состав? Не перенесутся: ','Unpack the entire original? These wrapper edits cannot be transferred: ')+lost.join(', ')+'?'))return false;
 change(()=>{let taken=new Set(P.clips.filter(x=>x!==c).map(x=>x.id)),idMap=new Map(s.clips.map(x=>[x.id,taken.has(x.id)?uid():x.id])),used=new Set(P.tracks.map(t=>t.id)),trackMap=new Map();
 for(let t of s.tracks){let dest=T(t.id);if(dest?.locked||dest&&dest.kind!==t.kind){let fresh={...structuredClone(t),id:uid(),locked:false};P.tracks.push(fresh);trackMap.set(t.id,fresh.id)}else{if(!used.has(t.id))P.tracks.push(structuredClone(t));trackMap.set(t.id,t.id)}}
 let children=s.clips.map(x=>{let a={...structuredClone(x),id:idMap.get(x.id),track:trackMap.get(x.track),start:c.start+x.start};if(c.detach05)a.muted=true;if(a.join&&idMap.has(a.join.leftId))a.join.leftId=idMap.get(a.join.leftId);return a});let i=P.clips.indexOf(c);P.clips.splice(i,1,...children);
 if(c.nestedOrder05){let ranks=new Map(c.nestedOrder05.map((k,i)=>[k,i]));P.clips.sort((a,b)=>(ranks.get(a.id)??1e8)-(ranks.get(b.id)??1e8))}
 for(let cap of s.captions||[])P.captions.push({...structuredClone(cap),id:uid(),start:c.start+cap.start,end:c.start+cap.end});for(let m of s.markers||[])P.markers.push({...structuredClone(m),id:uid(),t:c.start+m.t});
 if(![...P.clips,...(P.sequences||[]).filter(z=>z!==s).flatMap(z=>z.clips)].some(x=>x.sequenceId===s.id))P.sequences=P.sequences.filter(z=>z!==s);
 choose(children.map(x=>x.id))})}
function enter(ctx){let c=ctx.clip;if(!c?.sequenceId)return;stop();let original=active(P),path=P.nestedPath05||[];if(path.some(s=>s.id===c.sequenceId)||c.sequenceId===original.id||path.length>=32){status(L('Циклическая ссылка или слишком большая глубина','Cycle or nesting too deep'));return false}
 const t=Math.max(0,(pos-c.start)*clock(c)+(c.in||0));if(!switchTo(c.sequenceId))return false;P.nestedPath05=[...path,{id:original.id,clip:c.id,name:original.name,pos}];choose([]);pos=Math.min(t,D());refresh();local()}
function exit(){let path=P.nestedPath05||[],last=path.at(-1);if(!last)return false;stop();let dur=D();if(!switchTo(last.id))return false;P.nestedPath05=path.slice(0,-1);if(!P.nestedPath05.length){delete P.nestedPath05;delete P.nestedName05}
 let wrap=P.clips.find(c=>c.id===last.clip);if(wrap&&wrap.duration===wrap.originalExtent05&&!wrap.in&&dur>0&&clock(wrap)===1){wrap.duration=dur;wrap.originalExtent05=dur}
 choose(wrap?[wrap.id]:[]);pos=Math.min(last.pos,D());refresh();local()}
// Compose timeline fader automation with the source's own gain without
// overwriting the original when the parent or its soundtrack is sliced.
function gain13(n,x,c,low,v,track){
 const outer=c.audio05;
 const after=[...(x.audio05?.after14||[])];
 if(outer&&outer.enabled!==false){
  const {gainKeys,gainDb,enabled,after14,...rest}=outer;
  if(Object.keys(rest).length)after.push({v:rest,offset:n.start-c.start,duration:c.duration})
 }
 if(track.audio05&&track.audio05.enabled!==false)after.push({v:track.audio05,offset:n.start});
 if(after.length)n.audio05={...(x.audio05?.enabled===false?{}:x.audio05),after14:after};
 if(!outer||outer.enabled===false||(!outer.gainKeys?.length&&outer.gainDb==null))return;
 const K=ZeroAudioKernel,child=K.settings(x),group=K.settings(c);
 const offset=low-x.start,at=n.start-c.start;
 const val=t=>clamp(K.autoDb(child,offset+t*v,{i:0})+K.autoDb(group,at+t,{i:0}),-60,20);
 n.audio05={...(n.audio05?.enabled===false?{}:n.audio05),enabled:true,gainDb:val(0)};
 if(group.keys.length||child.keys.length){
  const times=new Set([0,n.duration]);
  for(const k of child.keys)times.add((k.t-offset)/v);
  for(const k of group.keys)times.add(k.t-at);
  n.audio05.gainKeys=[...times].filter(t=>t>=0&&t<=n.duration).sort((a,b)=>a-b).map(t=>({t,db:val(t)}))
 }
}
function flat(p){if(!p.clips.some(c=>c.sequenceId))return p;let graph=new Map((p.sequences||[]).map(s=>[s.id,s])),budget=50000;
 function visit(s,stack){let tracks=[],clips=[],caps=[...(s.captions||[])],map=new Map();for(let c of s.clips){if(!map.has(c.track))map.set(c.track,[]);map.get(c.track).push(c)}
 for(let t of s.tracks){tracks.push(t);for(let c of map.get(t.id)||[]){if(c.enabled===false)continue;if(!c.sequenceId){if(--budget<0)throw Error('Слишком много клипов');clips.push(c);continue}let kid=graph.get(c.sequenceId);if(!kid||stack.has(kid.id)||stack.size>=32)continue;let [rr,cc,ct]=visit(kid,new Set([...stack,kid.id])),pr=c.id+'/',b=c.in||0,v=clock(c),e=b+c.duration*v;
 for(let l of rr)tracks.push({...l,id:pr+l.id,hidden:!!(t.hidden||l.hidden),muted:!!(t.muted||c.muted||c.detach05||l.muted)});
 for(let x of cc){let low=Math.max(b,x.start),high=Math.min(e,x.start+x.duration);if(high<=low)continue;let n={...x,id:pr+x.id,track:pr+x.track,start:c.start+(low-b)/v,duration:(high-low)/v,in:(x.in||0)+(low-x.start)*clock(x)};if(v!==1)n.speed=v*clock(x);if(c.audioOnly05)gain13(n,x,c,low,v,t);
 if(x.join)n.join={...x.join,leftId:pr+x.join.leftId,duration:x.join.duration/v};clips.push(n)}
 for(let x of ct){let low=Math.max(b,x.start),high=Math.min(e,x.end);if(high>low&&!t.hidden)caps.push({...x,start:c.start+(low-b)/v,end:c.start+(high-b)/v})}
 }}return [tracks,clips,caps]}
 let [tracks,clips,captions]=visit(active(p),new Set([p.mainSequenceId||'main']));return {...p,tracks,clips,captions,sequences:[]}}
// Project one wrapper, including source offsets and nested edits. Only
// references to media are copied when detaching a compound soundtrack.
function layers(c){
 const host=T(c.track);
 const p=flat({...P,tracks:[{...host,muted:false,hidden:false}],clips:[{...c,start:0,muted:false,detach05:undefined,enabled:true}],captions:[]});
 const tracks=new Map(p.tracks.map(t=>[t.id,t]));
 const picture=[],audio=[];
 for(const item of p.clips){
  const a=A.get(item.asset),lane=tracks.get(item.track);
  if(!a||!lane)continue;
  const row={item,a,lane};
  if(!lane.hidden&&!item.audioOnly05&&a.kind!=='audio')picture.push(row);
  if(!lane.muted&&!item.muted&&!item.detach05&&(a.kind==='audio'||a.hasAudio))audio.push(row)
 }
 return {picture,audio}
}
function separate(v,s){
 const rows=layers(v).audio;
 if(!rows.length)throw Error(L('В составе нет активного звука','No active sound in compound'));
 const lanes=new Map(),clips=[],order=[];
 for(const {item,a,lane} of rows){
  if(!lanes.has(lane.id))lanes.set(lane.id,{...structuredClone(lane),id:uid(),name:'A'+(lanes.size+1),kind:'audio',main05:false,locked:false});
  const c={...structuredClone(item),id:uid(),track:lanes.get(lane.id).id};
  for(const key of ['linkedPicture05','anchorId05','parentClipId','join','groupId','linkId','detach05'])delete c[key];
  if(a.kind==='video')c.audioOnly05=true;
  clips.push(c);order.push(c.id)
 }
 const id=uid(),name=L('Звук · ','Audio · ')+v.name;
 P.sequences.push({id,name,tracks:[...lanes.values()],clips,captions:[],markers:[],audioOf13:v.sequenceId});
 s.sequenceId=id;s.name=name;s.nestedOrder05=order;s.originalExtent05=s.duration;s.in=0;s.speed=1;delete s.speed05
}
function peers(c){return c?.groupId?P.clips.filter(x=>x.groupId===c.groupId):[c]}
function groupMove(c,phase,dt){let ss=phase?.peers;if(!ss||ss.length<2)return;let delta=Math.max(-Math.min(...ss.map(z=>z.start)),dt);for(let z of ss)z.c.start=z.start+delta}
function moveStart(c){let all=peers(c);return {blocked:all.some(locked),peers:all.map(c=>({c,start:c.start}))}}
function breadcrumb(){let b=$('nestExit05');if(!b){b=btn('',()=>N.exec('exitCompound'));b.id='nestExit05';b.className='z-nest-back';$('monitorTitle')?.parentElement?.append(b)}let p=P.nestedPath05;b.hidden=!p?.length;if(p?.length){b.textContent='↰ '+L('Выйти','Back')+' · '+(P.nestedName05||'');b.title=p.map(x=>x.name).join(' › ')}}
function inspect(h,c){let s=P.sequences?.find(z=>z.id===c.sequenceId);if(!s)return false;let head=el('section','ins-block');head.append(el('b','',s.name),el('p','',L('Вложенная последовательность','Nested sequence')+' · '+s.clips.length+' '+L('клипов','clips')+' · '+time(c.duration)),btn(L('Открыть содержимое','Open contents'),()=>N.exec('enterCompound',{clipId:c.id})),btn(L('Разобрать по дорожкам','Unpack to tracks'),()=>N.exec('uncompound',{clipId:c.id})));if(T(c.track)?.kind==='video'||c.linkedPicture05){
  const info=N.info('detach',{clipId:c.id}),b=btn(info.title,()=>N.exec('detach',{clipId:c.id}));
  b.disabled=!info.enabled;b.title=info.reason||info.title;head.append(b)
 }
 h.append(head);if(c.audioOnly05&&!T(c.track)?.locked)window.ZeroAudioUI?.panel(h,c);return true}
command('compound',{ru:'Создать составной клип',en:'Create compound clip'},'Alt+G',x=>why(x),compound);
command('uncompound',{ru:'Разобрать составной клип',en:'Unpack compound clip'},'',x=>x.clip?.sequenceId&&!locked(x.clip)||L('Нужен незаблокированный составной клип','Select an unlocked compound clip'),uncompound);
command('group',{ru:'Сгруппировать',en:'Group'},'Ctrl+G',x=>why(x,2),x=>change(()=>{let id=uid();selected(x).forEach(c=>c.groupId=id)}));
command('ungroup',{ru:'Разгруппировать',en:'Ungroup'},'Ctrl+Shift+G',x=>selected(x).some(c=>c.groupId)&&!P.clips.some(c=>selected(x).some(s=>s.groupId&&s.groupId===c.groupId)&&locked(c))||L('Выберите доступную группу','Select an unlocked group'),x=>change(()=>{let g=new Set(selected(x).map(c=>c.groupId).filter(Boolean));P.clips.forEach(c=>{if(g.has(c.groupId))delete c.groupId})}));
command('enterCompound',{ru:'Открыть составной клип',en:'Open compound clip'},'',x=>!!x.clip?.sequenceId||L('Выберите составной клип','Select a compound clip'),enter);
command('exitCompound',{ru:'Выйти из составного клипа',en:'Leave compound clip'},'',()=>!!P.nestedPath05?.length||L('Открыт основной монтаж','You are already in the main sequence'),exit);
window.ZeroNest={layers,separate,flat,peers,moveStart,groupMove,inspect,breadcrumb};
document.addEventListener('dblclick',e=>{let a=e.target.closest('.clip[data-id]'),c=a&&P.clips.find(x=>x.id===a.dataset.id);if(c?.sequenceId){e.preventDefault();e.stopImmediatePropagation();N.exec('enterCompound',{clipId:c.id})}},true);
let tools=$('toolsDrop');for(let id of ['compound','uncompound','group','ungroup']){let b=btn(N.info(id).title,()=>N.exec(id));b.dataset.sequenceCommand=id;tools.append(b);let update=()=>{let st=N.info(id);b.disabled=!st.enabled;b.title=st.reason||st.shortcut||st.title};$('toolsMenu').addEventListener('click',update,true);update()}
let style=el('style');style.textContent='.z-nest-back{margin-left:8px;padding:2px 8px!important;border-color:#3a8275!important;font-size:11px!important;color:#b6eedf!important}.clip[data-sequence]{background:#35545b!important;box-shadow:inset 3px 0 #8eded3}.clip[data-group]{border-bottom:2px solid #89a8a0}';document.head.append(style);breadcrumb();
})();
