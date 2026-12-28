/* ZERO audio DSP, used unmodified by the audio thread and the portable export worker.
 * Stereo float, no filesystem/DOM/network, deterministic sample clock, bounded delay lines. */
(()=>{
'use strict';
const clamp=(v,a,b,d=0)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d, amp=d=>Math.pow(10,d/20);
const stages=['tone','dynamics','pitch','voice','echo','room'];
const defs={mix14:1,focus14:0,crush14:0,spread06:0,damping06:0,ping06:0,repeats:3,roomSize:1,decay:.19,drive:0,hiss:0,gainDb:0,pan:0,fadeInMs:0,fadeOutMs:0,denoise:0,gateDb:-90,deess:0,lowDb:0,midDb:0,highDb:0,compRatio:1,thresholdDb:-18,limitDb:0,reverb:0,echo:0,delayMs:240,pitch:0,normDb:0,duckDb:0,duckAttackMs:35,duckReleaseMs:350,cutHp:0,cutLp:0,trem:0,tremHz:4};
const lim={mix14:[0,1],focus14:[0,1],crush14:[0,1],spread06:[0,1],damping06:[0,.9],ping06:[0,1],repeats:[1,12],roomSize:[.25,3],decay:[0,.7],drive:[0,1],hiss:[0,.1],gainDb:[-60,20],pan:[-1,1],fadeInMs:[0,10000],fadeOutMs:[0,10000],denoise:[0,1],gateDb:[-90,-6],deess:[0,1],lowDb:[-18,18],midDb:[-18,18],highDb:[-18,18],compRatio:[1,20],thresholdDb:[-60,0],limitDb:[-24,0],reverb:[0,1],echo:[0,1],delayMs:[20,1000],pitch:[-12,12],normDb:[-48,32],duckDb:[0,36],duckAttackMs:[5,1000],duckReleaseMs:[20,3000],cutHp:[0,16000],cutLp:[0,22000],trem:[0,1],tremHz:[.2,65]};
const freqs19=[40,80,160,250,500,800,1500,2500,4000,6500,10000,14000];
for(const f of freqs19){defs['eq'+f]=0;lim['eq'+f]=[-12,12]}
Object.assign(defs,{essHz19:6000,essDb19:-26,attack19:5,release19:85});
Object.assign(lim,{essHz19:[2500,11000],essDb19:[-60,0],attack19:[.5,100],release19:[10,800]});
// Cascaded constant-Q peaking sections. Reuse coefficients until a gain changes.
function bands19(v,sr,cache,s0,s1){
 let count=0;
 for(let i=0;i<freqs19.length;i++){
  const b=cache[i],db=v[b.key];
  if(!db||b.f>=sr*.48){
   if(b.db){s0.eq[i*2]=s0.eq[i*2+1]=s1.eq[i*2]=s1.eq[i*2+1]=0;b.db=0}
   continue
  }
  count++;
  if(db===b.db&&b.Q===v.eqQ20)continue;b.Q=v.eqQ20;
  const w=2*Math.PI*b.f/sr,A=10**(db/40),alpha=Math.sin(w)/(2*v.eqQ20),a0=1+alpha/A;
  b.db=db;b.b0=(1+alpha*A)/a0;b.b1=-2*Math.cos(w)/a0;b.b2=(1-alpha*A)/a0;b.a2=(1-alpha/A)/a0
 }
 return count
}
function filter19(x,bands,state){
 for(let j=0;j<bands.length;j++){
  const b=bands[j];if(!b.db)continue;
  const k=2*j,y=b.b0*x+state[k];state[k]=b.b1*(x-y)+state[k+1];state[k+1]=b.b2*x-b.a2*y;x=y
 }
 return x
}
// Low-latency speech control. Adjacent differences telescope to the dry signal.
// Estimate a common background floor in nine bands, preserving stereo coherence.
const features20={
 width20:[-1,1.5,0],ring20:[0,1,0],ringHz20:[4,870,90],pan20:[0,1,0],rate20:[.02,18,.75],
 chorus20:[0,1,0],delay20:[1,62,16],depth20:[0,24,4],fb20:[-.82,.82,0],
 stageDb20:[-16,14,0],knee20:[0,24,6],eqQ20:[.55,3.5,1.45],makeup20:[0,16,0],
 gateRange20:[2,80,55],essRelease20:[15,220,64],essRange20:[1,22,14],
 air20:[0,1,0],level20:[0,1,0],notch20:[0,65,0],jitter20:[0,1,0]
};
for(const [key,[a,b,v]] of Object.entries(features20)){lim[key]=[a,b];defs[key]=v}
const coeff20=(sr,ms)=>1-Math.exp(-1000/(sr*ms));
class Speech20{
 constructor(sr){
  this.f=Float64Array.from([82,185,430,960,2050,3950,6650,10300],f=>1-Math.exp(-Math.PI*2*f/sr));
  this.voice=[.15,.81,1.15,1.36,1.75,2.06,1.5,.86,.36];
  this.slide=coeff20(sr,10);this.fast=coeff20(sr,1.9);
  this.a=new Float64Array(8);this.b=new Float64Array(8);
  this.band=new Float64Array(9);this.power=new Float64Array(9);this.bg=new Float64Array(9);
  this.min=new Float64Array(9).fill(1);this.prev=new Float64Array(9).fill(1);
  this.gain=new Float64Array(9).fill(1);this.target=new Float64Array(9).fill(1);
  this.sr=sr;this.count=0;this.clock=0;this.window=Math.round(sr*.16/96);
  this.left=this.right=this.reduction=0
 }
 analyse(depth){
  this.clock++;const roll=this.clock%this.window===0;
  let wet=0,dry=0;
  for(let i=0;i<9;i++){
   const v=this.band[i]/96;this.band[i]=0;
   let power=this.power[i];power+=(v-power)*(v>power?.37:.078);this.power[i]=power;
   const prev=this.bg[i];
   if(this.clock<=6)this.bg[i]=Math.min(.000075,Math.max(1e-9,power*.56));
   else{
    if(power>1e-12)this.min[i]=Math.min(this.min[i],power);
    const least=Math.min(this.min[i],this.prev[i],power);
    const quiet=(power<prev*3.6||power<.000035);
    // Do not learn sustained foreground tones as noise. Track changing room tone in pauses.
    const est=Math.min(.00034,least*1.14,quiet?power:prev*1.12+1e-8);
    this.bg[i]+=((est||1e-10)-prev)*(est<prev?.115:quiet?.052:.002);
   }
   if(roll){this.prev[i]=this.min[i];this.min[i]=1}
   const snr=power/(this.bg[i]+1e-10);
   const speech=Math.min(1,Math.max(0,(snr-1.18)/(snr+2.6)));
   const wanted=(1-speech)**1.32;
   this.target[i]=amp(-Math.min(27,depth*(i<2?26:i>6?22:19))*wanted);
   dry+=power;wet+=power*this.target[i]**2
  }
  this.reduction=dry>1e-12?Math.max(0,-10*Math.log10(Math.max(.0001,wet/dry))):0
 }
 step(left,right,depth,focus){

  let l=0,r=0,previousL=0,previousR=0;
  for(let i=0;i<9;i++){
   let lowL=left,lowR=right;
   if(i!==8){lowL=this.a[i]+=this.f[i]*(left-this.a[i]);lowR=this.b[i]+=this.f[i]*(right-this.b[i])}
   const xl=lowL-previousL,xr=lowR-previousR;
   previousL=lowL;previousR=lowR;
   this.band[i]+=.5*(xl*xl+xr*xr);
   const goal=this.target[i],v=this.gain[i]+=(goal-this.gain[i])*(goal>this.gain[i]?this.fast:this.slide);
   const coeff=v*(1+focus*(this.voice[i]-1));
   l+=coeff*xl;r+=coeff*xr
  }
  if(++this.count===96){this.count=0;this.analyse(depth)}
  // Keep peripheral ambience while focusing speech at centre. Mono still gets the vocal contour.
  const stereo=(l-r)*.5*focus*.92;
  this.left=l-stereo;this.right=r+stereo
 }
}
class Sibilance20{
 constructor(sr){
  this.sr=sr;this.up=coeff20(sr,.62);this.down=coeff20(sr,5.8);
  this.a1=this.a2=this.b1=this.b2=this.env=this.reduction=this.level=0;this.gain=1
 }
 configure(v){
  const w=2*Math.PI*Math.min(v.essHz19,this.sr*.42)/this.sr,alpha=Math.sin(w)/1.42,d=1/(1+alpha);
  this.k=alpha*d;this.p=-2*Math.cos(w)*d;this.q=(1-alpha)*d;
  this.threshold=amp(v.essDb19);this.release=coeff20(this.sr,v.essRelease20);
  this.floor=amp(-v.essRange20*v.deess);this.intensity=v.deess
 }
 step(l,r){
  // A linked bell-shaped side chain. Only the sibilant band is attenuated.
  const a=this.k*l+this.a1,b=this.k*r+this.b1;
  this.a1=this.a2-this.p*a;this.a2=-this.k*l-this.q*a;
  this.b1=this.b2-this.p*b;this.b2=-this.k*r-this.q*b;
  const sample=Math.max(Math.abs(a),Math.abs(b)),level=Math.max(Math.abs(l),Math.abs(r));
  this.level+=(level-this.level)*this.down;
  this.env+=(sample-this.env)*(sample>this.env?this.up:this.down);
  const limit=Math.max(this.threshold,this.level*.23);
  const wanted=this.env>limit?Math.max(this.floor,1-this.intensity*(1-limit/this.env)):1;
  this.gain+=(wanted-this.gain)*(wanted<this.gain?this.up:this.release);
  const m=1-this.gain;
  this.left=l-m*a;this.right=r-m*b
 }
}
class Mod20{
 constructor(sr){
  this.sr=sr;this.at=0;this.phase=0;this.p=0;this.w=0;
  this.left=this.right=0;
  this.a=new Float32Array(Math.ceil(.096*sr));this.b=new Float32Array(this.a.length)
 }
 read(channel,d){
  let k=this.at-d;if(k<0)k+=channel.length;
  const i=Math.floor(k),f=k-i;
  return channel[i]+(channel[(i+1)%channel.length]-channel[i])*f
 }
 step(l,r,v){
  const tau=2*Math.PI;
  this.phase=(this.phase+v.rate20/this.sr)%1;
  const t=this.phase*tau;
  if(v.chorus20){
   const n=this.a.length,p=this.at,ms=this.sr*.001;
   const a=this.read(this.a,ms*(v.delay20+v.depth20*(.5+.5*Math.sin(t))));
   const b=this.read(this.b,ms*(v.delay20+v.depth20*(.5+.5*Math.cos(t))));
   this.a[p]=l+v.fb20*a;this.b[p]=r+v.fb20*b;
   const mix=v.chorus20,wet=1-.49*Math.abs(v.fb20);
   l+=mix*(a*wet-l);r+=mix*(b*wet-r);this.at=(p+1)%n
  }
  if(v.ring20){
   this.p=(this.p+v.ringHz20/this.sr)%1;
   const f=1+v.ring20*(Math.sin(this.p*tau)-1);l*=f;r*=f
  }
  if(v.jitter20){
   this.w=(this.w+v.rate20*3.73/this.sr)%1;
   const f=1-.52*v.jitter20*(1+Math.sin(t+Math.sin(this.w*tau)*2.4));l*=f;r*=f
  }
  if(v.width20){
   const x=(l-r)*.5*v.width20;l+=x;r-=x
  }
  if(v.pan20){
   const side=Math.sin(t)*v.pan20;
   l*=Math.sqrt(1-side);r*=Math.sqrt(1+side)
  }
  this.left=l;this.right=r
 }
}
// A pair of narrow rejection filters for mains and its first harmonic.
class Hum20{
 constructor(sr){this.sr=sr;this.hz=0;this.states=new Float64Array(8);this.c=new Float64Array(6)}
 notch(x,ch,f){
  if(this.hz!==f){
   this.hz=f;
   for(let j=0;j<2;j++){
    const w=2*Math.PI*f*(j+1)/this.sr,a=Math.sin(w)/22;
    this.c[3*j]=1/(1+a);this.c[3*j+1]=-2*Math.cos(w)/(1+a);this.c[3*j+2]=(1-a)/(1+a)
   }
  }
  const s=this.states,b=this.c;
  for(let j=0;j<2;j++){
   const i=3*j,k=4*ch+2*j,y=b[i]*x+s[k];s[k]=b[i+1]*(x-y)+s[k+1];s[k+1]=b[i]*x-b[i+2]*y;x=y
  }
  return x
 }
}
function settings(o={},meta={}){
 const old=o.audio04?.enabled!==false?o.audio04||{}:{},newer=o.audio05?.enabled!==false?o.audio05||{}:{},fx=o.soundFx||{};
 const raw={gainDb:(o.volume||0)+(old.gain||0),pan:fx.pan||0,fadeInMs:o.fadeIn||0,fadeOutMs:o.fadeOut||0,lowDb:old.low||0,midDb:old.mid||0,highDb:old.high||0,pitch:old.pitch||0,compRatio:old.ratio||1,thresholdDb:old.threshold??-18,echo:old.room==='echo'?old.space||0:0,reverb:['room','hall'].includes(old.room)?old.space||0:0,delayMs:old.delay||240,cutHp:old.hp||0,cutLp:old.lp||0,trem:old.tremolo||0,tremHz:old.rate||4,...newer};
 raw.normDb=newer.normalize&&Number.isFinite(newer.measuredLufs)?clamp(newer.targetLufs,-36,-6,-16)-newer.measuredLufs:0;
 let p={};for(let k in defs)p[k]=clamp(raw[k],...lim[k],defs[k]);
 p.keys=(Array.isArray(newer.gainKeys)?newer.gainKeys:[]).filter(k=>k&&Number.isFinite(k.t)&&Number.isFinite(k.db)).slice(0,1000).map(k=>({t:Math.max(0,k.t),db:clamp(k.db,-60,20)})).sort((x,y)=>x.t-y.t);
 for(const side of ['fadeIn','fadeOut']){
  const shape=newer[side+'Curve'];
  p[side+'Curve']=['power','smooth','slow','rush','lift'].includes(shape)?shape:'linear';
  p[side+'From']=clamp(newer[side+'From'],0,1)
 }
 p.duration=meta.duration??o.duration??1e15;p.joinIn=meta.joinIn||0;p.joinOut=meta.joinOut||0;p.duckSource=typeof newer.duckSource==='string'?newer.duckSource:null;
 if(!meta.patch15&&Array.isArray(newer.chain15)){
  p.before15=newer.chain15.slice(0,7).filter(x=>x&&x.mix14!==0).map(x=>({
   id:x.preset14,p:settings({audio05:x},{leaf:true,patch15:true})
  }))
 }
 if(!meta.patch15&&newer.input20&&newer.input20.enabled!==false){
  const p20=settings({audio05:newer.input20},{leaf:true,patch15:true,studio19:true});
  (p.before15??=[]).unshift({id:'input20',p:p20})
 }
 // Additional racks are generated only by the compound-clip flattener.
 if(!meta.leaf&&Array.isArray(newer.after14)){
  p.after14=newer.after14.slice(0,64).filter(x=>x?.v&&Number.isFinite(x.offset)).map(x=>({
   offset:x.offset,p:settings({audio05:x.v},{leaf:true,duration:x.duration})
  }))
 }
 if(!meta.studio19&&newer.studio19&&newer.studio19.enabled!==false){
  const post=settings({audio05:newer.studio19},{leaf:true,patch15:true,studio19:true});
  (p.after14??=[]).unshift({offset:0,p:post})
 }
 const order=Array.isArray(newer.order06)?newer.order06:[];p.chain=[...new Set([...order,...stages])].filter(k=>stages.includes(k)&&!newer.skip06?.[k]);return p;
}
// The same curve drives the worklet, offline render and graphical handles.
function fade(x,shape,from=0){
 if(x>=1)return 1;
 const a=from+(1-from)*Math.max(0,x);
 if(shape==='slow')return a*a;
 if(shape==='rush')return a*a*a*a;
 if(shape==='lift')return Math.sqrt(a);
 return shape==='power'?Math.sin(a*Math.PI/2):shape==='smooth'?a*a*(3-2*a):a
}
function fadeLevel(p,t,values=p){
 let g=1;
 if(values.fadeInMs>0&&t<values.fadeInMs)g=fade(t/values.fadeInMs,p.fadeInCurve,p.fadeInFrom);
 if(values.fadeOutMs>0&&p.duration-t<values.fadeOutMs)g*=fade((p.duration-t)/values.fadeOutMs,p.fadeOutCurve,p.fadeOutFrom);
 return g
}
function autoDb(p,ms,idx){let a=p.keys;if(!a?.length)return p.gainDb;let i=idx.i;if(i>=a.length||a[i].t>ms)i=0;while(i+1<a.length&&a[i+1].t<=ms)i++;idx.i=i;let b=a[i+1];if(ms<=a[0].t)return a[0].db;if(!b)return a[i].db;return a[i].db+(b.db-a[i].db)*((ms-a[i].t)/(b.t-a[i].t||1))}
// Orthogonal four-delay feedback network. Reuse all storage across render quanta.
class Chamber {
 constructor(sr){
  this.sr=sr;this.len=Math.ceil(sr*.22)+2;
  this.lines=Array.from({length:6},()=>new Float32Array(this.len));
  this.offset=new Int32Array(6);this.low=new Float64Array(4);this.mix=new Float64Array(4);
  this.gain=new Float64Array(4);this.pos=0;this.outL=0;this.outR=0
 }
 configure(size,decay,damping,spread){
  if(size===this.size&&decay===this.decay&&damping===this.damping&&spread===this.spread)return;
  this.size=size;this.decay=decay;this.spread=spread;this.damping=damping;
  const taps=[.0297,.0371,.0411,.0437,.00491,.00613];
  for(let i=0;i<6;i++){
   const samples=this.offset[i]=Math.max(1,Math.floor(this.sr*size*taps[i]))|1;
   if(i<4)this.gain[i]=Math.pow(10,-3*samples/(this.sr*(.23+decay*2.25)*Math.sqrt(size)))
  }
 }
 diffuse(i,input){
  const buf=this.lines[i],delayed=buf[(this.pos+this.len-this.offset[i])%this.len];
  const out=delayed-.59*input;buf[this.pos]=input+.59*out;return out
 }
 step(l,r){
  const j=this.pos,f=this.low,m=this.mix;
  for(let k=0;k<4;k++){
   const x=this.lines[k][(j+this.len-this.offset[k])%this.len];
   f[k]=x+(f[k]-x)*this.damping;m[k]=this.gain[k]*f[k]
  }
  const sum=.5*(m[0]+m[1]+m[2]+m[3]);
  this.lines[0][j]=l*.5+m[0]-sum;this.lines[1][j]=r*.5+m[1]-sum;
  this.lines[2][j]=l*.5+m[2]-sum;this.lines[3][j]=-r*.5+m[3]-sum;
  const a=this.diffuse(4,(f[0]+f[1]-f[2]-f[3])*.5),b=this.diffuse(5,(f[0]-f[1]+f[2]-f[3])*.5);
  const mid=(a+b)*.5,side=(a-b)*.5*this.spread;
  this.outL=mid+side;this.outR=mid-side;this.pos=(j+1)%this.len
 }
}
class Rack{
 constructor(sr=48000,p=settings(),master=false){this.sr=sr;this.limiterGain=1;this.gr20=0;this.power20=.01;this.lev20=1;this.recovery=1-Math.exp(-1/(sr*.08));this.p=p;this.v={...p};this.master=master;this.ms=0;this.i={i:0};this.bands19=freqs19.map(f=>({key:"eq"+f,f,db:0}));this.state=Array.from({length:2},()=>({lo:0,mi:0,hp:0,lp:0,hi:0,ex:0,eq:new Float64Array(freqs19.length*2),}));this.env=0;this.denv=0;this.dgain=1;this.gate=1;this.damped=[0,0];this.rpos=0;this.epos=0;this.seed=17;this.ppos=0;this.phase=0;this.factors=[260,2450,5600].map(f=>1-Math.exp(-2*Math.PI*f/sr));this.eup=1-Math.exp(-1/(sr*.005));this.edown=1-Math.exp(-1/(sr*.085));this.ks=null;this.remaining=0;this.post14(p,true)}
 post14(p,now){
  this.before=p.before15?.map(({id,p},i)=>{
   let fx=this.before?.[i];
   if(!fx||fx.tag15!==id){fx=new Rack(this.sr,p);fx.tag15=id}else fx.set(p,now);
   fx.resetTime(this.ms);return fx
  });
  if(!p.after14?.length){this.posts=null;return}
  this.posts=p.after14.map(({offset,p},i)=>{
   let rack=this.posts?.[i];
   if(rack)rack.set(p,now);else rack=new Rack(this.sr,p);
   rack.resetTime(this.ms+offset);return rack
  })
 }
 ceiling(peak,max){
  const target=peak>max?max/peak:1;
  this.limiterGain=target<this.limiterGain?target:this.limiterGain+(target-this.limiterGain)*this.recovery;
  return this.limiterGain
 }
 set(p,immediate=false){this.p=p;this.post14(p,immediate);this.i.i=0;if(immediate){Object.assign(this.v,p);this.remaining=0}else{this.remaining=Math.max(1,Math.round(this.sr*.015))} }
 reduction20(){
  const result={compressor:0,sibilance:0,noise:0,limiter:0};
  const add=x=>{
   const p=x.p;
   if(p.mix14>0){
    if(p.compRatio>1)result.compressor+=x.gr20||0;
    if(p.deess&&x.ess20)result.sibilance+=-20*Math.log10(Math.max(.0001,x.ess20.gain));
    if(p.denoise&&x.noise20)result.noise+=x.noise20.reduction;
    if(p.limitDb<0||x.master)result.limiter+=-20*Math.log10(Math.max(.0001,x.limiterGain))
   }
   x.before?.forEach(add);x.posts?.forEach(add)
  };
  add(this);return result
 }
 resetTime(ms){this.ms=ms;this.i.i=0;this.before?.forEach(x=>x.resetTime(ms));this.posts?.forEach((rack,i)=>rack.resetTime(ms+this.p.after14[i].offset))}
 process(inL,inR,outL,outR,n,sideL=null,sideR=null){
  if(this.before)for(const fx of this.before){
   fx.render(inL,inR,outL,outR,n,sideL,sideR);inL=outL;inR=outR
  }
  this.render(inL,inR,outL,outR,n,sideL,sideR);
  if(this.posts)for(const rack of this.posts)rack.process(outL,outR,outL,outR,n,sideL,sideR)
 }
 render(inL,inR,outL,outR,n,sideL,sideR){const p=this.p,v=this.v,sr=this.sr;
  if(!this.remaining && !p.keys?.length && !p.fadeInMs&&!p.fadeOutMs&&!p.joinIn&&!p.joinOut&&!p.denoise&&p.gateDb===-90&&!p.eq40&&!p.eq160&&!p.eq500&&!p.eq1500&&!p.eq4000&&!p.eq10000&&!p.eq80&&!p.eq250&&!p.eq800&&!p.eq2500&&!p.eq6500&&!p.eq14000&&!p.deess&&!p.lowDb&&!p.midDb&&!p.highDb&&p.compRatio===1&&!p.reverb&&!p.echo&&!p.pitch&&!p.cutLp&&!p.cutHp&&!p.trem&&!p.duckDb&&!p.drive&&!p.hiss&&!p.focus14&&!p.crush14&&!p.stageDb20&&!p.makeup20&&!p.air20&&!p.width20&&!p.ring20&&!p.notch20&&!p.pan20&&!p.chorus20&&!p.jitter20&&!p.level20){
    const g=amp(p.gainDb+p.normDb),l=g*Math.min(1,1-p.pan),r=g*Math.min(1,1+p.pan),lim=amp(p.limitDb),limit=this.master||p.mix14>0&&p.limitDb<0;
    for(let i=0;i<n;i++){let x=(inL?.[i]||0)*l,y=(inR?.[i]??inL?.[i]??0)*r;if(limit){const peak=Math.max(Math.abs(x),Math.abs(y));const safe=this.ceiling(peak,lim);x*=safe;y*=safe}outL[i]=x;outR[i]=y}this.ms+=n*1000/sr;return
  }
  // Small coefficient tiles interpolate an edited parameter into the audio thread over 15 ms.
  let lastDb=Infinity,linear=1;
  for(let i=0;i<n;){const block=Math.min(n-i,this.remaining?16:128),rem=this.remaining;
   if(rem){const q=Math.min(1,block/rem);for(let k in defs)v[k]+=(p[k]-v[k])*q;this.remaining=Math.max(0,rem-block)}
   let loG=amp(v.lowDb),miG=amp(v.midDb),hiG=amp(v.highDb),ng=amp(v.gateDb),th=amp(v.thresholdDb),ceil=amp(v.limitDb),panL=Math.min(1,1-v.pan),panR=Math.min(1,1+v.pan),gainN=amp(v.normDb);
   let pitch=v.pitch,up=2**(pitch/12),win=Math.round(sr*.05),room=v.reverb,echo=v.echo,del=Math.max(1,Math.round(sr*v.delayMs/1000)),duckA=1-Math.exp(-1/(sr*v.duckAttackMs*.001)),duckR=1-Math.exp(-1/(sr*v.duckReleaseMs*.001));
   if(echo&&!this.delay)this.delay=[new Float32Array(sr*12+1),new Float32Array(sr*12+1)];if(room){
    if(!this.ring){this.room=new Chamber(sr);this.ring=[new Float32Array(sr+4),new Float32Array(sr+4)]}
    this.room.configure(v.roomSize,v.decay,v.damping06,v.spread06)
   }if(pitch&&!this.pitchRing)this.pitchRing=[new Float32Array(win*2+16),new Float32Array(win*2+16)];
   let hpA=v.cutHp?1-Math.exp(-2*Math.PI*v.cutHp/sr):0,lpA=v.cutLp?1-Math.exp(-2*Math.PI*v.cutLp/sr):0,fl=this.factors,s0=this.state[0],s1=this.state[1];
   const bands=bands19(v,sr,this.bands19,s0,s1),rise=1-Math.exp(-1000/(sr*v.attack19)),fall=1-Math.exp(-1000/(sr*v.release19));
   const gateFloor=amp(-v.gateRange20),startKnee=th*amp(-.5*v.knee20),make=amp(v.makeup20),outStage=amp(v.stageDb20);
   const powerUp=coeff20(sr,26),powerDown=coeff20(sr,390),faster=coeff20(sr,72),slower=coeff20(sr,450);
   if(v.denoise||v.focus14)this.noise20??=new Speech20(sr);
   if(v.deess){this.ess20??=new Sibilance20(sr);this.ess20.configure(v)}
   if(v.notch20>40)this.hum20??=new Hum20(sr);
   const mod=v.ring20||v.pan20||v.width20||v.chorus20||v.jitter20;
   if(mod)this.mod20??=new Mod20(sr);
   const eq=(x,s)=>{
    s.lo+=fl[0]*(x-s.lo);s.mi+=fl[1]*(x-s.mi);
    let y=s.lo*loG+(s.mi-s.lo)*miG+(x-s.mi)*hiG;
    if(hpA){const h=y-s.hp;s.hp+=hpA*h;y=h*(1-hpA*.5)}
    if(lpA){s.lp+=lpA*(y-s.lp);y=s.lp}
    if(bands)y=filter19(y,this.bands19,s.eq);
    if(v.air20){s.ex+=fl[1]*(y-s.ex);y+=.18*v.air20*Math.tanh(6*(y-s.ex))}
    return y
   };
   for(let lim=i+block;i<lim;i++,this.ms+=1000/sr){
    let L=inL?.[i]||0,R=inR?.[i]??L,t=this.ms;
    const dryL=L,dryR=R;
    for(const stage of p.chain||stages)switch(stage){
    case 'tone':
    if(v.notch20>40){const hz=v.notch20>55?60:50;L=this.hum20.notch(L,0,hz);R=this.hum20.notch(R,1,hz)}
    if(v.denoise||v.focus14){const processor=this.noise20;processor.step(L,R,v.denoise,v.focus14);L=processor.left;R=processor.right}
    if(bands||loG!==1||miG!==1||hiG!==1||hpA||lpA||v.air20){L=eq(L,s0);R=eq(R,s1)}
    if(v.deess){this.ess20.step(L,R);L=this.ess20.left;R=this.ess20.right}
    break;case 'dynamics':
    let peak=Math.max(Math.abs(L),Math.abs(R));this.env+=(peak-this.env)*(peak>this.env?rise:fall);
    if(v.gateDb>-89.99){
     const x=Math.min(1,this.env/ng),to=gateFloor+(1-gateFloor)*x*x*(3-2*x);
     this.gate+=(to-this.gate)*(to>this.gate?this.eup:this.edown);
     L*=this.gate;R*=this.gate
    }
    if(v.compRatio>1){
     let reduction=0;
     if(this.env>startKnee){
      const over=20*Math.log10(this.env/th),knee=v.knee20;
      reduction=(1-1/v.compRatio)*(knee>.001&&over<knee/2?(over+knee/2)**2/(2*knee):over)
     }
     this.gr20=reduction;const g=amp(-reduction);L*=g;R*=g
    }else this.gr20=0;
    if(v.level20){
     const energy=(L*L+R*R)*.5;
     this.power20+=(energy-this.power20)*(energy>this.power20?powerUp:powerDown);
     const target=this.power20>.00004?clamp(.115/Math.sqrt(this.power20),.32,3.3,1):1;
     this.lev20+=(target-this.lev20)*(target<this.lev20?faster:slower);
     const g=1+v.level20*(this.lev20-1);
     L*=g;R*=g
    }
    if(v.makeup20){L*=make;R*=make}
    break;case 'pitch':
    if(Math.abs(pitch)>.00001){let rings=this.pitchRing,len=rings[0].length,j=this.ppos,ph=this.phase;this.phase=(ph+Math.abs(up-1)/win)%1;let pv=(x,r)=>{r[j]=x;let read=theta=>{let d=3+win*(up>1?1-theta:theta),i0=Math.floor(d),f=d-i0;return r[(j-i0+len)%len]*(1-f)+r[(j-i0-1+len)%len]*f},w=.5-.5*Math.cos(2*Math.PI*ph);return w*read(ph)+(1-w)*read((ph+.5)%1)};L=pv(L,rings[0]);R=pv(R,rings[1]);this.ppos=(j+1)%len}
    break;case 'echo':
    if(echo){
     const j=this.epos,len=this.delay[0].length;
     let mix=0,wetL=0,wetR=0,gain=1;
     for(let k=1;k<=Math.round(v.repeats);k++){
      const at=(j-k*del+len)%len;
      const dl=this.delay[0][at],dr=this.delay[1][at],pan=v.ping06,mono=.5*(dl+dr);
      wetL+=(dl*(1-pan)+(k%2?mono*pan:0))*gain;
      wetR+=(dr*(1-pan)+(k%2?0:mono*pan))*gain;mix+=gain;gain*=.55
     }
     this.delay[0][j]=L;this.delay[1][j]=R;this.epos=(j+1)%len;
     L+=echo*(wetL/mix-L);R+=echo*(wetR/mix-R)
    }
    break;case 'room':
    if(room){
     const delay=sr*v.roomSize,len=this.ring[0].length,j=this.rpos;
     this.room.step(L,R);
     const space=(x,b,ch)=>{
      const tap=t=>b[(j-Math.round(delay*t*(1+(ch?1:-1)*v.spread06*.113))+len)%len];
      const wet=.31*tap(.011)+.26*tap(.017)+.19*tap(.029)+.13*tap(.037)+.07*tap(.053)+.04*tap(.071);
      const filtered=this.damped[ch]=wet+(this.damped[ch]-wet)*v.damping06;
      b[j]=x;
      const late=ch?this.room.outR:this.room.outL;
      return x+room*(.69*filtered+.56*late-x)
     };
     L=space(L,this.ring[0],0);R=space(R,this.ring[1],1);this.rpos=(j+1)%len
    }
    break;case 'voice':
    if(mod){this.mod20.step(L,R,v);L=this.mod20.left;R=this.mod20.right}
    if(v.drive){let g=1+9*v.drive;L=Math.tanh(L*g)/Math.sqrt(g);R=Math.tanh(R*g)/Math.sqrt(g)}
    if(v.crush14){
      const scale=2**(15-8*v.crush14);
      L=Math.round(L*scale)/scale;R=Math.round(R*scale)/scale
    }
    if(v.hiss){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;const noise=v.hiss*(this.seed/2147483648-1);L+=noise;R+=noise}
    if(v.trem){let g=1-v.trem*.5*(1-Math.sin(2*Math.PI*v.tremHz*t/1000));L*=g;R*=g}
    }
    if(v.stageDb20){L*=outStage;R*=outStage}
    if(v.mix14<1){L=dryL+(L-dryL)*v.mix14;R=dryR+(R-dryR)*v.mix14}
    let db=p.keys?.length?autoDb(p,t,this.i):v.gainDb;if(db!==lastDb){linear=amp(db);lastDb=db}let g=linear*gainN;
    if(v.fadeInMs||v.fadeOutMs)g*=fadeLevel(p,t,v);
    if(p.joinIn>0&&t<p.joinIn)g*=Math.sin(Math.PI*.5*clamp(t/p.joinIn,0,1));if(p.joinOut>0&&t>p.duration-p.joinOut)g*=Math.sin(Math.PI*.5*clamp((p.duration-t)/p.joinOut,0,1));
    if(v.duckDb&&sideL){let d=Math.max(Math.abs(sideL[i]||0),Math.abs(sideR?.[i]||0));this.denv+=(d-this.denv)*(d>this.denv?this.eup:this.edown);let to=amp(-v.duckDb*clamp((this.denv-.004)/.04,0,1));this.dgain+=(to-this.dgain)*(to<this.dgain?duckA:duckR);g*=this.dgain}
    L*=g*panL;R*=g*panR;if(this.master||v.mix14>0&&v.limitDb<-.001){let peak=Math.max(Math.abs(L),Math.abs(R));const safe=this.ceiling(peak,ceil);L*=safe;R*=safe}
    outL[i]=L;outR[i]=R;
   }
  }
 }
}
const api={frequencies:freqs19,features20,stages,Rack,settings,autoDb,fade,fadeLevel,defaults:defs};globalThis.ZeroAudioKernel=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
