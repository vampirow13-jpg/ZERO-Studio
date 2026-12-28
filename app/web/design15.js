'use strict';
window.Design15=(()=>{
 const L=tr;
 const definitions=[
  ['Редакция','Editorial','playfairdisplay','#f6f1e6','slide',{italic:true,tracking:1}],
  ['Ретро','Retro','pacifico','#fc72ae','bounce',{stroke:2,strokeColor:'#310a25',shadow:true,distance:5}],
  ['Техно','Tech','exo2','#9ce9fc','type',{glow:6,glowColor:'#008bc8',bold:true}],
  ['Блок','Block','rubikmonoone','#171715','zoom',{bubble:'plate',background:'#ffdc50',pad:14}],
  ['Письмо','Letter','caveat','#fff2dc','reveal',{bold:true,stroke:1,strokeColor:'#ffffff'}],
  ['Афиша','Poster','oswald','#ffffff','slide',{bold:true,case:'upper',tracking:2,shadow:true,distance:5}],
  ['Пиксель','Pixel','pressstart2p','#acff94','type',{stroke:2,strokeColor:'#15392e',unit:'char'}],
  ['Клуб','Club','unbounded','#16141c','bounce',{bubble:'pill',background:'#d5fc61',pad:16,bold:true}],
  ['Эфир','On air','russoone','#fff3e8','slide',{bubble:'banner',background:'#e44c51',pad:13}],
  ['Премьера','Premiere','greatvibes','#ffe0a2','fade',{glow:5,glowColor:'#b56631'}],
  ['Контур','Outline','jost','#202128','zoom',{stroke:3,strokeColor:'#f4f5f8',bold:true}],
  ['Журнал','Magazine','spectral','#fff3ed','reveal',{tracking:3,case:'upper'}],
  ['От руки','Ink','badscript','#fff9de','type',{unit:'char',shadow:true}],
  ['Комикс','Comic','rubik','#ffce71','bounce',{bold:true,italic:true,stroke:3,outer:6,strokeColor:'#1e142b',outerColor:'#ff593d'}],
  ['Дата','Dateline','ibmplexmono','#a3edd6','type',{bubble:'plate',background:'#152936',pad:14,unit:'char'}],
  ['Воздух','Air','comfortaa','#edeeff','wave',{glow:9,glowColor:'#9876ed'}],
  ['Кино','Cinema','cormorantgaramond','#e4d2ae','fade',{tracking:4,case:'upper',shadow:true}],
  ['Подпись','Byline','golostext','#faffff','slide',{bubble:'pill',background:'#1446ab',pad:17,bold:true}],
  ['Мел','Chalk','kurale','#f7f5ee','type',{stroke:1,strokeColor:'#d2dada'}],
  ['Сирень','Lilac','montserrat','#342646','zoom',{bubble:'plate',background:'#cfbaff',pad:12,bold:true}],
  ['Лайм','Lime','unbounded','#d5ff47','spring19',{bubble:'plate',background:'#17151f',pad:16,case:'upper',tracking:2}],
  ['Север','North','manrope','#bcf8ff','focus19',{glow:9,glowColor:'#08aaff',bold:true,tracking:3}],
  ['Киновечер','Matinee','playfairdisplay','#ffedce','iris19',{italic:true,shadow:true,distance:8,tracking:2}],
  ['Сканер','Scanline','ibmplexmono','#37ff93','scan19',{bubble:'plate',background:'#111b29',pad:13,tracking:2}],
  ['Выходной','Weekend','pacifico','#ffe586','swing19',{stroke:4,strokeColor:'#991151',shadow:true}],
  ['Плашка','Tag','rubik','#20243d','lift19',{bubble:'pill',pad:18,background:'#ffbf9d',bold:true}],
  ['Гранит','Granite','russoone','#efeadd','iris19',{outer:6,stroke:3,strokeColor:'#353a51',case:'upper'}],
  ['Скрин','Screen','oswald','#fe592e','scan19',{background:'#fff6e4',bubble:'plate',pad:10,case:'upper',tracking:3}],
  ['Письма','Letters','caveat','#fff1d7','lift19',{shadow:true,distance:4,bold:true}],
  ['Вспышка','Flash','rubikmonoone','#fafffe','spring19',{stroke:5,strokeColor:'#1c48ff',shadow:true,distance:9}],
  ['Сапфир','Sapphire','comfortaa','#f0f3ff','focus19',{bubble:'pill',background:'#424cc0',pad:18}],
  ['Угол','Tilt','montserrat','#fb6cb8','swing19',{case:'upper',stroke:3,strokeColor:'#3b152f',bold:true,italic:true}],
  ['Эпиграф','Epigraph','cormorantgaramond','#fff6ea','lift19',{tracking:3,shadow:true,italic:true}],
  ['Радар','Radar','golostext','#ecfdff','scan19',{glow:10,glowColor:'#12e0b1',tracking:3}],
  ['Карамель','Toffee','greatvibes','#ffdeb7','swing19',{stroke:2,strokeColor:'#6c252f',shadow:true}],
  ['Фестиваль','Festival','unbounded','#241521','iris19',{bubble:'plate',background:'#ff84a8',pad:18,case:'upper'}]
 ];
 const styles=definitions.map(([ru,en,fontFamily,color,entry,props],i)=>({
  id:'design15-'+i,ru,en,color,x:0,y:0,ratio:fontFamily==='pressstart2p'?.052:.075,
  props15:{fontFamily,text05:{entry,exit:'fade',unit:'word',...props}}
 }));
 const caps=[
  ['bold','Классика','Classic'],['light','Акцент','Highlight'],['sing','Караоке','Karaoke'],['pop','Появление','Pop'],
  ['flash','По слову','One word'],['box','Маркер','Box'],['quiet','Минимализм','Subtle'],['news','Новости','News'],['tape19', 'Лента', 'Tape'], ['terminal19', 'Терминал', 'Terminal'], ['coral19', 'Коралл', 'Coral'], ['ink19', 'Чернила', 'Ink'], ['duo19', 'Дуэт', 'Duo'], ['bracket19', 'Фокус', 'Focus']
 ];
 const config=id=>({preset15:id,size:id==='quiet'?3.5:id==='flash'?6:4.6,color:'#ffffff',boxed:['quiet','news','terminal19','ink19'].includes(id),box:id==='news'?'#163a66':'#121820',y:86});
 function marks(text,duration,source,begin=0){
  const words=text.trim().split(/\s+/);
  if(source?.length===words.length&&source.every((w,i)=>Number.isFinite(w.start)&&(!i||w.start>=source[i-1].start)))return source.map((w,i)=>i?clamp(w.start-begin,0,duration):0);
  return words.map((_,i)=>i*duration/words.length)
 }
 function fromCue(c,key=c.style05?.preset15||P.captionPreset15){
  const style={...config(key),...c.style05},duration=c.end-c.start;
  const out={kind:'text',caption06:true,text:c.text,x:(style.x??50)/100-.5,y:(style.y??86)/100-.5,fontSize:P.height*style.size/100,color:style.color,text05:{},duration};
  if(caps.some(r=>r[0]===key))out.caption16={mode:key,boxed:style.boxed,box:style.box,starts:marks(c.text,duration,c.words05||c.tokens,c.start)};
  return out
 }
 const cueIds=new WeakMap();
 function paint(ctx,c,t,w,h){
  const clip=fromCue(c);if(!clip.caption16)return false;
  if(!cueIds.has(c))cueIds.set(c,uid());
  clip.id='cue-'+cueIds.get(c);clip.cue16=true;
  return ZeroText05.paint(ctx,clip,clip,w,h,t-c.start)
 }
 // Cards draw title artwork, never the sample photograph used for grading.
 const tasks=[];let active=0;
 function pump(){
  while(active<2&&tasks.length){
   const {cv,p,resolve}=tasks.shift();
   if(!cv.isConnected){resolve(null);continue}active++;
   fetch('/api/zero/text/sheet',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)})
    .then(async r=>{if(!r.ok)throw Error('title card');return createImageBitmap(await r.blob())})
    .then(resolve).catch(()=>resolve(null)).finally(()=>{active--;pump()})
  }
 }
 function load(cv,p,front=false){return new Promise(resolve=>{const job={cv,p,resolve};front?tasks.unshift(job):tasks.push(job);pump()})}
 const watched=new Set();
 const watch=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){watch.unobserve(e.target);watched.delete(e.target);e.target.poster16?.()}
 },{rootMargin:'120px'});
 function art(cv,c,caption=false){
  const base={clip:c,width:720,height:410,preview:.75,first:0,count:1,fps:10,still16:caption?610:1000};
  let still=null,token=0,frame=0,strip=null,loading=false;
  const words=c.caption16?.starts.length||0;
  const draw=(out,im=still,i=0,n=1)=>{
   if(!im)return;
   const x=out.getContext('2d'),w=out.width,h=out.height,iw=im.width,ih=im.height/n;
   const factor=Math.min(w*.93/iw,h*.86/ih,caption?(c.caption16.mode==='flash'?h*.72:h*.77)/ih:h*.94/ih);
   x.clearRect(0,0,w,h);
   const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'#30343c');g.addColorStop(1,'#16191f');x.fillStyle=g;x.fillRect(0,0,w,h);
   x.drawImage(im,0,i*ih,iw,ih,(w-iw*factor)/2,(h-ih*factor)/2,iw*factor,ih*factor)
  };
  cv.poster16=async()=>{if(still||loading)return;loading=true;still=await load(cv,base);loading=false;if(still){draw(cv);cv.dataset.posterReady='1'}};
  queueMicrotask(()=>{
   for(const old of watched)if(!old.isConnected){watch.unobserve(old);watched.delete(old)}
   if(cv.isConnected){watched.add(cv);watch.observe(cv)}
  });
  const frames=async()=>{
   if(strip)return strip;
   const n=caption?words:6;
   return strip=load(cv,{...base,still16:undefined,count:n,fps:caption?2:6},true)
  };
  cv.addEventListener('pointerenter',async()=>{
   if(localStorage.getItem('zero.reduce06')==='1')return;
   const run=++token,im=await frames();if(!im||run!==token)return;
   let begin=performance.now();
   function tick(now){
    if(run!==token||!cv.isConnected)return;
    const n=caption?words:6,p=((now-begin)%1800)/1800;
    draw(cv,im,Math.min(n-1,Math.floor(p*n*(caption?1:1.55))),n);frame=requestAnimationFrame(tick)
   }
   frame=requestAnimationFrame(tick)
  });
  cv.addEventListener('pointerleave',()=>{token++;cancelAnimationFrame(frame);draw(cv)});
  cv.show16=async()=>{const id=cv._peekId06=Symbol(),im=await frames();if(id===cv._peekId06&&im)cv._current06=(out,p)=>draw(out,im,Math.min(5,Math.floor(p*9)),6)};
  return cv
 }
 function card(s,anim=false){
  const cv=el('canvas','typeCard16');cv.width=360;cv.height=206;
  const clip=anim?{...s,fontSize:74}:{...structuredClone(s.props15||{}),duration:3000,text:L(s.ru,s.en),color:s.color,fontSize:76};
  return art(cv,clip)
 }
 function menu(root){
  const wrap=el('div','cap15'),header=el('div','capHead15'),title=el('strong','',L('Стиль субтитров','Caption style'));
  const reset=btn(L('Сброс','Reset'),()=>apply(''));header.append(title,reset);
  const grid=el('div','capGrid15');wrap.append(header,grid);
  function apply(id){
   change(()=>{
    if(id)P.captionPreset15=id;else delete P.captionPreset15;
    for(const c of P.captions){
     if(!id){if(c.style05?.preset15)c.style05=c.style05.before15||{};continue}
     const before=c.style05?.before15||c.style05||{};
     c.style05={...before,...config(id),before15:before}
    }
    for(const c of P.clips){
     if(!c.caption06||T(c.track)?.locked)continue;
     if(!id){
      if(c.beforeCaption16){Object.assign(c,c.beforeCaption16);delete c.beforeCaption16}
      else delete c.caption16;
      continue
     }
     c.beforeCaption16??={fontSize:c.fontSize,color:c.color,caption16:c.caption16||null};
     const style=config(id);c.fontSize=P.height*style.size/100;c.color=style.color;
     c.caption16={mode:id,boxed:style.boxed,box:style.box,starts:c.caption16?.starts||marks(c.text,c.duration)}
    }
   });rcStudio.bin(true)
  }
  for(const [id,ru,en] of caps){
   const b=btn('',()=>apply(id));b.dataset.style15=id;b.setAttribute('aria-pressed',P.captionPreset15===id);
   const cv=el('canvas','capDemo16');cv.width=360;cv.height=200;
   const text=L('Каждое слово\nв кадре','Every word\non screen'),c=fromCue({text,start:0,end:2000},id);
   c.fontSize=id==='flash'?56:id==='quiet'?39:48;
   b.append(art(cv,c,true),el('small','',L(ru,en)));grid.append(b)
  }
  wrap.append(el('small','',L('Все строки и субтитры на открытых дорожках','All cues and subtitle clips on unlocked tracks')));root.append(wrap)
 }
 return {styles,card,menu,paint,config,marks,fromCue,art,caps}
})();
