/* ZERO • bounded background range actions, available through the common command service. */
(()=>{'use strict';
const words=(a,b)=>tr(a,b), deep=x=>structuredClone(x);
let active=null;
function sourceAt(c,t){if(window.ZeroSpeed?.sourceAt)return window.ZeroSpeed.sourceAt(c,t);return (+c.in||0)+t*(Number(c.speed)||1)}
function mirror(c,d){ZeroCurves.mirror(c,d)}
function enable(ctx,still){let c=ctx.clip,a=ctx.asset,t=ctx.track;
 if(!c||!a)return words('Выберите один клип с исходным файлом','Select a file-backed clip');
 if(t?.locked)return words('Дорожка заблокирована','Track is locked');
 if(still?a.kind!=='video':!['video','audio'].includes(a.kind))return words(still?'Нужно исходное видео':'Нужен аудио- или видеоклип',still?'Video required':'Video or audio required');
 if(still&&!(ctx.pos>=c.start&&ctx.pos<c.start+c.duration))return words('Поставьте курсор внутри видео','Put the playhead inside the video');
 if(active)return words('Уже идёт обработка. Её можно отменить.','A job is running. Cancel it first.');
 if(!window.ZeroSpeed?.sourceAt&&((Array.isArray(c.speedCurve)&&c.speedCurve.length)||(c.speed05?.points||[]).length))return words('Для кривой скорости сначала зафиксируйте скорость','Bake variable speed first');
 return true}
function buttons(){
 for(const id of ['reverse','freeze']){let b=document.querySelector('[data-range05="'+id+'"]');if(!b)continue;
 let v=ZeroCmd.info(id);b.title=v.title+(v.reason?' · '+v.reason:'');b.setAttribute('aria-label',v.title);b.disabled=!v.enabled;b.querySelector('.range05-label').textContent=v.title;}
}
function toast(){let box=document.createElement('div');box.className='range05-progress';box.setAttribute('role','status');
 Object.assign(box.style,{position:'fixed',zIndex:'12000',right:'16px',bottom:'40px',display:'grid',gridTemplateColumns:'1fr auto',gap:'6px 14px',padding:'13px 15px',border:'1px solid #456160',borderRadius:'9px',background:'#20282c',color:'#eff9fa',boxShadow:'0 8px 25px #0006',fontSize:'12px',minWidth:'255px'});
 let label=el('b','',words('Подготовка','Preparing')),meter=document.createElement('progress');meter.max=1;meter.value=0;meter.style.width='100%';meter.style.accentColor='#5ee0ca';
 let cancel=btn(words('Отменить','Cancel'),async()=>{if(active?.id){await api('/api/zero/reverse/cancel?id='+encodeURIComponent(active.id),{method:'POST',body:'{}'});cancel.disabled=true}});
 cancel.style.gridRow='1 / span 2';cancel.style.gridColumn='2';box.append(label,meter,cancel);document.body.append(box);return {label,meter,box};
}
async function request(mode,req){
 const u=toast();active={};buttons();try{let st=await(await api('/api/zero/reverse/'+mode,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(req)})).json();active.id=st.id;
 for(;;){u.label.textContent=st.stage+' · '+Math.round(100*st.progress)+'%';u.meter.value=st.progress;if(st.status==='done')return st.result;if(st.status==='error')throw Error(st.error);if(st.status==='cancelled'){status(words('Обработка отменена, исходник не изменён','Cancelled; source unchanged'));return null}
 await new Promise(r=>setTimeout(r,150));st=await(await api('/api/zero/reverse/job?id='+encodeURIComponent(active.id))).json()}
 }finally{u.box.remove();active=null;buttons()}}
const addAsset=a=>{if(!P.assets.some(x=>x.id===a.id))P.assets.push(a)};
const select=id=>{sel=id;window.ZeroSelection?.set?.([id],id)};
const fingerprint=c=>JSON.stringify([c.id,c.asset,c.track,c.in,c.start,c.duration,c.speed,c.speedCurve,c.speed05]);
function guarded(id,mark){let c=P.clips.find(x=>x.id===id);if(!c||T(c.track)?.locked||fingerprint(c)!==mark){status(words('Клип изменён в процессе расчёта. Исходник не заменён.','Clip changed while processing; not replaced.'));return null}return c}
async function reverse(ctx){let c=ctx.clip,mark=fingerprint(c);if(c.reverse05?.original){change(()=>{
 let orig=c.reverse05;if(orig.speedOriginal&&window.ZeroSpeed){let k=orig.speedOriginal,off=Math.max(0,k.duration-(c.in||0)-c.duration);mirror(c,c.duration);Object.assign(c,{asset:orig.original,speed:k.speed,preservePitch:k.preservePitch});ZeroSpeed.sliceInto(c,k,off,c.duration);delete c.reverse05;c.reversed=false;select(c.id);return}const rate=Math.abs(Number(c.speed)||1),end=orig.sourceIn+orig.sourceDuration;
 c.asset=orig.original;c.in=Math.max(0,end-((c.in||0)+c.duration*rate));delete c.reverse05;c.reversed=false;mirror(c,c.duration);select(c.id)});status(words('Возвращён оригинальный источник','Original source restored'));return}
 let proj=window.ZeroSpeed?.projected(c)||c,proxy=proj!==c,start=proxy?(proj.in||0):sourceAt(c,0),end=proxy?start+c.duration:sourceAt(c,c.duration);let result=await request('start',{assetId:proj.asset,fps:P.fps,sourceIn:start,duration:Math.min(Math.max(0,end-start),(A.get(proj.asset)?.duration||end)-start)});
 if(!result)return; c=guarded(c.id,mark);if(!c)return;
 change(()=>{addAsset(result.asset);c.reverse05={original:c.asset,sourceIn:result.sourceIn,sourceDuration:result.sourceDuration};if(proxy){c.reverse05.speedOriginal={in:c.in||0,duration:c.duration,speed:c.speed,preservePitch:c.preservePitch,speed05:structuredClone(c.speed05)};delete c.speed05;c.speed=1;c.preservePitch=true}c.asset=result.asset.id;c.in=0;c.reversed=true;mirror(c,c.duration);select(c.id)});
 status(words('Реверс применён. Повторный вызов вернёт оригинал.','Reversed. Run again to restore the source.'))}
function keySlice(c,start,len){
 if(window.ZeroEdit?.slice)return ZeroEdit.slice(c,start,len);
 const r=deep(c);
 if(c.motion04&&window.RedconMotion04)r.motion04=RedconMotion04.slice(c,start,len);
 if(c.keys?.length){let p=keypos(c,start);r.keys=[{t:0,...p},...c.keys.filter(k=>k.t>start&&k.t<start+len).map(k=>({...k,t:k.t-start})),{t:len,...keypos(c,start+len)}]}
 return r;
}
async function freeze(ctx){let c=ctx.clip,mark=fingerprint(c),dt=Math.max(0,Math.min(c.duration-.001,ctx.pos-c.start));const cut=c.start+dt,source=sourceAt(c,dt),ms=Math.round(1000*(window.ZeroSettings?.values?.freezeSeconds??3));
 let proj=window.ZeroSpeed?.projected(c)||c;let res=await request('freeze',{assetId:proj.asset,sourceTime:Math.min((A.get(proj.asset)?.duration||ctx.asset.duration)-.001,proj!==c?(proj.in||0)+dt:source)});
 if(!res)return;c=guarded(c.id,mark);if(!c)return;
 change(()=>{addAsset(res.asset);
 let links=new Set(P.clips.filter(x=>x.track===c.track&&x.start>=cut).map(x=>x.linkId||x.groupId).filter(Boolean));if(c.linkId)links.add(c.linkId);
 for(let x of P.clips)if(x!==c&&x.start>=cut&&!T(x.track)?.locked&&(x.track===c.track||links.has(x.linkId)||links.has(x.groupId)))x.start+=ms;
 let old=deep(c),right=keySlice(old,dt,old.duration-dt);right.id=dt>0?uid():old.id;right.start=cut+ms;right.duration=old.duration-dt;right.in=source; delete right.join;
 if(dt>0){Object.assign(c,keySlice(old,0,dt),{duration:dt});P.clips.push(right)}else Object.assign(c,right);
 let still=deep(old);Object.assign(still,{id:uid(),asset:res.asset.id,start:cut,duration:ms,in:0,speed:1,reversed:false,muted:true});
 for(const k of ['join','linkId','reverse05','speedCurve','speed05','keys','groupId','fadeIn','fadeOut'])delete still[k];
 if(old.keys?.length)Object.assign(still,keypos(old,dt));
 window.ZeroVisualKeys?.freeze(still,old,dt);
 if(still.motion04&&window.RedconMotion04)still.motion04={enabled:true,keys:[{t:0,...RedconMotion04.at(old,dt)}]};
 P.clips.push(still);select(still.id);});
 seek(cut);status(words('Вставлен точный кадр на ','Inserted the playhead frame for ')+(ms/1000).toLocaleString(lang==='ru'?'ru-RU':'en-US')+words(' с',' s'))}
function init(){if(!window.ZeroCmd)return;
 ZeroCmd.register({id:'reverse',title:ctx=>ctx.clip?.reverse05?.original?words('Вернуть прямой ход','Restore forward'):words('Реверс','Reverse'),group:'edit',undo:true,enabled:ctx=>enable(ctx,false),run:reverse});
 ZeroCmd.register({id:'freeze',title:()=>words('Стоп-кадр','Freeze frame'),group:'edit',undo:true,enabled:ctx=>enable(ctx,true),run:freeze});
 let anchor=$('del');if(anchor)for(const [id,path] of [['freeze','M3 4h18v16H3z M9 8v8m6-8v8'],['reverse','M11 6 4 12l7 6zm9 0-7 6 7 6z']]){
 if(document.querySelector('[data-range05="'+id+'"]'))continue;
 let b=document.createElement('button');b.type='button';b.dataset.range05=id;b.className='zero-range-tool';b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="'+path+'"/></svg><span class="range05-label"></span>';b.querySelector('span').style.display='none';b.onclick=()=>ZeroCmd.exec(id);anchor.after(b)}
 buttons();document.addEventListener('redcon:selection',buttons);document.addEventListener('click',()=>setTimeout(buttons,0));document.addEventListener('keyup',buttons); document.addEventListener('pointerup',()=>setTimeout(buttons,0));
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
