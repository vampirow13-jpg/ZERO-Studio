'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {AsyncLocalStorage}=require('node:async_hooks');
const current=new AsyncLocalStorage();
const wait=ms=>require('node:timers/promises').setTimeout(ms,null,{signal:current.getStore()});
const limit=ms=>current.getStore()?AbortSignal.any([current.getStore(),AbortSignal.timeout(ms)]):AbortSignal.timeout(ms);
function planFormat(ids){
 const obj=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
 const title=obj({op:{const:'title'},text:{type:'string',minLength:1,maxLength:300},start:{type:'integer',minimum:0,maximum:86399900},duration:{type:'integer',minimum:100,maximum:60000}});
 const choices=[title];
 if(!Array.isArray(ids)||ids.length){
  const id=Array.isArray(ids)&&ids.length<256?{type:'string',enum:ids}:{type:'string'};
  choices.push(obj({op:{const:'trim'},id,duration:{type:'integer',minimum:100}}),obj({op:{enum:['mute','remove']},id}))
 }
 return obj({edits:{type:'array',items:choices.length===1?title:{anyOf:choices},minItems:1,maxItems:100}})
}
async function request(url,body,headers={}){
 let response;try{response=await fetch(url,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...headers},body:body?JSON.stringify(body):undefined,redirect:'error',signal:limit(120000)})}catch(e){
  if(e.name==='TimeoutError')throw Error('Время ожидания ответа модели истекло');
  if(url.startsWith('http://127.0.0.1:11434/'))throw Error('Ollama не отвечает. Запустите Ollama и проверьте порт 11434.');
  if(url.startsWith('http://127.0.0.1:8188/'))throw Error('ComfyUI не отвечает. Запустите ComfyUI и проверьте порт 8188.');
  throw Error('Не удалось подключиться к облачному сервису')
 }
 if(!response.ok)throw Error('HTTP '+response.status+' · проверьте подключение, модель и права');
 try{return await response.json()}catch{throw Error('Сервис вернул некорректный ответ')}
}
async function image(prompt,model){
 const server='http://127.0.0.1:8188';
 const info=await request(server+'/object_info/CheckpointLoaderSimple');
 const list=info?.CheckpointLoaderSimple?.input?.required?.ckpt_name?.[0];
 if(!Array.isArray(list)||!list.length)throw Error('В ComfyUI нет доступных моделей CheckpointLoaderSimple');
 if(!list.includes(model))throw Error('Модель отсутствует в ComfyUI · '+list.slice(0,3).join(', '));
 const node=(class_type,inputs)=>({class_type,inputs});
 const graph={
  1:node('CheckpointLoaderSimple',{ckpt_name:model}),
  2:node('EmptyLatentImage',{width:768,height:512,batch_size:1}),
  3:node('CLIPTextEncode',{text:prompt,clip:['1',1]}),
  4:node('CLIPTextEncode',{text:'',clip:['1',1]}),
  5:node('KSampler',{seed:crypto.randomInt(1,2147483647),steps:22,cfg:7,sampler_name:'euler',scheduler:'normal',denoise:1,model:['1',0],positive:['3',0],negative:['4',0],latent_image:['2',0]}),
  6:node('VAEDecode',{samples:['5',0],vae:['1',2]}),
  7:node('PreviewImage',{images:['6',0]})
 };
 const {prompt_id:id}=await request(server+'/prompt',{prompt:graph});
 if(!id)throw Error('ComfyUI не подтвердил постановку в очередь');
 for(let n=0;n<240;n++){
  await wait(1000);const job=(await request(server+'/history/'+encodeURIComponent(id)))[id];if(!job)continue;
  const f=job.outputs?.[7]?.images?.[0];if(!f)throw Error('Ошибка генерации ComfyUI');
  const r=await fetch(server+'/view?'+new URLSearchParams({filename:f.filename,subfolder:f.subfolder||'',type:f.type}),{redirect:'error',signal:limit(20000)});
  if(!r.ok||!r.headers.get('content-type')?.startsWith('image/png'))throw Error('Ожидалось изображение PNG');
  let size=0;const chunks=[];
  for await(const chunk of r.body){size+=chunk.length;if(size>24000000)throw Error('Изображение больше 24 МБ');chunks.push(chunk)}
  const bytes=Buffer.concat(chunks);if(bytes.length<24||bytes.readUInt32BE(0)!==0x89504e47||bytes.readUInt32BE(4)!==0x0d0a1a0a)throw Error('Повреждённое изображение PNG');
  return {png:bytes}
 }
 throw Error('Истекло время ожидания ComfyUI')
}
function setup({bind,profile,dialog,safeStorage}){
 const file=path.join(profile,'cloud06.bin');
 bind('zero:key06',async(w,key)=>{
  if(key===null){await fs.rm(file,{force:true});return false}
  if(!key)return fs.access(file).then(()=>true,()=>false);
  if(typeof key!=='string'||key.length>512||!safeStorage.isEncryptionAvailable())throw Error('Защищённое хранилище недоступно');
  const temp=file+'.'+crypto.randomUUID();
  try{await fs.writeFile(temp,safeStorage.encryptString(key));await fs.rename(temp,file);return true}finally{await fs.rm(temp,{force:true}).catch(()=>{})}
 });
 const pending=new Map();
 bind('zero:cancelAgent08',w=>pending.get(w)?.abort());
 bind('zero:agent06',async(w,q)=>{
  if(pending.has(w))throw Error('Дождитесь ответа или отмените предыдущий запрос');
  const ctl=new AbortController(),stop=()=>ctl.abort();
  pending.set(w,ctl);w?.once?.('closed',stop);
  try{return await current.run(ctl.signal,()=>generate(w,q))}
  catch(e){if(ctl.signal.aborted)return {cancelled:true};throw e}
  finally{pending.delete(w);w?.off?.('closed',stop)}
 });
 async function generate(w,{mode,model,prompt,frame,ids}){
  if(typeof prompt!=='string'||!prompt.trim()||prompt.length>160000||typeof model!=='string'||!model.trim()||model.length>180)throw Error('Проверьте модель и длину запроса');
  if(mode==='comfy')return image(prompt,model);
  if(frame&&(!/^[a-zA-Z0-9+/=]+$/.test(frame)||frame.length>500000))throw Error('Неверный кадр');
  if(mode==='ollama'){
   if(/(:cloud|-cloud)(:latest)?$/i.test(model))throw Error('Для локальной работы выберите загруженную модель Ollama');
   if(ids!==undefined&&(!Array.isArray(ids)||ids.some(x=>typeof x!=='string'||x.length>160)))throw Error('Некорректный список клипов');
   const result=await request('http://127.0.0.1:11434/api/generate',{model,prompt,stream:false,format:planFormat(ids),options:{temperature:0,num_predict:4096},...(frame?{images:[frame]}:{})});if(!result.response?.trim())throw Error('Ollama вернул пустой ответ');return {text:result.response}
  }
  if(mode!=='gemini'||!/^[-a-zA-Z0-9._]+$/.test(model))throw Error('Неизвестная модель');
  if(!safeStorage.isEncryptionAvailable())throw Error('Защищённое хранилище недоступно');
  const secret=await fs.readFile(file).catch(()=>null);
  if(!secret)throw Error('Сначала сохраните ключ Gemini API');
  const consent=await dialog.showMessageBox(w,{type:'question',buttons:['Отмена','Отправить'],defaultId:0,cancelId:0,message:'Отправить в Google Gemini запрос, список клипов, субтитры'+(frame?' и текущий кадр':'')+'? Возможна оплата по тарифу API.'});
  if(current.getStore().aborted||consent.response!==1)return {cancelled:true};
  const key=safeStorage.decryptString(secret);
  const parts=[{text:prompt}];if(frame)parts.push({inlineData:{mimeType:'image/jpeg',data:frame}});
  const result=await request('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{contents:[{parts}],generationConfig:{responseMimeType:'application/json'}},{'x-goog-api-key':key});
  const text=result.candidates?.[0]?.content?.parts?.[0]?.text;if(!text?.trim())throw Error('Gemini не вернул план монтажа');return {text}
 }
}
module.exports={setup};
