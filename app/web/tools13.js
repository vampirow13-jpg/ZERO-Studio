'use strict';
(()=>{
 const L=tr,root=$('toolsDrop'),toggle=$('toolsMenu');
 function extra(key,ru,en,run){
  const b=btn(L(ru,en),run);b.dataset.ru=ru;b.dataset.en=en;b.dataset.tool13=key;root.append(b);return b
 }
 window.openScopes13=()=>{
  const host=redconExtras.modal(L('Видеоскопы','Video scopes')),c=C();
  ZeroScopes(host,c,ZeroGrade.action);
  const panel=host.querySelector('.scope06');panel.open=true;
  const eyedrop=panel.querySelector('button');
  if(!c||T(c.track)?.locked||c.audioOnly05||!['image','video'].includes(A.get(c.asset)?.kind)){
   eyedrop.disabled=true;host.append(el('p','',L('Для баланса белого выберите видео или изображение.','Select a picture clip for white balance.')))
  }else eyedrop.addEventListener('click',()=>host.close(),true);
  host.addEventListener('close',()=>panel.open=false,{once:true})
 };
 extra('project','Настройки проекта','Project settings',()=>ZeroSettings.project());
 extra('scopes','Видеоскопы','Video scopes',window.openScopes13);
 extra('layout','Рабочая область','Workspace',()=>$('viewMenu04').click());
 extra('detach','Отделить звук','Detach audio',()=>ZeroCmd.exec('detach')).dataset.sequenceCommand='detach';
 const groups=[
  ['Монтаж','Editing',/составно|группир|compound|group|мультикам|multicam/i],
  ['Звук и запись','Sound & recording',/запись|capture|голос за|микшер|биты|voiceover|mixer|beat|отделить звук|detach audio/i],
  ['Материалы и цвет','Content & colour',/шрифт|typeface|архив|archive|шаблоны|templates|видеоскоп|scope/i],
  ['Проект и панели','Project & panels',/проект|projects?|рабочая область|workspace/i],
  ['Приложение','Application',/.*/]
 ];
 const blocks=groups.map(()=>el('section','toolgroup13'));
 const search=el('input');search.type='search';search.id='toolsSearch13';
 const list=el('div','tool-list13'),empty=el('p','tool-empty13');
 const buttons=[...root.querySelectorAll('button')];
 for(const block of blocks)block.append(el('h3'));
 for(const b of buttons){
  const index=groups.findIndex(g=>g[2].test(b.textContent));
  blocks[index<0?4:index].append(b)
 }
 list.append(...blocks);root.replaceChildren(search,list,empty);
 function filter(){
  const query=search.value.toLowerCase().trim();
  for(const b of buttons)b.hidden=!!query&&!(b.textContent+' '+b.parentElement.firstChild.textContent+' '+(b.dataset.keys||'')).toLowerCase().includes(query);
  for(const block of blocks)block.hidden=!block.querySelector('button:not([hidden])');
  empty.hidden=blocks.some(b=>!b.hidden)
 }
 function close(){root.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.focus()}
 search.oninput=filter;
 root.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
  const live=[...list.querySelectorAll('button:not([hidden]):not(:disabled)')];
  if(!live.length)return;
  if(e.key==='Enter'&&e.target===search){e.preventDefault();live[0].click()}
  if(['ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();e.stopPropagation();
   const pos=live.indexOf(e.target),up=e.key==='ArrowUp';
   if((pos===0&&up)||(pos===live.length-1&&!up))search.focus();
   else (live[pos<0?(up?live.length-1:0):pos+(up?-1:1)])?.focus()
  }
 });
 root.addEventListener('click',e=>{if(e.target.closest('button')){root.hidden=true;toggle.setAttribute('aria-expanded','false')}});
 toggle.addEventListener('click',()=>{
  if(root.hidden)return;
  search.placeholder=L('Найти инструмент','Find a tool');search.ariaLabel=search.placeholder;search.value='';
  empty.textContent=L('По этому запросу ничего не найдено','No matching tools');
  blocks.forEach((b,i)=>b.firstChild.textContent=L(...groups[i].slice(0,2)));
  for(const b of buttons){
   const id=b.dataset.sequenceCommand;
   if(id){const info=ZeroCmd.info(id);b.textContent=info.title;b.disabled=!info.enabled;b.title=info.reason||info.title;b.dataset.keys=info.shortcut||''}
  }
  filter();root.scrollTop=0;search.focus({preventScroll:true})
 });
})();
