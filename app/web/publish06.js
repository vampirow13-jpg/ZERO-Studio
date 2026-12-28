'use strict';
window.ZeroPublish=job=>{
 const d=el('dialog','integrate06'),head=el('div','dialogHead'),body=el('div','dialogBody');
 head.append(el('h2','','Публикация MP4'),btn('×',()=>d.close()));
 let busy=false,creator=null,cancelled=false;
 const stop=btn('Остановить',async()=>{
  if(!busy)return;cancelled=true;stop.disabled=true;
  try{await zeroDesktop.cancelPublish07()}catch(e){status.textContent=e.message;stop.disabled=false}
 });
 d.addEventListener('cancel',e=>{if(busy){e.preventDefault();stop.click()}});
 const field=(name,type='text',opts=[])=>{
  const l=el('label','',name),i=el(type==='select'?'select':type==='textarea'?'textarea':'input');
  if(i.tagName==='INPUT')i.type=type;
  for(const [v,n] of opts)i.add(new Option(n,v));i.autocomplete='off';
  if(type==='checkbox')l.prepend(i);else l.append(i);body.append(l);return i
 };
 const preview=el('video');
 if(job.url&&/^\/export\/[^/]+$/.test(job.url)){
  preview.src=job.url;preview.preload='metadata';preview.controls=true;preview.muted=true;
  preview.style.cssText='width:100%;max-height:23vh;flex:0 0 auto;background:#090b0d;border-radius:7px';
  body.append(preview)
 }
 const platform=field('Платформа','select',[['youtube','YouTube'],['tiktok','TikTok']]),note=el('small');
 body.append(note);
 const client=field('OAuth · Client ID / Client Key'),secret=field('OAuth · Client Secret','password'),title=field('Название'),description=field('Описание','textarea'),privacy=field('Доступ','select'),tags=field('Теги через запятую'),date=field('Расписание · местное время','datetime-local'),cover=field('Обложка · JPG / PNG до 2 МиБ','file'),status=el('p');
 const fields={comment:field(' Разрешить комментарии','checkbox'),duet:field(' Разрешить дуэты','checkbox'),stitch:field(' Разрешить сшивание','checkbox'),own:field(' Продвигаю свой бренд','checkbox'),ai:field(' Видео создано с помощью ИИ','checkbox'),music:field(' Публикуя ролик, принимаю правила использования музыки TikTok','checkbox')};
 status.setAttribute('role','status');cover.accept='image/png,image/jpeg';title.value=(job.filename||job.name).replace(/\.mp4$/i,'');
 const refresh=()=>{
  const tik=platform.value==='tiktok';
  for(const f of body.querySelectorAll('input,select,textarea'))f.disabled=busy;
  for(const f of [client,secret])f.parentNode.hidden=!!creator;
  for(const f of [tags,date,cover])f.parentNode.hidden=tik;
  for(const [k,f] of Object.entries(fields)){
   f.parentNode.hidden=!creator;f.disabled=busy||!creator||creator.allowed[k]===false
  }
  note.textContent=creator?'TikTok · '+creator.who+' · Только приватная публикация. Платное партнёрство недоступно для этого режима.':tik?'Для TikTok Desktop нужны video.publish и http://127.0.0.1:*/callback/. До аудита действуют ограничения аккаунтов.':'OAuth Desktop для YouTube Data API. Действуют квоты. Без проверки Google видео может остаться приватным. Расписание требует приватного доступа.';
  privacy.parentNode.hidden=tik&&!creator;
  go.textContent=tik?(creator?'Проверить и подтвердить отправку':'Войти и проверить аккаунт TikTok'):'Войти в браузере и проверить отправку';
  go.disabled=busy;stop.hidden=!busy;stop.disabled=false;head.querySelector('button').disabled=busy
 };
 const reset=()=>{
  creator=null;secret.value=client.value='';status.textContent='';
  for(const f of Object.values(fields))f.checked=false;
  privacy.replaceChildren();
  const options=platform.value==='tiktok'?[['','Выберите доступ'],['SELF_ONLY','Только я']]:[['private','Приватное'],['unlisted','По ссылке'],['public','Открытое']];
  for(const [v,n] of options)privacy.add(new Option(n,v));
  refresh()
 };
 platform.onchange=()=>{if(creator)zeroDesktop.cancelPublish07().catch(()=>{});reset()};
 const go=btn('Продолжить',async()=>{
  if(busy)return;
  const tik=platform.value==='tiktok';
  if(creator&&(!privacy.value||!fields.music.checked)){
   status.textContent='Укажите доступ и подтвердите правила использования музыки.';return
  }
  busy=true;cancelled=false;preview.pause();refresh();status.textContent=creator?'Ожидание подтверждения…':'Ожидание входа в браузере…';
  try{
   if(tik&&!creator){
    const data=await zeroDesktop.creator08(job.id,client.value,secret.value);
    if(typeof data==='string'){status.textContent=data;return}
    creator=data;secret.value='';status.textContent='Аккаунт подключён на 5 минут. Выберите доступ и проверьте настройки.';return
   }
   const q={platform:platform.value,title:title.value,description:description.value,privacy:privacy.value};
   if(tik){
    q.session=creator.session;
    for(const [k,f] of Object.entries(fields))q[k]=f.checked
   }else{
    Object.assign(q,{client:client.value,secret:secret.value,tags:tags.value,date:date.value});
    const f=cover.files[0];if(f){if(f.size>2097152||!['image/jpeg','image/png'].includes(f.type))throw Error('Проверьте формат и размер обложки');q.thumb=new Uint8Array(await f.arrayBuffer())}
   }
   if(cancelled){status.textContent='Отменено';return}
   const message=await zeroDesktop.publish06(job.id,q);
   if(tik&&message!=='Отменено')reset();
   status.textContent=message
  }catch(e){if(tik&&creator){await zeroDesktop.cancelPublish07().catch(()=>{});reset()}status.textContent=e.message+' · Локальный файл сохранён.'}
  finally{busy=false;refresh();status.scrollIntoView({block:'nearest'})}
 });
 body.append(el('small','','Используйте своё OAuth-приложение. Пароль от аккаунта вводится только на сайте платформы. Параметры входа не сохраняются.'),go,stop,status);
 d.append(head,body);d.onclose=()=>{preview.pause();preview.removeAttribute('src');preview.load();if(creator||busy)zeroDesktop.cancelPublish07().catch(()=>{});secret.value='';d.remove()};reset();document.body.append(d);d.showModal()
};
