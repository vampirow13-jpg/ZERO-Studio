/* Non-destructive crop, flip & rotate. Percentages are source-relative.
 * The original file never changes; transformed preview is capped at 1280px. */
(() => {
const clamp=(n,l,h)=>Math.min(h,Math.max(l,n)), finite=(v,min,max)=>Number.isFinite(+v)?clamp(+v,min,max):0;
function norm(c){
 const v=c?.studioTransform||{},q=v.crop||{},left=finite(q.left,0,98),top=finite(q.top,0,98);
 const rotate=((finite(v.rotate,-36000,36000)+180)%360+360)%360-180;
 return {interiorAngle:finite(v.interiorAngle||0,-180,180),rotate,flipX:v.flipX===true,flipY:v.flipY===true,crop:{left,top,right:finite(q.right,0,98-left),bottom:finite(q.bottom,0,98-top)}}}
const buffers=new WeakMap(),has=t=>t.interiorAngle||t.rotate||t.flipX||t.flipY||Object.values(t.crop).some(v=>v>0);
const interiorSrc=new WeakMap();function source(m,c){let t=norm(c);if(!m||!has(t))return m;
 let iw=m.videoWidth||m.naturalWidth||m.width||0,ih=m.videoHeight||m.naturalHeight||m.height||0;if(!iw||!ih||m.readyState!=null&&m.readyState<2)return m;
 if(t.interiorAngle){let im=interiorSrc.get(m)||document.createElement('canvas');interiorSrc.set(m,im);let z=Math.min(1,1536/Math.max(iw,ih));let w=Math.max(1,Math.round(iw*z)),h=Math.max(1,Math.round(ih*z));if(im.width!==w)im.width=w;if(im.height!==h)im.height=h;let q=im.getContext('2d');q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,w,h);q.translate(w/2,h/2);q.rotate(t.interiorAngle*Math.PI/180);q.drawImage(m,-w/2,-h/2,w,h);q.setTransform(1,0,0,1,0,0);im.currentTime=String(m.currentTime??'')+'|'+t.interiorAngle;m=im;iw=w;ih=h}
 let {left,top,right,bottom}=t.crop,l=Math.min(iw-1,Math.round(iw*left/100)),y=Math.min(ih-1,Math.round(ih*top/100)),sw=Math.max(1,Math.round(iw*(1-right/100))-l),sh=Math.max(1,Math.round(ih*(1-bottom/100))-y);
 const rad=t.rotate*Math.PI/180,ac=Math.abs(Math.cos(rad)),as=Math.abs(Math.sin(rad));
 let bw=Math.ceil(sw*ac+sh*as-1e-8),bh=Math.ceil(sw*as+sh*ac-1e-8),coeff=Math.min(1,1280/Math.max(bw,bh)),w=Math.max(1,Math.round(bw*coeff)),h=Math.max(1,Math.round(bh*coeff));
 let key=[l,y,sw,sh,w,h,t.rotate,t.flipX,t.flipY,m.currentTime??0,m.currentSrc||m.src||''].join('|');
 let entry=buffers.get(m);if(!entry){let canvas=document.createElement('canvas');entry={canvas,ctx:canvas.getContext('2d')};buffers.set(m,entry)}if(entry.key===key)return entry.canvas;
 let out=entry.canvas,ctx=entry.ctx;if(out.width!==w)out.width=w;if(out.height!==h)out.height=h;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);ctx.translate(w/2,h/2);ctx.scale(w/bw,h/bh);ctx.rotate(rad);ctx.scale(t.flipX?-1:1,t.flipY?-1:1);ctx.drawImage(m,l,y,sw,sh,-sw/2,-sh/2,sw,sh);ctx.setTransform(1,0,0,1,0,0);
 // Carry content version into downstream cache (e.g. GPUImage); Canvas has no intrinsic currentTime.
 out.currentTime=key;entry.key=key;return out
}
function edit(c,fn){if(T(c.track)?.locked)return;const next=norm(c);fn(next);change(()=>{c.studioTransform=norm({studioTransform:next});if(!has(c.studioTransform))delete c.studioTransform})}
function cropRatio(iw,ih,ratio){if(!(iw>0&&ih>0))return {left:0,right:0,top:0,bottom:0};let l=0,t=0;if(iw/ih>ratio)l=(1-ratio*ih/iw)*50;else t=(1-iw/(ih*ratio))*50;return{left:l,right:l,top:t,bottom:t}}
const make=(tag,cls,label)=>{let e=document.createElement(tag);if(cls)e.className=cls;if(label!=null)e.textContent=label;return e}, lockState=new Map();
function panel(parent,c){if(!parent||!c)return;
 const details=make('details','rc-xform');details.open=lockState.get(c.id)??false;details.ontoggle=()=>{if(details.isConnected){if(lockState.size>1000)lockState.clear();lockState.set(c.id,details.open)}};
 let header=make('summary','',tr('Кадрирование и поворот','Crop & rotate'));details.append(header);let t=norm(c);
 function group(){let e=make('div','rc-xform-group');details.append(e);return e}
 function button(box,s,tip,fn,pressed){let e=make('button','',s);e.type='button';e.title=tip;e.setAttribute('aria-label',tip);if(pressed!=null)e.setAttribute('aria-pressed',String(pressed));e.disabled=!!T(c.track)?.locked;e.onclick=fn;box.append(e);return e}
 function field(box,label,val,min,max,set,units){let e=make('label','rc-xform-field',label),n=make('input');n.type='number';n.step='1';n.min=min;n.max=max;n.value=Number(val.toFixed(2));n.setAttribute('aria-label',label+' '+units);n.disabled=!!T(c.track)?.locked;n.onchange=()=>{let value=n.valueAsNumber;if(Number.isFinite(value))edit(c,q=>set(q,clamp(value,min,max)))};e.append(n);box.append(e)}
 let rot=group();button(rot,'↶ 90°',tr('Повернуть на 90° против часовой стрелки','Rotate 90° counterclockwise'),()=>edit(c,q=>q.rotate-=90));button(rot,'↷ 90°',tr('Повернуть на 90° по часовой стрелке','Rotate 90° clockwise'),()=>edit(c,q=>q.rotate+=90));
 field(rot,tr('Угол','Angle'),t.rotate,-180,180,(q,n)=>q.rotate=n,'°');
 field(rot,tr('Внутри рамки','Inside frame'),t.interiorAngle,-180,180,(q,n)=>q.interiorAngle=n,'°');
 let mir=group();button(mir,tr('↔ Гориз.','↔ H flip'),tr('Отразить по горизонтали','Flip horizontally'),()=>edit(c,q=>q.flipX=!q.flipX),t.flipX);
 button(mir,tr('↕ Верт.','↕ V flip'),tr('Отразить по вертикали','Flip vertically'),()=>edit(c,q=>q.flipY=!q.flipY),t.flipY);
 const a=A.get(c.asset), ratios=group();for(let [name,ratio] of [['1:1',1],['16:9',16/9],['9:16',9/16],['4:3',4/3]])button(ratios,name,tr('Кадрировать по центру: ','Center crop: ')+name,()=>edit(c,q=>q.crop=cropRatio(a?.width,a?.height,ratio)));
 let crop=make('div','rc-xform-crop');details.append(crop);for(let [k,ru,en,opp] of [['left','Слева','Left','right'],['right','Справа','Right','left'],['top','Сверху','Top','bottom'],['bottom','Снизу','Bottom','top']])field(crop,tr(ru,en),t.crop[k],0,Number((98-t.crop[opp]).toFixed(3)),(q,n)=>q.crop[k]=n,'%');
 let hint=make('small','rc-xform-hint',tr('Поля обрезки — % исходника. Кадр вписывается целиком.','Margins are % of the source. The entire transformed frame fits.'));details.append(hint);
 let last=group();button(last,tr('Сбросить геометрию','Reset geometry'),tr('Сбросить обрезку, отражение, поворот','Reset crop, mirror and rotation'),()=>{if(has(norm(c))&&!T(c.track)?.locked)change(()=>delete c.studioTransform)});
 parent.append(details)}
const css=make('style');css.textContent='.rc-xform{margin:5px 0;border:1px solid #343b42;border-radius:6px;padding:7px 8px;font:inherit}.rc-xform summary{cursor:pointer;color:inherit;font-weight:600}.rc-xform-group{display:flex;align-items:end;gap:4px;flex-wrap:wrap;margin-top:8px}.rc-xform button{min-height:24px;font:inherit;font-size:11px;padding:3px 6px}.rc-xform button[aria-pressed=true]{border-color:#48b89c;color:#8ee0c7}.rc-xform-field{font-size:10px;display:grid;gap:2px;min-width:0;max-width:86px}.rc-xform-field input{width:100%;box-sizing:border-box;height:26px;padding:2px 5px;font-size:11px}.rc-xform-group .rc-xform-field{max-width:54px}.rc-xform-crop{display:grid;grid-template-columns:repeat(4,minmax(30px,1fr));gap:4px;margin-top:8px}.rc-xform-hint{display:block;font-size:10px;color:#a5b1b9;margin-top:6px}';document.head.append(css);
window.RedconStudioTransform={source,panel,norm,cropRatio}
})();
