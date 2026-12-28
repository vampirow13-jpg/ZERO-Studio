/* ZERO · live input strip, rendered voice mode and per-effect controls. */
window.Voice20=(()=>{
 'use strict';
 const U=ZeroAudioUI,L=tr,K=ZeroAudioKernel;
 const item=(label,fn,tip=label)=>{const b=el('button','',label);b.type='button';b.onclick=fn;b.title=tip;return b};
 function control(parent,{key,name,lo=0,hi=100,step=1,unit='%',scale=100,value=0,initial=0,write,done}){
  const row=el('label','voiceRow20'),caption=el('span','',name),s=el('input'),out=el('output');
  s.type='range';s.ariaLabel=name;s.dataset.voice20=key;
  s.min=lo;s.max=hi;s.step=step;s.title=name+' · '+L('Двойной щелчок для сброса','Double-click to reset');
  function paint(val){
   s.value=val*scale;out.textContent=(+s.value>0&&lo<0?'+':'')+Number((+s.value).toFixed(2))+unit;s.ariaValueText=out.textContent;
   s.style.setProperty('--p20',((+s.value-lo)/(hi-lo)*100)+'%')
  }
  function oninput(){paint(+s.value/scale);write?.(+s.value/scale)}
  paint(value);s.oninput=oninput;s.onchange=()=>done?.(+s.value/scale);
  s.ondblclick=()=>{paint(initial);oninput();s.onchange()};
  row.append(caption,s,out);parent.append(row);return {s,paint,row}
 }
 function current(c){
  const a=c.audio05||{},old={};
  if(!a.preset14)for(const k of ['deess','focus14','denoise'])if(a[k])old[k]=a[k];
  return {...old,...a.input20,...(Number.isFinite(c.speed05?.voice20)?{pitch:c.speed05.voice20}:{})}
 }
 function release(c){
  // Changing pitch invalidates the rendered audio. Keep the original in/out times.
  if(!Number.isFinite(c.speed05?.voice20))return;
  delete c.speed05.proxy;delete c.speed05.voice20;delete c.speed05.offset
 }
 function write(c,patch,drop=false){
  const params={...current(c),...patch};
  if(drop)release(c);
  if(!drop&&Number.isFinite(c.speed05?.voice20))params.pitch=0;
  U.write('clip',c.id,{...(!c.audio05?.preset14?{denoise:0,deess:0,focus14:0}:{}),input20:params})
 }
 function controls(root,c){
  const clip=A.get(c.asset),audio=clip?.kind==='audio'||c.audioOnly05;
  const locked=()=>U.locked('clip',c.id),head=el('div','voiceHead20'),bypass=item('','',''),reset=item(L('Сброс','Reset'),()=>resetVoice());
  const name=el('strong','',L('Голос и очистка','Voice & cleanup'));
  head.append(name,bypass,reset);root.append(head);
  const fields=new Map();let was=null;
  function commit(){if(was){U.finish(was);was=null}}
  function changeField(key,v){
   if(locked())return;
   was??=historyStep();
   write(c,{[key]:v,enabled:true},key==='pitch');state()
  }
  function field(key,ru,en,config={}){
   const {s,row,paint}=control(root,{key,name:L(ru,en),value:current(c)[key]??K.defaults[key],write:v=>changeField(key,v),done:commit,...config});
   s.onblur=s.onpointercancel=commit;fields.set(key,{paint,s});
   if(['denoise','deess','focus14'].includes(key)){
    const title=row.firstChild;
    const box=el('input');box.type='checkbox';box.ariaLabel=title.textContent;
    box.dataset.switch20=key;
    const label=el('span','withCheck20');title.replaceWith(label);
    label.append(box,title);
    box.onchange=()=>{
     const v=box.checked?Number(box.dataset.was20||.76):0;
     if(!v)box.dataset.was20=String(current(c)[key]||.76);
     changeField(key,v);paint(v);commit()
    };
    fields.get(key).check=box
   }
  }
  field('denoise','Убрать шум','Noise removal');field('focus14','Выделить речь','Speech focus');field('deess','Смягчить свист','De-ess');
  field('pitch','Тон голоса','Pitch',{lo:-12,hi:12,step:.1,scale:1,unit:L(' пт',' st')});
  field('gainDb','Усиление голоса','Voice gain',{lo:-20,hi:18,step:.5,scale:1,unit:L(' дБ',' dB')});
  const notch=el('div','voiceNotch20');notch.append(el('span','',L('Гул сети','Mains hum')));
  for(const n of [0,50,60]){
   const opt=item(n?n+L(' Гц',' Hz'):L('Выкл.','Off'),()=>{changeField('notch20',n);commit()});opt.dataset.notch20=n;notch.append(opt)
  }
  root.append(notch);
  const ann=el('small','voiceNote20'),buttons=el('div','tempoKeys20');
  const hq=item(L('Рассчитать студийный звук','Render studio audio'),()=>apply(true),L('Рассчитать тон и темп с сохранением тембра. Создаст локальный FLAC.','Render pitch and speed with preserved formants as local FLAC.'));
  hq.dataset.voiceHQ20='';let tempo,pitch,ripple;
  if(clip&&['video','audio'].includes(clip.kind)){
   const speedBox=el('div','voiceTempo20');speedBox.append(el('strong','',L('Темп','Tempo')));
   const rate=c.speed||1,curve=c.speed05?.points?.length;
   if(curve||rate>4||rate<.25){
    speedBox.append(item(L('Открыть кривую скорости','Open speed curve'),()=>rcStudio.changeTab('speed05')))
   }else{
    tempo=control(speedBox,{key:'tempo',name:L('Скорость','Speed'),value:rate,initial:1,lo:.25,hi:4,step:.01,scale:1,unit:'×',write:v=>markTempo(v),done:()=>apply(false)});
    for(const v of [.5,.75,1,1.25,1.5,2]){
     const key=item(v+'×',()=>{tempo.paint(v);markTempo(v);apply(false)});key.dataset.tempo20=v;buttons.append(key)
    }
    speedBox.append(buttons);
    const check=(label,checked)=>{const row=el('label','voiceOpt20'),x=el('input');x.type='checkbox';x.checked=checked;row.append(x,el('span','',label));speedBox.append(row);return x};
    pitch=check(L('Сохранять высоту при смене темпа','Preserve pitch when changing speed'),c.preservePitch!==false);
    ripple=check(L('Сдвигать следующие клипы','Ripple following clips'),c.speed05?.ripple??true);
    pitch.onchange=()=>apply(false);
    if(audio)speedBox.append(hq);
    markTempo(rate)
   }
   if(!audio)ann.textContent=L('Темп изменит и изображение. Для отдельной обработки отсоедините звук.','Tempo affects video too. Detach audio for independent timing.');
   speedBox.append(ann);root.append(speedBox)
  }
  function markTempo(n){for(const b of buttons.children)b.setAttribute('aria-pressed',String(Math.abs(+b.dataset.tempo20-n)<.001))}
  function resetVoice(){
   if(locked())return;
   const saved=historyStep();release(c);U.write('clip',c.id,{input20:null,...(!c.audio05?.preset14?{denoise:0,deess:0,focus14:0}:{})});
   for(const [k,{paint}] of fields)paint(K.defaults[k]);
   U.finish(saved);state()
  }
  function state(){
   const a=current(c),enabled=a.enabled!==false;
   bypass.textContent=enabled?L('Вкл.','On'):L('Выкл.','Off');bypass.setAttribute('aria-pressed',String(enabled));bypass.title=L('Сравнить до и после очистки','Compare cleanup on and off');
   for(const [key,x] of fields)if(x.check)x.check.checked=!!a[key];
   for(const n of notch.querySelectorAll('button'))n.setAttribute('aria-pressed',String((a.notch20||0)===+n.dataset.notch20));
   const rendered=Number.isFinite(c.speed05?.voice20);
   hq.textContent=rendered?L('Студийный звук рассчитан','Studio render ready'):L('Рассчитать студийный звук','Render studio audio');
   hq.disabled=locked()||rendered||!enabled;
   if(audio&&tempo)ann.textContent=rendered?L('Локальный FLAC. Изменение тона или темпа вернёт живую обработку.','Local FLAC. Change pitch or tempo to return to live processing.'):L('Студийный режим сохраняет тембр при смене тона и создаёт локальный FLAC.','Studio mode preserves formants when shifting pitch and creates a local FLAC.')
  }
  bypass.onclick=()=>{
   if(locked())return;const s=historyStep();write(c,{enabled:current(c).enabled===false},true);U.finish(s);state()
  };
  let pending=false;
  async function apply(render){
   if(pending||locked()||!tempo)return;
   const value=+tempo.s.value;
   if(!render&&Math.abs((c.speed||1)-value)<1e-6&&(c.preservePitch!==false)===pitch.checked)return;
   pending=true;
   const before=playing,at=pos,scroll=$('details').scrollTop,source=ZeroSpeed.sourceAt(c,Math.max(0,Math.min(c.duration,at-c.start))),inside=at>=c.start&&at<c.start+c.duration;
   const rate=c.speed||1;
   stop();root.inert=true;
   try{
    const ok=await ZeroSpeed.apply(c,{preset:'normal',points:[[0,value],[1,value]],blend:'duplicate',pitch:pitch.checked,ripple:ripple.checked,voice20:render?current(c).pitch||0:undefined});
    if(ok&&C()?.id===c.id&&!playing){
     const target=inside?c.start+(source-(c.in||0))/value:at;
     seek(clamp(target,0,Math.max(0,D()-1000/P.fps)));$('details').scrollTop=scroll
    }else if(!ok){tempo.paint(rate);markTempo(rate)}
   }catch(e){ann.textContent=e.message;status(e.message);tempo.paint(rate);markTempo(rate);pitch.checked=c.preservePitch!==false}
   finally{pending=false;root.inert=false;if(before&&!playing&&C()?.id===c.id)play()}
  }
  state()
 }
 const params={
  pitch:['Тон','Pitch',-12,12,.1,' st'],cutHp:['Срез НЧ','Low cut',0,1200,5,' Hz'],cutLp:['Срез ВЧ','High cut',300,20000,10,' Hz'],
  delayMs:['Задержка','Delay',20,1000,1,' ms'],repeats:['Повторы','Repeats',1,12,1,''],echo:['Эхо','Echo'],ping06:['Панорама эха','Echo pan'],
  chorus20:['Модуляция','Modulation'],rate20:['Частота','Rate',.02,18,.01,' Hz'],fb20:['Обратная связь','Feedback',-.82,.82,.01,''],
  delay20:['Задержка','Delay',1,62,.1,' ms'],depth20:['Глубина','Depth',0,24,.1,' ms'],pan20:['Автопанорама','Auto pan'],
  ring20:['Кольцо','Ring'],ringHz20:['Несущая','Carrier',4,870,1,' Hz'],width20:['Стереобаза','Width',-1,1.5,.01,''],
  reverb:['Реверберация','Reverb'],roomSize:['Размер','Size',.25,3,.05,'×'],decay:['Хвост','Decay',0,.7,.01,''],
  trem:['Тремоло','Tremolo'],tremHz:['Частота','Frequency',.2,65,.1,' Hz'],drive:['Перегруз','Drive'],jitter20:['Сбой','Jitter'],
  denoise:['Шумоподавление','Denoise'],focus14:['Разборчивость','Clarity'],crush14:['Битность','Bit reduction'],deess:['Деэссер','De-esser'],
  air20:['Воздух','Brilliance'],level20:['Автоуровень','Leveling'],stageDb20:['Выход эффекта','Effect output',-16,14,.5,' dB']
 };
 Object.assign(params,{
  compRatio:['Сжатие','Ratio',1,20,.1,':1'],thresholdDb:['Порог','Threshold',-60,0,.5,' dB'],limitDb:['Лимитер','Ceiling',-24,0,.1,' dB'],
  gateDb:['Гейт','Gate',-90,-6,.5,' dB'],gateRange20:['Глубина гейта','Gate range',2,80,.5,' dB'],
  attack19:['Атака','Attack',.5,100,.5,' ms'],release19:['Восстановление','Release',10,800,5,' ms'],
  essHz19:['Частота свиста','Sibilance',2500,11000,50,' Hz'],essRange20:['Подавление','Max reduction',1,22,.5,' dB'],essDb19:['Порог свиста','Ess threshold',-60,0,.5,' dB'],
  makeup20:['Компенсация','Makeup',0,16,.5,' dB'],hiss:['Шорох','Hiss',0,.1,.001,''],
  lowDb:['Низкие','Bass',-18,18,.5,' dB'],midDb:['Средние','Mids',-18,18,.5,' dB'],highDb:['Высокие','Treble',-18,18,.5,' dB'],
  spread06:['Ширина зала','Room width'],ping06:['Ширина эха','Ping pong'],damping06:['Поглощение','Damping',0,.9,.01,''],
  notch20:['Гул сети','Mains filter',50,60,10,' Hz']
 });
 for(const f of K.frequencies)params['eq'+f]=[f+' Гц',f+' Hz',-12,12,.5,' dB'];
 function effect(host,item,c,selected){
  const id=(item?.[0]||'')+'-'+selected;
  if(host.dataset.now===id&&host.contains(document.activeElement))return;
  const expanded=host.dataset.now===id&&host.querySelector('details[open]');
  host.replaceChildren();host.dataset.now=id;if(!item){host.hidden=true;return}
  const knobs=Object.keys(item[5]).filter(k=>k in params&&k!=='stageDb20');
  knobs.splice(4,0,'stageDb20');host.hidden=false;
  const more=el('details','fxMore20');more.append(el('summary','',L('Все параметры','All parameters')));more.open=!!expanded;
  const layers=ZeroAudio14.chain(c),layer=layers[selected];
  if(!layer){host.hidden=true;return}
  for(const [i,key] of knobs.entries()){
   const [ru,en,lo,hi,step,unit]=params[key],percent=lo===undefined;
   let undo;
   const commit=()=>{if(undo){U.finish(undo);undo=null}};
   const {s}=control(i>=5?more:host,{key,name:L(ru,en),lo,hi,step,unit,scale:percent?100:1,value:layer[key]??K.defaults[key],initial:item[5][key]??(key==='stageDb20'?item[5].gainDb:undefined)??K.defaults[key],write:v=>{
    if(U.locked('clip',c.id))return;
    const stack=ZeroAudio14.chain(c);
    if(stack[selected]?.preset14!==item[0])return;
    undo??=historyStep();stack[selected][key]=v;
    U.write('clip',c.id,ZeroAudio14.bake(stack))
   },done:commit});
   s.onblur=s.onpointercancel=commit
  }
  if(knobs.length>5)host.append(more)
 }
 function toggle(c,on){
  const input={...current(c),enabled:on};
  if(!on)release(c);
  else if(Number.isFinite(c.speed05?.voice20))input.pitch=0;
  c.audio05.input20=input;if(on)c.audio05.enabled=true
 }
 return {controls,effect,current,toggle}
})();
