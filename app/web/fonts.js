;(()=>{const B=window.redconBridge,{modal,el,L}=window.redconExtras;let op=el('button','',L('Шрифты','Typefaces'));document.querySelector('.binFoot').append(op);let loading=new Map();function ensure(id){if(!/^[a-z0-9]{1,48}$/.test(id))return Promise.resolve();if(!loading.has(id))loading.set(id,new FontFace('RC-'+id,"url('/typeface/"+id+"')").load().then(f=>{document.fonts.add(f);return true}));return loading.get(id)}
op.onclick=async()=>{
 const c=C(),editing=c?.kind==='text'&&!T(c.track)?.locked;
 const d=modal(L('Шрифты и титры','Fonts & titles')),preview=el('textarea'),sel=el('select'),note=el('p');
 preview.value=editing?c.text:L('Новый заголовок','New title');preview.maxLength=1500;preview.rows=3;
 preview.style.cssText='font-size:28px;line-height:1.3;width:100%;padding:12px;resize:vertical';
 const action=el('button','',editing?L('Применить к титру','Apply to title'):L('Добавить титр в позиции курсора','Add title at playhead'));
 action.disabled=true;note.textContent=L('Загрузка шрифтов…','Loading fonts…');
 d.append(note,sel,preview,action);
 try{
  let rows=await(await api('/api/fonts')).json();
  if(!rows.length)throw Error(L('Нет установленных шрифтов','No installed fonts'));
  for(const r of rows)sel.add(new Option(r.name,r.id));
  if(editing&&rows.some(r=>r.id===c.fontFamily))sel.value=c.fontFamily;
  sel.onchange=async()=>{
   const id=sel.value;action.disabled=true;
   try{await ensure(id);if(sel.value!==id)return;preview.style.fontFamily='RC-'+id;
    note.textContent=L('Выберите шрифт и отредактируйте текст.','Choose a font and edit the sample text.');action.disabled=false
   }catch(e){note.textContent=e.message}
  };
  action.onclick=()=>{
   if(!preview.value.trim()){preview.focus();return}
   change(()=>{
    const item=editing?c:{id:uid(),kind:'text',track:ZeroTracks.lane('text',pos,3000).id,start:pos,duration:3000,in:0,fontSize:Math.round(P.height*.067),color:'#ffffff',x:0,y:0};
    item.fontFamily=sel.value;item.text=preview.value;
    if(!editing)P.clips.push(item);
    selTitle(item)
   });d.close()
  };
  function selTitle(item){window.ZeroSelection.set([item.id],item.id)}
  await sel.onchange()
 }catch(e){note.textContent=e.message}
};
setInterval(()=>{try{let ids=new Set(B.getProject().clips.filter(x=>x.kind==='text'&&x.fontFamily).map(x=>x.fontFamily));for(let id of ids)if(!loading.has(id))ensure(id).catch(()=>{})}catch{}},1800)})();
