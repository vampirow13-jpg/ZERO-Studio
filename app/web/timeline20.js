/* ZERO timeline: one 24 unit grid for edit commands and track controls. */
window.Timeline20=(()=>{
 'use strict';
 const icons={
 timeline:'M3 5h8v5H3zM14 5h7v5h-7zM3 14h5v5H3zM11 14h10v5H11z',
 toolSelect:'M4.2 3.2 20.5 10l-7.2 2.9-2.9 7.5zM13.2 13.1l6.7 6.7',
 toolBlade:'M3 21l1.1-5.5L16 3.6a2 2 0 0 1 2.8 0l1.6 1.6a2 2 0 0 1 0 2.8L8.5 19.9zM6 14l4 4M14 6l4 4M10.4 13.6l3.2-3.2',
 undo:'M9 5 3 10l6 5M3.5 10H14a6 6 0 0 1 6 6v2',
 redo:'M15 5l6 5-6 5M20.5 10H10a6 6 0 0 0-6 6v2',
 split:'M8.7 8.8 20.5 20M8.8 15.3 20.5 4M9.1 6.8a3.1 3.1 0 1 1-6.2 0 3.1 3.1 0 1 1 6.2 0ZM9.1 17.2a3.1 3.1 0 1 1-6.2 0 3.1 3.1 0 1 1 6.2 0Z',
 trimLeft:'M12 3v18M12 6h7a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 18h-7M2.5 12h6m-3-3 3 3-3 3',
 trimRight:'M12 3v18M12 6H5a1.5 1.5 0 0 0-1.5 1.5v9A1.5 1.5 0 0 0 5 18h7M21.5 12h-6m3-3-3 3 3 3',
 del:'M3.5 6.5h17M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l.85 12a2 2 0 0 0 2 2h6.3a2 2 0 0 0 2-2L18 7M10 10v7m4-7v7',
 reverse:'M11.2 5.8 3 12l8.2 6.2zM20.8 5.8 12.6 12l8.2 6.2z',
 crop05:'M6 2.8V16a2 2 0 0 0 2 2h13.2M2.8 6H16a2 2 0 0 1 2 2v13.2',
 rotate90:'M6 9a7.3 7.3 0 0 1 13-3L21 9m-5.5-.3h5.6V3.1M4.5 11.5h8a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z',
 mirror05:'M12 3v3m0 4v4m0 4v3M8.5 6 2 18h6.5zM15.5 6 22 18h-6.5z',
 freeze:'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM10 9v6m4-6v6',
 ripple:'M3 6h7v12H3zM21 6h-6m6 12h-6m6-6h-7m3-3-3 3 3 3',
 marker:'M5 21V4c5-3.6 9 3.5 15 0v10c-6 3.5-10-3.6-15 0',
 editActions05:'M4 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2zM12 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2zM20 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2z',
 title:'M3 8V4h12v4M9 4v16m-3 0h6m2-7h7m-3.5 0v7',
 caption:'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM6.5 11h3m3 0h5m-11 4h6m3 0h2',
 mic14:'M8.7 5.4a3.3 3.3 0 0 1 6.6 0V11a3.3 3.3 0 0 1-6.6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v3m-3.4 0h6.8',
 eyeTakes17:'M3 9.5V7a2 2 0 0 1 2-2h4l2.4 2.5H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM7.5 13v2m3-4v6m3-5v4m3-3v2',
 trackAdd:'M3 7.8 12 3l9 4.8-9 4.7zM3 12.4l8.8 4.5M3 17l8.6 4.4M18 13v8m-4-4h8',
 tlMagnet:'M4.5 4v8a7.5 7.5 0 1 0 15 0V4h-5v8a2.5 2.5 0 1 1-5 0V4zM5 8h4m6 0h4',
 linkMoves05:'M9 15l6-6M7.2 10.3l-2.5 2.5a4.6 4.6 0 0 0 6.5 6.5l2.5-2.5M10.3 7.2l2.5-2.5a4.6 4.6 0 0 1 6.5 6.5l-2.5 2.5',
 tlFit:'M3 5v14M21 5v14M6 12h12M9 9l-3 3 3 3m6-6 3 3-3 3',
 still17:'M3 9a2 2 0 0 1 2-2h3l2-3h4l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 eye15:'M4 19V9m0-4v-.5M9.5 19V5M15 19v-6m0-4v-.5M20 19V8',
 zoomOut:'M3.2 10.4a7.2 7.2 0 1 1 14.4 0 7.2 7.2 0 1 1-14.4 0zM15.8 15.8 21 21M7.4 10.4h6',
 zoomIn:'M3.2 10.4a7.2 7.2 0 1 1 14.4 0 7.2 7.2 0 1 1-14.4 0zM15.8 15.8 21 21M7.4 10.4h6m-3-3v6',
 extra:'M4 8l4 4-4 4m8-8 4 4-4 4M21 6v12',
 video:'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM10 9l5 3-5 3z',
 audio:'M2.5 10v4M6.3 7v10M10.1 3v18M14 8v8M17.9 5v14M21.5 10v4',
 text:'M4 9V5h16v4M12 5v14m-4 0h8',
 effect:'M10 4c1.1 6 2.5 7.2 8.5 8.5C12.5 14 11 15 10 21c-1.3-6-2.6-7-8.5-8.5C7.4 11 9 10 10 4ZM18.5 2v6m-3-3h6',
 eye:'M2 12c4.5-8.5 15.5-8.5 20 0-4.5 8.5-15.5 8.5-20 0zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 eyeOff:'M3 3l18 18M2 12a12.5 12.5 0 0 1 3.3-4.2m3.9-2.1A11.3 11.3 0 0 1 22 12a13 13 0 0 1-3 4m-3.8 2.3A11.5 11.5 0 0 1 2 12M10 10a2.8 2.8 0 0 0 4 4',
 lock:'M7.5 10V7a4.5 4.5 0 0 1 9 0v3M6.5 10h11a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-8A1.5 1.5 0 0 1 6.5 10zM12 14v3',
 unlock:'M7.5 10V7a4.5 4.5 0 0 1 8.6-2M6.5 10h11a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-8A1.5 1.5 0 0 1 6.5 10zM12 14v3',
 volume:'M3 9h4l5-4v14l-5-4H3zM15.5 9a4.3 4.3 0 0 1 0 6m3-9a8.5 8.5 0 0 1 0 12',
 mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
 cut:'M3 5l18 14V5L3 19z',
 fx:'M4 20.5c2 0 3-1 3.5-3.5L10 6.7C10.5 4.5 12 3.5 14 4M6 10h7m0 2 7 7m-7 0 7-7',
 clock:'M3 12a9 9 0 1 1 18 0 9 9 0 0 1-18 0zM12 7v5l3.5 2'
 };
 const bar=document.querySelector('.timeline .tools'),L=tr;
 const key=b=>b.dataset.zeroCmd||b.dataset.range05||b.dataset.x05cmd||b.id;
 Object.assign(tlPaths,icons);
 const make=k=>{const icon=tlIcon(k);icon.classList.add('ic20');return icon};
 function decorate(b,k){
  if(!b||!icons[k]||b.querySelector(':scope > svg.ic20'))return;
  const keep=Array.from(b.children).filter(n=>n.matches('span[data-ru],span.range05-label'));
  b.replaceChildren(make(k),...keep);b.dataset.icon20=k;
  if(b.title&&!b.hasAttribute('aria-label'))b.ariaLabel=b.title
 }
 function button(k,title,fn){
  const b=el('button');b.type='button';b.title=b.ariaLabel=title;b.onclick=fn;decorate(b,k);return b
 }
 const zoom=$('zoom'),lbl=zoom.closest('label'),wrap=el('div','zoomBar20');
 const minus=button('zoomOut',L('Уменьшить масштаб','Zoom out'),()=>tlZoomSlider11(px/1.3));
 const plus=button('zoomIn',L('Увеличить масштаб','Zoom in'),()=>tlZoomSlider11(px*1.3));
 const link=button('linkMoves05',L('Совместное перемещение связанных клипов','Move linked clips together'),()=>ZeroCmd.exec('linkMoves05'));
 link.id='timelineLink20';
 const extra=button('extra',L('Другие инструменты','More tools'),popup);extra.id='extraTools20';
 const fold=new Set(['reverse','crop05','rotate90','mirror05','freeze','still17','eyeTakes17']);
 let menu;
 function popup(){
  if(menu?.isConnected)return menu.dismiss();
  const items=Array.from(bar.querySelectorAll('button.fold20')).filter(b=>!b.hidden);
  const d=menu=el('div','toolMenu20');d.setAttribute('role','menu');
  extra.setAttribute('aria-expanded','true');
  for(const b of items){
   const title=b.getAttribute('aria-label')||b.title,x=button(b.dataset.icon20,b.title,()=>{close();b.click()});
   x.append(el('span','',title));x.disabled=b.disabled;x.setAttribute('role','menuitem');d.append(x)
  }
  document.body.append(d);const rect=extra.getBoundingClientRect();
  d.style.left=clamp(rect.left,6,innerWidth-d.offsetWidth-8)+'px';
  d.style.top=clamp(rect.bottom+3,6,innerHeight-d.offsetHeight-8)+'px';
  const abort=new AbortController(),opt={capture:true,signal:abort.signal};
  function close(){abort.abort();d.remove();extra.setAttribute('aria-expanded','false');menu=null}
  menu.dismiss=close;
  document.addEventListener('pointerdown',e=>{if(!d.contains(e.target)&&!extra.contains(e.target))close()},opt);
  document.addEventListener('keydown',e=>{
   if(e.code==='Escape'){e.preventDefault();close();extra.focus()}
   else if(e.code==='ArrowDown'||e.code==='ArrowUp'){
    e.preventDefault();const list=Array.from(d.querySelectorAll('button:enabled'));list[(list.indexOf(document.activeElement)+(e.code==='ArrowDown'?1:-1)+list.length)%list.length]?.focus()
   }
  },opt);
  window.addEventListener('resize',close,opt);d.querySelector('button:enabled')?.focus()
 }
 function sync(){
  const blade=window.ZeroSelection?.tool==='blade';
  for(const k of ['toolSelect','toolBlade']){
   bar.querySelector('[data-zero-cmd="'+k+'"]')?.setAttribute('aria-pressed',String(blade===(k==='toolBlade')))
  }
  link.setAttribute('aria-pressed',String(P?.linked05!==false));
  const label=Number(px.toFixed(px<1?3:1))+L(' пикс./с',' px/s');
  zoom.title=label;zoom.setAttribute('aria-valuetext',label);minus.disabled=px<=.012;plus.disabled=px>=720;
  zoom.style.setProperty('--zoom20',((px-.012)/(720-.012)*100)+'%')
 }
 function init(){
  bar.classList.add('editorTools20');bar.setAttribute('role','group');bar.ariaLabel=L('Монтаж на таймлайне','Timeline editing');
  decorate(bar.querySelector('.timelineTitle i'),'timeline');
  for(const b of bar.querySelectorAll(':scope > button')){
   if(b.dataset.icon20)continue;
   const k=key(b);decorate(b,k);if(fold.has(k))b.classList.add('fold20')
  }
  if(!wrap.isConnected){
   lbl.before(wrap);wrap.append(minus,lbl,plus);
   zoom.addEventListener('dblclick',()=>tlSetZoom(tlFit(),0,0));
   const r=$('ripple'),box=r.closest('label');
   r.after(make('ripple'));r.ariaLabel=box.title;r.title=box.title;box.after(link);
   extra.setAttribute('aria-haspopup','menu');extra.setAttribute('aria-expanded','false');
   $('editActions05').after(extra)
  }
  sync()
 }
 function enabled(c){
  if(c.enabled===false)return false;
  const a=c.audio05;
  return !!(c.kind==='effect'||c.filter||c.effect||c.look||c.color05?.enabled||
   [c.fx05,c.studioFX,c.packFX04].some(arr=>Array.isArray(arr)&&arr.some(x=>x&&x.enabled!==false&&x.amount!==0))||
   (a&&a.enabled!==false&&(a.input20&&a.input20.enabled!==false&&Object.values(a.input20).some(v=>typeof v==='number'&&v!==0)||
    a.normalize||a.studio19&&a.studio19.enabled!==false||a.preset14&&a.mix14!==0||a.chain15?.some(v=>v.mix14!==0))))
 }
 function head(h,t){
  h.dataset.track20=t.id;
  const fx=h.querySelector('.trackfx15');
  if(fx){
   decorate(fx,'fx');
   const n=P.clips.reduce((s,c)=>s+Number(c.track===t.id&&enabled(c)),0);
   fx.classList.toggle('used20',n>0);
   fx.title=fx.ariaLabel=L('Эффекты дорожки','Track effects')+' · '+t.name+(n?' · '+L('клипов с обработкой','processed clips')+' '+n:'')
  }
  decorate(h.querySelector('.a14-mic'),'mic14');
  const solo=h.querySelector('.za-track-solo');
  if(solo){solo.title=solo.ariaLabel=L('Слушать только эту дорожку','Solo track')+' · '+t.name}
  for(const [prop,ru,en] of [['locked','Разблокировать','Unlock'],['hidden','Показать','Show'],['muted','Включить звук','Unmute']]){
   const b=h.querySelector('[data-prop="'+prop+'"]');
   if(b){
    b.setAttribute('aria-pressed',String(!!t[prop]));
    if(t[prop])b.title=b.ariaLabel=L(ru,en)+' · '+t.name
   }
  }
  return h
 }
 function updateFX(c){
  const t=T(c.track);if(!t)return;
  const h=$('tracks').querySelector('.tl-head[data-track20="'+CSS.escape(t.id)+'"]');
  if(h)head(h,t)
 }
 function join(b,r,width){
  const j=r.join;if(!j)return;
  window.JoinTools20?.grips(b,r,width);
  const row=RedconStudioJoins.presets.find(v=>v.id===j.kind),kind=row?L(row.title,row.titleEn):j.kind;
  const time=(j.duration/1000).toFixed(2).replace(/0$/,'')+L(' с',' s');
  b.title=b.ariaLabel=[kind,time,b.getAttribute('aria-label')].join(' · ');
  if(j.overlay08&&width>=76){
   b.classList.add('named20');b.style.setProperty('--join-label20',Math.min(166,Math.floor(width)-6)+'px');
   if(width>=125&&kind)b.append(el('span','name20',kind));
   b.append(el('span','duration20',time))
  }
 }
 function ready(){
  init();
  document.addEventListener('zero:tool',sync);
  for(const h of $('tracks').querySelectorAll('.tl-head[data-kind]')){
   const lane=h.closest('.trackRow')?.querySelector('.lane'),track=lane&&T(lane.dataset.tid||lane.dataset.track);
   if(track)head(h,track)
  }
  if(window.ZeroHome?.id&&tlMounted)timeline()
 }
 if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',ready,{once:true});
 else queueMicrotask(ready);
 return {head,sync,join,updateFX,init}
})();
