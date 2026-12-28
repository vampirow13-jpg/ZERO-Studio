/* Library selection is independent of the timeline and the preview source. */
'use strict';
window.ZeroBin15=(()=>{
 const root=$('assets'),lib=root.closest('.library'),L=tr,cardOf=e=>e.target.closest?.('#assets .studio-card');
 let scope='',project,category,filter,indexed=null,entries=new Map(),cards=[],anchor='',chosen=new Set(),mode=false,here=false,drag=null,busy=false,ignoreUntil=0;
 const button=(id,title,fn)=>{const b=el('button');b.type='button';b.id=id;b.title=b.ariaLabel=title;b.onclick=fn;return b};
 const toggle=button('pick15',L('Выбрать несколько · Ctrl / Shift','Select multiple · Ctrl / Shift'),()=>{if(mode||chosen.size)reset();else{mode=true;paint()}});
 toggle.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4" width="13" height="13" rx="3"/><path d="m6 10 3 3 5-6m7 1v10q0 3-3 3H8"/></svg>';
 $('import').before(toggle);
 const bar=el('div','batch15'),count=el('b'),all=button('all15','Ctrl+A',()=>selectAll()),plus=button('add15','Enter',()=>insert()),clear=button('clear15','Esc',()=>reset());
 bar.hidden=true;bar.append(count,all,plus,clear);root.after(bar);clear.textContent='×';count.ariaLive='polite';root.tabIndex=-1;
 function begin(cat,f,collection,q){
  const key=JSON.stringify([cat,f,collection,q,P.mainSequenceId]);
  if(project!==P||scope!==key){chosen.clear();anchor='';mode=false;cancelBox()}
  project=P;scope=key;category=cat;filter=f;indexed=null
 }
 function index(list){
  indexed=list.map((r,i)=>{
   const id=r.id||r.key||i,name=L(r.title||r.ru,r.titleEn||r.en)||r.name||'';
   if(category==='media'||category==='audio'&&filter==='project')return {kind:'media',a:r,id,name};
   if(category==='audio'||category==='stickers')return {kind:'store',item:r,id,name,track:category==='audio'?'audio':'video'};
   if(category==='titles')return {kind:'text',style:r,id,name};
   return {kind:category==='trans'?filter==='all'?'join':'reveal':category==='fx'&&filter==='all'?'fx':'look',id,name}
  })
 }
 function sync(){
  cards=[...root.querySelectorAll('.studio-card')];entries=new Map();
  const save=(s,i)=>{let key=s.kind+':'+(s.id??s.a?.id??s.item?.id??s.style?.id??i);if(entries.has(key))key+=':'+i;entries.set(key,s);return key};
  const keys=indexed?.map(save);
  cards.forEach((n,i)=>{
   const key=keys?.[n.dataset.slot15]??save({...ZeroShelf.item(n),name:n.querySelector('h4')?.textContent},i);
   n.dataset.key15=key;
   if(!n.hasAttribute('tabindex'))n.tabIndex=0;
   if(!n.querySelector('.mark15')){
    const m=el('span','mark15','✓');m.title=L('Выделить · Ctrl / Shift','Select · Ctrl / Shift');n.append(m)
   }
  });
  for(const k of chosen)if(!entries.has(k))chosen.delete(k);
  if(!entries.has(anchor))anchor='';
  paint()
 }
 const items=()=>Array.from(entries,([key,v])=>chosen.has(key)?v:null).filter(Boolean);
 function paint(){
  const n=chosen.size,active=mode||!!n;
  toggle.hidden=!entries.size;toggle.setAttribute('aria-pressed',String(active));
  bar.hidden=!active;lib.classList.toggle('picking15',active);
  count.textContent=n+' / '+entries.size;all.textContent=L('Все','All');plus.textContent=L('+ На таймлайн','+ Add to timeline');plus.disabled=!n||busy;
  for(const c of cards){
   const on=chosen.has(c.dataset.key15);c.classList.toggle('picked15',on);c.setAttribute('aria-pressed',String(on))
  }
 }
 function reset(){chosen.clear();mode=false;anchor='';paint()}
 function stopViewer(){rcStudio.stopAudition();window.RedconWork04?.stopPeek();if(!$('srcViewer').hidden)rcStudio.closeSource()}
 function selectAll(){if(!entries.size)return;chosen=new Set(entries.keys());anchor=chosen.values().next().value;paint();stopViewer()}
 function select(card,e){
  const k=card.dataset.key15,add=e.ctrlKey||e.metaKey;
  if(!k)return;
  if(e.shiftKey){
   const keys=[...entries.keys()],a=Math.max(0,keys.indexOf(anchor)),b=keys.indexOf(k);
   if(!add)chosen.clear();
   for(let i=Math.min(a,b);i<=Math.max(a,b);i++)chosen.add(keys[i]);
   if(!anchor)anchor=keys[a]
  }else{
   if(!chosen.size&&add&&anchor&&entries.has(anchor))chosen.add(anchor);
   if(chosen.has(k))chosen.delete(k);else chosen.add(k);anchor=chosen.size?k:''
  }
  paint();stopViewer()
 }
 function key(e){
  if(!here&&!lib.contains(e.target)||e.target.closest('input,textarea,select,[contenteditable=true]')||$('take14')||document.querySelector('dialog[open],[role=menu]:not([hidden])'))return false;
  if((e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&e.code==='KeyA'){selectAll();return true}
  if(e.code==='Escape'&&(drag||mode||chosen.size)){if(drag)cancelBox();else reset();return true}
  if(e.code==='Enter'&&chosen.size&&!e.target.closest('button')){if(!e.repeat)insert();return true}
  if(e.code==='Delete'&&(mode||chosen.size)){if(!e.repeat)remove();return true}
  const c=cardOf(e);
  if(c&&e.code==='Space'&&(mode||e.ctrlKey||e.metaKey||e.shiftKey)){if(!e.repeat)select(c,e);return true}
  return false
 }
 document.addEventListener('pointerdown',e=>{here=lib.contains(e.target)},true);
 document.addEventListener('focusin',e=>{here=lib.contains(e.target)},true);
 root.addEventListener('click',e=>{
  if(performance.now()<ignoreUntil){e.preventDefault();e.stopImmediatePropagation();return}
  const card=cardOf(e);if(!card||e.target.closest('button,input,a'))return;
  if(mode||e.ctrlKey||e.metaKey||e.shiftKey||e.target.closest('.mark15')){
   e.preventDefault();e.stopImmediatePropagation();select(card,e);return
  }
  reset();anchor=card.dataset.key15
 },true);
 root.addEventListener('dblclick',e=>{if(mode||e.ctrlKey||e.shiftKey||e.metaKey||e.target.closest('.mark15')){e.stopImmediatePropagation();e.preventDefault()}},true);
 function cancelBox(){
  if(!drag)return;const d=drag;drag=null;chosen=d.initial;
  d.finish();paint()
 }
 root.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.target.closest('button,input,textarea,select,a,[contenteditable]')||!entries.size||drag)return;
  const card=cardOf(e);
  if(card&&!e.shiftKey&&!mode)return;
  if(card&&chosen.has(card.dataset.key15)&&!e.shiftKey)return;
  const bounds=root.getBoundingClientRect(),zoom=bounds.width/root.offsetWidth;
  if(e.clientX>bounds.left+root.clientWidth*zoom)return;
  const controller=new AbortController(),opts={capture:true,signal:controller.signal},initial=new Set(chosen);
  let moved=false,raf=0,last=e;const box=el('div','rubber15');
  const x0=e.clientX,y0=e.clientY,scroll=root.scrollTop,retain=e.ctrlKey||e.metaKey;
  const finish=()=>{controller.abort();cancelAnimationFrame(raf);box.remove();if(moved&&root.hasPointerCapture(e.pointerId))root.releasePointerCapture(e.pointerId)};
  drag={initial,finish};
  function draw(){
   const r=root.getBoundingClientRect(),y=y0+(scroll-root.scrollTop)*zoom;
   const x1=clamp(last.clientX,r.left,r.right),y1=clamp(last.clientY,r.top,r.bottom);
   const l=Math.min(x0,x1),t=Math.min(y,y1),b=Math.max(y,y1),right=Math.max(x0,x1);
   Object.assign(box.style,{left:l+'px',top:Math.max(r.top,t)+'px',width:right-l+'px',height:Math.max(0,Math.min(b,r.bottom)-Math.max(r.top,t))+'px'});
   const next=new Set(retain?initial:[]);
   for(const c of cards){const q=c.getBoundingClientRect();if(q.left<right&&q.right>l&&q.top<b&&q.bottom>t)next.add(c.dataset.key15)}
   chosen=next;paint()
  }
  function scrollStep(){
   raf=0;const r=root.getBoundingClientRect(),y=last.clientY;
   const dy=y<r.top+22?-12:y>r.bottom-22?12:0;
   if(dy){const old=root.scrollTop;root.scrollTop+=dy;if(root.scrollTop!==old){draw();raf=requestAnimationFrame(scrollStep)}}
  }
  window.addEventListener('pointermove',p=>{
   if(p.pointerId!==e.pointerId)return;last=p;
   if(!moved){
    if(Math.hypot(p.clientX-x0,p.clientY-y0)<4)return;
    moved=true;document.body.append(box);root.setPointerCapture(p.pointerId)
   }
   p.preventDefault();draw();if(!raf)raf=requestAnimationFrame(scrollStep)
  },opts);
  window.addEventListener('pointerup',p=>{
   if(p.pointerId!==e.pointerId)return;
   if(moved){last=p;draw();ignoreUntil=performance.now()+75;anchor=[...chosen][0]||''}
   else if(!card&&!retain){chosen.clear();anchor=''}
   finish();drag=null;paint();if(moved&&chosen.size)stopViewer()
  },opts);
  window.addEventListener('pointercancel',cancelBox,opts);window.addEventListener('blur',cancelBox,opts);
  if(card)e.preventDefault();else {e.preventDefault();root.focus({preventScroll:true})}
 });
 function includes(id){return chosen.size>0&&items().some(x=>(x.a?.id||x.item?.id)===id)}
 function dragItems(card){if(drag)return null;return chosen.size>1&&chosen.has(card.dataset.key15)?items():null}

 const type=s=>s.kind==='media'?kind(s.a):s.track||({text:'text',anim:'text',cue:'text',join:'video',reveal:'video'}[s.kind]||'effect');
 function duration(s){return s.kind==='media'?ZeroMedia.range(s.a).d:s.kind==='store'?s.track==='audio'?s.item.duration*1000:2500:s.duration||3000}
 function drop(list,t,lane,at,raw){
  if(!list.some(s=>type(s)===t.kind))return {node:lane,why:L('Нужна дорожка соответствующего типа','Use a matching track')};
  return {node:lane,at,run:()=>insert(list,t.id,at)}
 }
 function remove(){
  const list=items();if(!list.length||!list.every(s=>s.a))return;
  const ids=new Set(list.map(s=>s.a.id)),scenes=[P,...P.sequences||[]];let used=0;
  for(const q of scenes)for(const c of q.clips){
   if(ids.has(c.asset)){used++;if(q.tracks.find(t=>t.id===c.track)?.locked)return status(L('Есть клипы на заблокированной дорожке','Used on a locked track'))}
   else if([c.background05?.asset,c.stabilize05?.original,c.reverse05?.original,c.speed05?.proxy].some(x=>ids.has(x)))return status(L('Файл нужен для возврата обработки','Source is in use by a reversible edit'))
  }
  if(!confirm(L('Удалить из проекта файлов · ','Remove project assets · ')+ids.size+L('\nКлипов · ','\nClips · ')+used+L('\nОригиналы останутся на диске.','\nOriginal files will stay on disk.')))return;
  reset();stopViewer();change(()=>{
   P.assets=P.assets.filter(a=>!ids.has(a.id));for(const q of scenes){
    q.clips=q.clips.filter(c=>!ids.has(c.asset));const keep=new Set(q.clips.map(c=>c.id));
    for(const c of q.clips)if(c.join&&!keep.has(c.join.leftId))delete c.join
   }
   if(ids.has(P.cover05?.asset))P.cover05={type:'frame'};ZeroSelection.set([])
  })
 }
 async function insert(list=items(),tid=null,at=snap(pos)){
  if(!list.length||busy)return;
  busy=true;paint();const p=P,seq=P.mainSequenceId;
  try{
   const specs=[];
   for(const s of list){
    if(s.kind==='store'){
     const a=await rcStudio.loadItem15(s.item);if(!a?.id)throw Error(L('Не удалось открыть материал','Media unavailable'));
     specs.push({...s,a})
    }else specs.push(s)
   }
   if(p!==P||seq!==P.mainSequenceId)return;
   stopViewer();
   if(['join','reveal'].includes(list[0].kind)){
    if(RedconStudioJoins.batch15(list,tid,at))reset();
    return
   }
   const added=[],ends={},preferred={};
   change(()=>{
    for(const s of specs){
     const k=type(s),t=T(preferred[k]||tid),d=duration(s),start=ends[k]??at;
     const lane=ZeroTracks.lane(k,start,d,t);let c;
     if(s.a){
      if(!P.assets.some(a=>a.id===s.a.id))P.assets.push(s.a);
      c={id:uid(),track:lane.id,asset:s.a.id,start,duration:d,in:ZeroMedia.range(s.a).i};
      if(s.item?.category==='sticker')Object.assign(c,{scale:.32,x:.25,y:.18})
     }else{
      const r=s.style,cue=s.cue;
      const props=s.kind==='cue'?Design15.fromCue(cue):
       s.kind==='text'?{...structuredClone(r.props15||{}),kind:'text',text:L(r.ru,r.en),fontSize:Math.round(r.ratio*P.height),color:r.color,x:r.x,y:r.y}:
       s.kind==='anim'?{...structuredClone(r),x:0,y:0}:{kind:'effect',name:s.name,...ZeroShelf.recipe(s)};
      c={...props,id:uid(),track:lane.id,start,in:0,duration:d}
     }
     P.clips.push(c);added.push(c.id);ends[k]=start+c.duration;preferred[k]=lane.id
    }
    ZeroSelection.set(added,added[0])
   });
   reset();here=false;seek(at);tlReveal(at);status(L('Добавлено на таймлайн · ','Added to timeline · ')+added.length)
  }catch(err){status(err.message)}finally{busy=false;paint()}
 }
 function bin(){
  const group=items().filter(s=>s.a);if(!group.length)return;
  const name=prompt(L('Папка медиатеки для выбранных файлов','Bin for selected files'),group[0].a.bin05||'');
  if(name!==null){change(()=>group.forEach(s=>s.a.bin05=name.trim().slice(0,80)));reset();rcStudio.bin(true)}
 }
 new MutationObserver(sync).observe(root,{childList:true});sync();
 return {begin,index,items,dragItems,drop,includes,reset,remove,bin,insert,key,lengthMs:list=>list.reduce((a,s)=>a+duration(s),0)}
})();
