'use strict';
// Schedule thumbnail work after the first paint, only while cards are on screen.
const deferPoster07=(()=>{
 const pending=new WeakMap(),visible=new Set();
 let ticket=0;
 const schedule=()=>{if(!ticket&&visible.size)ticket=requestAnimationFrame(step)};
 function step(){
  ticket=0;
  const end=performance.now()+5;
  try{
   for(const node of visible){
    visible.delete(node);
    const work=pending.get(node);
    if(!work)continue;
    if(!node.isConnected)continue;
    observer.unobserve(node);pending.delete(node);
    try{work();node.dataset.posterReady='1'}catch(e){console.warn('Preview',e.message)}
    if(performance.now()>=end)break
   }
  }finally{schedule()}
 }
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting&&pending.has(target))visible.add(target);else visible.delete(target);
   if(!target.isConnected)observer.unobserve(target)
  }
  schedule()
 },{rootMargin:'160px 0px'});
 const check=node=>{
  if(!node.isConnected||!pending.has(node))return;
  const b=node.getBoundingClientRect();
  if(b.width&&b.height&&b.bottom>=0&&b.top<innerHeight+80&&b.right>0&&b.left<innerWidth){visible.add(node);schedule()}
 };
 return (node,work)=>{
  pending.set(node,work);observer.observe(node);
  // Newly inserted tabs can be hidden during the first observer pass.
  requestAnimationFrame(()=>check(node))
 }
})();
// Slider gestures take precedence over transport shortcuts while captured.
window.addEventListener('keydown',e=>{
 const active=window.JoinTools20?.cancelDrag||window.ZeroAudioUI?.cancelLevel;
 if(e.code==='Escape'&&active){e.preventDefault();e.stopImmediatePropagation();active();return}
 if(e.target.closest?.('.za-hit06')&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Digit0','Home','End'].includes(e.code))e.target.onkeydown?.(e)
},true);
// Use one pixel grid throughout the monitor pipeline. Only guard oversized intermediate surfaces.
function zeroRasterScale(w,h){
 const budget=Math.max(3840*2160,P?.width*P?.height||0);
 return Math.min(1,Math.sqrt(budget/Math.max(1,w*h)),8192/Math.max(w,h,1))
}
const $=id=>document.getElementById(id),el=(tag,cls,txt)=>{let e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e},uid=()=>crypto.randomUUID(),clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
let lang=localStorage.getItem('rc.lang')||'ru',tr=(r,e)=>lang==='ru'?r:e,px=80,sel=null,pos=0,playing=false,startT=0,startP=0,undo=[],redo=[],drag=null,players=new Map(),P,A=new Map();
const time=t=>{let n=Math.max(0,Math.round(t||0));return String(Math.floor(n/60000)).padStart(2,'0')+':'+String(Math.floor(n/1000)%60).padStart(2,'0')+'.'+String(n%1000).padStart(3,'0')};
const fresh=()=>({version:1,ticksPerSecond:1000,name:tr('Новый монтаж','New cut'),outputColorSpace05:'srgb',width:1920,height:1080,fps:24,background:'#17202a',tracks:[{id:'v1',main05:true,kind:'video',name:'V1'},{id:'fx1',kind:'effect',name:'FX1'},{id:'a1',kind:'audio',name:'A1'},{id:'t1',kind:'text',name:'T1'}],clips:[],assets:[],markers:[],captions:[]});
const norm=p=>{if(!p||!Array.isArray(p.assets)||!Array.isArray(p.clips)||!Array.isArray(p.tracks))throw Error('Некорректный проект ZERO / Invalid project');p.captions??=[];p.markers??=[];return ZeroTracks.check(p)};
try{P=norm(JSON.parse(localStorage.getItem('redcon.recovery.v2')))}catch{P=fresh()}
function journalBody06(){
 // Reuse serialized undo states. Bound the extra request and journal data on long edits.
 const body=JSON.stringify(P),steps=[];let remaining=512*1024;
 if(body.length<4*1024*1024)for(let i=undo.length-1;i>=Math.max(0,undo.length-10);--i){
  const s=typeof undo[i]==='string'?undo[i]:undo[i].state;
  if(!s||s.length>remaining)break;
  remaining-=s.length;steps.unshift(s)
 }
 return steps.length?'{"project":'+body+',"undo":['+steps.join(',')+']}':body
}
let booted=false,pending=false,dirtyAt=0,autosTimer,draftFlight20=null;
async function writeDraft20(){
 pending=false;
 try{
  const body=journalBody06();
  await api('/api/autosave?history06=1&library='+(window.ZeroHome?.id||''),{method:'POST',headers:{'Content-Type':'application/json'},body});
  return true
 }catch(e){
  pending=true;status(tr('Не удалось сохранить черновик. Проверьте свободное место.','Could not save the draft. Check disk space.'));
  return false
 }
}
function syncDraft(){
 if(draftFlight20)return draftFlight20;
 if(!booted||!pending||window.ZeroHome?.active)return;
 draftFlight20=writeDraft20().finally(()=>{
  draftFlight20=null;
  if(pending){clearTimeout(autosTimer);autosTimer=setTimeout(syncDraft,900)}
 });
 return draftFlight20
}
async function flushDraft20(){
 // A slower autosave must finish before the desktop closes this editing session.
 clearTimeout(autosTimer);
 if(draftFlight20)await draftFlight20;
 clearTimeout(autosTimer);
 if(pending)await syncDraft();
 clearTimeout(autosTimer)
}
function markDraft(){
 if(!booted||window.ZeroHome?.active)return;
 if(!pending)dirtyAt=performance.now();pending=true;clearTimeout(autosTimer);
 autosTimer=setTimeout(syncDraft,Math.max(0,Math.min(450,(window.ZeroSettings?.values?.autosaveMs||1700)-(performance.now()-dirtyAt))))
}
const C=()=>P.clips.find(c=>c.id===sel),T=id=>P.tracks.find(c=>c.id===id),D=()=>{let end=0;for(const c of P.clips)end=Math.max(end,c.start+c.duration);for(const c of P.captions)end=Math.max(end,c.end);return end},frame=()=>1000/P.fps,snap=n=>ZeroTracks.snapFrame(n),status=s=>$('status').textContent=s,local=()=>{markDraft();try{localStorage.setItem('redcon.recovery.v2',JSON.stringify(P))}catch{status(tr('Локальное хранилище заполнено. Сохраните версию проекта.','Local storage is full. Save a project version.'))}};
function historyMeta(){let list=window.ZeroSelection?.ids?.();return {ids:Array.isArray(list)?[...list]:(sel?[sel]:[]),primary:sel,cursor:pos}}
function historyStep(state=JSON.stringify(P),meta=historyMeta()){return {state,...meta}}
function push(state,meta=historyMeta()){let step=typeof state==='string'?historyStep(state,meta):state;if(undo.at(-1)?.state!==step.state||JSON.stringify(undo.at(-1)?.ids)!==JSON.stringify(step.ids))undo.push(step);if(undo.length>100)undo.shift();redo=[]}
function historyApply(s){P=norm(JSON.parse(s.state));const valid=new Set(P.clips.map(c=>c.id));let ids=(s.ids||[]).filter(id=>valid.has(id));sel=valid.has(s.primary)?s.primary:ids[0]||null;pos=Math.min(D(),Math.max(0,s.cursor||0));if(window.ZeroSelection?.set)window.ZeroSelection.set(ids,sel);local();refresh()}
function change(fn){stop();let was=historyStep();try{fn();ZeroTracks.commit(JSON.parse(was.state))}catch(e){historyApply(was);throw e}if(JSON.stringify(P)!==was.state)push(was);local();refresh()}
function historyAction(forward){let src=forward?redo:undo,dst=forward?undo:redo;if(!src.length)return false;stop();dst.push(historyStep());let x=src.pop();historyApply(typeof x==='string'?historyStep(x):x);return true}
function wrap(fn){return async(...args)=>{try{return await fn(...args)}catch(e){status(tr('Ошибка: ','Error: ')+e.message);console.warn(e)}}}
function btn(s,fn,tip){let b=el('button','',s);b.type='button';b.onclick=wrap(fn);if(tip){b.title=tip;b.setAttribute('aria-label',tip)}return b}
async function api(url,opt){let r=await fetch(url,opt);if(!r.ok){let m=(await r.text()).slice(0,400);try{m=JSON.parse(m).error||m}catch{}window.ZeroSettings?.logIssue(m||r.statusText);throw Error(m||r.statusText)}return r}
function dl(blob,name){let a=el('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
function i18n(){document.documentElement.lang=lang;document.querySelectorAll('[data-ru]').forEach(e=>e.textContent=e.dataset[lang]);$('lang').textContent=lang==='ru'?'EN':'RU';$('search').placeholder=tr('Поиск по файлам…','Search media…')}
function refresh(){A=new Map(P.assets.map(a=>[a.id,a]));if(!C())sel=null;$('projName').value=P.name;$('meta').textContent=P.width+' × '+P.height+' · '+P.fps+' fps';$('undo').disabled=!undo.length;$('redo').disabled=!redo.length;$('split').disabled=$('del').disabled=!C();$('welcome').hidden=!!P.clips.length;bin();inspector();timeline();seek(Math.min(pos,D()))}
function bin(){if(window.rcStudio)return window.rcStudio.bin();let h=$('assets');h.replaceChildren();for(let a of P.assets.filter(x=>x.name.toLowerCase().includes($('search').value.toLowerCase()))){let n=el('div','asset'),i=el('span','badge',({video:'▶',audio:'∿',image:'▧'})[a.kind]||'◇'),d=el('div','text');if(a.kind==='video'||a.kind==='audio')i.textContent=a.kind==='video'?'▸':'∿';if(a.kind==='image'){i=el('img');i.alt='';i.loading='lazy';i.src='/media/'+encodeURIComponent(a.id)}d.append(el('strong','',a.name),el('small','',a.name.split('.').pop().toUpperCase()+' · '+time(a.duration)));n.append(i,d,btn('＋',()=>add(a,null,pos),tr('Добавить на таймлайн','Add to timeline')));n.draggable=true;n.ondragstart=e=>e.dataTransfer.setData('application/x-redcon-asset',a.id);n.ondblclick=()=>add(a,null,pos);h.append(n)}if(!h.childElementCount)h.append(el('div','blank',tr('Нажмите ＋ или перетащите файлы.','Click + or drop files.')))}
function kind(a){return a.kind==='audio'?'audio':'video'}
function place(a,tid,t){
 let preferred=T(tid),k=kind(a);
 if(tid&&(!preferred||preferred.locked||preferred.kind!==k)){status(tr('Несовместимая или закрытая дорожка','Incompatible or locked track'));return false}
 const range=window.ZeroMedia?.range(a),start=Math.max(0,snap(t)),duration=range?.d??a.duration??3000;
 const track=ZeroTracks.lane(k,start,duration,preferred);
 const c={id:uid(),asset:a.id,track:track.id,start,duration,in:range?.i||0};
 P.clips.push(c);sel=c.id;return c
}
function add(a,tid,t){if(a)change(()=>{if(!place(a,tid,t))status(tr('Выберите свободную дорожку нужного типа','Select an unlocked compatible track'))})}
async function importFiles(files,tid,t){if(!files.length)return;let clips=[],errors=[],cues=[];for(let f of files){try{
 if(ZeroFormats.subtitle(f)){cues.push(...await ZeroFormats.cues(f));continue}
 f=await ZeroFormats.image(f);status(tr('Импорт: ','Import: ')+f.name);let a=await(await api('/api/import?name='+encodeURIComponent(f.name),{method:'POST',body:f})).json();if(!a.id)throw Error('Invalid asset');a.imported05=Date.now();a.sourceDate05=Number(f.lastModified)||a.imported05;if(f.webkitRelativePath){let parts=String(f.webkitRelativePath).split('/').slice(0,-1);a.bin05=parts.join('/').slice(0,220)}clips.push(a)}catch(e){errors.push(f.name+': '+e.message)}}let next=t??D();change(()=>{P.captions.push(...cues);for(let a of clips){if(!P.assets.some(x=>x.id===a.id))P.assets.push(a);if(tid){let c=place(a,tid,next);if(c)next=c.start+c.duration;else errors.push(a.name+tr(' — несовместимая дорожка',' — incompatible track'))}}});status(tr('Импортировано: ','Imported: ')+(clips.length+cues.length)+(errors.length?' · '+errors.join(', '):''));return {clips,errors}}
function title(){change(()=>{let r=ZeroTracks.lane('text',snap(pos),3000);let c={id:uid(),track:r.id,kind:'text',text:tr('Ваш титр','Your title'),fontSize:72,color:'#ffffff',x:0,y:.25,start:snap(pos),duration:3000,in:0,text05:{}};P.clips.push(c);sel=c.id})}
function split(){let c=C();if(!c||T(c.track)?.locked)return;let d=snap(pos)-c.start;if(d<=0||d>=c.duration){status(tr('Курсор должен находиться внутри клипа','Move the playhead inside the clip'));return}change(()=>{let r={...structuredClone(c),id:uid(),start:c.start+d,duration:c.duration-d,in:(c.in||0)+d};if(c.keys?.length){let p=keypos(c,d);r.keys=[{t:0,...p},...c.keys.filter(k=>k.t>d).map(k=>({...k,t:k.t-d}))];c.keys=[...c.keys.filter(k=>k.t<d),{t:d,...p}]}if(c.motion04&&window.RedconMotion04){r.motion04=RedconMotion04.slice(c,d,c.duration-d);c.motion04=RedconMotion04.slice(c,0,d)}c.duration=d;P.clips.push(r);sel=r.id})}
function remove(){let c=C();if(!c||T(c.track)?.locked)return;return window.ZeroCmd?.exec('delete',{ids:[c.id]})}
window.redconBridge={replaceProject:p=>change(()=>{P=norm(structuredClone(p));sel=null;pos=0}),updateSelectedClip:partial=>{let c=C();if(c&&!T(c.track)?.locked&&partial&&typeof partial==='object'){let clean={...partial};for(let k of ['id','track','asset','kind','__proto__','constructor','prototype'])delete clean[k];change(()=>Object.assign(c,clean))}},getSelectedClip:()=>C()?structuredClone(C()):null,updateSelected:fn=>{let c=C();if(c&&!T(c.track)?.locked)change(()=>fn(c))},getProject:()=>structuredClone(P),addAsset:a=>change(()=>{if(!P.assets.some(b=>b.id===a.id))P.assets.push(a)}),setCaptions:rows=>change(()=>P.captions=structuredClone(rows)),seek:t=>seek(t)};
