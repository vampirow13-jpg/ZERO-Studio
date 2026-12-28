'use strict';
const assert=require('node:assert/strict'),K=require('../app/web/dsp05-kernel.js');
function signal(f,params,level=.4){
 const x=Float32Array.from({length:24000},(_,i)=>level*Math.sin(2*Math.PI*i*f/48000)),o=new Float32Array(x.length);
 const rack=new K.Rack(48000,K.settings({audio05:{studio19:params}}));rack.process(x,x,o,new Float32Array(o.length),x.length);
 assert(o.every(Number.isFinite));return 10*Math.log10(o.slice(12000).reduce((n,v)=>n+v*v,0)/12000)
}
const delta=(f,p)=>signal(f,p)-signal(f,{});
for(const f of [80,250,800,2500,6500,14000])for(const g of [-9,9])assert(Math.abs(g-delta(f,{['eq'+f]:g}))<.1);
const de={deess:1},hi=delta(8400,de),lo=delta(170,de),comp=delta(950,{thresholdDb:-28,compRatio:4}),lim=delta(500,{limitDb:-18});
console.log({hi,lo,comp,lim});assert(hi<-3&&Math.abs(lo)<.15&&comp<-9&&lim<-7);
assert(Math.abs(delta(1000,{gainDb:6})-6)<.01);assert(Math.abs(delta(1000,{enabled:false,gainDb:6}))<.01);
assert(Math.abs(delta(1000,{normalize:true,targetLufs:-16,measuredLufs:-22})-6)<.01);
console.log('Audio OK');
