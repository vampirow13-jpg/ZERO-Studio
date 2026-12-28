/* Stereo foley. One deterministic 8 second buffer shared by Web Audio and the offline mixer. */
'use strict';
(()=>{
 const sr=48000,N=8*sr,overlap=sr,span=N+overlap;
 const modes=['rain','snow','wind','ice','frost','embers','storm','fog','leaves','fireflies'];
 const profiles=[
 // rumble, air, hiss, gust depth, events/sec, event duration, level
 [.22,.64,.13,.14,112,.035,.26],[.37,.27,.018,.46,14,.115,.09],
 [.82,.25,.01,.75,3,.27,.08],[.28,.12,.012,.56,4,.28,.31],
 [.36,.24,.016,.32,11,.077,.12],[.47,.34,.025,.34,24,.043,.37],
 [.76,.75,.18,.27,145,.032,.24],[.56,.12,.004,.46,1,.36,.055],
 [.26,.37,.026,.65,45,.094,.17],[.28,.08,.006,.22,6,.14,.08]];
 function render(mode){
  const id=modes.indexOf(mode);if(id<0)throw Error('Unknown weather');
  let seed=735194+id*64567;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const rand=()=>rng()*2-1;
  const [rumble,air,hiss,depth,density,len,amp]=profiles[id];
  const l=new Float32Array(span),r=new Float32Array(span);
  let slow=0,drift=0,lf=0,rf=0,mid=0,side=0,phase=0;
  for(let i=0;i<span;i++){
   const t=i/sr, p=t*Math.PI/4;
   if(!(i&255))drift=1+depth*(.55*Math.sin(2*p+id)+.27*Math.cos(3*p)+.18*Math.sin(5*p));
   const a=rand(),b=rand();lf+=(a-lf)*.021;rf+=(b-rf)*.023;
   slow+=((lf+rf)*.5-slow)*.004;
   mid+=(a-mid)*.23;side+=(b-side)*.21;
   const low=(lf+rf-2*slow)*rumble*.57;
   phase+=(.043+.014*drift);
   const gust=(id===2||id===7)?.019*drift*Math.sin(phase)*(lf+rf):0;
   l[i]=drift*(low+(lf-slow)*rumble*.7+(mid-lf)*air*.52+(a-mid)*hiss+gust);
   r[i]=drift*(low+(rf-slow)*rumble*.7+(side-rf)*air*.52+(b-side)*hiss-gust*.62)
  }
  for(let k=0;k<density*9;k++){
   const at=Math.floor(rng()*span),duration=sr*len*(.3+1.4*rng())|0;
   const pan=rng(),gl=Math.sqrt(1-pan),gr=Math.sqrt(pan);
   const gain=amp*(.1+.9*rng()**3),freq=(id===9?4100:520)+(id===2?190:3100)*rng(),speed=freq*2*Math.PI/sr;
   let s=0,last=0;
   for(let j=0;j<duration&&at+j<span;j++){
    const u=j/duration,q=rand();s+=.37*(q-s);
    const env=Math.min(1,j/32)*(1-u)**3;
    let tone;
    if(id===0||id===6)tone=.48*(q-s)+.5*s+.36*Math.sin(j*speed*(1+.68*u));
    else if(id===3||id===4)tone=.54*Math.sin(j*speed*(1-.03*u))+.3*s+.49*q*Math.max(0,1-u*17);
    else if(id===5)tone=q*Math.max(0,1-u*7)+s*.8;
    else if(id===9)tone=Math.sin(j*speed*(1+.04*Math.sin(u*5)))*Math.sin(Math.PI*u)**2;
    else tone=(q-last)*Math.sin(Math.PI*u)*(.5+.5*Math.cos(u*11));
    last=s;const v=gain*env*tone;l[at+j]+=gl*v;r[at+j]+=gr*v
   }
  }
  if(id===6){
   // The two flashes at 1.56 and 5.56 seconds have different thunder tails.
   for(const [delay,power] of [[1.94,1],[6.07,.67]]){
    let a=0,b=0;const start=Math.round(sr*delay);
    for(let i=0;i<sr*2.85;i++){
    const j=i+start,t=i/sr;
    a+=.021*(rand()-a);b+=.012*(a-b);const g=power*Math.min(1,t*28)*Math.exp(-1.65*t)*(1.4+.45*Math.cos(18*t));
    l[j]+=g*(b*15+a*3);r[j]+=g*(b*14+a*2.6)
    }
   }
  }
  let sum=0;
  for(let i=0;i<N;i++){
   if(i<overlap){
    const a=i/overlap*Math.PI*.5,c=Math.cos(a),s=Math.sin(a);
    l[i]=s*l[i]+c*l[N+i];r[i]=s*r[i]+c*r[N+i]
   }
   sum+=l[i]*l[i]+r[i]*r[i]
  }
  const norm=.127/Math.sqrt(sum/(N*2));
  for(let i=0;i<N;i++){l[i]=Math.tanh(l[i]*norm);r[i]=Math.tanh(r[i]*norm)}
  return [l.slice(0,N),r.slice(0,N)]
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={render,sr,modes};
 else self.onmessage=({data:mode})=>{const channels=render(mode);self.postMessage({mode,channels},channels.map(a=>a.buffer))}
})();
