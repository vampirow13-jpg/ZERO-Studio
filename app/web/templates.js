;/* RedCon Storyboard Studio. Original GPL-3.0-only. No remote assets. */
(()=>{'use strict';
const cap=(v,min,max,def)=>Number.isFinite(+v)?Math.max(min,Math.min(max,+v)):def;
const fam=[
 ['travel','Путевой журнал','Travel journal','Первый свет','First light','Фрагменты пути','Notes from the road','1920x1080', [1.5,1,1.35], '#233744','#FFE6A4',0,-.24, 'field'],
 ['portrait','Портрет','Portrait','Лица города','City portraits','История в лицах','The human story','1080x1350',[1.9,1.4,1.2], '#202334','#FFD8C7',0,.27,'quote'],
 ['lesson','Урок','Lesson','Один приём','One technique','Пошаговое руководство','A step-by-step guide','1920x1080',[1.9,1.5,2,1], '#193746','#8BE4DF',-.12,-.26,'chapter'],
 ['promo','Анонс','Announcement','Встреча','Next gathering','Время и место','Time and place','1080x1920',[1,1.2,.9,1.35], '#381E39','#FFBE6B',0,-.11,'bill'],
 ['food','Рецепт','Recipe','К столу','At the table','Ингредиенты и шаги','Ingredients and steps','1080x1080',[1.45,1.1,1.4,.95], '#392826','#F9D9AC',0,.25,'steps'],
 ['sport','Движение','Motion reel','Темп','Tempo','В ритме движения','A study in motion','1920x1080',[.9,.7,.65,1,.9], '#152D30','#C8FF79',.03,-.22,'score'],
 ['interview','Беседа','Interview','Разговор','In conversation','Гость выпуска','This episode’s guest','1920x1080',[2,1.6,1.8], '#252A3F','#B9C9FF',-.12,.22,'byline'],
 ['occasion','Торжество','Occasion','Наш день','A day together','Моменты на память','Moments to keep','1920x1080',[1.8,1.4,1.6], '#302635','#F7C4D6',0,-.04,'invitation'],
 ['product','Детали','Product study','Форма и свет','Form & light','Внимание к деталям','A closer look','1080x1080',[1.1,1.65,1.4], '#202724','#B8DDCA',0,.28,'label'],
 ['outro','Заставка','Bookends','До встречи','Until next time','Финальные титры','End credits','1920x1080',[1.4,1.5,1.65], '#26223B','#D3C2FF',0,-.12,'credits']
];
const ed=[
 ['Рассвет','Daybreak',1.00,'warm','fade',0],['Контур','Outline',.82,'','cut',1],['Полночь','Midnight',1.18,'cool','fade',2],['Архив','Archive',1.08,'sepia','cut',3],
 ['Ритм','Pulse',.72,'vivid','cut',4],['Тишина','Quiet',1.34,'mono','fade',5],['Призма','Prism',.94,'cool','fade',6],['Эпилог','Epilogue',1.13,'warm','cut',7]
];
const typography=[
 ['intro','Заставка','Opener',.074,0,-.08],['lower','Нижняя треть','Lower third',.048,-.13,.30],['chapter','Глава','Chapter',.062,0,-.19],['display','Акцент','Display',.090,0,.03],['corner','Рубрика','Section',.045,-.15,-.32],['caption','Подпись','Caption',.043,0,.29],['credit','Авторы','Credit',.052,0,.14],['tag','Метка','Tag',.047,.12,-.28],['quote','Цитата','Quote',.054,0,-.05],['closing','Финал','Closing',.071,0,.17]
];
const ink=['#FFF1CA','#FFE4DE','#BCDCFF','#F8E8CB','#DDFF99','#FFFFFF','#E1D5FF','#FFD28F','#B8FFF1','#FFE4FB'];
const storyboards=fam.flatMap((f,i)=>ed.map((e,j)=>({id:'sb-'+i+'-'+j,i,j,ru:f[1]+' / '+e[0],en:f[2]+' / '+e[1]})));
const styles=typography.flatMap((s,i)=>ink.map((col,j)=>({id:'ts-'+i+'-'+j,i,j,ru:s[1]+' '+(j+1),en:s[2]+' '+(j+1),color:col,ratio:s[3]*(.87+j*.032),x:s[4]+(j%3-1)*.015,y:s[5]+(Math.floor(j/3)-1)*.009})));
const comps=storyboards.map(s=>({...s,id:'tc-'+s.i+'-'+s.j}));
const uid=()=>crypto.randomUUID();const pick=(a,b,en)=>en?b:a;
const id=(a)=>String(a||'').slice(0,128);
const txt=(a,n=260)=>String(a??'').replace(/[\x00-\x08\x0b-\x1f]/g,' ').slice(0,n);
const color=(a,d='#FFFFFF')=>/^#[0-9a-fA-F]{6}$/.test(String(a))?a:d;
function titleClip(text,st,len,size,col,x,y,track='tm-t'){
 return {id:uid(),track,kind:'text',text05:{},text:txt(text),start:Math.round(st),duration:Math.max(1,Math.round(len)),in:0,fontSize:Math.round(size),color:color(col),x,y};
}
const layout20=typeof module!=='undefined'&&module.exports?require('./story-layout20.js'):window.StoryLayout20;
function makeComp(recipe,options,p){return layout20.comp(recipe,options,p,fam[recipe.i])}
function shotPlan(entry){const f=fam[entry.i],j=entry.j,base=f[8].slice();switch(j){case 1:base.push(.70);break;case 2:base[0]*=1.45;break;case 3:base.splice(1,0,.68);break;case 4:base.splice(1,0,.58,.66);break;case 5:base[base.length-1]*=1.35;break;case 6:base.splice(2,0,1.08);break;case 7:base.unshift(.82);break}
 return base.map(v=>Math.round(v*ed[j][2]*1000));}
function makeStory(entry,options,p){return layout20.story(entry,options,p,fam[entry.i],shotPlan(entry))}
// Export without embedded media, paths, fonts/plugins/code or original source IDs.
// Media are typed slots; a user binds each one explicitly in the importing project.
function encodeTemplate(p){
 const map=new Map((p.assets||[]).map((x,i)=>[x.id,'slot'+i]));
 const keepClip=['start','duration','in','text','fontSize','color','opacity','scale','x','y','volume','fadeIn','fadeOut','filter','effect','transition','transitionDuration','keys','kind','track'];
 return {format:'redtemplate',version:1,name:p.name,width:p.width,height:p.height,fps:p.fps,background:p.background,
 slots:(p.assets||[]).filter(a=>p.clips.some(c=>c.asset===a.id)).map(a=>({key:map.get(a.id),kind:a.kind,name:txt(a.name,160)})),
 tracks:p.tracks.map(t=>({id:t.id,kind:t.kind,name:t.name,muted:!!t.muted,hidden:!!t.hidden})),
 clips:p.clips.map(c=>({...Object.fromEntries(keepClip.filter(k=>c[k]!==undefined).map(k=>[k,c[k]])),...(c.asset?{slot:map.get(c.asset)}:{})})),
 captions:p.captions||[],markers:(p.markers||[]).map(m=>({t:m.t,name:m.name}))};
}
function decodeTemplate(raw,p,binding){
 if(!raw||raw.format!=='redtemplate'||raw.version!==1||!Array.isArray(raw.tracks)||!Array.isArray(raw.clips)||!Array.isArray(raw.slots)||raw.tracks.length>128||raw.clips.length>10000||raw.slots.length>1000)throw Error('Unsupported template format');
 let q={version:1,ticksPerSecond:1000,name:txt(raw.name||'Template',160),width:Math.round(cap(raw.width,16,7680,1920)),height:Math.round(cap(raw.height,16,4320,1080)),fps:Math.round(cap(raw.fps,1,120,24)),background:color(raw.background,'#232630'),assets:structuredClone(p.assets||[]),captions:[],tracks:[],markers:[],clips:[]};
 const tracks=new Map();for(let tr of raw.tracks){if(!tr||!['audio','video','text'].includes(tr.kind)||!tr.id||tracks.has(tr.id))throw Error('Invalid track');let n=uid();tracks.set(tr.id,n);q.tracks.push({id:n,name:txt(tr.name,128),kind:tr.kind,muted:!!tr.muted,hidden:!!tr.hidden})}
 const slots=new Map(raw.slots.map(s=>[id(s.key),s]));const maxT=8*3600000;
 for(let c of raw.clips){if(!c||!tracks.has(c.track))throw Error('Invalid clip track');let o={id:uid(),track:tracks.get(c.track),start:Math.round(cap(c.start,0,maxT,0)),duration:Math.round(cap(c.duration,1,maxT,1000)),in:Math.round(cap(c.in,0,maxT,0))};
 if(c.slot){let slot=slots.get(id(c.slot)),a=slot&&q.assets.find(a=>a.id===binding?.[slot.key]);if(!a)continue;
 if(a.kind!==slot.kind&&(!['image','video'].includes(a.kind)||!['image','video'].includes(slot.kind)))continue;
 o.asset=a.id;if(a.kind!=='image'&&a.duration){o.in=Math.min(o.in,a.duration-1);o.duration=Math.max(1,Math.min(o.duration,a.duration-o.in))}
 }else if(c.kind==='text'||typeof c.text==='string'){o.kind='text';o.text=txt(c.text,1700);o.color=color(c.color);o.fontSize=cap(c.fontSize,4,800,52)}else continue;
 for(let [k,l,h,d] of [['x',-3,3,0],['y',-3,3,0],['scale',.005,5,1],['opacity',0,1,1],['volume',-96,24,0],['fadeIn',0,maxT,0],['fadeOut',0,maxT,0],['transitionDuration',0,maxT,0]])if(c[k]!==undefined)o[k]=cap(c[k],l,h,d);
 for(let [k,list] of [['filter',['warm','cool','mono','sepia','vivid']],['effect',['sharpen','blur','vignette']],['transition',['fade']]])if(list.includes(c[k]))o[k]=c[k];
 if(Array.isArray(c.keys))o.keys=c.keys.slice(0,96).filter(x=>x&&typeof x==='object').map(x=>({t:Math.round(cap(x.t,0,o.duration,0)),x:cap(x.x,-3,3,0),y:cap(x.y,-3,3,0)}));
 q.clips.push(o)}
 if(Array.isArray(raw.captions))q.captions=raw.captions.slice(0,10000).filter(r=>r&&cap(r.end,0,maxT,0)>cap(r.start,0,maxT,0)).map(r=>({start:Math.round(cap(r.start,0,maxT,0)),end:Math.round(cap(r.end,0,maxT,0)),text:txt(r.text,1200)}));
 if(Array.isArray(raw.markers))q.markers=raw.markers.slice(0,10000).filter(Boolean).map(m=>({id:uid(),t:Math.round(cap(m.t,0,maxT,0)),name:txt(m.name,100)}));
 return q;
}
const API={families:fam,editions:ed,layout20,storyboards,styles,comps,makeStory,makeComp,shotPlan,encodeTemplate,decodeTemplate};
if(typeof module!=='undefined'&&module.exports)module.exports=API;
if(typeof document==='undefined')return;
const X=window.redconExtras,B=window.redconBridge;if(!X||!B)return;const {el,L,modal}=X;
function setOpts(node,opts,val){node.replaceChildren();for(let [v,n] of opts){const e=el('option','',n);e.value=v;node.append(e)}if([...node.options].some(o=>o.value===val))node.value=val}
function mkBtn(label,fn){let b=el('button','',label);b.type='button';b.onclick=()=>Promise.resolve().then(fn).catch(e=>alert(e.message));return b}
function labeled(host,title,inp){inp.setAttribute("aria-label",title);let row=el('label','st-label');row.append(el('span','',title),inp);host.append(row);return inp}
function open(){const d=modal(L('Студия шаблонов и титров','Storyboard & Title Studio'));d.onclose=null;const en=document.documentElement.lang==='en',names=r=>en?r.en:r.ru;
 let css=el('style');css.textContent='.st-label{display:flex;align-items:center;gap:12px;margin:8px 0}.st-label>span{min-width:100px}.st-label>input,.st-label>select{flex:1;min-width:0}.st-actions{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.st-card{padding:12px 16px;border-radius:8px;background:#171a20;border-left:4px solid #d56a69}.st-muted{color:#c4c6d3;font-size:12px}';d.append(css);
 let mode=el('select'),preset=el('select'),body=el('section'),actions=el('div','st-actions'),message=el('p','st-muted');setOpts(mode,[['story',L('Монтажные шаблоны · 80','Storyboard presets · 80')],['comp',L('Титульные композиции · 80','Title compositions · 80')],['style',L('Стили титров · 100','Title styles · 100')],['file',L('Мой .redtemplate','My .redtemplate')]]);labeled(d,L('Раздел','Section'),mode);let presetWrap=el('div');d.append(presetWrap);labeled(presetWrap,L('Вариант','Preset'),preset);d.append(body,actions,message);
 function build(){body.replaceChildren();actions.replaceChildren();message.textContent='';let p=B.getProject(),m=mode.value;
 const collection=m==='story'?storyboards:m==='comp'?comps:styles;let entry=collection.find(s=>s.id===preset.value)||collection[0],hint=el('p','st-card');body.append(hint);
 if(m==='file'){hint.textContent=L('Сохраните структуру текущего монтажа. Файл не включает медиа; при открытии свяжите слоты со своими файлами. Сохраняется базовый монтаж, а не расширенные эффекты и звук — для полного проекта используйте ZIP.','Save the current edit as a reusable structure. The file does not contain media; select replacement assets on import. This saves the basic edit, not advanced effects or DSP; use a project ZIP for a full backup.');
 actions.append(mkBtn(L('Сохранить .redtemplate','Save .redtemplate'),()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(encodeTemplate(B.getProject()),null,2)],{type:'application/json'}));let a=el('a');a.href=u;a.download=(txt(p.name,80).replace(/[^\p{L}\p{N}_ —-]/gu,'')||'ZERO')+'.redtemplate';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}));
 let input=el('input');input.type='file';input.accept='.redtemplate,application/json';labeled(body,L('Открыть файл','Open file'),input);const bindings=el('section');body.append(bindings);
 input.onchange=async()=>{try{bindings.replaceChildren();let f=input.files[0];if(!f)return;if(f.size>5e6)throw Error(L('Файл больше 5 МБ','File exceeds 5 MB'));let raw=JSON.parse(await f.text());decodeTemplate(raw,p,{});let selections={};for(let s of raw.slots){let sel=el('select');setOpts(sel,[['-',L('Пропустить','Skip')],...p.assets.filter(a=>a.kind===s.kind||['image','video'].includes(s.kind)&&['image','video'].includes(a.kind)).map(a=>[a.id,a.name])],p.assets.find(a=>a.name===s.name)?.id);labeled(bindings,txt(s.name,45),sel);selections[s.key]=sel}bindings.append(mkBtn(L('Применить мой шаблон','Apply my template'),()=>{if(!confirm(L('Заменить текущий монтаж? Действие можно отменить.','Replace this edit? You can Undo.')))return;B.replaceProject(decodeTemplate(raw,B.getProject(),Object.fromEntries(Object.entries(selections).map(([k,s])=>[k,s.value]))));d.close()}))}catch(e){message.textContent=e.message}};return}
 if(m==='style'){hint.textContent=L('Стиль можно назначить выбранному текстовому клипу или создать отдельный редактируемый титр.','Apply this style to a selected title clip or create a new editable title.');let s=entry,inp=el('input');inp.value=L('Новый титр','New title');labeled(body,L('Текст','Text'),inp);hint.style.borderColor=s.color;actions.append(mkBtn(L('К выбранному титру','Apply to selected title'),()=>{let c=B.getSelectedClip();if(c?.kind!=='text')throw Error(L('Сначала выберите текстовый клип.','Select a text clip first.'));B.updateSelectedClip({fontSize:Math.round(p.height*s.ratio),color:s.color,x:s.x,y:s.y});d.close()}),mkBtn(L('Добавить в начало','Add at start'),()=>{let q=B.getProject(),tr=q.tracks.find(t=>t.kind==='text'&&!t.locked)||{id:uid(),name:L('Титры','Titles'),kind:'text'};if(!q.tracks.includes(tr))q.tracks.push(tr);q.clips.push(titleClip(inp.value,0,1800,q.height*s.ratio,s.color,s.x,s.y,tr.id));B.replaceProject(q);d.close()}));return}
 let f=fam[entry.i],plan=shotPlan(entry);hint.textContent=m==='story'?L('Монтажный план','Shotlist')+': '+plan.map(n=>(n/1000).toFixed(1)+'s').join(' · '):L('Главный титр, пояснение и надпись — три редактируемых клипа.','Headline, subtitle and label become three editable clips.');
 let title=el('input'),sub=el('input'),accent=el('input'),size=el('select'),slots=[],score=el('select'),insert=el('select'),cc=el('input');title.value=en?f[4]:f[3];sub.value=en?f[6]:f[5];accent.type='color';accent.value=f[10];cc.type='checkbox';cc.checked=true;labeled(body,L('Название','Headline'),title);labeled(body,L('Пояснение','Subtitle'),sub);labeled(body,L('Акцент','Accent'),accent);
 const getOpts=()=>({title:title.value,sub:sub.value,accent:accent.value,slots:slots.map(x=>x.value),size:size.value||f[7],score:score.value,insert:insert.value,withCaption:cc.checked,en});
 if(m==='story'){setOpts(size,['1920x1080','1080x1920','1080x1080','1080x1350','1440x1080','1920x816'].map(n=>[n,n]),f[7]);labeled(body,L('Холст','Canvas'),size);
 let vis=p.assets.filter(a=>a.kind==='image'||a.kind==='video');for(let [i,n] of plan.entries()){let s=el('select');setOpts(s,[['-',L('Только фон','Background only')],...vis.map(a=>[a.id,a.name])],vis[i%Math.max(1,vis.length)]?.id);labeled(body,L('План ','Shot ')+(i+1),s);slots.push(s)}
 setOpts(score,[['',L('Без музыки','None')],...p.assets.filter(a=>a.kind==='audio').map(a=>[a.id,a.name])]);setOpts(insert,[['',L('Без вставки','None')],...p.assets.filter(a=>a.kind==='image').map(a=>[a.id,a.name])]);labeled(body,L('Музыка','Score'),score);labeled(body,L('Вставка','Insert'),insert);labeled(body,L('Субтитр','Caption'),cc);
 actions.append(mkBtn(L('Собрать монтаж','Build edit'),()=>{if(!confirm(L('Заменить монтаж? Файлы останутся в медиатеке, Ctrl+Z вернёт предыдущий монтаж.','Replace this edit? Assets remain in your bin. Ctrl+Z restores the previous edit.')))return;B.replaceProject(makeStory(entry,getOpts(),B.getProject()));d.close()}))}
 else {let start=el('input'),length=el('input');for(let control of [start,length]){control.type='number';control.min='0';control.step='0.1'}start.value='0';length.value='3';labeled(body,L('Начало (с)','Start (s)'),start);labeled(body,L('Длина (с)','Length (s)'),length);actions.append(mkBtn(L('Добавить композицию','Add composition'),()=>{let q=B.getProject(),tr=q.tracks.find(t=>t.kind==='text'&&!t.locked)||{id:uid(),kind:'text',name:L('Титры','Titles')};if(!q.tracks.includes(tr))q.tracks.push(tr);const items=makeComp(entry,{...getOpts(),track:tr.id,start:Math.round(cap(start.value,0,28800,0)*1000),length:Math.round(cap(length.value,.5,300,2.1)*1000)},q);
  for(const c of items){
   const lane=q.tracks.find(t=>t.kind==='text'&&!t.locked&&!t.hidden&&!q.clips.some(v=>v.track===t.id&&v.start<c.start+c.duration&&c.start<v.start+v.duration))||{id:uid(),kind:'text',name:L('Титры','Titles')+' '+(q.tracks.filter(t=>t.kind==='text').length+1)};
   if(!q.tracks.includes(lane))q.tracks.push(lane);c.track=lane.id;q.clips.push(c)
  }
  B.replaceProject(q);d.close()}))}
 }
 function refresh(){presetWrap.hidden=mode.value==='file';let c=mode.value==='story'?storyboards:mode.value==='comp'?comps:styles;setOpts(preset,c.map(x=>[x.id,names(x)]));build()}mode.onchange=refresh;preset.onchange=build;refresh();
}
const tray=document.querySelector('.binFoot');if(tray){const b=mkBtn(L('Шаблоны и титры','Templates & titles'),open);b.dataset.ru='Шаблоны и титры';b.dataset.en='Templates & titles';tray.append(b)}window.redconTemplateStudio={...API,open};
})();
