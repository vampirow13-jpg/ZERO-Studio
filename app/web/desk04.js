/* Resizable Windows workstation, source hover, and accessible track ordering. */
(()=>{'use strict';
const defaults={leftRatio:.315,rightRatio:.29,timelineRatio:.38};let layout={...defaults},picked=null,version=0,pending=null,saving=false,before=false,peek=null,peekRAF=0;
const num=(v,d)=>Number.isFinite(Number(v))?Number(v):d;
function bounds(q){const W=Math.max(620,innerWidth-12),H=Math.max(440,innerHeight),leftMin=W>=1050?Math.max(.19,274/W):Math.max(.19,201/W),rightMin=W>=1050?Math.max(.17,226/W):Math.max(.16,156/W),center=W>=1050?Math.max(.25,293/W):Math.max(.24,188/W);
 const maxTime=Math.min(.67,(H-239)/H),minTime=Math.min(Math.max(.15,220/H),maxTime);
 const L=clamp(num(q.leftRatio,defaults.leftRatio),leftMin,Math.min(.51,1-rightMin-center-.012)),R=clamp(num(q.rightRatio,defaults.rightRatio),rightMin,Math.min(.49,1-L-center-.012)),v=clamp(num(q.timelineRatio,defaults.timelineRatio),minTime,maxTime);
 return {leftRatio:L,rightRatio:R,timelineRatio:v}}
function apply(){let q=bounds(layout);let s=document.documentElement.style;s.setProperty('--desk-left',(q.leftRatio*100).toFixed(3)+'%');s.setProperty('--desk-right',(q.rightRatio*100).toFixed(3)+'%');s.setProperty('--desk-time',(q.timelineRatio*innerHeight).toFixed(2)+'px');for(let [id,k] of [['splitLeft04','leftRatio'],['splitRight04','rightRatio'],['splitTime04','timelineRatio']]){let e=$(id);e.setAttribute('aria-valuenow',String(Math.round(q[k]*100)));e.setAttribute('aria-valuetext',Math.round(q[k]*100)+'%');e.setAttribute('aria-valuemin','15');e.setAttribute('aria-valuemax','67')}}
async function flush(){if(saving||!pending)return;let packet=pending;pending=null;saving=true;try{await api('/api/workspace/layout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(packet)})}catch(e){status(tr('Не удалось сохранить раскладку панели','Could not save the workspace layout'))}finally{saving=false;if(pending)flush()}}
function save(){version++;pending={...layout};try{localStorage.setItem('rc.studio.layout04',JSON.stringify(layout))}catch{}flush()}
function set(q,persist=true){layout=bounds({...layout,...q});apply();if(persist)save()}
function reset(){set(defaults)}
for(let [id,k,axis,dir] of [['splitLeft04','leftRatio','x',1],['splitRight04','rightRatio','x',-1],['splitTime04','timelineRatio','y',-1]]){
 let bar=$(id),origin=null;bar.title=tr('Перетащите границу · стрелки: ±1% · двойной щелчок: сброс','Drag divider · arrows: ±1% · double-click: reset');
 bar.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();version++;e.stopPropagation();bar.focus({preventScroll:true});origin={v:bounds(layout)[k],p:axis==='x'?e.clientX:e.clientY,id:e.pointerId};bar.setPointerCapture(e.pointerId);bar.classList.add('drag04');document.body.classList.add('dragging-layout04',axis==='x'?'dragging-lr04':'dragging-h04')};
 bar.onpointermove=e=>{if(!origin||e.pointerId!==origin.id)return;set({[k]:origin.v+dir*((axis==='x'?e.clientX:e.clientY)-origin.p)/(axis==='x'?document.querySelector('main').clientWidth-12:innerHeight)},false)};
 bar.onpointerup=bar.onpointercancel=bar.onlostpointercapture=e=>{if(!origin)return;if(e.type==='pointercancel')set({[k]:origin.v},false);origin=null;if(bar.hasPointerCapture(e.pointerId))bar.releasePointerCapture(e.pointerId);document.body.classList.remove('dragging-layout04','dragging-lr04','dragging-h04');bar.classList.remove('drag04');save()};
 bar.ondblclick=()=>set({[k]:defaults[k]});
 bar.onkeydown=e=>{if(e.key==='Home'){e.preventDefault();e.stopPropagation();set({[k]:defaults[k]});return}let up=axis==='x'?'ArrowRight':'ArrowDown',down=axis==='x'?'ArrowLeft':'ArrowUp';if(![up,down].includes(e.key))return;e.preventDefault();e.stopPropagation();set({[k]:layout[k]+dir*(e.key===up?1:-1)*(e.shiftKey?.04:.01)})};
}
function layoutDialog(){
 const d=$('viewDialog04'),h=$('layoutOptions04'),initial={...layout};
 h.className='layout13';h.replaceChildren();
 const presets=el('div','panel-presets13'),custom=el('div','panel-sliders13'),guides=el('div','panel-guides13'),foot=el('div','panel-foot13');
 const data=[['Стандарт','Standard',defaults],['Плеер','Player',{leftRatio:.235,rightRatio:.20,timelineRatio:.32}],['Таймлайн','Timeline',{leftRatio:.295,rightRatio:.25,timelineRatio:.56}],['Инспектор','Inspector',{leftRatio:.245,rightRatio:.445,timelineRatio:.37}],['Вертикальный','Portrait',{leftRatio:.345,rightRatio:.325,timelineRatio:.21}]];
 const controls={},flags={},error=el('small','panel-error13');
 const paint=()=>{
  const v=bounds(layout);
  for(const [key,{range,out}] of Object.entries(controls)){
   range.value=Math.round(v[key]*100);out.textContent=range.value+'%'
  }
  for(const [i,b] of [...presets.children].entries())b.setAttribute('aria-pressed',String(Object.keys(defaults).every(k=>Math.abs(v[k]-bounds(data[i][2])[k])<.006)))
 };
 for(const [ru,en,q] of data){
  const name=tr(ru,en),b=btn('',()=>{set(q,false);paint()}),mini=el('span','mini-layout13');
  mini.style.gridTemplateColumns=q.leftRatio*100+'% 1fr '+q.rightRatio*100+'%';
  mini.style.gridTemplateRows='1fr '+q.timelineRatio*100+'%';
  mini.append(el('i'),el('i'),el('i'),el('i'));b.append(mini,el('span','',name));presets.append(b)
 }
 for(const [key,ru,en] of [['leftRatio','Медиатека','Media'],['rightRatio','Инспектор','Inspector'],['timelineRatio','Таймлайн','Timeline']]){
  const l=el('label'),range=el('input'),out=el('output');range.type='range';range.min=15;range.max=key==='timelineRatio'?67:51;range.step=1;
  controls[key]={range,out};range.dataset.panel=key;range.oninput=()=>{set({[key]:Number(range.value)/100},false);paint()};
  l.append(el('span','',tr(ru,en)),range,out);custom.append(l)
 }
 for(const [key,ru,en,cls] of [['grid','Сетка третей','Thirds','grid05'],['safeAreas','Безопасные зоны','Safe areas','safe05'],['rulers','Линейки','Rulers','rulers05']]){
  const l=el('label'),i=el('input');i.type='checkbox';i.checked=!!ZeroSettings.values[key];i.dataset.guide=key;
  i.onchange=()=>document.documentElement.classList.toggle(cls,i.checked);
  flags[key]={i,cls};l.append(i,el('span','',tr(ru,en)));guides.append(l)
 }
 let committed=false,busy=false;
 const accept=btn(tr('Применить','Apply'),async()=>{
  if(busy)return;busy=accept.disabled=true;
  try{
   await ZeroSettings.patch(Object.fromEntries(Object.entries(flags).map(([k,f])=>[k,f.i.checked])));
   committed=true;save();d.close()
  }catch(e){error.textContent=e.message}finally{busy=accept.disabled=false}
 });
 accept.className='s-primary';
 foot.append(btn(tr('Сбросить','Reset'),()=>{set(defaults,false);paint();for(const {i} of Object.values(flags)){i.checked=false;i.onchange()}}),btn(tr('Отмена','Cancel'),()=>d.close()),accept);
 d.oncancel=e=>{if(busy)e.preventDefault()};
 d.onclose=()=>{
  if(!committed){set(initial,false);for(const [key,{cls}] of Object.entries(flags))document.documentElement.classList.toggle(cls,!!ZeroSettings.values[key])}
 };
 d.querySelector('.dialogBody>p').textContent=tr('Выберите раскладку или настройте размеры панелей. Изменения видны сразу.','Choose a layout or adjust the panels. Preview changes live.');
 h.append(presets,custom,guides,error,foot);paint();d.showModal()
}
$('viewMenu04').onclick=layoutDialog;window.addEventListener('resize',apply,{passive:true});try{let x=JSON.parse(localStorage.getItem('rc.studio.layout04'));if(x)layout=bounds(x)}catch{}apply();const at=version;api('/api/workspace/layout').then(r=>r.json()).then(p=>{if(version===at&&p&&p.leftRatio!=null)set(p,false)}).catch(()=>{});
function lanes(){return [...P.tracks.filter(t=>t.kind!=='audio').reverse(),...P.tracks.filter(t=>t.kind==='audio')]}
function moveTrack(from,toIndex){let list=lanes(),i=list.findIndex(t=>t.id===from),to=Math.max(0,Math.min(list.length-1,toIndex));if(i<0||i===to||list[i].kind!==list[to].kind||[list[i],list[to]].includes(ZeroTracks.main()))return false;
 if(list.slice(Math.min(i,to),Math.max(i,to)+1).some(t=>t.locked)){status(tr('Сначала снимите блокировку затронутой дорожки','Unlock the affected track before reordering'));return false}
 const [item]=list.splice(i,1);list.splice(to,0,item);picked=from;change(()=>{P.trackDisplayOrder=list.map(t=>t.id);P.tracks=[...list.filter(t=>t.kind==='audio'),...list.filter(t=>t.kind!=='audio').reverse()]});status(tr('Порядок дорожек изменён','Track order changed'));return true}
function trackPick(id){tlTrack=id;picked=id;sel=null;tlJoin=null;document.dispatchEvent(new CustomEvent('redcon:selection',{detail:{clipId:null,trackId:id}}));window.rcStudio?.closeSource?.();picked=id;document.querySelectorAll('.tl-head').forEach(el=>el.classList.toggle('selected-track04',el.dataset.trackId===id));inspector()}
function markHead(h,track){h.dataset.trackId=track.id;h.classList.toggle('selected-track04',picked===track.id&&!C());let grip=el('button','track-grip04');grip.type='button';grip.draggable=!track.locked;grip.title=tr('Выбрать или перетащить дорожку · Alt+↑/↓','Select or drag track · Alt+↑/↓')+' · '+track.name;grip.setAttribute('aria-label',grip.title);grip.innerHTML='<svg viewBox="0 0 14 22" aria-hidden="true" fill="currentColor"><path d="M4 5h1v1H4z M9 5h1v1H9z M4 10h1v1H4z M9 10h1v1H9z M4 15h1v1H4z M9 15h1v1H9z"/></svg>';grip.onclick=e=>{e.stopPropagation();trackPick(track.id)};grip.ondragstart=e=>{if(track.locked){e.preventDefault();return}e.dataTransfer.setData('application/redcon-track',track.id);e.dataTransfer.effectAllowed='move';e.dataTransfer.setDragImage(h,8,10);h.classList.add('moving-track04')};grip.ondragend=()=>document.querySelectorAll('.tl-head').forEach(n=>n.classList.remove('over-track04','moving-track04'));grip.onkeydown=e=>{if(e.altKey&&['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();e.stopPropagation();let j=lanes().findIndex(t=>t.id===track.id);moveTrack(track.id,j+(e.key==='ArrowUp'?-1:1));document.querySelector('[data-track-id="'+CSS.escape(track.id)+'"] .track-grip04')?.focus()}};
 h.prepend(grip);h.querySelector('.tl-track-title').onclick=()=>trackPick(track.id);h.ondragover=e=>{if(![...e.dataTransfer.types].includes('application/redcon-track'))return;e.preventDefault();e.stopPropagation();h.classList.add('over-track04');e.dataTransfer.dropEffect=track.locked?'none':'move'};h.ondragleave=e=>{if(!h.contains(e.relatedTarget))h.classList.remove('over-track04')};h.ondrop=e=>{let f=e.dataTransfer.getData('application/redcon-track');if(!f)return;e.preventDefault();e.stopPropagation();h.classList.remove('over-track04');moveTrack(f,lanes().findIndex(x=>x.id===track.id))};return h}
function trackInspector(host){let t=T(picked);if(!t)return false;let list=lanes(),i=list.findIndex(x=>x.id===t.id);$('insTag').textContent=tr('ДОРОЖКА','TRACK');let title=el('div','ins-name'),txt=el('div');txt.append(el('b','',t.name||t.id),el('small','',tr('Дорожка ','Track ')+(i+1)+' / '+list.length));title.append(window.rcStudio?.icons(t.kind==='audio'?'headphones':t.kind==='text'?'type':'layers')||el('i'),txt);host.append(title);let g=el('section','ins-block'),label=el('label','ins-line',tr('Название','Name')),input=el('input');input.value=t.name||t.id;input.disabled=!!t.locked;input.setAttribute('aria-label',tr('Название дорожки','Track name'));input.onchange=()=>change(()=>t.name=input.value.trim().slice(0,120)||t.name);label.append(input);g.append(label);let row=el('div','track-actions04');for(let [delta,title] of [[-1,tr('↑ Выше','↑ Move up')],[1,tr('↓ Ниже','↓ Move down')]]){let b=btn(title,()=>moveTrack(t.id,i+delta));b.disabled=!!t.locked||!list[i+delta]||list[i+delta].locked;row.append(b)}g.append(row,el('p','desk-section-note04',tr('Верхняя видеодорожка перекрывает нижнюю. Перетащите дорожку за точки слева.','The upper video track covers lower layers. Drag the grip to reorder.')));host.append(g);
 if(t.kind==='effect'){
  $('insTag').textContent=tr('ДОРОЖКА FX','FX TRACK');
  g.querySelector('.desk-section-note04').textContent=tr('Слои FX обрабатывают изображение под ними.','FX layers process the picture below them.');
  g.append(btn(tr('Управление эффектами','Manage effects'),()=>Z15.fxPanel(t)));
 }else if(t.kind!=='text'&&!t.locked&&window.ZeroAudioUI?.panelTrack){let au=el('section','ins-block');host.append(au);window.ZeroAudioUI.panelTrack(au,t.id)}return true}
const thumbCache=new Map();function scrubCard(card,th,a){if(a.kind!=='video')return;let c,line,img,active=false,saved=0,fr=-1;const draw=x=>{saved=x;if(!active||!img||!c)return;let rect=card.getBoundingClientRect(),f=clamp((x-rect.left)/Math.max(1,rect.width),0,.99999),n=Math.floor(f*6);if(fr!==n){fr=n;c.getContext('2d').drawImage(img,n*128,0,128,72,0,0,160,90)}line.style.width=(f*100).toFixed(1)+'%';line.title=tlTimecode(a.duration*f)};
 card.addEventListener('pointerenter',e=>{if(e.pointerType==='touch')return;active=true;saved=e.clientX;const id=a.id;if(!thumbCache.has(id)){let job=new Promise(resolve=>{let im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src='/api/studio/media/'+encodeURIComponent(id)+'?kind=strip'});thumbCache.set(id,job);if(thumbCache.size>80)thumbCache.delete(thumbCache.keys().next().value)}thumbCache.get(id)?.then(im=>{if(!im||!active||!card.isConnected)return;img=im;c=el('canvas','scrub-thumb04');c.width=160;c.height=90;line=el('i','scrub-bar04');th.prepend(c);th.append(line);draw(saved)})});card.addEventListener('pointermove',e=>draw(e.clientX));card.addEventListener('pointerleave',()=>{active=false;c?.remove();line?.remove();c=line=null;fr=-1})}
function stopPeek(){if(peekRAF)cancelAnimationFrame(peekRAF);peekRAF=0;if(peek?.dispose06)peek.dispose06();peek?.remove();peek=null;let close=$('closePeek04');if(close)close.remove()}
function attachPreview(card,name){const thumb=card.querySelector('.thumb'),source=thumb?.querySelector('canvas,img');if(!thumb||!source)return;let b=el('button','eye-preview04');b.type='button';b.title=tr('Просмотреть без применения','Preview without applying')+' · '+name;b.setAttribute('aria-label',b.title);b.append(window.rcStudio?.icons('screen')||document.createTextNode('◉'));b.onclick=e=>{e.preventDefault();e.stopPropagation();stopPeek();stop();window.RedconAudio04?.stopPreview?.();window.rcStudio?.stopAudition?.();let stage=$('stage');peek=el('div','shelf-preview04');const active=source._peekId06;peek.dispose06=()=>{if(source._peekId06===active){source._current06=null;source._peekId06=null}};let cv=el('canvas');cv.width=480;cv.height=270;let badge=el('span','preview-title04',tr('ПРЕДПРОСМОТР','PREVIEW')+'  /  '+name);let bar=el('span','preview-hint04',tr('Esc — вернуться · проект не изменён','Esc to return · project unchanged'));peek.append(cv,badge,bar);let x=cv.getContext('2d');stage.append(peek);let close=btn('×',stopPeek,tr('Закрыть предпросмотр','Close preview'));close.id='closePeek04';stage.append(close);let start=0;const loop=n=>{if(!peek||!source.isConnected){stopPeek();return}if(n-start>55){start=n;try{ if(source._current06){source._current06(cv,Math.min(1,(n%1800)/1400));peekRAF=requestAnimationFrame(loop);return}if(source._rcPeek)source._rcPeek(Math.min(1,(n%1800)/1250)); x.clearRect(0,0,480,270); x.drawImage(source,0,0,480,270)}catch{}}peekRAF=requestAnimationFrame(loop)};peekRAF=requestAnimationFrame(loop)};thumb.append(b)}
function previewClip(c){if(!before||!c||c.id!==sel)return c;let r={...c};for(let k of ['transform05','mask05','background05','studioTransform','lookMotion','studioFX','fx05','packFX04','lookStack','filter','effect','grade','color04','color05','studioColor04','motion04','studioMotion04','chroma04','chromaKey04','key04','studioChroma','studioMotion','animation04','grading04'])delete r[k];return r}
window.RedconWork04={lanes,moveTrack,trackPick,markHead,trackInspector,unpick:()=>{picked=null},scrubCard,attachPreview,stopPeek,previewClip,getLayout:()=>({...layout}),resetLayout:reset};
document.addEventListener('redcon:selection',()=>{if(C())picked=null;stopPeek()});
document.addEventListener('click',e=>{if(e.target.id==='play'||e.target.closest('#play')){window.RedconAudio04?.stopPreview?.();window.rcStudio?.stopAudition?.()}if(peek&&!e.target.closest('.eye-preview04,.shelf-preview04'))stopPeek()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&peek){e.preventDefault();stopPeek()}},true);
document.addEventListener('DOMContentLoaded',()=>{let header=document.querySelector('.monitor .s-section-head'),b=btn(tr('До / после','Before / after'),()=>{if(!C()||!A.get(C()?.asset)||A.get(C().asset).kind==='audio'){status(tr('Выберите видеоклип для сравнения','Select a video clip to compare'));return}stopPeek();before=!before;b.setAttribute('aria-pressed',String(before));b.textContent=before?tr('До · оригинал','Before · original'):tr('До / после','Before / after');draw()},tr('Сравнить обработку выбранного клипа','Compare grading and effects on the selected clip'));b.id='beforeAfter04';b.className='ab04';b.setAttribute('aria-pressed','false');header.insertBefore(b,$('meta'));document.addEventListener('redcon:selection',()=>{before=false;b.setAttribute('aria-pressed','false');b.textContent=tr('До / после','Before / after')})});
})();

document.addEventListener('redcon:colorready',()=>window.rcStudio?.bin?.(true));
