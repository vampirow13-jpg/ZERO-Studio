'use strict';
window.Finish16=(()=>{
 const L=tr,copy=structuredClone;
 function tone(v){
  window.Studio17?.skin(v);const root=document.body,accent=v.accent06||'#64e3d5';
  const temp=+(v.warmth16||0),brightness=+(v.level16||0),contrast=+(v.contrast16||0);
  const [r,g,b]=[1,3,5].map(i=>parseInt(accent.slice(i,i+2),16));
  const luminance=.2126*r+.7152*g+.0722*b;
  const put=(k,s)=>root.style.setProperty('--'+k,s);
  const slate=v.theme==='slate',dark=v.theme==='contrast';
  root.dataset.tint16='true';
  for(const [key,val] of Object.entries({bg:21,panel:36,card:46,line:63,'panel-title':41,band16:29,track16:23})){
   const z=val+brightness*.56+(val-35)*contrast*.021+(dark?(val<42?-14:8):0);
   const a=[z-2+temp*.23,z+1,z+3+(slate?13:0)-temp*.22].map(c=>clamp(Math.round(c),4,110));
   put(key,'rgb('+a.join(' ')+')')
  }
  document.documentElement.dataset.zeroTheme=v.theme;
  put('key16',accent);put('on16',luminance>145?'#0b1319':'#fff');
  const hi=luminance<135?'color-mix(in srgb,'+accent+' 58%,white)':accent;
  put('accent',hi);put('studio-accent',hi);put('studio-soft','color-mix(in srgb,var(--key16) 18%,var(--panel))');
  put('edge16','color-mix(in srgb,var(--accent) 48%,transparent)');
  put('fade16','color-mix(in srgb,var(--key16) 13%,transparent)')
 }
 function swatches(d,h){
  const input=k=>h.querySelector('[data-setting="'+k+'"]'),base=input('accent06');
  const keys=['level16','contrast16','warmth16'],wrap=el('div','swatches16');
  function draw(){
   const values={skin17:input('skin17').value,accent06:base.value,theme:input('theme').value};
   for(const k of keys){const e=input(k);values[k]=+e.value;e.parentNode.dataset.now=e.value}
   for(const item of wrap.querySelectorAll('[data-swatch]'))item.setAttribute('aria-pressed',item.dataset.swatch===base.value);
   tone(values)
  }
  for(const value of ['#64e3d5','#94e58a','#e5ed60','#ffbe65','#ff856e','#fb8cc7','#c8a2ff','#92b0ff']){
   const b=btn('',()=>{base.value=value;draw()});b.dataset.swatch=value;b.title=value;b.ariaLabel=value;b.style.background=value;wrap.append(b)
  }
  const reset=btn(L('Сбросить палитру','Reset palette'),()=>{base.value='#64e3d5';for(const k of keys)input(k).value=0;input('theme').value='graphite';input('skin17').value='graphite';draw()});
  wrap.append(reset);base.parentNode.after(wrap);
  for(const k of [...keys,'skin17','accent06','theme'])input(k).addEventListener('input',draw);
  for(const k of keys){const e=input(k);e.parentNode.classList.add('tone16');e.ondblclick=()=>{e.value=0;draw()}}
  d.addEventListener('close',()=>tone(ZeroSettings.values),{once:true});draw()
 }
 const props=['entry','exit','loop','unit','animMs'];
 let lastPreset='',scope='one',part='animation',owner='';
 function panel(wrap,c){
  if(owner!==c.id){owner=c.id;lastPreset='';scope='one';part='animation'}
  wrap.addEventListener('change',e=>{if(props.includes(e.target.dataset.ztext))lastPreset=''},true);
  const box=el('section','presets16'),head=el('b','',L('Анимации и оформление','Motion and appearance'));
  const select=key=>{const n=el('select');n.dataset.set16=key;return n};
  const list=select('preset'),who=select('scope'),what=select('part'),name=el('input');
  name.placeholder=L('Имя анимации','Animation name');name.maxLength=64;name.dataset.set16='name';
  const button=(key,ru,en,fn)=>{const n=btn(L(ru,en),fn);n.dataset.set16=key;return n};
  const pair=(...nodes)=>{const row=el('div');row.append(...nodes);box.append(row)};
  const bank=()=>ZeroSettings.values.animations16||[];
  function cur(){return Object.fromEntries(props.filter(k=>c.text05?.[k]!=null).map(k=>[k,c.text05[k]]))}
  function choose(){list.replaceChildren(new Option(L('Текущая анимация','Current motion'),''));for(const row of bank())list.add(new Option(row.name,row.name));list.value=lastPreset;if(list.selectedIndex<0)list.selectedIndex=0}
  choose();list.onchange=()=>{lastPreset=list.value;name.value=list.value};
  const save=button('save','Сохранить','Save',async()=>{
   const n=name.value.trim();if(!n)return name.focus();
   const rows=bank().filter(x=>x.name!==n);rows.push({name:n,values:cur()});
   try{await ZeroSettings.patch({animations16:rows})}catch(e){return status(e.message)}
   lastPreset=n;choose();name.value='';status(L('Анимация сохранена','Animation saved'))
  });
  const del=button('remove','Удалить','Remove',async()=>{
   if(!list.value)return;
   const old=bank(),next=old.filter(x=>x.name!==list.value);
   if(confirm(L('Удалить вариант «','Delete preset “')+list.value+L('»?','”?'))){try{await ZeroSettings.patch({animations16:next})}catch(e){return status(e.message)}lastPreset='';name.value='';choose()}
  });
  for(const [k,r,en] of [['animation','Только анимация','Motion only'],['look','Стиль и шрифт','Typography only'],['position','Позиция и ключи','Position and keys'],['all','Все параметры','All properties']])what.add(new Option(L(r,en),k));
  for(const [k,r,en] of [['one','Текущий клип','Current title'],['picked','Выделенные','Selection'],['titles','Все титры и текст','All titles'],['captions','Все клипы субтитров','Subtitle clips'],['all','Весь текст на таймлайне','All text layers']])who.add(new Option(L(r,en),k));
  who.value=scope;what.value=part;who.onchange=()=>scope=who.value;what.onchange=()=>part=what.value;
  const apply=button('apply','Применить','Apply',()=>{
   const ids=new Set(ZeroSelection.ids()),dst=P.clips.filter(x=>x.kind==='text'&&!T(x.track)?.locked&&(scope==='all'||(scope==='one'&&x.id===c.id)||(scope==='picked'&&ids.has(x.id))||(scope==='titles'&&!x.caption06)||(scope==='captions'&&x.caption06)));
   if(!dst.length)return status(L('Нет доступных титров в выбранной группе','No editable text in this group'));
   const src=copy(c),motion=bank().find(x=>x.name===list.value)?.values||cur();
   lastPreset='';scope='one';
   change(()=>{for(const x of dst){
    const prev=x.text05||{};
    if(part==='look'||part==='all'){
     x.fontSize=src.fontSize;x.fontFamily=src.fontFamily;x.color=src.color;
     x.text05=copy(src.text05||{});
     if(src.caption16&&x.caption06)x.caption16={...copy(src.caption16),starts:x.caption16?.starts||Design15.marks(x.text,x.duration)};
     if(part==='look')for(const k of props){delete x.text05[k];if(k in prev)x.text05[k]=prev[k]}
    }
    if(part==='animation'||part==='all'){
     x.text05??={};for(const k of props){delete x.text05[k];if(k in motion)x.text05[k]=motion[k]}
    }
    if(part==='position'||part==='all'){
     x.x=src.x||0;x.y=src.y||0;
     for(const k of ['keys','motion04']){
      if(!src[k]){delete x[k];continue}
      x[k]=copy(src[k]);for(const pt of (k==='keys'?x[k]:x[k].keys||[]))pt.t*=x.duration/src.duration
     }
    }
   }});
   list.value='';who.value=scope;status(L('Изменено клипов · ','Updated clips · ')+dst.length)
  });
  box.append(head);pair(name,save);pair(list,del);pair(what,who);box.append(apply);
  wrap.querySelector('[data-zgroup="animation"]').after(box)
 }
 return {tone,swatches,panel}
})();


if(window.ZeroSettings?.values.accent06)Finish16.tone(ZeroSettings.values);
