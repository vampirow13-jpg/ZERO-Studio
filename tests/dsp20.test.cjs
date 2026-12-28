'use strict';
const K=require('../app/web/dsp05-kernel.js'),assert=require('node:assert/strict');
const sr=48000;
let seed=82493;
const sine=(f,i)=>Math.sin(2*Math.PI*i*f/sr);
const src=fn=>Float32Array.from({length:sr*2},(_,i)=>fn(i));
const noise=src(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296-.5)*.068);
const tone=f=>src(i=>.26*sine(f,i));
const speech=src(i=>i>=sr*.62&&i<sr*1.67?(.24+.11*sine(4,i))*(sine(196,i)+.46*sine(588,i)+.28*sine(1520,i)+.19*sine(2500,i)):0);
const mixed=src(i=>speech[i]+noise[i]);
const db=x=>20*Math.log10(Math.max(x,1e-11));
function rms(x,a=.45,b=.56){let sum=0;for(let i=Math.round(a*sr);i<Math.round(b*sr);i++)sum+=x[i]**2;return Math.sqrt(sum/Math.round((b-a)*sr))}
function run(x,opts,n=128,right=x){
 const l=new Float32Array(x.length),r=new Float32Array(x.length),rack=new K.Rack(sr,K.settings({audio05:opts}));
 for(let i=0;i<x.length;i+=n)rack.process(x.subarray(i),right.subarray(i),l.subarray(i),r.subarray(i),Math.min(n,x.length-i));
 assert(l.every(Number.isFinite)&&r.every(Number.isFinite));return l
}
const delta=(x,p,a,b)=>+(db(rms(run(x,p),a,b))-db(rms(x,a,b))).toFixed(2);
const v=run(mixed,{denoise:.9}),dry=run(mixed,{});assert.deepEqual(mixed,dry);
const noiseDb=db(rms(v))-db(rms(mixed)),voiceDb=db(rms(v,.7,1.53))-db(rms(mixed,.7,1.53));
const gains={noiseDb,voiceDb,focus:delta(speech,{focus14:1},.82,1.58),ess:delta(tone(6400),{deess:.9,essHz19:6400,essDb19:-29}),low:delta(tone(200),{deess:1}),hum:delta(tone(50),{notch20:50}),dynamic:delta(tone(775),{compRatio:3.7,thresholdDb:-24})};
console.log(gains);
const x=run(mixed,{input20:{focus14:.85,denoise:.7},studio19:{eq80:2,compRatio:3,level20:.88,deess:.7,limitDb:-2}});
const y=run(mixed,{input20:{focus14:.85,denoise:.7},studio19:{eq80:2,compRatio:3,level20:.88,deess:.7,limitDb:-2}},4096);
assert.deepEqual(x,y);console.log('Preview/export parity OK');
for(const f of K.frequencies){
 const x=tone(f),d=delta(x,{['eq'+f]:9});assert(Math.abs(d-9)<.18,f+' Hz '+d)
}
console.log(K.frequencies.length,'EQ bands OK');
assert(gains.noiseDb<-8);assert(gains.voiceDb>-1.8);assert(gains.focus>1);assert(gains.ess<-8);assert(Math.abs(gains.low)<.2);assert(gains.hum<-28);assert(gains.dynamic<-4);
