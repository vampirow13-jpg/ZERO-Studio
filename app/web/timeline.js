function group(name){let g=el('div','group');g.append(el('b','',name));let d=el('div','grid2');g.append(d);$('details').append(g);return d}
function field(g,name,v,set,opt={}){let label=el('label',opt.wide?'whole':'',name);let i;if(opt.list){i=el('select');for(let [v,k] of opt.list)i.add(new Option(k,v))}else{i=el(opt.multi?'textarea':'input');i.type=opt.type||'number';if(i.type==='number'){i.step=opt.step||'any';if(opt.min!=null)i.min=opt.min;if(opt.max!=null)i.max=opt.max}}i.value=v??'';i.setAttribute('aria-label',name);i.onchange=()=>{if(i.type==='number'&&(!Number.isFinite(i.valueAsNumber)||!i.checkValidity())){i.reportValidity();return}change(()=>set(i.type==='number'?i.valueAsNumber:i.value))};label.append(i);g.append(label);return i}
function inspector(){let d=$('details');d.replaceChildren();let c=C();if(!c){d.append(el('p','blank',tr('Выберите клип для настройки.','Select a clip to adjust it.')));let g=group(tr('Последовательность','Sequence'));field(g,'FPS',P.fps,v=>P.fps=v,{min:1,max:120,step:1});field(g,tr('Фон','Background'),P.background||'#17202a',v=>P.background=v,{type:'color'});return}
let a=A.get(c.asset),g=group(c.kind==='text'?tr('Титр','Title'):a?.name||'Clip');if(T(c.track)?.locked){g.append(el('div','blank',tr('Дорожка заблокирована','Track locked')));return}
field(g,tr('Начало, с','Start, s'),c.start/1000,v=>ZeroEdit.numericTiming(c,'start',v*1000),{min:0,step:.001});field(g,tr('Длина, с','Length, s'),c.duration/1000,v=>ZeroEdit.numericTiming(c,'duration',v*1000),{min:.001,step:.001,max:a&&a.kind!=='image'?(ZeroEdit.bounds(c,a).max)/1000:undefined});
if(c.kind==='text'){field(g,tr('Надпись','Title'),c.text,v=>c.text=v,{wide:true,multi:true});field(g,tr('Шрифт, px','Font, px'),c.fontSize||64,v=>c.fontSize=v,{min:1,max:1000});field(g,tr('Цвет','Color'),c.color||'#ffffff',v=>c.color=v,{type:'color'})}
if(a?.kind!=='audio'){g=group(tr('Композиция','Composition'));for(let k of ['x','y'])field(g,k.toUpperCase(),c[k]||0,v=>c[k]=v,{min:-2,max:2});if(c.kind!=='text'){field(g,tr('Масштаб','Scale'),c.scale??1,v=>c.scale=v,{min:.01,max:5});field(g,tr('Прозрачность','Opacity'),c.opacity??1,v=>c.opacity=v,{min:0,max:1})}
let kb=btn(tr('◆ Ключ X/Y','◆ Key X/Y'),()=>change(()=>{let t=clamp(Math.round(pos-c.start),0,c.duration);c.keys=(c.keys||[]).filter(k=>k.t!==t);c.keys.push({t,x:c.x||0,y:c.y||0});c.keys.sort((a,b)=>a.t-b.t)}));kb.className='whole';g.append(kb)}
if(a?.kind==='video'||a?.kind==='image'){g=group(tr('Обработка','Look'));let opts=items=>items.map(x=>[x[0],tr(x[1],x[2])]);field(g,tr('Фильтр','Filter'),c.filter||'',v=>c.filter=v,{list:opts([['','Нет','None'],['warm','Тёплый','Warm'],['cool','Холодный','Cool'],['mono','Ч/б','Mono'],['sepia','Сепия','Sepia'],['vivid','Яркий','Vivid']])});field(g,tr('Эффект','Effect'),c.effect||'',v=>c.effect=v,{list:opts([['','Нет','None'],['sharpen','Резкость','Sharpen'],['blur','Размытие','Blur'],['vignette','Виньетка','Vignette']])});field(g,tr('Переход','Transition'),c.transition||'',v=>c.transition=v,{list:opts([['','Нет','None'],['fade','Проявление','Fade-in']])});field(g,tr('Переход, мс','Fade, ms'),c.transitionDuration||300,v=>c.transitionDuration=v,{min:1,max:60000})}
if(window.redconLooks&&(a?.kind==='image'||a?.kind==='video')){g=group(tr('Студия образов','Look studio'));window.redconLooks.attach(g,c)}
if(a?.kind==='audio'||a?.hasAudio){g=group(tr('Звук','Audio'));field(g,tr('Громкость, дБ','Gain, dB'),c.volume||0,v=>c.volume=v,{min:-60,max:12});field(g,tr('Вход, мс','Fade in, ms'),c.fadeIn||0,v=>c.fadeIn=v,{min:0});field(g,tr('Выход, мс','Fade out, ms'),c.fadeOut||0,v=>c.fadeOut=v,{min:0})}}
// Studio timeline — millisecond interchange, frame-aligned interactions, local media previews.
let tlSnap=localStorage.getItem('rc.studio.magnet')!=='off',tlJoin=null,tlTrack=null,tlMounted=false,tlInitialZoom=true,tlDrawing=false,tlNodes=new Map(),tlScenes=new Map(),tlView=null;
let tlMediaCache=new Map(),tlInFlight=0,tlQueue=[],tlRenderJob=0,tlSequence=null;
const tlNS='http://www.w3.org/2000/svg';
const tlPaths={effect:'M10 3l2.3 6.7L19 12l-6.7 2.3L10 21l-2.3-6.7L1 12l6.7-2.3zM18 2v6m-3-3h6M20 16v5m-2.5-2.5h5',video:'M3 5h13v14H3z M16 10l5-3v10l-5-3',audio:'M4 10v4m4-7v10m4-14v18m4-14v10m4-7v4',text:'M4 6h16M12 6v13m-4 0h8',eye:'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',eyeOff:'M3 3l18 18M2 12s3.5-6 10-6c6.5 0 10 6 10 6s-1.3 2.1-3.7 3.8M6.3 16c1.5 1.1 3.4 2 5.7 2 1.3 0 2.5-.2 3.5-.7',lock:'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5z',unlock:'M8 10V7a4 4 0 0 1 7.8-1.5 M5 10h14v11H5z',volume:'M3 9h4l5-4v14l-5-4H3z M15 9c1.6 1.8 1.6 4.2 0 6m3-9c3.3 3.5 3.3 8.5 0 12',mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6l-6 6',magnet:'M3.5 5.5l5 5 3-3-5-5M10 12l1 1a4 4 0 0 0 5.7-5.7l-1-1 3-3 1 1A8.2 8.2 0 0 1 8 15.9l-1-1z',fit:'M3 5v14m18-14v14M7 12h10M9 9l-3 3 3 3m6-6l3 3-3 3',cut:'M3 5h18v14H3z M4 18L20 6',clock:'M12 3a9 9 0 1 0 .01 0z M12 7v5l3 2',flag:'M6 21V4m1 1h12l-3 4 3 4H7',photo:'M3 4h18v16H3z M4 17l5-5 3 3 3-5 5 7'};
function tlIcon(name){let s=document.createElementNS(tlNS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');let path=document.createElementNS(tlNS,'path');path.setAttribute('d',tlPaths[name]||tlPaths.video);s.append(path);return s}
function tlBtn(icon,label,event,pressed){let b=btn('',event,label);b.append(tlIcon(icon));if(pressed!=null)b.setAttribute('aria-pressed',String(!!pressed));return b}
function tlMillis(e,n){return Math.max(0,(e.clientX-n.getBoundingClientRect().left)*1000/px)}
function pointerTime(e,n){return tlMillis(e,n)}
const head=()=>$('tracks')?.querySelector('.rulerRow .trackHead')?.offsetWidth||parseFloat(getComputedStyle($('tracks')).getPropertyValue('--head'))||142;
function tlLabel(ms){let s=Math.max(0,Math.floor(ms/1000));return (s>=3600?Math.floor(s/3600)+':':'')+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function tlTimecode(ms){let fps=P.fps||24,f=Math.round(Math.max(0,ms)*fps/1000),base=Math.round(fps);return [Math.floor(f/(base*3600)),Math.floor(f/(base*60))%60,Math.floor(f/base)%60,f%base].map(v=>String(v).padStart(2,'0')).join(':')}
function tlName(c){if(c.kind==='effect')return c.name||'FX';if(c.sequenceId)return '◇ '+(c.name||tr('Составной клип','Compound clip'));return A.get(c.asset)?.name||c.text||tr('Клип','Clip')}
function tlPixels(t){return t*px/1000}
function tlDuration(){return Math.max(0,D())}
function tlNotice(s){status(s)}
function tlSelected(c){if(!c)return;sel=c.id;tlTrack=c.track;tlJoin=null;$('tracks').querySelectorAll('.clip.selected').forEach(n=>n.classList.remove('selected'));$('tracks').querySelectorAll('.tl-join.selected').forEach(n=>n.classList.remove('selected'));let node=tlNodes.get(c.id);if(node)node.classList.add('selected');$('split').disabled=$('del').disabled=!!T(c.track)?.locked;inspector();document.dispatchEvent(new CustomEvent('redcon:selection',{detail:{clipId:c.id,trackId:c.track}}))}
function tlGetMedia(id,mode){let key=id+':'+mode;if(tlMediaCache.has(key)){let o=tlMediaCache.get(key);o.seen=performance.now();return o}let obj={id,mode,state:'waiting',seen:performance.now()};tlMediaCache.set(key,obj);tlQueue.push(obj);tlPump();return obj}
function tlPump(){while(tlInFlight<(playing?1:2)&&tlQueue.length){let obj=tlQueue.shift();tlInFlight++;(async()=>{try{let r=await fetch('/api/studio/media/'+encodeURIComponent(obj.id)+'?kind='+obj.mode,{priority:'low'});if(!r.ok)throw Error('Preview unavailable');if(obj.mode.startsWith('wave')){let json=await r.json();obj.bins=Uint8Array.fromBase64(json.envelope||'');obj.rms=Uint8Array.fromBase64(json.rms||'');obj.stepMs=+json.stepMs;obj.ms=Number(json.durationSeconds)*1000}else{let blob=await r.blob();obj.image=await createImageBitmap(blob);if(!obj.image.width)throw Error('No preview')}obj.state='ready'}catch{obj.state='failed'}finally{tlInFlight--;tlPump();if(tlMediaCache.size>300){let candidates=[...tlMediaCache.entries()].filter(([,v])=>v.state!=='waiting').sort((a,b)=>a[1].seen-b[1].seen);for(let [k,v] of candidates.slice(0,30)){v.image?.close?.();tlMediaCache.delete(k)}}tlSourceReady20(obj.id);window.ZeroAudio14?.waveReady(obj.id)}})()}}
// Loading a still should not replace the ruler or the transition buttons.
// Coalesce frame notifications, then measure before writing canvas sizes.
const tlDirtyFilms20=new Set();
let tlFilmJob20=0;
function tlFilmReady20(cv){
 if(!cv?.isConnected)return;
 delete cv.dataset.render;
 tlDirtyFilms20.add(cv);
 if(tlFilmJob20)return;
 tlFilmJob20=requestAnimationFrame(()=>{
  tlFilmJob20=0;
  const films=Array.from(tlDirtyFilms20);tlDirtyFilms20.clear();
  if(!tlView||window.redconTimelineDragging||tlRenderJob)return;
  const {start,end}=tlBounds(),batch=[];
  for(const film of films){
   if(!film.isConnected)continue;
   const node=film.closest('.clip'),c=node?._span10;
   if(c&&tlNodes.get(c.id)===node)batch.push([node,c,node.clientHeight])
  }
  for(const [node,c,height] of batch)tlCanvas(node,c,A.get(c.asset),start,end,height)
 })
}
function tlSourceReady20(asset){
 for(const node of tlNodes.values()){
  const c=node._span10;
  if(c&&(c.asset===asset||c.sequenceId)){
   const film=node.querySelector('.tl-film');
   tlFilmReady20(film)
  }
 }
}
function tlRenderSoon(){if(tlRenderJob)return;tlRenderJob=requestAnimationFrame(()=>{tlRenderJob=0;tlRenderVisible()})}
function tlFit(){let sc=$('scroll'),d=Math.max(tlDuration(),1000),space=Math.max(120,sc.clientWidth-head()-28);return clamp(space/(d/1000),.012,720)}
function tlSetZoom(z,anchor,viewportX){if(window.JoinTools20?.cancelDrag)return;let sc=$('scroll');if(!sc)return;let x=viewportX??Math.max(0,sc.clientWidth-head())*.4;let t=anchor??((sc.scrollLeft+x)/px*1000);px=clamp(z,.012,720);let zoom=$('zoom');if(zoom){zoom.value=px;zoom.title=Math.round(px*10)/10+' px/s'}tlInitialZoom=false;timeline();sc.scrollLeft=Math.max(0,tlPixels(t)-x);tlRenderSoon()}
function tlToggleSnap(){tlSnap=!tlSnap;window.rcPersistPref('rc.studio.magnet',tlSnap?'on':'off');tlControlText()}
function tlControlText(){let b=$('tlMagnet'),fit=$('tlFit');if(b){b.setAttribute('aria-pressed',String(tlSnap));b.title=tr('Привязка к стыкам и курсору (N; Alt временно отключает)','Snap to edges and playhead (N; Alt temporarily bypasses)');b.setAttribute('aria-label',b.title)}if(fit){fit.title=tr('Вместить весь монтаж (Shift+Z)','Fit sequence (Shift+Z)');fit.setAttribute('aria-label',fit.title)}}
function tlInstall(){if(tlMounted)return;tlMounted=true;let css=el('link');css.rel='stylesheet';css.href='/timeline-studio.css';document.head.append(css);let sc=$('scroll'),zoom=$('zoom');sc.classList.add('tl-scroll');sc.addEventListener('scroll',()=>{if(tlView?.scroll20!==sc.scrollLeft)tlRenderSoon()},{passive:true});sc.addEventListener('wheel',e=>{
 if(e.altKey&&e.deltaY){
  const lane=e.target.closest('.trackRow')?.querySelector('.lane');
  if(lane?._set15){e.preventDefault();e.stopPropagation();lane._set15(lane.offsetHeight+(e.deltaY<0?10:-10),true)}
  return
 }
 if(e.ctrlKey||e.metaKey){e.preventDefault();let x=clamp(e.clientX-sc.getBoundingClientRect().left-head(),0,sc.clientWidth-head()),anchor=(x+sc.scrollLeft)*1000/px;tlSetZoom(px*(e.deltaY<0?1.18:1/1.18),anchor,x)}else if(e.shiftKey&&!e.deltaX){e.preventDefault();sc.scrollLeft+=e.deltaY}},{passive:false});let zbox=zoom?.closest('.zoomBar20')||zoom?.closest('label')||zoom;if(zoom){zoom.min='.012';zoom.max='720';zoom.step='any';zoom.setAttribute('aria-label',tr('Масштаб таймлайна','Timeline zoom'));zoom.onchange=()=>tlInitialZoom=false}
if(zbox){let mag=tlBtn('magnet','Snap',tlToggleSnap);mag.id='tlMagnet';let fit=tlBtn('fit','Fit',()=>tlSetZoom(tlFit(),0,0));fit.id='tlFit';zbox.before(mag,fit);window.Timeline20?.init()}
document.addEventListener('keydown',e=>{if(e.defaultPrevented||e.target.closest('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;let k=e.code;if(!e.ctrlKey&&!e.metaKey&&k==='KeyN'){e.preventDefault();tlToggleSnap()}else if(!window.ZeroKeys&&e.shiftKey&&!e.ctrlKey&&!e.metaKey&&k==='KeyZ'){e.preventDefault();tlSetZoom(tlFit(),0,0)}else if(['BracketLeft','BracketRight'].includes(k)){e.preventDefault();let m=[...P.markers].map(m=>m.t).sort((a,b)=>a-b),next=k==='BracketLeft'?m.filter(t=>t<pos-1).pop():m.find(t=>t>pos+1);stop();seek(next??(k==='BracketLeft'?0:D()));tlReveal(pos)}});
new ResizeObserver(()=>{tlFitRows11();tlRenderSoon()}).observe(sc)}
function tlReveal(t,headWidth=head()){
 const sc=$('scroll'),lp=tlPixels(t),space=sc.clientWidth-headWidth,edge=sc.scrollLeft+space-12;
 if(lp<sc.scrollLeft||lp>edge){sc.scrollLeft=Math.max(0,lp-space*.25);return}
 // Page before an imminent transition, keeping both sides of the splice
 // visible. Never wait for the actual cut to allocate the next filmstrips.
 if(!playing||!tlView||space<320||(window.ZeroPlayer05?.rate||1)!==1)return;
 if(tlView.edge20!==edge||tlView.px20!==px){
  tlView.edge20=edge;tlView.px20=px;tlView.early20=edge;
  for(const c of P.clips){
   const j=c.join;
   if(!j||c.enabled===false||T(c.track)?.hidden)continue;
   const a=tlPixels(c.start-(j.overlay08?j.duration*.5:0)),b=a+tlPixels(j.duration);
   if(a<edge&&edge<=b+8&&edge-a<space*.36){
    tlView.early20=Math.min(tlView.early20,a-Math.min(space*.08,tlPixels(110)))
   }
  }
 }
 if(lp>=tlView.early20)sc.scrollLeft=Math.max(0,lp-space*.25)
}
// Finish an initial auto-scroll before starting the playback clock.
function tlPreparePlay20(t){
 if(!tlView)return;
 tlReveal(t);
 if(tlView.scroll20!==$('scroll').scrollLeft){
  cancelAnimationFrame(tlRenderJob);tlRenderJob=0;tlRenderVisible()
 }
}
function tlPoints(ignore){let arr=[0,pos];for(let m of P.markers)arr.push(m.t);for(let c of P.clips)if(c.id!==ignore)arr.push(c.start,c.start+c.duration);return arr.filter(Number.isFinite).sort((a,b)=>a-b)}
function tlNear(t,points){let lo=0,hi=points.length;while(lo<hi){let mid=lo+hi>>1;if(points[mid]<t)lo=mid+1;else hi=mid}let a=points[lo]??Infinity,b=lo?points[lo-1]:Infinity;return Math.abs(t-b)<Math.abs(a-t)?b:a}
function tlAligned(raw,points,sideOffset=0,alt=false){let normal=Math.max(0,snap(raw));if(!tlSnap||alt)return {t:normal};let best=Infinity,guide=null,delta=0;for(let edge of sideOffset?[0,sideOffset]:[0]){let p=tlNear(raw+edge,points),d=p-(raw+edge);if(Math.abs(d)<best){best=Math.abs(d);delta=d;guide=p}}return best<=Math.min(200,6/px*1000)&&raw+delta>=0?{t:ZeroTracks.tick(raw+delta),guide}:{t:normal}}
function tlGuide(guide){let g=$('tracks').querySelector('.tl-guide');if(g){g.hidden=guide==null;if(guide!=null)g.style.left=(head()+tlPixels(guide))+'px'}}
function tlHead(track,i){let h=el('div','trackHead tl-head');h.dataset.kind=track.kind;let name=el('span','trackName',track.name||track.id),nameBox=el('div','tl-track-title');name.title=track.name;let ico=tlIcon(track.kind);nameBox.append(ico,name);h.append(nameBox);let ctl=el('div','tl-lane-controls');for(let [prop,ic,off,word] of [['locked','lock','unlock',tr('Заблокировать дорожку','Lock track')],...(track.kind!=='audio'?[['hidden','eyeOff','eye',tr('Скрыть дорожку','Hide track')]]:[]),...(['audio','video'].includes(track.kind)?[['muted','mute','volume',tr('Отключить звук','Mute track')]]:[])]){let b=tlBtn(track[prop]?ic:off,word+' · '+track.name,()=>change(()=>track[prop]=!track[prop]),track[prop]);b.dataset.prop=prop;ctl.append(b)}h.append(ctl);window.ZeroAudioUI?.head(h,track);window.Timeline20?.head(h,track);return window.RedconWork04?.markHead(h,track)||h}
function tlBounds(){let sc=$('scroll'),start=Math.max(0,sc.scrollLeft-180),end=sc.scrollLeft+sc.clientWidth-head()+180;return {start,end}}
function tlRuler(r,w){let {start,end}=tlBounds();r.replaceChildren();let fps=P.fps||24,frameDur=1000/fps,step=[1,2,4,8,12,16,24,25,30,40,50,60,90,120,180,240,360,480,720,1200,1800,3600,6000,12000,30000,100000].map(f=>f*frameDur).find(t=>tlPixels(t)>=62)||86400000;if(px<=180){let sec=[.5,1,2,5,10,15,30,60,120,300,600,1800,3600,7200,14400].find(x=>x*px>=60)||14400;step=sec*1000}
let first=Math.max(0,Math.floor(start/tlPixels(step))),last=Math.ceil(Math.min(w,end)/tlPixels(step));for(let i=first;i<=last;i++){let t=i*step,frac=Math.round((t%1000)*P.fps/1000),n=el('span','tick',step<1000&&frac?tlLabel(t)+'·'+String(frac).padStart(2,'0')+'f':tlLabel(t));n.style.left=tlPixels(t)+'px';r.append(n)}let pin=el('i','tl-pin');pin.style.left=tlPixels(pos)+'px';r.append(pin);r.style.setProperty('--minor',Math.max(4,tlPixels(step)/5)+'px');for(let m of P.markers){let x=tlPixels(m.t);if(x<start||x>end)continue;let flag=btn('',e=>{e.stopPropagation();stop();seek(m.t)},m.name||tr('Маркер','Marker'));flag.className='flag';flag.style.left=x+'px';flag.onpointerdown=e=>e.stopPropagation();window.ZeroEdit?.decorateMarker(flag,m);r.append(flag)}}
function tlScrub(e,n){if(e.button!==0)return;stop();e.preventDefault();let doSeek=ev=>{if(ev.type==='pointermove')window.ZeroPlayer05?.scrub();seek(Math.min(D(),snap(tlMillis(ev,n))))};doSeek(e);n.setPointerCapture(e.pointerId);n.onpointermove=doSeek;n.onpointerup=n.onpointercancel=()=>{window.ZeroPlayer05?.scrubEnd();n.onpointermove=null;n.onpointerup=null;n.onpointercancel=null}}
function tlJoinClick(l,r,track){let join={leftId:l.id,rightId:r.id,trackId:track.id};tlJoin=join;let c={...join};if(typeof window.redconStudioJoin==='function')window.redconStudioJoin(c);else document.dispatchEvent(new CustomEvent('redcon:join',{detail:c}));let j=$('tracks').querySelector('.tl-join[data-right="'+CSS.escape(r.id)+'"]');j?.classList.add('selected')}
function tlJoins(track,clips,lane,lo,hi){
 if(track.kind!=='video'||track.locked)return;
 // An idle poster, waveform or scroll refresh must not destroy the element
 // that owns pointer capture. Reuse visible cuts for the life of this lane.
 const cached=new Map();
 for(const node of lane.querySelectorAll('.tl-join'))cached.set(node.dataset.right,node);
 for(let i=1;i<clips.length;i++){
  const l=clips[i-1],r=clips[i],delta=r.start-l.start-l.duration;
  const hasJoin=!!(r.join?.leftId===l.id&&Math.abs(delta+(r.join.overlay08?0:r.join.duration))<=1.001);
  if(!hasJoin&&Math.abs(delta)>1.001)continue;
  const x=tlPixels(r.start);if(x<lo||x>hi)continue;
  const old=cached.get(r.id);
  if(old&&old._left20===l&&old._right20===r&&old._style20===r.join&&old._px20===x){
   old.classList.toggle('selected',tlJoin?.rightId===r.id);
   cached.delete(r.id);continue
  }
  const j=tlBtn('cut',tr('Переход между клипами: ','Transition between clips: ')+tlName(l)+' → '+tlName(r),()=>tlJoinClick(l,r,track));
  j.className='tl-join'+(tlJoin?.rightId===r.id?' selected':'')+(hasJoin?' applied':'');
  if(hasJoin&&r.join.overlay08){
   const w=Math.max(4,tlPixels(r.join.duration));
   j.style.setProperty('--join-width',w+'px');j.classList.add('overlay08')
  }
  if(hasJoin)window.Timeline20?.join(j,r,tlPixels(r.join.duration));
  j._left20=l;j._right20=r;j._style20=r.join;j._px20=x;
  j.dataset.right=r.id;j.dataset.left=l.id;j.style.left=x+'px';
  j.onpointerdown=e=>e.stopPropagation();lane.append(j)
 }
 for(const node of cached.values())if(!node.classList.contains('jm-adjust20'))node.remove()
}
// For long files refine only the visible source range. The full envelope stays compact.
function tlDetail10(c,a,start,w,base){
 if(base?.state!=='ready'||!(base.stepMs>1))return null;
 const source=x=>ZeroSpeed.sourceAt(c,Math.min(c.duration,(start+x)*1000/px));
 const lo=Math.max(0,source(0)),hi=Math.min(base.ms,source(w));
 if(hi<=lo||hi-lo>w*base.stepMs*1.6)return null;
 const first=Math.floor(lo/30000),last=Math.ceil(hi/30000)-1;
 if(last-first>=6)return null;
 const parts=[];
 for(let i=first;i<=last;i++)parts.push(tlGetMedia(a.id,'wave&block='+i));
 return parts.every(p=>p.state==='ready')?{offset:first*30000,parts}:null
}
function tlEnvelope09(ctx,c,data,start,w,y,h,small,detail,busTrack=T(c.track),view=null){
 if(detail?.parts.length===1)data={stepMs:1,bins:detail.parts[0].bins,rms:detail.parts[0].rms};
 else if(detail){
  const n=detail.parts.length*30000,bins=new Uint8Array(n),rms=new Uint8Array(n);
  detail.parts.forEach((p,i)=>{bins.set(p.bins.subarray(0,30000),i*30000);rms.set(p.rms.subarray(0,30000),i*30000)});
  data={stepMs:1,bins,rms}
 }
 const bins=data.bins,dt=data.stepMs;
 if(!bins?.length||!dt)return;
 const top=small?y:y+(view?3:Math.min(14,h*.24)),floor=y+h-1,amp=Math.max(1,floor-top);
 ctx.save();ctx.beginPath();ctx.rect(0,y,w,h);ctx.clip();
 const back=ctx.createLinearGradient(0,y,0,floor);
 back.addColorStop(0,small?'#0c171cec':view?'#151b20':'#103437');back.addColorStop(1,small?'#092325f8':view?'#0c1c21':'#0a2328');
 ctx.fillStyle=back;ctx.fillRect(0,y,w,h);
 const ratio=Math.hypot(ctx.getTransform().a,ctx.getTransform().b)||1,snap16=n=>Math.round(n*ratio)/ratio;
 if(!small&&h>54){
  ctx.fillStyle='#e1fffe16';
  for(const level of [.25,.5,.75])ctx.fillRect(0,snap16(floor-amp*level),w,1/ratio)
 }
 const ppm=view?.pixels||px;
 const constant=!c.speed05?.points?.length&&typeof c.speed!=='object';
 const source=x=>{
  const ms=Math.min(c.duration,(start+x)*1000/ppm);
  return ((constant?(c.in||0)+ms*(+c.speed||1):ZeroSpeed.sourceAt(c,ms))-(detail?.offset||0))/dt;
 };
 // Aggregate the whole source interval covered by each pixel so transients survive zooming out.
 let a=source(0);
 const gain=ZeroAudioKernel.settings(c),cursor={i:0};
 const levels=data.rms;
 const bus=ZeroAudioKernel.settings(busTrack),busCursor={i:0};
 function scale(s,t,k){
  let amp=10**((ZeroAudioKernel.autoDb(s,t,k)+s.normDb)/20)*ZeroAudioKernel.fadeLevel(s,t);
  if(s.after14)for(const layer of s.after14)amp*=scale(layer.p,t+layer.offset,layer.cursor??={i:0});
  return amp
 }
 // Pool peaks and weighted power, never average a transient away.
 const stride=small||w<65?1:ppm>=420&&h>48?3:2;
 const lift=v=>amp*Math.log1p(1.65*Math.min(1,v))/Math.log(2.65);
 const ink=ctx.createLinearGradient(0,top,0,floor);
 ink.addColorStop(0,'#d1fff1');ink.addColorStop(.55,'#72edce');ink.addColorStop(1,'#39bfae');
 for(let x=0;x<w;){
  const dx=Math.min(w-x,x===0?stride-(Math.floor(start)%stride):stride);
  const b=source(x+dx),ms=(start+x+dx/2)*1000/ppm;
  let peak=0,power=0,weight=0;
  for(let i=Math.max(0,Math.floor(a)),end=Math.min(bins.length,Math.ceil(b));i<end;i++){
   peak=Math.max(peak,bins[i]);
   const f=Math.min(i+1,b)-Math.max(i,a);
   power+=(levels?.[i]||0)**4*f;weight+=f
  }
  a=b;
  if(peak&&weight>0){
   const k=Math.sqrt(scale(gain,ms,cursor)*scale(bus,c.start+ms,busCursor))/255;
   const norm=peak*k,r=lift(norm),body=lift(Math.min(norm,(power/weight)**.25*k));
   const left=snap16(x),width=Math.max(1/ratio,snap16(x+dx)-left-(dx===1?0:Math.max(1,Math.round(ratio*(view?.gap??.52)))/ratio));
   if(r>.12){
    const tip=snap16(floor-r),tissue=snap16(floor-body);
    ctx.fillStyle=small?'#67c8b6':'#3f8e8e';ctx.fillRect(left,tip,width,floor-tip);
    ctx.fillStyle=ink;ctx.fillRect(left,tissue,width,floor-tissue);
    ctx.fillStyle=norm>=1?'#ff806d':norm>.84?'#ffd06d':'#adffe4';
    ctx.fillRect(left,tip,width,Math.min(Math.max(1/ratio,r),norm>.84?Math.max(2,r-lift(.84)):small?1/ratio:1.5))
   }
  }
  x+=dx
 }
 ctx.restore()
}
function tlAudioChanged10(id){
 const n=tlNodes.get(id);
 if(n){const cv=n.querySelector('.tl-film');if(cv)delete cv.dataset.render}
 else for(const node of tlScenes.get(id)?.lane.querySelectorAll('.tl-film')||[])delete node.dataset.render;
 tlRenderSoon()
}
// Only workspace resizing changes the automatic row sizes. Manual rows
// override their own slot and any excess stays inside the timeline scrollport.
const tlRowMin12={audio:36,video:32,text:30,effect:30};
function tlFitRows11(){
 const sc=$('scroll');if(!sc||!tlView||!sc.clientHeight)return;
 const rows=[...tlScenes.values()],ruler=tlView.ruler.offsetHeight||24;
 // The horizontal scrollbar may appear only after clips and ruler labels
 // mount. Keep the same allowance through that first layout and redraws.
 const bar=Math.max(10,sc.offsetHeight-sc.clientHeight);
 const free=Math.max(0,sc.offsetHeight-bar-ruler-13);
 const sizes={audio:57,video:45,text:32,effect:45};
 let need=0,base=0;
 for(const {track:t} of rows){need+=tlRowMin12[t.kind];base+=sizes[t.kind]}
 const factor=clamp((free-need)/Math.max(1,base-need),0,1);
 const up=Math.min(3.5,Math.max(1,free/Math.max(1,base)));
 for(const {track:t,lane} of rows){
  const min=tlRowMin12[t.kind],normal=Math.floor((min+(sizes[t.kind]-min)*factor)*up);
  const height=lane._height11||normal,row=lane.parentElement;
  if(row.style.height!==height+'px')row.style.height=height+'px';
  lane._grip11?.setAttribute('aria-valuenow',String(height))
 }
}
function tlZoomSlider11(z){
 const sc=$('scroll'),available=sc.clientWidth-head();
 const x=tlPixels(pos)-sc.scrollLeft;
 if(x>=0&&x<=available)tlSetZoom(z,pos,x);
 else tlSetZoom(z);
}
function tlResizeTrack10(h,lane,t){
 const grip=el('div','tl-height10'),key='zero.trackHeight10.'+t.id;
 const limit=v=>clamp(Math.round(v),tlRowMin12[t.kind],224);
 const title=tr('Высота этой дорожки · тяните вверх или вниз · двойной щелчок для сброса','Resize only this track · double-click to reset');
 grip.title=title;grip.tabIndex=0;grip.role='separator';grip.setAttribute('aria-label',title);
 grip.setAttribute('aria-orientation','horizontal');
 grip.setAttribute('aria-valuemin',limit(0));grip.setAttribute('aria-valuemax','224');
 lane._grip11=grip;
 // Honour heights saved by older projects, without a second resize handle.
 let saved=null;try{saved=localStorage.getItem(key)}catch{}
 const value=Number(saved??t.height05);
 lane._height11=value>0?limit(value):0;
 const set=(v,save=false)=>{
  lane._height11=v?limit(v):0;
  tlFitRows11();tlRenderSoon();
  if(save)try{localStorage.setItem(key,String(lane._height11))}catch{}
 };
 lane._set15=set;
 grip.onpointerdown=e=>{
  if(e.button!==0)return;e.preventDefault();e.stopPropagation();
  const initial=lane.offsetHeight,start=e.clientY,old=lane._height11;
  let moved=false;
  grip.setPointerCapture(e.pointerId);
  const move=p=>{
   if(p.pointerId!==e.pointerId)return;
   const dy=p.clientY-start;
   if(!moved&&Math.abs(dy)<1)return;
   moved=true;set(initial+dy)
  };
  const end=p=>{
   if(p.pointerId!==e.pointerId)return;
   const ok=p.type==='pointerup';
   if(ok)move(p);
   grip.onpointermove=grip.onpointerup=grip.onpointercancel=grip.onlostpointercapture=null;
   if(!moved)return;
   set(ok?lane._height11:old,ok);
   if(ok){
    const sc=$('scroll'),overflow=grip.getBoundingClientRect().bottom-sc.getBoundingClientRect().top-sc.clientHeight;
    if(overflow>0)sc.scrollTop+=Math.ceil(overflow)
   }
  };
  grip.onpointermove=move;grip.onpointerup=grip.onpointercancel=grip.onlostpointercapture=end
 };
 grip.onclick=e=>e.stopPropagation();
 grip.ondblclick=e=>{e.stopPropagation();set(0,true)};
 grip.onkeydown=e=>{if(['ArrowDown','ArrowUp','Home'].includes(e.key)){
  e.preventDefault();e.stopPropagation();set(e.key==='Home'?0:lane.offsetHeight+(e.key==='ArrowUp'?-8:8),true)
 }};
 h.append(grip)
}
function tlCompound13(node,c,lo,hi,box){
 const cv=node.querySelector('.tl-film');if(!cv)return;
 const left=tlPixels(c.start),start=Math.max(0,Math.floor(lo-left)),end=Math.min(tlPixels(c.duration),hi-left);
 if(end<=start)return;
 const w=Math.ceil(end-start),h=Math.max(10,(box??node.clientHeight)-1),ratio=Math.min(2,devicePixelRatio||1);
 const key=[c.in,c.duration,c.speed,w,h,start,px,ratio].join('|');
 if(cv.dataset.render===key)return;
 const layers=ZeroNest.layers(c),visual=!c.audioOnly05&&T(c.track)?.kind!=='audio',wave=!c.detach05&&!c.muted&&layers.audio.length;
 const band=visual?(wave?Math.max(10,Math.round(h*.29)):0):h,film=h-band;
 cv.style.left=start+'px';cv.style.width=w+'px';cv.style.height=h+'px';
 cv._want15=new Set();cv.width=Math.round(w*ratio);cv.height=Math.round(h*ratio);
 const x=cv.getContext('2d');x.scale(ratio,ratio);x.fillStyle='#1e363b';x.fillRect(0,0,w,h);
 let pending=false;
 const section=(row,draw)=>{
  const {item:v}=row,at=tlPixels(v.start),from=Math.max(start,at),to=Math.min(end,at+tlPixels(v.duration));
  if(to<=from)return;
  x.save();x.beginPath();x.rect(from-start,0,to-from,h);x.clip();x.translate(from-start,0);
  draw(Math.max(0,from-at),Math.ceil(to-from));x.restore()
 };
 if(film>0)for(const row of layers.picture)section(row,(off,len)=>{
  const {a,item:v}=row,n=a.kind==='image'?1:6,obj=tlGetMedia(a.id,n===1?'poster':'strip');
  if(obj.state==='waiting'){pending=true;return}
  if(!obj.image)return;
  const img=obj.image,sw=img.width/n,sh=img.height,tile=Math.max(24,Math.round(film*16/9));
  const k=Math.max(tile/sw,film/sh),cw=tile/k,ch=film/k;
  for(let i=Math.floor(off/tile)*tile;i<len+off;i+=tile){
   const ms=ZeroSpeed.sourceAt(v,Math.min(v.duration,(i+tile/2)*1000/px));
   const f=clamp(Math.floor(ms/Math.max(1,a.duration||v.duration)*n),0,n-1);
   if(n===1||!window.Z15?.frame(x,cv,a,ms,i-off,0,tile+.3,film))x.drawImage(img,sw*f+(sw-cw)/2,(sh-ch)/2,cw,ch,i-off,0,tile+.3,film)
  }
 });
 if(wave){
  const rows=[...new Set(layers.audio.map(q=>q.item.track))],count=Math.min(rows.length,Math.max(1,Math.floor(band/14)));
  for(const row of layers.audio)section(row,(off,len)=>{
   const {a,item:v,lane}=row,obj=tlGetMedia(a.id,'wave');
   if(obj.state==='waiting'){pending=true;return}
   if(obj.state!=='ready')return;
   const bh=band/count,top=film+(rows.indexOf(v.track)%count)*bh,detail=tlDetail10(v,a,off,len,obj);
   if(!detail&&obj.stepMs>1&&len*obj.stepMs*1.6>len*1000/px&&[...tlMediaCache.values()].some(q=>q.id===a.id&&q.state==='waiting'))pending=true;
   tlEnvelope09(x,v,obj,off,len,top,bh,bh<25,detail,lane)
  })
 }
 if(!pending){cv.dataset.render=key;node.dataset.preview='ready'}
}
// Reattach the previous film only while rebuilding visible nodes. Images
// outside the viewport are not retained after this synchronous refresh.
let oldFilms13=null;
function tlCanvas(node,c,a,lo,hi,box){if(c.sequenceId)return tlCompound13(node,c,lo,hi,box);if(!a)return;let cv=node.querySelector('.tl-film');if(!cv)return;let mode=c.audioOnly05||a.kind==='audio'?'wave':a.kind==='image'?'poster':'strip';let obj=tlGetMedia(a.id,mode);if(obj.state!=='ready'){node.dataset.preview=obj.state;return}let total=tlPixels(c.duration),start=Math.max(0,Math.floor(lo-tlPixels(c.start))),end=Math.min(total,Math.ceil(hi-tlPixels(c.start)));if(end<=start)return;let w=Math.max(1,Math.ceil(end-start)),h=Math.max(10,(box??node.clientHeight)-1);let ratio=Math.min(2,window.devicePixelRatio||1);w=Math.min(w,Math.max(4600,innerWidth+1500));let sound=!c.audioOnly05&&!c.muted&&a.kind==='video'&&a.hasAudio?tlGetMedia(a.id,'wave'):null;const detail=tlDetail10(c,a,start,w,mode==='wave'?obj:sound);let key=[a.id,mode,detail?.offset,c.in,c.speed,JSON.stringify(c.speed05?.points),c.speed05?.proxy,c.audioOnly05,c.duration,a.duration,w,h,start,px,ratio,sound?.state];if(sound||mode==='wave')key.push(c.start,c.volume,c.fadeIn,c.fadeOut,c.muted,c.track,JSON.stringify(c.audio05),JSON.stringify(c.audio04),JSON.stringify(T(c.track)?.audio05),JSON.stringify(T(c.track)?.audio04));if(cv.dataset.render===key.join('|')){node.dataset.preview='ready';return}cv.dataset.render=key.join('|');node.dataset.preview='ready';cv.style.left=start+'px';cv.style.width=w+'px';cv.style.height=h+'px';cv._want15=new Set();cv.width=Math.round(w*ratio);cv.height=Math.round(h*ratio);let ctx=cv.getContext('2d');ctx.scale(ratio,ratio);let sourceDuration=Math.max(1,obj.ms||a.duration||c.duration),offset=c.in||0,rate=Number(c.speed)||1;
if(mode==='wave'){tlEnvelope09(ctx,c,obj,start,w,0,h,false,detail)}else{let img=obj.image,n=mode==='strip'?6:1,sw=img.width/n,sh=img.height,tile=Math.max(23,Math.round(h*16/9));let first=Math.floor(start/tile)*tile;for(let x=first;x<w+start;x+=tile){let t=window.ZeroSpeed?.sourceAt(c,(x+tile*.5)*1000/px)??(offset+(x+tile*.5)*1000*rate/px),f=clamp(Math.floor(t/sourceDuration*n),0,n-1);let ar=tile/h,sourceAspect=sw/sh,ssw=sourceAspect>ar?sh*ar:sw,ssh=sourceAspect>ar?sh:sw/ar;if(n===1||!window.Z15?.frame(ctx,cv,a,clamp(t,offset,ZeroSpeed.sourceAt(c,c.duration)-1),x-start,0,tile+.25,h))ctx.drawImage(img,f*sw+(sw-ssw)*.5,(sh-ssh)*.5,ssw,ssh,x-start,0,tile+.25,h)}if(sound?.state==='ready'){const hh=Math.max(9,Math.round(h*.27));tlEnvelope09(ctx,c,sound,start,w,h-hh,hh,true,detail)}}}
function tlClipNode(c,track,lane){let a=A.get(c.asset),kind=c.kind==='effect'?'effect':c.audioOnly05?'audio':c.sequenceId?track.kind:a?.kind||c.kind||track.kind,node=el('div','clip '+kind+(c.id===sel?' selected':''));node.dataset.id=c.id;if(c.enabled===false)node.classList.add('zcm-off');if(c.sequenceId)node.dataset.sequence=c.sequenceId;if(c.groupId)node.dataset.group=c.groupId;node.setAttribute('role','button');node.tabIndex=0;node.title=tlName(c)+' · '+tlTimecode(c.start)+' → '+tlTimecode(c.start+c.duration);node.setAttribute('aria-label',node.title);
if(a||c.sequenceId){let cv=(!c.sequenceId&&oldFilms13?.get(c.id))||el('canvas','tl-film');cv.setAttribute('aria-hidden','true');node.append(cv)}let cap=el('span','clipName',tlName(c));if(kind==='text')cap.prepend(tlIcon('text'));
if(kind==='effect'){
 node.dataset.effect=c.weather17?.mode||'adjustment';
 const badge=el('span','fxTag18','FX');badge.prepend(tlIcon('effect'));cap.prepend(badge);
 node.title=tr('Слой эффектов','Effect layer')+' · '+node.title;node.setAttribute('aria-label',node.title)
}let ls=el('span','handle l'),rs=el('span','handle r');ls.title=tr('Обрезать начало','Trim in');rs.title=tr('Обрезать конец','Trim out');node.append(cap,ls,rs);if(kind!=='effect'&&(c.studioFX?.length||c.packFX04?.length||c.fx05?.length)){let badge=el('span','tl-fx-mark','fx');badge.title=tr('Применено эффектов: ','Applied effects: ')+((c.studioFX?.length||0)+(c.packFX04?.length||0)+(c.fx05?.length||0));node.append(badge)}node.ondragover=e=>{if([...e.dataTransfer.types].includes('application/redcon-fx')){e.preventDefault();e.stopPropagation();node.classList.add('tl-fx-drop');e.dataTransfer.dropEffect='copy'}};node.ondragleave=()=>node.classList.remove('tl-fx-drop');node.ondrop=wrap(async e=>{let id=e.dataTransfer.getData('application/redcon-fx');if(!id)return;e.preventDefault();e.stopPropagation();node.classList.remove('tl-fx-drop');if(track.locked||!['video','image'].includes(kind)){tlNotice(tr('Эффект применяется к видео или изображению на незаблокированной дорожке','Drop an effect onto an unlocked video or image'));return}if(window.RedconStudioFX?.apply){tlSelected(c);await window.RedconStudioFX.apply(id,c.id)}});window.ZeroKeyframes?.strip(node,c);node.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();tlSelected(c);stop();seek(c.start)}};node.onpointerdown=e=>tlDrag(e,node,c,track,lane);window.ZeroAudioUI?.clipNode(node,c,c.sequenceId&&kind==='audio'?{kind}:a);return node}
function tlPlace(node,c){node._span10=c;node._isAudio10=node.classList.contains('audio');node.style.left=tlPixels(c.start)+'px';node.style.width=Math.max(3,tlPixels(c.duration))+'px'}
function tlNewLane10(source,edge){
 const list=RedconWork04.lanes(),idx=list.findIndex(t=>t.id===edge.id);
 if(idx<0||P.tracks.length>=256)throw Error(tr('Достигнут предел дорожек','Track limit reached'));
 const kind=source.kind,prefix={audio:'A',video:'V',text:'T',effect:'FX'}[kind];
 let n=1;while(list.some(t=>t.name===prefix+n))n++;
 const t={id:uid(),kind,name:prefix+n,auto06:true,keep10:true};
 if(kind==='video')ZeroTracks.main().main05=true;
 source.keep10=true;
 list.splice(idx+Number(edge.bottom),0,t);
 P.trackDisplayOrder=list.map(r=>r.id);
 P.tracks=[...list.filter(r=>r.kind==='audio'),...list.filter(r=>r.kind!=='audio').reverse()];
 return t
}
function tlWaveProgress10(t){
 for(const node of tlNodes.values()){
  if(node._isAudio10){
   const v=node._span10;if(!v)continue;
   const pc=clamp((t-v.start)/v.duration,0,1)*100;
   if(node._progress10!==pc){node._progress10=pc;node.style.setProperty('--heard10',pc+'%')}
  }
 }
}
function tlDrag(e,node,c,track,lane){if(e.button!==0)return;e.preventDefault();e.stopPropagation();stop();let editMeta=historyMeta(),editIds=window.ZeroSelection?.ids()||[];if(!editIds.includes(c.id))editIds=[c.id];tlSelected(c);let initial=JSON.stringify(P),start=c.start,dur=c.duration,ins=c.in||0,tid=c.track,ox=e.clientX,oy=e.clientY,scroll=$('scroll'),sx=scroll.scrollLeft,a=A.get(c.asset),points=tlPoints(c.id),mode=e.target.closest('.handle.l')?'in':e.target.closest('.handle.r')?'out':'move',changed=false,dest=track,latest=e,invalid=false;
// Bounds are captured once at pointer-down, not recomputed from the moving clip.
const peers=(P.clips||[]).filter(q=>q.track===tid&&q.id!==c.id).sort((a,b)=>a.start-b.start);
const prev=peers.filter(q=>q.start<start).at(-1),next=peers.find(q=>q.start>=start),prevEnd=prev?prev.start+prev.duration:0;
const leftJoin=prev&&c.join?.leftId===prev.id&&Math.abs(prevEnd-start-c.join.duration)<1.01?c.join.duration:0;
const rightJoin=next&&next.join?.leftId===c.id&&Math.abs(start+dur-next.start-next.join.duration)<1.01?next.join.duration:0;
const magnetic=!!P.magnetic05&&tid===(P.tracks.find(x=>x.isMain)||P.tracks.find(x=>x.kind==='video'))?.id;
let insert=null;const clearInsert=()=>{insert?.lane.classList.remove('insert10-top','insert10-bottom');insert=null};const grouped=window.ZeroNest?.moveStart(c);const ownNode=node;node.setPointerCapture(e.pointerId);let pointerId=e.pointerId;let tooltip=el('span','tl-drag-time');let area=scroll.getBoundingClientRect(),scrollTimer=null;
function update(ev){if(track.locked||(mode==='move'&&grouped?.blocked))return;latest=ev;let dx=ev.clientX-ox+scroll.scrollLeft-sx,dt=dx*1000/px;if(!changed&&Math.abs(dx)+Math.abs(ev.clientY-oy)<4)return;changed=true;window.redconTimelineDragging=true;node.classList.add('editing');if(!tooltip.isConnected)document.body.append(tooltip);let guide;let limits=window.ZeroEdit?.bounds({...c,start,duration:dur,in:ins},a);let min=Math.min(dur,Math.max(1,Math.round(frame()),leftJoin+rightJoin));
if(mode==='move'){let snapTo=tlAligned(start+dt,points,dur,ev.altKey);c.start=snapTo.t;window.ZeroNest?.groupMove(c,grouped,c.start-start);guide=snapTo.guide;let h=document.elementsFromPoint(ev.clientX,ev.clientY).find(n=>n.classList?.contains('lane'));
 let d=T(h?.dataset.tid),dy=ev.clientY-oy;
 clearInsert();
 const vertical=Math.abs(dy)>9,rect=(h||lane).getBoundingClientRect();
 const blocked=d&&d.kind===track.kind&&d.locked;
 const busy=d&&d.id!==tid&&P.clips.some(v=>v.track===d.id&&v.id!==c.id&&v.start<c.start+dur-.01&&v.start+v.duration>c.start+.01);
 const edge=vertical&&(Math.abs(ev.clientY-rect.top)<5||Math.abs(ev.clientY-rect.bottom)<5);
 const outside=!h&&(ev.clientY<rect.top||ev.clientY>rect.bottom);
 invalid=!!blocked||!!d&&d.kind!==track.kind&&!vertical;
 if(vertical&&!blocked&&(edge||busy||outside||d&&d.kind!==track.kind)){
  const list=[...tlScenes.values()].filter(v=>v.track.kind===track.kind);
  const target=d?.kind===track.kind?tlScenes.get(d.id):dy<0?list[0]:list.at(-1);
  const bottom=d?.kind===track.kind?ev.clientY>(rect.top+rect.bottom)/2:dy>0;
  insert={id:target.track.id,bottom,lane:target.lane};
  insert.lane.classList.add(bottom?'insert10-bottom':'insert10-top')
 }
 node.classList.toggle('bad06',invalid);
 dest=d&&!invalid&&!insert?d:track;c.track=dest.id;
 let want=insert?.lane||tlScenes.get(dest.id)?.lane;
 let offset=want?want.getBoundingClientRect().top-lane.getBoundingClientRect().top:0;
 if(insert)offset+=insert.bottom?want.offsetHeight*.62:-lane.offsetHeight*.62;
 node.style.transform='translateY('+offset+'px)'}
else if(mode==='in'){let t=tlAligned(start+dt,points,0,ev.altKey),cut=leftJoin?0:clamp(t.t-start,Math.max(-start,a&&a.kind!=='image'?-(limits?.pre??ins):-start,magnetic?-start:Math.min(start,prevEnd)-start),dur-min);c.start=start+cut;c.duration=dur-cut;c.in=Math.max(0,window.ZeroSpeed?.sourceAt({...c,in:ins},cut)??(ins+cut*(+c.speed||1)));if(c.start===t.t)guide=t.guide}
else{let t=tlAligned(start+dur+dt,points,0,ev.altKey),limit=a&&a.kind!=='image'?Math.max(min,limits?.max??a.duration-ins):86400000;if(next&&!magnetic)limit=Math.min(limit,Math.max(dur,next.start-start+(rightJoin||0)));c.duration=(rightJoin&&!magnetic)?dur:clamp(t.t-start,min,limit);if(start+c.duration===t.t)guide=t.guide}
tlPlace(node,c);tlGuide(guide);let bounds=tlBounds();tlCanvas(node,c,a,bounds.start,bounds.end);tooltip.textContent=insert?tr('＋ Новая дорожка ','＋ New track ')+tlTimecode(c.start):invalid?tr('Несовместимая или закрытая дорожка','Incompatible or locked track'):(mode==='move'?tr('Начало','Start'):tr('Длина','Length'))+'  '+tlTimecode(mode==='move'?c.start:c.duration);tooltip.style.left=clamp(ev.clientX+10,8,innerWidth-145)+'px';tooltip.style.top=Math.max(4,ev.clientY-38)+'px';draw();
if(!scrollTimer)scrollTimer=setInterval(()=>{if(!changed)return;let d=latest.clientX-(area.left+head())<14?-12:area.right-latest.clientX<18?12:0;if(d){let prev=scroll.scrollLeft;scroll.scrollLeft+=d;if(prev!==scroll.scrollLeft)update(latest)}},70)}
node.onpointermove=update;const escape=ev=>{if(ev.code==='Escape'){ev.preventDefault();ev.stopImmediatePropagation();end({type:'pointercancel'})}};window.addEventListener('keydown',escape,true);let end=ev=>{window.removeEventListener('keydown',escape,true);if(scrollTimer)clearInterval(scrollTimer);ownNode.onlostpointercapture=ownNode.onpointermove=ownNode.onpointerup=ownNode.onpointercancel=null;if(ownNode.hasPointerCapture(pointerId))ownNode.releasePointerCapture(pointerId);window.redconTimelineDragging=false;tooltip.remove();tlGuide(null);const edge=insert;clearInsert();if(invalid||ev.type==='pointercancel'){window.ZeroNest?.groupMove(c,grouped,0);c.start=start;c.duration=dur;c.in=ins;c.track=tid;refresh();return}if(changed){try{if(edge)c.track=tlNewLane10(track,edge).id;if(window.ZeroEdit)ZeroEdit.finishDrag({c,initial,mode,event:ev,alt:e.altKey,ids:editIds});else if(mode!=='move'&&c.motion04&&window.RedconMotion04)c.motion04=RedconMotion04.slice({...c,duration:dur},c.start-start,c.duration);ZeroTracks.commit(JSON.parse(initial))}catch(e){historyApply(historyStep(initial,editMeta));status(e.message);return}push(initial,editMeta);local();refresh()}else{seek(clamp(tlMillis(ev,lane),c.start,Math.max(c.start,c.start+c.duration-1)));tlNotice(track.locked?tr('Дорожка заблокирована','Track locked'):tr('Клип выбран','Clip selected'))}};node.onlostpointercapture=()=>end({type:'pointercancel'});node.onpointerup=node.onpointercancel=end}
function tlRenderVisible(){if(!tlView||tlDrawing||window.redconTimelineDragging)return;tlDrawing=true;try{let {start,end}=tlBounds(),width=tlView.width,batch=[];tlView.scroll20=$('scroll').scrollLeft;tlRuler(tlView.ruler,width);for(let {track,lane,clips,ends} of tlScenes.values()){
 let lo=0,hi=clips.length;
 while(lo<hi){const mid=(lo+hi)>>1;if(tlPixels(ends[mid])<start)lo=mid+1;else hi=mid}
 let wanted=new Set(),last=lo;
 for(;last<clips.length;last++){const c=clips[last];if(tlPixels(c.start)>end)break;let left=tlPixels(c.start),right=left+tlPixels(c.duration);if(right<start||left>end)continue;wanted.add(c.id);let node=tlNodes.get(c.id);if(!node){node=tlClipNode(c,track,lane);tlNodes.set(c.id,node);lane.append(node)}tlPlace(node,c);if(c.asset||c.sequenceId)batch.push({node,c})}for(let node of lane.querySelectorAll('.clip'))if(!wanted.has(node.dataset.id)){node.remove();tlNodes.delete(node.dataset.id)}tlJoins(track,clips.slice(Math.max(0,lo-1),last),lane,start,end)}
for(const job of batch)job.height=job.node.clientHeight;
for(const {node,c,height} of batch)tlCanvas(node,c,A.get(c.asset),start,end,height);
tlWaveProgress10(pos)}finally{tlDrawing=false}}
function timeline(){if(window.JoinTools20?.deferRebuild())return;tlInstall();let host=$('tracks'),sc=$('scroll');if(!host||!sc)return;host.classList.add('tl-studio');tlControlText();let d=tlDuration();if(tlInitialZoom&&P.clips.length&&sc.clientWidth>300){px=Math.max(28,tlFit());if($('zoom'))$('zoom').value=px;tlInitialZoom=false}const oldScroll11=[sc.scrollLeft,sc.scrollTop];let space=Math.max(200,sc.clientWidth-head()),w=Math.ceil(Math.max(space,d*px/1000+Math.max(26,Math.min(space*.18,2*px))));oldFilms13=new Map();
for(const [id,n] of tlNodes){const cv=n.querySelector('.tl-film');if(cv&&!n.dataset.sequence)oldFilms13.set(id,cv)}
host.replaceChildren();tlNodes.clear();tlScenes.clear();let rr=el('div','rulerRow'),rh=el('div','trackHead tl-ruler-head'),r=el('div','ruler');r.style.width=w+'px';rh.append(tlIcon('clock'),el('span','',P.fps+' fps'));rr.append(rh,r);host.append(rr);r.onpointerdown=e=>tlScrub(e,r);
let maps=new Map(P.tracks.map(t=>[t.id,[]]));for(let c of P.clips)maps.get(c.track)?.push(c);
for(let [i,track] of (window.RedconWork04?.lanes()||P.tracks).entries()){let row=el('div','trackRow'),h=tlHead(track,i),lane=el('div','lane');window.ZeroEdit?.trackUI(row,h,track);tlResizeTrack10(h,lane,track);lane.dataset.tid=track.id;lane.dataset.kind=track.kind;lane.style.width=w+'px';if(track.locked)row.classList.add('tl-locked');if(track.hidden||track.kind==='audio'&&track.muted)row.classList.add('tl-dim');let clips=maps.get(track.id).sort((a,b)=>a.start-b.start);let maxEnd=0;const ends=clips.map(c=>(maxEnd=Math.max(maxEnd,c.start+c.duration)));tlScenes.set(track.id,{track,lane,clips,ends});if(!clips.length&&P.tracks.length<12){let tip=el('span','tl-empty',track.kind==='effect'?tr('Эффекты и фильтры','Effects and filters'):track.kind==='audio'?tr('Перетащите аудио','Drop audio here'):track.kind==='text'?tr('Добавьте титр','Add a title'):tr('Перетащите видео или изображение','Drop video or image here'));lane.append(tip)}
lane.onpointerdown=e=>{if(e.target!==lane)return;tlTrack=track.id;tlScrub(e,lane)};lane.ondragover=e=>{let types=[...e.dataTransfer.types];if(types.includes('application/redcon-fx')){e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect='copy';return}if(!types.includes('application/x-redcon-asset')&&!types.includes('Files'))return;e.preventDefault();e.stopPropagation();if(!track.locked){lane.classList.add('tl-drop');e.dataTransfer.dropEffect='copy';tlGuide(tlAligned(tlMillis(e,lane),tlPoints(),0,e.altKey).t)}else e.dataTransfer.dropEffect='none'};lane.ondragleave=e=>{if(!lane.contains(e.relatedTarget)){lane.classList.remove('tl-drop');tlGuide(null)}};lane.ondrop=wrap(async e=>{let id=e.dataTransfer.getData('application/x-redcon-asset'),files=[...e.dataTransfer.files];if(e.dataTransfer.getData('application/redcon-fx')){e.preventDefault();e.stopPropagation();tlNotice(tr('Перетащите эффект на видео или изображение, а не на пустую дорожку','Drop the effect onto a video or image, not an empty lane'));return}if(!id&&!files.length)return;e.preventDefault();e.stopPropagation();lane.classList.remove('tl-drop');tlGuide(null);if(track.locked){tlNotice(tr('Дорожка заблокирована','Track locked'));return}let at=tlAligned(tlMillis(e,lane),tlPoints(),0,e.altKey).t;if(id)add(A.get(id),track.id,at);else await importFiles(files,track.id,at)});
row.append(h,lane);host.append(row)}
let needle=el('div','needle'),guide=el('div','tl-guide');guide.hidden=true;host.append(needle,guide);tlView={ruler:r,width:w,needle,guide};tlFitRows11();sc.scrollLeft=oldScroll11[0];sc.scrollTop=oldScroll11[1];tlRenderVisible();oldFilms13=null;window.Timeline20?.sync();updateClock()}
function updateClock(){
 // Read the viewport once, before changing text, progress and playhead styles.
 const x=tlPixels(pos),label=head(),clock=$('clock'),d=$('duration');
 if(playing)tlReveal(pos,label);
 window.ZeroAudio14?.clock();tlWaveProgress10(pos);
 const now=time(pos),total='/ '+time(D());
 if(clock&&clock.textContent!==now)clock.textContent=now;
 if(d&&d.textContent!==total)d.textContent=total;
 const n=tlView?.needle,pin=tlView?.ruler.querySelector('.tl-pin');
 if(n)n.style.left=label+x+'px';
 if(pin)pin.style.left=x+'px'
}
