/* Shared local raster blocks. No fonts, upload, or animation clocks depend on the network. */
(()=>{const L=(a,b)=>tr(a,b),copy=v=>JSON.parse(JSON.stringify(v));const cache=new Map(),pending=new Set(),last=new Map(),fails=new Set();let running=0,bitmapBytes=0;const queue=[];
function request(key,p,id,front=false){
 if(cache.has(key)||pending.has(key)||fails.has(key))return;
 if(front){
  for(let i=queue.length-1;i>=0;i--)if(queue[i][2]===id&&queue[i][1].clip){pending.delete(queue[i][0]);queue.splice(i,1)}
 }
 pending.add(key);const row=[key,p,id];front?queue.unshift(row):queue.push(row);pump()
}
function pump(){
 while(running<3&&queue.length){
  const [key,p]=queue.shift();running++;
  fetch('/api/zero/text/sheet',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)})
   .then(async r=>{if(!r.ok)throw Error((await r.text()).slice(0,180));return createImageBitmap(await r.blob())})
   .then(img=>{
    cache.set(key,img);bitmapBytes+=img.width*img.height*4;
    while(cache.size>1&&(cache.size>60||bitmapBytes>68*1024*1024)){
     const k=cache.keys().next().value,old=cache.get(k);
     bitmapBytes-=old.width*old.height*4;old.close();cache.delete(k)
    }
    requestPaint()
   }).catch(e=>{fails.add(key);if(fails.size>70)fails.delete(fails.values().next().value);status(L('Не удалось собрать титр / стикер: ','Could not render title / sticker: ')+e.message)})
   .finally(()=>{pending.delete(key);running--;pump()})
 }
}
function sheet(base,t,rate,anim,id){
 let marks=base.clip?.caption16?.starts;
 if(anim)marks=null;
 const frame=marks?Math.max(0,marks.findLastIndex(n=>n<=t+.00001)):anim?Math.max(0,Math.floor(t*rate/1000+.000002)):0;
 const block=anim?4:1,first=frame-frame%block,str=JSON.stringify(base)+'@'+(anim?rate:0)+'#',k=str+first;
 const get=(f,front)=>request(str+f,{...base,first:f,count:block,fps:rate,still16:marks?.[f]},id,front);
 get(first,true);
 if((playing&&anim||marks&&first+1<marks.length)&&!fails.has(k))get(first+block,false);
 const im=cache.get(k);
 if(im){
  cache.delete(k);cache.set(k,im);
  const obj={im,key:k,w:im.width,h:im.height/block,i:frame%block,sz:base.clip?.fontSize||64,scale:base.preview||1};
  last.set(id,obj);if(last.size>100)last.delete(last.keys().next().value);return obj
 }
 const prev=last.get(id);return prev&&cache.has(prev.key)?prev:fails.has(k)?false:null
}
function paint(ctx,c,p,w,h,t){
 const s=c.text05||{},anim=[s.entry,s.exit,s.loop].some(x=>x&&x!=='none'),ref=Math.min(1,1080/P.height,1920/P.width);
 const scale=Math.min(1,Math.ceil(w/(P.width*ref)*4)/4);
 let caption16=c.caption16;
 if(caption16&&caption16.starts?.length!==c.text.trim().split(/\s+/).length)caption16={...caption16,starts:Design15.marks(c.text,c.duration)};
 const base={clip:{text:c.text||'',text05:s,fontFamily:c.fontFamily,fontSize:c.fontSize,color:c.color,duration:c.duration,caption16},width:P.width,height:P.height,preview:scale};
 const o=sheet(base,t,P.fps||24,anim,c.id);if(!ctx)return !!o;
 if(!o){
  if(o===null)missing16=true;
  return false
 }
 const ratio=(c.fontSize||64)/o.sz,ww=o.w*w/(P.width*ref*o.scale)*ratio,hh=o.h*h/(P.height*ref*o.scale)*ratio;
 let cx=(.5+p.x)*w,cy=(.5+p.y)*h;
 if(c.cue16){cx=clamp(cx,ww/2,w-ww/2);cy=clamp(cy,hh/2,h-hh/2)}
 ctx.drawImage(o.im,0,o.i*o.h,o.w,o.h,Math.round(cx-ww/2),Math.round(cy-hh/2),ww,hh);
 if(!c.cue16)window.ZeroPlayer05?.geometry(c,{x:cx/w,y:cy/h,w:ww/w,h:hh/h,angle:0});
 return true
}
const cells=new Map();function sticker(a,t){let o=sheet({asset:a.id,preview:1},Math.max(0,t)%a.sticker05.cycle,P.fps||24,true,'stick-'+a.id);if(!o)return null;let cv=cells.get(a.id);if(!cv){cv=document.createElement('canvas');cells.set(a.id,cv)}if(cv.width!==o.w||cv.height!==o.h){cv.width=o.w;cv.height=o.h}if(cv.dataset.cell!==o.key+':'+o.i){let g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);g.drawImage(o.im,0,o.h*o.i,o.w,o.h,0,0,cv.width,cv.height);cv.dataset.cell=o.key+':'+o.i}return cv}
const styleSet=[['editorial','Редакционный','Editorial',{bold:true,tracking:1,outer:2,outerColor:'#e8b65a',stroke:2,strokeColor:'#141a25'}],['cinema','Киносубтитр','Cinema',{shadow:true,blur:4,distance:4,bold:true,stroke:2}],['ice','Ледяной неон','Ice neon',{glow:13,glowColor:'#4bdfff',stroke:2,strokeColor:'#246580',tracking:3}],['note','Реплика','Speech card',{bubble:'speech',background:'#31495a',pad:22,radius:12,bold:true}],['signal','Сигнал','Signal',{bubble:'banner',background:'#863a36',pad:24,italic:true,case:'upper'}]];
const anima=[['none','Нет','None'],['reveal','Появление по группам','Group reveal'],['type','Печатная машинка','Typewriter'],['slide','Выезд','Slide'],['zoom','Увеличение','Zoom'],['bounce','Отскок','Bounce'],['wave','Волна','Wave'],['pulse','Пульсация','Pulse'],['blink','Мигание','Blink'],['fade','Растворение','Dissolve'],['lift19', 'Всплытие', 'Float up'], ['spring19', 'Пружина', 'Spring'], ['swing19', 'Качели', 'Swing'], ['iris19', 'Шторки', 'Curtains'], ['scan19', 'Сканирование', 'Scan'], ['focus19', 'Проявление резкости', 'Focus pull']];
const openGroups=new Set(['base']);let prev='';
function panel(host,c){const wrap=el('div');wrap.dataset.zeroText05='';host.append(wrap);const s=c.text05||{},set=(k,v)=>change(()=>{(c.text05||={})[k]=v});function grp(k,ru,en){let d=el('details','ztextGroup');d.open=openGroups.has(k);let sum=el('summary','',L(ru,en));d.append(sum);sum.onclick=e=>{e.preventDefault();d.open=!d.open;if(d.open)openGroups.add(k);else openGroups.delete(k)};d.dataset.zgroup=k;wrap.append(d);return d}
function ctrl(g,k,ru,en,type,def,...a){let row=el('label','',L(ru,en)),i=el(type==='select'?'select':'input');i.dataset.ztext=k;i.setAttribute('aria-label',L(ru,en));if(type==='select'){for(let [v,r,e] of a[0])i.add(new Option(L(r,e),v));i.value=s[k]??def}else{i.type=type;if(type==='checkbox')i.checked=s[k]??def;else{i.value=s[k]??def;if(type==='number'){[i.min,i.max,i.step]=a}}}i.onchange=()=>set(k,type==='checkbox'?i.checked:type==='number'?clamp(+i.value,+i.min,+i.max):i.value);row.append(i);g.append(row);return i}
const basic=grp('base','Начертание и вёрстка','Type and spacing');let fontRow=el('label','',L('Шрифт','Typeface')),fontPick=el('select');fontPick.dataset.ztext='font';fontPick.add(new Option(L('Обычный · Liberation Sans','Default · Liberation Sans'),''));for(let [id,name] of [["alegreya", "Alegreya"], ["alegreyasans", "Alegreya Sans"], ["andika", "Andika"], ["arimo", "Arimo"], ["arsenal", "Arsenal"], ["badscript", "Bad Script"], ["bellota", "Bellota"], ["bellotatext", "Bellota Text"], ["caveat", "Caveat"], ["comfortaa", "Comfortaa"], ["cormorant", "Cormorant"], ["cormorantgaramond", "Cormorant Garamond"], ["exo2", "Exo 2"], ["firasans", "Fira Sans"], ["firacode", "Fira Code"], ["geologica", "Geologica"], ["golostext", "Golos Text"], ["ibmplexsans", "IBM Plex Sans"], ["ibmplexserif", "IBM Plex Serif"], ["ibmplexmono", "IBM Plex Mono"], ["inter", "Inter"], ["jost", "Jost"], ["kurale", "Kurale"], ["ledger", "Ledger"], ["literata", "Literata"], ["lobster", "Lobster"], ["manrope", "Manrope"], ["marmelad", "Marmelad"], ["merriweather", "Merriweather"], ["montserrat", "Montserrat"], ["unbounded", "Unbounded"], ["rubik", "Rubik"], ["russoone", "Russo One"], ["oswald", "Oswald"], ["rubikmonoone", "Rubik Mono One"], ["pressstart2p", "Press Start 2P"], ["playfairdisplay", "Playfair Display"], ["pacifico", "Pacifico"], ["greatvibes", "Great Vibes"], ["spectral", "Spectral"]])fontPick.add(new Option(name,id));fontPick.value=c.fontFamily||'';fontPick.onchange=()=>change(()=>{c.text05||={};if(fontPick.value)c.fontFamily=fontPick.value;else delete c.fontFamily});fontRow.append(fontPick);basic.append(fontRow);for(let [k,r,e] of [['bold','Жирный','Bold'],['italic','Курсив','Italic'],['underline','Подчёркивание','Underline'],['vertical','Вертикально','Vertical']])ctrl(basic,k,r,e,'checkbox',false);
ctrl(basic,'case','Регистр','Case','select','normal',[['normal','Как написано','As typed'],['upper','ПРОПИСНЫЕ','UPPER'],['lower','строчные','lower']]);ctrl(basic,'align','Выравнивание','Alignment','select','center',[['left','Слева','Left'],['center','По центру','Center'],['right','Справа','Right']]);ctrl(basic,'tracking','Межбуквенный, px','Tracking, px','number',0,-15,80,.5);ctrl(basic,'leading','Межстрочный, ×','Leading, ×','number',1.25,.65,3,.05);
const fx=grp('surface','Обводки, фон и свет','Outlines, plate and light');for(let [k,r,e,v] of [['stroke','Обводка 1, px','Outline 1, px',0],['outer','Обводка 2, px','Outline 2, px',0]]){ctrl(fx,k,r,e,'number',v,0,32,1);ctrl(fx,k+'Color',r.split(',')[0]+' · цвет',e.split(',')[0]+' colour','color',k==='stroke'?'#111827':'#f8d46c')}
ctrl(fx,'bubble','Подложка','Plate','select','none',[['none','Без подложки','None'],['plate','Карточка','Card'],['pill','Капсула','Capsule'],['speech','Реплика','Speech'],['ticket','Билет','Ticket'],['banner','Лента','Ribbon']]);ctrl(fx,'background','Цвет подложки','Plate colour','color','#242838');ctrl(fx,'pad','Отступ, px','Padding, px','number',16,0,96,1);ctrl(fx,'radius','Скругление, px','Corners, px','number',12,0,120,1);ctrl(fx,'shadow','Тень','Shadow','checkbox',false);ctrl(fx,'shadowColor','Цвет тени','Shadow colour','color','#10151e');
for(let [k,r,e,v,min,max] of [['blur','Размытие тени','Shadow blur',3,0,40],['distance','Смещение тени','Shadow distance',4,0,96],['angle','Угол тени, °','Shadow angle, °',45,-360,360],['glow','Свечение, px','Glow, px',0,0,50],['curve','Изгиб, px','Curvature, px',0,-160,160]])ctrl(fx,k,r,e,'number',v,min,max,1);ctrl(fx,'glowColor','Цвет свечения','Glow colour','color','#7adfff');
const mo=grp('animation','Движение букв','Type motion');for(let [k,r,e] of [['entry','Вход','In'],['exit','Выход','Out'],['loop','Цикл','Loop']])ctrl(mo,k,r,e,'select','none',anima);ctrl(mo,'unit','Группировка','Group by','select','word',[['char','Буквы','Characters'],['word','Слова','Words'],['line','Строки','Lines']]);ctrl(mo,'animMs','Фаза, мс','Phase, ms','number',500,40,5000,10);
Finish16.panel(wrap,c);
const ps=grp('styles','Стили и пресеты','Looks and presets');function button(k,r,e,cb){let b=el('button','',L(r,e));b.dataset.ztext=k;b.onclick=cb;ps.append(b)}
let named=el('select');named.dataset.ztext='presets';for(let [id,r,e] of styleSet)named.add(new Option(L(r,e),id));for(let [i,v] of (P.titlePresets05||[]).entries())named.add(new Option(v.name,'local:'+i));named.value=[...named.options].some(x=>x.value===prev)?prev:styleSet[0][0];named.onchange=()=>prev=named.value;ps.append(named);function style(){return {text05:copy(c.text05||{}),fontFamily:c.fontFamily,fontSize:c.fontSize,color:c.color}}
button('apply','Применить стиль','Apply style',()=>change(()=>{let k=named.value;if(k.startsWith('local:'))Object.assign(c,copy(P.titlePresets05[+k.split(':')[1]].style));else c.text05=copy(styleSet.find(v=>v[0]===k)[3])}));let nm=el('input');nm.dataset.ztext='presetName';nm.placeholder=L('Имя своего пресета','Your preset name');nm.maxLength=80;ps.append(nm);button('save','Сохранить пресет','Save preset',()=>{let name=nm.value.trim();if(!name){nm.focus();return}change(()=>{P.titlePresets05=(P.titlePresets05||[]).filter(q=>q.name!==name);P.titlePresets05.push({name,style:style()});prev='local:'+(P.titlePresets05.length-1)})});button('applyAll','Применить ко всем титрам','Apply to all titles',()=>{let targets=P.clips.filter(t=>t.kind==='text'&&!T(t.track)?.locked);change(()=>targets.forEach(t=>Object.assign(t,copy(style()))));status(L('Обновлено титров: ','Titles updated: ')+targets.length)});button('reset','Сбросить оформление','Reset styling',()=>change(()=>c.text05={}));
}
function titleButtons(host){let b=el('button','',L('＋ Обычный текст','＋ Plain title')),t=el('button','',L('＋ Двухстрочная заставка','＋ Two-line opener'));b.dataset.ztext='plain';b.onclick=()=>title();t.dataset.ztext='opener';t.onclick=()=>{change(()=>{let track=ZeroTracks.lane('text',snap(pos),3000);let st=snap(pos),base={track:track.id,kind:'text',start:st,duration:3000,in:0,x:0,fontFamily:'golostext'};let head={...base,id:uid(),text:L('Новая глава','New chapter'),y:-.047,fontSize:Math.max(10,Math.round(P.height*.075)),color:'#ffffff',text05:{bold:true,case:'upper',tracking:2,entry:'fade',animMs:400}},sub={...base,id:uid(),text:L('Короткое вступление','A short introduction'),y:.055,fontSize:Math.max(8,Math.round(P.height*.038)),color:'#a8f0da',text05:{tracking:1}};P.clips.push(head);sub.track=ZeroTracks.lane('text',st,3000).id;P.clips.push(sub);sel=head.id})};host.append(b,t)}
function stickerImport(host){let b=el('button','',L('＋ Свой PNG / WebP / GIF','＋ Import PNG / WebP / GIF')),f=el('input');b.dataset.ztext='stickerImport';f.type='file';f.accept='.png,.webp,.gif';f.multiple=true;f.hidden=true;f.dataset.ztext='stickerFiles';b.onclick=()=>f.click();f.onchange=async()=>{for(let file of f.files){try{let a=await(await api('/api/import?name='+encodeURIComponent(file.name),{method:'POST',body:file})).json();change(()=>{if(!P.assets.some(x=>x.id===a.id))P.assets.push(a);let r=P.tracks.find(t=>t.studioStickers&&!t.locked);if(!r){r={id:uid(),kind:'video',name:L('Стикеры','Stickers'),studioStickers:true};P.tracks.push(r)}let c=place(a,r.id,pos);if(c)Object.assign(c,{scale:.32,duration:3000})});status(L('Добавлен стикер: ','Added sticker: ')+file.name)}catch(e){status(e.message)}}};host.append(b,f)}
function tracker(host,c){let r=T(c.track);if(!r||r.locked||A.get(c.asset)?.kind!=='image')return;let g=el('details','ztextGroup'),sum=el('summary','',L('Трекинг стикера','Sticker tracking')),desc=el('p','ztextSub',L('Поместите центр стикера на контрастную деталь базового видео. Анализирует до 15 с, записывает ключи X/Y.','Place the sticker centre over a distinct detail on the base video. Tracks up to 15 seconds into X/Y keys.')),b=el('button','',L('Отследить объект','Track object'));g.dataset.zgroup='track';b.dataset.ztext='track';g.append(sum,desc,b);host.append(g);let ix=P.tracks.indexOf(r),bg=P.tracks.slice(0,ix).reverse().filter(t=>!t.hidden).flatMap(t=>P.clips.filter(v=>v.enabled!==false&&v.track===t.id&&A.get(v.asset)?.kind==='video'&&v.start<=c.start&&v.start+v.duration>=c.start+150)).at(0);if(!bg||bg.speed05||bg.speed&&bg.speed!==1||bg.x||bg.y||bg.scale&&bg.scale!==1||bg.motion04?.enabled||bg.transform05||bg.crop){b.disabled=true;b.title=L('Нужен базовый неподвижный видеослой без поворота, кадрирования и изменения скорости.','Requires an untransformed, unretimed base video underneath.');desc.append(' '+b.title)}b.onclick=async()=>{if(!bg||T(c.track)?.locked)return;if(c.motion04?.keys?.length&&!confirm(L('Заменить существующие ключи движения результатом трекинга?','Replace motion keys with tracked positions?')))return;b.disabled=true;let dur=Math.min(15000,c.duration,bg.start+bg.duration-c.start);try{let z=await(await api('/api/zero/text/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({asset:bg.asset,in:(bg.in||0)+c.start-bg.start,duration:dur,width:P.width,height:P.height,x:.5+(c.x||0),y:.5+(c.y||0)})})).json();if(C()?.id!==c.id||T(c.track)?.locked)return;change(()=>c.motion04={enabled:true,keys:z.keys});status(L('Трекинг: ключей ','Tracking: keys ')+z.samples+(z.partial?L(' · объект потерян, после этого позиция удерживается',' · lost target, holding last position'):''))}catch(e){status(e.message)}finally{b.disabled=false}}}
let missing16=false,waiting16=0;
function start16(){missing16=false}
function defer16(){
 if(!missing16){waiting16=0;return false}
 const now=performance.now();waiting16||=now;
 if(now-waiting16>150)return false;
 requestPaint();return true
}
window.ZeroText05={start16,defer16,anima,panel,paint,sticker,stickerImport,titleButtons,tracker,cache};
})();
