'use strict';
window.Studio17=(()=>{
 const L=tr,E=(tag,cl='',s='')=>el(tag,cl,s),B=(label,fn,cl='')=>{const b=E('button',cl,label);b.type='button';b.onclick=e=>Promise.resolve().then(()=>fn(e)).catch(err=>status(err.message));return b};
 const logo='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#101a1e"/><path fill="#55dcca" d="M12 50v-7l27-26h13v5L27 46z"/><path fill="#bdffdd" d="M12 13h40v9H12z"/><path fill="#69efce" d="M12 42h40v9H12z"/></svg>';
 const palettes={graphite:['#141719','#232729','#303639','#64e3d5'],midnight:['#0e1421','#192339','#283551','#86b5ff'],forest:['#0f1c1a','#192c29','#293d39','#a8efae'],plum:['#191421','#292334','#3b324b','#d4acff'],ink:['#090a0d','#15171c','#20232a','#b3c6e9'],copper:['#1b1311','#281e1b','#3c2d28','#faab7c'],deep:['#0b171f','#142731','#1d3642','#62d4ed']};
 function skin(v){
  const root=document.body,id=Object.hasOwn(palettes,v.skin17)?v.skin17:'graphite',p=palettes[id];
  root.dataset.skin17=id;
  const put=(key,color)=>root.style.setProperty('--'+key,color);
  const level=Number(v.level16)||0,temp=Number(v.warmth16)||0,delta=Number(v.contrast16)||0;
  function mix(col,d){
   const h=col.length===4?col.replace(/([a-f0-9])/gi,'$1$1'):col;
   return 'rgb('+[1,3,5].map((i,j)=>clamp(Math.round(parseInt(h.slice(i,i+2),16)+level*.68+temp*(1-j)*.48+delta*d+(v.theme==='contrast'?(d>0?6:-9):v.theme==='slate'?j*5:0)),2,255)).join(' ')+')'
  }
  put('floor17',mix(p[0],-.48));put('base17',mix(p[1],-.15));put('card17',mix(p[2],.35));
  put('edge17','#d2e5f21e');put('ink17','#e6edf2');put('muted17','#a7b6c2');
  for(const b of document.querySelectorAll('[data-skin-choice]'))b.setAttribute('aria-pressed',b.dataset.skinChoice===id);
 }
 function setup(dev,look){
  const selector=look.querySelector('[data-setting=skin17]'),row=E('div','colors17');
  selector.parentNode.after(row);
  for(const [id,p] of Object.entries(palettes)){
   const b=B([...selector.options].find(o=>o.value===id).text,()=>{selector.value=id;selector.dispatchEvent(new Event('change'));});
   b.dataset.skinChoice=id;const sample=E('i');sample.style.background='linear-gradient(115deg,'+p[0]+' 34%,'+p[1]+' 34% 70%,'+p[3]+' 70%)';b.prepend(sample);row.append(b)
  }
  selector.onchange=()=>{look.querySelector('[data-setting=accent06]').value=palettes[selector.value][3];selector.dispatchEvent(new Event('input'))};
  skin(ZeroSettings.values);
  if(!window.zeroDesktop?.access17)return;
  const label=E('p','',L('Разрешения для записи сохраняются сразу. Windows может отдельно запросить доступ.','Recording permissions save immediately. Windows may still ask for access.'));
  dev.append(label);
  zeroDesktop.access17().then(policy=>{
   for(const [key,ru,en] of [['audio','Микрофон','Microphone'],['video','Камера','Camera']]){
    const wrap=E('label'),sel=E('select');sel.dataset.access17=key;
    for(const [id,r,e] of [['ask','Спрашивать','Ask'],['allow','Разрешить для ZERO','Allow in ZERO'],['deny','Запретить','Block']])sel.add(new Option(L(r,e),id));
    sel.value=policy[key];wrap.append(E('span','',L(ru,en)),sel);dev.append(wrap);
    sel.onchange=async()=>{sel.disabled=true;try{const saved=await zeroDesktop.access17(key,sel.value);sel.value=saved[key]}catch(e){label.textContent=e.message}finally{sel.disabled=false}}
   }
  }).catch(e=>label.textContent=e.message)
 }
 const shapes={off:'M4 4h32v24H4zM5 27L35 5',rect:'M5 5h30v22H5z',ellipse:'M5 16a15 11 0 1 0 30 0 15 11 0 1 0-30 0',diamond:'M20 2L38 16 20 30 2 16z',linear:'M3 27L37 5 37 27z',band:'M3 11h34v10H3z',star:'M20 1l5 10 12 1-9 7 2 11-10-6-10 6 2-11-9-7 12-1z',heart:'M20 29L6 16C-4 5 13-3 20 9 27-3 44 5 34 16Z',triangle:'M20 3L36 28H4z'};
 function mask(m,sel){
  const grid=E('div','maskGrid17');sel.parentElement.hidden=true;sel.parentElement.style.display='none';
  for(const o of sel.options){
   const b=B(o.text,()=>{sel.value=o.value;sel.dispatchEvent(new Event('change',{bubbles:true}))});
   b.dataset.mask17=o.value;b.setAttribute('aria-pressed',String(o.value===sel.value));
   b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 40 32"><path d="'+shapes[o.value]+'"/></svg>');grid.append(b)
  }m.append(grid)
 }
 function keyPresets(g,c,put){
  const menu=E('div','keyColors17');
  for(const [name,col,threshold] of [['Зелёный','#00ff00',.22],['Синий','#0000ff',.19],['Белый','#ffffff',.09],['Чёрный','#000000',.09]]){
   const b=B(name,()=>put(()=>{c.key04={...c.key04,color:col,enabled:true,tolerance:threshold,softness:.085,spill:.72,strength:1}}));b.style.setProperty('--keyColor17',col);b.dataset.key17=col;menu.append(b)
  }
  g.append(menu,E('small','',L('Выберите фон пипеткой. Настройте допуск, затем мягкость края и подавление ореола.','Sample the backdrop, then adjust tolerance, softness and spill.')))
 }
 const stillURL=(id,ms,full=false)=>'/api/zero/still15?id='+id+'&ms='+Math.round(Math.max(0,ms))+(full?'&full=1':'');
 function identity(box,icon,c){
  box.classList.add('id17');const a=c&&A.get(c.asset);
  if(!a)return;
  if(c.audioOnly05||a.kind==='audio'){box.classList.add('soundId17');return}
  const pic=E('img','poster17');pic.alt='';pic.onload=()=>box.firstElementChild.replaceWith(pic);
  pic.src=a.kind==='video'?stillURL(a.id,clamp(ZeroSpeed.sourceAt(c,clamp(pos-c.start,0,c.duration)),0,Math.max(0,a.duration-65))):'/api/studio/media/'+a.id+'?kind=poster'
 }
 function quick(host,c){
  const nav=E('div','quick17');
  nav.append(B(L('Хромакей','Chroma key'),()=>rcStudio.changeTab('key17')));if(A.get(c.asset)?.kind==='video')nav.append(B(L('Кадр для превью','Save preview frame'),()=>snapshot(c)));
  host.append(nav)
 }
 function dialog(title){
  const d=E('dialog','popup17'),bar=E('header');bar.append(E('b','',title),B('×',()=>d.close()));d.append(bar);document.body.append(d);
  d.onclose=()=>d.remove();d.showModal();return d
 }
 function snapshot(c){
  const a=A.get(c.asset);if(!a)return;
  const d=dialog(L('Превью из исходника','Source frame')),pic=E('img','still17'),slider=E('input'),readout=E('output'),wrap=E('div','buttons17');
  let timer,blob,link,serial=0;
  let step=1000/(Number(a.fps)||P.fps||30);
  slider.type='range';slider.min=0;slider.max=Math.max(0,Math.floor(a.duration-step));slider.step=1;slider.value=ZeroSpeed.sourceAt(c,clamp(pos-c.start,0,c.duration));
  const targetTime=()=>Math.max(0,Math.min(+slider.max,Math.floor(Math.round(+slider.value/step)*step+1e-6)));
  const draw=()=>{
   clearTimeout(timer);const token=++serial,ms=targetTime();save.disabled=cover.disabled=true;readout.textContent=time(ms)+' · …';
   timer=setTimeout(async()=>{
    try{
     const b=await(await api(stillURL(a.id,ms,true))).blob();if(token!==serial||!d.open)return;
     if(link)URL.revokeObjectURL(link);blob=b;pic.src=link=URL.createObjectURL(blob);await pic.decode();
     if(token!==serial)return;
     readout.textContent=time(ms)+'  ·  '+pic.naturalWidth+' × '+pic.naturalHeight+'  ·  PNG';save.disabled=cover.disabled=false
    }catch(e){if(token===serial)readout.textContent=e.message}
   },110)
  };
  const save=B(L('Сохранить PNG','Save PNG'),()=>download17(link,a.name,targetTime()),'main17');
  const cover=B(L('На обложку проекта','Use as cover'),()=>{
   const cv=E('canvas');cv.width=400;cv.height=Math.min(520,Math.round(400*pic.naturalHeight/pic.naturalWidth));cv.getContext('2d').drawImage(pic,0,0,cv.width,cv.height);
   change(()=>{P.coverPoster05=cv.toDataURL('image/jpeg',.84);delete P.autoPoster06;P.frame17={asset:a.id,ms:targetTime()}});d.close()
  });
  save.disabled=cover.disabled=true;
  for(const sign of [-1,1])wrap.append(B(sign<0?'− 1 кадр':'+ 1 кадр',()=>{slider.value=Math.round((Math.round(+slider.value/step)+sign)*step);draw()}));
  wrap.append(cover,save);slider.oninput=draw;
  d.append(pic,readout,slider,wrap);d.addEventListener('close',()=>{clearTimeout(timer);if(link)URL.revokeObjectURL(link);serial++});
  api(stillURL(a.id,0)+'&rate17=1').then(res=>res.json()).then(fps=>{
   if(fps>0&&d.open){step=1000/fps;const at=+slider.value;slider.max=Math.max(0,Math.floor(a.duration-step));slider.value=at}
  }).catch(()=>{}).finally(()=>{if(d.open)draw()})
 }
 function download17(url,name,ms){const a=E('a');a.href=url;a.download=name.replace(/[\\/:*?"<>|]/g,'_')+' · '+Math.round(ms)+'ms.png';a.click()}
 function takes(show){
  let panel=$('takes17');if(!panel){panel=E('section','takes17');panel.id='takes17';$('scroll').before(panel)}
  panel.querySelectorAll('audio').forEach(x=>x.pause());panel.replaceChildren();panel.hidden=!show;const eye=$('eyeTakes17');eye?.setAttribute('aria-pressed',String(show));if(!show)return;
  const row=E('div','takesList17');panel.append(B('● '+L('Запись','Record'),()=>window.record14()),row,B('×',()=>{if($('take14'))$('take14').hidden=true;takes(false)}));
  for(const take of P.takes17||[]){
   const a=A.get(take.asset)||P.assets.find(x=>x.id===take.asset);if(!a)continue;
   const tile=B(take.name+' · '+time(a.duration),()=>{stop();window.rcStudio?.stopAudition?.();const p=tile.player17;if(p.paused){row.querySelectorAll('audio').forEach(x=>x.pause());p.currentTime=0;if(p.setSinkId&&ZeroSettings.values.outputId)p.setSinkId(ZeroSettings.values.outputId).catch(()=>{});p.play().catch(e=>status(e.message))}else p.pause()});
   tile.draggable=true;tile.title=L('Прослушать или перетащить на дорожку','Listen or drag to a track');
   tile.ondragstart=e=>{e.dataTransfer.setData('application/x-redcon-asset',a.id);e.dataTransfer.effectAllowed='copy';tile.player17.pause()};
   const audio=E('audio');audio.src='/media/'+a.id;audio.preload='none';audio.onplay=()=>tile.classList.add('on');audio.onpause=()=>tile.classList.remove('on');tile.player17=audio;tile.append(audio);row.append(tile)
  }
  if(!row.childElementCount)row.append(E('small','',L('Дубли появятся здесь. Перетащите нужную запись на таймлайн.','Drag recorded takes from here to the timeline.')));
  row.scrollLeft=row.scrollWidth
 }
 async function clean(reload){
  const api17=async data=>(await api('/api/zero/home/maintenance17',data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})).json();
  const d=dialog(L('Управление хранилищем','Storage')),summary=E('div','usage20'),cmds=E('div','buttons17'),danger=E('section','danger17');
  const result=E('p','storageResult20'),explain=E('p','storageTip20',L('Очистка кэша сохранит проекты, исходники, модели, настройки и экспорт. Миниатюры создадутся заново при открытии.','Clearing the cache keeps projects, media, models, settings and exports. Thumbnails will be regenerated.'));
  result.setAttribute('role','status');
  d.append(summary,explain,cmds,result,danger);let plan;
  const size=b=>b>=1073741824?(b/1073741824).toFixed(2)+L(' ГБ',' GB'):b>0&&b<104858?Math.ceil(b/1024)+L(' КБ',' KB'):(b/1048576).toFixed(1)+L(' МБ',' MB');
  async function httpCache(clean=false){
   try{
    if(!window.zeroDesktop?.cache20)return null;
    return await zeroDesktop.cache20(clean)
   }catch{return null}
  }
  async function refresh17(){
   const [files,web]=await Promise.all([api17(),httpCache()]);
   plan=files;const total=files.bytes+(web?.bytes||0);
   const item=(name,value)=>{const line=E('div');line.append(E('span','',name),E('b','',value));return line};
   const bar=E('div','cacheScale20'),fill=E('i');
   fill.style.width=(total?100*files.bytes/total:0)+'%';bar.append(fill);
   summary.replaceChildren(item(L('Можно освободить','Reclaimable'),size(total)),bar,
    item(L('Превью и временные файлы','Previews and temporary files'),size(files.bytes)));
   if(web)summary.append(item(L('Кэш интерфейса и воспроизведения','Interface and playback cache'),size(web.bytes)));
   summary.append(item(L('Проекты и корзина','Projects and trash'),Object.keys(plan.versions).length));
   if(!total)bar.hidden=true
  }
  async function execute(confirm){
   const buttons=d.querySelectorAll('button');for(const b of buttons)b.disabled=true;
   result.textContent=L('Очистка…','Clearing…');
   try{
    const res=await api17({confirm,versions:plan.versions});
    const web=await httpCache(true);danger.replaceChildren();await reload();await refresh17();
    result.textContent=(res.removed?L('Удалено проектов · ','Projects removed · ')+res.removed+'   /   ':'')+L('Освобождено · ','Freed · ')+size(res.bytes+(web?.freed||0))+(res.failed?L('   Занято файлов · ','  Busy files · ')+res.failed:'')+
     (!web&&window.zeroDesktop?.cache20?L(' · Кэш интерфейса пока занят',' · Interface cache still busy'):'')
   }catch(e){result.textContent=e.message}finally{for(const b of buttons)b.disabled=false}
  }
  try{await refresh17()}catch(e){result.textContent=e.message;return}
  cmds.append(B(L('Очистить кэш','Clear cache'),()=>execute('cache'),'main17'),B(L('Удалить все проекты…','Delete all projects…'),()=>{
   const input=E('input');input.placeholder='УДАЛИТЬ ВСЕ';input.autocomplete='off';
   const confirm=B(L('Удалить безвозвратно','Delete permanently'),()=>execute(input.value),'dangerBtn17');
   confirm.disabled=true;input.oninput=()=>confirm.disabled=input.value!=='УДАЛИТЬ ВСЕ';
   danger.replaceChildren(E('strong','',L('Действие нельзя отменить','This cannot be undone')),E('p','',L('Все проекты библиотеки, корзина, версии, локальные копии в папках проектов и кэш будут удалены. Внешних папок проектов · ','This removes all library projects, trash, versions, project-local media copies and cache. External project folders · ')+plan.external+L('. Оригиналы, общие медиа, модели и экспорт останутся. Для подтверждения введите УДАЛИТЬ ВСЕ.','. Originals, shared media, models and exports are kept. Type УДАЛИТЬ ВСЕ to confirm.')),input,confirm,B(L('Отмена','Cancel'),()=>danger.replaceChildren()));input.focus()
  },'dangerBtn17'))
 }
 function library(home,rows,trash,reload,reset){
  const nav=home.querySelector('nav'),sections=home.querySelector('.zHrow>div'),list=home.querySelector('.zProjectList'),wrap=home.firstElementChild;
  if(!sections||!nav)return;
  if(!home.dataset.ready17){
   home.dataset.ready17='1';
   const brand=nav.querySelector('strong');brand.innerHTML=logo+'ZERO <small>STUDIO</small>';
   const count=E('span','count17');count.id='count17';nav.lastElementChild.replaceWith(count);
   const ct=home.querySelector('.zero-home-hero section div');
   ct?.append(B(L('Хранилище','Storage'),()=>clean(reload),'storage17'));
   const previews=E('div','zProjectList previews17');previews.hidden=true;wrap.append(previews);
   const tab=B(L('Превью','Previews'),()=>{
    reset();list.hidden=true;previews.hidden=false;
    for(const b of sections.children)b.setAttribute('aria-pressed',b===tab);
    previews.replaceChildren();const saved=home.rows17.filter(x=>!x.trash&&(x.poster||x.cover));
    if(!saved.length)previews.append(E('p','',L('Здесь появятся обложки сохранённых проектов.','Project covers appear here.')));
    for(const item of saved){
     const image=E('img'),f=item.frame17,url=item.poster||('/api/studio/media/'+item.cover+'?kind=poster');image.src=url;
     const b=B(item.name,()=>{const d=dialog(item.name),img=E('img','still17');img.src=f?stillURL(f.asset,f.ms,true):url;d.append(img);if(f)d.append(B(L('Сохранить PNG','Save PNG'),()=>download17(img.src,item.name,f.ms),'main17'))},'previewCard17');
     b.prepend(image);previews.append(b)
    }
   });tab.id='previewsBtn17';sections.append(tab)
  }
  home.rows17=rows;
  $('count17').textContent=L('Проекты · ','Projects · ')+rows.filter(r=>!r.trash).length;
  if(list)list.hidden=false;wrap.querySelector('.previews17').hidden=true;
  [...sections.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===Number(trash)))
 }
 function controls(){
  const paths={toolSelect:'M4 3l16 8-7 2-2 7zM13 13l6 6',toolBlade:'M3 20l1-6L16 2l6 6-12 12zM7 11l6 6m-3-9 6 6',trimLeft:'M12 3v18M5 8h4M5 16h4M16 6h5v12h-5',trimRight:'M12 3v18M15 8h4m-4 8h4M8 6H3v12h5'};
  for(const [cmd,path] of Object.entries(paths)){
   const b=document.querySelector('.timeline [data-zero-cmd="'+cmd+'"]');
   if(b)b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
  }

  const exportButton=$('export');
  const exportHint=()=>{const key=window.ZeroKeys?.shortcut('export');exportButton.title=L('Экспорт проекта','Export project')+(key?' · '+key:'')};
  exportButton.addEventListener('mouseenter',exportHint);exportButton.addEventListener('focus',exportHint);
  const word=document.querySelector('.wordmark');if(word)word.querySelector('svg').outerHTML=logo;
  const input=$('projName');input.maxLength=160;input.title=L('Название проекта · Enter сохранить, Esc отменить','Project name · Enter to save, Esc to revert');
  input.onkeydown=e=>{if(e.code==='Enter'||e.code==='Escape'){e.preventDefault();e.stopPropagation();if(e.code==='Escape')input.value=P.name;input.blur()}};
  const edit=B('',()=>{input.focus();input.select()},'pencil17');
  edit.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 16 16 4l4 4L8 20H4zM14 6l4 4"/></svg>';edit.title=input.title;input.after(edit);
  const eye=B('',()=>{const open=$('take14')?$('take14').hidden:($('takes17')?.hidden??true);if($('take14'))$('take14').hidden=!open;takes(open)});eye.id='eyeTakes17';eye.append(Z15.icon('eye'));eye.title=L('Панель записанных дублей','Recorded takes');$('mic14')?.after(eye);
  const button=B('',()=>{
   const c=[C(),...P.clips].find(c=>c&&A.get(c.asset)?.kind==='video'&&!c.audioOnly05&&c.start<=pos&&pos<=c.start+c.duration)||P.clips.find(x=>A.get(x.asset)?.kind==='video');
   if(c)snapshot(c);else status(L('Добавьте видео','Add a video clip'))
  });button.id='still17';button.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 7h5l2-3h4l2 3h5v13H3zM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0"/></svg>';button.title=L('Превью в исходном разрешении','Source-resolution still');$('eye15').before(button);
  document.addEventListener('click',e=>{if(e.target.closest('#mic14')&&$('takes17'))$('takes17').querySelectorAll('audio').forEach(a=>a.pause())},true);
  skin(ZeroSettings.values)
 }
 controls();
 const seasons={rain:['Дождь','Rain'],snow:['Снег','Snow'],wind:['Порывы ветра','Gusts'],ice:['Замерзание','Ice'],frost:['Иней','Frost'],embers:['Искры','Embers'],storm:['Гроза','Storm'],fog:['Туман','Fog'],leaves:['Листопад','Autumn leaves'],fireflies:['Светлячки','Fireflies']};
 const enhanced=new Set(['rain','snow','storm','leaves','fireflies','fog']);
 function sky(g,{mode,amount},ms,w,h){
  const t=(ms%4000)/4000,T=2*Math.PI,scale=h/540,sin=Math.sin,cos=Math.cos;
  const snow=mode==='snow',storm=mode==='storm',rain=storm||mode==='rain',bugs=mode==='fireflies',leaves=mode==='leaves';
  const rand=(i,s)=>((i+5)*(i*67+103*s+281)+157*s)%2017/2017;
  const wrap=x=>x-Math.floor(x);
  g.save();g.globalCompositeOperation='source-over';g.lineCap='round';
  if(mode==='fog'){
   const haze=g.createLinearGradient(0,h*.12,0,h);haze.addColorStop(0,'#cbdbe800');haze.addColorStop(1,'#cbdbe861');
   g.fillStyle=haze;g.globalAlpha=amount;g.fillRect(0,0,w,h);
   g.scale(w,h);
   for(let i=0;i<21;i++){
    const x=wrap(rand(i,3)+t),y=.48+rand(i,1)*.52+.09*cos(T*t+i);
    const a=g.createRadialGradient(x,y,0,x,y,.32);
    a.addColorStop(0,'#e5eefb');a.addColorStop(1,'#e5eefb00');g.fillStyle=a;
    g.globalAlpha=amount*.18*Math.min(1,x*5,(1-x)*5);g.fillRect(0,0,1,1)
   }
   g.restore();return
  }
  if(storm){g.fillStyle='#a5caff';g.globalAlpha=amount*(.08+.33*Math.exp(-340*(t-.39)**2));g.fillRect(0,0,w,h)}
  const n=rain?(storm?840:595):snow?355:bugs?52:72;
  for(let i=0;i<n;i++){
   const z=rand(i,2),k=1+i%3,phase=rand(i,5),q=T*(phase+t);
   let x=rand(i,3),y=rand(i,8),a=.21+z*.66;
   if(rain){y+=t*(3+k);x-=t*(storm?2:1);a*=.43+.37*z}
   else if(bugs){x+=.12*sin(q);y+=.12*cos(q*2+i);a*=.5+.5*sin(q*k)}
   else{y+=t*(1+(z>.75?1:0));x+=.051*sin(q)+.018*cos(2*q+y*T)+(leaves?t:0)}
   x=wrap(x);y=wrap(y);a*=amount*Math.min(1,x*22,y*22,(1-x)*22,(1-y)*22);x*=w;y*=h;
   g.globalAlpha=a;
   if(rain){
    const d=scale*(8+33*z*z);g.strokeStyle=z>.81?'#e0f3ff':'#b9daef';
    g.lineWidth=Math.max(.45,scale*(.42+1.12*z*z));g.beginPath();g.moveTo(x,y);g.lineTo(x+d*(storm?.39:.17),y-d);g.stroke()
   }else if(leaves){
    const size=scale*(3+10*z),c=cos(q*k)*size,s=sin(q*k)*size,b=.42*cos(q*3);
    g.fillStyle=['#ffca60','#eb7d3d','#bd4927','#f9b232'][i%4];g.beginPath();g.moveTo(x-c,y-s);
    g.lineTo(x-s*b,y+c*b);g.lineTo(x+c,y+s);g.lineTo(x+s*b,y-c*b);g.fill()
   }else{
    const rad=Math.max(.56,scale*(.7+3*z**3));g.fillStyle=bugs?'#ffec76':'#eff8ff';
    if(bugs||z>.78){
     for(const j of [4,2,1.4]){g.globalAlpha=a*(bugs?.11:.06);g.beginPath();g.arc(x,y,rad*j,0,T);g.fill()}
    }
    g.globalAlpha=a;g.beginPath();g.arc(x,y,rad,0,T);g.fill()
   }
  }
  g.restore()
 }
 function drawWeather(g,opt,ms,w,h){
  ms*=clamp(opt.rate19??1,.5,2);
  if(enhanced.has(opt.mode))return sky(g,opt,ms,w,h);
  const rand=(i,k)=>((i+7)*(i*53+k*271+47)+k*67)%997/997,f=(ms%4000)/4000,scale=h/540,tau=Math.PI*2,mode=opt.mode;
  g.save();g.globalCompositeOperation='source-over';g.lineCap='round';
  const alpha=a=>g.globalAlpha=clamp(a*opt.amount,0,1);
  function stroke(x,y,u,v){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
  if(mode==='ice'||mode==='frost'){
   const ice=mode==='ice',rgb=ice?'165,223,255':'240,251,255';
   alpha(1);
   for(const [x,y] of [[w*.12,0],[0,h*.21],[-w*.12,0],[0,-h*.21]]){
    const u=x<0?w:0,v=y<0?h:0,gr=g.createLinearGradient(u,v,u+x,v+y);
    for(let i=0;i<=8;i++)gr.addColorStop(i/8,'rgba('+rgb+','+.62*(1-i/8)**2+')');
    g.fillStyle=gr;g.fillRect(0,0,w,h)
   }
   g.lineWidth=Math.max(.75,scale);g.fillStyle=g.strokeStyle='rgb('+rgb+')';
   for(let i=0;i<170;i++){
    const r=rand(i,1),x=w*rand(i,3),y=h*(i%2),d=(1-2*(i%2))*h*(.02+.19*r*r);
    alpha(.18+.49*rand(i,6)+.11*Math.cos(tau*(r+f)));
    if(ice){g.beginPath();g.moveTo(x-Math.abs(d)*.13,y);g.lineTo(x+Math.abs(d)*.12,y);g.lineTo(x+.06*d,y+d);g.fill()}
    else{stroke(x,y,x+.36*d,y+d);for(let j=1;j<6;j++)for(const s of [-1,1]){const z=d*j/7;stroke(x+.36*z,y+z,x+.36*z+d*s*.12,y+z+.14*d)}}
   }
  }else for(let i=0;i<(['snow','embers'].includes(mode)?215:315);i++){
   const z=rand(i,7),k=1+i%3;
   let x=rand(i,1),y=rand(i,2),sx=0,sy=0,rgb='#ddf0ff',a=.22+z*.51;
   if(mode==='rain'){y+=f*(4+k);x-=f;sx=5+6*z;sy=-18-24*z}
   else if(mode==='wind'){x+=k*f;y+=.044*Math.sin(tau*(x+z));sx=-20-77*z;sy=5*Math.cos(x*tau);a*=.35}
   else{
    const up=mode==='embers';x+=.034*Math.sin(tau*(k*f+y));y+=up?-k*f:(1+i%2)*f;
    if(up){rgb='rgb(255,'+(126+Math.floor(107*z))+',64)';a*=.54+.46*Math.sin(tau*(f+z))}
   }
   x=(x-Math.floor(x))*w;y=(y-Math.floor(y))*h;
   alpha(a*Math.min(1,x/(.04*w),(w-x)/(.04*w),y/(.04*h),(h-y)/(.04*h)));
   if(sx){g.lineWidth=Math.max(.65,scale*(.55+z));g.strokeStyle=rgb;stroke(x,y,x+scale*sx,y+scale*sy)}
   else{g.fillStyle=rgb;g.beginPath();g.arc(x,y,Math.max(.65,scale*(.72+2.55*z*z)),0,tau);g.fill()}
  }
  g.restore()
 }
 function weather(h){
  const sidebar=E('div','side-group04');
  const back=B(L('←  Все эффекты','←  All effects'),()=>$('weather17').click());
  sidebar.append(back,E('b','side-scope04',L('АТМОСФЕРА','ATMOSPHERE')));$('collections04').append(sidebar);
  $('binNote').textContent=L('Слой FX можно растянуть, укоротить или скрыть.','Trim, extend or hide the FX layer.');

  const zone=E('div','deck17'),grid=E('div','seasons17'),scope=E('label'),whole=E('input');
  whole.type='checkbox';whole.checked=true;scope.append(whole,L(' На весь монтаж',' Entire timeline'));
  zone.append(scope,E('small','',L('Сразу со звуком. Без галочки — 4 секунды от курсора.','Includes sound. Uncheck for 4 seconds from the playhead.')),grid);h.append(zone);
  for(const [mode,names] of Object.entries(seasons)){
   const cv=E('canvas'),name=L(...names);
   cv.width=320;cv.height=180;const g=cv.getContext('2d');
   const paint=t=>{g.clearRect(0,0,320,180);drawWeather(g,{mode,amount:.95},t,320,180)};
   paint(1400);
   function addLayer(at,duration,preferred){
    if(!duration)return status(L('Сначала добавьте клип','Add a clip first'));
    const old=P.clips.filter(c=>c.weather17?.mode===mode&&c.start<at+duration&&c.start+c.duration>at);
    if(old.length>1)return status(L('В этом диапазоне уже есть несколько таких слоёв','Several layers of this type overlap this range'));
    if(old.some(c=>T(c.track)?.locked))return status(L('Слой заблокирован','Layer locked'));
    change(()=>{
     const c=old[0]||{id:uid(),kind:'effect',name,weather17:{mode,amount:.85,sound19:true,db19:mode==='storm'?-11:-9}};
     P.clips=P.clips.filter(q=>!old.includes(q));
     const lane=ZeroTracks.lane('effect',at,duration,preferred||T(c.track));
     Object.assign(c,{start:at,duration,track:lane.id,in:0,enabled:true});P.clips.push(c);sel=c.id
    })
   }
   const button=B(name,()=>{
    const at=whole.checked?0:Math.max(0,snap(pos)),duration=whole.checked?Math.max(0,...P.clips.filter(c=>!c.weather17).map(c=>c.start+c.duration),...P.captions.map(c=>c.end||0)):4000;
    addLayer(at,duration)
   });
   button.title=L('Перетащите на видеоклип на всю его длину или на дорожку FX на 4 секунды','Drop on a video clip for its full duration or on an FX lane for four seconds');
   ZeroShelf.bind(button,{kind:'weather17',name,run:addLayer,duration:4000});
   button.prepend(cv);button.dataset.weather17=mode;grid.append(button);sidebar.append(B(name,()=>button.click()));
   let id;
   button.onmouseenter=()=>{clearInterval(id);id=setInterval(()=>{if(!cv.isConnected)return clearInterval(id);paint(performance.now())},42)};
   button.onmouseleave=()=>clearInterval(id)
  }
 }
 function weatherPanel(h,c){
  const deck=E('div','deck17'),w=c.weather17,locked=!!T(c.track)?.locked;
  const on=B(c.enabled===false?L('Включить слой','Enable layer'):L('Отключить слой','Disable layer'),()=>change(()=>{c.enabled=c.enabled===false}));
  on.disabled=locked;deck.append(E('b','',L('Атмосфера · непрерывный цикл','Atmosphere · seamless loop')));
  function slider(key,label,min,max,n,unit,scale=1){
   const x=E('input'),out=E('output');x.type='range';x.min=min;x.max=max;x.value=Math.round((w[key]??n)*scale);
   x.disabled=locked;x.dataset.weatherControl=key;x.ariaLabel=label;let was;
   const read=()=>out.textContent=label+'   '+x.value+unit;read();
   x.oninput=()=>{was??=historyStep();w[key]=+x.value/scale;read();if(!playing)requestPaint()};
   x.onchange=x.onblur=()=>{if(was)ZeroAudioUI.finish(was);was=null};deck.append(out,x);return x
  }
  slider('amount',L('Плотность','Density'),0,100,.85,'%',100);
  if(w.mode!=='storm')slider('rate19',L('Скорость анимации','Motion speed'),50,200,1,'%',100).step=5;
  const sw=E('label'),box=E('input');box.type='checkbox';box.checked=!!w.sound19;box.disabled=locked;
  box.dataset.weatherSound='';sw.append(box,L(' Звук погоды',' Ambient sound'));deck.append(sw);
  const level=slider('db19',L('Громкость','Volume'),-48,6,-9,' дБ');level.disabled=locked||!box.checked;
  box.onchange=()=>{const was=historyStep();w.sound19=box.checked;level.disabled=locked||!box.checked;ZeroAudioUI.finish(was);if(!playing)requestPaint()};
  deck.append(E('small','',L('Звук следует за слоем при перемещении и обрезке.','Sound follows the layer through moves and trims.')),on);h.append(deck)
 }
 // The envelope is shared by the timeline preview and the export worklet.
 function sweepSound(mode,ms){
  const sr=48000,n=Math.round(ms*sr/1000),buf=new Float32Array(n);
  let seed=19287,low=0,slow=0,prev=0,phase=0;
  for(let i=0;i<n;i++){
   const t=i/n,edge=Math.sin(Math.PI*t)**2,noise=(seed=Math.imul(1664525,seed)+1013904223|0)/2147483648;
   low+=(noise-low)*(.027+edge*.36);slow+=(low-slow)*.023;
   phase+=2*Math.PI*(46+115*Math.exp(-15*t))/sr;
   const hit=Math.sin(phase)*Math.exp(-7*t)*Math.min(1,100*t);
   let x=mode==='impact'?hit+low*.76*Math.exp(-10*t):mode==='tape'?(Math.floor(t*25)%3?prev:noise)*edge*.55:mode==='air'?slow*8*edge:mode==='reverse'?(noise-low)*t**3*Math.min(1,45*(1-t)):edge*(low-slow)*1.35;
   prev=low;buf[i]=.62*Math.tanh(x)*Math.min(1,Math.min(i,n-1-i)/140)
  }
  return ZeroWav17([buf],n,sr)
 }
 function mix(h){
  $('binNote').textContent=L('Меняется стык выбранных звуковых клипов.','The transition affects the selected audio clips.');
  const clips=P.clips.filter(c=>T(c.track)?.kind==='audio'&&c.asset&&c.enabled!==false&&!T(c.track).locked).sort((a,b)=>a.start-b.start);
  const ids=new Set(ZeroSelection.ids()),selected=clips.filter(c=>ids.has(c.id));
  const first=Math.max(0,Math.min(clips.indexOf(selected[0]),clips.length-2));
  const pair=selected.length>=2?selected:clips.slice(first,first+2);
  const zone=E('div','deck17'),chart=E('canvas'),shape=E('select'),duration=E('input'),sfx=E('select'),read=E('small'),out=E('output');
  h.append(zone);zone.append(E('b','',L('Переход между клипами','Crossfade clips')));
  function field(label,input){const row=E('label');row.append(E('span','',label),input);zone.append(row);return input}
  function pick(index){
   const select=E('select');for(const c of clips)select.add(new Option(T(c.track).name+' · '+time(c.start)+' · '+(A.get(c.asset)?.name||c.name),c.id));
   select.value=pair[index]?.id||'';return field(index?L('Вход','In'):L('Выход','Out'),select)
  }
  const left=pick(0),right=pick(1);
  for(const [id,name] of [['power','Равная мощность'],['smooth','Мягкая S-кривая'],['linear','Линейный'],['slow','Провал в тишину'],['lift','Плотное сведение'],['rush','Короткий акцент']])shape.add(new Option(name,id));
  field(L('Кривая','Curve'),shape);duration.type='range';duration.min=50;duration.max=10000;duration.step=10;duration.value=750;
  field(L('Длина','Length'),duration);chart.width=480;chart.height=110;zone.append(out,chart);
  for(const [id,name] of [['','Нет'],['whoosh','Пролёт'],['air','Дуновение'],['reverse','Обратный всплеск'],['tape','Цифровой сбой'],['impact','Удар']])sfx.add(new Option(name,id));
  field(L('Звуковой слой','Sound layer'),sfx);
  const get=field=>clips.find(c=>c.id===field.value);
  const sound=async ms=>{
   if(!sfx.value)return null;
   const data=sweepSound(sfx.value,ms);
   return (await api('/api/import?name='+encodeURIComponent('ZERO · '+sfx.selectedOptions[0].text+' '+ms+'.wav'),{method:'POST',body:data})).json()
  };
  function addSound(a,start){
   if(!a)return;
   if(!P.assets.some(x=>x.id===a.id))P.assets.push(a);
   const track=ZeroTracks.lane('audio',start,a.duration);
   P.clips.push({id:uid(),asset:a.id,track:track.id,start,in:0,duration:a.duration,volume:-7})
  }
  const apply=B(L('Свести клипы','Crossfade'),async()=>{
   const a=get(left),b=get(right),dur=+duration.value,curve=shape.value,start=a.start+a.duration-dur,project=P,old=JSON.stringify(P.clips);
   apply.disabled=true;
   try{
    const soundAsset=await sound(dur);
    if(project!==P||old!==JSON.stringify(P.clips)||T(a.track).locked||T(b.track).locked)return;
    change(()=>{
     if(P.clips.some(c=>c!==b&&c.track===b.track&&c.start<start+b.duration&&c.start+c.duration>start))b.track=ZeroTracks.lane('audio',start,b.duration).id;
     b.start=start;
     for(const [c,k] of [[a,'fadeOut'],[b,'fadeIn']]){
      const cfg=c.audio05??={};Object.assign(cfg,{enabled:true,[k+'Ms']:dur,[k+'Curve']:curve,[k+'From']:0});delete c[k]
     }
     addSound(soundAsset,start);sel=b.id
    });seek(start)
   }finally{redraw()}
  },'main17');apply.id='cross17';
  const drop=B(L('Только звук под курсор','Sound only at playhead'),async()=>{
   const at=snap(pos),project=P;drop.disabled=true;
   try{const a=await sound(+duration.value);if(P===project&&a)change(()=>addSound(a,at))}finally{redraw()}
  });
  zone.append(read,apply,drop);
  function redraw(){
   const a=get(left),b=get(right),ok=a&&b&&a!==b;
   duration.max=ok?Math.max(50,Math.floor(Math.min(a.duration,b.duration,10000)/10)*10):10000;
   apply.disabled=!ok||Math.min(a.duration,b.duration)<50;drop.disabled=!sfx.value;
   out.textContent=(duration.value/1000).toFixed(2)+' c';
   read.textContent=apply.disabled?L('Выберите два разных звуковых клипа.','Choose two separate audio clips.'):L('Второй клип переместится на ','Incoming clip moves to ')+time(a.start+a.duration-duration.value)+L('. При пересечении займёт свободную дорожку.',' on a free lane if needed.');
   const g=chart.getContext('2d');g.clearRect(0,0,480,110);g.lineWidth=4;
   for(let i=0;i<2;i++){g.beginPath();g.strokeStyle=i?'#51d4b6':'#ffa878';for(let x=0;x<=480;x++){
    const u=ZeroAudioKernel.fade(i?x/480:1-x/480,shape.value);g.lineTo(x,102-u*94)
   }g.stroke()}
  }
  zone.oninput=redraw;redraw()
 }
 return {identity,mask,quick,keyPresets,skin,setup,takes,library,logo,mix,weather,weatherPanel,drawWeather};
})();
