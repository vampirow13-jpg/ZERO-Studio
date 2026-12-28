'use strict';
// The renderer can commit only capabilities returned by this OS folder picker.
const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto'),fsp=fs.promises;
const kinds=['projects','cache'],shelf={projects:'ZERO-Projects-05',cache:'ZERO-Cache-05'},MARK='.zero-workspace-v1',cfgFile='desktop-storage-v1.json';
function create(profile){
 const file=p.join(profile,cfgFile),blank={owner:crypto.randomUUID(),gpu:'auto',projects:null,cache:null};
 function read(){try{const v=JSON.parse(fs.readFileSync(file,'utf8'));if(typeof v.owner!=='string'||!/^[a-f0-9-]{36}$/.test(v.owner)||!['cpu','auto'].includes(v.gpu))throw Error();return v}catch(e){if(e.code==='ENOENT')return blank;throw Error('Не удалось прочитать настройки рабочего пространства ZERO.')}}
 let saved=read(),active={...saved},unavailable=[];
 function check(d,kind){if(!d)return profile;if(!p.isAbsolute(d)||p.basename(d)!==shelf[kind]||fs.lstatSync(d).isSymbolicLink()||!fs.lstatSync(d).isDirectory()||fs.realpathSync(d)!==d)throw Error('Некорректная рабочая папка');const m=p.join(d,MARK);if(!fs.lstatSync(m).isFile()||fs.lstatSync(m).isSymbolicLink()||fs.readFileSync(m,'utf8')!==saved.owner+':'+kind)throw Error('Другая библиотека');return d}
 for(let k of kinds){try{check(active[k],k)}catch{unavailable.push(k);active[k]=null}}
 const pending=new Map(),info=()=>({gpu:saved.gpu,activeGPU:active.gpu,projects:saved.projects,cache:saved.cache,activeProjects:active.projects,activeCache:active.cache,unavailable:[...unavailable]});
 const bootGPU=app=>{if(active.gpu==='cpu')app.disableHardwareAcceleration()};
 async function choose(dialog,w,k){
  if(!kinds.includes(k))throw Error('Неизвестный тип папки');
  const res=await dialog.showOpenDialog(w,{title:k==='projects'?'Расположение библиотеки ZERO':'Расположение кэша ZERO',properties:['openDirectory','createDirectory']});
  if(res.canceled||!res.filePaths[0])return null;
  const base=await fsp.realpath(res.filePaths[0]);if(!(await fsp.stat(base)).isDirectory())throw Error('Выберите папку');
  let d=p.basename(base)===shelf[k]?base:p.join(base,shelf[k]);
  if(fs.existsSync(d))check(d,k); // Refuse adopting a pre-existing directory unless it belongs to this ZERO profile.
  const token=crypto.randomUUID();if(pending.size>32)pending.delete(pending.keys().next().value);pending.set(token,{k,d});return {token,label:d}
 }
 let saving=false;
 async function save(change){if(saving)throw Error('Дождитесь сохранения');saving=true;try{
  if(!change||!['auto','cpu'].includes(change.gpu))throw Error('Неизвестный режим графики');let next={...saved,gpu:change.gpu};
  for(let k of kinds){
   if(!(k in change))continue;
   if(change[k]===null){next[k]=null;continue}
   let entry=pending.get(change[k]);if(!entry||entry.k!==k)throw Error('Повторно выберите папку');
   const d=entry.d;
   if(fs.existsSync(d))check(d,k);
   else{if(await fsp.realpath(p.dirname(d))!==p.dirname(d))throw Error('Родительская папка изменилась');await fsp.mkdir(d);await fsp.writeFile(p.join(d,MARK),next.owner+':'+k,{flag:'wx'});check(d,k)}
   await fsp.access(d,fs.constants.W_OK);next[k]=d
  }
  await fsp.mkdir(profile,{recursive:true});let tmp=p.join(profile,'.zero-config-'+crypto.randomUUID());try{await fsp.writeFile(tmp,JSON.stringify(next),'utf8');await fsp.rename(tmp,file)}finally{await fsp.unlink(tmp).catch(()=>{})}
  saved=next;return info()
 }finally{saving=false}}
 return {info,bootGPU,choose,save,path:k=>check(active[k],k),env:()=>({ZERO05_PROJECTS_HOME:check(active.projects,'projects'),ZERO05_CACHE_HOME:check(active.cache,'cache')})}
}
module.exports={create};
