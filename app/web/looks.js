/* RedCon Recovery · original preset lab · GPL-3.0-only */
(() => {
  let rows=[], table=new Map(), loading=fetch('/looks-catalog.json').then(r=>{if(!r.ok)throw Error('Catalog unavailable'); return r.json()}).then(a=>{rows=a;table=new Map(a.map(z=>[z.id,z]));}).catch(()=>{});
  const L=(a,b)=>document.documentElement.lang==='en'?b:a, mk=(t,s)=>{let e=document.createElement(t); if(s!=null)e.textContent=s;return e};
  const names={grade:['Цвет','Color'],effect:['Эффекты','Effects'],transition:['Переход','Reveal'],motion:['Анимация','Motion']},strength=[.18,.26,.34,.42,.5,.58,.66,.75,.86,1];
  const bound=(n,a,b)=>Math.max(a,Math.min(b,n)),B=()=>window.redconBridge;
  let lastClip='',selectedType='grade',lastId='',needle='';
  function attach(g,c){
    const b=mk('button',L('✦ Лаборатория стиля','✦ Look laboratory'));
    b.type='button';b.className='whole';b.onclick=()=>open(c.id);
    b.title=L('Цвет, стек эффектов, проявления, движение и 3D LUT','Color, effect stack, reveals, motion and 3D LUT');g.append(b)
  }
  function parseCube(text,name){
    let size=null,points=[];
    for(let raw of text.split(/\r?\n/)){
      let line=raw.replace(/#.*/,'').trim();if(!line)continue;
      if(line.startsWith('TITLE '))continue;
      let a=line.split(/\s+/);
      if(a[0]==='LUT_3D_SIZE' && a.length===2 && size===null){size=Number(a[1]);if(!Number.isInteger(size)||size<2||size>33)throw Error(L('Допустимы 3D LUT размером 2–33','Supports 2–33³ LUTs'));continue}
      if(a[0]==='DOMAIN_MIN'||a[0]==='DOMAIN_MAX'){const v=a[0]==='DOMAIN_MIN'?0:1;if(a.length!==4||a.slice(1).some(n=>Number(n)!==v))throw Error(L('Поддерживается DOMAIN 0…1','Only DOMAIN 0…1 supported'));continue}
      let v=a.map(Number);if(!size||v.length!==3||v.some(n=>!Number.isFinite(n)||Math.abs(n)>16))throw Error(L('Некорректна таблица RGB','Invalid LUT RGB triplet'));points.push(...v);
      if(points.length>3*size**3)throw Error('LUT length');
    }
    if(!size||points.length!==3*size**3)throw Error(L('Неполная таблица','Incomplete LUT'));
    return {id:'lut/cube',name:name.slice(0,80),cube:{size,rgb:points},amount:1,enabled:true}
  }
  let dlg;
  function refreshStack(c,parent){
    parent.replaceChildren();let h=mk('strong',L('Цепочка обработки','Treatment stack'));parent.append(h);
    let stack=Array.isArray(c.lookStack)?c.lookStack:[];
    function mutate(i,op){B().updateSelected(k=>{if(k.id!==c.id)return;op(k.lookStack,i)});refreshStack(B().getSelectedClip(),parent)}
    if(!stack.length)parent.append(mk('small',L('Сначала выберите цвет или эффект слева.','Select a color or effect on the left.')));
    stack.forEach((s,i)=>{
      let item=mk('article'),r=table.get(s.id),title=mk('span',r?L(r.ru,r.en):(s.name||'3D LUT'));item.append(title);
      let tog=mk('button',s.enabled===false?'○':'●');tog.title=L('Вкл. / выкл.','Toggle');tog.onclick=()=>mutate(i,(a,n)=>a[n].enabled=a[n].enabled===false);item.append(tog);
      for(let [sym,d] of [['↑',-1],['↓',1],['×',0]]){let b=mk('button',sym);b.title=d===0?L('Удалить','Remove'):L('Поменять порядок','Reorder');b.disabled=d&&(!stack[i+d]);b.onclick=()=>mutate(i,(a,n)=>{if(d===0)a.splice(n,1);else [a[n],a[n+d]]=[a[n+d],a[n]]});item.append(b)}
      let sld=mk('input');sld.type='range';sld.min='0';sld.max='100';sld.setAttribute('aria-label',L('Интенсивность','Intensity'));sld.value=Math.round((s.amount??1)*100);
      let pct=mk('small',sld.value+'%');sld.oninput=()=>pct.textContent=sld.value+'%';sld.onchange=()=>mutate(i,(a,n)=>a[n].amount=+sld.value/100);item.append(sld,pct);parent.append(item)
    });
    for(let key of ['lookTransition','lookMotion']){
      let r=table.get(c[key]);if(!r)continue;let row=mk('article');row.append(mk('span',L(r.ru,r.en)));
      let remove=mk('button','×');remove.onclick=()=>{B().updateSelected(k=>delete k[key]);refreshStack(B().getSelectedClip(),parent)};row.append(remove);
      if(key==='lookTransition'){let dur=mk('input');dur.type='number';dur.min='1';dur.max='60000';dur.value=Math.round(c.transitionDuration||400);dur.title=L('Длительность, мс','Duration, ms');dur.onchange=()=>B().updateSelected(k=>k.transitionDuration=bound(Math.round(+dur.value||400),1,60000));row.append(mk('small','ms'),dur)}
      parent.append(row)
    }
    manual(c,parent);
  }
  function manual(current,parent){
    const group=mk('details'),caption=mk('summary',L('Цветокоррекция и восемь оттенков','Grading and eight color zones'));group.append(caption);
    const specs=[['exposure','Экспозиция, EV','Exposure, EV',0,-2,2],['brightness','Яркость','Brightness',0,-.3,.3],['contrast','Контраст','Contrast',1,.5,2],['saturation','Насыщенность','Saturation',1,0,2],['gamma','Гамма','Gamma',1,.5,2],['temperature','Температура','Temperature',0,-1,1],['tint','Оттенок','Tint',0,-1,1],['hue','Поворот оттенка','Hue rotation',0,-180,180],['sharpen','Резкость','Clarity',0,0,1.5],['shadows','Тени','Shadow lift',0,-1,1],['highlights','Света','Highlight gain',0,-1,1]];
    let data=current.manualColor||{};function slider(title,start,low,high,fn){let lab=mk('label'),n=mk('input'),value=mk('small',String(start));n.type='range';n.min=low;n.max=high;n.step=high>100?1:.01;n.value=start;n.oninput=()=>value.textContent=n.value;n.onchange=()=>fn(+n.value);lab.append(mk('span',title),n,value);group.append(lab)}
    specs.forEach(([k,ru,en,d,lo,hi])=>slider(L(ru,en),data[k]??d,lo,hi,v=>B().updateSelected(c=>(c.manualColor??={})[k]=v)));
    const zoneNames=[['Красный','Red'],['Оранжевый','Orange'],['Зелёно-жёлтый','Chartreuse'],['Зелёный','Green'],['Голубой','Cyan'],['Синий','Blue'],['Фиолетовый','Violet'],['Пурпурный','Magenta']];
    zoneNames.forEach(([ru,en],i)=>slider(L(ru,en)+' · S',data.sectors?.[i]??1,0,2,v=>B().updateSelected(c=>{let z=c.manualColor??={};(z.sectors??=Array(8).fill(1))[i]=v})));
    let reset=mk('button',L('Сбросить коррекцию','Reset grade'));reset.onclick=()=>{B().updateSelected(c=>delete c.manualColor);group.remove();manual(B().getSelectedClip(),parent);parent.lastElementChild.open=true};group.append(reset);parent.append(group)
  }
  function scopes(img,out){
    let s=mk('canvas');s.width=192;s.height=Math.max(1,Math.round(192*img.naturalHeight/img.naturalWidth));let sc=s.getContext('2d',{willReadFrequently:true});sc.drawImage(img,0,0,s.width,s.height);let pix=sc.getImageData(0,0,s.width,s.height).data;
    let wrap=mk('div');wrap.className='rcscope';let n=112;let hist=[new Uint32Array(n),new Uint32Array(n),new Uint32Array(n)],w=new Uint32Array(n*n),v=new Uint32Array(n*n);
    for(let j=0,i=0;i<pix.length;i+=4,j++){let r=pix[i]/255,g=pix[i+1]/255,b=pix[i+2]/255,yy=.2126*r+.7152*g+.0722*b;
      [r,g,b].forEach((c,k)=>hist[k][Math.round(c*(n-1))]++);w[bound(Math.floor(j%s.width*n/s.width),0,n-1)+n*Math.round((1-yy)*(n-1))]++;v[Math.round(bound(.5+.539*(b-yy),0,1)*(n-1))+n*Math.round(bound(.5-.635*(r-yy),0,1)*(n-1))]++}
    for(let k=0;k<3;k++){let col=mk('div'),cv=mk('canvas');cv.width=cv.height=n;let cx=cv.getContext('2d');cx.fillStyle='#121522';cx.fillRect(0,0,n,n);
      if(k===0){let max=Math.max(...hist.map(a=>Math.max(...a)));hist.forEach((a,i)=>{cx.strokeStyle=['#f47d75','#84cc9c','#83a5fd'][i];cx.beginPath();a.forEach((v,x)=>{let y=n-1-(n-2)*Math.log1p(v)/Math.log1p(max);if(x)cx.lineTo(x,y);else cx.moveTo(x,y)});cx.stroke()})}
      else {let map=k===1?w:v,im=cx.getImageData(0,0,n,n),max=Math.max(...map);for(let i=0;i<map.length;i++)if(map[i]){let d=Math.log1p(map[i])/Math.log1p(max),o=i*4;im.data[o]=55+84*d;im.data[o+1]=90+162*d;im.data[o+2]=80+100*d}cx.putImageData(im,0,0)}
      col.append(cv,mk('small',[L('Гистограмма','Histogram'),L('Осциллограмма Y','Luma waveform'),L('Вектороскоп','Vectorscope')][k]));wrap.append(col)
    }out.append(wrap)
  }
  async function open(id){
    if(!B()?.getSelectedClip||!B()?.updateSelected)return;await loading;
    let c=B().getSelectedClip();if(!c||c.id!==id)return;
    if(!dlg){dlg=mk('dialog');dlg.className='rc-lab';document.body.append(dlg)}
    if(lastClip!==id){lastClip=id;needle=''};dlg.replaceChildren();
    let hd=mk('header'),title=mk('h2',L('Лаборатория стиля','Look laboratory')),close=mk('button','×');close.onclick=()=>dlg.close();
    hd.append(title,close);dlg.append(hd,mk('small',L('Предпросмотр на холсте приблизительный. «Проба кадра» покажет точный вид FFmpeg.','Canvas is an approximation. Use Render proof for the exact FFmpeg output.')));
    let tabs=mk('nav'),body=mk('section'),left=mk('div'),right=mk('aside'),search=mk('input'),list=mk('select'),apply=mk('button'),lut=mk('input'),importB=mk('button',L('Импорт .cube','Import .cube')),proof=mk('button',L('Проба кадра','Render proof')),out=mk('div');body.append(left,right);dlg.append(tabs,body,out);search.type='search';search.placeholder=L('Поиск пресета','Find a preset');search.value=needle;list.size=8;lut.type='file';lut.accept='.cube';lut.hidden=true;left.append(search,list,apply,importB,lut,proof);
    function paint(){
      let listRows=rows.filter(r=>r.type===selectedType&&[r.ru,r.en,r.id].join(' ').toLowerCase().includes(needle.toLowerCase()));list.replaceChildren();
      for(let r of listRows){let o=mk('option',L(r.ru,r.en));o.value=r.id;list.append(o)}if(listRows.some(r=>r.id===lastId))list.value=lastId;else if(listRows.length)list.selectedIndex=0;
      apply.disabled=!list.value;apply.textContent=['grade','effect'].includes(selectedType)?L('＋ Добавить в стек','＋ Add to stack'):L('Назначить клипу','Apply to clip');for(let n of tabs.children)n.setAttribute('aria-pressed',String(n.dataset.type===selectedType));
      let current=B().getSelectedClip();if(current)refreshStack(current,right)
    }
    for(let t of Object.keys(names)){let b=mk('button',L(...names[t]));b.dataset.type=t;b.onclick=()=>{selectedType=t;needle='';search.value='';paint()};tabs.append(b)}
    search.oninput=()=>{needle=search.value;paint()};list.onchange=()=>{lastId=list.value;apply.disabled=!list.value};
    const stackAdd=row=>{let current=B().getSelectedClip();if(!current||current.id!==id)return;if((current.lookStack||[]).length>=8){out.textContent=L('Максимум 8 обработок на клип.','Maximum 8 stack entries per clip.');return}B().updateSelected(k=>(k.lookStack??=[]).push(row));paint()};
    apply.onclick=()=>{let r=table.get(list.value);if(!r)return;if(['grade','effect'].includes(r.type))stackAdd({id:r.id,enabled:true,amount:1});else{B().updateSelected(k=>{if(r.type==='transition'){k.lookTransition=r.id;k.transition='';k.transitionDuration??=400}else k.lookMotion=r.id});paint()}};
    list.ondblclick=()=>apply.click();importB.onclick=()=>lut.click();lut.onchange=async()=>{try{let f=lut.files[0];if(!f)return;if(f.size>4e6)throw Error('Max LUT size: 4 MB');stackAdd(parseCube(await f.text(),f.name))}catch(e){out.textContent=e.message}lut.value=''};
    const compare=mk('button',L('Сравнить до / после','Compare before / after'));left.append(compare);
    async function askFrame(project,t){
      let end=Math.max(1,...project.clips.map(x=>x.start+x.duration));t=bound(t,0,Math.max(0,end-1));const w=Math.min(960,project.width),h=Math.max(16,Math.round(w*project.height/project.width/2)*2);
      const rsp=await fetch('/api/render',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({project,width:w,height:h,fps:project.fps,format:'png',start:t,end:Math.min(end,t+Math.max(1,Math.ceil(1000/project.fps)))})});let j=await rsp.json();if(!rsp.ok)throw Error(j.error);
      for(let i=0;i<200;i++){await new Promise(r=>setTimeout(r,400));let js=await(await fetch('/api/jobs')).json();let job=js.find(x=>x.id===j.id);if(!job)continue;if(job.status==='error'||job.status==='cancelled')throw Error(job.error||job.status);if(job.status==='done')return job.url}
      throw Error(L('См. очередь рендера','See export queue'))
    }
    async function showFrames(pair){proof.disabled=compare.disabled=true;try{
      let pr=B().getProject(),t=typeof pos==='number'?Math.round(pos):Math.round(c.start),refs=[];
      out.textContent=L('Рендер кадра…','Rendering frame…');if(pair){let before=structuredClone(pr),k=before.clips.find(x=>x.id===id);if(k)for(let f of ['lookStack','manualColor','lookMotion','lookTransition'])delete k[f];refs.push([L('До лаборатории','Before lab'),await askFrame(before,t)])}
      refs.push([L('После лаборатории','After lab'),await askFrame(pr,t)]);out.replaceChildren();let pics=mk('div');pics.className=pair?'rc-pair':'';out.append(pics);
      refs.forEach(([name,url],i)=>{let d=mk('div'),img=mk('img');img.className='proof';img.alt=name;if(i===refs.length-1)img.onload=()=>scopes(img,out);d.append(mk('small',name),img);pics.append(d);img.src=url})
    }catch(e){out.textContent=e.message}finally{proof.disabled=compare.disabled=false}}
    proof.onclick=()=>showFrames(false);compare.onclick=()=>showFrames(true);
    paint();if(!dlg.open)dlg.showModal()
  }
  function motion(c,t){
    let r=table.get(c.lookMotion);if(!r)return {x:0,y:0};let s=bound(t/Math.max(1,c.duration),0,1),p=2*Math.PI*s,a=.035+.023*r.level,f=Math.sin,g=Math.cos;
    let [x,y]=({driftx:[f(p),0],drifty:[0,f(p)],orbit:[f(p),.7-.7*g(p)],figure8:[f(p),.53*f(2*p)],bounce:[0,-(1-g(2*p))*.5],swing:[.65*f(p),-.35*f(p)**2],rise:[0,2*Math.max(0,1-3*s)**2],fly:[-2*Math.max(0,1-3*s)**2,0],fall:[0,2*Math.max(0,3*s-2)**2],leave:[2*Math.max(0,3*s-2)**2,0]})[r.family]||[0,0];
    return{x:x*a,y:y*a}
  }
  function css(c){
    let arr=[];let m=c.manualColor||{};if(m.brightness||m.exposure)arr.push('brightness('+bound(2**(m.exposure||0)*(1+(m.brightness||0)),.01,5)+')');if(m.contrast!=null)arr.push('contrast('+m.contrast+')');if(m.saturation!=null)arr.push('saturate('+m.saturation+')');if(m.hue)arr.push('hue-rotate('+m.hue+'deg)');for(let e of c.lookStack||[]){let r=table.get(e.id);if(!r||e.enabled===false||e.amount===0)continue;let u=(e.amount??1)*strength[r.level-1],f=r.family;
      if(r.type==='grade'){if(f==='print'||f==='slate')arr.push('saturate('+(1-.65*u)+')','contrast('+(1+.13*u)+')');else if(['honey','amber','copper'].includes(f))arr.push('sepia('+(.45*u)+')','saturate('+(1+.16*u)+')');else arr.push('hue-rotate('+({polar:14,dusk:-14,berry:-25,moss:19,pearl:8}[f]*u)+'deg)')}
      else if(f==='bloom'||f==='dream'||f==='defocus')arr.push('blur('+(u*2.5)+'px)');
      else if(f==='noir'||f==='duotone'||f==='bleach')arr.push('saturate('+(1-u)+')','contrast('+(1+.4*u)+')');
      else if(f==='negative')arr.push('invert('+u+')');else if(f==='chroma')arr.push('hue-rotate('+(147*u)+'deg)');
      else if(f==='crisp'||f==='ink')arr.push('contrast('+(1+.3*u)+')');else if(f==='matte')arr.push('contrast('+(1-.27*u)+')','brightness('+(1+.08*u)+')');
    }return arr.join(' ')
  }
  function mask(ctx,c,t,left,top,w,h){
    const r=table.get(c.lookTransition);if(!r||t>=(c.transitionDuration||400))return;let f=r.family,q=(r.level-1)/9,fe=.018+.18*q,s=bound(t/(c.transitionDuration||400),0,1)**(.78+.44*q),threshold=s*(1+2*fe)-1.5*fe;
    const field=(x,y)=>({lr:x,rl:1-x,tb:y,bt:1-y,diag:.58*x+.42*y,iris:Math.hypot(x-.5,y-.5)/.707107,diamond:Math.abs(x-.5)+Math.abs(y-.5),blinds:(x*(3+r.level))%1,fan:(Math.atan2(y-.5,x-.5)+Math.PI)/(2*Math.PI),wave:(x+.10*Math.sin(2*Math.PI*y)+.10)/1.2})[f];
    ctx.beginPath();const n=36;for(let j=0;j<n;j++){let run=-1;for(let i=0;i<=n;i++){let inside=i<n&&field((i+.5)/n,(j+.5)/n)<threshold;if(inside&&run<0)run=i;else if(!inside&&run>=0){ctx.rect(left+w*run/n,top+h*j/n,w*(i-run)/n+.3,h/n+.3);run=-1}}}ctx.clip()
  }
  const styles=mk('style');styles.textContent='.rc-lab{font:14px system-ui;background:#1b1e26;color:#f2f2f4;border:1px solid #5d6270;border-radius:12px;width:min(760px,90vw);max-height:87vh;overflow:auto;padding:20px}.rc-lab::backdrop{background:#06070bba}.rc-lab header,.rc-lab nav{display:flex;align-items:center;gap:8px;justify-content:space-between}.rc-lab nav{justify-content:start;flex-wrap:wrap;margin:14px 0 10px}.rc-lab [aria-pressed=true]{border-color:#f77578;background:#543138}.rc-lab section{display:grid;grid-template-columns:1fr 1fr;gap:14px}.rc-lab section>div,.rc-lab aside{display:flex;flex-direction:column;gap:6px}.rc-lab article{display:flex;flex-wrap:wrap;align-items:center;gap:4px;border-top:1px solid #393d49;padding-top:7px}.rc-lab article>span{flex:1;min-width:92px}.rc-lab input,.rc-lab select,.rc-lab button{background:#2a2d38;color:#eee;border:1px solid #555c69;border-radius:5px;padding:5px}.rc-lab article input[type=range]{width:78%}.rc-lab article input[type=number]{width:76px}.rc-lab .proof{display:block;margin:8px auto;max-height:35vh;max-width:100%}.rc-lab details label{display:grid;grid-template-columns:minmax(80px,1fr) minmax(40px,1fr) 24px;align-items:center;gap:4px;font-size:11px}.rc-lab details label input{width:100%}.rc-pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}.rcscope{display:flex;gap:6px;justify-content:center}.rcscope>div{display:flex;flex-direction:column;align-items:center}.rcscope canvas{width:min(19vw,112px);height:auto}.rc-lab small{color:#bdc3d5}@media(max-width:560px){.rc-lab section{grid-template-columns:1fr}}';document.head.append(styles);
  window.redconLooks={attach,css,motion,mask,parseCube}
})();
