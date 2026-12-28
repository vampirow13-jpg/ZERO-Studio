/* ZERO: physical controls over the very same rack used in the worklet and WAV writer. */
(()=>{'use strict';
const L=(a,b)=>tr(a,b),mk=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n},bt=(label,fn,cl='')=>{let b=mk('button',cl,label);b.type='button';b.onclick=fn;return b},sv=(t,a={})=>{let n=document.createElementNS('http://www.w3.org/2000/svg',t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));return n},bounded=(v,a,b)=>Math.max(a,Math.min(b,v)),rounded=v=>Math.round(v*1000)/1000;
const schema={
 mix14:['Доля эффекта','Wet mix',0,100,1,100,'%',100],focus14:['Центр речи','Speech focus',0,100,1,0,'%',100],crush14:['Квантизация','Bit reduction',0,100,1,0,'%',100],trem:['Тремоло','Tremolo',0,100,1,0,'%',100],tremHz:['Частота','Tremolo rate',.2,65,.1,4,'Hz'],
gainDb:['Громкость','Gain',-60,20,.1,0,'dB'],pan:['Баланс','Balance',-100,100,1,0,'%',100],fadeInMs:['Нарастание','Fade in',0,10,.01,0,'s',.001],fadeOutMs:['Затухание','Fade out',0,10,.01,0,'s',.001],
targetLufs:['Цель','Target',-36,-6,.1,-16,'LUFS'],denoise:['Шумоподавление','Denoise',0,100,1,0,'%',100],gateDb:['Порог гейта','Gate threshold',-90,-6,1,-90,'dB'],deess:['Де-эссер','De-esser',0,100,1,0,'%',100],
lowDb:['Низкие','Bass',-18,18,.1,0,'dB'],midDb:['Средние','Mids',-18,18,.1,0,'dB'],highDb:['Высокие','Treble',-18,18,.1,0,'dB'],compRatio:['Сжатие','Ratio',1,20,.1,1,':1'],thresholdDb:['Порог сжатия','Threshold',-60,0,.1,-18,'dB'],limitDb:['Лимитер','Peak ceiling',-24,0,.1,0,'dBFS'],
spread06:['Ширина комнаты','Room width',0,100,1,0,'%',100],damping06:['Поглощение ВЧ','HF damping',0,90,1,0,'%',100],ping06:['Стереоэхо','Ping-pong',0,100,1,0,'%',100],
repeats:['Повторы','Repeats',1,12,1,3,''],roomSize:['Комната','Room size',.25,3,.05,1,'×'],decay:['Затухание','Decay',0,70,1,19,'%',100],drive:['Насыщение','Drive',0,100,1,0,'%',100],hiss:['Шум','Noise',0,10,.1,0,'%',100],cutHp:['Нижняя граница','High-pass',0,16000,10,0,'Hz'],cutLp:['Верхняя граница','Low-pass',0,22000,10,0,'Hz'],
pitch:['Высота тона','Pitch',-12,12,.1,0,'st'],reverb:['Реверберация','Reverb',0,100,1,0,'%',100],echo:['Эхо','Echo',0,100,1,0,'%',100],delayMs:['Задержка эха','Echo time',20,1000,1,240,'ms'],
duckDb:['Глубина','Reduction',0,36,.1,0,'dB'],duckAttackMs:['Атака','Attack',5,1000,1,35,'ms'],duckReleaseMs:['Возврат','Recovery',20,3000,1,350,'ms']};
const presets=[
['narr09','Речь · чистая подача','Clear narration',{cutHp:74,deess:.31,lowDb:-.8,midDb:.9,highDb:1.1,compRatio:2.45,thresholdDb:-20,gainDb:2.3,limitDb:-1.5}],
['impact09','Удар · плотный низ','Impact body',{cutHp:32,lowDb:2.7,midDb:-1.4,highDb:.8,compRatio:2,thresholdDb:-14,reverb:.115,roomSize:1.12,decay:.36,spread06:.66,damping06:.54,limitDb:-1.2}],
['swish09','Пролёт · широкая сцена','Wide swish',{cutHp:107,highDb:1.7,midDb:-.8,reverb:.23,roomSize:.81,decay:.39,damping06:.37,spread06:.97,echo:.09,delayMs:72,repeats:2,ping06:.74,limitDb:-1.5}],
['stage09','Помещение · живой звук','Live room',{cutHp:45,lowDb:-.6,reverb:.195,roomSize:1.32,decay:.48,spread06:.84,damping06:.43,limitDb:-1.5}],

['podcast06','Подкаст · студия','Studio podcast',{cutHp:78,lowDb:-1,midDb:1.6,highDb:1.2,deess:.38,gateDb:-55,compRatio:2.6,thresholdDb:-18,limitDb:-1}],
['interview06','Интервью на улице','Field interview',{cutHp:125,denoise:.36,gateDb:-48,midDb:2.4,highDb:-1.3,deess:.22,compRatio:3,thresholdDb:-19,limitDb:-1}],
['narrator06','Диктор · близкий голос','Close narration',{cutHp:67,lowDb:1.5,midDb:1.3,deess:.43,compRatio:3.2,thresholdDb:-21,drive:.025,limitDb:-1}],
['booth06','Вокальная кабина','Vocal booth',{cutHp:87,deess:.28,compRatio:2.3,thresholdDb:-19,reverb:.13,roomSize:.55,decay:.23,spread06:.52,damping06:.5}],
['hall06','Концертный зал','Concert hall',{reverb:.42,roomSize:2.6,decay:.67,spread06:.88,damping06:.6,cutHp:42}],
['plate06','Вокал · пластина','Vocal plate',{reverb:.25,roomSize:1.23,decay:.62,spread06:.68,damping06:.25,highDb:1.3,deess:.32}],
['ping06','Эхо слева направо','Ping-pong delay',{echo:.4,delayMs:318,repeats:5,ping06:1}],
['tape06','Ленточное эхо','Tape echo',{drive:.08,highDb:-2.8,echo:.32,delayMs:245,repeats:4,ping06:.24}],
['dream06','Сон · высокий голос','Dream voice',{pitch:4,reverb:.33,roomSize:1.7,decay:.57,damping06:.4,spread06:.66,echo:.22,delayMs:205,repeats:3,ping06:.68}],
['bass06','Бас · плотный удар','Bass punch',{cutHp:32,lowDb:3.2,midDb:-1.5,highDb:1.1,compRatio:3.5,thresholdDb:-13,limitDb:-1}],
['comms06','Рация · патруль','Walkie talkie',{cutHp:380,cutLp:3150,midDb:3.7,drive:.46,hiss:.003,gateDb:-45,compRatio:4.3,thresholdDb:-17,limitDb:-2}],
['cinema06','Кино · глубокий голос','Cinema voice',{pitch:-3,lowDb:2.1,midDb:.6,highDb:-1.3,cutHp:61,compRatio:2.5,thresholdDb:-18,reverb:.17,roomSize:1.6,decay:.43,spread06:.45,damping06:.6,limitDb:-1}],
['mic06','Микрофон','Microphone',{cutHp:85,midDb:2,highDb:1.5,drive:.12}],
['phone06','Телефон','Telephone',{cutHp:410,cutLp:2800,drive:.4,hiss:.003,midDb:4}],
['megaphone06','Мегафон','Megaphone',{cutHp:590,cutLp:3900,midDb:6,drive:.82,echo:.1,delayMs:75}],
['robot06','Робот','Robot',{pitch:-3,trem:1,tremHz:42,drive:.45}],
['low06','Низкий голос','Deep voice',{pitch:-6,lowDb:3}],
['high06','Высокий голос','High voice',{pitch:6,highDb:2}],
['air06','Радио','Radio',{cutHp:190,cutLp:4800,hiss:.006,drive:.32,compRatio:3}],['dialog','Чёткая речь','Clear speech',{lowDb:-2,midDb:2.5,highDb:1,deess:.3,compRatio:2.8,thresholdDb:-20}],['warm','Тёплая речь','Warm dialogue',{lowDb:2.8,midDb:.5,highDb:-1.7,compRatio:2}],['small','Малая комната','Small room',{reverb:.28}],['slap','Короткое эхо','Slapback',{echo:.43,delayMs:85}],['deep','Терция вниз','Minor third down',{pitch:-3}],['bright','Терция вверх','Major third up',{pitch:4}],['radio','Переговоры','Communications',{cutHp:300,cutLp:3300,midDb:2.5,compRatio:4.5,thresholdDb:-22}]];
let groupOpen=new Set(),mixer=null,scope='clip';
function getOwner(type,id){return type==='master'?P.master:type==='clip'?P.clips.find(c=>c.id===id):T(id)}
function getTarget(type,id,create){if(type==='master'&&!P.master&&create)P.master={};return getOwner(type,id)}
function locked(type,id){let o=getOwner(type,id);return type==='track'?!!o?.locked:type==='clip'?!!T(o?.track)?.locked:false}
function config(o){return ZeroAudioKernel.settings(o||{})}
function finish(was){if(JSON.stringify(P)===was.state)return;push(was);local();if(C())window.Timeline20?.updateFX(C());$('undo').disabled=!undo.length;$('redo').disabled=!redo.length}
function write(type,id,fields){if(locked(type,id))return;let o=getTarget(type,id,true);if(!o)return;for(const side of ['fadeIn','fadeOut']){
 if(side+'Ms' in fields&&!(side+'From' in fields))fields[side+'From']=0
}
o.audio05={...o.audio05,enabled:true,...fields};ZeroDSP.set(o);if(type==='clip'){lineUpdate(id);window.ZeroAudio14?.sync(id)}
 else if(type==='track')tlAudioChanged10(id)}
function one(type,id,fields){const was=historyStep();write(type,id,fields);finish(was)}
function option(n,v,title){const o=mk('option','',title);o.value=v;n.append(o)}
function meter(id){let m=mk('div','za-meter'),bar=mk('i'),out=mk('output','','−∞');m.dataset.meter=id;m.append(bar,out);m.title=L('Пиковый уровень после обработки','Post-rack peak');return m}
setInterval(()=>{if(document.hidden)return;for(let m of document.querySelectorAll('.za-meter[data-meter]')){let v=ZeroDSP.meter(m.dataset.meter),pc=bounded((v.peakDb+60)/60,0,1);m.style.setProperty('--level',pc.toFixed(3));if(m.lastElementChild.tagName==='OUTPUT'){let s=v.peakDb<-60?'−∞':v.peakDb.toFixed(1);if(m.lastElementChild.value!==s)m.lastElementChild.value=s}}},110);
function row(node,type,id,key){const [ru,en,lo,hi,step,def,u,mult=1]=schema[key],name=L(ru,en),unit=({s:L('с','s'),st:L('пт','st'),ms:L('мс','ms'),dB:L('дБ','dB')})[u]||u;
 const r=mk('div','za-row'),lb=mk('span','za-label',name),s=mk('input'),n=mk('input'),unitEl=mk('span','za-unit',unit),reset=bt('↺',()=>{begin();apply(def);end()},'za-reset');r.dataset.key=key;s.type='range';n.type='number';for(let a of [s,n]){a.min=lo;a.max=hi;a.step=step;a.disabled=locked(type,id);a.setAttribute('aria-label',name+(a===n?L(' · число',' · number'):L(' · ползунок',' · slider')))}reset.title=L('Сбросить ','Reset ')+name;reset.setAttribute('aria-label',reset.title);
 const o=getOwner(type,id),auto=type==='clip'&&key==='gainDb'&&o?.audio05?.gainKeys?.length;
 const value=v=>auto?{gainKeys:upsert(points(o),bounded(pos-o.start,0,o.duration),v)}:{[key]:v};
 const val=auto?at(o,bounded(pos-o.start,0,o.duration)):o?.audio05?.[key]??(key==='targetLufs'?window.ZeroSettings?.values?.lufs:null)??config(o)[key]??def/mult;s.value=n.value=rounded(val*mult);let was=null;function begin(){if(!was)was=historyStep()}function end(){if(was){finish(was);was=null}}function apply(v){if(!Number.isFinite(v))return;begin();v=bounded(v,lo,hi);s.value=n.value=rounded(v);write(type,id,value(rounded(v/mult)))}
 s.onpointerdown=begin;s.oninput=()=>apply(+s.value);s.onchange=s.onblur=s.onpointercancel=end;n.oninput=()=>{if(n.value!==''&&n.validity.valid){begin();let v=n.valueAsNumber;s.value=v;write(type,id,value(rounded(v/mult)))}};n.onchange=()=>{if(n.value===''){let owner=getOwner(type,id);n.value=rounded((owner?.audio05?.[key]??config(owner)[key]??def/mult)*mult)}else apply(n.valueAsNumber);end()};n.onblur=end;r.append(lb,s,n,unitEl,reset);node.append(r);return r}
function group(host,tag,ru,en,defaultOpen){let d=mk('details','za-group'),key=host.dataset.zaScope+':'+tag;d.open=groupOpen.has(key)||defaultOpen&&!groupOpen.has('!'+key);d.append(mk('summary','',L(ru,en)));d.ontoggle=()=>{if(!d.isConnected)return;groupOpen.delete('!'+key);groupOpen.delete(key);groupOpen.add(d.open?key:'!'+key)};host.append(d);return d}
const dbY=db=>(20-bounded(db,-60,20))/80*100,fromY=y=>rounded(20-bounded(y,0,1)*80);
function points(o){return (o?.audio05?.gainKeys||[]).map(k=>({...k})).sort((a,b)=>a.t-b.t)}
function at(o,t){let a=points(o),v=config(o).gainDb;if(!a.length)return v;if(t<=a[0].t)return a[0].db;for(let i=1;i<a.length;i++)if(t<=a[i].t)return a[i-1].db+(a[i].db-a[i-1].db)*(t-a[i-1].t)/(a[i].t-a[i-1].t||1);return a.at(-1).db}
function upsert(arr,t,db){t=rounded(Math.max(0,t));let b=arr.filter(k=>Math.abs(k.t-t)>.5);if(b.length>=1000)throw Error(L('До 1000 ключей на стойку','Maximum 1000 keys per rack'));b.push({t,db:rounded(bounded(db,-60,20))});return b.sort((a,b)=>a.t-b.t)}
function timelineSlider(wrap,svg,line,id,xy){
 const hit=sv('polyline',{'vector-effect':'non-scaling-stroke',fill:'none',role:'slider',tabindex:'0','aria-label':L('Громкость всего клипа','Whole clip gain'),'aria-orientation':'vertical','aria-valuemin':-60,'aria-valuemax':20});
 hit.classList.add('za-hit06');svg.append(hit);
 const tip=mk('output','za-tip06');tip.hidden=true;wrap.append(tip);
 const current=()=>getOwner('clip',id),format=v=>(v>0?'+':'')+v.toFixed(1)+' '+L('дБ','dB');
 function show(db,e){
  const r=wrap.getBoundingClientRect();tip.hidden=false;tip.value=format(db);
  tip.style.left=bounded((e?.clientX??(r.left+r.width*.5))-r.left,30,Math.max(30,r.width-30))+'px'
 }
 function shift(o,base,keys,delta){
  const db=v=>Math.round(bounded(v+delta,-60,20)*10)/10;
  if(o.audio05?.enabled===false){o.volume=db(base)-(o.audio04?.gain||0);ZeroDSP.set(o);lineUpdate(id)}
  else if(keys.length)write('clip',id,{gainKeys:keys.map(k=>({...k,db:db(k.db)}))});
  else write('clip',id,{gainDb:db(base)});
  for(const n of document.querySelectorAll('.za-rack[data-za-scope=clip]'))if(n.dataset.owner===id)for(const input of n.querySelectorAll('[data-key=gainDb] input'))input.value=config(o).gainDb;
  syncPanels('clip',id)
 }
 hit.onpointerenter=e=>{if(!locked('clip',id))show(at(current(),xy(e).t),e)};
 hit.onpointerleave=()=>{if(!wrap.hasAttribute('data-pulling'))tip.hidden=true};
 hit.onpointerdown=e=>{
  if(e.button!==0)return;e.preventDefault();e.stopPropagation();if(locked('clip',id))return;
  const o=current(),was=historyStep(),base=config(o).gainDb,keys=points(o),ref=xy(e).t,old=structuredClone(o.audio05),volume=o.volume;
  const start=e.clientY,span=Math.max(14,svg.getBoundingClientRect().height),session=new AbortController(),opts={capture:true,signal:session.signal};
  let moved=false;wrap.dataset.pulling='1';hit.setPointerCapture(e.pointerId);
  function update(ev){
   const dy=start-ev.clientY;
   if(!moved&&Math.abs(dy)<2)return;
   moved=true;shift(o,base,keys,dy*(ev.shiftKey?.05:80/span));show(at(o,ref),ev)
  }
  function end(cancel){
   session.abort();delete ZeroAudioUI.cancelLevel;delete wrap.dataset.pulling;tip.hidden=true;
   if(hit.hasPointerCapture(e.pointerId))hit.releasePointerCapture(e.pointerId);
   if(!moved){if(!cancel){stop();ZeroSelection.set([id],id);tlSelected(o);seek(o.start+clamp(ref,0,Math.max(0,o.duration-1)))}return}
   if(cancel){if(old===undefined)delete o.audio05;else o.audio05=old;
    if(volume===undefined)delete o.volume;else o.volume=volume;
    ZeroDSP.set(o);lineUpdate(id);syncPanels('clip',id);if(C()===o)rcStudio.inspect()
   }else finish(was)
  }
  hit.addEventListener('pointermove',update,opts);
  hit.addEventListener('pointerup',ev=>{update(ev);end(false)},opts);
  hit.addEventListener('lostpointercapture',()=>end(true),opts);
  hit.addEventListener('pointercancel',()=>end(true),opts);
  ZeroAudioUI.cancelLevel=()=>end(true)
 };
 hit.onkeydown=e=>{
  if(locked('clip',id))return;
  const o=current(),base=config(o).gainDb,keys=points(o),step=e.shiftKey?.1:1;
  const delta=({ArrowUp:step,ArrowRight:step,ArrowDown:-step,ArrowLeft:-step,Home:-80,End:80,Digit0:-at(o,0)})[e.code];
  if(delta===undefined)return;e.preventDefault();e.stopPropagation();const was=historyStep();shift(o,base,keys,delta);finish(was);show(at(o,0))
 };
 hit.onblur=()=>tip.hidden=true;
 hit.title=L('Тяните вверх или вниз · Shift для точной настройки · Двойной щелчок добавит ключ','Drag up or down · Shift for finer control · Double-click to add a key');
 return (o,vertices)=>{
  hit.setAttribute('points',vertices);hit.setAttribute('aria-valuenow',String(at(o,0)));hit.setAttribute('aria-valuetext',format(at(o,0)));
  hit.setAttribute('aria-disabled',String(locked('clip',id)));hit.setAttribute('tabindex',locked('clip',id)?'-1':'0')
 }
}
function graph(type,id,timelineMode=false){let g=sv('svg',{'viewBox':'0 0 1000 100','preserveAspectRatio':'none','aria-label':L('Линия громкости','Volume envelope')});g.classList.add(timelineMode?'za-tline':'za-graph');g.dataset.volume05=id;let path=sv('polyline',{'vector-effect':'non-scaling-stroke',fill:'none'});g.append(path);let dots=mk('span','za-dots'),wrap=mk('div',timelineMode?'za-twrap':'za-graphwrap');wrap.dataset.volume05=id;wrap.append(g,dots);const slider=timelineMode?timelineSlider(wrap,g,path,id,xy):null;
 function redraw(){const o=getOwner(type,id)||{},duration=Math.max(1,type==='clip'?o.duration:D()),a=points(o);if(timelineMode&&!a.length&&type==='clip'&&o.id!==sel&&A.get(o.asset)?.kind!=='audio'&&!o.audioOnly05){wrap.hidden=true;return}wrap.hidden=false;let data=[[0,dbY(at(o,0))],...a.map(k=>[bounded(k.t/duration,0,1)*1000,dbY(k.db)]),[1000,dbY(at(o,duration))]];const vertices=data.map(k=>k.join(',')).join(' ');path.setAttribute('points',vertices);slider?.(o,vertices);dots.replaceChildren();for(let [i,k] of a.entries()){let dot=mk('button','za-dot');dot.type='button';dot.dataset.idx=i;dot.style.left=(100*k.t/duration)+'%';dot.style.top=dbY(k.db)+'%';dot.title=time(k.t)+' · '+k.db+' dB';dot.setAttribute('aria-label',L('Ключ громкости ','Gain key ')+(i+1));dot.onpointerdown=e=>move(e,k);dot.onkeydown=e=>{if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();e.stopImmediatePropagation();one(type,id,{gainKeys:points(o).filter(q=>q.t!==k.t)});redraw();syncPanels(type,id)}};dots.append(dot)}}
 function xy(e){const r=g.getBoundingClientRect(),o=getOwner(type,id);return{t:bounded((e.clientX-r.left)/Math.max(1,r.width),0,1)*(type==='clip'?o.duration:D()),db:fromY((e.clientY-r.top)/Math.max(1,r.height))}}
 function move(e,k){if(e.button!==0||locked(type,id))return;e.preventDefault();e.stopPropagation();let was=historyStep(),old=points(getOwner(type,id)).filter(q=>q.t!==k.t),base={x:e.clientX,y:e.clientY},dragged=false;wrap.setPointerCapture(e.pointerId);let update=ev=>{if(!dragged&&Math.abs(ev.clientX-base.x)+Math.abs(ev.clientY-base.y)<3)return;dragged=true;let q=xy(ev);write(type,id,{gainKeys:upsert(old,q.t,q.db)});redraw()};wrap.onpointermove=update;wrap.onpointerup=ev=>{update(ev);wrap.onpointermove=wrap.onpointerup=wrap.onpointercancel=null;finish(was);syncPanels(type,id)};wrap.onpointercancel=()=>{wrap.onpointermove=wrap.onpointerup=wrap.onpointercancel=null;finish(was);syncPanels(type,id)}}
 g.ondblclick=e=>{if(locked(type,id))return;e.preventDefault();e.stopPropagation();let q=xy(e);one(type,id,{gainKeys:upsert(points(getOwner(type,id)),q.t,q.db)});redraw();syncPanels(type,id)};if(!timelineMode)g.onpointerdown=e=>e.stopPropagation();wrap.redraw=redraw;redraw();return wrap}
function lineUpdate(id){tlAudioChanged10(id);for(let n of document.querySelectorAll('.za-twrap[data-volume05="'+CSS.escape(id)+'"]'))n.redraw?.()}
function syncPanels(type,id){for(let n of document.querySelectorAll('.za-keys'))if(n.dataset.id===id&&n.dataset.type===type)n.draw?.()}
function keyEditor(target,type,id){let box=mk('div','za-keys');box.dataset.id=id;box.dataset.type=type;target.append(box);function paint(){let o=getOwner(type,id)||{},a=points(o);box.replaceChildren();let bar=mk('div','za-tools'),plus=bt(L('＋ На курсоре','＋ At playhead'),()=>{let t=bounded(pos-(type==='clip'?o.start:0),0,type==='clip'?o.duration:D());one(type,id,{gainKeys:upsert(a,t,at(o,t))});paint()}),clear=bt(L('Убрать ключи','Clear keys'),()=>{one(type,id,{gainKeys:[]});paint()});clear.disabled=!a.length;bar.append(plus,clear);box.append(bar,graph(type,id),mk('small','za-note',L('Двойной щелчок добавит ключ. Перетащите точку или введите точное значение ниже.','Double-click to add a key. Drag points or enter precise values below.')));for(let [i,k] of a.entries()){let r=mk('div','za-key'),num=(v,label,min,max,st)=>{let n=mk('input');n.type='number';n.min=min;n.max=max;n.step=st;n.value=v;n.setAttribute('aria-label',label);return n},t=num(rounded(k.t/1000),L('Время ключа','Key time'),0,(type==='clip'?o.duration:D())/1000,.001),db=num(k.db,L('Уровень ключа','Key gain'),-60,20,.1);let update=()=>{if(!t.reportValidity()||!db.reportValidity())return;one(type,id,{gainKeys:upsert(a.filter((_,j)=>i!==j),t.valueAsNumber*1000,db.valueAsNumber)});paint()};t.onchange=db.onchange=update;let del=bt('×',()=>{one(type,id,{gainKeys:a.filter((_,j)=>i!==j)});paint()});del.title=L('Удалить ключ','Delete key');r.append(mk('small','','◆ '+(i+1)),t,mk('small','',L('с','s')),db,mk('small','','dB'),del);box.append(r)}}box.draw=paint;paint()}
function trackSwitch(id,prop){const t=T(id);if(!t||t.locked)return;let s=historyStep();t[prop]=!t[prop];ZeroDSP.set(t);finish(s);timeline();if(mixer?.open)paintMixer()}
function flags(node,t){for(let [p,ru,en] of [['muted','Без звука','Mute'],['solo','Соло','Solo']]){let b=bt(L(ru,en),()=>{trackSwitch(t.id,p);b.setAttribute('aria-pressed',String(!!t[p]))},'za-pill');b.dataset.audioFlag=p;b.setAttribute('aria-pressed',String(!!t[p]));b.disabled=!!t.locked;node.append(b)}}
function rack(host,type,id){const o=getOwner(type,id)||{},r=mk('div','za-rack'),top=mk('div','za-tools');r.dataset.zaScope=type;r.dataset.owner=id;host.append(r);let label=type==='master'?L('Мастер-выход','Master out'):type==='track'?L('Шина дорожки','Track bus'):L('Клип','Clip');let head=mk('div','za-title');head.append(mk('b','',label),mk('small','za-live','LIVE DSP'));r.append(head,meter(type==='master'?'master':id));if(type==='track')flags(top,o);let enabled=bt(o.audio05?.enabled===false?L('Обход включён','Bypassed'):L('Обработка включена','Rack enabled'),()=>{let was=historyStep();const t=getTarget(type,id,true);if(locked(type,id))return;t.audio05={...t.audio05,enabled:t.audio05?.enabled===false};ZeroDSP.set(t);finish(was);const parent=r.parentNode;r.remove();rack(parent,type,id)},'za-pill');enabled.setAttribute('aria-pressed',String(o.audio05?.enabled!==false));top.append(enabled);if(!mixer?.contains(host))top.append(bt(L('Микшер…','Mixer…'),()=>openMixer(type==='master'?'master':type==='track'?id:o.track)));r.append(top);
 const basic=group(r,'basic','Уровень и баланс','Level and balance',true);for(let k of ['gainDb','pan',...(type==='clip'?['fadeInMs','fadeOutMs']:[])])row(basic,type,id,k);
 const auto=group(r,'curve','Автоматизация громкости','Gain automation',false);keyEditor(auto,type,id);
 if(type==='clip'){const norm=group(r,'lufs','Нормализация · LUFS','Loudness · LUFS',false);row(norm,type,id,'targetLufs');const bar=mk('div','za-tools'),note=mk('small','za-note',Number.isFinite(o.audio05?.measuredLufs)?o.audio05.measuredLufs.toFixed(1)+' LUFS':L('Измерение исходного отрезка, EBU R128.','Analyze the source segment using EBU R128.'));let act=null;const calc=bt(L('Измерить и применить','Analyze & apply'),async()=>{const ac=new AbortController();act=ac;calc.disabled=true;cancel.disabled=false;const proj=P,owner=getOwner(type,id),segment=Sound19.source(owner);
 try{
  const d=await ZeroDSP.measure(segment.id,segment.offset,segment.span,x=>{note.textContent=Math.round(x*100)+'%'},ac.signal);
  if(!ac.signal.aborted&&P===proj&&getOwner(type,id)===owner&&calc.isConnected&&!locked(type,id)&&Sound19.same(owner,segment)){
   if(!Number.isFinite(d.measuredLufs))throw Error(L('Нет измеримого звука','No measurable audio'));
   one(type,id,Sound19.measured(d,segment,owner.audio05?.targetLufs??window.ZeroSettings?.values?.lufs??-16));
   note.textContent=d.measuredLufs.toFixed(1)+' LUFS · '+L('применено','applied')
  }else note.textContent=L('Отрезок изменён. Измерьте заново.','Selection changed. Measure again.')
 }catch(e){note.textContent=e.message}finally{act=null;calc.disabled=false;cancel.disabled=true}}),cancel=bt(L('Отмена','Cancel'),()=>act?.abort()),off=bt(L('Выкл.','Off'),()=>{one(type,id,{normalize:false});note.textContent=L('Нормализация выключена','Normalization off')});cancel.disabled=true;bar.append(calc,cancel,off);norm.append(bar,note)}
 const fx=group(r,'clean','Очистка и эквалайзер','Cleanup and equalizer',false);for(let k of ['focus14','denoise','gateDb','deess','lowDb','midDb','highDb'])row(fx,type,id,k);
 const dyn=group(r,'dyn','Динамика и лимитер','Dynamics & limiter',false);for(let k of ['compRatio','thresholdDb','limitDb'])row(dyn,type,id,k);const space=group(r,'space','Тон и пространство','Pitch & space',false);for(let k of ['mix14','pitch','cutHp','cutLp','drive','crush14','trem','tremHz','hiss','reverb','roomSize','decay','spread06','damping06','echo','delayMs','repeats','ping06'])row(space,type,id,k);
 const chain=group(r,'order06','Порядок обработки','Processing order',false);
 const names={tone:L('Очистка и EQ','Cleanup & EQ'),dynamics:L('Динамика','Dynamics'),pitch:L('Высота тона','Pitch'),voice:L('Окраска','Voice'),echo:L('Эхо','Echo'),room:L('Реверберация','Reverb')};
 const order=[...new Set([...(o.audio05?.order06||[]),...ZeroAudioKernel.stages])].filter(k=>ZeroAudioKernel.stages.includes(k));
 const skip={...o.audio05?.skip06};const list=mk('div');chain.append(list);
 const paint=()=>{list.replaceChildren();order.forEach((key,i)=>{
 const bar=mk('div','za-tools'),toggle=bt(names[key],()=>{skip[key]=!skip[key];one(type,id,{skip06:{...skip}});paint()},'za-pill');
 toggle.setAttribute('aria-pressed',String(!skip[key]));toggle.style.opacity=skip[key]?'.48':'1';bar.append(toggle);
 for(const n of [-1,1]){const move=bt(n<0?'↑':'↓',()=>{[order[i],order[i+n]]=[order[i+n],order[i]];one(type,id,{order06:[...order]});paint()});move.disabled=!order[i+n];bar.append(move)}
 list.append(bar)})};paint();
 const p=group(r,'preset','Пресеты стойки','Rack presets',false),ps=mk('select');option(ps,'',L('Выберите пресет…','Choose preset…'));for(let [key,ru,en] of presets)option(ps,key,L(ru,en));ps.setAttribute('aria-label',L('Пресет обработки','Rack preset'));ps.onchange=()=>{let item=presets.find(i=>i[0]===ps.value);if(!item)return;const fxKeys=['mix14','focus14','crush14','denoise','gateDb','limitDb','spread06','damping06','ping06','drive','hiss','trem','tremHz','repeats','roomSize','decay','cutHp','cutLp','lowDb','midDb','highDb','deess','compRatio','thresholdDb','reverb','echo','delayMs','pitch'];const defs=ZeroAudioKernel.settings({});if(type==='clip'&&window.ZeroAudio14)ZeroAudio14.applyPatch(getOwner(type,id),item[0]);else one(type,id,{...Object.fromEntries(fxKeys.map(k=>[k,defs[k]])),...item[3],preset14:item[0],skip06:{}});const par=r.parentNode;r.remove();rack(par,type,id)};p.append(ps);
 if(type==='track'){const d=group(r,'duck','Приглушение по речи','Sidechain ducking',false),s=mk('select');s.setAttribute('aria-label',L('Речевая дорожка','Speech track'));option(s,'',L('Источник не выбран','No source'));for(const t of P.tracks.filter(t=>t.id!==id&&['audio','video'].includes(t.kind)))option(s,t.id,t.name||t.id);s.value=o.audio05?.duckSource||'';s.onchange=()=>one(type,id,{duckSource:s.value});d.append(s);for(let k of ['duckDb','duckAttackMs','duckReleaseMs'])row(d,type,id,k)}
 if(type==='clip'&&(o.audio04||o.soundFx))r.append(mk('small','za-note',L('Импортированный звук 0.4 сохранён. Новая стойка заменяет изменённые параметры; нетронутые настройки читаются из проекта.','Imported 0.4 sound is retained. New controls override edited values; untouched settings are inherited.')));
 if(locked(type,id))r.querySelectorAll('input,button,select').forEach(x=>x.disabled=true);return r}
function clipPanel(host,c){if(!c)return;if(window.ZeroAudio14)return ZeroAudio14.panel(host,c);let seg=mk('div','za-tabs'),ui=mk('div');for(let [k,r,e] of [['clip','Клип','Clip'],['track','Дорожка','Track'],['master','Мастер','Master']]){let b=bt(L(r,e),()=>{scope=k;paint()});b.dataset.scope=k;seg.append(b)}function paint(){for(let b of seg.children)b.setAttribute('aria-pressed',String(b.dataset.scope===scope));ui.replaceChildren();rack(ui,scope,scope==='master'?'master':scope==='track'?c.track:c.id)}host.append(seg,ui);paint()}
function paintMixer(id){if(!mixer)return;id=id||mixer.dataset.focus||'master';mixer.dataset.focus=id;mixer.replaceChildren();const hd=mk('div','dialogHead');let close=bt('×',()=>mixer.close(),'close');close.setAttribute('aria-label',L('Закрыть','Close'));hd.append(mk('h2','',L('Микшер','Mixer')),close);mixer.append(hd);let grid=mk('div','za-mix-grid'),list=mk('div','za-mix-list'),ins=mk('div','za-mix-ins');for(let t of [...P.tracks.filter(t=>['audio','video'].includes(t.kind)),{id:'master',name:L('Мастер','Master')}]){const block=mk('div','za-strip'),b=bt(t.name||t.id,()=>paintMixer(t.id),'za-channel');b.setAttribute('aria-pressed',String(id===t.id));block.dataset.channel=t.id;block.append(b,meter(t.id));if(t.id!=='master')flags(block,t);list.append(block)}grid.append(list,ins);mixer.append(grid);rack(ins,id==='master'?'master':'track',id);const bar=mk('div','za-mix-foot');bar.append(bt(L('Пуск / пауза','Play / pause'),()=>play()));mixer.append(bar)}
function openMixer(id){if(T(id)?.kind==='effect')id='master';if(!mixer){mixer=mk('dialog','za-mixer');mixer.id='zeroMixer05';document.body.append(mixer)}paintMixer(id||'master');if(!mixer.open)mixer.showModal();$('toolsDrop').hidden=true}
function head(h,t){if(t.kind==='text')return;let ct=h.querySelector('.tl-lane-controls'),mute=ct?.querySelector('[data-prop=muted]');if(t.kind==='effect'){window.Z15?.fxButton(ct,t);return}if(mute){mute.disabled=!!t.locked;mute.onclick=e=>{e.stopPropagation();trackSwitch(t.id,'muted')}}let b=bt('S',()=>trackSwitch(t.id,'solo'),'za-track-solo');b.title=L('Соло дорожки','Solo track');b.dataset.prop='solo';b.setAttribute('aria-pressed',String(!!t.solo));b.disabled=!!t.locked;if(t.kind==='audio')window.ZeroAudio14?.trackMic(ct,t);ct?.append(b);window.Z15?.fxButton(ct,t);let m=meter(t.id);m.classList.add('za-track-meter');h.append(m)}
function clipNode(node,c,a){if(!a||a.kind!=='audio'&&!a.hasAudio||c.detach05||c.enabled===false)return;node.append(graph('clip',c.id,true));window.ZeroAudio14?.handles(node,c)}
const oldBtn=document.querySelector('#zeroMixOpen');if(oldBtn)oldBtn.onclick=()=>openMixer(C()?.track);
window.ZeroAudioUI={write,one,finish,at,points,upsert,lineUpdate,syncPanels,config,locked,presets,meter,panel:clipPanel,panelTrack:(h,id)=>rack(h,'track',id),openMixer,clipNode,head,row,rack};
ZeroCmd.register({id:'audioMixer',title:{ru:'Открыть аудиомикшер',en:'Open audio mixer'},group:'audio',run:()=>openMixer(C()?.track)});
})();
