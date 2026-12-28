/* Clip mastering follows the creative rack so patch changes preserve the mix. */
window.Sound19=(()=>{
 'use strict';
 const presets=[
  ['Диктор','Narration',-16,{cutHp:78,thresholdDb:-18,compRatio:2.8,focus14:.42,deess:.62,eq250:-2,eq2500:2.5,eq10000:1,attack19:9,release19:110,level20:.24,makeup20:2.5}],
  ['Подкаст','Podcast',-16,{cutHp:66,thresholdDb:-19,compRatio:3.6,focus14:.33,deess:.68,essHz19:5300,eq80:1.5,eq250:-1.5,eq4000:1,attack19:6,release19:150,level20:.31,makeup20:3.5}],
  ['Шумная улица','Outdoors',-16,{cutHp:125,denoise:.82,focus14:.75,gateDb:-42,gateRange20:15,deess:.4,compRatio:2,thresholdDb:-17,eq250:-2,eq2500:2,eq14000:-3,makeup20:2}],
  ['Тихая речь','Quiet voice',-15,{cutHp:85,denoise:.41,focus14:.36,deess:.47,compRatio:2.8,thresholdDb:-19,eq800:1,eq2500:2,makeup20:4,level20:.58,release19:175}],
  ['Интервью','Interview',-16,{cutHp:93,denoise:.4,focus14:.6,compRatio:2.45,thresholdDb:-20,makeup20:3.5,eq160:-1.5,eq1500:1.5,deess:.6,level20:.64,attack19:12,release19:210}],
  ['Стрим','Livestream',-15,{cutHp:76,denoise:.48,focus14:.5,compRatio:3.5,thresholdDb:-19,makeup20:4,eq160:1.5,eq4000:2,deess:.68,gateDb:-45,gateRange20:22,level20:.34,attack19:4,release19:95}],
  ['Мягкий голос','Soft voice',-17,{cutHp:73,eq160:1.5,eq4000:-1,eq6500:-1.5,deess:.79,essRange20:16,essHz19:6250,essRelease20:90,thresholdDb:-17,compRatio:2,makeup20:2,attack19:12,release19:178}],
  ['Разборчивость','Clarity',-16,{cutHp:84,denoise:.22,focus14:.55,eq250:-2,eq500:-2,eq1500:1.5,eq2500:2.5,eq4000:1,air20:.19,deess:.6,compRatio:2.5,thresholdDb:-19,makeup20:2.5}],
  ['Звонок','Call',-16,{cutHp:128,denoise:.64,focus14:.54,eq160:1.5,eq800:-2,eq1500:1.5,eq4000:2,cutLp:10800,deess:.6,essHz19:4800,compRatio:2.1,thresholdDb:-18,makeup20:3,level20:.52}],
  ['Кинодиалог','Dialogue',-19,{cutHp:65,focus14:.28,denoise:.25,eq160:1,eq500:-1.5,eq2500:1.5,deess:.51,compRatio:1.8,thresholdDb:-22,makeup20:2.5,level20:.15,knee20:10,attack19:22,release19:245}],
  ['Музыка','Music',-14,{cutHp:21,compRatio:1.45,thresholdDb:-13,makeup20:1,attack19:32,release19:210,eq80:1.5,eq250:-1,eq14000:1.5,width20:.18}],
  ['Концерт','Live',-17,{cutHp:35,compRatio:1.8,thresholdDb:-17,makeup20:1.5,attack19:22,release19:250,eq80:1.5,eq250:-2,eq2500:1,eq6500:-1,width20:.14}]
 ];
 const K=ZeroAudioKernel,frequencies=K.frequencies;
 const bands20=[
  ['Ровно','Flat',[]],
  ['Голос','Voice',[-4,-2,-1,-2,-1,0,1.5,3,1,0,.5,.5]],
  ['Тепло','Warmth',[1.5,3,2.5,1,-.5,-.5,0,.5,-.5,-1,-1.5,-1]],
  ['Чёткость','Definition',[-3,-1,-1,-2,-1,0,1,2,2.5,0,1,1.5]],
  ['Глубина','Depth',[4,4,2,-1,-2,-1,0,1,1,1,1.5,2]],
  ['Мягкость','Silk',[-2,-.5,1,0,0,.5,0,-1,-1.5,-3,-1,0]]
 ];
 function source(c){
  const view=ZeroSpeed.projected(c),offset=view.in||0;
  return {id:view.asset,offset,span:view===c?ZeroSpeed.sourceAt(c,c.duration)-offset:c.duration}
 }
 function same(c,s){
  const v=source(c);return v.id===s.id&&v.offset===s.offset&&Math.abs(v.span-s.span)<.5
 }
 function measured(result,s,target){
  const {measuredLufs,peakDb,rangeLu,short20}=result;
  return {normalize:true,measuredLufs,targetLufs:target,meter20:{peakDb,rangeLu,short20,offset:s.offset,span:s.span,proxy:s.id}}
 }
 function tune(row,result,c){
  const [_,name,target,recipe]=row;
  const a=c.audio05||{},out={enabled:true,knee20:8,limitDb:-1.2,...recipe,preset:name};
  const {measuredLufs:l,peakDb:pk,rangeLu:r}=result;
  const rounded=x=>Math.round(10*x)/10;
  // Adapt to the crest factor of this recording. Do not compress quiet
  // consonants twice when the input strip is already doing the same job.
  const crest=clamp((pk-l)-12,-7,9),range=Number.isFinite(r)&&r>0?r:5;
  out.thresholdDb=rounded(clamp(out.thresholdDb+.31*crest,-32,-9));
  out.knee20=rounded(clamp(out.knee20+.28*crest,4,14));
  out.makeup20=rounded(clamp(out.makeup20+.135*crest,0,6));
  if(out.level20)out.level20=rounded(clamp(out.level20+(range-5)*.024,.08,.77));
  if(out.gateDb)out.gateDb=rounded(clamp(out.gateDb+.28*crest,-56,-37));
  if(out.deess)out.essDb19=rounded(clamp(target-10+.3*crest,-38,-19));
  const input=a.input20?.enabled===false?{}:a.input20;
  for(const key of ['denoise','focus14','deess']){
   const used=Math.max(a[key]||0,input?.[key]||0,...(a.chain15||[]).map(v=>v?.mix14===0?0:v?.[key]||0));
   if(out[key]&&used)out[key]=Math.max(0,Math.round(100*(out[key]-used*.91))/100)
  }
  return out
 }
 // Response uses the same RBJ bell coefficients as the 48 kHz rack.
 function graph(box,mode,config,locked,controls){
  const holder=el('div','curve20'),view=el('canvas'),read=el('output');
  holder.append(view,read);box.append(holder);
  const eq=mode==='eq',H=eq?159:111;
  if(!eq)view.className='compGraph20';
  view.ariaLabel=eq?tr('АЧХ эквалайзера','Equalizer response'):tr('Кривая компрессора','Compression curve');
  view.title=eq?tr('Потяните точку по вертикали. Двойной щелчок сбрасывает полосу.','Drag vertically. Double-click a point to reset.'):tr('Перетаскивайте порог компрессора влево и вправо.','Drag horizontally to change the threshold.');
  view.style.height=H+'px';
  const ctx=view.getContext('2d');let width=0,hold=null;
  const left=24,right=12,top=14,bottom=H-19,inner=()=>width-left-right;
  const X=x=>left+inner()*(eq?Math.log(x/20)/Math.log(1000):(x+60)/60);
  const Y=v=>top+(bottom-top)*(eq?(.5-v/28):-v/60);
  function response(p){
   const a=frequencies.filter(f=>p['eq'+f]).map(f=>{
    const gain=10**(p['eq'+f]/40),w=2*Math.PI*f/48000,alpha=Math.sin(w)/(2*p.eqQ20);
    return [Math.cos(w),alpha*gain,alpha/gain]
   });
   return f=>{
    const angle=f*2*Math.PI/48000,c=Math.cos(angle),s=Math.sin(angle);let db=0;
    for(const [w,b,d] of a){const u=(c-w)**2;db+=10*Math.log10((u+(s*b)**2)/(u+(s*d)**2))}
    return db
   }
  }
  function comp(p,v){
   const a=v-p.thresholdDb,k=p.knee20,drop=(1-1/p.compRatio)*(a<=-k/2?0:k>0&&a<k/2?(a+k/2)**2/(2*k):a);
   return Math.min(p.limitDb||0,v-drop+p.makeup20+p.gainDb)
  }
  const point=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke()};
  const lines=(a,b,c,d,color)=>{ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke()};
  function draw(){
   if(!box.open||!view.isConnected||view.clientWidth<60)return;
   const p=config(),dpr=Math.min(2,window.devicePixelRatio||1),col=getComputedStyle(holder).color;
   width=view.clientWidth;
   if(view.width!==Math.round(width*dpr)||view.height!==Math.round(H*dpr)){view.width=Math.round(width*dpr);view.height=Math.round(H*dpr)}
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,H);ctx.font='10px Segoe UI, sans-serif';
   ctx.fillStyle='#a0b3ba';ctx.textAlign='right';
   for(const db of eq?[-12,-6,0,6,12]:[-60,-40,-20,0]){
    lines(left,Y(db),width-right,Y(db),db?'#ffffff17':'#ffffff45');
    ctx.fillText((db>0?'+':'')+db,left-5,Y(db)+3)
   }
   ctx.textAlign='center';
   for(const f of eq?[40,100,250,1000,4000,10000]:[-60,-40,-20,0]){
    const x=X(f);lines(x,top,x,bottom,'#ffffff10');ctx.fillText(f>=1000?f/1000+'k':String(f),x,H-5)
   }
   if(!eq)lines(left,Y(-60),width-right,Y(0),'#ffffff55');
   const y=eq?response(p):v=>comp(p,v);
   ctx.save();ctx.beginPath();ctx.rect(left,top-2,inner(),bottom-top+4);ctx.clip();
   ctx.beginPath();
   for(let x=0;x<=inner();x++){
    const v=eq?20*1000**(x/inner()):60*x/inner()-60;
    if(x)ctx.lineTo(left+x,Y(y(v)));else ctx.moveTo(left,Y(y(v)))
   }
   ctx.lineWidth=1.9;ctx.strokeStyle=col;ctx.stroke();ctx.lineTo(width-right,bottom);ctx.lineTo(left,bottom);ctx.closePath();
   const fade=ctx.createLinearGradient(0,top,0,bottom);fade.addColorStop(0,col);fade.addColorStop(1,'#0000');ctx.globalAlpha=.26;ctx.fillStyle=fade;ctx.fill();ctx.restore();
   if(eq)for(const f of frequencies){
    const key='eq'+f,g=p[key];
    point(X(f),Y(g),hold?.key===key?5:3.3,hold?.key===key?col:'#152023',col)
   }else{
    const f=p.thresholdDb;lines(X(f),top,X(f),bottom,'#e4c37888');
    point(X(f),clamp(Y(y(f)),top,bottom),4.5,'#131b1f','#ecc57c')
   }
   read.hidden=!hold;
   if(hold)read.textContent=(eq?hold.key.slice(2)+' Hz · ':'')+Number(p[hold.key].toFixed(1))+' dB'
  }
  function pick(e){
   if(!eq)return 'thresholdDb';
   const x=e.clientX-view.getBoundingClientRect().left;
   return 'eq'+frequencies.reduce((a,f)=>Math.abs(X(a)-x)<=Math.abs(X(f)-x)?a:f)
  }
  function move(e){
   if(!hold||hold.id!==e.pointerId)return;
   const rect=view.getBoundingClientRect(),value=eq?28*(.5-(e.clientY-rect.top-top)/(bottom-top)):60*(e.clientX-rect.left-left)/inner()-60;
   const s=controls.get(hold.key);s.value=Math.round(value*2)/2;s.oninput()
  }
  view.onpointerdown=e=>{
   if(locked()||e.button||hold)return;e.preventDefault();
   hold={id:e.pointerId,key:pick(e)};view.setPointerCapture(e.pointerId);move(e)
  };
  view.onpointermove=move;
  view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{
   if(!hold||hold.id!==e.pointerId)return;const s=controls.get(hold.key);hold=null;s.onchange();draw()
  };
  view.ondblclick=e=>{if(!locked())controls.get(pick(e)).ondblclick()};
  box.addEventListener('toggle',draw);
  const observer=new ResizeObserver(draw);observer.observe(view);
  return {draw,stop:()=>observer.disconnect()}
 }
 const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text)x.textContent=text;return x};
 function panel(body,c,normalizer){
  const U=ZeroAudioUI,L=tr,root=el('section','mix19'),locked=()=>U.locked('clip',c.id);
  body.append(root);
  const data=()=>c.audio05?.studio19||{},cfg=()=>K.settings({audio05:{...data(),enabled:true}}),line=(r,e)=>el('small','a14-note',L(r,e));
  function button(text,fn){
   const b=el('button','',text);b.type='button';b.onclick=fn;return b
  }
  function group(ru,en,opened=true){
   const box=el('details'),s=el('summary','',L(ru,en));box.open=opened;box.append(s);root.append(box);return box
  }
  const auto=group('Автоулучшение','Auto enhance'),grid=el('div','mix19-presets'),note=line('Анализ фрагмента и настройка обработки','Measure the selection and tune processing');
  auto.append(grid,note);
  const charts=[],sliders=new Map();let task;
  function redraw(){
   const scroll=$('details').scrollTop,opened=Array.from(root.querySelectorAll('details'),d=>d.open);
   charts.forEach(g=>g.stop());body.replaceChildren();panel(body,c,normalizer);
   body.querySelectorAll('.mix19 details').forEach((b,i)=>{b.open=opened[i]??true});
   $('details').scrollTop=scroll
  }
  function cancel(){task?.abort();task=null}
  async function enhance(row,b){
   if(task){cancel();note.textContent=L('Отменено','Cancelled');return}
   if(!c.asset||locked())return;
   const ac=task=new AbortController(),p=P,segment=source(c),{id,offset:off,span}=segment;
   const before=[...b.childNodes];b.textContent=L('Отмена','Cancel');grid.querySelectorAll('button').forEach(x=>x.disabled=x!==b);
   try{
    const result=await ZeroDSP.measure(id,off,span,n=>note.textContent=Math.round(n*100)+'%',ac.signal);
    if(ac.signal.aborted||P!==p||!root.isConnected||!P.clips.includes(c)||locked()||!same(c,segment))return;
    const m=result.measuredLufs;
    if(!Number.isFinite(m))throw Error(L('Нет измеримого сигнала','No signal'));
    U.one('clip',c.id,{...measured(result,segment,row[2]),studio19:tune(row,result,c)});
    redraw()
   }catch(e){if(!ac.signal.aborted)note.textContent=e.message}
   finally{b.replaceChildren(...before);if(task===ac)task=null;if(!task)grid.querySelectorAll('button').forEach(x=>x.disabled=locked())}
  }
  if(c.asset){
   for(const row of presets){
    const b=button(L(row[0],row[1]),()=>enhance(row,b));b.dataset.enhance19=row[1];
    b.setAttribute('aria-pressed',String(data().preset===row[1]&&data().enabled!==false));
    b.append(el('small','',row[2]+' LUFS'));b.title=L('Измерить и настроить','Measure and adjust')+' · '+row[2]+' LUFS';grid.append(b)
   }
   normalizer(c,auto)
  }else auto.remove();
  const controls=el('div','mix19-ops'),active=button(data().enabled===false?L('Включить обработку','Enable mastering'):L('Обработка включена','Mastering on'),()=>{
   cancel();U.one('clip',c.id,{studio19:{...data(),enabled:data().enabled===false}});redraw()
  });
  active.setAttribute('aria-pressed',String(data().enabled!==false));
  active.title=L('Сравнить с исходным сигналом без дополнительной обработки. Нормализация включается отдельно.','Bypass mastering. Loudness is independent.');
  controls.append(active,button(L('Сбросить','Reset'),()=>{cancel();U.one('clip',c.id,{studio19:null,normalize:false});redraw()}));root.prepend(controls);
  function slider(parent,key,ru,en,min,max,step,unit='',mult=1,vertical=false){
   const name=L(ru,en),label=el('label',vertical?'band19':'fader19'),s=el('input'),value=el('output'),caption=el('span','',name);
   s.type='range';s.min=min;s.max=max;s.step=step;s.dataset.key19=key;s.ariaLabel=name;
   label.append(caption,s,value);parent.append(label);sliders.set(key,s);
   const paint=v=>{s.value=v;value.textContent=(+s.value>0&&min<0&&max>0?'+':'')+String(+Number(s.value).toFixed(2))+unit;s.style.setProperty('--gain20',((+s.value-min)/(max-min)*100)+'%');s.ariaValueText=value.textContent};
   paint(cfg()[key]*mult);
   let undo;
   s.oninput=()=>{
    if(locked())return;
    if(task)cancel();
    undo??=historyStep();paint(+s.value);
    U.write('clip',c.id,{studio19:{...data(),enabled:true,preset:null,[key]:+s.value/mult}});
    active.textContent=L('Обработка включена','Mastering on');active.setAttribute('aria-pressed','true');for(const g of charts)g.draw();grid.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
   };
   s.onchange=s.onblur=s.onpointercancel=()=>{if(undo)U.finish(undo);undo=null};
   s.ondblclick=()=>{s.value=ZeroAudioKernel.defaults[key]*mult;s.oninput();s.onchange()};
   s.title=name+' · '+L('Двойной щелчок для сброса','Double-click to reset')
  }
  const db=L(' дБ',' dB'),hz=L(' Гц',' Hz'),ms=L(' мс',' ms');
  const level=group('Уровни','Levels'),vu=el('div','mixMeters20'),peak=el('output'),rms=el('output');
  const read=el('div','mixRead20');read.append(peak,rms);level.append(read,vu);
  const bars=['L','R'].map(t=>{
   const row=el('div','mixBar20'),strip=el('div'),color=el('i'),mark=el('b'),text=el('output');
   strip.append(color,mark);row.append(el('span','',t),strip,text);vu.append(row);
   return {color,mark,text,keep:-120,until:0}
  });
  const reductions=el('div','reduce20'),readouts=new Map();
  for(const [key,ru,en] of [['noise','Шум','Noise'],['sibilance','Свист','Ess'],['compressor','Сжатие','Comp'],['limiter','Лимитер','Limit']]){
   const b=el('div'),out=el('output');b.append(el('span','',L(ru,en)),out);reductions.append(b);readouts.set(key,out)
  }
  level.append(reductions);
  const fmt=n=>Number.isFinite(n)&&n>-98?n.toFixed(1):'−∞';
  function meter(){
   if(!root.isConnected||!body.contains(root)){cancel();for(const x of charts)x.stop();return}
   if(level.open){
    const v=ZeroDSP.meter(c.sequenceId?'master':c.id),now=performance.now();
    peak.textContent=L('Пик ','Peak ')+fmt(v.peakDb)+db;rms.textContent='RMS '+fmt(v.db)+db;
    peak.classList.toggle('hot20',v.peakDb>=-.1);
    bars.forEach(({color,mark,text},i)=>{
     const b=bars[i],n=v.channels?.[i]??v.peakDb??-100;
     if(n>=b.keep||now>b.until){b.keep=n;b.until=now+880}
     color.style.clipPath='inset(0 '+clamp(-n*5/3,0,100)+'% 0 0)';
     mark.style.left=clamp(100+b.keep*5/3,0,99.7)+'%';mark.hidden=b.keep<=-60;
     text.textContent=fmt(n)
    });
    for(const [key,out] of readouts){
     const n=v.reduction20?.[key]||0;out.textContent=(n>.05?'−'+n.toFixed(1):'0.0')+db;out.classList.toggle('lit20',n>.25)
    }
   }
   setTimeout(meter,playing?68:240)
  }
  setTimeout(meter,50);
  if(c.sequenceId)level.append(line('Сборный клип · индикаторы мастер-шины','Compound clip · master meters'));
  slider(level,'gainDb','Выход','Output',-30,18,.5,db);
  slider(level,'level20','Выравнивание','Leveling',0,100,1,'%',100);
  slider(level,'limitDb','Лимитер','Ceiling',-24,0,.1,db);
  const eq=group('Эквалайзер · 12 полос','12-band EQ'),quick=el('div','eqQuick20'),bands=el('div','bands19');
  for(const [r,e,values] of bands20){
   const b=button(L(r,e),()=>{
    if(locked())return;
    cancel();const values20=Object.fromEntries(frequencies.map((f,i)=>['eq'+f,values[i]??0]));
    U.one('clip',c.id,{studio19:{...data(),...values20,enabled:true,preset:null,eqQ20:1.45}});redraw()
   });
   b.dataset.eq20=e;quick.append(b)
  }
  eq.append(quick);
  charts.push(graph(eq,'eq',cfg,locked,sliders));
  eq.append(bands);
  for(const f of frequencies){
   const t=f>=1000?f/1000+'k':String(f);
   slider(bands,'eq'+f,t,t,-12,12,.5,'',1,true)
  }
  slider(eq,'eqQ20','Добротность Q','Band Q',.55,3.5,.05);
  eq.append(line('Тяните точки вверх или вниз. Чем выше Q, тем уже полоса.','Drag a point up or down. Higher Q narrows its band.'));
  const ess=group('Деэссер','De-esser');
  slider(ess,'deess','Смягчение','Amount',0,100,1,'%',100);
  slider(ess,'essHz19','Частота','Frequency',2500,11000,50,hz);
  slider(ess,'essDb19','Порог','Threshold',-60,0,.5,db);
  slider(ess,'essRange20','Подавление','Max reduction',1,22,.5,db);
  slider(ess,'essRelease20','Восстановление','Release',15,220,1,ms);
  ess.append(line('Чаще всего свист слышен в диапазоне 5–9 кГц. При нулевом смягчении деэссер выключен.','Listen around 5–9 kHz. Zero amount bypasses de-essing.'));
  const dynamics=group('Динамика','Dynamics');
  charts.push(graph(dynamics,'comp',cfg,locked,sliders));
  slider(dynamics,'thresholdDb','Порог','Threshold',-60,0,.5,db);
  slider(dynamics,'compRatio','Сжатие','Ratio',1,20,.1,':1');
  slider(dynamics,'knee20','Мягкость порога','Knee',0,24,.5,db);
  slider(dynamics,'attack19','Атака','Attack',.5,100,.5,ms);
  slider(dynamics,'release19','Восстановление','Release',10,800,5,ms);
  slider(dynamics,'makeup20','Компенсация','Makeup',0,16,.5,db);
  const noise=group('Шум и паузы','Noise and pauses');
  slider(noise,'denoise','Шумоподавление','Denoise',0,100,1,'%',100);
  slider(noise,'focus14','Выделить речь','Speech focus',0,100,1,'%',100);
  slider(noise,'cutHp','Срез низких','Low cut',0,300,1,hz);
  slider(noise,'gateDb','Порог гейта','Gate',-90,-6,1,db);
  slider(noise,'gateRange20','Глубина','Range',2,80,1,db);
  noise.append(line('Гейт приглушает паузы ниже порога. При −90 дБ он выключен.','The gate attenuates pauses below the threshold. −90 dB turns it off.'));
  if(locked())root.querySelectorAll('input,button').forEach(x=>x.disabled=true)
 }
 return {panel,source,same,measured,tune,presets}
})();
