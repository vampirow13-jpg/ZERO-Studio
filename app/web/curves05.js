/* Time remapping shared by clip split, trim, freeze and reverse. Coordinates are editing-view ms. */
(()=>{'use strict';const copy=v=>structuredClone(v),mask=new Set(['duration','start','end','sourceDuration','sourceIn','in','time','t']);
function timeName(k){return k&&typeof k==='object'?['t','time'].find(n=>typeof k[n]==='number'&&Number.isFinite(k[n])):undefined}
function rows(x){return Array.isArray(x)&&x.length>0&&x.every(k=>timeName(k))}
function scan(c,cb){
 const visit=(o,depth)=>{if(!o||typeof o!=='object'||depth>5||Array.isArray(o))return;for(let name of Object.keys(o)){if(['reverse05','detach05','join','source','original'].includes(name))continue;let value=o[name];if(rows(value))cb(o,name,value);else if(value&&typeof value==='object'&&!Array.isArray(value))visit(value,depth+1)}};visit(c,0)}
function mirrored(c,d){scan(c,(o,k,v)=>{o[k]=v.map(x=>{const y=copy(x),n=timeName(x);y[n]=Math.max(0,Math.min(d,d-x[n]));return y}).sort((a,b)=>a[timeName(a)]-b[timeName(b)])});for(let o of [c,c.audio05]){if(!o)continue;for(let pair of [['fadeIn','fadeOut'],['fadeInMs','fadeOutMs'],['fadeInCurve','fadeOutCurve'],['fadeInFrom','fadeOutFrom']])if(Object.hasOwn(o,pair[0])||Object.hasOwn(o,pair[1])){const left=pair[0],right=pair[1],hasL=Object.hasOwn(o,left),hasR=Object.hasOwn(o,right),l=o[left],r=o[right];if(hasR)o[left]=r;else delete o[left];if(hasL)o[right]=l;else delete o[right]}}}
const sample=(pts,t)=>{let arr=[...pts].sort((a,b)=>a[timeName(a)]-b[timeName(b)]),k=timeName(arr[0]),a=arr[0],b=arr.at(-1);if(t<=a[k])b=a;else if(t>=b[k])a=b;else{let i=arr.findIndex(x=>x[k]>=t);a=arr[i-1];b=arr[i]}
 const n={...copy(t>=b[k]?b:a),[k]:t},f=b[k]===a[k]?0:(t-a[k])/(b[k]-a[k]);for(const prop of Object.keys(n))if(!mask.has(prop)&&typeof a[prop]==='number'&&typeof b[prop]==='number')n[prop]=a[prop]+(b[prop]-a[prop])*f;return n};
function cut(pts,off,len){let k=timeName(pts[0]),middle=pts.filter(r=>r[k]>off&&r[k]<off+len).map(r=>({...copy(r),[k]:r[k]-off}));return [{...sample(pts,off),[k]:0},...middle,{...sample(pts,off+len),[k]:len}]}
function sliceExtras(v,c,off,len){let copyAll=copy(c);scan(copyAll,(o,k,x)=>{o[k]=cut(x,off,len)});const links=(old,a,out,depth)=>{if(depth>5||!a||typeof a!=='object'||Array.isArray(a))return;for(let key of Object.keys(a)){if(key==='reverse05'||key==='detach05'||key==='motion04'||key==='speed05'||key==='join'||(depth===0&&key==='keys')||(key==='gainKeys'&&a===copyAll.audio05))continue;let val=a[key];if(rows(val))out[key]=val;else if(val&&typeof val==='object'&&!Array.isArray(val)&&out[key])links(old[key],val,out[key],depth+1)}};links(c,copyAll,v,0);
 // A cut inside a fade continues at exactly the original amplitude.
 for(const [edge,removed] of [['fadeIn',off],['fadeOut',c.duration-off-len]]){
  const ms=c.audio05?.[edge+'Ms']??c[edge]??0;
  if(ms<=0||removed<=.00001)continue;
  const from=c.audio05?.[edge+'From']||0;
  v.audio05??={};v.audio05[edge+'Ms']=Math.max(0,ms-removed);
  v.audio05[edge+'From']=removed>=ms?0:from+(1-from)*removed/ms;
  if(v[edge]!=null)v[edge]=0
 }
 return v}
window.ZeroCurves={mirror:mirrored,sliceExtras,sample};})();
