'use strict';
window.ZeroScopes=(host,c,action)=>{
 const d=el('details','scope06'),title=el('summary','',tr('Скопы и баланс белого','Scopes & white balance')),cv=el('canvas'),tools=el('div','zc-actions');
 const src=el('canvas'),g=src.getContext('2d',{willReadFrequently:true}),x=cv.getContext('2d');
 cv.width=320;cv.height=132;src.width=240;src.height=135;cv.style.width='100%';
 let mode='wave',job;
 const drawScope=()=>{
  if(!d.open||!host.isConnected)return;
  g.drawImage($('canvas'),0,0,240,135);const data=g.getImageData(0,0,240,135).data;
  x.fillStyle='#101619';x.fillRect(0,0,320,132);x.fillStyle='#304043';for(let i=0;i<=4;i++)x.fillRect(0,1+32*i,320,1);
  if(mode==='wave'){
   x.fillStyle='#a3ffce35';
   for(let i=0;i<data.length;i+=4)x.fillRect((i/4%240)*4/3,129-(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2])/2,1.5,1.5)
  }else{
   x.globalCompositeOperation='lighter';
   for(let k=0;k<3;k++){const bins=new Uint32Array(256);for(let i=k;i<data.length;i+=4)bins[data[i]]++;
    const peak=Math.log1p(Math.max(...bins));x.fillStyle=['#ff5050a0','#45e999a0','#659fffa0'][k];
    for(let i=0;i<256;i++)x.fillRect(i*1.25,130,1.25,-126*Math.log1p(bins[i])/peak)}
   x.globalCompositeOperation='source-over'
  }
  job=setTimeout(drawScope,140)
 };
 d.ontoggle=()=>{clearTimeout(job);drawScope()};
 const balance=btn(tr('Пипетка','White balance'),()=>{
  stop();const canvas=$('canvas'),abort=new AbortController(),options={signal:abort.signal,capture:true};
  status(tr('Выберите нейтральную точку в кадре · Esc для отмены','Pick a neutral point · Esc to cancel'));
  const cancel=()=>{abort.abort();status('')};
  window.addEventListener('keydown',e=>{if(e.code==='Escape')cancel()},options);
  window.addEventListener('pointerdown',e=>{
   cancel();const v13=ZeroPlayer05.view(),box={left:v13.sr.left+v13.x,top:v13.sr.top+v13.y,width:v13.w,height:v13.h},u=(e.clientX-box.left)/box.width,v=(e.clientY-box.top)/box.height;
   if(u<0||v<0||u>=1||v>=1||C()!==c)return;
   e.preventDefault();e.stopImmediatePropagation();
   const [r,g,b]=canvas.getContext('2d').getImageData(Math.floor(u*canvas.width),Math.floor(v*canvas.height),1,1).data;
   action(c,q=>{q.base.temperature=clamp(Math.round(q.base.temperature+(b-r)/4.59),-50,50);q.base.tint=clamp(Math.round(q.base.tint+(g-(r+b)/2)/2.55),-50,50)})
  },options)
 });
 tools.append(balance,btn(tr('Яркость','Waveform'),()=>mode='wave'),btn('RGB',()=>mode='rgb'));
 d.append(title,tools,cv);host.append(d)
}
