/* ZERO • non-destructive time remapping. Rates vary linearly in OUTPUT time.
   Integrating the speed graph exactly gives source time, regardless of split. */
(()=>{'use strict';
const lim=(x,a,b)=>Math.max(a,Math.min(b,x)),copy=structuredClone,word=(r,e)=>tr(r,e),E=(tag,cls='',text='')=>{let n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n},svg=(tag,at)=>{let n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(let [k,v] of Object.entries(at))n.setAttribute(k,v);return n},rate=x=>lim(Number(x)||1,.1,100);
const banks={
 custom:['Своя кривая','Custom',[[0,1],[1,1]]],
 montage:['Монтаж','Montage',[[0,1],[.17,2.8],[.35,.6],[.6,.6],[.8,2.8],[1,1]]],
 hero:['Герой','Hero',[[0,1.5],[.22,2.5],[.38,.35],[.74,.35],[1,1.65]]],
 bullet:['Пуля','Bullet',[[0,2.4],[.26,2.4],[.38,.15],[.72,.15],[.84,2.4],[1,2.4]]],
 jump:['Прыжок','Jump',[[0,.65],[.33,2.8],[.62,1.1],[.78,.4],[1,1]]],
 flashIn:['Вспышка на входе','Flash in',[[0,4],[.18,2],[.45,.7],[1,1]]],
 flashOut:['Вспышка на выходе','Flash out',[[0,1],[.55,.7],[.82,2],[1,4]]]};
const points=c=>c.speed05?.points||[],simple=c=>rate(c.speed),ratio=(a,b,t)=>a.rate+(b.rate-a.rate)*(t-a.t)/(b.t-a.t);
function rateAt(c,t){let K=points(c);if(!K.length)return simple(c);if(t<K[0].t)return K[0].rate;for(let i=1;i<K.length;i++)if(t<=K[i].t)return ratio(K[i-1],K[i],t);return K.at(-1).rate}
function sourceAt(c,t){let s=+c.in||0,K=points(c);if(!K.length)return s+t*simple(c);if(t<0)return s+t*K[0].rate;for(let i=1;i<K.length;i++){let a=K[i-1],b=K[i],dt=lim(t-a.t,0,b.t-a.t);s+=dt*(a.rate+ratio(a,b,a.t+dt))/2;if(t<=b.t)return s}return s+Math.max(0,t-K.at(-1).t)*K.at(-1).rate}
function sliceInto(v,c,off,len){if(!c.speed05&&!c.speed)return v;v.in=sourceAt(c,off);if(c.speed05){let K=points(c),d=c.speed05,offset=(d.offset||0)+off;v.speed05={...d,offset};if(K.length){let base=d.basePoints||K,src=d.baseIn??(c.in||0),o=d.offset||0,old={in:src,speed:c.speed,speed05:{points:base}};v.in=sourceAt(old,offset);v.speed05.basePoints=base;v.speed05.baseIn=src;v.speed05.points=[{t:0,rate:rateAt(old,offset)},...base.filter(k=>k.t>offset&&k.t<offset+len).map(k=>({...k,t:k.t-offset})),{t:len,rate:rateAt(old,offset+len)}]}}return v}
function bounds(c){let s=c.speed05;if(!s?.proxy)return null;let d=s.basePoints?.at(-1)?.t??s.points?.at(-1)?.t??A.get(s.proxy)?.duration??c.duration;return {pre:Math.min(c.start,s.offset||0),max:Math.max(c.duration,d-(s.offset||0))}}
function projected(c){let s=c.speed05;if(s?.proxy&&A.has(s.proxy))return {...c,asset:s.proxy,in:s.offset||0,speed:1,preservePitch:true};return c}
function shifted(c,d,ripple){const group=[c];let moves=new Map,delta=d-c.duration;for(let x of group){if(T(x.track)?.locked)throw Error(word('Связанная дорожка заблокирована','A linked track is locked'));let following=P.clips.filter(k=>k!==x&&k.track===x.track&&k.start>=x.start+x.duration-.001);if(ripple)for(let k of following)moves.set(k.id,k.start+delta);else if(delta>0&&following.some(k=>k.start<x.start+d-.001))throw Error(word('Новая длина пересекает соседний клип. Включите сдвиг или освободите место.','New duration overlaps the next clip. Turn on ripple or clear space.'))}return {group,moves}}
let active=null;
async function apply(c,opts){c=P.clips.find(x=>x.id===c.id);if(!c||T(c.track)?.locked)throw Error(word('Выберите незаблокированный клип','Select an unlocked clip'));const span=sourceAt(c,c.duration)-sourceAt(c,0),aid=c.asset,ref=JSON.stringify([aid,c.in,c.start,c.duration,c.speed,c.speed05,c.audio05?.input20?.pitch]),K=opts.points,mean=K.slice(1).reduce((v,b,i)=>v+(b[0]-K[i][0])*(b[1]+K[i][1])/2,0),d=span/mean;
 if(!Number.isFinite(d)||d<1/240||d>28800000)throw Error(word('Длительность вне диапазона проекта','Duration outside project limits'));shifted(c,d,opts.ripple);
 const video=A.get(aid)?.kind==='video'&&!c.audioOnly05;
 const hq=Number.isFinite(opts.voice20);
 if(hq&&(video||opts.preset!=='normal'))throw Error(word('Отсоедините звук и выберите постоянную скорость','Detach audio and use constant speed'));
 const target=video&&[24,25,30,48,50,60,90,120].includes(+opts.fps16)?+opts.fps16:0;
 const renderRate=target||P.fps;
 if(video&&(!opts.blend||opts.blend==='auto'))opts={...opts,blend:target||K.some(x=>x[1]<1)?'blend':'duplicate'};
 if(!video)opts={...opts,blend:'duplicate'};
 let curve=opts.preset!=='normal',pts=K.map(([t,r])=>({t:t*d,rate:r})),needs=hq||curve||opts.blend!=='duplicate'||mean<.25||mean>4,asset=null;
 if(needs){if(active)throw Error(word('Дождитесь текущего расчёта','A speed render is already running'));let box=E('div','speed05-job'),msg=E('span'),meter=E('progress'),cancel=E('button','',word('Отмена','Cancel'));box.setAttribute('role','status');meter.max=1;box.append(msg,meter,cancel);document.body.append(box);let id=null,abort=false;active=box;
 cancel.onclick=async()=>{abort=true;cancel.disabled=true;if(id)await api('/api/zero/speed/cancel?id='+id,{method:'POST'})};
 try{let j=await(await api('/api/zero/speed/start',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({assetId:aid,sourceIn:c.in||0,voice20:opts.voice20,points:pts,preservePitch:opts.pitch,blend:opts.blend,fps:renderRate})})).json();id=j.id;if(abort)await api('/api/zero/speed/cancel?id='+id,{method:'POST'});for(;;){msg.textContent=j.stage+' · '+Math.round(j.progress*100)+'%';meter.value=j.progress;if(j.status==='done'){asset=j.result.asset;break}if(j.status==='cancelled'){status(word('Отменено: клип не изменён','Cancelled; clip unchanged'));return false}if(j.status==='error')throw Error(j.error);await new Promise(r=>setTimeout(r,120));j=await(await api('/api/zero/speed/job?id='+id)).json()}}
 finally{active=null;box.remove()}}
 let now=P.clips.find(k=>k.id===c.id);if(!now||JSON.stringify([now.asset,now.in,now.start,now.duration,now.speed,now.speed05,now.audio05?.input20?.pitch])!==ref)throw Error(word('Клип изменён во время расчёта','The clip changed while rendering'));let {group,moves}=shifted(now,d,opts.ripple);change(()=>{if(asset&&!P.assets.some(a=>a.id===asset.id))P.assets.push({...asset,cacheSpeed05:true});for(let k of P.clips)if(moves.has(k.id))k.start=moves.get(k.id);
 for(let x of group){let q=d/x.duration;for(let prop of ["key04","mask05"])if(x[prop]?.keys)x[prop].keys=x[prop].keys.map(k=>({...k,t:k.t*q}));if(x.motion04?.keys)x.motion04.keys=x.motion04.keys.map(k=>({...k,t:k.t*q}));if(x.audio05?.gainKeys)x.audio05.gainKeys=x.audio05.gainKeys.map(k=>({...k,t:k.t*q}));if(x.keys)x.keys=x.keys.map(k=>({...k,t:k.t*q}));x.duration=d;x.speed=mean;x.preservePitch=opts.pitch;
 const baked=x.speed05?.voice20;
 if(hq||Number.isFinite(baked)){
  const a=x.audio05??={};a.input20={...a.input20,pitch:hq?0:baked}
 }
 x.speed05={preset:opts.preset,blend:opts.blend,fps16:target,ripple:!!opts.ripple};if(hq)x.speed05.voice20=opts.voice20;if(curve)x.speed05.points=copy(pts);if(asset)Object.assign(x.speed05,{proxy:asset.id,offset:0})}if(target&&opts.sync16)Object.assign(P,{fps:target,fpsNum:target,fpsDen:1})});status(word('Скорость применена','Speed applied'));return true}
const input=(t,id)=>{let e=E('input');e.type=t;e.dataset.speed05=id;return e},lab=(text,el)=>{let l=E('label');l.append(E('span','',text),el);return l},opt=(s,v,t)=>{let n=E('option','',t);n.value=v;s.append(n)},button=(t,f,id)=>{let b=E('button','',t);b.type='button';b.onclick=f;b.dataset.speed05=id;return b};
function panel(h,c){let root=E('section','speed05-panel');h.append(root);let s=c.speed05||{},sel=E('select');sel.dataset.speed05='preset';opt(sel,'normal',word('Обычная скорость','Normal speed'));for(let [id,row] of Object.entries(banks))opt(sel,id,word(row[0],row[1]));sel.value=s.preset||'normal';root.append(lab(word('Режим / кривая','Mode / curve'),sel));
 const span=sourceAt(c,c.duration)-sourceAt(c,0),num=input('number','multiplier'),rng=input('range','slider');Object.assign(num,{min:'.1',max:'100',step:'any',value:+simple(c).toFixed(4)});Object.assign(rng,{min:'-1',max:'2',step:'.001',value:Math.log10(simple(c))});let normal=E('div','speed05-normal');normal.append(lab(word('Множитель ×','Multiplier ×'),num),rng);root.append(normal);let chart=E('div','speed05-chart'),K=points(c).length?points(c).map(k=>[k.t/c.duration,k.rate]):[[0,1],[1,1]],selected=0;let picture=svg('svg',{viewBox:'0 0 240 112',role:'img','aria-label':word('График скорости','Rate curve')});picture.dataset.speed05='graph';chart.append(picture);
 let ed=E('div','speed05-row'),u=input('number','pointPct'),v=input('number','pointRate');Object.assign(u,{min:0,max:100,step:.1});Object.assign(v,{min:.1,max:100,step:.05});ed.append(lab(word('Позиция, %','Position, %'),u),lab(word('Скорость ×','Speed ×'),v));chart.append(ed);let ctl=E('div','speed05-row'),plus=button(word('＋ Точка','＋ Point'),()=>{if(K.length>=18)return;let i=Math.min(selected,K.length-2);K.splice(i+1,0,[(K[i][0]+K[i+1][0])/2,(K[i][1]+K[i+1][1])/2]);selected=i+1;edit()},'add'),del=button(word('− Точка','− Point'),()=>{if(selected>0&&selected<K.length-1){K.splice(selected,1);selected--;edit()}},'remove');ctl.append(plus,del);chart.append(ctl);root.append(chart);
 let dur=input('number','duration');Object.assign(dur,{min:.001,step:.001});root.append(lab(word('Новая длительность, с','New duration, s'),dur));let pitch=input('checkbox','pitch'),ripple=input('checkbox','ripple');pitch.checked=c.preservePitch!==false;ripple.checked=s.ripple??true;root.append(lab(word('Сохранять высоту тона','Preserve pitch'),pitch),lab(word('Сдвигать соседние клипы','Ripple following clips'),ripple));let blend=E('select');blend.dataset.speed05='blend';for(let [k,a,b] of [['auto','Авто · замедление и FPS','Auto · blend slow motion'],['duplicate','Дублирование кадров','Frame sampling'],['blend','Смешивание кадров','Frame blending'],['flow','Оптический поток','Optical flow']])opt(blend,k,word(a,b));const fps=E('select'),sync=input('checkbox','sync16'),tip=E('small','interpNote16');
 fps.dataset.speed05='fps16';sync.checked=true;
 opt(fps,0,word('Проект · ','Project · ')+(+P.fps.toFixed(3))+' fps');
 for(const n of [24,25,30,48,50,60,90,120])opt(fps,n,n+' fps');
 fps.value=s.fps16||0;blend.value=s.blend&&s.blend!=='duplicate'?s.blend:'auto';
 const sec=E('div','interp16'),link=lab(word('Установить этот FPS для проекта','Set project FPS to match'),sync);
 if(A.get(c.asset)?.kind==='video'&&!c.audioOnly05){
  sec.append(E('strong','',word('Плавность движения','Motion smoothing')),lab(word('Метод','Method'),blend),lab(word('Частота кадров','Frame rate'),fps),link,tip);
  root.append(sec)
 }
 function info16(){
  link.hidden=!+fps.value;if(typeof visual!=='undefined'&&visual)go.textContent=blend.value==='duplicate'?word('Убрать смешивание','Remove blending'):blend.value==='flow'?word('Рассчитать оптический поток','Render optical flow'):word('Рассчитать смешивание кадров','Render frame blending');
  const auto=blend.value==='auto',low=data().some(x=>x[1]<1),mix=blend.value==='blend'||auto&&(low||+fps.value);
  tip.textContent=blend.value==='flow'?word('Оптический поток рассчитывает движение. Обработка занимает больше времени.','Optical flow estimates motion and takes longer.'):mix?word('Смешивание соседних кадров. Учитывает смену сцен. При 1× длительность сохраняется.','Blends neighbouring frames and protects cuts. At 1× duration is unchanged.'):word('Для промежуточных кадров выберите смешивание или задайте повышенный FPS в режиме «Авто».','For intermediate frames use blending or increase FPS in Auto mode.')
 }
 fps.onchange=()=>{if(+fps.value&&blend.value==='duplicate')blend.value='blend';info16()};blend.onchange=info16;
 let msg=E('p','speed05-msg');msg.setAttribute('role','status');const visual=A.get(c.asset)?.kind==='video'&&!c.audioOnly05;
 let wait17,working=false;
 const go=button(word('Рассчитать плавные кадры','Render smooth frames'),()=>commit17(true),'apply');
 go.hidden=!visual;root.append(go,msg);
 async function commit17(smooth=false){
  clearTimeout(wait17);
  if(!root.isConnected||working||!num.checkValidity()&&sel.value==='normal')return;
  const points=data().map(q=>[...q]);
  if(!smooth&&sel.value!=='normal'&&c.speed05?.points?.length&&sel.value===c.speed05.preset&&points.length===c.speed05.points.length&&points.every(([t,r],i)=>Math.abs(t-c.speed05.points[i].t/c.duration)<1e-7&&Math.abs(r-c.speed05.points[i].rate)<1e-7)&&(c.preservePitch!==false)===pitch.checked)return;
  if(!smooth&&sel.value==='normal'&&!c.speed05?.points?.length&&Math.abs(points[0][1]-simple(c))<1e-7&&(c.preservePitch!==false)===pitch.checked)return;
  working=true;go.disabled=true;msg.textContent='';
  const method=smooth?(blend.value==='auto'?'blend':blend.value):'duplicate';
  const current=pos,scroll=$('details').scrollTop,was=playing;
  if(was)stop();
  try{
   const ok=await apply(c,{preset:sel.value,points,fps16:smooth?+fps.value:0,sync16:smooth&&sync.checked,blend:method,ripple:ripple.checked,pitch:pitch.checked});
   if(ok){seek(clamp(current,0,Math.max(0,D()-1000/P.fps)));$('details').scrollTop=scroll}
   if(was&&!smooth&&!playing)play()
  }catch(e){msg.textContent=e.message;status(e.message)}
  finally{working=false;go.disabled=false}
 }
 const schedule17=()=>{clearTimeout(wait17);wait17=setTimeout(()=>commit17(),420)};
 num.addEventListener('input',schedule17);num.addEventListener('change',()=>commit17());
 rng.addEventListener('change',()=>commit17());
 pitch.addEventListener('change',()=>commit17());
 dur.addEventListener('change',()=>queueMicrotask(()=>commit17()));
 sel.addEventListener('change',()=>queueMicrotask(()=>commit17()));
 for(const box of [u,v])box.addEventListener('change',schedule17);
 for(const button of [plus,del])button.addEventListener('click',schedule17);
 picture.addEventListener('pointerup',schedule17);picture.addEventListener('dblclick',schedule17);
  const data=()=>sel.value==='normal'?[[0,rate(num.value)],[1,rate(num.value)]]:K,upd=()=>{let k=data(),mean=k.slice(1).reduce((v,b,i)=>v+(b[0]-k[i][0])*(b[1]+k[i][1])/2,0);dur.value=+(span/(1000*mean)).toFixed(5);dur.readOnly=sel.value!=='normal';normal.hidden=sel.value!=='normal';chart.hidden=!normal.hidden;info16();go.disabled=working||!!T(c.track)?.locked};
 num.oninput=()=>{rng.value=Math.log10(rate(num.value));upd()};rng.oninput=()=>{num.value=+(10**(+rng.value)).toFixed(3);upd()};rng.ondblclick=()=>{num.value=1;num.oninput();commit17()};dur.onchange=()=>{if(sel.value==='normal'){num.value=+rate(span/(+dur.value*1000)).toFixed(6);num.oninput()}};
 const H=r=>102-(Math.log10(r)+1)/3*92,X=t=>10+t*220;
 function paint(){picture.replaceChildren();for(let r of [.1,1,10,100]){let y=H(r);picture.append(svg('line',{x1:10,x2:230,y1:y,y2:y,class:r===1?'ref':'grid'}));}picture.append(svg('polyline',{points:K.map(([t,r])=>X(t)+','+H(r)).join(' '),class:'curve'}));K.forEach(([t,r],i)=>{let dot=svg('circle',{cx:X(t),cy:H(r),r:i===selected?4.5:3.5,'data-point':i,class:i===selected?'active':''});picture.append(dot)});u.value=+(K[selected][0]*100).toFixed(3);v.value=+K[selected][1].toFixed(4);u.disabled=selected===0||selected===K.length-1;del.disabled=u.disabled;plus.disabled=K.length>=18;upd()}
 function edit(){sel.value='custom';paint()}function posOf(e){let p=new DOMPoint(e.clientX,e.clientY).matrixTransform(picture.getScreenCTM().inverse());return [lim((p.x-10)/220,0,1),rate(10**((102-p.y)/92*3-1))]}
 function place(t,r){if(selected>0&&selected<K.length-1)K[selected][0]=lim(t,K[selected-1][0]+.0001,K[selected+1][0]-.0001);K[selected][1]=rate(r);edit()}
 u.onchange=()=>place(+u.value/100,+v.value);v.onchange=()=>place(+u.value/100,+v.value);picture.onpointerdown=e=>{let dot=e.target.closest('circle');if(!dot)return;selected=+dot.dataset.point;paint();picture.setPointerCapture(e.pointerId);picture.onpointermove=ev=>{let [t,r]=posOf(ev);place(t,r)};picture.onpointerup=picture.onpointercancel=()=>picture.onpointermove=null};picture.ondblclick=e=>{if(e.target.closest('circle')||K.length===18)return;let [t,r]=posOf(e);if(K.every(([u])=>Math.abs(u-t)>.004)){K.push([t,r]);K.sort((a,b)=>a[0]-b[0]);selected=K.findIndex(p=>p[0]===t);edit()}};
 sel.onchange=()=>{selected=0;if(sel.value!=='normal')K=copy(banks[sel.value][2]);paint()};paint()}
window.ZeroSpeed={bounds,sourceAt,rateAt,sliceInto,projected,panel,apply,banks};
function init(){ZeroCmd.register({id:'speed',title:{ru:'Скорость клипа',en:'Clip speed'},group:'edit',shortcut:'Ctrl+R',undo:false,enabled:ctx=>ctx.clip&&['video','audio'].includes(ctx.asset?.kind)&&!ctx.track?.locked?true:word('Выберите незаблокированное видео или аудио','Select an unlocked video or audio clip'),run:()=>window.rcStudio.changeTab('speed05')})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
