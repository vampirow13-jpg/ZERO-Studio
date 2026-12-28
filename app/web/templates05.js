/* Project recipes are immutable. The current timeline is changed only by Build.
   Local recipes refer to media already held by ZERO. Portable copies include it. */
(()=>{
 'use strict';
 const S=window.redconTemplateStudio,L=tr;
 if(!S)return;
 const button=(...args)=>Story20.b(...args);
 const dur=ms=>(ms/1000).toFixed(2)+L(' с',' s');
 const stamp=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(Math.floor(ms%1000/10)).padStart(2,'0');
 const post=value=>({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)});
 async function call(op,data){
  return (await api('/api/zero/template20/'+op,data===undefined?{}:post(data))).json()
 }
 function shelf(initial){return Story20.shelf(initial)}
 // Reuse ZERO's local media importer. Adding a file is a separate undo
 // step from replacing the current timeline with a prepared edit.
 function importButton(host,d,caption,tip,multiple,onReady,pause){
  const file=el('input'),b=button('open',caption,()=>{pause?.();file.click()},tip);
  file.type='file';file.multiple=multiple;file.hidden=true;file.dataset.files20='';
  file.accept=$('mediaFile').accept.split(',').filter(v=>!/^\.(srt|vtt|ass|ssa|sbv|ttml)$/i.test(v)).join(',');
  b.className='import20';host.append(b,file);
  file.onchange=async()=>{
   const files=[...file.files].filter(f=>!ZeroFormats.subtitle(f));file.value='';
   if(!files.length||d.dataset.importing20)return;
   const project=P;
   d.dataset.importing20='true';b.disabled=true;d.setAttribute('aria-busy','true');
   const goBack=d.oncancel;d.oncancel=e=>e.preventDefault();
   try{
    const {clips,errors}=await importFiles(files);
    if(project!==P||!d.open||!b.isConnected)return;
    if(clips.length)onReady(clips.map(a=>A.get(a.id)||a));
    if(errors.length)alert(errors.slice(0,3).join('\n'))
   }catch(err){if(d.open)alert(err.message)}
   finally{delete d.dataset.importing20;d.removeAttribute('aria-busy');d.oncancel=goBack;b.disabled=false}
  }
  return b
 }
 function dialog(title){
  stop();
  const d=el('dialog','story20 custom20'),h=el('header'),head=el('div','customHead20'),list=el('div','customSlots20'),foot=el('div','foot20'),notice=el('span','warn20');
  d.ariaLabel=title;
  const close=()=>d.close(),back=()=>{close();shelf('own')};
  h.append(button('back','',back,L('К шаблонам','Templates')),el('h2','',title),button('close','',close,L('Закрыть','Close')));
  notice.setAttribute('role','status');foot.append(notice);d.append(h,head,list,foot);
  d.onclose=()=>d.remove();document.body.append(d);
  return {d,head,list,foot,notice,close,back}
 }
 function getKind(c,media){
  if(c.kind==='text')return 'text';
  if(c.audioOnly05)return 'audio';
  return media.get(c.asset)?.kind
 }
 function typeLabel(c,k){
  return k==='text'?({tag:L('Рубрика','Label'),title:L('Заголовок','Title'),sub:L('Подпись','Subtitle')}[c.role20]||L('Текст','Text')):
   k==='image'?L('Фото','Image'):k==='video'?L('Видео','Video'):L('Звук','Audio')
 }
 function thumb(c,k){
  const n=el('span','place20');n.dataset.kind20=k;
  n.append(Story20.icon(k==='text'?'title':k==='audio'?'sound':k==='image'?0:'film'));return n
 }
 function showImage(box,a,ms){
  const old=box.querySelector('img');old?.remove();
  if(!a||a.kind==='audio'||box.dataset.kind20==='audio')return;
  const img=el('img');img.alt='';img.loading='lazy';img.onerror=()=>img.remove();
  img.src=a.kind==='image'?'/media/'+a.id:'/api/zero/still15?id='+encodeURIComponent(a.id)+'&ms='+Math.max(0,Math.floor(ms||0));
  box.append(img)
 }
 function ordered(q,ids){
  return q.clips.filter(c=>(c.kind==='text'||c.asset)&&(!ids||ids.has(c.id))).sort((a,b)=>a.start-b.start)
 }
 function make(){
  const project=P,clips=ordered(P),{d,head,list,foot,notice,close,back}=dialog(L('Свой шаблон','Create a template'));
  const name=el('input'),field=el('label','recipeName20'),counter=el('strong'),all=el('input'),line=el('label','all20');
  name.value=P.name||'';name.placeholder=L('Название шаблона','Template name');name.maxLength=120;name.dataset.templateName20='';
  field.append(el('span','',name.placeholder),name);all.type='checkbox';all.dataset.all20='';
  line.append(all,el('span','',L('Все клипы и титры','All clips and titles')),counter);
  head.append(field,el('small','',L('Отметьте то, что будете заменять. Остальные слои, эффекты и переходы сохранятся на своих местах.','Check what you want to replace. The other layers, effects and transitions stay in place.')),line);
  const rows=new Map(),ids=new Set();
  for(const c of clips){
   const k=getKind(c,A),row=el('label','savePlace20'),x=el('input'),tile=thumb(c,k),source=el('b','',k==='text'?c.text:c.name||A.get(c.asset)?.name||c.id);
   source.title=source.textContent;x.type='checkbox';x.dataset.slot20=c.id;
   x.onchange=()=>{if(x.checked)ids.add(c.id);else ids.delete(c.id);sync()};
   row.append(x,tile,el('span','',typeLabel(c,k)),source,el('small','',stamp(c.start)+'  ·  '+dur(c.duration)));
   rows.set(c.id,x);list.append(row)
  }
  if(!clips.length)list.append(el('div','empty20',L('Сначала добавьте на таймлайн видео, звук, фото или титры.','Add media or titles to the timeline first.')));
  all.onchange=()=>{for(const [id,box] of rows){box.checked=all.checked;if(all.checked)ids.add(id);else ids.delete(id)}sync()};
  const portable=button('open',L('В архив…','Archive…'),()=>save(true),L('Сохранить переносимый шаблон с исходниками','Save a portable template including sources'));
  const apply=button('arrow',L('Сохранить в ZERO','Save in ZERO'),()=>save(false));apply.className='apply20';apply.dataset.saveOwn20='';
  foot.append(portable,apply);
  function sync(){
   all.indeterminate=ids.size>0&&ids.size!==clips.length;all.checked=!!ids.size&&ids.size===clips.length;
   all.disabled=!clips.length;counter.textContent=L('Выбрано ','Selected ')+ids.size+' / '+clips.length;
   apply.disabled=portable.disabled=!ids.size;
   notice.textContent=L('В ZERO исходники не дублируются. В архив войдут все медиа проекта.','Local templates share sources. An archive includes all project media.')
  }
  async function save(archive){
   if(!ids.size||project!==P||apply.disabled)return;
   const q=structuredClone(project);q.name=name.value.trim()||P.name||'ZERO';q.template05={version:1,slots:[...ids],name:q.name};
   apply.disabled=portable.disabled=list.inert=head.inert=true;notice.textContent=L('Сохранение…','Saving…');
   try{
    if(archive){
     const r=await api('/api/save',post(q));
     if(d.open){dl(await r.blob(),q.name.replace(/[<>:"/\\|?*]/g,'_')+'.zerotemplate.zip');close()}
    }else{
     // Exclude unused media without dropping render proxies, nested sources or covers.
     const used=new Set();
     JSON.stringify({...q,assets:[]},(_,v)=>{if(typeof v==='string'&&A.has(v))used.add(v);return v});
     q.assets=q.assets.filter(a=>used.has(a.id));
     await call('save',q);if(d.open)back()
    }
   }catch(e){if(d.open){list.inert=head.inert=false;sync();notice.textContent=e.message}}
  }
  sync();d.showModal();name.select()
 }
 async function instantiate(f,pool){
  const q=await(await api('/api/open',{method:'POST',body:f})).json();return choose(q,pool)
 }
 function choose(q,pool=P.assets){
  const info=q.template05;
  if(info?.version!==1||!Array.isArray(info.slots)||!info.slots.length)throw Error(L('Выберите шаблон ZERO. Обычный проект открывается через меню «Файл».','Choose a ZERO template. Regular projects open from the File menu.'));
  const clips=ordered(q,new Set(info.slots)),project=P,merged=new Map([...q.assets,...pool].map(a=>[a.id,a]));
  if(!clips.length)throw Error(L('В шаблоне нет мест для замены.','There are no replacement slots.'));
  const {d,head,list,foot,notice,close,back}=dialog(info.name||q.name);
  const heading=el('div','all20'),errors=new Set(),edits=new Map();
  heading.append(el('b','',L('Замена материалов','Replace sources')),el('strong','',q.width+' × '+q.height+'  ·  '+(+(+q.fps||24).toFixed(2))+' fps'));
  head.append(heading,el('small','',L('Длительность каждого плана фиксирована. Для видео и звука можно задать начало в исходнике. Текст впишется в своё место.','Shot lengths stay fixed. Set a source offset for video or audio. Text fits its original space.')));
  const build=button('arrow',L('Собрать монтаж','Build edit'),commit);
  build.dataset.buildOwn20='';build.className='apply20';foot.append(button(null,L('Назад','Back'),back),build);
  function update(c,patch){
   if(patch){edits.set(c.id,patch);errors.delete(c.id)}
   else{edits.delete(c.id);errors.add(c.id)}
   build.disabled=!!errors.size;
   notice.textContent=errors.size?L('Проверьте отмеченные места · ','Check highlighted slots · ')+errors.size:
    project.clips.length?L('Для замены текущего монтажа понадобится подтверждение.','You will confirm before replacing this edit.'):L('Исходный шаблон останется в библиотеке.','Your original stays in the library.')
  }
  for(const [index,c] of clips.entries()){
   const k=getKind(c,merged),row=el('div','swap20'),label=typeLabel(c,k),tile=thumb(c,k),cell=el('div','swapBody20'),caption=el('div','slotHead20'),hint=el('small','slotHint20');
   caption.append(el('b','',String(index+1).padStart(2,'0')+'   '+label),el('small','',stamp(c.start)+' – '+stamp(c.start+c.duration)+'  ·  '+dur(c.duration)));
   cell.append(caption);row.append(tile,cell);list.append(row);
   const data=(patch,msg='')=>{hint.textContent=msg;hint.hidden=!msg;row.classList.toggle('bad20',!patch);update(c,patch)};
   if(k==='text'){
    const field=el('textarea');field.value=c.text;field.rows=2;field.maxLength=2000;field.ariaLabel=label;field.dataset.role20=c.role20||'text';
    const sync=()=>{
     const text=field.value.trim();
     if(text===String(c.text||'').trim()){data({});return}
     if(!text){data(null,L('Введите текст.','Enter text.'));return}
     const fitted=S.layout20.refit(c,text,q);
     data(fitted,!fitted?L('Сократите текст или уберите лишние переносы.','Shorten this text or remove extra line breaks.'):
      fitted.fontSize<c.fontSize?L('Размер для этой строки · ','Fitted size · ')+fitted.fontSize+' px':'')
    };
    field.oninput=sync;cell.append(field,hint);sync();continue
   }
   const original=merged.get(c.asset),s=el('select'),fields=el('div','slotFields20'),from=el('input'),offset=el('label'),allow=el('input'),slow=el('label','stretch20');
   s.dataset.replace20=c.id;s.dataset.kind20=k;s.ariaLabel=label+' '+(index+1);
   for(const a of merged.values()){
    if(a.id!==c.asset&&(a.cacheSpeed05||(k==='audio'?!(a.kind==='audio'||a.kind==='video'&&a.hasAudio):!['video','image'].includes(a.kind))))continue;
    s.add(new Option(a.name+(a.kind==='image'?'':'  ·  '+dur(a.duration)),a.id))
   }
   s.value=c.asset;
   from.type='number';from.min=0;from.step=.001;from.value=+((+c.in||0)/1000).toFixed(6);from.ariaLabel=L('Начало в файле, с','Source start, s');
   offset.append(el('small','',L('От','From')),from,el('small','',L('с','s')));fields.append(s,offset);
   importButton(fields,d,'',L('Импортировать в медиатеку и выбрать для этого места','Import and use here'),false,files=>{
    const a=files[0];
    for(const other of list.querySelectorAll('[data-replace20]')){
     const audio=other.dataset.kind20==='audio';
     if((audio?!(a.kind==='audio'||a.kind==='video'&&a.hasAudio):!['image','video'].includes(a.kind))||Array.from(other.options).some(o=>o.value===a.id))continue;
     other.add(new Option(a.name+(a.kind==='image'?'':'  ·  '+dur(a.duration)),a.id))
    }
    merged.set(a.id,a);
    if(Array.from(s.options).some(o=>o.value===a.id)){s.value=a.id;s.onchange()}
    else notice.textContent=L('Файл добавлен в медиатеку, но не подходит для этого типа дорожки.','Added to the media library. This track needs another media type.')
   });
   allow.type='checkbox';slow.append(allow,el('span'));cell.append(fields,hint,slow);
   let timer,edited=false;
   const sync=()=>{
    const a=merged.get(s.value),still=a?.kind==='image';
    slow.hidden=true;
    if(!a){data(null,L('Выберите файл','Choose a source'));return}
    from.disabled=still;from.max=still?0:a.duration/1000;
    const at=still?0:edited?from.valueAsNumber*1000:+c.in||0;
    clearTimeout(timer);
    const preview=still||!Number.isFinite(at)?0:at+Math.min(520,Math.max(0,Math.min(a.duration-at,c.duration*(+c.speed||1))*.36));
    const pic=()=>{if(d.isConnected)showImage(tile,a,preview)};
    if(!edited)pic();else timer=setTimeout(pic,180);
    if(!Number.isFinite(at)||at<0||!still&&at>=a.duration){data(null,L('Укажите начало в пределах файла.','Choose a start within the file.'));return}
    if(a===original&&Math.abs(at-(+c.in||0))<.001){data({});return}
    const available=still?Infinity:a.duration-at;
    const required=ZeroSpeed.sourceAt(c,c.duration)-(+c.in||0),rate=required/c.duration;
    const short=available+.02<required;
    if(short){
     const msg=L('Нужно ','Required ')+dur(required)+L(', доступно ',', available ')+dur(available);
     const speed=available/c.duration;
     if(speed<.25||speed>4){data(null,msg+L('. Выберите более длинный отрывок.','. Choose a longer section.'));return}
     slow.hidden=false;slow.lastChild.textContent=L('Подогнать скорость до ','Fit at ')+(+speed.toFixed(3))+'×';
     if(!allow.checked){data(null,msg);return}
    }
    const speed=still?1:short?available/c.duration:rate;
    const patch={asset:a.id,in:at,speed,preservePitch:short?true:c.preservePitch};
    if(k==='audio')patch.audioOnly05=a.kind==='video';
    if(c.kind&&k!=='audio')patch.kind=a.kind;
    if(Number.isFinite(c.speed05?.voice20)){
     const audio=structuredClone(c.audio05||{});audio.input20={...audio.input20,pitch:c.speed05.voice20};patch.audio05=audio
    }
    // Never play a proxy computed for another source.
    patch.speed05=patch.reverse05=undefined;
    data(patch,c.speed05?.points?.length?L('Для нового источника будет использована средняя скорость ','The new source will use the average speed of ')+(+speed.toFixed(3))+'×':'')
   };
   s.onchange=()=>{edited=true;from.value=0;allow.checked=false;sync()};
   from.oninput=()=>{edited=true;allow.checked=false;sync()};allow.onchange=sync;sync()
  }
  let analysis=null;
  d.addEventListener('close',()=>analysis?.abort(),{once:true});
  async function commit(){
   if(analysis){analysis.abort();notice.textContent=L('Измерение отменено','Measurement cancelled');return}
   if(errors.size||P!==project||d.dataset.importing20)return;
   if(P.clips.length&&!confirm(L('Заменить текущий монтаж? Ctrl+Z вернёт его. Исходники останутся в медиатеке.','Replace this edit? Ctrl+Z brings it back. Media stay in the library.')))return;
   const result=structuredClone(q);delete result.template05;
   result.assets=structuredClone([...merged.values()]);
   for(const c of result.clips)if(edits.has(c.id)){
    const patch=edits.get(c.id);
    for(const [k,v] of Object.entries(patch))if(v===undefined)delete c[k];else c[k]=v
   }
   // A gain derived from another recording is not valid on this source.
   // Remeasure only enabled normalization, once per distinct input span.
   const pending=result.clips.filter(c=>c.audio05?.normalize&&edits.get(c.id)?.asset);
   const misses=[],done=new Map();
   if(pending.length){
    const ctl=analysis=new AbortController();
    list.inert=true;build.lastChild.textContent=L('Отменить','Cancel');
    try{
     for(const [i,c] of pending.entries()){
      const a=merged.get(c.asset),v=c.audio05;
      const target=v.targetLufs??ZeroSettings.values.lufs??-16;
      v.normalize=false;delete v.measuredLufs;delete v.meter20;
      if(c.detach05||!a||!(a.kind==='audio'||a.hasAudio))continue;
      const part=Sound19.source(c),key=JSON.stringify(part);
      notice.textContent=L('Измерение громкости · ','Measuring loudness · ')+(i+1)+' / '+pending.length;
      try{
       if(!done.has(key))done.set(key,await ZeroDSP.measure(part.id,part.offset,part.span,null,ctl.signal));
       if(ctl.signal.aborted||!d.open||P!==project)return;
       Object.assign(v,Sound19.measured(done.get(key),part,target))
      }catch(err){
       if(ctl.signal.aborted||!d.open||P!==project)return;
       misses.push(a.name)
      }
     }
    }finally{analysis=null;list.inert=false;build.lastChild.textContent=L('Собрать монтаж','Build edit')}
    if(misses.length&&!confirm(L('Не удалось измерить громкость. Собрать без нормализации этих фрагментов?','Measurement failed. Build without normalization on these clips?')+'\n'+misses.slice(0,4).join('\n')))return
   }
   change(()=>{P=norm(result);sel=null;pos=0;ZeroSelection.set([])});
   close();seek(0);requestAnimationFrame(()=>tlSetZoom(tlFit(),0,0))
  }
  d.showModal()
 }
 window.ZeroTemplates={shelf,make,instantiate,choose,call,importButton};
 $('fileDrop').append(btn(L('Шаблоны монтажа…','Edit templates…'),()=>shelf()))
})();
