/* ZERO · selection and remappable physical editing keys. No dependence on keyboard language. */
(()=>{'use strict';
const R=window.ZeroCmd; if(!R)return;
const T5=(r,e)=>tr(r,e),held=new Set();let primary=null,anchor=null,changing=false,blade=false,dragBox=null;
const ids=()=>{if(sel!==primary){held.clear();primary=sel; if(sel)held.add(sel)}const clips=new Map(P.clips.map(c=>[c.id,c]));const lock=new Set(P.tracks.filter(t=>t.locked).map(t=>t.id));return [...held].filter(i=>clips.has(i)&&!lock.has(clips.get(i).track))};
function paint(){const wanted=new Set(ids());for(const node of $('tracks').querySelectorAll('.clip[data-id]')){const has=wanted.has(node.dataset.id);node.classList.toggle('z-selected05',has);node.classList.toggle('selected',has);node.setAttribute('aria-selected',String(has))}}
function set(list,preferred){const valid=new Set(),locked=new Set(P.tracks.filter(t=>t.locked).map(t=>t.id));for(const c of P.clips)if(!locked.has(c.track))valid.add(c.id);
 held.clear();for(const i of list||[])if(valid.has(i))held.add(i);primary=sel=held.has(preferred)?preferred:held.values().next().value||null;
 if(!primary)anchor=null;else if(!anchor||!valid.has(anchor))anchor=primary;
 paint();return [...held]}
function notify(list,preferred,keepAnchor=false){const old=anchor;set(list,preferred);anchor=keepAnchor&&old?old:primary;if(sel)tlTrack=C()?.track;tlJoin=null; changing=true;
 try{inspector();document.dispatchEvent(new CustomEvent('redcon:selection',{detail:{clipId:sel,trackId:C()?.track,ids:[...held]}}));$('split').disabled=!sel;$('del').disabled=!held.size}finally{changing=false}paint()}
window.ZeroSelection={ids,set,notify,has:id=>ids().includes(id),get primary(){return primary},get tool(){return blade?'blade':'select'}};
document.addEventListener('redcon:selection',e=>{if(changing)return;const id=e.detail?.clipId;if(!id){set([],null);return}if(!held.has(id)||sel!==primary)set([id],id);anchor=id;paint()});
const observed=new MutationObserver(rs=>{if(rs.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches('.clip,.trackRow')||n.querySelector?.('.clip')))))paint()});observed.observe($('tracks'),{subtree:true,childList:true});
function unlocked(){const locked=new Set(P.tracks.filter(t=>t.locked).map(t=>t.id));return P.clips.filter(c=>!locked.has(c.track))}
function bind(id,title,shortcut,enabled,run,group='edit',isUndo=false){if(!R.has(id))R.register({id,title,shortcut,enabled,run,group,undo:isUndo})}
const why=()=>ids().length?true:T5('Выберите клипы на незаблокированных дорожках','Select clips on unlocked tracks'),always=()=>true;
bind('selectAll',{ru:'Выделить все клипы',en:'Select all clips'},'Ctrl+A',()=>unlocked().length?true:T5('Нет доступных клипов','No selectable clips'),()=>{let l=unlocked().map(c=>c.id);notify(l,l.includes(sel)?sel:l[0]);status(T5('Выбрано клипов: ','Clips selected: ')+l.length)});
bind('selectNone',{ru:'Снять выделение',en:'Clear selection'},'Esc',always,()=>notify([],null));
bind('selectRight',{ru:'Выделить правее курсора',en:'Select right of playhead'},'',always,()=>notify(unlocked().filter(c=>c.start>=pos).map(c=>c.id)));
bind('delete',{ru:'Удалить выбранное',en:'Delete selected'},'Del',why,()=>{let chosen=new Set(ids());change(()=>{P.clips=P.clips.filter(c=>!chosen.has(c.id));set([],null)})},'edit',true);
for(let [id,b,label,en,key] of [['toolSelect',false,'Выбор','Select tool','A'],['toolBlade',true,'Лезвие','Blade','B']])bind(id,{ru:label,en},key,always,()=>{blade=b;$('tracks').classList.toggle('z-blade05',b);document.dispatchEvent(new CustomEvent('zero:tool',{detail:{tool:id}}));status(T5(label,en))},'timeline');
const selclip=e=>e.target?.closest?.('.clip[data-id]');
document.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest?.('button,input,textarea,select,[contenteditable],.tl-join,[data-z-keyframe],[data-volume05],.a14-handles'))return;let n=selclip(e);
 if(n&&$('tracks').contains(n)){const cid=n.dataset.id,c=P.clips.find(s=>s.id===cid);if(!c)return;
 const locked=T(c.track)?.locked, mod=e.ctrlKey||e.metaKey;if(locked){e.preventDefault();e.stopImmediatePropagation();status(T5('Дорожка заблокирована','Track locked'));return}
 if(mod||e.shiftKey||blade&&!e.target.closest('.handle')){e.preventDefault();e.stopImmediatePropagation();let old=ids();
 if(e.shiftKey){let a=P.clips.find(s=>s.id===anchor)||c;let list=unlocked().filter(s=>s.start>=Math.min(a.start,c.start)&&s.start<=Math.max(a.start,c.start)&&(a.track!==c.track||s.track===c.track)).map(x=>x.id);notify(mod?[...new Set([...old,...list])]:list,cid,true)}
 else if(mod){let l=old.includes(cid)?old.filter(x=>x!==cid):[...old,cid];notify(l,l.includes(cid)?cid:l.at(-1),true)}
 else{notify([cid],cid);let lane=n.closest('.lane');seek(snap(tlMillis(e,lane)));R.exec('split',{clipId:cid})}
 return}
 // Legacy left-button drag owns trimming and single-clip moves; selection is mirrored before its history snapshot.
 if(oldPoint())return;set([cid],cid);anchor=cid;return;
 function oldPoint(){return e.target.closest('[data-gainkey],.zero-kf05,.audio-gain05')!=null}
 }
 const lane=e.target.closest?.('.lane');if(!lane||!$('tracks').contains(lane)||!e.target.matches('.lane,.tl-empty'))return;
 e.preventDefault();e.stopImmediatePropagation();if(dragBox)dragBox.cancel();stop();const x=e.clientX,y=e.clientY,prev=ids(),plus=e.ctrlKey||e.metaKey||e.shiftKey;let moved=false,box,ptr=e.pointerId;
 const move=v=>{if(v.pointerId!==ptr)return;let dx=v.clientX-x,dy=v.clientY-y;if(!moved&&Math.hypot(dx,dy)<5)return;if(!moved){moved=true;box=document.createElement('div');box.className='z-rect05';document.body.append(box)}
 const left=Math.min(x,v.clientX),top=Math.min(y,v.clientY),right=Math.max(x,v.clientX),bottom=Math.max(y,v.clientY);Object.assign(box.style,{left:left+'px',top:top+'px',width:(right-left)+'px',height:(bottom-top)+'px'});
 const touched=[];for(let l of $('tracks').querySelectorAll('.lane[data-tid]')){let b=l.getBoundingClientRect();if(bottom<=b.top||top>=b.bottom||T(l.dataset.tid)?.locked)continue;let st=(left-b.left)/px*1000,en=(right-b.left)/px*1000;for(let c of P.clips)if(c.track===l.dataset.tid&&c.start<en&&c.start+c.duration>st)touched.push(c.id)}
 set(plus?[...prev,...touched]:touched,touched.at(-1))};
 const clean=()=>{window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',end,true);window.removeEventListener('pointercancel',cancel,true);box?.remove();dragBox=null};
 const end=v=>{if(v.pointerId!==ptr)return;if(moved){move(v);notify(ids(),sel)}else{if(!plus)notify([],null);tlTrack=lane.dataset.tid;seek(clamp(snap(tlMillis(v,lane)),0,D()))}clean()};
 const cancel=()=>{notify(prev,prev.at(-1));clean()};dragBox={cancel};window.addEventListener('pointermove',move,true);window.addEventListener('pointerup',end,true);window.addEventListener('pointercancel',cancel,true)
},true);
const defaults={new:'Ctrl+KeyN',open:'Ctrl+KeyO',save:'Ctrl+KeyS',import:'Ctrl+KeyI',export:'Ctrl+KeyE',undo:'Ctrl+KeyZ',redo:'Ctrl+Shift+KeyZ',cut:'Ctrl+KeyX',copy:'Ctrl+KeyC',paste:'Ctrl+KeyV',duplicate:'Ctrl+KeyD',selectAll:'Ctrl+KeyA',selectNone:'Escape',delete:'Delete',toolSelect:'KeyA',toolBlade:'KeyB',split:'Ctrl+KeyB',splitAll:'Ctrl+Shift+KeyB',trimLeft:'KeyQ',trimRight:'KeyW',disable:'KeyV',marker:'KeyM',tapBeat:'Shift+KeyM',compound:'Alt+KeyG',group:'Ctrl+KeyG',ungroup:'Ctrl+Shift+KeyG',detach:'Ctrl+Shift+KeyS',play:'Space',jogBack:'KeyJ',jogStop:'KeyK',jogForward:'KeyL',prevFrame:'ArrowLeft',nextFrame:'ArrowRight',prev10:'Shift+ArrowLeft',next10:'Shift+ArrowRight',prevCut:'ArrowUp',nextCut:'ArrowDown',home:'Home',end:'End',zoomIn:'Ctrl+Equal',zoomOut:'Ctrl+Minus',fit:'Shift+KeyZ',fullscreen:'Ctrl+Shift+KeyF',speed:'Ctrl+KeyR'};
const names={new:'Новый проект',open:'Открыть проект',save:'Сохранить',import:'Импорт',export:'Экспорт',cut:'Вырезать',copy:'Копировать',paste:'Вставить',duplicate:'Дублировать',split:'Разделить',splitAll:'Разделить все дорожки',trimLeft:'Удалить слева от курсора',trimRight:'Удалить справа от курсора',disable:'Отключить клип',marker:'Маркер',tapBeat:'Поставить бит',compound:'Составной клип',group:'Группа',ungroup:'Разгруппировать',detach:'Отсоединить / вернуть звук',play:'Пуск / пауза',jogBack:'Шаттл назад',jogStop:'Остановить шаттл',jogForward:'Шаттл вперёд',prevFrame:'Кадр назад',nextFrame:'Кадр вперёд',prev10:'Назад на 10 кадров',next10:'Вперёд на 10 кадров',prevCut:'Предыдущий стык',nextCut:'Следующий стык',home:'В начало',end:'В конец',zoomIn:'Увеличить таймлайн',zoomOut:'Уменьшить таймлайн',fit:'Вместить таймлайн',fullscreen:'Полный экран',speed:'Скорость'};
const physical=/^(?:Ctrl\+)?(?:Alt\+)?(?:Shift\+)?(?:Key[A-Z]|Digit[0-9]|F(?:[1-9]|1[0-9]|2[0-4])|Arrow(?:Left|Right|Up|Down)|Space|Enter|Escape|Home|End|PageUp|PageDown|Delete|Backspace|Equal|Minus|BracketLeft|BracketRight|Slash|Backslash|Comma|Period|Semicolon|Quote|Backquote|Insert|Numpad(?:Add|Subtract|[0-9]))$/;
const chord=e=>(e.ctrlKey||e.metaKey?'Ctrl+':'')+(e.altKey?'Alt+':'')+(e.shiftKey?'Shift+':'')+(e.code||'');
const pretty=s=>String(s||'').replace(/Key([A-Z])/g,'$1').replace(/Digit([0-9])/g,'$1').replace('ArrowLeft','←').replace('ArrowRight','→').replace('ArrowUp','↑').replace('ArrowDown','↓').replace('Equal','+').replace('Minus','−').replace('Escape','Esc').replace('Delete','Del');
let custom={},generation=0,armed=null,dialog,field,list,note;
const combined=()=>({...defaults,...custom}),shortcut=id=>pretty(combined()[id]);
function validateMap(obj){if(obj?.version!==1||!obj.bindings||Array.isArray(obj.bindings)||typeof obj.bindings!=='object')throw Error(T5('Неверный формат набора клавиш','Invalid shortcuts file'));let diff={};for(let [k,v] of Object.entries(obj.bindings)){if(!Object.hasOwn(defaults,k)||typeof v!=='string'||v&&!physical.test(v))throw Error(T5('Некорректная клавиша или команда','Invalid shortcut or command'));if(v!==defaults[k])diff[k]=v}const used=new Set();for(let v of Object.values({...defaults,...diff})){if(v&&used.has(v))throw Error(T5('Конфликт сочетаний: ','Shortcut conflict: ')+pretty(v));if(v)used.add(v)}return diff}
let saveChain=Promise.resolve();function persist(){let snapshot=JSON.stringify({version:1,bindings:custom});const rev=++generation;saveChain=saveChain.catch(()=>{}).then(async()=>{if(rev!==generation)return;await api('/api/zero/keymap/profile',{method:'POST',headers:{'Content-Type':'application/json'},body:snapshot})});saveChain.catch(e=>status(e.message));try{localStorage.setItem('zero.keymap05',snapshot)}catch{};document.dispatchEvent(new Event('zero:shortcuts'))}
function assign(id,v){const other=Object.entries(combined()).find(([k,sv])=>k!==id&&v&&sv===v);if(other)throw Error(T5('Занято: ','In use: ')+(R.info(other[0]).exists?R.info(other[0]).title:names[other[0]]||other[0]));custom=validateMap({version:1,bindings:{...custom,[id]:v}});persist()}
function title(id){let x=R.info(id);return x.exists?x.title:(names[id]||id)}
function openKeys(){if(!dialog){dialog=el('dialog','z-keys05');dialog.id='zeroKeysDialog';document.body.append(dialog)}if(dialog.open)return;dialog.replaceChildren();let head=el('div','z-khead05'),h=el('h2','',T5('Клавиши монтажа','Editing shortcuts')),close=btn('×',()=>dialog.close(),T5('Закрыть','Close'));head.append(h,close);field=el('input');field.type='search';field.autocomplete='off';field.placeholder=T5('Найти команду или клавишу','Find command or shortcut');field.setAttribute('aria-label',field.placeholder);list=el('div','z-keylist05');note=el('div','z-knote05',T5('Нажмите сочетание в строке, затем новые клавиши. Esc отменяет запись.','Click a shortcut, then press new keys. Esc cancels recording.'));note.setAttribute('role','status');let foot=el('div','z-kfoot05');let f=el('input');f.type='file';f.accept='.json';f.hidden=true;f.onchange=async()=>{let blob=f.files[0];f.value='';if(!blob)return;try{if(blob.size>28000)throw Error(T5('Набор слишком большой','File too large'));let m=validateMap(JSON.parse(await blob.text()));custom=m;persist();paintKeys();note.textContent=T5('Набор импортирован','Shortcuts imported')}catch(e){note.textContent=e.message}};foot.append(btn(T5('Сбросить набор','Reset all'),()=>{custom={};armed=null;persist();paintKeys();note.textContent=T5('Восстановлены стандартные клавиши','Restored defaults')}),btn(T5('Импорт JSON','Import JSON'),()=>f.click()),btn(T5('Экспорт JSON','Export JSON'),()=>dl(new Blob([JSON.stringify({version:1,bindings:combined()},null,2)],{type:'application/json'}),'ZERO-shortcuts.json')),f);dialog.append(head,field,list,note,foot);field.oninput=paintKeys;dialog.onclose=()=>{armed=null};dialog.showModal();field.focus();paintKeys()}
function paintKeys(){list.replaceChildren();const q=(field.value||'').trim().toLowerCase();for(let [id,v] of Object.entries(combined())){const name=title(id);if(q&&!((name+' '+pretty(v)+' '+id).toLowerCase().includes(q)))continue;let row=el('div','z-keyrow05'),b=btn(armed===id?T5('Нажмите клавиши…','Press keys…'):pretty(v)||T5('Нет','None'),()=>{armed=id;paintKeys();list.querySelector('[data-bind="'+id+'"]')?.focus()});b.dataset.bind=id;b.setAttribute('aria-label',name+' · '+(pretty(v)||'—'));let d=btn('×',()=>{assign(id,'');armed=null;paintKeys()},T5('Снять назначение','Unassign shortcut'));row.append(el('span','',name),b,d);list.append(row)}}
function keydown(e){
 if(!armed&&!e.isComposing&&!window.ZeroHome?.active){
  // The transport owns plain Space in the editor, including controls retaining pointer focus.
  // Keep text entry, record, the source viewer, menus and modal shortcuts local.
  const target=e.target;
  if(e.code==='Space'&&chord(e)==='Space'&&combined().play==='Space'&&
     target.closest?.('.library,#details,#audioDetail14,#zeroMixer05,.fxPanel15,.timeline,.studio-header,.monitor')&&
     !$('take14')&&$('srcViewer').hidden&&!target.isContentEditable&&
     !target.closest('textarea,input:not([type=number],[type=range],[type=checkbox],[type=button],[type=radio]),[role=textbox],[role=searchbox],[role=menuitem]')&&
     !document.querySelector('dialog[open]:not(#audioDetail14,#zeroMixer05,.fxPanel15),[role=menu]:not([hidden])')){
   e.preventDefault();e.stopImmediatePropagation();
   if(!e.repeat)R.exec('play',{event:e});
   return
  }
  if(window.ZeroBin15?.key(e)){e.preventDefault();e.stopImmediatePropagation();return}
 }
 if(!e.isComposing&&!armed&&(e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.code==='KeyA'&&!e.target.closest?.('input:not([type=range]):not([type=checkbox]),textarea,[contenteditable=true],[role=textbox],.zeroSetting05 pre,.error-log')){
  e.preventDefault();e.stopImmediatePropagation();
  if(!window.ZeroHome?.active&&!document.querySelector('dialog[open]'))R.exec('selectAll',{event:e});
  return
 }
if(document.getElementById('take14')&&['Escape','Space'].includes(e.code))return;
 if(e.target?.closest?.('[data-fade]')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.code))return;
 if(window.ZeroPlayer05?.canvasKey(e))return;if(dialog?.open){if(!armed)return;if(['Control','Shift','Alt','Meta','AltGraph'].includes(e.key))return;e.preventDefault();e.stopImmediatePropagation();if(e.code==='Escape'){armed=null;paintKeys();return}let v=chord(e);try{assign(armed,v);armed=null;note.textContent=T5('Назначение сохранено','Shortcut saved')}catch(x){note.textContent=x.message}paintKeys();return}
 if(e.target?.closest?.('.k05-strip')&&(e.ctrlKey||e.metaKey)&&['KeyC','KeyV'].includes(e.code))return;
 if(e.isComposing||document.querySelector('dialog[open]')||window.ZeroHome?.active||e.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox],[role=separator],[role=menu],[role=menuitem]')||document.querySelector('[role=menu]:not([hidden])'))return;
 if(window.redconTimelineDragging&&e.code==='Escape')return;
 if(dragBox&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();dragBox.cancel();return}
 if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!$('srcViewer').hidden&&['Space','ArrowLeft','ArrowRight','Home','End'].includes(e.code))return;
 let c=chord(e);if(e.code==='NumpadAdd'||e.code==='NumpadSubtract')c=c.replace(e.code,e.code==='NumpadAdd'?'Equal':'Minus');const entry=Object.entries(combined()).find(([_,v])=>v===c);if(!entry)return;
 if(e.code==='Space'&&e.target.closest?.('button')&&e.target!==$('play'))return;
 if(e.repeat&&['play','compound','uncompound','detach','delete','paste','split','splitAll'].includes(entry[0])){e.preventDefault();return}
 e.preventDefault();e.stopImmediatePropagation();R.exec(entry[0],{event:e})}
window.addEventListener('keydown',keydown,true);
function install(){for(let [id,elid] of Object.entries({new:'new',open:'open',save:'save',export:'export',marker:'marker',fullscreen:'fs'}))bind(id,names[id],pretty(defaults[id]),always,()=>$(elid)?.click(),'app',id==='marker');
 bind('split',names.split,pretty(defaults.split),()=>C()&&!T(C().track)?.locked?true:T5('Выберите незаблокированный клип','Select an unlocked clip'),()=>split(),'timeline',true);
 bind('play',names.play,'Space',always,()=>play(),'player');for(let [id,d] of [['prevFrame',-1],['nextFrame',1],['prev10',-10],['next10',10],['home',0],['end',0]])bind(id,names[id],pretty(defaults[id]),always,()=>{stop();seek(id==='home'?0:id==='end'?D():Math.round((Math.round(pos/frame())+d)*frame()));tlReveal(pos)},'player');
 for(let id of ['prevCut','nextCut'])bind(id,names[id],pretty(defaults[id]),always,()=>{let bounds=P.clips.flatMap(c=>[c.start,c.start+c.duration]);let p=id==='prevCut'?Math.max(0,...bounds.filter(s=>s<pos-.5)):Math.min(D(),...bounds.filter(s=>s>pos+.5));stop();seek(p);tlReveal(p)},'player');
 for(let [id,delta] of [['zoomOut',.8],['zoomIn',1.25],['fit',0]])bind(id,names[id],pretty(defaults[id]),always,()=>delta?tlSetZoom(px*delta):tlSetZoom(tlFit(),0,0),'view');
 $('keys').onclick=openKeys;document.addEventListener('click',e=>{if(e.target.closest?.('#del')){e.preventDefault();e.stopImmediatePropagation();R.exec('delete')}},true)}
window.ZeroKeys={shortcut,open:openKeys,assign,chord,bindings:combined,defaults:{...defaults},flush:()=>saveChain};
try{custom=validateMap(JSON.parse(localStorage.getItem('zero.keymap05')||'{"version":1,"bindings":{}}'))}catch{}
const prefEpoch=generation;api('/api/zero/keymap/profile').then(r=>r.json()).then(j=>{if(generation===prefEpoch){custom=validateMap(j);document.dispatchEvent(new Event('zero:shortcuts'))}}).catch(()=>{});
const css=el('style');css.textContent='.z-selected05{outline:2px solid #99f1d3!important;outline-offset:-2px}.z-rect05{position:fixed;z-index:90;pointer-events:none;border:1px solid #9ce8d2;background:#5cddba2e}.z-blade05 .clip{cursor:crosshair}.z-keys05{background:#18221f;color:#e6efe9;border:1px solid #42564d;border-radius:11px;width:min(550px,90vw);box-sizing:border-box;padding:18px}.z-khead05,.z-kfoot05,.z-keyrow05{display:flex;align-items:center;gap:8px}.z-khead05{justify-content:space-between}.z-khead05 h2{margin:0 0 8px}.z-keys05 input[type=search]{width:100%;padding:7px}.z-keylist05{height:min(45vh,400px);overflow:auto;margin-top:8px}.z-keyrow05{padding:4px 1px;border-bottom:1px solid #334239}.z-keyrow05 span{flex:1}.z-keyrow05 [data-bind]{min-width:100px;font-variant-numeric:tabular-nums}.z-knote05{padding:8px 0;color:#b9d4c6;min-height:1.5em}.z-kfoot05{justify-content:flex-end}';document.head.append(css);install()
})();
