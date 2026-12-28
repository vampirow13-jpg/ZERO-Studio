/* Desktop-only: the system chooser owns the absolute paths. The editor holds only temporary tokens. */
window.ZeroStorage05={async mount(host){
 const L=(ru,en)=>tr(ru,en),E=(name,text)=>{let n=document.createElement(name);if(text!=null)n.textContent=text;return n},wrap=E('fieldset');wrap.className='zeroStorage05';wrap.append(E('legend',L('Хранилище и графика','Storage and graphics')));host.append(wrap);
 const desktop=window.zeroDesktop;
 if(!desktop?.storageInfo){wrap.append(E('small',L('Смена каталогов и режима графики доступна в ZERO.exe.','Open ZERO.exe to change storage and graphics settings.')));return async()=>{}}
 const initial=await desktop.storageInfo(),pending={},labels={},fallback=L('Стандартная папка профиля','Default profile folder');
 for(const [k,label] of [['projects',L('Библиотека проектов','Project library')],['cache',L('Кэш миниатюр и прокси','Thumbnail and proxy cache')]]){
  const row=E('div');row.className='zeroStorageRow';row.dataset.storage=k;let current=E('output',initial[k]||fallback),pick=E('button',L('Выбрать…','Choose…')),reset=E('button',L('Стандарт','Default'));pick.type=reset.type='button';current.title=current.textContent;labels[k]=current;
  const set=v=>{current.textContent=v||fallback;current.title=current.textContent};
  pick.onclick=async()=>{try{const o=await desktop.chooseStorage(k);if(o){pending[k]=o.token;set(o.label)}}catch(e){msg.textContent=e.message}};
  reset.onclick=()=>{pending[k]=null;set(null)};
  row.append(E('strong',label),current,pick,reset);wrap.append(row)
 }
 const label=E('label'),gpu=E('select');gpu.dataset.storage='gpu';for(const [v,text] of [['auto',L('Авто · GPU при наличии','Auto · GPU when available')],['cpu',L('CPU · программная графика','CPU · software graphics')]])gpu.add(new Option(text,v));gpu.value=initial.gpu;label.append(E('span',L('Графика окна','Window graphics')),gpu);wrap.append(label);
 const msg=E('small');msg.setAttribute('aria-live','polite');msg.textContent=L('Изменения вступят в силу при следующем запуске. Новая библиотека пуста; прежняя сохранена и появится при возврате к её папке. Исходники остаются в общем профиле. На экспорт режим окна не влияет.','Changes apply on the next launch. A new library starts empty; select the previous location to see its projects again. Source media stay in the shared profile. Window graphics do not change export encoding.');
 if(initial.unavailable?.length)msg.textContent+=' '+L('Сохранённая папка недоступна. Сейчас используется стандартная: подключите диск и перезапустите ZERO.','A saved folder is unavailable. Currently using the default; reconnect the drive and restart ZERO.');
 wrap.append(msg);
 return async()=>{if(gpu.value!==initial.gpu||Object.keys(pending).length)await desktop.saveStorage({...pending,gpu:gpu.value})}
}};
