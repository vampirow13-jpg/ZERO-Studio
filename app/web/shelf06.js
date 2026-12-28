'use strict';
window.ZeroShelf=(()=>{
 const data=new WeakMap(),root=$('assets'),label=c=>c.querySelector('h4')?.textContent||c.title;
 const bind=(card,item)=>{card.draggable=true;data.set(card,item);return card};
 const reduced=()=>localStorage.getItem('zero.reduce06')==='1'||matchMedia('(prefers-reduced-motion:reduce)').matches;
 const sample=new Image();sample.src='/grade04/reference.jpg';
 function recipe({kind,id}){
  if(kind==='grade')return {color05:ZeroGrade.norm({...ZeroGrade.looks[id],look:id})};
  if(kind==='lut')return {color04:{enabled:true,lut:id}};
  if(kind==='look')return {lookStack:[{id,amount:1,enabled:true}]};
  const key=ZeroFX05.rows.some(r=>r.id===id)?'fx05':RedconPacks04.presets.some(r=>r.id===id)?'packFX04':'studioFX';
  return {[key]:[{id,amount:key==='studioFX'?80:100,enabled:true}]}
 }
 function copy(src,w,h,filter='none'){
  const cv=el('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.filter=filter;x.drawImage(src,0,0,w,h);return cv
 }
 function processFrame(src,c,w,h){
  const raw=RedconStudioFX.frame(src,c,w,h);
  return copy(RedconColor04.frame(raw,c,w,h),w,h,window.redconLooks?.css(c)||'none')
 }
 // Render the same small composition as export. Cache only the public sample.
 const sheets=new Map();
 async function exactSample(s,src,current,card){
  const w=current?320:160,h=current?180:90;
  const spec=JSON.stringify({kind:s.kind,id:s.id||'',grade:s.kind==='grade'?ZeroGrade.looks[s.id]:undefined,
   text:s.kind==='anim'?s.style.text:s.kind==='text'?label(card):undefined,
   style:s.kind==='text'?{ratio:s.style.ratio,color:s.style.color,x:s.style.x,y:s.style.y}:undefined});
  let image=current?null:sheets.get(spec);
  const original=copy(src,w,h);
  if(!image){
   const pixels=original.getContext('2d').getImageData(0,0,w,h).data;
   const res=await fetch('/api/zero/visual/sample',{method:'POST',body:new Blob([spec,'\n',pixels],{type:'application/octet-stream'})});
   if(!res.ok)throw Error((await res.text()).slice(0,160));
   image=await createImageBitmap(await res.blob());
   if(!current){sheets.set(spec,image);if(sheets.size>24)sheets.delete(sheets.keys().next().value)}
  }
  const wipe=['grade','lut','look','text'].includes(s.kind)||(s.kind==='fx'&&!ZeroFX05.rows.some(r=>r.id===s.id));
  return (out,p)=>{
   const x=out.getContext('2d'),i=Math.min(16,Math.floor(p*17));
   x.save();
   if(wipe){x.drawImage(original,0,0,out.width,out.height);x.beginPath();x.rect(0,0,out.width*Math.min(1,p*1.45),out.height);x.clip()}
   x.drawImage(image,(i%5)*w,Math.floor(i/5)*h,w,h,0,0,out.width,out.height);x.restore()
  }
 }
 function preview(card,s){
  const cv=card.querySelector('.thumb canvas');if(!cv)return;
  if(!card.querySelector('.eye-preview04'))RedconWork04.attachPreview(card,label(card));
  if(s.kind==='text'||s.kind==='anim'){
   card.querySelector('.eye-preview04')?.addEventListener('click',()=>cv.show16?.(),true);return
  }
  let token=0,saved;
  // A visible static poster must exist independently of pointer events.
  const filter12=['grade','lut','look'].includes(s.kind);
  const poster10=filter12||s.kind==='fx'||s.kind==='join';
  let picture=sample;
  // Do not show a black frame from a fade-in as the filter example.
  if(filter12&&cv._filterAsset12)RedconColor04.imageFor(cv._filterAsset12).then(im=>{
   if(!cv.isConnected||!im||im===sample)return;
   const probe=copy(im,32,18).getContext('2d').getImageData(0,0,32,18).data;
   let low=255,high=0;
   for(let i=0;i<probe.length;i+=4){
    const y=(probe[i]+probe[i+1]*2+probe[i+2])*probe[i+3]/1020;
    low=Math.min(low,y);high=Math.max(high,y)
   }
   if(high-low>=24){picture=im;if(!active10)schedule()}
  });
  let active10=false;
  const initial=()=>{
   if(!cv.isConnected||!picture.naturalWidth||active10)return;
   const x=cv.getContext('2d');
   if(!x)return;
   if(!poster10&&(cv.dataset.posterReady||x.getImageData(cv.width>>1,cv.height>>1,1,1).data[3]))return;
   const src=copy(picture,cv.width,cv.height);
   try{
    const phase=filter12?1:s.kind==='join'?(s.id==='zj-black'||s.id==='zj-white'?.27:.46):.88;
    painter(src,cv.width,cv.height)(cv,phase);
    // A dip-to-black, bright flash or dark source cannot serve as a poster.
    const d=x.getImageData(0,0,cv.width,cv.height).data;
    let lo=255,hi=0;
    for(let i=0;i<d.length;i+=92){const l=(d[i]+d[i+1]+d[i+2])/3;lo=Math.min(lo,l);hi=Math.max(hi,l)}
    if(hi-lo<18)x.drawImage(src,0,0)
   }catch{x.drawImage(src,0,0)}
   cv.dataset.posterReady='1'
  };
  const schedule=()=>deferPoster07(card,initial);
  const ready=()=>{
   // Give every filter, including those just below the fold, a real first frame.
   if(filter12&&!active10&&cv.isConnected&&picture.naturalWidth)
    cv.getContext('2d').drawImage(picture,0,0,cv.width,cv.height);
   schedule()
  };
  if(sample.complete)ready();else sample.addEventListener('load',ready,{once:true});
  function painter(src,w,h){
   const fx=['fx','look','grade','lut'].includes(s.kind)?processFrame(src,{id:uid(),start:pos-700,duration:1700,...recipe(s)},w,h):null;
   const second=sample.naturalWidth?copy(sample,w,h):src;
  if(sample.naturalWidth){const x=second.getContext('2d');x.save();x.translate(w,0);x.scale(-1,1);x.filter='hue-rotate(110deg)';x.drawImage(sample,0,0,w,h);x.restore()}
   return (out,p)=>{
    const x=out.getContext('2d');
    if(s.kind==='anim'){x.drawImage(src,0,0,w,h);ZeroText05.paint(x,s.style,{x:0,y:0},w,h,p*1700)}
    else if(s.kind==='fx'&&ZeroFX05.rows.some(r=>r.id===s.id)){x.drawImage(ZeroFX05.raster(src,w,h,[[s.id,1]],p*1.7,1.7,0,'card'),0,0,w,h)}
    else if(fx){x.drawImage(src,0,0,w,h);x.save();x.beginPath();x.rect(0,0,w*p,h);x.clip();x.drawImage(fx,0,0,w,h);x.restore()}
    else if(s.kind==='join')RedconStudioJoins.preview(x,src,second,p,s.id,w,h);
    else if(s.kind==='text'){x.fillStyle='#17222c';x.fillRect(0,0,w,h);x.globalAlpha=Math.min(1,p*3);x.drawImage(saved||cv,0,(1-p)*12,w,h);x.globalAlpha=1}
    else if(cv._rcPeek){cv._rcPeek(p);if(out!==cv)x.drawImage(cv,0,0,w,h)}
   }
  }
  const restore=()=>{token++;active10=false;if(saved)cv.getContext('2d').drawImage(saved,0,0);saved=null;if(!cv.dataset.posterReady||filter12&&picture!==sample)schedule()};
  card.addEventListener('pointerenter',()=>{
   card.onpointerenter=card.onpointerleave=card.onmouseenter=card.onmouseleave=null;
   if(reduced())return;
   if(!cv.dataset.posterReady)initial();active10=true;const k=++token,begin=performance.now(),w=cv.width,h=cv.height;let last=0;
   saved=copy(cv,w,h);
   if(!saved.getContext('2d').getImageData(Math.floor(w/2),Math.floor(h/2),1,1).data[3])saved=null;
   let render=null,epoch=begin;
   const reference=picture.naturalWidth?copy(picture,w,h):(saved||cv);
   if(poster10)try{render=painter(reference,w,h)}catch{}
   setTimeout(async()=>{
    if(k!==token||!card.isConnected||reduced())return;
    try{const exact=await exactSample(s,reference,picture!==sample,card);if(k===token){render=exact;epoch=performance.now();card.dataset.render06='export'}}
    catch(e){if(k===token){render=painter(reference,w,h);card.dataset.render06='fallback';console.warn(e.message)}}
   },115);
   function loop(now){
    if(k!==token||!card.isConnected||reduced())return;
    if(now-last>55){last=now;const b=card.getBoundingClientRect(),a=root.getBoundingClientRect();
     if(b.bottom<a.top||b.top>a.bottom)return restore();
     render?.(cv,Math.max(0,now-epoch)%1700/1700)
    }
    requestAnimationFrame(loop)
   }
   requestAnimationFrame(loop)
  },true);
  card.addEventListener('pointerleave',restore);
  card.querySelector('.eye-preview04')?.addEventListener('click',()=>{
   const still=copy($('canvas'),480,270),id=Symbol();cv._peekId06=id;
   let render=(out)=>out.getContext('2d').drawImage(still,0,0,out.width,out.height);
   cv._current06=(out,p)=>render(out,reduced()?.8:p);
   exactSample(s,still,true,card).then(fn=>{if(cv._peekId06===id){render=fn;card.dataset.monitor06='export'}})
    .catch(e=>{if(cv._peekId06===id){render=painter(still,480,270);card.dataset.monitor06='fallback';console.warn(e.message)}})
  },true)
 }
 function decorate(card){
  if(card.dataset.drag06)return;
  let s=data.get(card),d=card.dataset;
  if(d.asset)s={kind:'media',a:A.get(d.asset)};
  if(d.lut)s={kind:'lut',id:d.lut};
  if(d.zlook)s={kind:'grade',id:d.zlook};
  if(d.preset)s={kind:rcStudio.category()==='trans'?'join':'fx',id:d.preset};
  if(!s)return;d.drag06=s.kind;bind(card,s);
  if(!['store','media','cue'].includes(s.kind))preview(card,s)
 }
 new MutationObserver(()=>root.querySelectorAll('.studio-card').forEach(decorate)).observe(root,{childList:true});
 let drag,mark,timer,point;
 function clear(){mark?.classList.remove('drop06','bad06');mark=null;tlGuide(null)}
 function cancel(){if(!drag)return;clearInterval(timer);clear();drag.ghost.remove();drag=null}
 function target(x,y){
  const lane=document.elementsFromPoint(x,y).find(n=>n.matches('.lane')),t=T(lane?.dataset.tid);
  const bad=why=>({node:lane,why});
  if(!t)return bad(tr('Перетащите на дорожку','Drop on a track'));
  if(t.locked)return bad(tr('Дорожка заблокирована','Track locked'));
  const {s,duration,name}=drag,raw=(x-lane.getBoundingClientRect().left)*1000/px;
  const at=tlAligned(raw,drag.points,0,point.altKey).t;
  const clips=tlScenes.get(t.id).clips,c=clips.find(c=>c.start<=raw&&raw<c.start+c.duration);
  if(s.kind==='weather17'){
   if(t.kind==='effect')return {node:lane,at,run:()=>s.run(at,4000,t)};
   if(t.kind==='video'&&c&&!c.audioOnly05)return {node:tlNodes.get(c.id),at:c.start,duration:c.duration,run:()=>s.run(c.start,c.duration)};
   return bad(tr('Перетащите на клип видео или на дорожку FX','Drop on a video clip or an FX track'))
  }
  if(s.kind==='batch15')return ZeroBin15.drop(s.items,t,lane,at,raw);
  if(s.kind==='join'){
   const j=[...lane.querySelectorAll('.tl-join')].find(b=>Math.abs(parseFloat(b.style.left)-raw*px/1000)<18);
   if(!j)return bad(tr('Нужен стык двух видеоклипов','Drop at a video cut'));
   const {left,right}=j.dataset,reason=RedconStudioJoins.available(left,right);
   return {node:j,at:clips.find(c=>c.id===right).start,why:reason===true?'':reason,run:()=>RedconStudioJoins.apply(s.id,left,right)}
  }
  if(s.track){
   if(t.kind!==s.track)return bad(({video:tr('Нужна видеодорожка','Drop on video'),audio:tr('Нужна звуковая дорожка','Drop on audio'),text:tr('Нужна дорожка титров','Drop on titles')})[s.track]);
   return {node:lane,at,run:()=>s.run(t.id,at)}
  }
  if(t.kind==='effect'&&s.kind!=='reveal')return {node:lane,at,run:()=>change(()=>{
   const layer={id:uid(),kind:'effect',track:ZeroTracks.lane('effect',at,duration,t).id,name,start:at,in:0,duration,...recipe(s)};
   P.clips.push(layer);sel=layer.id
  })};
  if(t.kind!=='video'||!c?.asset)return bad(tr('Нужен видеоклип или слой FX','Drop onto a picture or FX lane'));
  return {node:tlNodes.get(c.id),at:c.start,run:()=>{
   if(s.kind==='fx'){const ok=RedconStudioFX.apply(s.id,c.id);if(ok&&(pos<c.start||pos>=c.start+c.duration))seek(c.start+Math.min(500,c.duration*.4));return ok}
   if(s.kind==='grade')return ZeroGrade.apply(c,s.id);
   if(s.kind==='lut')return change(()=>c.color04={...c.color04,enabled:true,lut:s.id});
   s.run(c)
  }}
 }
 function update(e){
  point=e;clear();const {clientX:x,clientY:y}=e,r=target(x,y),g=drag.ghost;
  mark=r.node;mark?.classList.add(r.why?'bad06':'drop06');g.classList.toggle('invalid',!!r.why);
  g.textContent=r.why||drag.name+'   ·   '+time(r.duration||drag.duration)+'   /   '+time(r.at);
  g.style.left=clamp(x+12,0,innerWidth-g.offsetWidth)+'px';g.style.top=Math.max(2,y-46)+'px';
  if(!r.why)tlGuide(r.at);return r
 }
 window.addEventListener('dragstart',e=>{
  const card=e.target.closest?.('#assets .studio-card,#assets [data-weather17]');if(!card)return;
  if(!card.dataset.weather17)decorate(card);
  const items=!card.dataset.weather17&&window.ZeroBin15?.dragItems(card);
  const s=items?{kind:'batch15',items,duration:ZeroBin15.lengthMs(items)}:data.get(card);if(!s)return;
  if(s.kind==='media'){s.track=kind(s.a);s.duration=ZeroMedia.range(s.a).d;s.run=(id,at)=>add(s.a,id,at)}
  const ghost=el('div','drag06');document.body.append(ghost);
  drag={s,name:items?tr('Выбрано · ','Selected · ')+items.length:s.name||label(card),duration:s.duration||(s.kind==='join'?500:3000),ghost,points:tlPoints()};
  e.dataTransfer.setData('application/x-zero-shelf',s.kind);
  e.dataTransfer.effectAllowed='copy';e.dataTransfer.setDragImage(el('canvas'),0,0);
  point=null;timer=setInterval(()=>{
   if(!point||!drag)return;const sc=$('scroll'),b=sc.getBoundingClientRect(),x=point.clientX,y=point.clientY;
   if(y<b.top||y>b.bottom||x<b.left||x>b.right)return;
   const dx=x>b.right-40?18:x<b.left+head()+28?-18:0,dy=y<b.top+28?-12:y>b.bottom-28?12:0;
   if(dx||dy){sc.scrollBy(dx,dy);update(point)}
  },40)
 },true);
 window.addEventListener('dragover',e=>{if(!drag)return;e.preventDefault();e.stopImmediatePropagation();update(e);e.dataTransfer.dropEffect='copy'},true);
 window.addEventListener('drop',e=>{
  if(!drag)return;e.preventDefault();e.stopImmediatePropagation();
  try{const r=update(e);if(r.why)status(r.why);else{status('');wrap(r.run)()}}finally{cancel()}
 },true);
 window.addEventListener('dragend',cancel,true);
 window.addEventListener('keydown',e=>{if(e.code==='Escape'&&drag){cancel();e.stopImmediatePropagation()}},true);
 function captions(h){
  for(const cue of [{text:tr('Новый субтитр','New caption'),start:0,end:2000},...P.captions]){
   const card=el('article','studio-card cue06'),duration=Math.max(1,cue.end-cue.start);
   card.append(el('h4','',cue.text),el('small','',time(duration)));
   const run=(id,at)=>change(()=>{
    const clip={id:uid(),track:ZeroTracks.lane('text',at,duration,T(id)).id,...Design15.fromCue(cue),start:at,duration,in:0};
    P.clips.push(clip);sel=clip.id
   });
   bind(card,{kind:'cue',cue,track:'text',duration,run});card.onclick=()=>run(null,snap(pos));h.append(card)
  }
 }
 return {bind,processFrame,captions,reduced,recipe,item:card=>{decorate(card);return data.get(card)}};
})();
