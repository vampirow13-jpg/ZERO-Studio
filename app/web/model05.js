/* ZERO command service. Bindings and palettes call the same invocation path. */
(()=>{'use strict';
const commands=new Map(), listeners=new Set();
const fire=()=>{for(const f of listeners)try{f()}catch(e){console.warn(e)}};
const ids=()=>{const list=window.ZeroSelection?.ids?.();return [...new Set(Array.isArray(list)?list:(sel?[sel]:[]))]};
function context(o={}) {
 const project=o.project||P, selection=Array.isArray(o.ids)?o.ids:Array.isArray(o.selection)?o.selection:ids();
 const clipId=o.clipId!==undefined?o.clipId:(o.clip?.id??sel??selection[0]??null);
 const clip=o.clip!==undefined?o.clip:(project.clips||[]).find(c=>c.id===clipId)||null;
 const trackId=o.trackId!==undefined?o.trackId:(o.track?.id??clip?.track??null);
 const track=o.track!==undefined?o.track:(project.tracks||[]).find(t=>t.id===trackId)||null;
 const assetId=o.assetId!==undefined?o.assetId:(o.asset?.id??clip?.asset??null);
 const asset=o.asset!==undefined?o.asset:(project.assets||[]).find(a=>a.id===assetId)||null;
 return {...o,project,clip,clipId,track,trackId,asset,assetId,ids:selection,selection,kind:o.kind??(clip?.kind==='text'?'text':asset?.kind||track?.kind||'empty'),pos:o.pos??pos,event:o.event||null};
}
function label(x,ctx){
 if(typeof x==='function')x=x(ctx);
 if(x&&typeof x==='object')return String(x[lang]||x.ru||x.en||'');
 return x==null?'':String(x);
}
function register(d){if(!d||typeof d.id!=='string'||!d.id||typeof d.run!=='function')throw Error('Неполное описание команды ZERO');
 commands.set(d.id,{enabled:()=>true,shortcut:'',undo:false,...d});fire();return d.id;
}
const missing=()=>tr('Команда не установлена','Command is not installed');
function info(id,c={}) {const d=commands.get(id);
 if(!d)return {id,title:id,exists:false,enabled:false,available:false,reason:missing(),shortcut:'',undo:false};
 const ctx=context(c);let e;
 try{e=typeof d.enabled==='function'?d.enabled(ctx):d.enabled}catch(_){e=tr('Недоступно в выбранном контексте','Unavailable in this context')}
 const active=e===true||e===undefined,reason=active?'':label(e===false?tr('Команда недоступна','Command unavailable'):e,ctx);
 return {id,title:label(d.title,ctx)||id,shortcut:label(d.shortcut,ctx),enabled:active,available:active,exists:true,reason,undo:d.undo,group:d.group||''};
}
function exec(id,o={}){const item=info(id,o);if(!item.enabled){status(item.reason);return false}
 const fn=commands.get(id).run;const fail=e=>{status(tr('Ошибка: ','Error: ')+(e?.message||e));return false};
 try{let v=fn(context(o));if(v&&typeof v.then==='function')return v.then(x=>x===undefined?true:x,fail);return v===undefined?true:v}catch(e){return fail(e)}}
function list(ctx={}){return Array.from(commands.keys(),id=>info(id,ctx))}
window.ZeroCmd={register,exec,info,list,context,has:id=>commands.has(id),subscribe:f=>{listeners.add(f);return()=>listeners.delete(f)}};
window.ZeroTime={ticksPerSecond:240000,toTicks:ms=>Math.round(ms*240),fromTicks:t=>t/240,
 frameTick:(i,n,d=1)=>Math.round(i*240000*d/n),tickFrame:(t,n,d=1)=>Math.round(t*n/(240000*d))};
register({id:'undo',title:{ru:'Отменить',en:'Undo'},shortcut:'Ctrl+Z',group:'edit',enabled:()=>undo.length?true:tr('История пуста','History is empty'),run:()=>historyAction(false)});
register({id:'redo',title:{ru:'Повторить',en:'Redo'},shortcut:'Ctrl+Shift+Z',group:'edit',enabled:()=>redo.length?true:tr('Нечего повторять','No redo available'),run:()=>historyAction(true)});
})();
