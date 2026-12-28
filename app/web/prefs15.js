'use strict';
window.Preferences15=(()=>{
 const L=tr,E=(tag,txt='',cls='')=>el(tag,cls,txt),B=(name,fn)=>{const b=E('button',name);b.type='button';b.onclick=fn;return b};
 const get=async url=>(await api(url)).json(),post=async(url,data)=>(await api(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})).json();
 const voices={'RU-irina':'Ирина','RU-dmitri':'Дмитрий','RU-denis':'Денис','RU-ruslan':'Руслан','US-lessac':'Lessac','pocket':'Pocket TTS'};
 const voiceList=()=>get('/api/zero/speech15/list');
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 async function fetchModel(id,line,asr){
  line.disabled=true;
  try{
   let job=asr?await post('/api/asr/install',{model:id}):await post('/api/zero/speech15/install',{id});
   while(job?.status==='running'){
    line.textContent=Math.round(100*(job.progress||0))+' %';await wait(700);
    job=asr?await get('/api/asr/job?id='+job.id):(await voiceList()).jobs[id]
   }
   if(job?.status!=='done')throw Error(job?.error||L('Сбой установки','Installation failed'));
   line.textContent=L('Установлено','Installed');return true
  }catch(e){line.disabled=false;line.textContent=L('Повторить','Retry');line.parentNode.append(E('small',e.message));return false}
 }
 async function models(host,asr){
  const info=E('p',asr?L('Whisper · распознавание на компьютере, включая русский язык','Whisper · local multilingual transcription'):L('Голоса работают на компьютере. При первой установке также загружается модуль синтеза.','Local voices. The first install also downloads the speech engine.'));
  host.append(info);
  try{
   const result=asr?await get('/api/asr'):await voiceList();
   const choices=asr?result.models:result.voices;
   for(const item of choices){
    const id=item.id||item.name,row=E('div','','model15'),name=E('div'),ready=item.ready||item.installed;
    const detail=asr?({'tiny':'Быстрая расшифровка','base':'Повседневный монтаж','small':'Детальная расшифровка','medium':'Точная расшифровка','large-v3-turbo':'Расширенная модель'}[id]||'Определение участков речи'):id==='pocket'?L('Английский · голос из образца','English · reference voice'):id.startsWith('RU')?L('Русский · Piper','Russian · Piper'):'English · Piper';
    name.append(E('b',asr?id:voices[id]),E('small',asr?L(detail,id.startsWith('silero')?'Voice activity detector':'Multilingual'):detail));
    const button=B(ready?L('Установлено','Installed'):L('Скачать','Download'),()=>fetchModel(id,button,asr));
    button.disabled=!!ready;
    row.append(name,E('small',Math.ceil(item.size/1e6)+' MB'),button);host.append(row)
   }
   if(asr)host.append(B(L('Создать автосубтитры','Transcribe timeline'),()=>{host.closest('dialog').close();$('extraASR').click()}));
   else host.append(B(L('Озвучить текст','Text to speech'),()=>{host.closest('dialog').close();rcStudio.selectCategory('titles');document.querySelector('#collections04 [data-voice15]')?.click()}))
  }catch(e){info.textContent=e.message}
 }
 async function speech(h){
  const group=E('div','','voice15'),text=E('textarea'),choice=E('select'),file=E('input'),agree=E('input'),reference=E('section'),speed=E('input'),speedOut=E('output','1.00×'),note=E('small'),line=E('div','','vSpeed15');
  text.placeholder=L('Введите текст для озвучивания…','Enter the text to read…');text.value=C()?.text||'';text.rows=5;
  choice.id='voice15';file.type='file';file.accept='audio/*,.wav,.mp3,.m4a,.flac';agree.type='checkbox';
  const consent=E('label');consent.append(agree,E('span',L('Это мой голос или у меня есть разрешение на его использование','I own this voice or have permission to use it')));
  reference.append(E('b',L('Голос из образца · английский','Reference voice · English')),E('small',L('Чистая речь, 2–12 с. Образец остаётся на компьютере.','Clean speech, 2–12 s. The sample stays local.')),file,consent);
  Object.assign(speed,{type:'range',min:.6,max:1.6,step:.05,value:1});
  speed.oninput=()=>speedOut.value=(+speed.value).toFixed(2)+'×';line.append(E('span',L('Скорость','Speed')),speed,speedOut);
  const run=B(L('Озвучить и добавить','Generate and insert'),async()=>{
   const id=choice.value,p=P,seq=p.mainSequenceId,start=snap(pos),source=file.files[0],str=text.value.trim();
   if(!str)return text.focus();
   if(str.length>(id==='pocket'?480:3500)){note.textContent=L('Разделите длинный текст на части','Split longer passages');return}
   if(id==='pocket'&&(!source||!agree.checked||source.size>24*1024*1024)){note.textContent=L('Выберите аудиофайл до 24 МБ и подтвердите разрешение.','Choose a sample up to 24 MB and confirm permission.');return}
   if(run.disabled)return;
   run.disabled=choice.disabled=true;note.textContent=L('Идёт синтез…','Synthesizing…');
   try{
    const header=JSON.stringify({id,text:str,speed:+speed.value,consent:agree.checked})+'\n';
    const res=await api('/api/zero/speech15/render',{method:'POST',body:new Blob(id==='pocket'?[header,source]:[header])});
    const wav=await res.blob();if(p!==P||seq!==P.mainSequenceId)return;
    const name='ZERO · '+voices[id]+' '+Date.now()+'.wav';
    const a=await(await api('/api/import?name='+encodeURIComponent(name),{method:'POST',body:wav})).json();if(p!==P||seq!==P.mainSequenceId)return;
    change(()=>{if(!P.assets.some(o=>o.id===a.id))P.assets.push(a);const c=place(a,null,start);ZeroSelection.set([c.id],c.id)});
    seek(start);tlReveal(start);note.textContent=L('Озвучка добавлена','Voice added');status(note.textContent)
   }catch(e){note.textContent=e.message}finally{run.disabled=choice.disabled=false}
  });
  run.id='speak15';run.disabled=choice.disabled=true;
  const install=B('↓',async()=>{if(await fetchModel(choice.value,install,false))await load()});
  install.hidden=true;
  group.append(E('h3',L('Озвучивание текста','Text to speech')),text,E('b',L('Модель и голос','Model and voice')),choice,reference,line,install,run,note);h.append(group);
  async function load(){
   const {voices:rows}=await voiceList(),last=choice.value;
   choice.replaceChildren(...rows.map(x=>new Option(voices[x.id]+' · '+(x.id.startsWith('RU')?'RU':'EN')+(x.ready?'':' ↓'),x.id)));
   choice.value=last||rows.find(x=>x.ready)?.id||rows[0].id;choice.disabled=false;
   choice.onchange=()=>{
    const r=rows.find(x=>x.id===choice.value);reference.hidden=r.id!=='pocket';run.disabled=!r.ready;
    install.hidden=r.ready;install.disabled=false;install.textContent=L('Установить · ','Install · ')+Math.ceil(r.size/1e6)+' MB';
    note.textContent=r.id==='pocket'?L('До 480 знаков на английском','Up to 480 characters in English'):L('До 3500 знаков','Up to 3500 characters')
   };choice.onchange()
  }
  await load().catch(e=>note.textContent=e.message)
 }
 function keyEditor(h,d){
  const input=E('input'),list=E('div','','keylist15'),notice=E('small');
  input.type='search';input.placeholder=L('Поиск команды','Find command');
  h.append(input,notice,list);let armed=null;
  function paint(){
   list.replaceChildren();
   for(const id of Object.keys(ZeroKeys.bindings())){
    let title=ZeroCmd.info(id).title||id;
    const label=ZeroKeys.shortcut(id)||'—';
    if(!(title+' '+label).toLowerCase().includes(input.value.toLowerCase()))continue;
    const row=E('div'),key=B(label,()=>{armed=id;key.textContent=L('Нажмите клавиши','Press keys');key.focus({preventScroll:true})}),reset=B('↺',()=>commit(id,ZeroKeys.defaults[id]||''));
    key.dataset.bind15=id;
    if(armed===id)key.textContent=L('Нажмите клавиши','Press keys');
    row.append(E('span',title),key,reset);list.append(row)
   }
  }
  function commit(id,code){
   try{ZeroKeys.assign(id,code);notice.textContent=L('Сохранено','Saved')}catch(e){notice.textContent=e.message}armed=null;paint()
  }
  d.addEventListener('keydown',e=>{
   if(!armed||h.hidden||e.target.dataset.bind15!==armed)return;
   e.stopImmediatePropagation();e.preventDefault();
   if(['Control','Shift','Meta','Alt','AltGraph'].includes(e.key))return;
   if(e.code==='Escape'){armed=null;paint();return}
   commit(armed,e.code==='Backspace'?'':ZeroKeys.chord(e))
  },true);
  list.addEventListener('focusout',e=>{
   if(armed&&e.target.dataset.bind15===armed){e.target.textContent=ZeroKeys.shortcut(armed)||'—';armed=null}
  });
  input.oninput=paint;paint()
 }
 function versionPanel(h){
  const repo=E('input'),auto=E('input'),panel=E('div'),label=E('label');
  repo.placeholder='owner/repository';repo.value=localStorage.getItem('zero.repo15')||'';
  auto.type='checkbox';auto.checked=localStorage.getItem('zero.update15')==='1';
  label.append(E('span',L('Проверять при запуске','Check on startup')),auto);
  h.append(E('strong','ZERO Studio · 0.5.0 · '+L('Сборка 20','Build 20')+' · Windows x64'),E('p',L('Укажите репозиторий релизов ZERO на GitHub для проверки обновлений. Загрузка и установка выполняются вручную.','Enter the ZERO GitHub release repository. Download and installation are manual.')),repo,label,
   B(L('Проверить обновления','Check for updates'),()=>{save();checkUpdates(panel)}),panel);
  function save(){localStorage.setItem('zero.repo15',repo.value.trim());localStorage.setItem('zero.update15',auto.checked?'1':'0')}
  repo.onchange=auto.onchange=save
 }
 async function checkUpdates(panel){
  const repo=localStorage.getItem('zero.repo15')||'';
  if(!/^[\w-]+\/[\w.-]+$/.test(repo)){if(panel)panel.textContent=L('Источник обновлений не задан','No release repository');return}
  if(panel)panel.textContent='…';
  try{
   const r=await post('/api/zero/speech15/releases',{repo});
   const tag=String(r.tag),msg=(r.newer?L('Есть обновление · ','New release · '):L('Последний выпуск · ','Latest release · '))+tag;
   if(panel){
    panel.replaceChildren(E('p',msg),B(L('Скопировать ссылку на выпуск','Copy release URL'),()=>navigator.clipboard.writeText('https://github.com/'+repo+'/releases/latest')))
   }else if(r.newer)status(msg)
  }catch(e){if(panel)panel.textContent=e.message}
 }
 function settings(d,h,hw,sys){
  if(!d.open)return;
  const nav=E('nav'),main=E('div','','prefsContent15'),foot=E('div','','prefsFooter15'),panels={};d.classList.add('prefs15');
  const old=[...h.children];h.replaceChildren(nav,main);
  function select(k){
   for(const id in panels){panels[id].hidden=k!==id;nav.querySelector('[data-pref15="'+id+'"]').setAttribute('aria-pressed',k===id)}
   main.scrollTop=0
  }
  for(const [k,name,en,ico] of [
   ['base','Общие','General','time'],['look','Оформление','Appearance','color04'],['keys','Горячие клавиши','Shortcuts','motion04'],['asr','Распознавание','Transcription','audio04'],['voices','Речь','Speech','text'],['devices','Устройства','Devices','audio04'],['auto','Автоматизация','Automation','effects'],['version','Версия','Version','speed05'],['about','О программе','About','main']
  ]){
   const title=L(name,en),b=B(title,()=>select(k));b.prepend(Z15.icon(ico));b.dataset.pref15=k;nav.append(b);
   const panel=panels[k]=E('section');panel.append(E('h3',title));main.append(panel)
  }
  for(const item of old){
   const k=item.querySelector('[data-setting]')?.dataset.setting;
   if(item.matches('button')&&/^(Сохранить|Save)$/.test(item.textContent)){foot.append(item);continue}
   const target=['skin17','theme','accent06','level16','contrast16','warmth16','reduced06','uiScale','safeAreas','grid','rulers'].includes(k)?'look':['autoProxy','autosaveMs'].includes(k)?'auto':['inputId','outputId','camera17'].includes(k)?'devices':'base';
   panels[target].append(item)
  }
  panels.auto.append(E('p',L('Автосохранение ведёт локальный журнал проекта. Совместимые прокси создаются при ошибках воспроизведения.','Autosave writes a local project journal. Compatibility proxies are created after a playback error.')));
  panels.about.append(E('h2','ZERO Studio'),E('p','0.5.0 · '+L('Сборка 20','Build 20')+' · Windows x64'));
  for(const [name,value] of [['CPU',navigator.hardwareConcurrency+' '+L('потоков','threads')],['GPU',hw||'—'],[L('Свободно','Free space'),Math.round(sys.free/1073741824||0)+' GiB'],['Video','FFmpeg'],['Speech','Whisper · Piper · Pocket TTS'],['License','GPL v3']]){
   const row=E('div','','about15');row.append(E('span',name),E('b',value));panels.about.append(row)
  }
  Finish16.swatches(d,panels.look);Studio17.setup(panels.devices,panels.look);keyEditor(panels.keys,d);versionPanel(panels.version);models(panels.asr,true);models(panels.voices,false);
  foot.prepend(E('small',L('Сочетания клавиш сохраняются сразу','Keyboard shortcuts save immediately')));d.append(foot);select('base')
 }
 if(localStorage.getItem('zero.update15')==='1')setTimeout(()=>checkUpdates(null),2600);
 return {settings,speech}
})();
