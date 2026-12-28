/* Frame-based editing of adjacent shots. The player's own clock drives audition. */
window.JoinTools20=(()=>{
 'use strict';
 const L=tr,joins=RedconStudioJoins;
 const paths={
  back:'M15 5l-7 7 7 7',forward:'M9 5l7 7-7 7',arrow:'M4 12h16m-6-6 6 6-6 6',
  loop:'M3 10V8a3 3 0 0 1 3-3h14l-3-3m3 3-3 3M21 14v2a3 3 0 0 1-3 3H4l3 3m-3-3 3-3',
  play:'M6 4l13 8-13 8z',stop:'M6 6h12v12H6z',
  minus:'M5 12h14',plus:'M5 12h14M12 5v14',
  fill:'M4 5h16M4 19h16M4 9l5 3-5 3zM20 9l-5 3 5 3zM12 8v8',
  remove:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  cut:'M3 5h5v14H3zM16 5h5v14h-5zM12 3v18'
 };
 function icon(path,w=24,h=24){
  const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
  s.setAttribute('viewBox','0 0 '+w+' '+h);s.setAttribute('aria-hidden','true');
  p.setAttribute('d',paths[path]||path);s.append(p);return s
 }
 function button(cls,name,fn,img,text=false){
  const b=btn(text?name:'',fn,name);b.className=cls;if(img)b.prepend(icon(img));return b
 }
 let audition=null,repeat=false,cancelDrag=null,rebuild=false;
 function deferRebuild(){
  if(!cancelDrag)return false;
  rebuild=true;return true
 }
 function cancel(){
  const a=audition;audition=null;
  if(a?.card.isConnected)a.show(false)
 }
 function run(a){
  stop();seek(a.from);
  audition=a;a.show(true);play();
  if(!playing)cancel()
 }
 function boundary(next,rate){
  if(!audition)return false;
  const a=audition;
  if(!a.card.isConnected||rate!==1){cancel();return false}
  if(next<a.to-.001)return false;
  if(repeat)run(a);
  else{stop();seek(a.center)}
  return true
 }
 function still(c,last){
  const view=window.ZeroSpeed?.projected(c)||c,asset=A.get(view.asset);
  const holder=el('div','jm-frame20');
  const name=asset?.name||(last?'A':'B');
  holder.title=name;
  const img=el('img');img.alt='';img.decoding='async';img.draggable=false;
  const rate=Number(view.speed)||1;
  const ms=Math.round((view.in||0)+(last?Math.max(0,c.duration-1000/P.fps)*rate:0));
  const badge=el('b','',last?'A':'B');
  holder.append(img,badge,el('span','',name));
  if(asset)queueMicrotask(()=>{
   if(!holder.isConnected)return;
   img.onload=()=>holder.classList.add('ready20');
   img.src=(asset.kind==='video'?'/api/zero/still15?id='+encodeURIComponent(asset.id)+'&ms='+clamp(ms,0,Math.max(0,Math.floor(asset.duration-1))):'/media/'+encodeURIComponent(asset.id))
  });
  return holder
 }
 const curves=[
  ['linear','Ровно','Linear'],['balanced','Баланс','Balance'],['smooth','Плавно','Smooth'],
  ['accel','Разгон','Ease in'],['decel','Спад','Ease out']
 ];
 function graph(id){
  let d='M2 23';for(let i=1;i<=24;i++)d+='L'+(2+36*i/24)+' '+(23-21*joins.phase12(i/24,id)).toFixed(2);
  return icon(d,40,25)
 }
 function panel(root,{left,right,info,lane,index,count,fill,max,track}){
  const card=el('section','studio-join-inspector jm20'),cut=right.start;
  const step=1000/P.fps,top=Math.floor(max/step+1e-4);
  const legacy=info.kind&&!right.join.overlay08;
  const curve=curves.some(c=>c[0]===info.curve20)?info.curve20:'balanced';
  let n=clamp(Math.round(info.duration/step),2,Math.max(2,top));
  const key=info.kind,initial=n;
  const noView=left.enabled===false||right.enabled===false||track.visible===false||track.hidden;
  function preserve(fn){
   const y=$('details').scrollTop;
   fn();$('details').scrollTop=y
  }
  function commit(id=key,mode=curve){
   if(!card.isConnected)return;
   if(!id)return preserve(joins.remove);
   if(id===key&&mode===curve&&initial===n&&!legacy)return;
   preserve(()=>joins.apply(id,left.id,right.id,n*step,mode))
  }
  function move(d){
   const p=lane[index+d];if(!p)return;
   window.redconStudioJoin({leftId:p.left.id,rightId:p.right.id})
  }
  const nav=el('div','jm-nav20');
  const prev=button('jm-prev20',L('Предыдущий стык','Previous cut'),()=>move(-1),'back');
  const next=button('jm-next20',L('Следующий стык','Next cut'),()=>move(1),'forward');
  prev.disabled=!index;next.disabled=index>=lane.length-1;
  const center=cut+(legacy?info.duration/2:0);
  const middle=button('jm-center20',L('К стыку','Go to cut'),()=>{stop();seek(center)},'cut');
  middle.append(el('b','',time(center)),el('span','',(index+1)+' / '+lane.length));
  nav.append(prev,middle,next);
  const images=el('div','jm-images20');
  const between=el('i');between.append(icon('arrow'));
  images.append(still(left,true),between,still(right,false));
  const choose=el('select','jm-select20');choose.setAttribute('aria-label',L('Переход на стыке','Cut transition'));
  choose.add(new Option(L('Прямая склейка','Straight cut'),''));
  for(const p of joins.presets)choose.add(new Option(L(p.title,p.titleEn),p.id));
  choose.value=key||'';choose.onchange=()=>commit(choose.value);
  choose.disabled=top<2&&!key;
  const pick=el('div','jm-pick20');pick.append(choose);
  if(key)pick.append(button('jm-remove20',L('Удалить переход','Remove transition'),()=>commit(''),'remove'));
  card.append(nav,images,pick);root.append(card);
  if(top<2){
   card.append(el('small','',L('Нужно хотя бы два кадра с каждой стороны стыка.','Allow at least two frames on each side.')));
   return true
  }
  if(!key){
   const quick=el('div','jm-quick20');
   for(const id of ['fade','circle','wipeLeft','zj-zoomin','zj-pushleft','zj-ripple']){
    const p=joins.presets.find(v=>v.id===id);if(!p)continue;
    const b=button('jm-style20',L(p.title,p.titleEn),()=>commit(id),null,true);
    b.dataset.style20=id;
    const sample=el('i');b.prepend(sample);quick.append(b)
   }
   card.append(el('strong','',L('Быстрый выбор','Quick picks')),quick,el('small','',L('Все варианты доступны в списке выше и в разделе «Переходы».','Find all styles above or in the Transitions library.')));
   return true
  }
  if(legacy)card.append(el('small','jm-note20',L('Старый переход с перекрытием. При изменении клипы встанут встык.','Legacy overlap. An edit will restore edge-to-edge placement.')));
  const group=el('div','jm-duration20'),row=el('div','join-duration');
  const label=el('label','',L('Длительность','Duration')),seconds=el('input');
  seconds.id='jmSeconds20';label.htmlFor=seconds.id;
  seconds.type='number';seconds.step='any';seconds.min=String(2/P.fps);seconds.max=String(top/P.fps);
  const field=el('div','jm-field20');field.append(seconds,el('span','',L('с','s')));
  const num=el('output','jm-frames20');
  row.append(label,num,field);
  const shape=el('div','jm-length20'),slider=el('input','jm-slider20');
  slider.type='range';slider.min=2;slider.max=top;slider.step=1;slider.setAttribute('aria-label',L('Длительность в кадрах','Duration in frames'));
  const down=button('jm-down20',L('Короче на кадр','One frame shorter'),()=>{update(n-1);commit()},'minus');
  const up=button('jm-up20',L('Длиннее на кадр','One frame longer'),()=>{update(n+1);commit()},'plus');
  shape.append(down,slider,up);
  const presets=el('div','jm-ticks20');
  for(const sec of [.2,.4,.7,1,1.5]){
   const frames=Math.round(sec*P.fps);
   if(frames<2||frames>top)continue;
   const s=sec.toString().replace('.',L(',','.'))+L(' с',' s');
   const k=button('',s,()=>{update(frames);commit()},null,true);k.dataset.frames=frames;presets.append(k)
  }
  function update(v){
   n=clamp(Math.round(v),2,top);slider.value=n;
   seconds.value=String(Number((n/P.fps).toFixed(4)));num.value=n+L(' кадр.',' fr');
   slider.setAttribute('aria-valuetext',num.value);down.disabled=n<=2;up.disabled=n>=top;
   for(const b of presets.children)b.setAttribute('aria-pressed',Number(b.dataset.frames)===n);
   slider.style.setProperty('--played',((n-2)/Math.max(1,top-2)*100)+'%')
  }
  slider.oninput=()=>update(+slider.value);slider.onchange=()=>commit();
  seconds.onchange=()=>{const v=seconds.valueAsNumber;update(Number.isFinite(v)&&v>0?v*P.fps:n);commit()};
  seconds.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();seconds.blur()}else if(e.key==='Escape'){e.preventDefault();update(n);seconds.blur()}};
  update(n);group.append(row,shape);if(presets.childElementCount)group.append(presets);
  const curvesBox=el('div','jm-curves20');
  for(const [mode,ru,en] of curves){
   const b=button('',L(ru,en),()=>commit(key,mode),null,true);
   b.prepend(graph(mode));b.setAttribute('aria-pressed',mode===curve);b.dataset.curve20=mode;curvesBox.append(b)
  }
  const actions=el('div','jm-actions20');
  const playBtn=button('jm-audition20',L('Проверить стык','Play cut'),()=>{
   if(audition?.card===card){stop();return}
   const edge=joins.layout(P).before.get(right.id);
   if(!edge&&!legacy){status(L('Проверьте видимость клипов и положение стыка.','Check clip visibility and alignment.'));return}
   const from=Math.max(left.start,(edge?cut-edge.pre:cut)-420),to=Math.min(right.start+right.duration,(edge?cut+edge.post:cut+info.duration)+420);
   run({center,from,to,card,show})
  });
  function show(active){
   const name=active?L('Остановить','Stop'):L('Проверить стык','Play cut');
   playBtn.replaceChildren(icon(active?'stop':'play'),document.createTextNode(name));
   playBtn.ariaLabel=playBtn.title=name;playBtn.setAttribute('aria-pressed',active)
  }
  show(false);
  const loopBtn=button('jm-loop20',L('Повторять стык','Loop cut'),()=>{repeat=!repeat;loopBtn.setAttribute('aria-pressed',repeat)},'loop');
  loopBtn.setAttribute('aria-pressed',repeat);
  actions.append(playBtn,loopBtn);
  if(noView){playBtn.disabled=true;card.append(el('small','jm-note20',L('Для просмотра включите оба клипа и дорожку.','Enable both clips and the track to preview.')))}
  const graphBox=el('div','jm-motion20');graphBox.append(el('strong','',L('Ход перехода','Easing')),curvesBox);
  card.append(actions,group,graphBox);
  if(count&&!legacy){
   const fillBtn=button('jm-fill20',L('На свободные стыки','Fill empty cuts')+' · '+count,()=>preserve(fill),'fill',true);
   fillBtn.title=L('Только эта дорожка. Существующие переходы сохранятся. Отмена — Ctrl+Z.','This track only. Existing transitions stay. Undo with Ctrl+Z.');
   card.append(fillBtn)
  }
  return true
 }
 function grips(button,right,width){
  const join=right.join;
  if(!join?.overlay08)return;
  const step=1000/P.fps;
  const frames=Math.round(join.duration/step);
  function widthFor(n){
   const w=tlPixels(n*step);
   button.style.setProperty('--join-width',Math.max(4,w)+'px');
   button.style.setProperty('--join-shift20',n%2?tlPixels(step)/2+'px':'0px')
  }
  widthFor(frames);
  if(width<47)return;
  for(const side of [-1,1]){
   const handle=el('span','jm-grip20 '+(side===1?'jm-right20':'jm-left20'));
   handle.title=L('Потяните, чтобы изменить длительность','Drag to adjust duration');
   handle.setAttribute('aria-hidden','true');
   handle.onclick=e=>{e.preventDefault();e.stopPropagation()};
   handle.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary||cancelDrag)return;
    const left=P.clips.find(c=>c.id===join.leftId);
    if(!left||T(right.track)?.locked)return;
    const max=Math.floor(Math.min(10000,left.duration,right.duration)/step+1e-4);
    if(max<2)return;
    e.stopPropagation();e.preventDefault();
    if(playing)stop();
    const start=e.clientX,pointer=e.pointerId,density=tlPixels(step),popup=el('span','jm-hint20');
    const gesture=new AbortController(),guard={capture:true,signal:gesture.signal};
    let value=frames,done=false;
    button.append(popup);button.classList.add('jm-adjust20');handle.setPointerCapture(pointer);
    function move(ev){
     if(ev.pointerId!==pointer)return;
     const delta=side*(ev.clientX-start);
     value=clamp(frames+Math.round(2*delta/density),2,max);
     widthFor(value);
     popup.textContent=value+L(' кадр.',' fr')+' · '+(value*step/1000).toFixed(3)+L(' с',' s')
    }
    function finish(save){
     if(done)return;done=true;
     cancelDrag=null;gesture.abort();
     const refreshAfter=rebuild;rebuild=false;
     if(handle.hasPointerCapture(pointer))handle.releasePointerCapture(pointer);
     button.classList.remove('jm-adjust20');popup.remove();widthFor(frames);
     const edited=save&&value!==frames&&button.isConnected&&right.join===join&&P.clips.includes(right)&&
      joins.apply(join.kind,join.leftId,right.id,value*step,join.curve20);
     if(refreshAfter&&!edited)timeline()
    }
    const abort=()=>finish(false);
    // Electron can drop pointer capture during a compositor resize with the
    // button still down. Follow the actual pointer until release or cancellation.
    cancelDrag=abort;
    window.addEventListener('blur',abort,guard);
    window.addEventListener('pointerdown',ev=>{if(ev.pointerId===pointer)abort()},guard);
    window.addEventListener('pointercancel',ev=>{if(ev.pointerId===pointer)abort()},guard);
    window.addEventListener('pointermove',ev=>{
     if(ev.pointerId!==pointer)return;
     if(!(ev.buttons&1)){abort();return}
     move(ev)
    },guard);
    window.addEventListener('pointerup',ev=>{
     if(ev.pointerId!==pointer)return;
     ev.stopPropagation();move(ev);finish(true)
    },guard);
    move(e)
   };
   button.append(handle)
  }
 }
 return {panel,boundary,cancel,grips,deferRebuild,get cancelDrag(){return cancelDrag},get active(){return !!audition}}
})();
