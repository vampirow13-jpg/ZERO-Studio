const canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false,colorSpace:'srgb'}),fxcss={warm:'sepia(.20) saturate(1.18)',cool:'hue-rotate(9deg) saturate(.86)',mono:'grayscale(1)',sepia:'sepia(.75)',vivid:'saturate(1.5) contrast(1.08)'};
function keypos(c,t){let ks=c.keys||[];if(!ks.length)return {x:c.x||0,y:c.y||0};let a=ks[0],b=ks.at(-1);if(t<=a.t)return {x:a.x??c.x??0,y:a.y??c.y??0};if(t>=b.t)return {x:b.x??c.x??0,y:b.y??c.y??0};for(let k=1;k<ks.length;k++)if(t<=ks[k].t){a=ks[k-1];b=ks[k];break}let f=clamp((t-a.t)/(b.t-a.t||1),0,1);return {x:(a.x||0)+((b.x||0)-(a.x||0))*f,y:(a.y||0)+((b.y||0)-(a.y||0))*f}}
function seek(t){window.JoinTools20?.cancel();waitSince11=null;pos=clamp(+t||0,0,D());window.RedconMotion04?.sync();window.ZeroVisualKeys?.sync(true);if(playing){startP=pos;startT=performance.now()}updateClock();draw()}
function playIcon(on){window.ZeroAudio14?.clock();let b=$('play');b.innerHTML=on?'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4v12m6-12v12"/></svg>':'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4l10 6-10 6z" fill="currentColor"/></svg>';b.setAttribute('aria-label',on?tr('Пауза','Pause'):tr('Воспроизвести','Play'))}let transportToken05=0;function stop(){window.JoinTools20?.cancel();++transportToken05;window.ZeroPlayer05?.stopped();window.ZeroDSP?.stop();playing=false;for(let {m} of players.values())m.pause?.();playIcon(false)}
function play(){if(playing){stop();return}if(D()<=0)return;window.RedconWork04?.stopPeek();waitSince11=null;const preRoll=window.RedconStudioJoins?.playFrom11?.(pos);if(preRoll!=null&&(window.ZeroPlayer05?.rate||1)===1)pos=preRoll;window.ZeroDSP?.start();window.RedconAudio04?.stopPreview?.();window.rcStudio?.stopAudition?.();if((window.ZeroPlayer05?.rate||1)>0&&pos>=D()-1)pos=0;else if((window.ZeroPlayer05?.rate||1)<0&&pos<=0)pos=D();tlPreparePlay20(pos);startP=pos;startT=performance.now();playing=true;playIcon(true);
 const token=++transportToken05;
 // Start the ruler on the first decoded media clock. A cold decoder can take
 // several frames to start. Never hold up a text-only project or a seek.
 if((window.ZeroPlayer05?.rate||1)!==1)return loop(token);
 const launchStamp20=startT;
 function firstFrame20(){
  if(!playing||token!==transportToken05)return;
  if(startT!==launchStamp20)return loop(token);
  // A cold file may need a few paints to become seekable. Do not let an
  // expensive first texture upload or a pending title consume timeline time.
  const ready=draw()!==false,stamp=performance.now();
  if(!ready&&stamp-launchStamp20<1200)return requestAnimationFrame(firstFrame20);
  startT=stamp;
  const anchor=[...players.values()].find(({m})=>m.paused===false&&!m.ended&&!m.seeking&&m.readyState>=2)?.m;
  if(!anchor)return loop(token);
  const initial=anchor.currentTime;
  function begin(){
   if(!playing||token!==transportToken05)return;
   if(startT===stamp&&!anchor.paused&&!anchor.seeking){
    const elapsed=(anchor.currentTime-initial)*1000/anchor.playbackRate,now=performance.now();
    if(elapsed<1&&now-stamp<220)return requestAnimationFrame(begin);
    if(elapsed>=0&&elapsed<250)startT=Math.max(stamp,now-elapsed)
   }
   loop(token)
  }
  requestAnimationFrame(begin)
 }
 firstFrame20()
}
let freshVideo09=false;
let waitSince11=null;
function loop(g,lastFrame=-1){
 if(!playing||g!==transportToken05)return;
 const rate=window.ZeroPlayer05?.rate||1,now=performance.now(),end=D();
 let next=clamp(startP+(now-startT)*rate,0,end);
 if(rate===1&&waitSince11!==null&&now-waitSince11<1200){next=pos;startT=now-(pos-startP)}
 if(rate===1&&next-pos>100){
  // Recover the start of an unpainted transition after a long UI stall.
  const joins=RedconStudioJoins.layout(P);
  for(const j of joins.before.values()){
   if(pos<j.cut+j.post&&next>j.cut-j.pre){
    const resume=Math.max(pos+1000/P.fps,j.cut-j.pre);
    if(resume<next){startT+=next-resume;next=resume}
   }
  }
 }
 if(window.JoinTools20?.boundary(next,rate))return;
 pos=next;
 const frame=Math.floor(pos*P.fps/1000);let painted=frame;
 if(pos<end&&(frame!==lastFrame||freshVideo09)){
  freshVideo09=false;
  if(draw()===false){
   painted=-1;
   if(waitSince11===null)waitSince11=now;
   if(now-waitSince11>=1200)waitSince11=null;
  }else waitSince11=null;
  updateClock();window.ZeroVisualKeys?.sync()
 }
 if(rate>0?pos>=end:pos<=0){
  stop();draw();updateClock();return
 }
 requestAnimationFrame(()=>loop(g,painted))
}
let queued=false;function requestPaint(){if(!playing&&!queued){queued=true;requestAnimationFrame(()=>{queued=false;draw()})}}
function media(c,a,asPicture=false){let o=players.get(c.id);if(o)o.last07=performance.now();if(o&&o.id===a.id&&!!o.asPicture===asPicture)return o.m;if(o)releaseMedia07(c.id,o.m);let m=a.kind==='image'?new Image():document.createElement(!asPicture&&(c.audioOnly05||a.kind==='audio')?'audio':'video');if(a.kind==='image'){m.onload=requestPaint}else{m.preload='auto';m.playsInline=true;m.onloadeddata=m.onseeked=requestPaint;
 if(m.requestVideoFrameCallback){
  const present=(_,meta)=>{
   m._shown09=meta.mediaTime;
   if(playing&&!m.paused&&m._seam09){
    if(!m._join20)freshVideo09=true;
    const end=m._end09;
    // Keep only the last in-range picture. Chromium may present a frame
    // beyond a cut just before the timeline advances to the next clip.
    if(meta.mediaTime<end-.0001&&meta.mediaTime>end-.19&&m.readyState>=2&&!m.seeking){
     const still=m._last09??=document.createElement('canvas');
     if(still.width!==m.videoWidth||still.height!==m.videoHeight){still.width=m.videoWidth;still.height=m.videoHeight}
     still.getContext('2d').drawImage(m,0,0);still._limit09=end;
    }
   }
   m._frame09=m.requestVideoFrameCallback(present)
  };
  m._frame09=m.requestVideoFrameCallback(present)
 }}let proxy=!!a.proxy06&&window.ZeroSettings?.values?.autoProxy!==false&&P.proxy05!=='never',reported=false;m.onerror=()=>{if(!m.getAttribute('src'))return;if(!proxy&&window.ZeroSettings?.values?.autoProxy!==false&&P.proxy05!=='never'){proxy=true;m.src='/api/studio/play/'+encodeURIComponent(a.id)}else if(!reported){reported=true;status(tr('Не удалось воспроизвести источник: ','Could not preview source: ')+a.name)}};m.src=(proxy?'/api/studio/play/':'/media/')+encodeURIComponent(a.id);players.set(c.id,{id:a.id,m,asPicture,last07:performance.now()});return m}
const surface11=document.createElement('canvas'),paint11=surface11.getContext('2d',{alpha:false,colorSpace:'srgb'});
function draw(){
 let p=P;
 try{
  if(window.ZeroNest)P=ZeroNest.flat(P);
  window.ZeroText05?.start16();
  if(drawFrame05(surface11,paint11)===false||window.ZeroText05?.defer16())return false;
  if(canvas.width!==surface11.width)canvas.width=surface11.width;
  if(canvas.height!==surface11.height)canvas.height=surface11.height;
  ctx.drawImage(surface11,0,0);
  window.ZeroPlayer05?.endFrame();
  return true
 }finally{P=p}
}
function releaseMedia07(id,m){
 if(m._frame09!=null)m.cancelVideoFrameCallback(m._frame09);
 m._last09=null;m.onloadeddata=m.onseeked=m.onerror=m.onload=null;
 m.pause?.();window.ZeroDSP?.release07(m);m.removeAttribute('src');m.load?.();players.delete(id)
}
function prune07(t,layout){
 if(players.size<=(playing?5:3))return;
 const hot=new Set();
 for(const c of P.clips)if(c.start<=t+(playing?1100:0)+(layout?.before.get(c.id)?.pre||0)&&c.start+c.duration+(layout?.after.get(c.id)?.post||0)>t)hot.add(c.id);
 const parked=[...players].filter(([id])=>!hot.has(id)).sort((a,b)=>b[1].last07-a[1].last07);
 // Do not flush old decoder surfaces on the frame that opens a new
 // source. Limit parking even when many video layers are changed at once.
 for(const [i,[id,o]] of parked.slice(playing?2:1).entries()){
  if(!playing||i>2){releaseMedia07(id,o.m);continue}
  if(o.expire20)continue;
  const seen=o.last07;o.expire20=true;
  setTimeout(()=>requestIdleCallback(()=>{
   o.expire20=false;
   if(players.get(id)===o&&o.last07===seen&&o.m.paused!==false)releaseMedia07(id,o.m)
  },{timeout:65}),70+i*34)
 }

}
// A straight split has two timeline owners but one continuous source clock.
// Reuse the live decoder only across a verified, frame-contiguous boundary.
function continuous09(c,view,a,t,layout){
 if(!playing||c.join||c.sequenceId||t>c.start+170||layout?.before.has(c.id))return false;
 const current=players.get(c.id);
 if(current&&!current.m.paused)return false;
 for(const [id,o] of players){
  if(id===c.id||o.id!==a.id||o.asPicture||o.m.paused||o.m.seeking||o.m.readyState<2)continue;
  const prev=o.clip09;
  if(!prev||prev.track!==c.track||!!prev.audioOnly05!==!!c.audioOnly05||layout?.after.has(id))continue;
  if(Math.abs(prev.start+prev.duration-c.start)>.51)continue;
  const speed=Number(prev.speed)||1;
  if(speed!==(Number(view.speed)||1)||Math.abs((prev.in||0)+prev.duration*speed-(view.in||0))>.51)continue;
  if(t<c.start)return true;
  if(Math.abs(o.m.currentTime*1000-(view.in||0)-(t-c.start)*speed)>110)continue;
  if(current)releaseMedia07(c.id,current.m);
  players.delete(id);players.set(c.id,o);o.clip09=view;o.m._last09=null;
  window.ZeroDSP?.transfer09(o.m,c.id,t-c.start);
  return false
 }
 return false
}
// Hand the decoder at the cut to the right part. Splitting does not change
// the current source frame, even when picture and sound have separate edits.
function splitDecoder13(c,r,at){
 const o=players.get(c.id);
 if(!o||o.id!==r.asset||o.asPicture||players.has(r.id)||Math.abs(pos-at)>1000/P.fps)return;
 if(!['VIDEO','AUDIO'].includes(o.m.tagName))return;
 players.delete(c.id);players.set(r.id,o);o.clip09=r;o.m._last09=null;
 window.ZeroDSP?.transfer09(o.m,r.id,0)
}
// Recycle a parked video decoder when a later shot uses the same media.
// The source stays connected. Drop the archived tail and reset the DSP
// clock before seeking. Never borrow either player that owns a live cut.
function reuseVideo20(view,a,t,layout){
 if(!playing||players.has(view.id)||a.kind!=='video')return;
 for(const [key,o] of players){
  const prev=o.clip09,m=o.m;
  if(!prev||o.id!==a.id||o.asPicture||m.tagName!=='VIDEO'||!m.paused||m.seeking||m.readyState<2||m.error)continue;
  if(prev.start+prev.duration+(layout?.after.get(key)?.post||0)>t-75)continue;
  players.delete(key);players.set(view.id,o);
  o.clip09=view;o.last07=performance.now();
  m._last09=null;m._seam09=m._join20=false;m._shown09=-1;m._end09=0;
  window.ZeroDSP?.transfer09(m,view.id,0,true);
  return
 }
}
// After the playhead settles, prepare at most two incoming shots on
// nearby cuts. Do not open a decoder for each stop while scrubbing.
let cueTimer20=0,lastCue20=null;
function cueNext20(t,layout){
 if(playing||window.ZeroPlayer05?.scrubbing||document.hidden)return;
 const here=pos,assetMap=A,project=P;
 if(lastCue20?.at===here&&lastCue20.assets===assetMap&&lastCue20.token===transportToken05)return;
 clearTimeout(cueTimer20);
 const ticket=lastCue20={at:here,assets:assetMap,token:transportToken05};
 cueTimer20=setTimeout(()=>{
  if(playing||ticket!==lastCue20||ticket.token!==transportToken05||pos!==here||P!==project||A!==assetMap||document.hidden)return;
  const near=[];
  for(const c of project.clips){
   if(c.audioOnly05||c.enabled===false||!c.asset||c.sequenceId||!c.join)continue;
   const inTime=c.start-(layout?.before.get(c.id)?.pre||0);
   if(inTime<=t||inTime>t+1800||T(c.track)?.hidden||!layout?.before.has(c.id)&&!layout?.incoming.has(c.id))continue;
   const view=window.ZeroSpeed?.projected(c)||c,a=assetMap.get(view.asset);
   if(a?.kind==='video')near.push({view,a,inTime})
  }
  for(const {view,a} of near.sort((a,b)=>a.inTime-b.inTime).slice(0,2)){
   const m=media(view,a);players.get(view.id).clip09=view;
   const target=Math.max(0,(view.in||0)/1000);
   if(m.paused&&!m.seeking&&Math.abs(m.currentTime-target)>.001)try{m.currentTime=target}catch{}
  }
 },165)
}
function prime06(t,layout){
 if(!playing)cueNext20(t,layout);
 prune07(t,layout);
 let wait=false;
 for(const c of P.clips){
  const pre=layout?.before.get(c.id)?.pre||0,post=layout?.after.get(c.id)?.post||0;
  if((c.join||c.fx05?.length||c.color05||c.color04||c.studioFX?.length||c.packFX04?.length)&&c.enabled!==false&&c.start-pre<=t+1950&&c.start+c.duration>t&&!T(c.track)?.hidden)window.ZeroRaster20?.prepare(c);
  if(c.start-pre>t+(playing?1050:0)||c.start+c.duration+post<=t||c.enabled===false||c.audioOnly05||c.sequenceId||!c.asset||T(c.track)?.hidden)continue;
  const view=window.ZeroSpeed?.projected(c)||c,a=A.get(view.asset);
  if(!a||!['video','image'].includes(a.kind))continue;
  const active=c.start-pre<=t;
  if(a.kind==='image'){
   const img=media(view,a);
   if(active&&!img.complete)wait=true;
   continue
  }
  if(continuous09(c,view,a,t,layout))continue;
  if(!active)reuseVideo20(view,a,t,layout);
  const v=media(view,a);players.get(view.id).clip09=view;
  if(v.error)continue;
  const past=t>=c.start+c.duration,leading=t<c.start;
  if((leading||past)&&!v.paused)v.pause();
  // A held tail already has a decoded in-range frame. Don't seek the
  // outgoing player back while the incoming one is trying to start.
  const limit=((view.in||0)+view.duration*(Number(view.speed)||1))/1000;
  if(playing&&past&&v._last09?._limit09===limit)continue;
  const at=past?Math.max(0,c.duration-1000/P.fps):Math.max(0,t-c.start);
  const want=Math.max(0,((view.in||0)+at*(Number(view.speed)||1))/1000);
  const target=Math.min(want,Number.isFinite(v.duration)?Math.max(0,v.duration-.001):want);
  const running=playing&&!leading&&!past&&(window.ZeroPlayer05?.rate||1)>0;
  const tolerance=running?(v.paused ? .065 : .16):Math.min(.014,.45/P.fps);
  if(v.readyState>=1&&!v.seeking&&Math.abs(v.currentTime-target)>tolerance){
   try{v.currentTime=target}catch{}
  }
  if(active&&(v.seeking||v.readyState<2))wait=true
 }
 return wait
}
function drawFrame05(canvas,ctx){
 const joinLayout=window.RedconStudioJoins?.layout(P);
 // Keep the last complete composition until every active decoder can supply
 // its frame. Retry on the next paint even if the playhead has not advanced.
 const end=D();
 const t=Math.min(pos+.005,Math.max(0,end-(playing?.001:Math.min(end/2,500/P.fps))));
 if(prime06(t,joinLayout))return false;
 let w=window.ZeroPlayer05?.width()||Math.min(P.width,960),h=Math.max(1,Math.round(w*P.height/P.width)),zrate=window.ZeroPlayer05?.rate||1,rolling=(playing&&zrate>0)||!!window.ZeroPlayer05?.scrubbing;window.ZeroPlayer05?.beginFrame();if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.fillStyle=P.background||'#151820';ctx.fillRect(0,0,w,h);let used=new Set();
let warm16=0;for(const title of P.clips){
 if(title.kind!=='text'||!title.text05||title.enabled===false||title.start<=t||title.start>t+420||T(title.track)?.hidden)continue;
 window.ZeroText05?.paint(null,title,title,w,h,0);if(++warm16>=3)break
}
for(let r of P.tracks){for(let c of P.clips.filter(c=>c.enabled!==false&&c.track===r.id&&c.start-(joinLayout?.before.get(c.id)?.pre||0)<=t&&t<c.start+c.duration+(joinLayout?.after.get(c.id)?.post||0)).sort((a,b)=>a.start-b.start)){if(c.kind==='effect'){if(c.weather17){ZeroDSP.weather(c,r,t-c.start+(c.in||0),used,zrate);if(!r.hidden)Studio17.drawWeather(ctx,c.weather17,t-c.start+(c.in||0),w,h);continue}if(!r.hidden)ctx.drawImage(ZeroShelf.processFrame(canvas,c,w,h),0,0);continue}c=window.RedconWork04?.previewClip(c)||c;c=window.ZeroSpeed?.projected(c)||c;const wall=t-c.start,hold=wall<0||wall>=c.duration;
let localT=hold?(wall<0?0:Math.max(0,c.duration-1000/P.fps)):wall,a=A.get(c.asset),p=keypos(c,localT);let mo=window.redconLooks?.motion(c,localT);if(mo){p.x+=mo.x||0;p.y+=mo.y||0}if(c.kind==='text'&&c.text05&&window.ZeroText05){if(!r.hidden)ZeroText05.paint(ctx,c,p,w,h,localT);continue}if(c.kind==='text'){if(!r.hidden){ctx.save();ctx.font='600 '+Math.max(7,(c.fontSize||64)*h/P.height)+'px '+(c.fontFamily?'RC-'+c.fontFamily:'sans-serif');ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=c.color||'#ffffff';ctx.shadowColor='#0009';ctx.shadowBlur=4;ctx.fillText(c.text||'',w*(.5+p.x),h*(.5+p.y));window.ZeroPlayer05?.geometry(c,{x:.5+p.x,y:.5+p.y,w:Math.max(18,ctx.measureText(c.text||' ').width)/w,h:(c.fontSize||64)*1.25/P.height,angle:0});ctx.restore()}continue}if(!a||a.kind!=='audio'&&r.hidden&&!a.hasAudio||a.kind==='audio'&&r.muted)continue;if(c.audioOnly05||a.kind==='audio'){
 if(r.muted||c.muted||c.detach05)continue;
 continuous09(c,c,a,t,joinLayout)
}
let sound=c,bus=r,m=media(c,a);used.add(sound.id);players.get(c.id).clip09=c;
if(m.tagName!=='IMG'){let running=rolling&&!hold;// A second video callback within one composition frame should not
// re-render both sides of a transition or repeat its effects.
const incoming20=joinLayout?.before.get(c.id),outgoing20=joinLayout?.after.get(c.id);
m._join20=!!((incoming20&&t<incoming20.cut+incoming20.post)||(outgoing20&&t>=outgoing20.cut-outgoing20.pre)||localT<(joinLayout?.incoming.get(c.id)?.duration||0)||c.duration-localT<=(joinLayout?.outgoing.get(c.id)||0));
m._seam09=localT<350||c.duration-localT<350||Math.abs(t-startP)<350;let rate=clamp(Number(c.speed)||1,.1,100),target=Math.max(0,((c.in||0)+localT*rate)/1000);m._end09=((c.in||0)+c.duration*rate)/1000;let transportRate=clamp(rate*(playing?Math.max(1,zrate):1),.125,16);if(m.playbackRate!==transportRate)try{m.playbackRate=transportRate}catch{}m.preservesPitch=sound.preservePitch!==false;if((c.audioOnly05||a.kind==='audio'||r.hidden)&&m.readyState>=1&&!m.seeking&&Math.abs(m.currentTime-target)>(running&&playing&&zrate>0?.16:Math.min(.014,.45/P.fps)))try{m.currentTime=Math.min(target,Number.isFinite(m.duration)?Math.max(0,m.duration-.001):target)}catch{}m.muted=!!sound.detach05||!!sound.muted||!!bus.muted||a.kind==='video'&&!a.hasAudio;let gain=Math.pow(10,(sound.volume||0)/20);if(sound.fadeIn)gain*=clamp(localT/sound.fadeIn,0,1);if(sound.fadeOut)gain*=clamp((sound.duration-localT)/sound.fadeOut,0,1);gain*=window.RedconStudioJoins?.gain(sound,localT,joinLayout)??1;m.volume=clamp(gain,0,1);window.ZeroDSP?.route(m,sound,bus,a,localT,joinLayout,running);if(running&&m.paused)m.play().catch(()=>{});if(!running&&!m.paused)m.pause()}
if(c.audioOnly05||a.kind==='audio'||r.hidden)continue;
if(m._last09&&m._last09._limit09===m._end09&&(m._shown09>=m._end09-.0001||m.currentTime>=m._end09-.0001||hold&&wall>=c.duration)&&localT>=c.duration-300)m=m._last09;
if(a.sticker05&&window.ZeroText05){m=ZeroText05.sticker(a,(c.in||0)+localT);if(!m)continue}c=window.ZeroVisualKeys?.project(c,localT)||c;let keyed=window.RedconMotion04?.source(m,c)||m,transformed=window.RedconStudioTransform?.source(keyed,c)||keyed,iw=transformed.videoWidth||transformed.naturalWidth||transformed.width,ih=transformed.videoHeight||transformed.naturalHeight||transformed.height;if(!iw||!ih||m.readyState!==undefined&&m.readyState<2){if(!m.error&&m.complete!==true)return false;continue}let anim=window.RedconMotion04?.at(c,localT)||{scale:1,angle:0,opacity:1,x:0,y:0};p.x+=anim.x;p.y+=anim.y;let xf=window.ZeroTransform?.shape(c)||{scaleX:c.scale??1,scaleY:c.scale??1,angle:0,anchorX:.5,anchorY:.5,blend:'normal'},fit=Math.min(w/iw,h/ih)*anim.scale,ww=iw*fit*xf.scaleX,hh=ih*fit*xf.scaleY,xx=w*(.5+p.x)-ww/2,yy=h*(.5+p.y)-hh/2,theta=(anim.angle+xf.angle)*Math.PI/180,ax=(xf.anchorX-.5)*ww,ay=(xf.anchorY-.5)*hh;window.ZeroPlayer05?.geometry(c,{x:(xx+ww/2+ax-ax*Math.cos(theta)+ay*Math.sin(theta))/w,y:(yy+hh/2+ay-ax*Math.sin(theta)-ay*Math.cos(theta))/h,w:ww/w,h:hh/h,angle:anim.angle+xf.angle});window.ZeroTransform?.backing(ctx,c,m,w,h);ctx.save();if(theta){ctx.translate(xx+ww/2+ax,yy+hh/2+ay);ctx.rotate(theta);ctx.translate(-xx-ww/2-ax,-yy-hh/2-ay)}if(xf.blend!=='normal')ctx.globalCompositeOperation=ZeroTransform.blend(xf.blend);ctx.globalAlpha=clamp(anim.opacity*(c.opacity??1)*(c.transition==='fade'?clamp(localT/(c.transitionDuration||350),0,1):1),0,1);ctx.filter=[fxcss[c.filter],window.redconLooks?.css(c),c.effect==='blur'?'blur(2px)':c.effect==='sharpen'?'contrast(1.08)':''].filter(Boolean).join(' ')||'none';window.redconLooks?.mask(ctx,c,localT,xx,yy,ww,hh);{let source=window.RedconStudioFX?.frame(transformed,c,Math.round(ww),Math.round(hh))||transformed,j=joinLayout?.incoming.get(c.id);source=window.RedconColor04?.frame(source,c,Math.round(ww),Math.round(hh))||source;source=window.ZeroTransform?.maskFrame(source,c)||source;if(window.ZeroFX05&&joinLayout?.outKind05?.get(c.id)?.startsWith('zj-'))source=ZeroFX05.leaving(source,ww,hh,joinLayout.outKind05.get(c.id),1-(c.duration-localT)/joinLayout.outgoing.get(c.id));const entry=joinLayout?.before.get(c.id),exit=joinLayout?.after.get(c.id);
if(exit?.kind.startsWith('zj-')&&t>=exit.cut-exit.pre)source=ZeroFX05.leaving(source,ww,hh,exit.kind,(t-exit.cut+exit.pre)/exit.duration,exit.curve20);
if(entry&&t<entry.cut+entry.post)window.RedconStudioJoins.paint(ctx,source,xx,yy,ww,hh,entry.kind,(t-entry.cut+entry.pre)/entry.duration,entry.curve20);
else if(j)window.RedconStudioJoins.paint(ctx,source,xx,yy,ww,hh,j.kind,localT/j.duration);else ctx.drawImage(source,xx,yy,ww,hh)};if(c.effect==='vignette'){let grad=ctx.createRadialGradient(xx+ww/2,yy+hh/2,Math.min(ww,hh)/4,xx+ww/2,yy+hh/2,Math.max(ww,hh)/1.8);grad.addColorStop(0,'transparent');grad.addColorStop(1,'rgba(0,0,0,.7)');ctx.fillStyle=grad;ctx.fillRect(xx,yy,ww,hh)}ctx.restore()}}
window.ZeroDSP?.endFrame(used);for(let [id,{m}] of players){if(!used.has(id)){m.pause?.();if(!P.clips.some(c=>c.id===id)){releaseMedia07(id,m)}}}let ahead16=0;
for(let cap of P.captions){
 if(t<cap.start&&cap.start-t<540&&ahead16<3){ahead16++;window.Design15?.paint(null,cap,cap.start,w,h)}
 if(cap.start<=t&&t<cap.end){if(window.Design15?.paint(ctx,cap,t,w,h))continue;ctx.save();let st=cap.style05||{},size=Math.max(8,h*clamp(Number(st.size)||4.3,1,15)/100),x=w*clamp(st.x??50,0,100)/100,y0=h*clamp(st.y??90,0,100)/100;ctx.font=size+'px "Liberation Sans",Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';let lines=String(cap.text).split('\n'),lh=size*1.26;lines.forEach((s,i)=>{let y=y0+(i-lines.length+1)*lh,sw=ctx.measureText(s).width+8;if(st.boxed!==false){ctx.fillStyle=/^#[0-9a-f]{6}$/i.test(st.box)?st.box+'bf':'#000000bf';ctx.fillRect(x-sw/2,y-size*.5-4,sw,size+8)}ctx.fillStyle=st.color||'#ffffff';ctx.fillText(s,x,y)});ctx.restore()}}}
