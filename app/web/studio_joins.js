/* RedCon Studio – real adjacent two-shot joins. See licences/gl-transitions/. */
(()=>{'use strict';
const presets=[
['fade','Наплыв','Cross dissolve','Fade','gre','Плавное смешение двух сцен'],['wipeLeft','Шторка вправо','Wipe right','DirectionalWipe','gre','Вторая сцена вытесняет первую слева направо'],['wipeUp','Подъём','Wipe up','DirectionalWipe','gre','Шторка снизу вверх'],['diagonal','Диагональ','Diagonal','DirectionalWipe','gre','Диагональная граница между кадрами'],['circle','Диафрагма','Iris','CircleOpen','gre','Мягкий круг раскрывается из центра'],['angular','Часовая стрелка','Clock sweep','ClockWipe','Fernando Kuteken','Изображение открывается сектором'],['diamond','Ромб','Diamond iris','DiamondWipe','gre','Ромб с мягким краем'],['dots','Горошек','Halftone dots','PolkaDotsCurtain','bobylito','Переход растёт точками из левого нижнего угла'],['curtain','Кулисы','Center curtains','VerticalOpen','martiniti','Мягкий занавес раскрывается от центра'],['slices','Жалюзи','Window slices','WindowSlices','gre','Бегущие вертикальные полосы'],
].map(([id,title,titleEn,source,author,description])=>({id,title,titleEn,source,author,description,license:'MIT',collection:'GL Transitions'}));
const dictionary=new Map(presets.map(v=>[v.id,v])),cap=(v,a,b)=>Math.max(a,Math.min(b,v)),sat=q=>cap(q,0,1),ease=q=>(q=sat(q),q*q*(3-2*q));let picked=null;
function visual(c,assets=A){return !!c&&!c.audioOnly05&&['video','image'].includes(assets.get(c.asset)?.kind)}
function pairs(){let all=[];for(let r of P.tracks){if(r.kind!=='video'||r.locked)continue;let clips=P.clips.filter(c=>c.track===r.id&&visual(c)).sort((a,b)=>a.start-b.start);
for(let i=1;i<clips.length;i++){let l=clips[i-1],n=clips[i],gap=n.start-l.start-l.duration;let existing=n.join&&n.join.leftId===l.id&&dictionary.has(n.join.kind)&&Math.abs(gap+(n.join.overlay08?0:n.join.duration))<=1.001;if(Math.abs(gap)<=1.001||existing)all.push({left:l,right:n,track:r,existing})}}return all}
function pick(l,r){return pairs().find(p=>p.left.id===l&&p.right.id===r)}
function target(){let t=picked&&pick(picked.leftId,picked.rightId);if(!t)return null;return {leftId:t.left.id,rightId:t.right.id,trackId:t.track.id,kind:t.existing?t.right.join.kind:null,curve20:t.existing&&t.right.join.curve20||'balanced',duration:t.existing?t.right.join.duration:1000*(window.ZeroSettings?.values?.transitionSeconds??.4)}}
function refreshPick(t){picked={leftId:t.left.id,rightId:t.right.id,trackId:t.track.id};sel=null;if(typeof tlJoin!=='undefined')tlJoin={...picked};
 window.ZeroSelection?.set([],null);
 $('split').disabled=$('del').disabled=true;
 for(const node of $('tracks').querySelectorAll('.tl-join.selected'))node.classList.remove('selected');
 const active=$('tracks').querySelector('.tl-join[data-right="'+CSS.escape(t.right.id)+'"]');
 active?.classList.add('selected');stop();seek(Math.min(D(),t.right.start+(t.existing&&!t.right.join.overlay08?t.right.join.duration/2:0)));inspector();document.dispatchEvent(new CustomEvent('redcon:join:selected',{detail:target()}))}
window.redconStudioJoin=({leftId,rightId})=>{let t=pick(leftId,rightId);if(!t){status(tr('Нужны две соседние сцены на одной свободной дорожке','Choose a cut between adjacent shots on an unlocked track'));return false}refreshPick(t);return true};
document.addEventListener('redcon:selection',()=>{let old=picked;picked=null;if(old)inspector()});
function maxDuration(t){
 const {left:l,right:r}=t,step=1000/P.fps;
 const room=Math.min(10000,l.duration,r.duration);
 return Math.max(0,Math.floor(room/step+1e-4)*step)
}
function choose(l,r){if(l&&r)return pick(l,r);let selected=target();if(selected)return pick(selected.leftId,selected.rightId);let c=C(),opts=pairs(),near=c?opts.filter(q=>q.left===c||q.right===c):opts;return (near.length?near:opts).sort((a,b)=>Math.abs(a.right.start-pos)-Math.abs(b.right.start-pos))[0]}
function relocate(r,delta){let at=r.start;for(let c of P.clips)if(c.track===r.track&&c.start>=at)c.start=Math.max(0,ZeroTracks.tick(c.start+delta))}
function apply(id,leftId,rightId,durationMs,curve20){if(!dictionary.has(id))return false;let t=choose(leftId,rightId);if(!t){status(tr('Для перехода состыкуйте два клипа на одной видеодорожке','Place two clips edge to edge on one video track'));return false}
let max=maxDuration(t);if(max<2*1000/P.fps-.001){status(tr('Соседние клипы слишком короткие','Shots are too short for a transition'));return false}
const old=t.existing?t.right.join:null,step=1000/P.fps;
const preferred=1000*(window.ZeroSettings?.values?.transitionSeconds??.4);
const defaultMs=old?.duration??Math.min(preferred,Math.min(t.left.duration,t.right.duration)*.25);
const frames=cap(Math.round((Number(durationMs??defaultMs)||defaultMs)/step),2,Math.floor(max/step+1e-4));
const dur=ZeroTracks.tick(frames*step);
change(()=>{
 if(old&&!old.overlay08)relocate(t.right,t.left.start+t.left.duration-t.right.start);
 t.right.join={leftId:t.left.id,kind:id,duration:dur,overlay08:true};
 const curve=curve20??old?.curve20;
 if(['linear','smooth','accel','decel'].includes(curve))t.right.join.curve20=curve;
 picked={leftId:t.left.id,rightId:t.right.id,trackId:t.track.id};sel=null
});
refreshPick(pick(t.left.id,t.right.id));status((Number(durationMs??defaultMs)>max?tr('Ограничено длиной соседних клипов','Limited to available clip handles'):tr('Переход применён','Transition applied'))+' · '+Math.round(dur)+tr(' мс',' ms'));return true}
function remove(){let info=target();if(!info)return false;let t=pick(info.leftId,info.rightId);if(!t?.existing)return false;let j=t.right.join;change(()=>{if(!j.overlay08)relocate(t.right,j.duration+(Number(j.originalGap)||0));delete t.right.join});refreshPick(pick(t.left.id,t.right.id));status(tr('Переход удалён. Стык восстановлен.','Transition removed. Straight cut restored.'));return true}
function eligible(t){
 return !t.right.join&&t.left.enabled!==false&&t.right.enabled!==false&&maxDuration(t)>=2*1000/P.fps-.001
}
function fill(){
 const info=target();if(!info?.kind)return false;
 const opts=pairs().filter(p=>p.track.id===info.trackId&&eligible(p));
 if(!opts.length)return false;
 const step=1000/P.fps,n=Math.max(2,Math.round(info.duration/step));
 change(()=>{
  for(const t of opts){
   const duration=ZeroTracks.tick(Math.min(n*step,maxDuration(t)));
   t.right.join={leftId:t.left.id,kind:info.kind,duration,overlay08:true};
   if(info.curve20!=='balanced')t.right.join.curve20=info.curve20
  }
 });
 refreshPick(pick(info.leftId,info.rightId));
 status(tr('Добавлено переходов на дорожке','Transitions added on this track')+' · '+opts.length);
 return true
}
function panel(root){
 const info=target();if(!info)return false;
 const lane=pairs().filter(t=>t.track.id===info.trackId),index=lane.findIndex(t=>t.right.id===info.rightId);
 const t=lane[index];if(!t)return false;
 return JoinTools20.panel(root,{...t,info,max:maxDuration(t),lane,index,count:lane.filter(eligible).length,fill})
}
function layout(p){
 const incoming=new Map(),outgoing=new Map(),outKind05=new Map(),before=new Map(),after=new Map();
 const lanes=new Set(p.clips.filter(c=>c.join).map(c=>c.track));
 for(const tid of lanes){
  const lane=p.clips.filter(c=>c.track===tid&&visual(c)&&c.enabled!==false).sort((a,b)=>a.start-b.start);
  for(let n=1;n<lane.length;n++){
   const c=lane[n],l=lane[n-1],j=c.join;
   if(!j||!dictionary.has(j.kind)||l.id!==j.leftId||!(j.duration>0)||l.start>=c.start)continue;
   const overlap=l.start+l.duration-c.start;
   if(j.overlay08){
    if(Math.abs(overlap)>1.001)continue;
    const step=1000/p.fps,frames=Math.min(Math.round(j.duration/step),Math.floor(Math.min(l.duration,c.duration,10000)/step+1e-4));
    if(frames<2)continue;
    const pre=Math.floor(frames/2)*step,post=frames*step-pre;
    const edge={kind:j.kind,duration:frames*step,pre,post,cut:c.start,curve20:j.curve20};
    before.set(c.id,edge);after.set(l.id,edge);
   }else if(j.duration<=Math.min(l.duration,c.duration,10000)&&Math.abs(overlap-j.duration)<=1.001){
    incoming.set(c.id,j);outgoing.set(l.id,j.duration);outKind05.set(l.id,j.kind)
   }
  }
 }
 return {incoming,outgoing,outKind05,before,after}
}
function gain(c,ms,layout){let k=c.id,j=layout?.incoming.get(k),d=layout?.outgoing.get(k);return (j?Math.sin(sat(ms/j.duration)*Math.PI/2):1)*(d?Math.sin(sat((c.duration-ms)/d)*Math.PI/2):1)}
const masks=new Map();function bits(id,w,h){let key=id+':'+w+':'+h;if(masks.has(key))return masks.get(key);let c=document.createElement('canvas');c.width=w;c.height=h;let ctx=c.getContext('2d'),image=ctx.createImageData(w,h),field=new Float32Array(w*h),extra=new Float32Array(w*h);
for(let i=0;i<field.length;i++){let x=(i%w+.5)/w,y=(Math.floor(i/w)+.5)/h,uvy=1-y;switch(id){case'circle':field[i]=Math.hypot(x-.5,y-.5)*Math.SQRT2;break;case'diamond':field[i]=2*(Math.abs(x-.5)*w+Math.abs(y-.5)*h)/(w+h);break;case'angular':field[i]=((Math.atan2(.5-y,x-.5)+1.5*Math.PI)/(2*Math.PI)+1)%1;break;case'dots':field[i]=Math.hypot(x*12%1-.5,uvy*12%1-.5)*Math.hypot(x,uvy);break;case'curtain':field[i]=Math.abs(x-.5);break;case'slices':field[i]=x;extra[i]=10*x%1;break;default:field[i]=x}image.data[i*4]=image.data[i*4+1]=image.data[i*4+2]=255}
let z={c,ctx,image,field,extra};if(masks.size>24)masks.clear();masks.set(key,z);return z}
// Half linear, half smoothstep to soften the endpoints without a fast mid-cut.
function phase12(p,curve){
 p=sat(p);
 if(curve==='linear')return p;
 if(curve==='smooth')return p*p*(3-2*p);
 if(curve==='accel')return p*p;
 if(curve==='decel')return p*(2-p);
 return p*(.5+p*(1.5-p))
}
const buffers=new Map();function paint(ctx,src,xx,yy,w,h,kind,p,curve){if(kind?.startsWith('zj-')&&window.ZeroFX05)return ZeroFX05.paint(ctx,src,xx,yy,w,h,kind,p,curve);p=phase12(p,curve);if(kind?.startsWith('p04-')&&window.RedconPacks04?.paintJoin)return window.RedconPacks04.paintJoin(ctx,src,xx,yy,w,h,kind,p);if(!kind||p>=1){ctx.drawImage(src,xx,yy,w,h);return}if(p<=0)return;ctx.save();
if(kind==='fade'){ctx.globalAlpha*=p;ctx.drawImage(src,xx,yy,w,h)}
else if(['wipeLeft','wipeUp','diagonal'].includes(kind)){ctx.beginPath();if(kind==='wipeLeft')ctx.rect(xx,yy,w*p,h);else if(kind==='wipeUp')ctx.rect(xx,yy+h*(1-p),w,h*p);else{ctx.moveTo(xx,yy);ctx.lineTo(xx+2*p*w,yy);ctx.lineTo(xx,yy+2*p*h);ctx.closePath()}ctx.clip();ctx.drawImage(src,xx,yy,w,h)}
else if(!window.ZeroRaster20?.mask(ctx,src,xx,yy,w,h,'join-'+kind,p)){let k=zeroRasterScale(w,h),ww=Math.max(1,Math.round(w*k)),hh=Math.max(1,Math.round(h*k)),key=ww+'x'+hh;let buf=buffers.get(key);if(!buf){buf=document.createElement('canvas');buf.width=ww;buf.height=hh;if(buffers.size>12)buffers.clear();buffers.set(key,buf)}let bc=buf.getContext('2d');bc.clearRect(0,0,ww,hh);bc.drawImage(src,0,0,ww,hh);let mk=Math.min(1,Math.sqrt(2073600/(ww*hh))),m=bits(kind,Math.max(1,Math.round(ww*mk)),Math.max(1,Math.round(hh*mk)));
for(let i=0;i<m.field.length;i++){let v=m.field[i],a=kind==='circle'?ease((p*1.10-v)/.10):kind==='diamond'?ease((p*1.03-v)/.03):kind==='curtain'?ease((2*p-v/Math.max(.000001,p))/.5):kind==='slices'?Number(m.extra[i]>=ease((v-p*1.5+.5)/.5)):Number(v<=p);m.image.data[i*4+3]=Math.round(a*255)}m.ctx.putImageData(m.image,0,0);bc.globalCompositeOperation='destination-in';bc.drawImage(m.c,0,0,ww,hh);bc.globalCompositeOperation='source-over';ctx.drawImage(buf,xx,yy,w,h)}ctx.restore()}
function preview(ctx,from,to,ratio,presetId,w=ctx.canvas.width,h=ctx.canvas.height,curve){ctx.drawImage(from,0,0,w,h);paint(ctx,to,0,0,w,h,presetId,sat(ratio),curve)}
document.addEventListener('dragover',e=>{let target=e.target.closest?.('.tl-join');if(target&&Array.from(e.dataTransfer.types).includes('application/redcon-join')){e.preventDefault();e.dataTransfer.dropEffect='copy'}},true);
document.addEventListener('drop',e=>{let j=e.target.closest?.('.tl-join'),id=e.dataTransfer.getData('application/redcon-join');if(j&&id){e.preventDefault();e.stopPropagation();apply(id,j.dataset.left,j.dataset.right)}},true);
function playFrom11(time,force=false){
 const info=target();if(!info?.kind)return null;
 const cut=pick(info.leftId,info.rightId);
 const j=cut?.right.join;if(!j)return null;
 const center=cut.right.start+(j.overlay08?0:j.duration/2);
 if(!force&&Math.abs(time-center)>.6)return null;
 return Math.max(cut.left.start,center-j.duration/2-420)
}
function batch15(rows,tid,at){
 const reveal=rows[0].kind==='reveal',target=choose(),id=tid||target?.track.id||C()?.track;
 const opts=reveal?P.clips.filter(c=>c.track===id&&visual(c)&&!T(id)?.locked&&c.start+c.duration>at).sort((a,b)=>a.start-b.start):
  pairs().filter(p=>p.track.id===id&&p.right.start>=(tid?at:target.right.start)-1);
 if(opts.length<rows.length||!reveal&&rows.some(({id},i)=>!dictionary.has(id)||maxDuration(opts[i])<2*1000/P.fps-.001)){
  status(tr('Недостаточно подходящих клипов или стыков на дорожке','Not enough eligible clips or cuts on the track'));return false
 }
 change(()=>rows.forEach(({id},i)=>{
  const t=opts[i];if(reveal){t.lookTransition=id;t.transition='';t.transitionDuration??=500;return}
  if(t.existing&&!t.right.join.overlay08)relocate(t.right,t.left.start+t.left.duration-t.right.start);
  const step=1000/P.fps,ms=Math.min(maxDuration(t),1000*(window.ZeroSettings?.values?.transitionSeconds??.4),Math.min(t.left.duration,t.right.duration)*.25);
  t.right.join={leftId:t.left.id,kind:id,duration:ZeroTracks.tick(Math.max(2,Math.round(ms/step))*step),overlay08:true}
 }));
 if(!reveal)refreshPick(opts[0]);return true
}
window.RedconStudioJoins={batch15,phase12,playFrom11,available(leftId,rightId){let t=choose(leftId,rightId);if(!t)return tr('Нужны соседние видеоклипы на незаблокированной дорожке','Place adjacent clips on an unlocked video track');return maxDuration(t)>=2*1000/P.fps-.001||tr('Недостаточно кадров в соседних клипах','Adjacent clips are too short')},register(rs){for(const r of rs)if(!dictionary.has(r.id)){dictionary.set(r.id,r);presets.push(r)}},presets,apply,remove,panel,target,layout,gain,paint,preview};
})();
