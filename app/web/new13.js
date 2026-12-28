'use strict';
window.newProject13=async function({rq,enter,save,editing}){
 if(document.getElementById('newProject13'))return;
 const L=tr,dialog=el('dialog');dialog.id='newProject13';
 const form=el('form'),header=el('header'),content=el('section'),foot=el('div','np-foot');
 const button=(name,run)=>{const b=el('button','',name);b.type='button';b.onclick=run;return b};
 const input=(type,value,label)=>{let n=el('input');n.type=type;n.value=value;n.setAttribute('aria-label',label);return n};
 const row=(text,...nodes)=>{const box=el('div','np-row'),items=el('div','np-items');items.append(...nodes);box.append(el('span','np-label',text),items);content.append(box);return items};
 const title=el('h2','',L('Новый проект','New project'));title.id='newTitle13';dialog.setAttribute('aria-labelledby',title.id);
 const close=button('×',()=>dialog.close());close.setAttribute('aria-label',L('Закрыть','Close'));
 header.append(el('span','np-plus','+'),title,close);form.append(header,content,foot);dialog.append(form);
 content.append(el('p','np-note',L('Формат кадра, частоту и фон можно изменить позже в настройках проекта.','Frame size, frame rate and background can be changed later in Project settings.')));
 const name=input('text','',L('Название проекта','Project name'));name.id='projectName13';name.maxLength=120;name.required=true;name.autofocus=true;
 row(L('Название','Name'),name);
 let folder=null,base=L('Библиотека ZERO','ZERO library');
 const where=el('div','np-path',base),choose=button(L('Выбрать…','Choose…'),async()=>{
  try{const v=await zeroDesktop.pickProject13();if(v){folder=v;pathLabel()}}catch(e){error.textContent=e.message}
 }),reset=button('↺',()=>{folder=null;pathLabel()});
 reset.title=L('Папка по умолчанию','Default folder');reset.hidden=true;reset.setAttribute('aria-label',reset.title);
 const pathLabel=()=>{where.textContent=where.title=folder?.base||base;reset.hidden=!folder};
 choose.hidden=!window.zeroDesktop?.pickProject13;
 row(L('Расположение','Location'),where,choose,reset).classList.add('np-location');
 const shapes=row(L('Формат','Shape')),sizes=row(L('Размер','Size')),frame=el('output','np-dims');
 const width=input('number',1920,L('Ширина','Width')),height=input('number',1080,L('Высота','Height'));
 width.id='projectWidth13';height.id='projectHeight13';
 for(const n of [width,height]){n.required=true;n.min=16;n.max=n===width?7680:4320;n.step=2}
 const custom=row(L('Пиксели','Pixels'),width,el('span','','×'),height,el('small','',L('Чётные числа','Even numbers')));
 let shape='16:9',size=1080;
 function update(){
  const [a,b]=shape.split(':').map(Number),even=x=>Math.round(x/2)*2;
  if(size){
   const f=Math.min(size/Math.min(a,b),size*16/9/Math.max(a,b),7680/a,4320/b);
   width.value=even(a*f);height.value=even(b*f)
  }
  for(const n of [width,height])n.disabled=!!size;
  custom.parentNode.hidden=!!size;
  frame.textContent=width.value+' × '+height.value;
  for(const b of shapes.children)b.setAttribute('aria-pressed',String(!!size&&shape===b.dataset.ratio));
  for(const b of sizes.querySelectorAll('button'))b.setAttribute('aria-pressed',String(size===+b.dataset.size))
 }
 width.oninput=height.oninput=update;
 for(const q of ['16:9','9:16','1:1','4:5','3:4','4:3','21:9']){
  const [a,b]=q.split(':').map(Number),n=button(q,()=>{shape=q;size||=1080;update()}),icon=el('i');
  icon.style.width=18*a/Math.max(a,b)+'px';icon.style.height=18*b/Math.max(a,b)+'px';n.prepend(icon);n.dataset.ratio=q;shapes.append(n)
 }
 for(const k of [720,1080,1440,2160,0]){
  const b=button(k===2160?'4K':k?k+'p':L('Свой','Custom'),()=>{size=k;update();if(!size)width.focus()});b.dataset.size=k;sizes.append(b)
 }
 sizes.append(frame);update();
 const fps=el('select');fps.id='projectFps13';fps.ariaLabel=L('Частота кадров','Frame rate');
 for(const v of ['24000/1001','24/1','25/1','30000/1001','30/1','50/1','60000/1001','60/1','120/1']){
  const [a,b]=v.split('/');fps.add(new Option((+(a/b).toFixed(3))+' fps',v))
 }
 fps.value='24/1';const rate=el('output','np-dims');fps.onchange=()=>rate.textContent=fps.value+' fps';fps.onchange();
 row(L('Частота кадров','Frame rate'),fps,rate);
 const colors=row(L('Фон','Background')),picker=input('color','#000000',L('Выбрать цвет','Pick a color')),hex=input('text','#000000','HEX');
 hex.maxLength=7;hex.pattern='#?[0-9a-fA-F]{6}';hex.required=true;hex.id='projectBg13';
 const sync=()=>{for(const b of colors.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.color===picker.value))};
 for(const color of ['#000000','#ffffff','#17202a','#00ac58','#0848b8']){
  const b=button('',()=>{hex.value=picker.value=color;sync()});b.dataset.color=color;b.ariaLabel=color;b.title=color;b.style.backgroundColor=color;colors.append(b)
 }
 picker.oninput=()=>{hex.value=picker.value;sync()};hex.oninput=()=>{if(hex.checkValidity()){picker.value='#'+hex.value.replace('#','');sync()}};
 colors.append(hex,picker);sync();
 const error=el('div','np-err');error.setAttribute('role','alert');content.append(error);
 const create=el('button','',L('Создать','Create'));create.type='submit';create.id='create13';create.disabled=true;
 foot.append(create,el('span','',L('ZERO создаст папку проекта и будет сохранять в ней изменения.','ZERO creates a project folder and saves changes there.')));
 let busy=false;
 form.onsubmit=async e=>{
  e.preventDefault();if(busy||create.disabled)return;
  if(!name.value.trim()){name.focus();error.textContent=L('Введите название проекта','Enter a name');return}
  busy=true;close.disabled=create.disabled=choose.disabled=true;error.textContent='';
  try{
   const [fpsNum,fpsDen]=fps.value.split('/').map(Number);
   const p={...fresh(),name:name.value.trim(),width:+width.value,height:+height.value,fpsNum,fpsDen,fps:fpsNum/fpsDen,background:picker.value};
   if(editing)await save();
   const result=await rq('save',{project:p,folderToken13:folder?.token});
   dialog.close();await enter(p,result.id)
  }catch(e){error.textContent=e.message}
  finally{busy=false;close.disabled=create.disabled=choose.disabled=false}
 };
 dialog.oncancel=e=>{if(busy)e.preventDefault()};dialog.onclose=()=>dialog.remove();
 document.body.append(dialog);dialog.showModal();
 window.zeroDesktop?.storageInfo?.().then(s=>{if(s.projectBase13){base=s.projectBase13;pathLabel()}}).catch(()=>{});
 try{const data=await rq('number',{});if(!name.value){name.value=data.name;name.select()}}
 catch{if(!name.value)name.value=L('Новый монтаж','New cut')}
 create.disabled=false
};
