/* ZERO storyboard library. A working copy stays in the dialog up to commit. */
window.Story20=(()=>{
 'use strict';
 const L=tr,S=redconTemplateStudio,M=S.layout20;
 const shapes={
  title:'M4 7V4h16v3M12 4v16m-4 0h8',sound:'M3 11v2m4-6v10m5-14v18m5-14v10m4-6v2',
  own:'M3 6V4h7l2 2h9v14H3ZM3 10h18',trash:'M3 6h18M5 6l1 15h12l1-15M9 6V3h6v3M10 10v7m4-7v7',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  heart:'M12 21 3 12C-2 4 7 0 12 6C17 0 26 4 21 12Z',
  search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  create:'M12 5v14m-7-7h14',open:'M2 6h7l2 2h10v3H6l-4 9zm0 14h17l3-9',
  close:'M6 6l12 12M6 18 18 6',back:'M20 12H4m7-7-7 7 7 7',play:'M6 4l14 8-14 8Z',
  pause:'M8 5v14m8-14v14',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3 2',
  film:'M3 5h18v14H3zM7 5v14M17 5v14M3 10h4m10 0h4M3 14h4m10 0h4',
  layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
  arrow:'M4 12h16m-7-7 7 7-7 7',up:'M6 15l6-6 6 6',down:'M6 9l6 6 6-6',
  0:'M1 20 9 6l5 9 3-5 6 10ZM17 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  1:'M16 8a4 4 0 1 0-8 0 4 4 0 1 0 8 0M4 21a8 7 0 0 1 16 0',
  2:'M2 6l10-4 10 4-10 5ZM6 8v8q6 6 12 0V8m3-1v10',
  3:'M3 10h5l12-6v16L8 14H3zM7 14l2 7h4l-2-5',
  4:'M4 3v6a3 3 0 0 0 6 0V3M7 3v18M19 3q-5 4-5 11h5V3v18',
  5:'M13 2 4 14h7l-1 8 10-13h-8Z',
  6:'M9 6a3 3 0 1 1 6 0v6a3 3 0 1 1-6 0ZM5 11a7 7 0 1 0 14 0M12 18v3',
  7:'M12 3l2.6 6.5L21 12l-6.4 2.5L12 21l-2.6-6.5L3 12l6.4-2.5zM18 2v4m-2-2h4',
  8:'m3 7 9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10',
  9:'M5 4v16M19 4v16M9 5l8 7-8 7Z'
 };
 function icon(k){
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');
  s.innerHTML='<path d="'+shapes[k]+'"/>';return s
 }
 function b(name,label='',fn,tip=label){
  const x=el('button');x.type='button';if(name!==null)x.append(icon(name));
  if(label)x.append(el('span','',label));x.title=x.ariaLabel=tip;
  if(fn)x.onclick=fn;
  return x
 }
 function select(list,value,title){
  const s=el('select');s.ariaLabel=title;
  for(const [v,t] of list)s.add(new Option(t,v));
  s.value=value;return s
 }
 function cv(width,height){
  const n=el('canvas');n.width=width;n.height=height;return n
 }
 const ratioOf=size=>({'1920x1080':'16:9','1080x1920':'9:16','1080x1080':'1:1','1080x1350':'4:5','1440x1080':'4:3','1920x816':'2.35:1'}[size]);
 const duration=t=>(t/1000).toFixed(1)+L(' с',' s');
 const plans=n=>n+' '+L(n===1?'план':n<5?'плана':'планов',n===1?'shot':'shots');
 const titleOf=e=>e[lang==='en'?'en':'ru'];
 const family=e=>S.families[e.i][lang==='en'?2:1];
 const fxName=id=>{const item=ZeroFX05.rows.find(r=>r.id===id);return item?L(item.title,item.titleEn):''};
 const icons=['grid','heart','own',0,1,2,3,4,5,6,7,8,9];
 const ordered=[0,2,4,6,1,5,7,3].flatMap(j=>[0,3,4,5,6,7,1,2,8,9].map(i=>S.storyboards[i*8+(j+i*3)%8]));
 const saved=new Set();
 try{for(const id of JSON.parse(localStorage.getItem('z-story20')||'[]'))saved.add(id)}catch{}
 let edits=0,starJob=Promise.resolve();
 function persist(){
  edits++;
  const favorites=[...saved];
  try{localStorage.setItem('z-story20',JSON.stringify(favorites))}catch{}
  starJob=starJob.then(()=>ZeroTemplates.call('stars',{favorites})).catch(err=>status(err.message))
 }
 function shelf(initial){
  const prior=document.querySelector('.story20[open]');if(prior){prior.focus();return}
  stop();
  const d=el('dialog','story20'),state={cat:initial==='own'?'own':'grid',ratio:'*',text:'',scroll:0};d.ariaLabel=L('Шаблоны монтажа','Edit templates');
  document.body.append(d);let clean=()=>{},refresh=()=>{},localItems=[],loaded=false,loadError='';
  const revision=edits;
  const close=()=>d.close();
  d.onclose=()=>{clean();d.remove()};
  const exit=()=>b('close','',close,L('Закрыть','Close'));
  const runOther=fn=>{close();fn()};
  function gallery(){
   clean();d.onkeydown=null;d.replaceChildren();d.classList.remove('detail20');
   const head=el('header'),name=el('h2','',L('Шаблоны монтажа','Edit templates')),search=el('label','search20'),q=el('input'),file=el('input');
   q.type='search';q.value=state.text;q.ariaLabel=q.placeholder=L('Найти шаблон','Find a template');
   search.append(icon('search'),q);file.type='file';file.accept='.zip';file.hidden=true;
   file.onchange=async()=>{if(file.files[0]){const pool=[...P.assets];close();try{await ZeroTemplates.instantiate(file.files[0],pool)}catch(err){status(err.message)}}};
   const plus=b('create',L('Свой шаблон','Create'),()=>runOther(ZeroTemplates.make));
   const load=b('open',L('Открыть','Open'),()=>file.click(),L('Открыть шаблон из файла','Open a template file'));
   head.append(icon('layers'),name,search,plus,load,exit(),file);
   const body=el('div','storyBody20'),side=el('nav'),area=el('div','storyArea20'),filters=el('div','storyFilters20'),title=el('strong'),count=el('small'),pills=el('div','aspects20'),grid=el('div','grid20');
   filters.append(title,count,pills);area.append(filters,grid);body.append(side,area);d.append(head,body);
   side.ariaLabel=L('Категории','Categories');
   const entries=new Map(),choices=[];
   for(const id of icons){
    const label=id==='grid'?L('Все шаблоны','All templates'):id==='heart'?L('Избранное','Favorites'):id==='own'?L('Мои шаблоны','My templates'):family({i:id});
    if(id===0)side.append(el('small','',L('Темы','Topics')));
    const btn=b(id,label,()=>{state.cat=id;display()});btn.dataset.family20=id;
    btn.append(el('small'));side.append(btn);entries.set(id,{btn,label})
   }
   for(const key of ['*','16:9','9:16','1:1','4:5']){
    const btn=b(null,key==='*'?L('Все','All'):key,()=>{state.ratio=key;display()});
    if(key!=='*'){const shape=el('i');shape.style.aspectRatio=key.replace(':','/');btn.prepend(shape)}
    btn.dataset.aspect20=key;choices.push(btn);pills.append(btn)
   }
   function counts(){
    for(const [id,{btn}] of entries){
     const n=id==='own'?localItems.filter(ownMatch).length:ordered.filter(e=>(id==='grid'||id==='heart'&&saved.has(e.id)||id===e.i)&&match(e)).length;
     btn.lastChild.textContent=n;btn.setAttribute('aria-pressed',String(id===state.cat))
    }
   }
   function match(e){
    if(state.ratio!=='*'&&ratioOf(S.families[e.i][7])!==state.ratio)return false;
    const text=[e.ru,e.en,...S.families[e.i].slice(3,7),fxName(M.theme(e).join)].join(' ').toLowerCase();
    return state.text.trim().toLowerCase().split(/\s+/).every(q=>text.includes(q))
   }
   const observer=new IntersectionObserver(rows=>{
    for(const row of rows)if(row.isIntersecting){
     const c=row.target;observer.unobserve(c);StoryArt20.draw(c,c.entry20)
    }
   },{root:grid,rootMargin:'260px'});
   clean=()=>observer.disconnect();
   function card(e){
    const f=S.families[e.i],a=el('article'),label=titleOf(e),t=M.theme(e),plan=S.shotPlan(e),frame=el('div','poster20');
    const btn=b(null,'',()=>{state.scroll=grid.scrollTop;edit(e)},label);btn.dataset.story20=e.id;
    const img=cv(480,270);img.entry20=e;observer.observe(img);
    const mark=el('span','mark20',L(f[3],f[4]));mark.dataset.ed=e.j;
    const meta=el('div','cardStats20');meta.append(el('span','',ratioOf(f[7])),el('span','',duration(plan.reduce((a,b)=>a+b,0))));
    frame.append(img,mark,meta);
    const line=el('div','cardName20');line.append(el('b','',family(e)),el('span','',L(...M.names[e.j])));
    const info=el('div','cardInfo20');info.append(icon('film'),el('span','',plans(plan.length)),el('i'),el('span','',fxName(t.join)));
    btn.append(frame,line,info);a.append(btn);
    const fav=b('heart','',()=>{
     if(saved.has(e.id))saved.delete(e.id);else saved.add(e.id);
     persist()
     if(state.cat==='heart'){display();return}update();counts()
    });
    function update(){fav.setAttribute('aria-pressed',String(saved.has(e.id)));fav.title=fav.ariaLabel=(saved.has(e.id)?L('Убрать из избранного','Unfavorite'):L('В избранное','Favorite'))+' · '+label}
    fav.update20=update;update();fav.className='star20';a.append(fav);return a
   }
   function ownRatio(e){
    const exact=ratioOf(e.width+'x'+e.height);if(exact)return exact;
    const div=(a,b)=>b?div(b,a%b):a,factor=div(e.width,e.height);
    return factor?e.width/factor+':'+e.height/factor:'—'
   }
   function ownMatch(e){
    return (state.ratio==='*'||state.ratio===ownRatio(e))&&state.text.trim().toLowerCase().split(/\s+/).every(word=>e.name.toLowerCase().includes(word))
   }
   function ownCard(e){
    const a=el('article'),frame=el('div','poster20 ownPoster20'),meta=el('div','cardStats20');
    const btn=b(null,'',async()=>{
     if(btn.disabled)return;
     btn.disabled=true;
     try{
      const q=await ZeroTemplates.call('open?id='+encodeURIComponent(e.id));
      if(d.open){close();ZeroTemplates.choose(q,[...P.assets])}
     }catch(err){if(d.open)alert(err.message);else status(err.message)}finally{btn.disabled=false}
    },e.name);
    btn.dataset.story20='own-'+e.id;
    if(e.poster){
     const img=el('img');img.alt='';img.loading='lazy';img.onerror=()=>img.remove();
     img.src='/api/zero/still15?id='+encodeURIComponent(e.poster)+'&ms='+Math.round(e.offset||0);frame.append(img)
    }
    meta.append(el('span','',ownRatio(e)),el('span','',duration(e.duration)));
    frame.append(el('span','mark20',e.name),meta);
    const line=el('div','cardName20');line.append(el('b','',e.name));
    const info=el('div','cardInfo20');info.append(icon('layers'),el('span','',L('Мест для замены · ','Slots · ')+e.slots),el('i'),el('span','',new Date(e.date).toLocaleDateString(lang==='en'?'en-US':'ru-RU')));
    btn.append(frame,line,info);
    const remove=b('trash','',async()=>{
     if(!confirm(L('Удалить шаблон «'+e.name+'»? Монтаж и медиа сохранятся.','Delete template “'+e.name+'”? Media and edits are kept.')))return;
     remove.disabled=true;
     try{await ZeroTemplates.call('remove',{id:e.id,confirmed:true});localItems=localItems.filter(v=>v.id!==e.id);if(d.open)display()}
     catch(err){remove.disabled=false;alert(err.message)}
    },L('Удалить шаблон','Delete template'));
    remove.className='star20 remove20';a.append(btn,remove);return a
   }
   function display(){
    observer.disconnect();grid.replaceChildren();grid.scrollTop=0;
    const own=state.cat==='own';
    const rows=own?localItems.filter(ownMatch):ordered.filter(e=>(state.cat==='grid'||state.cat==='heart'&&saved.has(e.id)||state.cat===e.i)&&match(e));
    for(const e of rows)grid.append(own?ownCard(e):card(e));
    if(own&&!localItems.length){
     const note=el('div','empty20');
     note.append(icon('own'),el('strong','',loadError||(!loaded?L('Загрузка…','Loading…'):L('Сохраните монтаж, чтобы использовать его снова','Save an edit to reuse it here'))));
     if(loaded&&!loadError)note.append(b('create',L('Создать свой шаблон','Create a template'),()=>runOther(ZeroTemplates.make)));
     grid.append(note)
    }else if(!rows.length){
     const note=el('div','empty20'),fav=state.cat==='heart'&&!saved.size;
     note.append(icon(fav?'heart':'search'),el('strong','',fav?L('Сохраняйте шаблоны сердечком на обложке','Tap the heart on a cover to save it'):L('Нет совпадений','No matches')),
      b(null,L('Показать все','Show all'),()=>{q.value=state.text='';state.ratio='*';state.cat='grid';display()}));grid.append(note)
    }
    title.textContent=entries.get(state.cat).label;count.textContent=rows.length;
    for(const btn of choices)btn.setAttribute('aria-pressed',String(btn.dataset.aspect20===state.ratio));
    counts()
   }
   refresh=()=>{
    if(!grid.isConnected)return;
    if(state.cat==='own'||state.cat==='heart')display();
    else{
     counts();
     for(const a of grid.children){
      const fav=a.querySelector('.star20');if(fav?.update20)fav.update20()
     }
    }
   };
   q.oninput=()=>{state.text=q.value;display()};display();
   requestAnimationFrame(()=>grid.scrollTop=state.scroll)
  }
  function edit(entry){
   clean();d.replaceChildren();d.classList.add('detail20');
   const f=S.families[entry.i],en=lang==='en',t=M.theme(entry),plan=S.shotPlan(entry);
   const media=P.assets.filter(a=>['video','image'].includes(a.kind)&&!a.cacheSpeed05);
   const available=media.filter(a=>!a.storyArtwork20);
   const next=new Map(),slots=plan.map((v,i)=>{
    const a=available.length?available[i%available.length]:null;
    const from=a?.kind==='video'&&a.duration>=(next.get(a.id)||0)+v?(next.get(a.id)||0):0;
    if(a)next.set(a.id,from+v);
    return {asset:a?.id||'art20',from:from/1000}
   });
   const head=el('header'),back=b('back',L('Шаблоны','Templates'),gallery),label=el('h2','',titleOf(entry)),stats=el('span','stats20');
   head.append(back,label,stats,exit());
   const area=el('div','make20'),left=el('section','view20'),right=el('section','compose20'),foot=el('div','foot20');
   const frame=el('div','viewFrame20'),screen=cv(480,270),transport=el('div','viewBar20'),playButton=b('play','',toggle,L('Смотреть','Play')),seekBar=el('input'),time=el('output'),scene=el('div','scenes20');
   frame.append(screen);seekBar.type='range';seekBar.min=0;seekBar.step=1;seekBar.ariaLabel=L('Позиция в шаблоне','Position in template');transport.append(playButton,seekBar,time);
   const hint=el('small','',L('Предпросмотр без звука. Выберите план, чтобы изменить его источник.','Silent preview. Select a shot to choose a different source.'));
   left.append(frame,transport,scene,hint);
   const err=el('span','warn20'),build=b('arrow',L('Собрать монтаж','Build edit'),commit),cancel=b(null,L('Назад','Back'),gallery);
   build.className='apply20';build.dataset.build20='';err.setAttribute('role','status');foot.append(err,cancel,build);
   area.append(left,right);d.append(head,area,foot);
   let q,opts,busy=false,elapsed=0,durationMs=0,running=false,started=0,raf=0,dirty=true,selected=0,active=true;
   let stage='',viewTimer=0;
   const images=new Map(),sourceWindows=new Map(),textImages=new Map(),buffers=new Map(),waiting=new Map(),jobs=new AbortController();
   function drop(key){
    const m=sourceWindows.get(key);if(!m)return;
    if(m.tagName==='VIDEO'){m.pause();m.removeAttribute('src');m.load()}m.onerror=m.onseeked=m.onloadeddata=null;sourceWindows.delete(key)
   }
   clean=()=>{active=false;jobs.abort();clearTimeout(viewTimer);cancelAnimationFrame(raf);for(const k of sourceWindows.keys())drop(k);for(const im of textImages.values())im.close();images.clear();buffers.clear();textImages.clear()};
   function field(parent,name,input){
    const box=el('label','field20');box.append(el('span','',name),input);parent.append(box);input.ariaLabel=name;return input
   }
   function text(label,value,id,max){
    const x=el('input');x.value=value;x.type='text';x.maxLength=max;x.dataset.text20=id;
    x.oninput=()=>{pause();elapsed=Math.min(elapsed,Math.min(690,durationMs*.3));queue()};return field(right,label,x)
   }
   function section(title){const heading=el('strong','section20',title);right.append(heading);return heading}
   const size=select(['1920x1080','1080x1920','1080x1080','1080x1350','1440x1080','1920x816'].map(s=>[s,ratioOf(s)+'   ·   '+s.replace('x',' × ')]),f[7],L('Формат','Format'));
   size.dataset.ratio20='';size.onchange=()=>{stage='';queue()};field(right,L('Формат','Format'),size);
   section(L('Титры','Titles'));
   const title=text(L('Заголовок','Headline'),L(f[3],f[4]),'title',110),sub=text(L('Подпись','Subtitle'),L(f[5],f[6]),'sub',96),kicker=text(L('Рубрика','Label'),family(entry),'kicker',44);
   const accent=el('input');accent.type='color';accent.value=t.accent;accent.oninput=()=>queue();field(right,L('Акцент','Accent colour'),accent);
   section(L('Оформление','Styling'));
   function toggleBox(label,v,id){
    const row=el('label','check20'),x=el('input');x.type='checkbox';x.checked=true;x.dataset.option20=id;
    x.onchange=()=>{if(id==='transitions'&&x.checked&&q?.markers[1]){pause();elapsed=q.markers[1].t}queue()};
    row.append(x,el('span','',label),el('small','',v));right.append(row);return x
   }
   const trans=toggleBox(L('Переходы','Transitions'),fxName(t.join),'transitions');
   const grade=toggleBox(L('Фильтр','Filter'),ZeroGrade.label20(t.look),'grade');
   const strength=el('input'),sg=el('output');strength.type='range';strength.min=0;strength.max=100;strength.value=76;
   const strengthRow=el('div','mixLook20');strengthRow.append(strength,sg);strength.ariaLabel=L('Интенсивность фильтра','Filter strength');right.append(strengthRow);
   strength.oninput=()=>{sg.textContent=strength.value+'%';queue()};sg.textContent='76%';
   const effect=t.effect?toggleBox(L('Эффект','Effect'),fxName(t.effect),'effect'):null;
   const anim=toggleBox(L('Анимация титров','Title animation'),L(...ZeroText05.anima.find(a=>a[0]===t.entry).slice(1)),'animate');
   const audio=select([['',L('Оставить звук клипов','Keep clip audio')],...P.assets.filter(a=>a.kind==='audio').map(a=>[a.id,a.name])],'',L('Фоновая дорожка','Music bed'));audio.onchange=()=>queue();
   field(right,L('Фоновый звук','Music bed'),audio);
   const mediaTitle=section(L('Планы','Shots')),rows=el('div','shots20');right.append(rows);
   const sources=[['art20',L('Иллюстрация темы','Theme artwork')],['-',L('Только фон','Solid background')],...media.map(a=>[a.id,a.name])];
   const chosen=el('small','chosen20');mediaTitle.append(chosen);
   const imports=el('div','importBox20');
   head.insertBefore(imports,head.lastChild);
   ZeroTemplates.importButton(imports,d,L('Добавить медиа','Add media'),L('Импортировать в медиатеку. Видео и фото заполнят планы с выбранного места. Аудио станет фоном.','Import to the media library. Fill shots from the selected one, or add background audio.'),true,files=>{
    const start=selected;
    let n=start,score=false;
    for(const a of files){
     if(a.kind==='audio'){
      if(!Array.from(audio.options).some(o=>o.value===a.id))audio.add(new Option(a.name,a.id));
      if(!score){audio.value=a.id;score=true}
     }else if(a.kind==='video'||a.kind==='image'){
      if(!media.some(k=>k.id===a.id)){media.push(a);sources.push([a.id,a.name])}
      if(n<slots.length)slots[n++]={asset:a.id,from:0}
     }
    }
    inputRows();queue(true);
    if(n>start)setShot(start,true);
    err.textContent=L('В медиатеке · ','Imported · ')+files.length+(n>start?L('   •   Заменено планов · ','   •   Shots replaced · ')+(n-start):'')
   },pause);
   function setShot(i,focus){
    selected=i;pause();
    const start=q?.markers[i]?.t||0,end=q?.markers[i+1]?.t??durationMs;
    elapsed=start+Math.min(720,(end-start)*.48);dirty=true;
    if(focus)rows.children[i]?.scrollIntoView({block:'nearest',behavior:'smooth'});
    drawNow()
   }
   function inputRows(){
    rows.replaceChildren();scene.replaceChildren();
    slots.forEach((s,i)=>{
     const r=el('div','shot20'),num=b(null,String(i+1).padStart(2,'0'),()=>setShot(i,false));
     const sel=select(sources,s.asset,L('Источник плана ','Source for shot ')+(i+1)),from=el('input');
     sel.dataset.shot20=i;from.type='number';from.step='.1';from.min='0';from.value=s.from;from.dataset.from20=i;
     from.title=from.ariaLabel=L('Начало в исходнике, секунды','Source in, seconds');
     sel.title=sel.selectedOptions[0]?.text||'';
     function move(j){[slots[i],slots[j]]=[slots[j],slots[i]];inputRows();queue(true);setShot(j,false)}
     const up=b('up','',()=>move(i-1),L('Сдвинуть вверх','Move up')),down=b('down','',()=>move(i+1),L('Сдвинуть вниз','Move down'));
     up.disabled=!i;down.disabled=i===slots.length-1;
     sel.onchange=()=>{s.asset=sel.value;s.from=0;inputRows();queue(true);setShot(i,false);rows.children[i]?.querySelector('select')?.focus()};
     from.onchange=()=>{s.from=Math.max(0,+from.value||0);queue(true);setShot(i,false)};
     r.append(num,sel,from,up,down,el('small'));rows.append(r);
     const shot=b(null,'',()=>setShot(i,true),L('План ','Shot ')+(i+1));shot.append(el('b','',String(i+1).padStart(2,'0')),el('small'));scene.append(shot)
    })
   }
   function prepare(){
    const illustration=[],W=+size.value.split('x')[0],H=+size.value.split('x')[1];
    opts={en,title:title.value.trim(),sub:sub.value.trim(),kicker:kicker.value.trim(),size:size.value,score:audio.value,accent:accent.value,transitions:trans.checked,grade:grade.checked,strength:+strength.value,fx:!!effect?.checked,animate:anim.checked,
     slots:slots.map((slot,i)=>{
      if(!['-','art20'].includes(slot.asset))return slot.asset;
      const id='story-art-'+i;
      illustration.push({id,kind:'image',width:W,height:H});return id
     }),from:slots.map(s=>s.from)};
    const pool={assets:[...media,...P.assets.filter(a=>a.id===audio.value),...illustration],fps:P.fps,fpsNum:P.fpsNum,fpsDen:P.fpsDen};
    return S.makeStory(entry,opts,pool)
   }
   function queue(now=false){
    clearTimeout(viewTimer);
    build.disabled=true;
    if(now===true)refreshDraft();else viewTimer=setTimeout(refreshDraft,85)
   }
   function refreshDraft(){
    try{
     q=prepare();
     durationMs=Math.max(...q.clips.map(c=>c.start+c.duration));elapsed=Math.min(elapsed,durationMs);seekBar.max=durationMs;
     stats.textContent=plans(plan.length)+'  ·  '+duration(durationMs);
     strength.disabled=!grade.checked;sg.textContent=grade.checked?strength.value+'%':'—';
     if(!stage){
      const scale=Math.min(620/q.width,440/q.height);
      screen.width=Math.round(q.width*scale);screen.height=Math.round(q.height*scale);
      buffers.clear();images.clear();stage=size.value
     }
     slots.forEach((s,i)=>{
      const row=rows.children[i],input=row.querySelector('input'),a=media.find(v=>v.id===s.asset);
      const start=q.markers[i].t,length=(q.markers[i+1]?.t??durationMs)-start;
      input.disabled=a?.kind!=='video';input.max=Math.max(0,(a?.duration-length)/1000);
      const c=q.clips.find(c=>c.track==='tm-v'&&c.start===start);
      if(c){s.from=c.in/1000;input.value=+s.from.toFixed(3)}
      row.lastChild.textContent=duration(length)+(a?.kind==='video'?L('   ·   от ','   ·   from ')+s.from.toFixed(2)+L(' с',' s'):'');
      const elem=scene.children[i];elem.lastChild.textContent=duration(length);elem.style.flexGrow=length/durationMs*10
     });
     const keySet=new Set();
     for(const c of q.clips.filter(c=>c.kind==='text')){
      const key=JSON.stringify([q.width,q.height,c.text,c.fontFamily,c.fontSize,c.color,c.text05]);c.sheet20=key;keySet.add(key);
      if(!textImages.has(key)&&!waiting.has(key)){
       const payload={clip:{...c,sheet20:undefined,text05:{...c.text05,entry:'none',exit:'none'}},width:q.width,height:q.height,count:1,first:0,preview:1};
       waiting.set(key,fetch('/api/zero/text/sheet',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:jobs.signal})
        .then(res=>{if(!res.ok)throw Error(L('Ошибка титра','Title render failed'));return res.blob()}).then(createImageBitmap.bind(window)).then(im=>{
         if(!active||!q?.clips.some(c=>c.sheet20===key))im.close();else{textImages.set(key,im);dirty=true}
        }).catch(e=>{if(active)err.textContent=e.message}).finally(()=>waiting.delete(key)))
      }
     }
     for(const [k,im] of textImages)if(!keySet.has(k)){im.close();textImages.delete(k)}
     chosen.textContent=plans(slots.length);
     build.disabled=busy;err.textContent=P.clips.length?L('Замена монтажа потребует подтверждения','You’ll confirm before replacing the edit'):'';
     dirty=true;drawNow()
    }catch(ex){q=null;err.textContent=ex.message;build.disabled=true;pause()}
   }
   function pause(){
    running=false;
    for(const m of sourceWindows.values())if(m.tagName==='VIDEO')m.pause();
    playButton.replaceChildren(icon('play'));playButton.title=playButton.ariaLabel=L('Смотреть','Play')
   }
   function toggle(){
    if(!q)return;
    if(running){pause();return}
    if(elapsed>=durationMs-2)elapsed=0;
    running=true;started=performance.now()-elapsed;playButton.replaceChildren(icon('pause'));playButton.title=playButton.ariaLabel=L('Пауза','Pause');dirty=true
   }
   seekBar.oninput=()=>{pause();elapsed=+seekBar.value;dirty=true;drawNow()};
   function art(n,w,h){
    const result=cv(w,h);
    if(slots[n].asset==='-'){const x=result.getContext('2d');x.fillStyle=q.background;x.fillRect(0,0,w,h);return result}
    return StoryArt20.draw(result,entry,n)
   }
   function source(c,i,wall){
    const id=c.asset;
    if(id.startsWith('story-art-')){
     const key=slots[i].asset+i;
     if(!images.has(key))images.set(key,art(i,screen.width,screen.height));return images.get(key)
    }
    const a=media.find(z=>z.id===id);if(!a)return;
    const video=a.kind==='video',key=i+':'+id;
    if(!sourceWindows.has(key)){
     const m=el(video?'video':'img');
     if(video){m.muted=true;m.playsInline=true;m.preload='auto'}
     m.onloadeddata=m.onload=m.onseeked=()=>dirty=true;
     let proxy=video&&a.proxy06&&P.proxy05!=='never';
     m.onerror=()=>{if(video&&!proxy&&P.proxy05!=='never'){proxy=true;m.src='/api/studio/play/'+encodeURIComponent(id)}else if(active)err.textContent=L('Предпросмотр недоступен для ','Preview unavailable for ')+a.name};
     m.src=(proxy?'/api/studio/play/':'/media/')+encodeURIComponent(id);
     sourceWindows.set(key,m);
     if(sourceWindows.size>4)drop(sourceWindows.keys().next().value)
    }
    const m=sourceWindows.get(key);
    if(!video)return m.naturalWidth?m:null;
    const at=(c.in+clamp(wall,0,Math.max(0,c.duration-1000/q.fps)))/1000;
    if(m.readyState>=1&&!m.seeking&&Math.abs(m.currentTime-at)>(running?.105:.014))m.currentTime=at;
    if(running&&wall>=0&&wall<c.duration&&m.readyState>=2){if(m.paused)void m.play().catch(()=>{})}
    else if(!m.paused)m.pause();
    return m.readyState>=2?m:null
   }
   function picture(c,i){
    const w=screen.width,h=screen.height;
    if(!buffers.has(i))buffers.set(i,cv(w,h));
    const dest=buffers.get(i),g=dest.getContext('2d',{willReadFrequently:true}),m=source(c,i,elapsed-c.start);
    if(!m)return dest;
    const sw=m.videoWidth||m.naturalWidth||m.width,sh=m.videoHeight||m.naturalHeight||m.height,s=Math.min(w/sw,h/sh);
    g.fillStyle=q.background;g.fillRect(0,0,w,h);g.drawImage(m,(w-sw*s)/2,(h-sh*s)/2,sw*s,sh*s);
    if(c.color05){const out=RedconColor04.frame(dest,c,w,h);if(out!==dest)g.drawImage(out,0,0,w,h)}
    if(c.fx05){const out=ZeroFX05.frame(dest,c,w,h,Math.max(0,elapsed-c.start)/1000);if(out!==dest)g.drawImage(out,0,0,w,h)}
    return dest
   }
   function drawText(g,c){
    const im=textImages.get(c.sheet20);if(!im)return;
    const width=screen.width,height=screen.height,ratio=width/q.width/Math.min(1,1080/q.height,1920/q.width);
    const w=im.width*ratio,h=im.height*ratio,ms=elapsed-c.start,span=Math.min(c.duration*.5,c.text05.animMs);
    const v=clamp(Math.min(ms,c.duration-ms)/span,0,1),a=(1-v)**2*(1+2*v),anim=ms<span?c.text05.entry:c.text05.exit;
    g.save();g.translate((.5+c.x)*width,(.5+c.y)*height);
    if(v<1&&anim!=='none'){
     if(['fade','lift19','focus19'].includes(anim))g.globalAlpha=anim==='fade'?v:1-a;
     if(anim==='focus19')g.filter='blur('+a*3+'px)';
     if(anim==='lift19')g.translate(0,h*.35*a);
     if(anim==='zoom'||anim==='spring19'){const u=1-v,s=anim==='zoom'?.45+.55*v:1-.68*u**3+.85*u*u*v;g.scale(s,s);if(anim==='spring19')g.globalAlpha=Math.min(1,v*4)}
     if(['iris19','scan19','type'].includes(anim)){const f=anim==='type'?v:1-a;g.beginPath();g.rect(anim==='iris19'?-w*f/2:-w/2,-h/2,w*f,h);g.clip()}
    }
    g.drawImage(im,-w/2,-h/2,w,h);g.restore()
   }
   function drawNow(){
    if(!q||!active)return;
    dirty=false;const w=screen.width,h=screen.height,g=screen.getContext('2d');
    const shots=q.clips.filter(c=>c.track==='tm-v');
    selected=Math.max(0,q.markers.findLastIndex(m=>m.t<=elapsed));
    const edge=shots.findIndex(c=>c.join&&Math.abs(elapsed-c.start)<=c.join.duration/2);
    const inUse=edge>0?[edge-1,edge]:[selected];
    for(const [key,m] of sourceWindows)if(m.tagName==='VIDEO'&&!inUse.includes(+key.split(':')[0])&&!m.paused)m.pause();
    g.fillStyle=q.background;g.fillRect(0,0,w,h);
    if(edge>0){
     const right=shots[edge],p=clamp(.5+(elapsed-right.start)/right.join.duration,0,1);
     RedconStudioJoins.preview(g,picture(shots[edge-1],edge-1),picture(right,edge),p,right.join.kind,w,h)
    }else g.drawImage(picture(shots[selected],selected),0,0,w,h);
    if(shots[selected+1]&&running&&shots[selected+1].start-elapsed<640&&edge<0)source(shots[selected+1],selected+1,-1);
    for(const c of q.clips)if(c.kind==='text'&&elapsed>=c.start&&elapsed<c.start+c.duration)drawText(g,c);
    seekBar.value=elapsed;time.textContent=duration(elapsed)+' / '+duration(durationMs);
    for(let i=0;i<rows.children.length;i++){
     rows.children[i].classList.toggle('now20',i===selected);scene.children[i].setAttribute('aria-pressed',String(i===selected))
    }
   }
   let last=0;
   function loop(now){
    if(!active)return;
    raf=requestAnimationFrame(loop);
    if(!q||!dirty&&(!running||now-last<32))return;
    if(running){elapsed=Math.min(durationMs,now-started);if(elapsed>=durationMs)pause()}
    last=now;
    try{drawNow()}catch(e){pause();err.textContent=e.message;dirty=false}
   }
   async function commit(){
    if(!q||busy||build.disabled||d.dataset.importing20)return;
    pause();
    const project=P;
    if(P.clips.length&&!confirm(L('Заменить текущий монтаж? Исходники останутся в медиатеке. Ctrl+Z вернёт предыдущий монтаж.','Replace this edit? All media will remain available. Undo with Ctrl+Z.')))return;
    busy=build.disabled=true;area.inert=head.inert=cancel.disabled=true;
    try{
     const assets=[...P.assets],ids=[...opts.slots];
     for(let i=0;i<ids.length;i++){
      if(!ids[i].startsWith('story-art-'))continue;
      err.textContent=L('Готовлю иллюстрацию ','Preparing artwork ')+(i+1)+' / '+ids.length;
      const png=await new Promise(ok=>art(i,q.width,q.height).toBlob(ok,'image/png'));
      if(!png||!active)return;
      const name='ZERO · '+titleOf(entry).replace('/','—')+' '+(i+1)+'.png';
      const a=await(await api('/api/import?name='+encodeURIComponent(name),{method:'POST',body:png,signal:jobs.signal})).json();
      if(!a.id)throw Error(L('Не удалось добавить иллюстрацию','Artwork import failed'));
      ids[i]=a.id;if(!assets.some(v=>v.id===a.id))assets.push({...a,storyArtwork20:true})
     }
     if(!active||P!==project)return;
     const result=S.makeStory(entry,{...opts,slots:ids},{...P,assets});
     change(()=>{P=norm(result);sel=null;pos=0;ZeroSelection.set([])});
     close();seek(0);requestAnimationFrame(()=>tlSetZoom(tlFit(),0,0))
    }catch(e){if(active)err.textContent=e.message}
    finally{busy=build.disabled=false;area.inert=head.inert=cancel.disabled=false}
   }
   d.onkeydown=e=>{
    if(e.code==='Space'&&!e.target.matches('input[type=text],input[type=search],input[type=number],textarea,select,button')){e.preventDefault();e.stopPropagation();if(!e.repeat)toggle()}
   };
   inputRows();elapsed=Math.min(720,plan[0]*.68);queue(true);raf=requestAnimationFrame(loop)
  }
  gallery();d.showModal();
  starJob.then(()=>ZeroTemplates.call('list')).then(data=>{
   if(!d.open)return;
   localItems=data.items;
   if(edits===revision){
    saved.clear();for(const id of data.favorites)saved.add(id)
   }
  }).catch(err=>{loadError=err.message;status(err.message)}).finally(()=>{loaded=true;if(d.open)refresh()})
 }
 return {shelf,b,icon}
})();
