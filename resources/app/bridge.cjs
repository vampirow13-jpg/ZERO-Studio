'use strict';
const path=require('node:path'),fs=require('node:fs/promises'),crypto=require('node:crypto');
const valid32=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x),valid64=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const suffixes=new Set('mp4 mov webm gif png jpeg webp wav mp3 flac aac srt vtt'.split(' ')),mediaExt=new Set('flv wmv ts mxf 3gp ogv wma ac3 aif tif heic heif avif mp4 mov mkv avi webm m4v mpg mts mpeg m2ts png jpg jpeg webp bmp gif tiff wav mp3 m4a aac flac ogg opus aiff'.split(' '));
const nameFor=(raw,ext)=>{let s=String(raw||'ZERO-export').normalize().replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').replace(/[ .]+$/g,'').slice(0,115);s=s.replace(/\.(?:mp4|mov|webm|gif|png|jpeg|webp|wav|mp3|flac|aac|srt|vtt)$/i,'');if(!s||s==='.'||s==='..'||/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(s))s='ZERO-export';return s+'.'+ext};
async function regular(f){const s=await fs.lstat(f);if(!s.isFile()||s.isSymbolicLink())throw Error('Файл недоступен');return f}
async function dir(f){let s=await fs.lstat(f);if(!s.isDirectory()||s.isSymbolicLink())throw Error('Папка недоступна');return fs.realpath(f)}
function register({ipcMain,app,shell,dialog,profile,storage,origin,getWindow}){
 const folders=new Map(),saved=new Map();const bind=(channel,fn)=>ipcMain.handle(channel,(ev,...args)=>{let w=getWindow();if(!w||ev.sender!==w.webContents||ev.senderFrame!==w.webContents.mainFrame||new URL(ev.senderFrame.url).origin!==origin)throw Error('Доступно только в окне ZERO');return fn(w,...args)});
 require('./agents06.cjs').setup({bind,profile,dialog,safeStorage:require('electron').safeStorage});
 if(storage){bind('zero:storage-info',()=>({...storage.info(),projectBase13:path.join(storage.path('projects'),'projects05')}));bind('zero:storage-pick',(w,kind)=>storage.choose(dialog,w,kind));bind('zero:storage-save',(w,change)=>storage.save(change))}
 async function job(id){if(!valid32(id))throw Error('Некорректное задание');const r=await fetch(origin+'/api/jobs');if(!r.ok)throw Error('Очередь недоступна');const j=(await r.json()).find(x=>x.id===id&&x.status==='done');if(!j||!suffixes.has(j.format)||j.url!=='/export/'+id+'.'+j.format)throw Error('Дождитесь завершения экспорта');return {j,src:await regular(path.join(await dir(path.join(profile,'exports')),id+'.'+j.format))}}
 require('./publish06.cjs').setup({bind,job,shell,dialog});
 bind('zero:media',async(w,id)=>{if(!valid64(id))throw Error('Нет зарегистрированного исходника');let d=await dir(path.join(profile,'media'));let r=await fetch(origin+'/api/assets');if(!r.ok||!(await r.json()).some(a=>a.id===id))throw Error('Медиа не зарегистрировано');let name=(await fs.readdir(d)).find(n=>n.startsWith(id+'.')&&mediaExt.has(n.slice(id.length+1)));if(!name)throw Error('Медиа не найдено');shell.showItemInFolder(await regular(path.join(d,name)));return {shown:true}});
 bind('zero:pick-project13',async w=>{
  const choice=await dialog.showOpenDialog(w,{title:'Папка нового проекта',properties:['openDirectory','createDirectory']});
  if(choice.canceled||!choice.filePaths.length)return null;
  const base=await dir(choice.filePaths[0]),token=crypto.randomBytes(16).toString('hex');
  await fs.writeFile(path.join(profile,'project-pick13.json'),JSON.stringify({base,token,at:Date.now()}));
  return {base,token}
 });
 bind('zero:project',async(w,id)=>{if(!valid32(id))throw Error('Проект не найден');let d=await dir(path.join(await dir(path.join(storage?storage.path('projects'):profile,'projects05')),id));if((await fs.readdir(d)).includes('location13.json')){
  d=await dir(JSON.parse(await fs.readFile(path.join(d,'location13.json'),'utf8')).folder);
  if(JSON.parse(await fs.readFile(path.join(d,'.zero13'),'utf8')).id!==id)throw Error('Проверьте расположение проекта')
 }let existing=(await fs.readdir(d)).filter(n=>/^[0-9]{12,22}\.json$/.test(n)).sort().pop();if(!existing)throw Error('В проекте нет сохранённых версий');shell.showItemInFolder(await regular(path.join(d,existing)));return {shown:true}});
 bind('zero:pick-export',async w=>{let v=await dialog.showOpenDialog(w,{title:'Папка экспорта ZERO',properties:['openDirectory','createDirectory']});if(v.canceled||!v.filePaths[0])return null;let d=await fs.realpath(v.filePaths[0]),t=crypto.randomUUID();if(folders.size>25)folders.delete(folders.keys().next().value);folders.set(t,d);return {token:t,label:path.basename(d)||d}});
 bind('zero:folder-space',async(w,token)=>{let d=folders.get(token);if(!d)throw Error('Заново выберите папку');const stat=await fs.statfs(await dir(d));return {freeBytes:Math.max(0,Number(stat.bavail)*Number(stat.bsize))}});
 bind('zero:save-export',async(w,id,suggest,token)=>{let {j,src}=await job(id),name=nameFor(suggest||j.name,j.format),f;
  if(token){let d=folders.get(token);if(!d)throw Error('Заново выберите папку');f=path.join(await dir(d),name)}else{let x=await dialog.showSaveDialog(w,{title:'Сохранить готовый экспорт',defaultPath:path.join(app.getPath('videos'),name),filters:[{name:j.format.toUpperCase(),extensions:[j.format]}]});if(x.canceled||!x.filePath)return {saved:false,cancelled:true};f=x.filePath;if(path.extname(f).toLowerCase()!=='.'+j.format)f+='.'+j.format}
  let exists=false;try{await regular(f);exists=true}catch(e){if(e.code!=='ENOENT')throw e}
  if(exists){const ok=await dialog.showMessageBox(w,{type:'question',title:'ZERO',message:'Заменить существующий файл «'+path.basename(f)+'»?',buttons:['Сохранить старый','Заменить'],defaultId:0,cancelId:0});if(ok.response!==1)return {saved:false,cancelled:true}}
  let tmp=path.join(path.dirname(f),'.zero-'+crypto.randomUUID()+'.partial');
  try{await fs.copyFile(src,tmp,require('node:fs').constants.COPYFILE_EXCL);const handle=await fs.open(tmp,'r+');try{await handle.sync()}finally{await handle.close()}if(exists)await fs.rename(tmp,f);else{try{await fs.link(tmp,f);await fs.unlink(tmp)}catch(err){if(process.platform!=='win32'||!['EPERM','ENOSYS','ENOTSUP','EOPNOTSUPP'].includes(err.code))throw err;await new Promise((yes,no)=>require('node:child_process').execFile(path.join(process.resourcesPath,'..','runtime','python.exe'),['-I','-c','import os,sys;os.rename(sys.argv[1],sys.argv[2])',tmp,f],{windowsHide:true,shell:false},e=>e?no(e):yes()))}}}
  catch(e){await fs.unlink(tmp).catch(()=>{});throw Error(e.code==='ENOSPC'?'Не хватает места. Готовый файл оставлен в очереди.':'Не удалось сохранить копию: '+(e.code||e.message))}saved.set(id,f);return {saved:true,name:path.basename(f)}});
 for(const [cmd,show] of [['zero:open-export',false],['zero:show-export',true]])bind(cmd,async(w,id)=>{let {src}=await job(id);let f=src;if(saved.has(id))try{f=await regular(saved.get(id))}catch{}if(show)shell.showItemInFolder(f);else{const err=await shell.openPath(f);if(err)throw Error(err)}return {opened:true}})
}
module.exports={register};
