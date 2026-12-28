'use strict';
window.ZeroFormats=(()=>{
 const subtitle=f=>/\.(srt|vtt|ssa|ass|sbv|ttml)$/i.test(f.name);
 function clock(str){
  const s=(str||'').trim().replace(',','.');
  if(/^[\d.]+ms$/.test(s))return Math.round(parseFloat(s));
  if(/^[\d.]+s$/.test(s))return Math.round(parseFloat(s)*1000);
  if(!/^(?:\d+:){1,2}\d+(\.\d+)?$/.test(s))return NaN;
  return Math.round(s.split(':').reduce((a,b)=>a*60+Number(b),0)*1000)
 }
 async function cues(file){
  const raw=(await file.text()).replace(/^\uFEFF/,'').replace(/\r/g,'');
  let rows=[];
  const add=(a,b,text)=>{let start=clock(a),end=clock(b);text=text.trim();if(text&&Number.isFinite(start)&&end>start)rows.push({start,end,text})};
  if(/\.ttml$/i.test(file.name)){
   const doc=new DOMParser().parseFromString(raw,'application/xml');
   for(const p of doc.getElementsByTagNameNS('*','p')){
    for(const br of [...p.getElementsByTagNameNS('*','br')])br.replaceWith('\n');
    let a=p.getAttribute('begin'),b=p.getAttribute('end')||(clock(a)+clock(p.getAttribute('dur')))+'ms';add(a,b,p.textContent)
   }
  }else if(/\.(ass|ssa)$/i.test(file.name)){
   for(const line of raw.split('\n')){
    const m=line.match(/^Dialogue:\s*[^,]*,([^,]*),([^,]*),(?:[^,]*,){6}(.*)$/i);
    if(m)add(m[1],m[2],m[3].replace(/\{[^}]*\}/g,'').replace(/\\[nN]/g,'\n').replace(/\\h/g,' '))
   }
  }else for(const block of raw.trim().split(/\n\s*\n/)){
   const lines=block.split('\n');
   for(const [i,l] of lines.entries()){
    const m=l.match(/^\s*([\d:.,]+)(?:\s*-->\s*|,)([\d:.,]+)(?:\s+.*)?$/);
    if(m){add(m[1],m[2],lines.slice(i+1).join('\n'));break}
   }
  }
  if(!rows.length)throw Error(tr('Нет распознаваемых субтитров','No readable cues'));return rows
 }
 async function image(f){
  if(!/\.svg$/i.test(f.name))return f;
  const im=new Image();const url=URL.createObjectURL(new Blob([f],{type:'image/svg+xml'}));
  try{im.src=url;await im.decode();const cv=el('canvas'),k=Math.min(1,4096/Math.max(im.naturalWidth,im.naturalHeight));
   cv.width=Math.max(1,Math.round(im.naturalWidth*k));cv.height=Math.max(1,Math.round(im.naturalHeight*k));cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);
   const blob=await new Promise(r=>cv.toBlob(r,'image/png'));if(!blob)throw Error('SVG');
   return new File([blob],f.name+'.png',{type:'image/png',lastModified:f.lastModified})
  }finally{URL.revokeObjectURL(url)}
 }
 return {subtitle,cues,image}
})();
