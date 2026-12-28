/* Selected GPUImage shader equations ported to CPU lookup tables. BSD-3-Clause. See licences/GPUImage/. */
(() => {
const presets=[
['amber','Янтарная плёнка','Amber film','RGB','Тёплые каналы и мягкие синие тени'],
['polar','Арктика','Arctic','RGB','Холодный сдвиг каналов'],
['screenprint','Шелкография','Screen print','Posterize','Пять интервалов цвета на канал'],
['graphite','Графит','Graphite','Contrast','Более плотная середина тонов'],
['shadow','Мягкий свет','Soft light','Gamma','Подъём теней без белой заливки'],
['negative','Негатив','Negative','ColorInvert','Инверсия цвета'],
['light','Экспозиция +¾','Exposure +¾','Exposure','Световая экспозиция +0,75 EV'],
['bleach','Высокий ключ','High key','Brightness','Приподнятая чёрная точка'],
].map(([id,title,titleEn,source,description])=>({id,title,titleEn,source,description,collection:'GPUImage',license:'BSD-3-Clause',author:'Brad Larson и соавторы'}));
const exists=new Set(presets.map(x=>x.id)), tables=new Map(),buffers=new WeakMap();
function f(id,x,ch){switch(id){case'amber':return x*[1.14,1.01,.82][ch];case'polar':return x*[.85,1.03,1.18][ch];case'screenprint':return Math.floor(x*5+.5)/5;case'graphite':return (x-.5)*1.48+.5;case'shadow':return Math.pow(x,.69);case'negative':return 1-x;case'light':return x*2**.75;case'bleach':return x+.15;default:return x}}
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
function lut(stack){const key=JSON.stringify(stack);if(tables.has(key))return tables.get(key);let t=Array.from({length:3},()=>new Uint8Array(256));for(let ch=0;ch<3;ch++)for(let n=0;n<256;n++){let v=n;for(let row of stack){let k=cap((Number(row.amount??80)||0)/100,0,1);v=Math.round(v*(1-k)+255*cap(f(row.id,v/255,ch),0,1)*k)}t[ch][n]=v}if(tables.size>80)tables.clear();tables.set(key,t);return t}
function frame(m,c,w,h){let stack=(c.studioFX||[]).slice(0,6).filter(r=>r&&r.enabled!==false&&exists.has(r.id)&&r.amount!==0);if(!stack.length)return m;
let s=buffers.get(m);if(!s){let canvas=document.createElement('canvas');s={canvas,ctx:canvas.getContext('2d',{willReadFrequently:true})};buffers.set(m,s)}
let scale=zeroRasterScale(w,h);w=Math.max(1,Math.round(w*scale));h=Math.max(1,Math.round(h*scale));const fx20=window.ZeroRaster20?.process(m,w,h,'lut20',{line:lut(stack)});if(fx20)return fx20;
let key=JSON.stringify(stack)+'#'+w+'x'+h+'#'+(m.currentTime??m.src)+'#'+(m.readyState??m.complete);
if(m.tagName!=='CANVAS'&&key===s.key)return s.canvas;let b=s.canvas;if(b.width!==w)b.width=w;if(b.height!==h)b.height=h;let ctx=s.ctx;ctx.clearRect(0,0,w,h);ctx.drawImage(m,0,0,w,h);let im=ctx.getImageData(0,0,w,h),d=im.data,[r,g,bl]=lut(stack);
for(let i=0;i<d.length;i+=4){d[i]=r[d[i]];d[i+1]=g[d[i+1]];d[i+2]=bl[d[i+2]]}ctx.putImageData(im,0,0);s.key=key;return b}
function apply(id,clipId){if(!exists.has(id))return false;let c=clipId?P.clips.find(x=>x.id===clipId):C();if(!c||c.audioOnly05||!A.get(c.asset)||A.get(c.asset).kind==='audio'||T(c.track)?.locked){status(tr('Выберите изображение или видеоклип на таймлайне','Select an image or video clip on the timeline'));return false}
if((c.studioFX||[]).length>=6){status(tr('В стеке уже 6 эффектов. Удалите лишний эффект.','Six effects already applied. Remove one first.'));return false}
change(()=>{sel=c.id;c.studioFX=[...(c.studioFX||[]),{id,amount:80,enabled:true}]});status(tr('Эффект применён','Effect applied'));return true}
function panel(parent,c){if(!parent||!c)return;for(let [i,r] of (c.studioFX||[]).entries()){let p=presets.find(x=>x.id===r.id);if(!p)continue;let item=el('div','stfx-row'),top=el('div','stfx-top'),en=el('input'),tag=el('span','',tr(p.title,p.titleEn)),out=el('output','',Math.round(r.amount??80)+'%');en.type='checkbox';en.checked=r.enabled!==false;en.title=tr('Включить эффект','Enable effect');en.onchange=()=>change(()=>r.enabled=en.checked);let x=btn('×',()=>change(()=>c.studioFX.splice(i,1)),tr('Удалить эффект','Remove effect'));top.append(en,tag,x);let row=el('div','stfx-value'),sl=el('input');sl.type='range';sl.min='0';sl.max='100';sl.step='1';sl.value=r.amount??80;sl.setAttribute('aria-label',tr('Сила эффекта','Effect strength')+' '+tr(p.title,p.titleEn));sl.oninput=()=>{out.textContent=sl.value+'%';let orig=r.amount;r.amount=+sl.value;draw();r.amount=orig};sl.onchange=()=>change(()=>r.amount=+sl.value);row.append(sl,out);item.append(top,row);parent.append(item)}}
const style=document.createElement('style');style.textContent='.stfx-row {padding:8px 0;border-bottom:1px solid #33383f}.stfx-top,.stfx-value{display:flex;gap:8px;align-items:center}.stfx-top span,.stfx-value input{flex:1; min-width:0}.stfx-value output{width:34px;color:#b7c4c7;font-size:11px}.stfx-top input{width:15px;accent-color:#5de3c4}.stfx-top button{padding:0 6px}';document.head.append(style);
window.RedconStudioFX={presets,frame,apply,panel,lut};
})();
