'use strict';
window.Z15=(()=>{
 const L=tr,cache=new Map(),queue=new Map();
 let pending=0,timer;
 function still(cv,a,time){
  const ms=Math.round(clamp(time,0,Math.max(0,a.duration-45))),key=a.id+'@'+ms;
  const saved=cache.get(key);
  if(saved){cache.delete(key);cache.set(key,saved);return saved.img}
  let job=queue.get(key);
  if(!job){job={id:a.id,key,ms,targets:new Set()};queue.set(key,job)}
  job.targets.add(cv);if(!timer)timer=setTimeout(pump,105);return null
 }
 function pump(){
  clearTimeout(timer);timer=null;
  while(pending<(playing?1:2)&&queue.size){
   const q=[...queue.values()].find(x=>!x.running);if(!q)return;
   if(![...q.targets].some(cv=>cv.isConnected&&cv._want15?.has(q.key))){queue.delete(q.key);continue}
   pending++;q.running=true;
   const img=new Image();img.decoding='async';
   img.onload=img.onerror=()=>{
    pending--;queue.delete(q.key);cache.set(q.key,{img:img.naturalWidth?img:null});
    if(cache.size>280)cache.delete(cache.keys().next().value);
    for(const cv of q.targets)if(cv.isConnected&&cv._want15?.has(q.key))tlFilmReady20(cv);
    pump()
   };
   img.src='/api/zero/still15?id='+q.id+'&ms='+q.ms
  }
 }
 function frame(ctx,cv,a,time,x,y,w,h){
  cv._want15.add(a.id+'@'+Math.round(clamp(time,0,Math.max(0,a.duration-45))));
  const img=still(cv,a,time);if(!img)return false;
  ctx.drawImage(img,x,y,w,h);return true
 }
 const paths={key17:'M3 18l7-7 4 4-7 7H3zM9 9l6 6M12 10l5-5a2 2 0 0 1 3 3l-5 5M6 4a2 2 0 1 0 .01 0',main:'M3 6h12v12H3z M15 10l6-4v12l-6-4z',time:'M4 4l16 16M20 4L4 20M8 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0',speed05:'M3 18a10 10 0 1 1 18 0H3zm9-3 5-7',color04:'M12 2c-12 0-14 19 0 19 6 0-2-6 5-6 8 0 6-13-5-13z M8 8h.5M13 6h.5M17 10h.5M6 13h.5',motion04:'M12 2l10 10-10 10L2 12zM9 12h6m-3-3v6',audio04:'M3 11v3M7 6v12M12 2v20M17 7v10M21 10v4',effects:'M11 3l2.4 6.6 6.6 2.4-6.6 2.4L11 21l-2.4-6.6L2 12l6.6-2.4zM19 2v5m-2.5-2.5h5',eye:'M2 12Q12-3 22 12Q12 27 2 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',text:'M4 8V4h16v4M12 4v16m-5 0h10'};
 function icon(key){
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.classList.add('ico15');
  s.innerHTML='<path d="'+paths[key]+'"/>';return s
 }
 function tab(b,id,isAudio,isText){b.dataset.tab15=id;b.prepend(icon(id==='main'?(isAudio?'audio04':isText?'text':id):id));b.setAttribute('aria-pressed',b.classList.contains('chosen'));return b}
 const timeline=$('scroll').closest('.timeline'),meter=el('aside','meter15'),eye=el('button');
 meter.id='meter15';eye.id='eye15';eye.append(icon('eye'));timeline.querySelector('.zoom').before(eye);
 const label=el('output','','−∞'),grid=el('div','meterGrid15'),scale=el('div','scale15');
 for(const n of [0,6,12,24,36,48,60]){
  const mark=el('small','',n?'−'+n:'0');mark.style.top=n/60*100+'%';scale.append(mark)
 }
 grid.append(scale);const bars=['L','R'].map(id=>{
  const column=el('div','channel15'),level=el('i'),cap=el('b');
  column.append(level,cap,el('span','',id));grid.append(column);return {level,cap,hold:-60,until:0}
 });
 meter.append(label,grid);timeline.append(meter);meter.title=L('Мастер · дБFS · сброс пика щелчком','Master · dBFS · click to reset peak');
 let peak=-60;
 meter.onclick=()=>{peak=-60;for(const a of bars)a.until=0};
 function show(on){
  meter.hidden=!on;timeline.classList.toggle('meters15',on);eye.setAttribute('aria-pressed',on);eye.title=eye.ariaLabel=on?L('Скрыть уровни звука','Hide audio levels'):L('Показать уровни звука','Show audio levels');
  tlRenderSoon()
 }
 eye.onclick=()=>{show(meter.hidden);localStorage.setItem('zero.levels15',String(!meter.hidden))};show(localStorage.getItem('zero.levels15')!=='false');
 setInterval(()=>{
  if(meter.hidden||document.hidden)return;
  const m=ZeroDSP.meter('master'),now=performance.now();
  if(meter.style.top!==$('scroll').offsetTop+'px')meter.style.top=$('scroll').offsetTop+'px';
  for(let i=0;i<2;i++){
   const v=clamp(m.channels?.[i]??m.peakDb,-60,6),b=bars[i];
   b.level.style.height=clamp(-v/60*100,0,100)+'%';
   if(v>b.hold||now>b.until){b.hold=v;b.until=now+850}
   b.cap.style.top=clamp(-b.hold/60*100,0,100)+'%';peak=Math.max(peak,v)
  }
  label.textContent=peak<=-60?'−∞':peak.toFixed(1);label.classList.toggle('hot15',peak>=-.1)
 },70);

 function fxButton(ct,t){
  if(!ct||!['audio','video','effect'].includes(t.kind))return;
  const b=el('button','trackfx15','fx');b.type='button';b.title=b.ariaLabel=L('Эффекты дорожки','Track effects')+' · '+t.name;
  b.onclick=e=>{e.stopPropagation();fxPanel(t)};ct.prepend(b)
 }
 function fxPanel(track){
  const U=ZeroAudio14,d=el('dialog','fxPanel15'),head=el('div','zHrow'),body=el('div'),close=btn('×',()=>d.close());
  head.append(el('h2','',L('Эффекты','Effects')+' · '+track.name),close);d.append(head,body);document.body.append(d);
  function render(){
   const t=T(track.id),rows=[];body.replaceChildren();
   function row(group,label,active,set){rows.push({group,label,active,set})}
   function effects(c,group){
    if(c.weather17)row(group,c.name,c.enabled!==false,on=>{c.enabled=on});
    const a=c.audio05,list=U.chain(c);
    if(a?.input20)row(group,L('Голос и очистка','Voice & cleanup'),a.enabled!==false&&a.input20.enabled!==false,on=>Voice20.toggle(c,on));
    if(a?.studio19)row(group,L('Обработка · эквалайзер и динамика','Mastering · EQ and dynamics'),a.enabled!==false&&a.studio19.enabled!==false,on=>{a.studio19.enabled=on;if(on)a.enabled=true});
    if(Number.isFinite(a?.measuredLufs))row(group,L('Нормализация','Normalization')+' · '+(a.targetLufs??-16)+' LUFS',a.enabled!==false&&!!a.normalize,on=>{a.normalize=on;if(on)a.enabled=true});
    list.forEach((p,i)=>row(group,U.patchName(p),!!p.mix14&&a.enabled!==false,on=>{
     const s=U.chain(c);U.bypass(s[i],!on);Object.assign(a,U.bake(s));if(on)a.enabled=true
    }));
    if(a&&!list.length){
     const keys=['cutHp','cutLp','pitch','lowDb','midDb','highDb','echo','reverb','deess','focus14','denoise','drive','crush14','trem','compRatio','limitDb'];
     if(keys.some(k=>a[k]!=null&&a[k]!==ZeroAudioKernel.defaults[k]))row(group,L('Обработка звука','Audio processing'),a.enabled!==false&&a.mix14!==0,on=>{U.bypass(a,!on);if(on)a.enabled=true})
    }
    for(const name of ['studioFX','packFX04','fx05','lookStack']){
     for(const fx of c[name]||[]){
      const info=[...ZeroFX05.rows,...RedconStudioFX.presets,...RedconPacks04.presets,...rcStudio.catalog06().looks].find(v=>v.id===fx.id);
      row(group,info?L(info.title||info.ru,info.titleEn||info.en):fx.id,fx.enabled!==false,on=>fx.enabled=on)
     }
    }
    for(const [name,title] of [['color05',L('Коррекция цвета','Colour grading')],['color04','LUT'],['audio04',L('Звуковая обработка','Audio FX')]]){
     if(c[name])row(group,title,c[name].enabled!==false,on=>c[name].enabled=on)
    }
   }
   effects(t,t.name);
   for(const c of P.clips.filter(c=>c.track===track.id).sort((a,b)=>a.start-b.start))effects(c,time(c.start)+' · '+(A.get(c.asset)?.name||c.name||t.name));
   if(!rows.length){body.append(el('p','',L('На этой дорожке нет эффектов.','No effects on this track.')));return}
   const run=fn=>{change(fn);render()},buttons=el('div','fxTools15');
   for(const on of [true,false])buttons.append(btn(on?L('Включить все','Enable all'):L('Отключить все','Bypass all'),()=>run(()=>rows.forEach(r=>r.set(on)))));
   body.append(buttons);let last;
   for(const {group,label,active,set} of rows){
    if(group!==last)body.append(el('p','',last=group));
    const l=el('label'),n=el('input');n.type='checkbox';n.checked=active;n.onchange=()=>run(()=>set(n.checked));l.append(n,el('span','',label));body.append(l)
   }
   if(t.locked)for(const n of body.querySelectorAll('button,input'))n.disabled=true
  }
  d.onclose=()=>d.remove();render();d.showModal()
 }
 return {frame,tab,icon,cache,fxButton,fxPanel}
})();
