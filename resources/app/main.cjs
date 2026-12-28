'use strict';
// ZERO desktop shell: no renderer Node/preload bridge, no system-browser fallback.
const {app,BrowserWindow,Menu,dialog,desktopCapturer,session,ipcMain,shell}=require('electron');
const {spawn}=require('node:child_process');
const path=require('node:path'), fs=require('node:fs');
app.setName('ZERO');
if(process.platform==='win32')app.setAppUserModelId('ZERO.Studio.Source');
const profile=path.resolve(process.env.ZERO_SOURCE_PROFILE || path.join(process.env.LOCALAPPDATA || app.getPath('userData'),'ZEROStudio05-source'));
const storage=require('./storage.cjs').create(profile);storage.bootGPU(app);
app.setPath('userData',path.join(profile,'window'));
// The local HTTP origin changes after restart. Bound the disk spent caching old sessions.
app.commandLine.appendSwitch('disk-cache-size',String(64*1024*1024));
app.enableSandbox(); app.commandLine.appendSwitch('disable-background-networking');
let launcher=null,editor=null,switching=false,win=null,child=null,origin='',ending=false,closing=false,ready=false,stopping=null;
const logFile=path.join(profile,'desktop.log');fs.mkdirSync(profile,{recursive:true});
function log(msg){try{const s=String(msg).replace(/[\r\n]+/g,' ').slice(0,1200);if(fs.existsSync(logFile)&&fs.statSync(logFile).size>512000)fs.renameSync(logFile,logFile+'.old');fs.appendFileSync(logFile,new Date().toISOString()+' '+s+'\n')}catch{}}
function backend(root){
 const pr=path.resolve(process.env.ZERO_PYTHON || path.join(root,'.venv',process.platform==='win32'?'Scripts/python.exe':'bin/python'));
 const entry=path.join(root,'app','gui_backend.py');
 if(!fs.existsSync(pr)||!fs.existsSync(entry))throw Error('Не найдены Python или исходники ZERO. Создайте окружение .venv по инструкции в README.md или задайте ZERO_PYTHON.');
 const e={...process.env,...storage.env(),PYTHONUTF8:'1',PYTHONDONTWRITEBYTECODE:'1',PYTHONUNBUFFERED:'1'};
 child=spawn(pr,['-X','utf8','-u',entry,'--port','0','--no-browser','--profile',profile],{cwd:path.dirname(entry),env:e,stdio:['pipe','pipe','pipe'],windowsHide:true,shell:false});
 return new Promise((resolve,reject)=>{let text='',err='',done=false;
  const timer=setTimeout(()=>{if(!done){done=true;reject(Error('Локальный движок не ответил за 45 секунд.'))}},45000);
  const finish=(fn,x)=>{if(!done){done=true;clearTimeout(timer);fn(x)}};
  child.stdout.setEncoding('utf8');child.stderr.setEncoding('utf8');
  child.stdin.on('error',()=>{});
  child.stdout.on('data',s=>{if(done)return;text+=s;if(text.length>8000)return finish(reject,Error('Не удалось прочитать адрес движка'));const m=text.match(/^http:\/\/127\.0\.0\.1:(\d{1,5})\r?\n/m);if(m&&+m[1]>0&&+m[1]<65536)finish(resolve,'http://127.0.0.1:'+m[1]);});
  child.stderr.on('data',s=>{err=(err+s).slice(-1800);log(s)});
  child.on('error',e=>finish(reject,e));
  child.on('exit',(code)=>{if(!done)finish(reject,Error('Движок завершился при старте ('+code+'). '+err.slice(-400)));else if(!ending&&ready){ready=false;log('backend exit '+code);dialog.showErrorBox('ZERO','Локальный движок завершился. Запустите ZERO снова, чтобы восстановить автосохранённый проект.');ending=true;win?.destroy();app.quit();}});
 });
}
function stopBackend(){if(stopping)return stopping;stopping=new Promise(resolve=>{if(!child||child.exitCode!==null||child.signalCode){resolve();return}let timer;child.once('exit',()=>{clearTimeout(timer);resolve()});timer=setTimeout(()=>{try{child.kill()}catch{}resolve()},2500);try{child.stdin.end()}catch{try{child.kill()}catch{}}});return stopping;}
function same(url){try{return new URL(url).origin===origin}catch{return false}}
function installBoundary(s){
 const file=path.join(profile,'devices17.json'),policy={audio:'ask',video:'ask'};
 const save=()=>{const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(policy));fs.renameSync(tmp,file)};
 try{const prev=JSON.parse(fs.readFileSync(file,'utf8'));for(const k of Object.keys(policy))if(['allow','deny'].includes(prev[k]))policy[k]=prev[k]}catch{}
 ipcMain.handle('zero:access17',async(ev,kind,value)=>{
  if(ev.sender!==win?.webContents||ev.senderFrame!==ev.sender.mainFrame||!same(ev.senderFrame.url))throw Error('Недоступно');
  if(kind==null)return policy;
  if(!['audio','video'].includes(kind)||!['allow','deny','ask'].includes(value))throw Error('Неизвестное устройство');
  if(value==='allow'&&policy[kind]!=='allow'){
   const res=await dialog.showMessageBox(win,{type:'question',title:'ZERO Studio',message:'Разрешить ZERO использовать '+(kind==='video'?'камеру':'микрофон')+' при записи без повторных запросов?',detail:'Доступ можно изменить в настройках устройств.',buttons:['Отмена','Разрешить'],cancelId:0,defaultId:0});
   if(res.response!==1)return policy;
  }
  policy[kind]=value;save();return policy
 });
 s.webRequest.onBeforeRequest((details,cb)=>{const u=details.url;const scheme=u.split(':',1)[0];cb({cancel:scheme==='http'||scheme==='https'||scheme==='ws'||scheme==='wss'?!same(u):!['blob','data','about','devtools','chrome-extension'].includes(scheme)})});
 s.setPermissionCheckHandler((wc,perm,requestOrigin,details)=>Boolean(wc===win?.webContents&&same(requestOrigin)&&(perm==='fullscreen'||perm==='media'&&policy[details?.mediaType]==='allow')));
 s.setPermissionRequestHandler(async(wc,perm,cb,details)=>{if(wc!==win?.webContents||!same(details.requestingUrl||wc.getURL()))return cb(false);if(perm==='fullscreen')return cb(true);if(perm!=='media')return cb(false);
 const types=details.mediaTypes||[];
 if(!types.length||types.some(x=>!['video','audio'].includes(x)||policy[x]==='deny'))return cb(false);
 const ask=types.filter(x=>policy[x]!=='allow');
 if(!ask.length)return cb(true);
 try{
  const ans=await dialog.showMessageBox(win,{type:'question',title:'ZERO Studio',message:'Разрешить запись через '+ask.map(x=>x==='video'?'камеру':'микрофон').join(' и ')+'?',buttons:['Отмена','Один раз','Запомнить выбор'],defaultId:0,cancelId:0});
  if(wc!==win?.webContents||wc.isDestroyed())return cb(false);
  if(ans.response===2){for(const t of ask)policy[t]='allow';save()}
  cb(ans.response===1||ans.response===2)
 }catch{cb(false)}
 });
 if(s.setDisplayMediaRequestHandler)s.setDisplayMediaRequestHandler(async(req,cb)=>{try{if(!req.frame||!same(req.frame.url)||!req.userGesture)return cb({});const sources=await desktopCapturer.getSources({types:['screen','window'],thumbnailSize:{width:0,height:0}});const group=sources.slice(0,10);if(!group.length)return cb({});const picked=await dialog.showMessageBox(win,{type:'question',title:'Выбор источника',message:'Какой экран или окно записать?',buttons:['Отмена',...group.map(x=>x.name.slice(0,65))],defaultId:0,cancelId:0});const chosen=group[picked.response-1];cb(chosen?{video:chosen}:{});}catch{cb({})}},{useSystemPicker:true});
}
async function backToLibrary17(w){
 if(w!==editor||w!==win||closing||switching)return;
 closing=true;
 try{
  const result=await w.webContents.executeJavaScript("(async()=>{if(document.getElementById('take14'))return 'record';stop();await ZeroHome.finish20();return 'saved'})()");
  if(result==='record'){dialog.showMessageBox(w,{message:'Завершите или отмените текущую запись перед закрытием.'});return}
  const response=await fetch(origin+'/api/zero/home/close',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
  if(!response.ok)throw Error('Не удалось завершить сеанс');
  win=launcher;editor=null;launcher.webContents.send('zero:session06',null,null);
  launcher.show();launcher.focus();w.destroy()
 }catch(e){log('return: '+e.message);dialog.showErrorBox('ZERO','Не удалось сохранить проект. Редактор останется открытым.')}
 finally{closing=false}
}
async function closeWindow(){
 if(ending||closing)return;closing=true;
 try{
  if(ready&&win&&!win.isDestroyed()){
   const jobs=await timed(win.webContents.executeJavaScript("fetch('/api/jobs').then(r=>r.json()).then(x=>x.filter(j=>['queued','running'].includes(j.status)).length)"),1200,0);
   if(jobs){const yes=await dialog.showMessageBox(win,{type:'question',message:'В очереди остался экспорт. Остановить его и закрыть редактор?',buttons:['Продолжить монтаж','Остановить и выйти'],defaultId:0,cancelId:0});if(yes.response!==1){closing=false;return}}
   if(win===editor&&await timed(win.webContents.executeJavaScript("!!document.getElementById('take14')"),1000,false)){
    closing=false;await dialog.showMessageBox(win,{message:'Завершите или отмените текущую запись перед закрытием.'});return
   }
   const result=await timed(win.webContents.executeJavaScript("(async()=>{if(window.ZeroHome?.active)return true;await window.ZeroHome?.finish20();const p=window.redconBridge?.getProject?.();if(!p)return false;const r=await fetch('/api/autosave',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)});return r.ok})()"),15000,false);
   if(result)await timed(fetch(origin+'/api/zero/home/close',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).catch(()=>null),1000,null);
   if(!result){const lost=await dialog.showMessageBox(win,{type:'warning',message:'Не удалось подтвердить сохранение последних изменений.',buttons:['Остаться в редакторе','Выйти без сохранения'],defaultId:0,cancelId:0});if(lost.response!==1){closing=false;return}}
  }
 }catch(e){log('close: '+e.message)}
 ending=true;ready=false;await stopBackend();for(const w of [editor,launcher])if(w&&!w.isDestroyed())w.destroy();app.quit();
}
function timed(p,ms,fallback){return new Promise(resolve=>{let t=setTimeout(()=>resolve(fallback),ms);p.then(v=>{clearTimeout(t);resolve(v)},()=>{clearTimeout(t);resolve(fallback)})})}
if(!app.requestSingleInstanceLock())app.quit();else{
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
app.on('before-quit',e=>{if(win&&!ending){e.preventDefault();void closeWindow()}});
app.on('window-all-closed',()=>{if(ending)app.quit();else void closeWindow()});
app.on('will-quit',()=>{ending=true;try{child?.stdin.end()}catch{}});
app.whenReady().then(async()=>{try{
 const root=path.resolve(__dirname,'../..');Menu.setApplicationMenu(null);
 origin=await backend(root);const s=session.defaultSession;installBoundary(s);require('./bridge.cjs').register({ipcMain,app,shell,dialog,profile,storage,origin,getWindow:()=>win});
 function createWindow(home){
 const win=new BrowserWindow({title:home?'ZERO · Проекты':'ZERO',width:home?1130:1450,height:home?740:910,minWidth:760,minHeight:520,backgroundColor:'#202123',autoHideMenuBar:true,show:false,icon:path.join(root,'app','web','mark17.png'),webPreferences:{backgroundThrottling:home,preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,webviewTag:false,devTools:false,spellcheck:false,navigateOnDragDrop:false}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',(ev,url)=>{if(!same(url))ev.preventDefault()});
 win.webContents.on('render-process-gone',(_ev,d)=>{if(ending)return;log('renderer '+d.reason);dialog.showErrorBox('ZERO','Окно редактора было остановлено. Перезапустите ZERO для восстановления черновика.');ending=true;ready=false;void stopBackend().then(()=>app.quit())});
 win.on('close',e=>{if(!ending){e.preventDefault();if(home)void closeWindow();else void backToLibrary17(win)}});
 return win
 }
 function verify(ev){
  if(ev.sender!==win.webContents||ev.senderFrame!==win.webContents.mainFrame||!same(ev.senderFrame.url))throw Error('Окно недоступно')
 }
 // Report and clear only ZERO's HTTP cache, never project media, tokens or preferences.
 ipcMain.handle('zero:cache20',async(ev,clean)=>{
  verify(ev);
  if(win!==launcher||editor||switching||closing||ending)throw Error('Кэш занят редактором');
  const before=await s.getCacheSize();
  if(clean!==true)return {bytes:before};
  if(win!==launcher||editor||switching||closing||ending)throw Error('Кэш занят редактором');
  await s.clearCache();
  const bytes=await s.getCacheSize();return {bytes,freed:Math.max(0,before-bytes)}
 });
 ipcMain.handle('zero:producer06',ev=>{verify(ev);return shell.openExternal('https://dashboard.twitch.tv/content/video-producer')});
 ipcMain.handle('zero:switch06',async(ev,edit,p,id,steps)=>{
  verify(ev);if(switching||ending||closing||edit!==(win===launcher))return false;
  switching=true;
  try{
   if(edit){
    if(!editor){
     editor=createWindow(false);
     try{await editor.loadURL(origin+'/?desk06');editor.maximize()}catch(e){editor.destroy();editor=null;throw e}
    }
    editor.webContents.send('zero:session06',p,id,steps)
   }else launcher.webContents.send('zero:session06',null,null);
   const old=win;win=edit?editor:launcher;win.show();win.focus();old.hide();if(!edit){editor=null;setImmediate(()=>{if(!old.isDestroyed())old.destroy()})}return true
  }finally{switching=false}
 });
 win=launcher=createWindow(true);
 win.once('ready-to-show',()=>launcher.show());
 await win.loadURL(origin+'/?launcher06');ready=true;log('window ready');
}catch(e){log(e.stack||e.message);dialog.showErrorBox('ZERO',e.message+'\n\nСведения: '+logFile);ending=true;await stopBackend();app.quit();}});
}
