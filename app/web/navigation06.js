'use strict';
(()=>{
 const side=$('collections04'),lib=side.parentNode,grip=el('div','navGrip06');
 grip.tabIndex=0;grip.setAttribute('role','separator');grip.setAttribute('aria-orientation','vertical');grip.setAttribute('aria-label',tr('Ширина списка','List width'));
 lib.append(grip);
 function resize(n){const w=clamp(n,108,260);lib.style.setProperty('--nav06',w+'px');localStorage.setItem('zero.nav06',w)}
 resize(+localStorage.getItem('zero.nav06')||164);
 grip.onpointerdown=e=>{grip.setPointerCapture(e.pointerId);grip.onpointermove=ev=>resize(ev.clientX-lib.getBoundingClientRect().left)};
 grip.onlostpointercapture=()=>{grip.onpointermove=null;ZeroSettings.patch({width06:side.offsetWidth}).catch(e=>status(e.message))};
 grip.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();resize(side.offsetWidth+(e.code==='ArrowLeft'?-10:10))}};
 const shapes=[
 [/реплики|shoutouts/i,'M5 4h14q2 0 2 2v9q0 2-2 2h-7l-6 4v-4H5q-2 0-2-2V6q0-2 2-2zM7 9h10m-10 4h6'],
 [/эфир|broadcast/i,'M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M6 6q-6 6 0 12m12-12q6 6 0 12M9 19l3-4 3 4'],
 [/знаки и символы|^icons/i,'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'],
 [/бумага и узоры|paper & patterns/i,'M4 3h10l6 6v12H4zM14 3v6h6M8 13h8M8 17h5'],
 [/радиальные|radial wipes/i,'M12 2v5m0 10v5M2 12h5m10 0h5M5 5l4 4m6 6 4 4m0-14-4 4m-6 6-4 4'],
 [/камера в движении|camera moves/i,'M8 7h9v10H8zM17 10l5-3v10l-5-3M3 8h2M1 12h4M3 16h2'],
 [/переливы|light washes/i,'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM4 2v4M2 4h4'],
 [/искажения|distortions/i,'M2 6q5-5 10 0t10 0M2 12q5-5 10 0t10 0M2 18q5-5 10 0t10 0'],
 [/печать и сигнал|print & signal/i,'M3 5h18v14H3zM6 9h5m3 0h4M6 12h9M6 15h3m3 0h6'],
 [/коллекц|полка|collection|library/i,'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
 [/CC0/i,'M5 5a10 10 0 1 0 14 14A10 10 0 0 0 5 5M6 20L18 4M9 13q-1-7 3-7t3 5M15 12q0 6-3 6t-3-3'],
 [/киносъ|filming|shoot/i,'M3 7h13v12H3zM16 11l5-3v10l-5-3M5 4h8'],
 [/орбит|orbit/i,'M6 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0M4 13C-7 25 28 9 21 6q-1-1-4 0'],
 [/реакц|react/i,'M12 21L3 12C-2 3 9 1 12 7 15 1 26 3 21 12Z'],
 [/путеше|travel/i,'M3 8h18v12H3zM9 8V4h6v4M7 9v10M17 9v10'],
 [/звер|animal|paper/i,'M4 4l5 4h6l5-4v11l-8 6-8-6zM8 12h1m6 0h1m-5 4h2'],
 [/стрел|arrow/i,'M4 18L18 4M6 4h12v12'],
 [/рамк|frames/i,'M3 3h18v18H3zM7 7h10v10H7z'],
 [/празд|party|holiday/i,'M3 21l4-14 10 10zM13 7l3-4M18 10l3-2M18 5h2M8 13l3 3'],
 [/фигур|shapes|геомет|geomet/i,'M8 3l6 9H2zM4 15h6v6H4zM14 18a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0'],
 [/подпис|subscribe/i,'M3 6h18v12H3zM10 9l5 3-5 3z'],
 [/маск|mask/i,'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 4v16m0-12 3 3m-3 1 4 4'],
 [/движ|motion|movement/i,'M2 8h8M5 12h16l-5-5m5 5-5 5M2 16h7'],
 [/свет и|light|проявл|reveal/i,'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0'],
 [/стихия|elements/i,'M12 2Q5 10 5 14a7 7 0 0 0 14 0Q19 10 12 2M9 14q0 3 3 3'],
 [/между|between/i,'M3 5l18 14V5L3 19z'],
 [/сигнал|signal/i,'M2 12h5l3-8 4 16 3-8h5'],
 [/двухцвет|duotone/i,'M2 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M8 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0'],
 [/кино|film/i,'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m-4 6h4M17 9h4m-4 6h4'],
 [/атмосф|atmos/i,'M7 17a4 4 0 0 1 0-8 6 6 0 0 1 11 1 4 4 0 1 1 0 7zM5 21h12'],
 [/оптическая л|laborat/i,'M9 3h6m-5 0v6l-7 12h18L14 9V3M7 15h10'],
 [/мастер|print/i,'M5 8V3h14v5M5 17H2V8h20v9h-3M6 14h12v7H6zM17 11h1'],
 [/камер|camera/i,'M3 7h5l2-3h4l2 3h5v13H3zM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0'],
 [/студийн|studio/i,'M3 6h18M3 12h18M3 18h18M7 3v6M16 9v6M10 15v6'],
 [/творчес|creative/i,'M12 2l2 8 8 2-8 2-2 8-2-8-8-2 8-2z'],
 [/архив|archive/i,'M3 4h18v5H3zM5 9v11h14V9M10 13h4'],
 [/цвет|стили ZERO|colour|color/i,'M12 3c-11 0-14 17-1 18 8 0 2-6 6-6 8 0 6-12-5-12zM8 9h1m3-3h1m3 3h1M6 13h1'],
 [/озвуч|speech|голос|распознать|transcribe/i,'M9 5a3 3 0 116 0v6a3 3 0 01-6 0zM5 11a7 7 0 0014 0M12 18v4M9 22h6'],
 [/SRT/i,'M3 5h18v14H3zM6 10h12M6 14h8'],
 [/избран|favorite/i,'M12 3l3 6 7 .9-5 5 1 7-6-3.4L6 22l1-7-5-5L9 9Z'],
 [/папк|файл|исход|folder|file|source/i,'M3 6V4h7l2 3h9v13H3zM3 10h18'],
 [/голос|voice|запись|record/i,'M9 5a3 3 0 116 0v6a3 3 0 01-6 0zM5 11a7 7 0 0014 0M12 18v4M9 22h6'],
 [/биты|beat/i,'M10 3h4l5 18H5zM11 17l7-10M7 16h10'],
 [/микшер|mixer/i,'M5 4v16m7-16v16m7-16v16M3 9h4m3 6h4m3-7h4'],
 [/звук|аудио|audio|музык|music/i,'M9 17V6l11-2v12M9 17a3 3 0 11-3-3h3M20 16a3 3 0 11-3-3h3'],
 [/город|city/i,'M3 21V8h6V3h7v9h5v9zM12 7h1m-1 4h1m-1 4h1M6 12v1m0 3v1'],
 [/смех|эмодзи|laugh|emoji/i,'M21 12a9 9 0 11-18 0 9 9 0 0118 0M8 14q4 6 8 0M8 9h1m6 0h1'],
 [/свист|whistle|природ|nature/i,'M3 8h8a3 3 0 10-3-3M3 12h15a3 3 0 10-3-3M3 16h10a3 3 0 11-3 3'],
 [/видео|video/i,'M3 5h18v14H3zM10 9l5 3-5 3z'],
 [/титр|стили|text|title/i,'M4 7V4h16v3M12 4v16M8 20h8'],
 [/гроза|storm/i,'M6 15a5 5 0 0 1 0-10 6 6 0 0 1 11 1 4 4 0 0 1 1 8M13 9l-4 6h5l-4 7'],
 [/туман|fog/i,'M4 5h14M7 10h15M2 15h15M8 20h12'],
 [/листопад|autumn leaves/i,'M3 20l11-10M6 17C3 7 13 6 20 4c2 11-5 18-14 13z'],
 [/светлячки|fireflies/i,'M12 3v3M3 12h3m12 0h3m-9 6v3M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M4 5l2 2m12 10 2 2m0-14-2 2M6 17l-2 2'],
 [/дождь|rain/i,'M6 13a4 4 0 0 1 0-8 6 6 0 0 1 11 1 3.5 3.5 0 0 1 1 7M8 13l-2 5m7-4-2 7m7-7-2 4'],
 [/снег|snow/i,'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3'],
 [/ветра|gusts/i,'M3 7h9a2 2 0 1 0-2-2M2 12h17a2 2 0 1 0-2-2M5 17h9a2 2 0 1 1-2 2'],
 [/замерзание|^ice$/i,'M3 4h18l-4 12-2-8-4 13-3-13-2 5z'],
 [/иней|frost/i,'M4 20 20 4M10 14H4m6 0v7m5-12V4m0 5h6M6 6l12 12'],
 [/искры|embers/i,'M12 2l2 7 7 3-7 2-2 8-2-8-8-2 8-3zM18 2v4m-2-2h4'],
 [/глитч|glitch/i,'M4 5h16M7 9h15M2 13h14M8 17h13M4 21h13'],
 [/лучи|light sweep/i,'M12 2v20M2 12h20M5 5l14 14M5 19 19 5'],
 [/переходы|transitions/i,'M3 5l18 14V5L3 19z'],
 [/фото|image|photo/i,'M3 4h18v16H3zM3 16l6-6 5 6 3-3 4 5M16 8h1'],
 [/проекты|папк|project|folder/i,'M2 5h8l2 3h10v12H2z'],
 [/шаблоны|templates/i,'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
 [/./,'M4 4v16M9 4v16M14 5l5 15M3 20h8']
 ];
 // Use catalogue IDs so the audio icons do not depend on translated captions.
 const audioArt={
  all:[166,'M3 5v14M7 5v14M11 8v11M15 5l5 14'],
  mix17:[185,'M2 6h3c6 0 8 12 14 12h3M2 18h3c6 0 8-12 14-12h3M18 3l4 3-4 3'],
  favorite05:[46,'M12 3l3 6 7 1-5 5 1 6-6-3-6 3 1-6-5-5 7-1z'],
  project:[208,'M2 6V4h7l3 3h10v13H2zM3 10h18M14 14h4m-2-2v4'],
  music05:[308,'M9 17V6l11-2v12M9 17a3 3 0 1 1-3-3h3M20 16a3 3 0 1 1-3-3h3M9 9l11-2'],
  city05:[213,'M2 21h20M3 21V8h6V3h7v9h5v9M12 7h1m-1 4h1m-1 4h1M6 12v1m0 3v1'],
  whistle05:[177,'M3 14a6 6 0 0 0 12 1l6-2V8H9a6 6 0 0 0-6 6M7 14a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 5V2m3 3 2-2'],
  laugh05:[42,'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M7 13a5 5 0 0 0 10 0zM7 10q1.5-3 3 0m4 0q1.5-3 3 0'],
  nature05:[112,'M5 17C0 6 12 7 20 3c1 11-2 19-13 15M3 21l12-11M9 15l-1-4'],
  ui05:[222,'M3 16V4h18v10M3 8h18M6 6h.2m2.8 0h.2M12 12l1 9 3-3 4 3 1-2-4-3 3-2z'],
  impact05:[24,'M4 18l10-10m-4-3 3-3 9 9-3 3zM2 21h15M11 17l2-3m3 4 3-1'],
  '':[171,'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  'Монтаж · обработанные звуки':[185,'M3 10v4m4-9v14m5-17v8m0 5v7m5-16v12m4-9v6M10 12h4'],
  'Заставки и интерфейс':[199,'M3 4h18v14H3zM8 21h8M12 18v3M10 8l5 3-5 3z'],
  'Шумы в кадре':[38,'M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4M6 12h2l2-4 3 8 2-4h3'],
  'Кино и фантастика':[281,'M18 14a7 7 0 1 1-7-9 7 7 0 0 1 7 9M5 11c-9 7 0 8 9 4 6-3 10-7 3-7M20 1v4m-2-2h4'],
  'Пролёты воздуха':[171,'M2 8h10a3 3 0 1 0-3-3M4 12h15a2 2 0 1 0-2-2M2 16h12a3 3 0 1 1-3 3'],
  'Подъёмы и спады':[85,'M2 17C6 17 8 6 12 6s6 11 10 11M2 7h5M5 4l3 3-3 3M17 21h5'],
  'Акцентные удары':[18,'M13 2 4 14h7l-1 8 10-13h-8zM4 5l1 1m14 11 1 1'],
  'Киноудары':[350,'M2 12h5l3-9 4 18 3-9h5M4 6l3 2M20 6l-3 2M4 18l3-2m13 2-3-2'],
  'Предметные шумы':[36,'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10M8 5l9 5v4'],
  'Мерцающие акценты':[308,'M10 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 2v5m-2.5-2.5h5M19 16v5m-2.5-2.5h5'],
  'Полевые записи':[118,'M4 18 9 10H6l5-8 5 8h-3l5 8zM11 18v4M19 5q4 4 0 8M17 7q2 2 0 4'],
  'Музыка':[262,'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M7 11q1-3 4-4m2 10q3-1 4-4'],
  'Город и люди':[205,'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 20a7 6 0 0 1 14 0M17 5a3 3 0 0 1 0 6m1 3q4 1 4 6'],
  'Кнопки и сигналы':[51,'M5 16l2-3V9a5 5 0 0 1 10 0v4l2 3zM10 19q2 3 4 0M2 10q0-4 3-7m17 7q0-4-3-7']
 };
 function audioIcon(data){
  const id=data.collection??data.soundtype??data.view;
  if(!Object.hasOwn(audioArt,id))return null;
  const [hue,path]=audioArt[id],s=tlIcon('audio');
  s.classList.add('navIcon06');s.dataset.art16='audio-'+(id||'collections');
  s.style.setProperty('--hue16',hue);s.firstChild.setAttribute('d',path);return s
 }
 function icon(text){
  const s=tlIcon('video');s.classList.add('navIcon06');s.dataset.art16=shapes.findIndex(([r])=>r.test(text||' '));s.style.setProperty('--hue16',(s.dataset.art16*67+154)%360);s.firstChild.setAttribute('d',shapes.find(([r])=>r.test(text||' '))[1]);return s
 }
 function decorate(){
  const cat=rcStudio.category(),info=rcStudio.catalog06(),sounds=info.catalog.filter(r=>r.category==='sfx');
  const mine=tr('Моё','Mine'),tools=tr('Инструменты','Tools'),by=tr('По типу','By type');
  for(const [i,g] of [...side.children].entries()){
   if(!g.matches('.side-group04')||g.dataset.done06)continue;g.dataset.done06='1';
   const buttons=[...g.querySelectorAll('button')];if(!buttons.length){g.hidden=true;continue}
   const h=g.querySelector('.side-caption04'),name=h?.textContent||((buttons[0].dataset.view||cat==='captions')?mine:tools);
   const cap=btn(name==='ПО ТИПУ'||name==='BY TYPE'?by:name,null);cap.className='navCap06';const key='zero.fold06.'+cat+i;
   function fold(v){g.classList.toggle('fold06',v);cap.setAttribute('aria-expanded',String(!v))}
   cap.onclick=()=>{let v=!g.classList.contains('fold06');localStorage.setItem(key,v?'1':'0');fold(v)};
   fold(localStorage.getItem(key)==='1');h?.remove();g.prepend(cap);
   for(const b of buttons){
    const old=b.querySelector('small'),d=b.dataset;let count=old?.textContent;
    old?.remove();let title=b.textContent.trim().replace(/^★\s*/,'');
    const match=title.match(/ · (\d+)$/);if(match){count=match[1];title=title.slice(0,match.index)}
    if(cat==='media'&&d.view)count=P.assets.filter(a=>d.view==='all'||a.kind===d.view).length;
    if(d.view==='mix17')count=6;else if(cat==='audio'&&d.view)count=d.view==='project'?P.assets.filter(a=>a.kind==='audio').length:d.view==='favorite05'?sounds.filter(a=>ZeroAudioTools.isFavorite(a)).length:sounds.length;
    if(d.bin06!=null)count=P.assets.filter(a=>!d.bin06||a.bin05===d.bin06).length;
    if(d.pack?.startsWith('z05-fav-'))count=ZeroFX05.countFavorites(cat);
    if(d.view==='presets04')count=RedconColor04.looks.length;
    if(d.main06)count=cat==='fx'?RedconStudioFX.presets.length:cat==='trans'?RedconStudioJoins.presets.length:Object.keys(ZeroGrade.looks).length;
    if((cat==='captions'&&b===buttons[0])||d.view==='captions')count=P.captions.length;
    if(d.view==='motion06')count=ZeroText05.anima.length-1;if(cat==='titles'&&d.view==='all')count=info.titles;
    if(cat==='color'&&d.view==='all')count=Object.keys(ZeroGrade.looks).length;
    if(cat==='trans'&&d.view==='all')count=RedconStudioJoins.presets.length;
    if(cat==='fx'&&d.view==='all')count=RedconStudioFX.presets.length;
    if(d.view&&['creative','archive','reveals'].includes(d.view))count=info.looks.filter(r=>r.level===6&&r.type===({creative:'effect',archive:'grade',reveals:'transition'})[d.view]).length;
    if(!b.title)b.title=title;
    b.replaceChildren((cat==='audio'&&audioIcon(d))||icon(title),el('span','navLabel06',title),el('small','navCount06',count??'›'))
   }
  }
 }
 document.addEventListener('redcon:colorready',()=>{const n=side.querySelector('[data-view=presets04] .navCount06');if(n)n.textContent=String(RedconColor04.looks.length)});
 new MutationObserver(decorate).observe(side,{childList:true});decorate()
})();
