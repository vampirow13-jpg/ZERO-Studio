/* Offline monitor and editorial DSP. The attenuation, pitch and EQ values are stored in the project, not only in a menu. */
(() => {
'use strict';
const mount='redcon-audio04',L=(a,b)=>tr(a,b),mk=(tag,cl,txt)=>{const n=document.createElement(tag);if(cl)n.className=cl;if(txt!==undefined)n.textContent=txt;return n};
const rootStyle=mk('style');rootStyle.textContent=`
.ra04{display:grid;gap:9px;padding:5px 0;color:var(--text,#e4e6e8);font-size:12px}.ra04 button,.ra04 select,.ra04 input{font:inherit}
.ra04 .rseg,.ra04 .rmonitor{display:flex;gap:4px;align-items:center}.ra04 .rseg button{flex:1}.ra04 .rseg button[aria-pressed=true],.ra04 b{color:#8ee2df}
.ra04 .rseg button[aria-pressed=true]{background:#244444;border-color:#346063}.ra04 select{min-width:0;width:100%;height:29px;background:#282d31;color:#e9edef;border:1px solid #42474d;border-radius:5px;padding:2px 7px}
.ra04 .rpack{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.ra04 .rpreset{min-height:27px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left;padding:4px 6px;font-size:11px}.ra04 .rpreset[aria-pressed=true]{border-color:#62b9b4;background:#294140}
.ra04 .rheader{display:flex;align-items:center;justify-content:space-between;gap:5px}.ra04 .rheader label{display:flex;align-items:center;gap:5px}.ra04 input{accent-color:#55c7be}.ra04 input[type=checkbox]{margin:0}
.ra04 .rslider{display:grid;grid-template-columns:minmax(57px,.75fr) minmax(46px,1fr) auto;align-items:center;gap:6px;min-height:26px}.ra04 input[type=range]{width:100%;min-width:40px}.ra04 output{min-width:32px;font:10px ui-monospace,monospace;text-align:right}.ra04 .rmuted{color:#a1abb4;font-size:10px;line-height:1.45}.ra04 details{border-top:1px solid #41444a;padding-top:5px}.ra04 summary{cursor:pointer;font-size:11px;padding:3px 0}.ra04 .rmonitor{flex-wrap:wrap}.ra04 .rmonitor button{min-height:27px}.ra04 .rstatus{font-size:10px;min-height:14px;color:#a8d9d6}.ra04 button:focus-visible,.ra04 summary:focus-visible,.ra04 input:focus-visible,.ra04 select:focus-visible{outline:2px solid #62e7d6;outline-offset:1px}`;document.head.append(rootStyle);
const packs=[
{id:'voice',name:['Речь · студия','Dialogue · studio'],list:[
['podcast','Подкаст','Podcast', {hp:80,low:1.5,mid:2.5,high:1.2,ratio:3,threshold:-18,gain:1.5},'Мягкая динамика и разборчивая середина','Leveled dynamics with presence'],
['warm','Тёплый голос','Warm voice',{low:3.5,mid:-.6,high:-1.7,hp:60,ratio:2.2,threshold:-17},'Плотность и мягкий верх','Fuller lows and gentle top'],
['presence','Диктор','Presenter',{hp:100,low:-1,mid:3.7,high:2.2,ratio:3.3,threshold:-20,gain:1.8},'Убирает гул, подчёркивает согласные','Reduced rumble and clear articulation'],
['radio','Радиоэфир','Broadcast band',{hp:280,lp:3400,mid:3.5,ratio:4.2,threshold:-16},'Узкий диапазон радиосвязи','Narrow radio vocal band'],
['soft','Мягкий шёпот','Soft whisper',{hp:125,low:-1.2,high:3,ratio:4,threshold:-25,gain:2.5},'Приближает тихие реплики','Lifts quiet lines']]},
{id:'tone',name:['Тон · характер','Pitch · character'],list:[
['low3','Ниже на терцию','Minor third down',{pitch:-3,low:1,high:-.4},'−3 полутона, длительность не меняется','−3 semitones, time preserved'],
['high4','Выше на терцию','Major third up',{pitch:4,low:-1,high:.5},'+4 полутона, длительность не меняется','+4 semitones, time preserved'],
['octdown','Октава вниз','Octave down',{pitch:-12,hp:30},'Суббас или низкий спецэффект','Sub-bass or low special effect'],
['octup','Октава вверх','Octave up',{pitch:12,lp:13500},'Удвоение основной частоты','Double the fundamental'],
['vintage','Дрожание ленты','Tape pulse',{tremolo:.30,rate:5.2,high:-3,low:2.5},'Медленная амплитудная пульсация','Gentle amplitude pulse']]},
{id:'space',name:['Пространство · эхо','Space · echoes'],list:[
['booth','Малая комната','Small room',{room:'room',space:.38,hp:55},'Ранние отражения 11–71 мс','Early reflections, 11–71 ms'],
['hall','Концертный зал','Concert hall',{room:'hall',space:.65,high:-.7},'Восемь затухающих отражений','Eight decaying reflections'],
['slap','Короткий слэп','Slapback',{room:'echo',space:.65,delay:85},'Короткий отражённый дубль','Close, percussive echoes'],
['echo','Дальнее эхо','Distant echo',{room:'echo',space:.72,delay:290,high:-1},'Три повтора с шагом 290 мс','Three repeats at 290 ms intervals'],
['air','Воздушная пульсация','Air tremolo',{room:'hall',space:.42,tremolo:.23,rate:3.3,high:2},'Холл и плавное тремоло','Hall reflections and slow tremolo']]}
];
const all=packs.flatMap(p=>p.list.map(([id,ru,en,values,dr,de])=>({id,ru,en,values,dr,de,pack:p.id})));
let selectedPack='voice',scope='clip',ticket=0,jobid=null,player=null,active='',last={phase:'idle',msg:''};
function put(phase,msg){last={phase,msg};document.querySelectorAll('.ra04 .rstatus').forEach(n=>{n.textContent=msg;n.dataset.phase=phase});document.querySelectorAll('.ra04 .rstop').forEach(n=>n.disabled=!['render','play'].includes(phase))}
function stopPreview(reset=true){
  ticket++;if(player){player.pause();player.removeAttribute('src');player.load();player=null}
  const id=jobid;jobid=null;if(id)fetch('/api/audio04/cancel?id='+id,{method:'POST',body:'{}'}).catch(()=>{});
  active='';if(reset)put('idle','');
}
function haltOther(){stop();window.rcStudio?.stopAudition?.();window.RedconWork04?.stopAudition?.();document.querySelectorAll('audio,video').forEach(m=>m.pause());if(typeof players!=='undefined')for(const {m} of players.values())m.pause?.()}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function audition(type,id,dry){
  stopPreview();haltOther();const tk=ticket;active=type+':'+id;
  put('render',L('Готовим 6 секунд звука…','Preparing six seconds of sound…'));
  try{
    let data=await(await api('/api/audio04/preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({project:P,target:type,id,dry,start:Math.round(pos),length:6000})})).json();
    if(tk!==ticket)return;jobid=data.id;
    for(let i=0;!['done','error','cancelled'].includes(data.status)&&i<600;i++){
      await wait(110);if(tk!==ticket)return;data=await(await api('/api/audio04/job?id='+jobid)).json();
    }
    if(tk!==ticket)return;
    if(data.status!=='done')throw Error(data.error||L('Прослушка не завершена','Preview did not finish'));
    jobid=null;haltOther();player=new Audio(data.url);const now=player;
    player.onended=()=>{if(player===now)stopPreview()};
    player.onerror=()=>{if(player===now){stopPreview(false);put('error',L('Не удалось проиграть WAV','WAV playback failed'))}};
    await player.play();if(tk!==ticket)return;
    put('play',(dry?L('До стойки','Before rack'):L('После стойки','After rack'))+' · '+((data.end-data.start)/1000).toFixed(2)+' '+L('с · соло','s · solo'));
  }catch(e){if(tk===ticket){stopPreview(false);put('error',e.message)}}
}
function button(label,fn,cl=''){let b=mk('button',cl,label);b.type='button';b.onclick=fn;return b}
function field(node,key,ru,en,lo,hi,step,unit,defaults,value,set){let wrap=mk('label','rslider'),x=mk('input'),v=mk('output');x.type='range';x.min=lo;x.max=hi;x.step=step;x.value=value?.[key]??defaults;x.dataset.field=key;x.setAttribute('aria-label',L(ru,en));const out=()=>{v.textContent=String(Math.round(+x.value*100)/100)+unit};out();x.oninput=out;x.onchange=()=>set(key,+x.value);wrap.append(mk('span','',L(ru,en)),x,v);node.append(wrap)}
function renderPanel(host,clip,forcedTid){const tid=forcedTid||clip?.track,track=T(tid);if(!track)return;const a=A.get(clip?.asset);
 if(clip&&(!a||a.kind!=='audio'&&!a.hasAudio))return;
 const box=mk('div','ra04');host.append(box);
 function paint(){
  box.replaceChildren();const typ=forcedTid?'track':scope,target=typ==='track'?T(tid):P.clips.find(c=>c.id===clip?.id);if(!target)return;
  const f=target.audio04||{},locked=!!T(tid)?.locked;box.dataset.scope=typ;box.dataset.target=target.id;
  const mutate=fn=>{if(locked)return;stopPreview();change(()=>{let now=typ==='track'?T(tid):P.clips.find(q=>q.id===target.id);if(now&&!T(tid)?.locked)fn(now)});if(box.isConnected)paint()};
  const set=(k,v)=>mutate(o=>{o.audio04={...(o.audio04||{}),[k]:v,preset:null,enabled:true}});
  if(!forcedTid){let seg=mk('div','rseg');for(const [k,r,e] of [['clip','Клип','Clip'],['track','Вся дорожка','Whole track']]){let b=button(L(r,e),()=>{stopPreview();scope=k;paint()});b.dataset.audioscope=k;b.setAttribute('aria-pressed',String(k===typ));seg.append(b)}box.append(seg)}
  const bar=mk('div','rheader');let title=mk('b','',typ==='track'?L('Шина · ','Bus · ')+track.name:L('Аудиоэффекты','Audio effects')),lab=mk('label'),en=mk('input');en.type='checkbox';en.checked=f.enabled!==false;en.disabled=locked;en.setAttribute('aria-label',L('Включить аудиообработку','Enable audio effects'));en.onchange=()=>mutate(o=>{o.audio04={...(o.audio04||{}),enabled:en.checked}});lab.append(en,mk('span','',L('Вкл.','On')));bar.append(title,lab);box.append(bar);
  let packSel=mk('select');packSel.setAttribute('aria-label',L('Пакет аудиоэффектов','Audio effect pack'));for(let p of packs){let op=mk('option','',L(...p.name));op.value=p.id;packSel.append(op)}packSel.value=selectedPack;packSel.onchange=()=>{selectedPack=packSel.value;paint()};box.append(packSel);
  let grid=mk('div','rpack');for(const p of all.filter(p=>p.pack===selectedPack)){let b=button(L(p.ru,p.en),()=>mutate(o=>o.audio04={...p.values,preset:p.id,enabled:true}),'rpreset');b.disabled=locked;b.title=L(p.dr,p.de);b.setAttribute('aria-pressed',String(f.preset===p.id));b.dataset.audioPreset=p.id;grid.append(b)}box.append(grid);
  field(box,'pitch','Тон','Pitch',-12,12,.5,L(' пт',' st'),0,f,set);box.querySelector('[data-field=pitch]').title=L('Высота тона в полутонах; длительность сохраняется','Pitch in semitones; duration is preserved');
  let det=mk('details'),key=typ+':'+target.id;det.open=opened.has(key);det.ontoggle=()=>{if(det.open)opened.add(key);else opened.delete(key)};det.append(mk('summary','',L('Эквалайзер, динамика и пространство','EQ, dynamics and space')));
  for(const opt of [
   ['gain','Выход','Output',-24,12,.5,' dB',0],['low','Низ','Bass',-16,16,.5,' dB',0],['mid','Середина','Mid',-16,16,.5,' dB',0],['high','Верх','Treble',-16,16,.5,' dB',0],
   ['ratio','Сжатие','Ratio',1,16,.25,':1',1],['threshold','Порог','Threshold',-48,-2,1,' dB',-18]
  ])field(det,...opt,f,set);
  let sel=mk('select');sel.setAttribute('aria-label',L('Тип пространства','Space type'));for(let [k,r,e] of [['none','Без пространства','No space'],['room','Комната','Room'],['hall','Зал','Hall'],['echo','Эхо','Echo']]){let o=mk('option','',L(r,e));o.value=k;sel.append(o)}sel.value=f.room||'none';sel.onchange=()=>mutate(o=>{o.audio04={...(o.audio04||{}),room:sel.value,space:sel.value==='none'?0:(o.audio04?.space||.48),preset:null,enabled:true}});det.append(sel);
  if(f.room&&f.room!=='none'){field(det,'space','Отражения','Reflections',0,1,.01,'',0,f,set);if(f.room==='echo')field(det,'delay','Задержка','Delay',25,850,1,L(' мс',' ms'),210,f,set)}
  box.append(det);let ctrls=mk('div','rmonitor'),dry=button(L('▷ До','▷ Before'),()=>audition(typ,target.id,true)),wet=button(L('▶ После','▶ After'),()=>audition(typ,target.id,false)),off=button(L('Стоп','Stop'),()=>stopPreview(),'rstop');
  dry.dataset.audition='dry';wet.dataset.audition='wet';off.dataset.audition='stop';off.disabled=!active;ctrls.append(dry,wet,off,button(L('Сброс','Reset'),()=>mutate(o=>delete o.audio04)));box.append(ctrls);
  box.append(mk('span','rmuted',L('Соло до 6 с с курсора. «До» обходит только выбранную стойку. Прослушка использует тот же микшер, что экспорт.','Solo up to 6 s from the playhead. Before bypasses this rack only. Monitoring uses the export mixer.')));
  const s=mk('div','rstatus',last.msg);s.role='status';s.dataset.phase=last.phase;box.append(s);
  if(locked)box.querySelectorAll('input,select,.rpreset').forEach(n=>n.disabled=true);
 }paint()}
const opened=new Set();
window.RedconAudio04={panel:(host,c)=>renderPanel(host,c,null),panelTrack:(host,id)=>renderPanel(host,null,id),stopPreview,stop:stopPreview,audition,presets:all,packs};
// If the inspector disappears after selection/project/tab changes, stop the old solo audition.
let inspectTimer;const inspect=()=>{if(!active)return;clearTimeout(inspectTimer);inspectTimer=setTimeout(()=>{if(!active)return;const [ty,...rest]=active.split(':'),id=rest.join(':');if(![...document.querySelectorAll('.ra04')].some(n=>n.dataset.scope===ty&&n.dataset.target===id))stopPreview()},120)};
const details=document.getElementById('details');if(details)new MutationObserver(inspect).observe(details,{childList:true,subtree:true});
window.addEventListener('beforeunload',()=>{if(player)player.pause()});document.addEventListener('play',e=>{if(active&&e.target!==player&&e.target?.matches?.('audio,video'))stopPreview()},true);
})();
