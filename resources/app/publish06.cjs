'use strict';
// OAuth stays in the system browser. Tokens and upload URLs live only in memory.
const http=require('node:http'),crypto=require('node:crypto'),fs=require('node:fs/promises');
const {AsyncLocalStorage}=require('node:async_hooks');
const current=new AsyncLocalStorage();
const yt='https://www.googleapis.com/upload/youtube/v3/',tt='https://open.tiktokapis.com/v2/';
const params=o=>new URLSearchParams(o).toString();
async function send(url,options={}){
 const outside=current.getStore(),timeout=AbortSignal.timeout(120000);
 return fetch(url,{...options,redirect:'manual',signal:outside?AbortSignal.any([outside,timeout]):timeout})
}
async function json(r){
 if(!r.ok)throw Error('HTTP '+r.status+' · проверьте права приложения, квоту и настройки доступа');
 const body=await r.json();if(body.error?.code&&body.error.code!=='ok')throw Error('TikTok · '+body.error.code);
 return body
}
function authorize(shell,tik,id,secret){
 const signal=current.getStore();signal?.throwIfAborted();
 const state=crypto.randomBytes(32).toString('hex'),verifier=crypto.randomBytes(48).toString('hex');
 const challenge=crypto.createHash('sha256').update(verifier).digest(tik?'hex':'base64url');
 return new Promise((resolve,reject)=>{
  const server=http.createServer(async(req,res)=>{
   let url;try{url=new URL(req.url,'http://127.0.0.1')}catch{res.writeHead(400);res.end();return}
   if(url.pathname!=='/callback/'||url.searchParams.get('state')!==state||req.method!=='GET'){res.writeHead(400);res.end();return}
   res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end('Вернитесь в ZERO. Это окно можно закрыть.');
   close();
   try{
    const code=url.searchParams.get('code');if(!code)throw Error('Авторизация отменена');
    const body=params({[tik?'client_key':'client_id']:id,...(secret?{client_secret:secret}:{}),grant_type:'authorization_code',code,redirect_uri:redirect,code_verifier:verifier});
    const result=await current.run(signal,async()=>json(await send(tik?tt+'oauth/token/':'https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body})));
    if(!result.access_token)throw Error('Не получен токен');
    resolve(result.access_token)
   }catch(e){reject(e)}
  });
  let redirect;
  const abort=()=>{close();reject(Error('Вход отменён'))};
  const close=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);server.close()};
  signal?.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(()=>{close();reject(Error('Истекло время авторизации'))},180000);
  server.on('error',()=>{clearTimeout(timer);reject(Error('Не удалось открыть локальный порт авторизации'))});
  server.listen(0,'127.0.0.1',()=>{
   if(signal?.aborted){server.close();return}
   redirect='http://127.0.0.1:'+server.address().port+'/callback/';
   const auth=tik?'https://www.tiktok.com/v2/auth/authorize/?':'https://accounts.google.com/o/oauth2/v2/auth?';
   shell.openExternal(auth+params({[tik?'client_key':'client_id']:id,response_type:'code',redirect_uri:redirect,scope:tik?'video.publish':'https://www.googleapis.com/auth/youtube.upload',state,code_challenge:challenge,code_challenge_method:'S256'})).catch(()=>{close();reject(Error('Не удалось открыть браузер'))})
  })
 })
}
async function upload(src,url,size,tik,authorization){
 const u=new URL(url);if(u.username||u.password||u.port||u.protocol!=='https:'||!(tik?/(^|\.)tiktok(apis)?\.com$/:/(^|\.)googleapis\.com$/).test(u.hostname))throw Error('Неверный адрес загрузки');
 const f=await fs.open(src,'r'),step=8*1024*1024;
 try{
  let offset=0,retries=0,attempts=0;
  while(offset<size){
   const n=tik&&size-offset<2*step?size-offset:Math.min(size-offset,step);
   const bytes=Buffer.alloc(n);if((await f.read(bytes,0,n,offset)).bytesRead!==n)throw Error('Не удалось прочитать экспорт');
   const put=(range,body)=>send(url,{method:'PUT',headers:{...(!tik&&authorization?{Authorization:authorization}:{}),'Content-Type':'video/mp4','Content-Range':'bytes '+range+'/'+size},body});
   let r;
   try{r=await put(offset+'-'+(offset+n-1),bytes)}catch{r=null}
   while(!tik&&(!r||r.status>=500||r.status===429||r.status===408)){
    current.getStore()?.throwIfAborted();
    if(++retries>4||++attempts>12)throw Error('Сеть недоступна. Экспорт остаётся на диске.');
    const seconds=Number(r?.headers.get('retry-after'));
    await require('node:timers/promises').setTimeout(Math.max(500*2**retries,Math.min(30000,1000*seconds||0)),null,{signal:current.getStore()});
    try{r=await put('*',Buffer.alloc(0))}catch{r=null}
   }
   if(!r)throw Error('Сеть недоступна');
   if(!tik&&r.status===308){
    const range=r.headers.get('range'),next=range?Number(/^bytes=0-(\d+)$/i.exec(range)?.[1])+1:0;
    if(!Number.isInteger(next)||next<0||next>=size||next>offset+n||next<=offset&&(++retries>4||++attempts>12))throw Error('Не удалось продолжить загрузку');
    if(next>offset)retries=0;offset=next;continue
   }
   if(!r.ok)throw Error('Ошибка загрузки HTTP '+r.status);
   if(tik&&r.status!==(offset+n===size?201:206))throw Error('TikTok не подтвердил получение части файла. Проверьте аккаунт перед повтором.');
   if(!tik){const result=await json(r);if(!result?.id)throw Error('YouTube не подтвердил загрузку. Проверьте канал перед повтором.');return result}
   offset+=n
  }
 }finally{await f.close()}
}
function setup({bind,job,shell,dialog}){
 const running=new Map(),creators=new Map();
 function forget(w){
  const c=creators.get(w);if(c){clearTimeout(c.timer);creators.delete(w);w?.off?.('closed',c.close)}
 }
 bind('zero:cancelPublish07',w=>{running.get(w)?.abort();forget(w)});
 function action(name,fn){
  bind(name,async(w,...args)=>{
   if(running.has(w))throw Error('Отправка уже выполняется');
   const controller=new AbortController(),stop=()=>controller.abort();
   running.set(w,controller);w?.once?.('closed',stop);
   try{return await current.run(controller.signal,()=>fn(w,...args))}
   catch(e){if(controller.signal.aborted)return 'Остановка запрошена · файл сохранён. Если данные уже переданы, проверьте аккаунт.';throw e}
   finally{running.delete(w);w?.off?.('closed',stop)}
  })
 }
 const tiktok=(token,endpoint,data)=>send(tt+'post/publish/'+endpoint+'/',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data)}).then(json);
 action('zero:creator08',async(w,id,client,secret)=>{
  forget(w);
  const {j}=await job(id);
  if(j.format!=='mp4'||!client?.trim()||!secret?.trim())throw Error('Для TikTok нужны MP4, Client Key и Client Secret');
  const token=await authorize(shell,true,client.trim(),secret.trim());
  const {data}=await tiktok(token,'creator_info/query',{});
  current.getStore()?.throwIfAborted();
  if(!data?.privacy_level_options?.includes('SELF_ONLY'))throw Error('Приватная публикация недоступна');
  if(j.duration>0&&j.duration/1000>data.max_video_post_duration_sec)throw Error('Ролик превышает доступную длительность');
  const who=data.creator_nickname||data.creator_username||'аккаунт TikTok',close=()=>forget(w);
  const timer=setTimeout(close,300000);timer.unref();w?.once?.('closed',close);
  const session=crypto.randomUUID(),allowed={comment:data.comment_disabled===false,duet:data.duet_disabled===false,stitch:data.stitch_disabled===false};
  creators.set(w,{id,who,token,session,timer,close,allowed});
  return {who,session,allowed}
 });
 action('zero:publish06',publish);
 async function publish(w,id,o){
  const {j,src}=await job(id);if(j.format!=='mp4')throw Error('Выберите экспорт MP4');
  if(!['youtube','tiktok'].includes(o?.platform))throw Error('Выберите платформу публикации');
  const tik=o.platform==='tiktok',size=(await fs.stat(src)).size;
  if(!size)throw Error('Файл экспорта пуст');
  if(!o.title?.trim()||(!tik&&!o.client?.trim()))throw Error('Укажите идентификатор приложения, название и параметры OAuth');
  const creator=tik?creators.get(w):null;
  if(tik&&(!creator||creator.id!==id||creator.session!==o.session))throw Error('Войдите в TikTok заново');
  if(tik&&(o.privacy!=='SELF_ONLY'||o.music!==true))throw Error('Выберите приватный доступ и подтвердите правила использования музыки TikTok');
  const privacy=o.privacy;
  if(!tik&&!['private','unlisted','public'].includes(privacy))throw Error('Выберите доступ');
  const date=!tik&&o.date?new Date(o.date):null;
  if(date&&(!(date.getTime()>Date.now())||privacy!=='private'))throw Error('Для расписания выберите «Приватное» и будущую дату');
  const title=o.title.trim(),description=o.description||'',tags=(o.tags||'').split(',').map(t=>t.trim()).filter(Boolean);
  if(tik?(title+' '+description).length>2200:title.length>100||Buffer.byteLength(description)>5000)throw Error('Сократите название или описание');
  if(!tik&&(/[<>]/.test(title+description)||tags.map(t=>t.includes(' ')?'"'+t+'"':t).join(',').length>500))throw Error('Уберите угловые скобки из названия и описания. Суммарная длина тегов до 500 символов.');
  const thumb=!tik&&o.thumb;if(thumb&&(!(thumb instanceof Uint8Array)||thumb.length>2097152))throw Error('Обложка должна быть меньше 2 МиБ');
  if(thumb&&!((thumb[0]===255&&thumb[1]===216&&thumb[2]===255)||Buffer.from(thumb.subarray(0,8)).equals(Buffer.from('89504e470d0a1a0a','hex'))))throw Error('Обложка должна быть в формате JPG или PNG');
  const token=tik?creator.token:await authorize(shell,false,o.client.trim(),o.secret);
  const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'};
  const who=creator?.who;
  const interaction=k=>!!(creator?.allowed[k]&&o[k]===true);
  const actions=[interaction('comment')?'комментарии':'',interaction('duet')?'дуэт':'',interaction('stitch')?'сшивание':''].filter(Boolean);
  current.getStore()?.throwIfAborted();
  const answer=await dialog.showMessageBox(w,{type:'question',buttons:['Отмена','Подтвердить отправку'],defaultId:0,cancelId:0,
   message:'Отправить '+(j.filename||j.name)+' в '+(tik?'TikTok · '+who:'YouTube')+'?',
   detail:[title,description,privacy,date?'Публикация '+date.toLocaleString():'',tik?'Разрешено: '+(actions.join(', ')||'взаимодействия отключены')+(o.own?' · свой бренд':'')+(o.ai?' · создано ИИ':''):tags.join(', '),thumb?'С обложкой':''].filter(Boolean).join('\n')});
  current.getStore()?.throwIfAborted();
  if(answer.response!==1)return 'Отменено';
  if(date&&date.getTime()<=Date.now())throw Error('Время публикации прошло во время входа. Выберите новую дату.');
  if(tik){
   forget(w);
   const chunk_size=Math.min(size,8*1024*1024),total_chunk_count=Math.floor(size/chunk_size);
   const {data}=await tiktok(token,'video/init',{post_info:{title:[title,description].join(' ').trim(),privacy_level:privacy,disable_comment:!interaction('comment'),disable_duet:!interaction('duet'),disable_stitch:!interaction('stitch'),brand_content_toggle:false,brand_organic_toggle:o.own===true,is_aigc:o.ai===true},source_info:{source:'FILE_UPLOAD',video_size:size,chunk_size,total_chunk_count}});
   if(!data?.publish_id||!data.upload_url)throw Error('TikTok не создал загрузку');
   await upload(src,data.upload_url,size,true);
   const pending='TikTok · файл передан, обработка ещё не подтверждена · '+data.publish_id;
   for(let i=0;i<4;i++){
    if(i)await require('node:timers/promises').setTimeout(2500,null,{signal:current.getStore()});
    let state;
    try{state=(await tiktok(token,'status/fetch',{publish_id:data.publish_id})).data}
    catch{current.getStore()?.throwIfAborted();return pending}
    if(state?.status==='FAILED')throw Error('TikTok отклонил публикацию · '+(state.fail_reason||data.publish_id));
    if(state?.status==='PUBLISH_COMPLETE')return 'TikTok · приватная публикация подтверждена · '+data.publish_id
   }
   return pending
  }
  const body={snippet:{title,description,tags},status:{privacyStatus:privacy,...(date?{publishAt:date.toISOString()}:{})}};
  const start=await send(yt+'videos?uploadType=resumable&part=snippet,status',{method:'POST',headers:{...headers,'X-Upload-Content-Length':String(size),'X-Upload-Content-Type':'video/mp4'},body:JSON.stringify(body)});
  if(!start.ok||!start.headers.has('location'))throw Error('YouTube HTTP '+start.status+' · проверьте квоту и права приложения');
  const video=await upload(src,start.headers.get('location'),size,false,headers.Authorization);
  let note='YouTube · загружено · '+video.id;
  if(thumb)try{await json(await send(yt+'thumbnails/set?uploadType=media&videoId='+encodeURIComponent(video.id),{method:'POST',headers:{...headers,'Content-Type':thumb[0]===137?'image/png':'image/jpeg'},body:thumb}))}catch{note+=' · обложка не загружена'}
  return note
 }
}
module.exports={setup,upload};
