/* ZERO sound inspector and timeline. All timings are in project milliseconds. */
'use strict';
window.ZeroAudio14=(()=>{
 const U=ZeroAudioUI,K=ZeroAudioKernel,L=tr,NS='http://www.w3.org/2000/svg';
 const svg=(tag,attrs={})=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n};
 const paths={
  twins:'M8 6a6 6 0 1 0 0 12 6 6 0 1 0 0-12m8 0a6 6 0 1 0 0 12 6 6 0 1 0 0-12',
  mask:'M2 5q10 4 20 0v6q0 7-6 7-3 0-4-3-1 3-4 3-6 0-6-7zM6 10l3 1m6 0 3-1',
  orbit:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M5 13C-6 28 26 10 21 6q-1-1-4 0',
  sweep:'M2 13C6-19 10 43 14 13S21 8 22 13M4 4l16 16',
  wide:'M3 12h18M7 8l-4 4 4 4m10-8 4 4-4 4M12 4v3m0 10v3',
  bits:'M2 13h4V5h4v13h4V9h4v6h4M6 21h4m4-18h4',
  wind:'M3 8h9a3 3 0 1 0-3-3M3 12h15a3 3 0 1 0-3-3M3 16h9a3 3 0 1 1-3 3',
 mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8',
 level:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
 tune:'M4 6h4m4 0h8M4 12h10m4 0h2M4 18h2m4 0h10M8 4v4m8 2v4m-8 2v4',
 tone:'M3 11v2m4-6v10m5-14v18m5-14v10m4-6v2',
 space:'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
 clean:'m4 18 11-11 3 3L7 21zm9-9 3 3M5 3v6M2 6h6m10 10v5m-2.5-2.5h5M18 2v3m-1.5-1.5h3',
 pitch:'M2 13q3-13 6 0t6 0t6 0M17 6l3-3 3 3m-3-3v7',
 bass:'M4 5v9m-2-2 2 2 2-2M9 2v9m-2-2 2 2 2-2M3 20h5l4-4 3 4 4-12 3 12',
 bright:'M12 7a5 5 0 1 1 0 10 5 5 0 1 1 0-10M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 robot:'M4 7h16v13H4zM12 7V3m-2 0h4M8 11v2m8-2v2m-7 4h6M2 11v5m20-5v5',
 phone:'M6 3h3l2 6-3 2q2 4 5 5l2-3 6 2v3q0 4-5 3C8 19 3 14 2 7q0-4 4-4z',
 horn:'M3 9h5l11-5v14L8 14H3zm3 5 2 6h4l-2-5M22 9v4',
 radio:'M3 7h18v13H3zM4 7l13-5M8 11a3 3 0 1 1 0 6 3 3 0 1 1 0-6M14 11h5m-5 4h2',
 disk:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0m7 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M5 11q1-5 6-6m2 14q5-1 6-6',
 echo:'M3 10v4m4-7v10m4-13v16m4-13q5 5 0 10m4-13q7 8 0 16',
 water:'M2 8q3-4 6 0t6 0t6 0M2 13q3-4 6 0t6 0t6 0M2 18q3-4 6 0t6 0t6 0',
 room:'M3 6l9-4 9 4v12l-9 4-9-4zm0 0 9 4 9-4m-9 4v12',
 reset:'M4 11a8 8 0 1 1 3 7M4 5v6h6',
 star:'M12 2l3 6.4 7 .9-5.2 5 1.4 7L12 18l-6.2 3.3 1.4-7-5.2-5 7-.9z',
 key:'M12 3l9 9-9 9-9-9z',prev:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6',
 play:'M7 4v16l13-8z',stop:'M5 5h14v14H5z',close:'M5 5l14 14M5 19 19 5',
 search:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0m12 5 6 6'
 };
 function icon(key){
  const n=svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true',fill:'none',stroke:'currentColor','stroke-width':1.65,'stroke-linecap':'round','stroke-linejoin':'round'});
  n.append(svg('path',{d:paths[key]||paths.tone}));return n
 }
 function button(key,label,fn,show=false){
  const b=el('button','a14-btn');b.type='button';b.title=b.ariaLabel=label;b.onclick=fn;
  if(key)b.append(icon(key));if(show)b.append(el('span','',label));return b
 }
 const eName=k=>k==='fadeIn'?L('Нарастание','Fade in'):L('Затухание','Fade out');
 const sides=['fadeIn','fadeOut'],msText=x=>(x/1000).toFixed(2)+' '+L('с','s');
 const atTime=c=>clamp(pos-c.start,0,c.duration);
 const maxFade=(c,k)=>Math.max(0,Math.min(10000,c.duration-(K.settings(c)[k==='fadeIn'?'fadeOutMs':'fadeInMs']||0)));
 function setFade(c,k,value,shape){
  const x=Math.round(clamp(value,0,maxFade(c,k))*100)/100;
  U.write('clip',c.id,{[k+'Ms']:x,[k+'From']:0,[k+'Curve']:shape||c.audio05?.[k+'Curve']||(K.settings(c)[k+'Ms']?'linear':'smooth')})
 }
 const commit=(c,k,value)=>{const snap=historyStep();setFade(c,k,value);U.finish(snap)};
 function fadeDrag(target,c,k,width,preview=false){
  target.onpointerdown=e=>{
   if(e.button!==0||U.locked('clip',c.id))return;
   e.preventDefault();e.stopPropagation();
   const start=e.clientX,base=K.settings(c)[k+'Ms'],old=structuredClone(c.audio05),snapshot=historyStep();
   const box=target.getBoundingClientRect(),duration=preview?Math.min(10000,c.duration):c.duration;
   const side=k==='fadeIn'?1:-1,pxMs=duration/Math.max(1,width());
   let done=false;
   const move=p=>{
    if(done||p.pointerId!==e.pointerId)return;
    const val=preview?((side>0?p.clientX-box.left:box.right-p.clientX)*pxMs):base+side*(p.clientX-start)*pxMs*(p.shiftKey?.1:1);
    setFade(c,k,val)
   };
   const end=cancel=>{
    if(done)return;done=true;
    target.onpointermove=target.onpointerup=target.onpointercancel=target.onlostpointercapture=null;
    if(target.hasPointerCapture(e.pointerId))target.releasePointerCapture(e.pointerId);
    delete target.dataset.drag;delete U.cancelLevel;
    if(cancel){if(old)c.audio05=old;else delete c.audio05;ZeroDSP.set(c);U.lineUpdate(c.id);sync(c.id)}
    else U.finish(snapshot)
   };
   target.setPointerCapture(e.pointerId);target.dataset.drag='1';U.cancelLevel=()=>end(true);
   target.onpointermove=move;target.onpointerup=p=>{if(p.clientX!==start||preview)move(p);end(false)};
   target.onlostpointercapture=target.onpointercancel=()=>end(true);
   if(preview)move(e)
  };
  target.ondblclick=e=>{e.stopPropagation();if(!U.locked('clip',c.id))commit(c,k,0)};
  target.onkeydown=e=>{
   if(U.locked('clip',c.id))return;
   let n=K.settings(c)[k+'Ms'],step=e.shiftKey?10:50;
   const sign=k==='fadeIn'?1:-1;
   const v={Home:0,End:maxFade(c,k),ArrowRight:n+sign*step,ArrowLeft:n-sign*step,ArrowUp:n+step,ArrowDown:n-step}[e.key];
   if(v!==undefined){e.preventDefault();e.stopPropagation();commit(c,k,v)}
  }
 }
 function sliderInfo(n,c,k,ms){
  n.setAttribute('aria-valuemax',(maxFade(c,k)/1000).toFixed(2));n.setAttribute('aria-valuenow',(ms/1000).toFixed(2));n.setAttribute('aria-valuetext',msText(ms));
  n.title=eName(k)+' · '+msText(ms)+' · '+L('Двойной щелчок для сброса','Double-click to reset')
 }
 function slider(n,k){
  n.tabIndex=0;n.role='slider';n.ariaLabel=eName(k);n.setAttribute('aria-valuemin','0');n.dataset.fade=k
 }
 function handles(node,c){
  const wrap=el('div','a14-handles'),groups=[];
  wrap.dataset.id=c.id;node.append(wrap);
  for(const k of sides){
   const left=k==='fadeIn',knob=el('span','a14-knob'),tip=el('span','a14-time');
   slider(knob,k);knob.append(tip);
   const g=svg('svg',{preserveAspectRatio:'none',viewBox:'0 0 100 100','aria-hidden':'true'});
   g.classList.add('a14-ramp');g.style[left?'left':'right']='0';
   const fill=svg('path',{fill:'#050d16aa'}),path=svg('path',{fill:'none',stroke:'#dbffee','stroke-width':1.5,'vector-effect':'non-scaling-stroke'});
   g.append(fill,path);wrap.append(g,knob);
   fadeDrag(knob,c,k,()=>wrap.getBoundingClientRect().width);
   groups.push(p=>{
    const ms=p[k+'Ms'],duration=Math.max(1,c.duration),fraction=ms/duration,pc=Math.min(1,fraction)*100;
    const other=Math.min(1,p[left?'fadeOutMs':'fadeInMs']/duration)*100;
    const mid=(100+pc-other)/2;
    knob.style[left?'left':'right']='clamp(9px,min('+pc+'%,calc('+mid+'% - 6px)),calc(100% - 21px))';
    g.style.width=pc+'%';g.style.display=ms?'block':'none';tip.textContent=msText(ms);
    sliderInfo(knob,c,k,ms);
    if(ms){
     let d='';for(let i=0;i<=36;i++){
      const t=i/36,v=K.fade((left?t:1-t)/Math.max(1,fraction),p[k+'Curve'],p[k+'From']);
      d+=(i?'L':'M')+(t*100).toFixed(2)+' '+((1-v)*100).toFixed(2)
     }
     path.setAttribute('d',d);fill.setAttribute('d',d+'L100 0L0 0Z')
    }
   })
  }
  wrap.update14=()=>{const p=K.settings(c);groups.forEach(f=>f(p))};wrap.update14()
 }
 function sync(id){
  const n=tlNodes.get(id)?.querySelector('.a14-handles');n?.update14();
  const ui=document.querySelector('#details .a14[data-id="'+CSS.escape(id)+'"]');
  ui?.sync14?.()
 }
 let pending=0;
 function waveReady(){
  if(!pending&&document.querySelector('.a14-preview'))pending=requestAnimationFrame(()=>{pending=0;document.querySelector('#details .a14')?.waves14?.()})
 }
 function number(label,min,max,step){
  const n=el('input','a14-number');n.type='number';n.min=min;n.max=max;n.step=step;n.ariaLabel=label;return n
 }
 function gesture(input,fn){
  let start=null;
  input.oninput=()=>{start??=historyStep();fn(+input.value)};
  input.onchange=input.onblur=input.onpointercancel=()=>{if(start)U.finish(start);start=null}
 }
 function miniFade(c,k,box){
  const item=el('section','a14-fade'),header=el('div','a14-row'),left=k==='fadeIn';
  const cv=el('canvas','a14-preview'),value=number(eName(k),0,10,.01),select=el('select','a14-shape');
  slider(cv,k);cv.width=390;cv.height=146;select.ariaLabel=eName(k)+' · '+L('Форма','Shape');
  for(const [v,r,en] of [['smooth','Плавно','Smooth'],['linear','Линейно','Linear'],['power','Равная мощность','Equal power'],['slow','Провал в тишину','Dip'],['lift','Плотное сведение','Lift'],['rush','Короткий акцент','Rush']])select.add(new Option(L(r,en),v));
  value.onchange=()=>{if(value.value!=='')commit(c,k,+value.value*1000);update()};
  select.onchange=()=>U.one('clip',c.id,{[k+'Curve']:select.value});
  header.append(el('span','',eName(k)),value,el('small','',L('с','s')));
  item.append(cv,header,select);box.append(item);
  fadeDrag(cv,c,k,()=>cv.getBoundingClientRect().width,true);
  function draw(){
   const p=K.settings(c),ms=p[k+'Ms'],d=Math.min(10000,c.duration),off=left?0:c.duration-d;
   const x=cv.getContext('2d'),w=cv.width/2,h=cv.height/2,scale=w*1000/d;
   x.setTransform(2,0,0,2,0,0);x.fillStyle='#14191d';x.fillRect(0,0,w,h);
   const rows=c.sequenceId?ZeroNest.layers(c).audio:[{a:A.get(c.asset),item:c,lane:T(c.track)}];
   for(const {a,item:v,lane} of rows){
    if(!a)continue;
    const src=tlGetMedia(a.id,'wave');if(src.state!=='ready')continue;
    const first=Math.max(off,c===v?0:v.start),last=Math.min(off+d,c===v?c.duration:v.start+v.duration);
    if(first>=last)continue;
    const start=(first-(c===v?0:v.start))*scale/1000;
    x.save();x.translate((first-off)*scale/1000,0);
    tlEnvelope09(x,v,src,start,Math.ceil((last-first)*scale/1000),9,h-10,false,null,lane,{pixels:scale,gap:.8});x.restore()
   }
   const len=ms*scale/1000,edge=left?len:w-len;
   x.beginPath();for(let i=0;i<=w;i++){
    const a=ms?K.fade((left?i:w-i)/len,p[k+'Curve'],p[k+'From']):1;
    x.lineTo(i,h-3-(h-13)*a)
   }
   x.lineWidth=2;x.strokeStyle='#7bf4c5';x.stroke();
   x.lineTo(w,0);x.lineTo(0,0);x.fillStyle='#060b1180';x.fill();
   x.beginPath();x.arc(clamp(edge,6,w-6),10,5,0,2*Math.PI);x.fillStyle='#8bffd2';x.fill();x.lineWidth=1.3;x.strokeStyle='#0b2927';x.stroke()
  }
  function update(){
   const p=K.settings(c),ms=p[k+'Ms'];if(document.activeElement!==value||value.value==='')value.value=(ms/1000).toFixed(2);
   value.max=(maxFade(c,k)/1000).toFixed(3);
   select.value=c.audio05?.[k+'Curve']||(ms?p[k+'Curve']:'smooth');sliderInfo(cv,c,k,ms);draw()
  }
  value.onblur=()=>{value.value=(K.settings(c)[k+'Ms']/1000).toFixed(2)};
  return {draw,update}
 }
// All patches below are expressed in ZERO units; no external plugin is required.
 const patches=[
 ['news20','Ведущий','Anchor','voice','mic',{cutHp:82,focus14:.56,compRatio:3.1,thresholdDb:-21,deess:.68,eq250:-2,eq2500:2,makeup20:3,level20:.48}],
 ['velvet20','Бархат','Velvet','voice','bass',{cutHp:57,pitch:-1.6,eq160:3.5,eq500:-2.2,eq4000:2,deess:.72,compRatio:2.8,thresholdDb:-17,makeup20:2.5}],
 ['vlog20','Видеоблог','Vlog','voice','clean',{focus14:.54,cutHp:93,denoise:.43,compRatio:3.5,thresholdDb:-22,deess:.6,makeup20:3.3,air20:.35,limitDb:-1.3}],
 ['document20','За кадром','Voiceover','voice','mic',{cutHp:76,eq160:2.8,eq2500:3.2,eq10000:1.5,deess:.57,level20:.56,compRatio:2.3,thresholdDb:-20,makeup20:2.2}],
 ['doubles20','Дубль','Double','voice','twins',{chorus20:.46,delay20:21,depth20:6.5,rate20:.34,cutHp:70,width20:.62}],
 ['crystal20','Кристалл','Crystal','voice','bright',{air20:.86,deess:.6,essHz19:7350,eq250:-1.6,eq4000:1.8,compRatio:1.55,makeup20:1.5}],
 ['giant20','Великан','Giant','character','bass',{pitch:-7,eq80:4,eq2500:3,drive:.16,reverb:.26,roomSize:1.43,damping06:.63,stageDb20:-2}],
 ['toy20','Игрушка','Toy','character','pitch',{pitch:5,cutHp:180,eq4000:3,chorus20:.24,delay20:9,depth20:1.2,rate20:4.4}],
 ['mask20','Под маской','Disguise','character','mask',{pitch:-4.8,ring20:.23,ringHz20:39,cutHp:75,drive:.16,cutLp:5200,stageDb20:1}],
 ['cyborg20','Киборг','Cyborg','character','robot',{ring20:.64,ringHz20:86,pitch:-1.25,drive:.28,cutHp:130,eq2500:4,echo:.13,delayMs:48,repeats:2,stageDb20:2}],
 ['alien20','Пришелец','Alien','character','orbit',{ring20:.54,ringHz20:221,chorus20:.6,delay20:8,depth20:8,rate20:2.5,pitch:2,stageDb20:3}],
 ['ghost20','Призрак','Ghost','character','mask',{pitch:3.6,cutHp:282,cutLp:6800,reverb:.52,roomSize:2.42,decay:.63,chorus20:.35,rate20:.17,spread06:1,stageDb20:2}],
 ['diver20','Скафандр','Helmet','character','radio',{cutHp:270,cutLp:1880,eq800:5.5,drive:.28,echo:.21,delayMs:32,repeats:2,crush14:.36}],
 ['speaker20','Интерком','Intercom','character','horn',{cutHp:540,cutLp:2880,eq1500:6,eq4000:3.6,reverb:.2,roomSize:.46,drive:.27,hiss:.002,compRatio:4,thresholdDb:-22}],
 ['chorus20','Хорус','Chorus','motion20','twins',{chorus20:.48,delay20:12,depth20:7,rate20:.48,width20:.44,fb20:.21,stageDb20:1.7}],
 ['flange20','Флэнжер','Flanger','motion20','sweep',{chorus20:.51,delay20:1.1,depth20:3.8,rate20:.29,fb20:.72,stageDb20:2}],
 ['tape20','Магнитофон','Tape deck','motion20','disk',{chorus20:.94,delay20:3,depth20:1.7,rate20:3.5,drive:.09,cutLp:8800,eq160:2,stageDb20:-1.5}],
 ['flutter20','Плывущий тон','Warble','motion20','water',{chorus20:1,delay20:12,depth20:9.5,rate20:3.4,cutLp:8900}],
 ['wah20','Гребёнка','Comb','motion20','sweep',{chorus20:.64,delay20:1.5,depth20:.7,rate20:1.2,fb20:-.72,stageDb20:2}],
 ['rotor20','Ротор','Rotary','motion20','orbit',{pan20:.75,trem:.43,tremHz:4.1,chorus20:.45,delay20:4,depth20:3,rate20:4.1,stageDb20:2}],
 ['glitch20','Сбой','Dropouts','motion20','bits',{jitter20:.85,rate20:5,crush14:1,ring20:.18,ringHz20:186,drive:.19,stageDb20:3}],
 ['pulse20','Пульсация','Pulse','motion20','level',{trem:.79,tremHz:3.2,compRatio:1.5,stageDb20:2.1}],
 ['wide20','Широкая сцена','Wide stage','stereo20','wide',{width20:.91,chorus20:.25,delay20:9,depth20:5.5,rate20:.28,stageDb20:-1}],
 ['center20','В центре','Center','stereo20','mic',{width20:-.94,focus14:.49,cutHp:82,eq2500:1.8,level20:.35}],
 ['orbit20','Орбита','Orbit','stereo20','orbit',{pan20:.98,rate20:.26,reverb:.17,roomSize:.97,spread06:1,stageDb20:-1}],
 ['ping20','Пинг-понг','Ping pong','stereo20','echo',{echo:.52,delayMs:238,repeats:6,ping06:1,width20:.23,stageDb20:3}],
 ['stereo20','Из моно','Mono spread','stereo20','twins',{chorus20:.42,delay20:13,depth20:10,rate20:.19,width20:.92,stageDb20:1.6}],
 ['split20','Бегущий звук','Run across','stereo20','wide',{pan20:1,rate20:1.8,echo:.24,delayMs:140,repeats:2,ping06:.8}],
 ['station20','Вокзал','Station','space','room',{cutHp:217,cutLp:4890,eq800:2,reverb:.44,roomSize:2.21,decay:.51,echo:.22,delayMs:166,repeats:3,spread06:.92,stageDb20:3}],
 ['canyon20','Каньон','Canyon','space','echo',{echo:.5,repeats:5,delayMs:490,ping06:.46,reverb:.24,roomSize:2.6,decay:.55,stageDb20:3.6}],
 ['garage20','Гараж','Garage','space','room',{reverb:.48,roomSize:.64,decay:.49,cutHp:64,echo:.22,delayMs:46,repeats:3,eq800:3,stageDb20:2}],
 ['dream20','Во сне','Reverie','space','water',{chorus20:.52,delay20:23,depth20:6,rate20:.23,reverb:.54,roomSize:1.84,decay:.62,cutLp:7200,spread06:.96,stageDb20:3}],
 ['amber20','Тёплая лента','Amber tape','tone','disk',{eq80:2,eq250:3.5,eq800:-1.4,eq4000:1.3,eq10000:-2.6,drive:.14,stageDb20:-2.5}],
 ['arcade20','Аркада','Arcade','tone','bits',{crush14:1,cutHp:200,cutLp:3400,ring20:.31,ringHz20:420,trem:.23,tremHz:11,stageDb20:3}],
 ['air20','Воздух','Air','tone','bright',{air20:1,eq14000:3,eq250:-2,deess:.62,essHz19:6900}],
 ['punch20','Ударный бас','Punch','tone','bass',{eq80:5,eq160:2,eq500:-3,eq2500:2,compRatio:3.4,attack19:37,release19:105,thresholdDb:-18,makeup20:2}],
 ['notch50','Сеть 50 Гц','50 Hz hum','clean','clean',{notch20:50,cutHp:50}],
 ['notch60','Сеть 60 Гц','60 Hz hum','clean','clean',{notch20:60,cutHp:54}],
 ['street20','Улица','Street','clean','wind',{cutHp:143,gateDb:-48,gateRange20:18,focus14:.68,denoise:.72,deess:.6,compRatio:2.8,level20:.42,makeup20:2.5}],
 ['mouth20','Без резкости','Soften edge','clean','water',{deess:.95,essHz19:6100,essDb19:-31,eq4000:-2,eq10000:-2.5,eq160:1}],
 ['ride20','Ровный диалог','Level dialogue','clean','level',{level20:.93,cutHp:70,gateDb:-57,gateRange20:20,compRatio:2.5,thresholdDb:-20,attack19:9,release19:185,limitDb:-1.5}],
 ['pop20','Взрывные П и Б','Plosives','clean','wind',{cutHp:155,eq80:-7,eq160:-3.5,eq1500:1.5,compRatio:2.2,thresholdDb:-17}],
 ['pitch14','Высота','Pitch','voice','pitch',{pitch:3}],
 ['sweet14','Мягкий голос','Sweet','voice','mic',{lowDb:1.4,midDb:.65,highDb:1.6,cutHp:78,deess:.4,compRatio:2.1,thresholdDb:-17,reverb:.065,roomSize:.62}],
 ['low06','Глубокий','Deep','voice','bass',{pitch:-4,lowDb:3.8,cutHp:52,midDb:-.8,compRatio:1.9}],
 ['high06','Бурундук','Chipmunk','voice','pitch',{pitch:7,cutHp:130,highDb:-1.5,deess:.42}],
 ['robot06','Робот','Robot','voice','robot',{pitch:-2.5,trem:.89,tremHz:42,drive:.48,cutHp:135,cutLp:7200,ring20:.38,ringHz20:72}],
 ['megaphone06','Мегафон','Megaphone','voice','horn',{cutHp:520,cutLp:3850,midDb:4.8,drive:.55,echo:.105,delayMs:83,repeats:2}],
 ['whisper14','Шёпот','Whisper','voice','mic',{cutHp:235,highDb:5.2,midDb:-2.6,lowDb:-4,deess:.32,compRatio:3.6,thresholdDb:-22,reverb:.14,roomSize:.75}],
 ['bass14','Бас','Bass','tone','bass',{lowDb:7.5,cutHp:35,midDb:-.9,compRatio:1.65,thresholdDb:-12}],
 ['top14','Высокие','Treble','tone','bright',{highDb:6,cutLp:18000,deess:.18}],
 ['shine14','Яркость','Bright','tone','bright',{lowDb:-1.6,midDb:1.4,highDb:4.6,cutHp:58,deess:.3}],
 ['phone06','Телефон','Telephone','tone','phone',{cutHp:385,cutLp:3100,lowDb:-6,midDb:3.7,drive:.21,compRatio:2.4}],
 ['air06','Радио','Radio','tone','radio',{cutHp:215,cutLp:4600,midDb:1.9,hiss:.0011,drive:.24,compRatio:3.2,thresholdDb:-20}],
 ['vinyl14','Винил','Vinyl','tone','disk',{cutHp:48,cutLp:11600,lowDb:2.1,highDb:-1.6,drive:.055,hiss:.00075,trem:.018,tremHz:.6}],
 ['lofi14','Lo-Fi','Lo-fi','tone','tone',{crush14:1,cutHp:95,cutLp:5300,lowDb:1.5,drive:.06}],
 ['drive14','Перегруз','Distortion','tone','tune',{drive:.64,cutHp:105,cutLp:7800,midDb:1.6}],
 ['echo14','Эхо','Echo','space','echo',{echo:.48,delayMs:280,repeats:4,ping06:.24}],
 ['small','Комната','Room','space','room',{reverb:.32,roomSize:.8,decay:.34,spread06:.7,damping06:.47}],
 ['hall06','Зал','Hall','space','space',{reverb:.47,roomSize:2.15,decay:.58,spread06:.88,damping06:.52,cutHp:55}],
 ['plate06','Пластина','Plate','space','tone',{reverb:.38,roomSize:1.12,decay:.56,spread06:.72,damping06:.23,highDb:1.2}],
 ['cathedral14','Собор','Cathedral','space','space',{reverb:.58,roomSize:2.85,decay:.69,spread06:.96,damping06:.43,echo:.11,delayMs:124,repeats:2,cutHp:85}],
 ['water14','Под водой','Underwater','space','water',{cutLp:600,highDb:-7,lowDb:2,reverb:.23,roomSize:1.42,damping06:.8,trem:.09,tremHz:.65}],
 ['arena14','Стадион','Stadium','space','echo',{echo:.3,delayMs:340,repeats:5,ping06:.65,reverb:.36,roomSize:2.8,decay:.59,spread06:1,damping06:.73}],
 ['noise14','Меньше шума','Reduce noise','clean','clean',{cutHp:68,denoise:.79,gateDb:-54,gateRange20:18,deess:.32}],
 ['focus14','Выделить речь','Focus speech','clean','mic',{focus14:.88,denoise:.46,cutHp:81,cutLp:14000,deess:.61,compRatio:2.7,thresholdDb:-21,makeup20:3.2,level20:.32}],
 ['clear14','Улучшить речь','Enhance voice','clean','clean',{cutHp:82,deess:.72,eq250:-2,eq2500:3.5,eq10000:1.9,air20:.45,compRatio:2.6,makeup20:2.7,thresholdDb:-19}],
 ['wind14','Против гула','Low cut','clean','water',{cutHp:145,lowDb:-3,denoise:.18,gateDb:-55}],
 ['ess14','Де-эссер','De-esser','clean','tone',{deess:.86,essDb19:-30,essHz19:6400,essRange20:15}],
 ['peaks14','Защита пиков','Peak control','clean','level',{compRatio:2.8,thresholdDb:-13,limitDb:-1.5}]
 ];
 const allKeys=[...Object.keys(K.features20),...K.frequencies.map(f=>'eq'+f),'essHz19','essDb19','attack19','release19','cutHp','cutLp','pitch','compRatio','thresholdDb','limitDb','lowDb','midDb','highDb','deess','denoise','gateDb','echo','delayMs','ping06','repeats','roomSize','reverb','decay','damping06','spread06','drive','hiss','crush14','focus14','trem','tremHz','mix14'];
 const neutral=Object.fromEntries(allKeys.map(k=>[k,K.defaults[k]]));
 for(const [id,ru,en,,,preset] of patches){
  const old=U.presets.find(x=>x[0]===id);
  const v={limitDb:-1,...preset};
  if(old)old[3]=v;else U.presets.push([id,ru,en,v])
 }
 const catalog=patches.concat(U.presets.filter(([id])=>!patches.some(p=>p[0]===id)).map(([id,r,e,p])=>[id,r,e,'studio','tune',p]));
 const cats=[['all','Все','All'],['voice','Голос','Voice'],['character','Персонажи','Characters'],['tone','Тембр','Tone'],['motion20','Модуляция','Modulation'],['stereo20','Стерео','Stereo'],['space','Среда','Space'],['clean','Очистка','Clean'],['studio','Студия','Studio']];
 const favorites=new Set();
 try{for(const k of JSON.parse(localStorage.getItem('audioStars14')||'[]'))favorites.add(k)}catch{}
 function chain(c){
  const a=c.audio05||{},previous=Array.isArray(a.chain15)?a.chain15.map(p=>({...p})):[];
  if(a.preset14){
   const patch={preset14:a.preset14,skip06:a.skip06||{},order06:a.order06||K.stages,previousMix14:a.previousMix14};
   for(const k of allKeys)patch[k]=a[k]??neutral[k];
   previous.push(patch)
  }
  return previous
 }
 function bake(layers){
  return {...neutral,preset14:'',compare15:null,previousMix14:1,skip06:{},order06:[...K.stages],...layers.at(-1),chain15:layers.slice(0,-1)}
 }
 function applyPatch(c,id){
  const row=catalog.find(x=>x[0]===id),stack=chain(c);
  if(!row){U.one('clip',c.id,bake([]));return}
  if(stack.length>=8){status(L('До 8 эффектов на клип','Up to 8 effects per clip'));return}
  const values={...neutral,skip06:{},order06:[...K.stages],preset14:id,limitDb:-1,...row[5]};
  if(values.gainDb&&!values.stageDb20)values.stageDb20=values.gainDb;delete values.gainDb;stack.push(values);
  U.one('clip',c.id,bake(stack))
 }
 function patchName(v){const r=catalog.find(x=>x[0]===v.preset14);return r?L(r[1],r[2]):v.preset14}
 function bypass(v,off){
  if(off&&v.mix14!==0){v.previousMix14=v.mix14??1;v.mix14=0}
  if(!off&&!v.mix14)v.mix14=v.previousMix14||1
 }
 function drawStack(host,c,active,select){
  const list=chain(c),stamp=JSON.stringify(list.map(x=>[x.preset14,x.mix14===0]));
  if(host.dataset.order!==stamp){
   host.dataset.order=stamp;host.replaceChildren();
   const save=(s,index)=>{if(index!=null)select(index,false);host.dataset.order='';U.one('clip',c.id,bake(s))};
   list.forEach((v,i)=>{
    const row=el('div','layer15'),name=el('button','layerName20',patchName(v)),amount=el('output');
    name.type='button';name.dataset.layer20=i;name.title=L('Настроить эффект','Edit effect')+' · '+name.textContent;
    name.onclick=()=>select(i,true);
    const on=el('input');on.type='checkbox';on.checked=!!v.mix14;on.ariaLabel=name.textContent;
    on.onchange=()=>{const s=chain(c);bypass(s[i],!on.checked);save(s)};
    const move=next=>{const s=chain(c);s.splice(next,0,...s.splice(i,1));save(s,next)};
    const up=button('prev',L('Выше','Earlier'),()=>move(i-1));up.disabled=!i;
    const down=button('next',L('Ниже','Later'),()=>move(i+1));down.disabled=i===list.length-1;
    const del=button('close',L('Удалить эффект','Remove effect'),()=>{
     const s=chain(c);s.splice(i,1);
     const which=Number(host.dataset.focus20);
     save(s,Math.max(0,Math.min(s.length-1,which-(i<which?1:0))))
    });
    row.append(on,name,amount,up,down,del);host.append(row)
   })
  }
  host.dataset.focus20=active;
  Array.from(host.children).forEach((row,i)=>{
   row.querySelector('.layerName20').setAttribute('aria-pressed',String(i===active));
   row.classList.toggle('active20',i===active);
   row.querySelector('output').textContent=Math.round(100*list[i].mix14)+'%'
  })
 }
 function detail(c,main){
  const d=el('dialog','a14-detail'),head=el('div','dialogHead'),body=el('div','dialogBody'),tabs=el('div','za-tabs'),mount=el('div');
  d.id='audioDetail14';head.append(el('h2','',L('Настройка звука','Sound settings')),button('close',L('Закрыть','Close'),()=>d.close()));
  function paint(key){
   for(const b of tabs.children)b.setAttribute('aria-pressed',String(key===b.dataset.scope));
   mount.replaceChildren();U.rack(mount,key,key==='clip'?c.id:key==='track'?c.track:'master');
   if(c.sequenceId&&key==='clip')mount.querySelector('[data-key=targetLufs]')?.closest('details')?.remove()
  }
  for(const [k,r,e] of [['clip','Клип','Clip'],['track','Дорожка','Track'],['master','Мастер','Master']]){
   const b=button(null,L(r,e),()=>paint(k),true);b.dataset.scope=k;tabs.append(b)
  }
  document.body.append(d);body.append(tabs,mount);d.append(head,body);
  d.onclose=()=>{d.remove();if(C()===c)main()};paint('clip');d.showModal()
 }
 const inputRange=(name,min,max,step)=>{const s=el('input','a14-range');s.type='range';s.min=min;s.max=max;s.step=step;s.ariaLabel=name;return s};
 function fill(s,v){s.value=v;s.style.setProperty('--pc',((+s.value-s.min)/(s.max-s.min)*100)+'%')}
 function normalizer(c,box){
  if(!c.asset)return;
  const bar=el('div','a14-row'),label=el('span','',L('Нормализация','Loudness')),target=number('LUFS',-36,-6,.1),note=el('small','a14-note');
  target.value=c.audio05?.targetLufs??ZeroSettings.values.lufs??-16;
  let ac=null;
  const state=()=>{
   const a=c.audio05,enabled=!!a?.normalize&&Number.isFinite(a.measuredLufs);
   btn.textContent=enabled?L('Отключить','Disable'):L('Измерить','Measure');
   btn.setAttribute('aria-pressed',String(enabled));
   const info=a?.meter20;
   note.textContent=enabled?L('На входе ','Input ')+a.measuredLufs.toFixed(1)+' LUFS'+(Number.isFinite(info?.peakDb)?' · '+info.peakDb.toFixed(1)+' dBTP · '+(info.rangeLu||0).toFixed(1)+' LU LRA':'')+(info?.short20?L(' · окно 400 мс',' · 400 ms window'):''):L('Измерение громкости выбранного фрагмента','Measure loudness of this clip');
   if(enabled&&info&&!Sound19.same(c,{...info,id:info.proxy}))note.textContent+=L(' · Фрагмент изменён. Измерьте заново.',' · Selection changed. Measure again.')
  };
  const btn=button(null,L('Нормализация громкости','Normalize loudness'),async()=>{
   if(ac){ac.abort();return}
   if(c.audio05?.normalize&&Number.isFinite(c.audio05.measuredLufs)){U.one('clip',c.id,{normalize:false});state();return}
   const owner=P,segment=Sound19.source(c),{id:source,offset:off,span:ms}=segment;
   ac=new AbortController();btn.textContent=L('Отмена','Cancel');
   try{
    const result=await ZeroDSP.measure(source,off,ms,v=>note.textContent=Math.round(v*100)+'%',ac.signal);
    if(ac.signal.aborted||P!==owner||!P.clips.includes(c)||!btn.isConnected||!Sound19.same(c,segment)||U.locked('clip',c.id)){state();return}
    if(!Number.isFinite(result.measuredLufs))throw Error(L('Нет измеримого сигнала','No measurable signal'));
    U.one('clip',c.id,Sound19.measured(result,segment,+target.value));state()
   }catch(err){state();if(!ac.signal.aborted)note.textContent=err.message}
   finally{ac=null}
  });
  target.onchange=()=>{target.value=clamp(+target.value,-36,-6);U.one('clip',c.id,{targetLufs:+target.value})};
  state();bar.append(label,target,el('small','','LUFS'),btn);box.append(bar,note)
 }
 function basic(ui,c){
  const top=el('div','a14-row'),name=L('Громкость','Volume'),gain=number(name,-60,20,.1),range=inputRange(name,-60,20,.1);
  range.title=L('Изменить громкость · двойной щелчок для сброса','Adjust volume · double-click to reset');
  const prev=button('prev',L('Предыдущая точка','Previous key'),()=>go(-1)),next=button('next',L('Следующая точка','Next key'),()=>go(1));
  const onKey=()=>U.points(c).find(k=>Math.abs(k.t-atTime(c))<.5);
  const key=button('key',L('Добавить или убрать точку','Toggle gain key'),()=>{
   stop();const hit=onKey(),pts=U.points(c),t=atTime(c);
   U.one('clip',c.id,{gainKeys:hit?pts.filter(x=>x.t!==hit.t):U.upsert(pts,t,U.at(c,t))})
  });
  function go(dir){const a=U.points(c),q=(dir<0?a.reverse():a).find(k=>(k.t-atTime(c))*dir>.5);if(q){stop();seek(c.start+q.t)}}
  const set=v=>{
   v=Math.round(clamp(v,-60,20)*10)/10;const pts=U.points(c);
   U.write('clip',c.id,pts.length?{gainKeys:U.upsert(pts,atTime(c),v)}:{gainDb:v})
  };
  range.onpointerdown=()=>{if(U.points(c).length)stop()};gesture(range,set);
  range.ondblclick=()=>{const snap=historyStep();set(0);U.finish(snap)};
  gain.onchange=()=>{const snap=historyStep();if(gain.value!=='')set(+gain.value);U.finish(snap);gain.value=U.at(c,atTime(c)).toFixed(1)};
  top.append(icon('level'),el('b','',name),gain,el('small','',L('дБ','dB')),prev,key,next);
  const scale=el('div','a14-ticks');
  for(const db of [-60,-36,-24,-12,0,12,20]){
   const b=button(null,String(db),()=>{const snap=historyStep();set(db);U.finish(snap)},true);
   b.style.left=(db+60)*1.25+'%';b.title=db+' dB';scale.append(b)
  }
  const fades=el('div','a14-fades'),pan=el('div','a14-pan');
  const graphs=sides.map(k=>miniFade(c,k,fades));
  U.row(pan,'clip',c.id,'pan');
  const transport=el('div','a14-transport');
  if(c.asset)transport.append(button('pitch',L('Скорость и тон','Speed & pitch'),()=>rcStudio.changeTab('speed05'),true));
  transport.append(button('tune',L('Аудиомикшер','Audio mixer'),()=>U.openMixer(c.track),true));
  const voice=el('section','voice20');window.Voice20?.controls(voice,c);
  const treatment=el('section','a14-treat');
  normalizer(c,treatment);
  ui.append(top,range,scale,fades,pan,voice,transport,treatment);
  function clock(){
   const db=U.at(c,atTime(c));fill(range,db);
   if(document.activeElement!==gain)gain.value=db.toFixed(1);
   key.setAttribute('aria-pressed',String(!!onKey()));
   const pts=c.audio05?.gainKeys;prev.disabled=!pts?.some(a=>a.t<atTime(c)-.5);next.disabled=!pts?.some(a=>a.t>atTime(c)+.5)
  }
  const root=ui.parentElement;
  root.clock14=clock;root.sync14=()=>{clock();graphs.forEach(g=>g.update())};
  root.waves14=()=>graphs.forEach(g=>g.draw());root.sync14()
 }
 function gallery(ui,c){
  const field=el('div','a14-find'),input=el('input'),filters=el('div','a14-cats'),grid=el('div','a14-grid');
  input.type='search';input.placeholder=L('Найти аудиоэффект','Search audio effects');input.ariaLabel=input.placeholder;field.append(icon('search'),input);
  const knobs=el('div','fxParams20'),stack=el('div','stack15'),current=el('div','a14-active'),title=el('strong'),mix=inputRange(L('Доля эффекта','Wet mix'),0,100,1),val=el('output');
  const orig=button(null,L('Сравнить с оригиналом','Compare with dry signal'),()=>{
   const s=chain(c);
   if(s.length){
    const off=s.some(x=>x.mix14>0),mask=off?s.map(x=>!!x.mix14):c.audio05.compare15;
    for(let i=0;i<s.length;i++)if(off||!mask||mask[i])bypass(s[i],off);
    U.one('clip',c.id,{...bake(s),compare15:off?mask:null});update();return
   }
   const p=K.settings(c);U.one('clip',c.id,p.mix14?{mix14:0,previousMix14:p.mix14}:{mix14:c.audio05?.previousMix14||1});update()
  });
  const remove=button('reset',L('Сбросить эффекты','Reset effects'),()=>{applyPatch(c,'');update()});
  const line=el('div','a14-row');line.append(title,orig,remove);current.append(line,mix,val);
  let selected=-1;
  const select=(n,redraw)=>{selected=n;if(redraw)update()};
  gesture(mix,v=>{
   const s=chain(c);
   if(!s.length||!s[selected])return;
   if(v===0)bypass(s[selected],true);else s[selected].mix14=v/100;
   U.write('clip',c.id,bake(s))
  });
  let cat='all';
  const controls=[];
  function choose(k){cat=k;for(const b of controls)b.setAttribute('aria-pressed',String(b.dataset.cat===k));paint()}
  for(const [k,r,e] of [['fav','Избранное','Favorites'],...cats]){
   const b=button(k==='fav'?'star':null,L(r,e),()=>choose(k),k!=='fav');
   b.dataset.cat=k;filters.append(b);controls.push(b)
  }
  function update(){
   const all15=chain(c);
   if(selected<0||selected>=all15.length)selected=all15.length-1;
   const edit=all15[selected],v=edit?.mix14??1;
   drawStack(stack,c,selected,select);
   const item=catalog.find(p=>p[0]===edit?.preset14);
   current.hidden=!all15.length;
   window.Voice20?.effect(knobs,item,c,selected);
   title.textContent=item?L(item[1],item[2]):L('Доля эффекта','Wet mix');
   const enabled15=new Set(all15.filter(x=>x.mix14).map(x=>x.preset14));const live=all15.length?enabled15.size:v;orig.textContent=live?L('Оригинал','Bypass'):L('Вернуть','Enable');
   orig.setAttribute('aria-pressed',String(!live));
   fill(mix,v*100);val.textContent=Math.round(v*100)+'%';
   for(const n of grid.querySelectorAll('[data-fx14]'))n.setAttribute('aria-pressed',String(enabled15.has(n.dataset.fx14)))
  }
  function paint(){
   grid.replaceChildren();
   const q=input.value.trim().toLowerCase();
   for(const [id,r,e,group,key] of catalog){
    if((cat==='fav'?!favorites.has(id):cat!=='all'&&cat!==group)||!(r+' '+e+' '+group).toLowerCase().includes(q))continue;
    const cell=el('div','a14-cell'),b=button(key,L(r,e),()=>{selected=-1;applyPatch(c,id);update()},true);
    b.dataset.fx14=id;b.dataset.family20=group;
    const fav=button('star',L('В избранное','Favorite')+' · '+L(r,e),()=>{
     if(favorites.has(id))favorites.delete(id);else favorites.add(id);
     try{localStorage.setItem('audioStars14',JSON.stringify([...favorites]))}catch{}
     if(cat==='fav')paint();else fav.setAttribute('aria-pressed',String(favorites.has(id)))
    });
    fav.classList.add('a14-fav');fav.setAttribute('aria-pressed',String(favorites.has(id)));
    cell.append(b,fav);grid.append(cell)
   }
   if(!grid.children.length)grid.append(el('p','a14-note',cat==='fav'?L('Нажмите звезду на карточке эффекта','Star a card to add it here'):L('Нет совпадений','No matches')));
   update()
  }
  input.oninput=paint;ui.parentElement.sync14=update;
  ui.append(field,filters,stack,current,knobs,grid);choose('all')
 }
 let tab='basic',owner;
 function panel(host,c){
  if(c.detach05){host.append(el('p','a14-note',L('Звук отделён. Выберите клип на аудиодорожке.','Sound is detached. Select its audio clip.')));return}
  if(c!==owner){owner=c;tab='basic'}
  const root=el('div','a14'),tabs=el('div','a14-nav'),body=el('div','a14-body');
  root.dataset.id=c.id;
  function show(name){
   if(tab!==name){tab=name;paint()}
   const sc=root.closest('#details');
   if(sc&&sc.scrollTop>0)sc.scrollTop=0
  }
  const a=button('level',L('Основные','Basic'),()=>show('basic'),true);
  const b=button('tone',L('Эффекты','Effects'),()=>show('fx'),true);
  a.dataset.audio14='basic';b.dataset.audio14='fx';
  const adv=button('tune',L('Подробные настройки звука','Detailed audio settings'),()=>detail(c,paint));adv.id='advanced14';
  const playBtn=button('play',L('Прослушать с начала клипа','Play from clip start'),()=>{
   if(playing){stop();return}
   seek(c.start);play()
  });
  const pro=button('tune',L('Обработка','Process'),()=>show('studio19'),true);
  pro.dataset.audio14='studio19';
  tabs.append(a,b,pro,playBtn,adv);
  const meter=U.meter(c.sequenceId?'master':c.id);
  meter.classList.add('a14-meter');meter.querySelector('output').remove();
  if(c.sequenceId)meter.title=L('Общий выход · дБ','Master output · dB');
  tabs.append(meter);root.append(tabs,body);host.append(root);
  function paint(){
   a.setAttribute('aria-pressed',String(tab==='basic'));b.setAttribute('aria-pressed',String(tab==='fx'));
   pro.setAttribute('aria-pressed',String(tab==='studio19'));root.clock14=root.waves14=root.sync14=null;body.replaceChildren();
   if(tab==='basic')basic(body,c);else if(tab==='studio19')Sound19.panel(body,c,normalizer);else gallery(body,c);
   if(U.locked('clip',c.id)){
    for(const e of body.querySelectorAll('input:not([type=search]),select,button:not([data-cat],.a14-fav)'))e.disabled=true
   }
  }
  root.play14=()=>{
   if(playBtn.dataset.playing===String(playing))return;
   playBtn.dataset.playing=String(playing);playBtn.replaceChildren(icon(playing?'stop':'play'));
   playBtn.title=playBtn.ariaLabel=playing?L('Остановить','Stop'):L('Прослушать с начала клипа','Play from clip start')
  };
  paint();root.play14()
 }
 function clock(){
  const n=document.querySelector('#details .a14');if(!n)return;
  n.play14();if(owner?.audio05?.gainKeys?.length)n.clock14?.()
 }
 function trackMic(ct,t){
  const b=button('mic',L('Записать с микрофона','Record from microphone')+' · '+t.name,e=>{e.stopPropagation();window.record14?.(t.id)});
  b.classList.add('a14-mic');b.disabled=!!t.locked;ct?.prepend(b)
 }
 const mic=button('mic',L('Записать с микрофона в позиции курсора','Record from microphone at playhead'),()=>window.record14?.());
 mic.id='mic14';$('trackAdd').before(mic);
 return {clock,handles,panel,trackMic,sync,waveReady,catalog,applyPatch,icon,button,chain,bake,bypass,patchName}
})();
