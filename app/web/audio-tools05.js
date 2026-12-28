/* Local voice takes and onset detection. A microphone is never requested before a deliberate click. */
(()=>{'use strict';const L=(a,b)=>tr(a,b),n=(tag,text='')=>{let e=document.createElement(tag);e.textContent=text;return e},button=(s,fn)=>{let b=n('button',s);b.type='button';b.onclick=fn;return b},opt=(s,k,text)=>{let o=n('option',text);o.value=k;s.append(o)},label=(text,c)=>{let l=n('label',text);l.append(c);return l},put=(id,title,fn)=>{let b=button(title,fn);b.id=id;document.querySelector('#toolsDrop').append(b);return b};
function dialog(cl,title){let d=n('dialog'),h=n('div'),b=n('div'),x=button('×',()=>d.close());d.className=cl;h.className='dialogHead';b.className='dialogBody';x.className='close';x.setAttribute('aria-label',L('Закрыть','Close'));h.append(n('h2',title),x);d.append(h,b);document.body.append(d);$('toolsDrop').hidden=true;d.showModal();d.addEventListener('close',()=>d.remove(),{once:true});return[d,b]}
function saved(was){if(was.state!==JSON.stringify(P)){push(was);local();$('undo').disabled=!undo.length;$('redo').disabled=!redo.length}}
const sound=c=>{let a=A.get(c?.asset);return a&&(a.kind==='audio'||a.hasAudio)},clampV=(v,a,b)=>Math.min(b,Math.max(a,v)),seconds=ms=>(ms/1000).toFixed(2);
let fav=new Set(),store='/api/zero/settings/favorite-sounds';fetch(store).then(r=>r.json()).then(v=>{if(Array.isArray(v.items)){fav=new Set(v.items);if(document.querySelector('.za-star'))window.rcStudio?.bin()}}).catch(()=>{});
function star(card,r,update){if(r.category!=='sfx')return;const b=button(fav.has(r.id)?'★':'☆',async e=>{e.stopPropagation();b.disabled=true;try{let v=await(await api(store,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:r.id,on:!fav.has(r.id)})})).json();fav=new Set(v.items);update()}catch(err){status(err.message);b.disabled=false}});b.className='za-star';b.title=L('Избранные звуки','Favorite sounds');b.setAttribute('aria-pressed',String(fav.has(r.id)));card.querySelector('.thumb')?.append(b)}
function marker(ts,tag='manual'){return{id:uid(),t:Math.max(0,Math.round(ts)),name:L('Бит','Beat'),color:'#e0a757',beat05:tag}}
function tap(){if($('zeroHome')&&!$('zeroHome').hidden||!D())return;const was=historyStep();let t=Math.max(0,Math.min(D(),snap(pos)));if(P.markers.some(m=>m.beat05&&Math.abs(m.t-t)<frame()/2))return;P.markers.push(marker(t));saved(was);timeline();status(L('Бит в позиции ','Beat at ')+time(t))}
async function findBeats(c,density,ac){let a=A.get(c.asset),lenSec=a.duration/1000;if(lenSec>300||!lenSec)throw Error(L('Анализируйте исходник длительностью до 5 минут.','Use a source no longer than five minutes.'));let res=await fetch('/media/'+encodeURIComponent(a.id),{signal:ac.signal});if(!res.ok)throw Error(L('Источник недоступен','Source unavailable'));const cap=48*1024*1024;if(+res.headers.get('Content-Length')>cap)throw Error(L('Для анализа выберите источник до 48 МиБ.','Choose a source up to 48 MiB.'));let chunks=[],reader=res.body.getReader(),bytes=0;for(;;){let{done,value}=await reader.read();if(done)break;if((bytes+=value.length)>cap){await reader.cancel();throw Error('48 MiB')}chunks.push(value)}let buf=await new Blob(chunks).arrayBuffer(),context=new OfflineAudioContext(1,1,16000),decoded=await context.decodeAudioData(buf);let ch=decoded.getChannelData(0),ch2=decoded.numberOfChannels>1?decoded.getChannelData(1):null,step=Math.max(1,Math.round(decoded.sampleRate*.010)),energy=[],prev=0,peak=0;
 for(let p=0;p<ch.length;p+=step){if(ac.signal.aborted)throw Error(L('Отменено','Cancelled'));let tot=0;for(let j=p;j<Math.min(p+step,ch.length);j++){let v=ch2?.[j]??ch[j];tot+=(ch[j]*ch[j]+v*v)*.5}let rms=Math.sqrt(tot/step),d=Math.max(0,rms-.78*prev);energy.push(d);peak=Math.max(d,peak);prev=rms;if(!(energy.length%400))await new Promise(r=>setTimeout(r,0))}
 let candidates=[],frac={low:.3,normal:.17,high:.09}[density],gap={low:.65,normal:.32,high:.17}[density];for(let i=0;peak>.0005&&i<energy.length;i++){let v=energy[i],avg=0;for(let k=Math.max(0,i-22);k<i;k++)avg+=energy[k];avg/=22;if(v>peak*frac&&v>avg*2+.0003&&v>=(energy[i-1]||0)&&v>(energy[i+1]||0))candidates.push([i*step/decoded.sampleRate*1000,v])}
 let off=c.in||0,end=window.ZeroSpeed?.sourceAt?.(c,c.duration)??(off+c.duration*(c.speed||1)),last=-Infinity,kept=[];for(let [st,v] of candidates)if(st>=off&&st<end){let t;if(window.ZeroSpeed?.sourceAt){let lo=0,hi=c.duration;for(let it=0;it<22;it++){let m=(lo+hi)/2;if(ZeroSpeed.sourceAt(c,m)<st)lo=m;else hi=m}t=(lo+hi)/2}else t=(st-off)/(c.speed||1);if(t-last>=gap*1000){kept.push([t,v]);last=t}else if(v>kept.at(-1)?.[1]){kept[kept.length-1]=[t,v];last=t}}
 return kept.map(([t])=>marker(c.start+t,'dsp:'+c.id))}
function beats(){let c=C();if(!c||!sound(c)||c.detach05||T(c.track)?.locked){
 const [d,h]=dialog('za-beats',L('Биты и ритм','Beat markers'));
 const list=P.clips.filter(v=>sound(v)&&!v.detach05&&!T(v.track)?.locked);
 h.append(n('p',list.length?L('Выберите фрагмент для анализа','Choose a clip to analyse'):L('Добавьте звук или видео со звуком на свободную дорожку.','Add audio or a video with sound to an unlocked track.')));
 for(const v of list)h.append(button(time(v.start)+' · '+A.get(v.asset).name,()=>{d.close();tlSelected(v);beats()}));
 if(!list.length)h.append(button(L('Открыть раздел звука','Open audio library'),()=>{d.close();rcStudio.selectCategory('audio')}));
 return
}let[d,b]=dialog('za-beats',L('Биты и прилипание','Beat markers & snapping')),s=n('select'),note=n('small',L('Анализ огибающей выбранного фрагмента. Индивидуальные пики, не сетка BPM.','Detect onsets in the selected segment, not a constant BPM grid.'));for(let [k,ru,en] of [['low','Редко','Sparse'],['normal','Обычно','Normal'],['high','Часто','Dense']])opt(s,k,L(ru,en));s.value='normal';let ac=new AbortController(),project=P;d.onclose=()=>ac.abort();let go=button(L('Найти биты','Find beats'),async()=>{go.disabled=true;note.textContent=L('Анализируем…','Analyzing…');try{let m=await findBeats(c,s.value,ac);if(ac.signal.aborted||P!==project||!P.clips.includes(c))return;let was=historyStep();P.markers=P.markers.filter(v=>v.beat05!=='dsp:'+c.id).concat(m);saved(was);timeline();note.textContent=L('Найдено меток: ','Markers found: ')+m.length}catch(e){note.textContent=e.message}finally{go.disabled=false}});b.append(label(L('Плотность','Density'),s),go,note,n('small',L('Вручную: Shift+M во время воспроизведения. Магнитная привязка использует эти метки.','Manual: Shift+M during playback. Beat markers are snap targets.')))}
function wav(parts,len,sr){let ab=new ArrayBuffer(44+len*2),v=new DataView(ab);let str=(off,s)=>{for(let i=0;i<s.length;i++)v.setUint8(off+i,s.charCodeAt(i))};str(0,'RIFF');v.setUint32(4,36+len*2,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,len*2,true);let i=44;for(let p of parts)for(let f of p){v.setInt16(i,Math.round(clampV(f,-1,1)*(f<0?32768:32767)),true);i+=2}return new Blob([ab],{type:'audio/wav'})}
window.ZeroWav17=wav;
function voice(){const project=P,selected=C(),replace=selected&&T(selected.track)?.kind==='audio'&&!T(selected.track)?.locked;
 const [d,b]=dialog('za-record',L('Голос за кадром','Record voiceover')),devices=n('select'),meter=n('meter'),gain=n('input'),monitor=n('input'),mute=n('input'),count=n('select'),mode=n('select'),note=n('small',L('Разрешение на микрофон запрашивается только после нажатия «Проверить вход».','Microphone permission is requested only after Check input.'));opt(devices,'',L('Системный микрофон','System microphone'));if(window.ZeroSettings?.values.inputId){opt(devices,ZeroSettings.values.inputId,L('Выбранный вход ZERO','Selected ZERO input'));devices.value=ZeroSettings.values.inputId}gain.type='range';gain.min=-24;gain.max=12;gain.value=0;monitor.type=mute.type='checkbox';mute.checked=true;meter.min=0;meter.max=1;for(let t of [0,3,5])opt(count,t,String(t));count.value=3;opt(mode,'new',L('Новая дорожка с курсора','New track at playhead'));if(replace)opt(mode,'replace',L('Перезаписать выбранный фрагмент','Retake selected audio clip'));
 let ctx,stream,node,hp,source,parts=[],total=0,state='idle',armed=false,timer=null,epoch=0,atMs=0,until=0,closed=false,muted=false,sr=48000;const cap=600;let stop=()=>{if(state==='rec'){state='save';btnStop.disabled=true;node.port.postMessage({stop:true})}};
 async function release(){if(muted){ZeroDSP.setMonitorMute05(false);muted=false}if(timer)clearInterval(timer);timer=null;node?.disconnect();source?.disconnect();hp?.disconnect();stream?.getTracks().forEach(t=>t.stop());stream=null;if(ctx){const old=ctx;ctx=null;await old.close().catch(()=>{})}node=null;armed=false}
 async function arm(){if(state==='rec'||state==='save'||state==='count')return;let token=++epoch;await release();if(closed||token!==epoch)return;state='arm';check.disabled=true;try{if(!navigator.mediaDevices)throw Error(L('Устройство записи недоступно','Capture unavailable'));let st=await navigator.mediaDevices.getUserMedia({audio:{...(devices.value?{deviceId:{exact:devices.value}}:{}),echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});if(closed||token!==epoch){st.getTracks().forEach(t=>t.stop());return}stream=st;const liveTrack=st.getAudioTracks()[0];liveTrack.addEventListener('ended',async()=>{if(closed||stream!==st)return;const had=total,nm=liveTrack.label||L('Аудиовход','Audio input');epoch++;state='idle';armed=false;btnRec.disabled=btnStop.disabled=true;mode.disabled=count.disabled=false;await release();parts=[];total=0;note.textContent=L('Микрофон отключён: ','Microphone disconnected: ')+nm+'. '+(had?L('Незавершённый дубль не добавлен. ','The unfinished take was not added. '):'')+L('Монтаж сохранён. Подключите устройство и нажмите «Проверить вход».','The edit is unchanged. Reconnect and click Check input.');ZeroSettings.logIssue(note.textContent)},{once:true});ctx=new AudioContext({sampleRate:48000,latencyHint:'interactive'});await ctx.audioWorklet.addModule('/mic05-worklet.js');if(ctx.setSinkId&&window.ZeroSettings?.values.outputId)await ctx.setSinkId(ZeroSettings.values.outputId).catch(()=>{});if(closed||token!==epoch)return;await ctx.resume();sr=ctx.sampleRate;source=ctx.createMediaStreamSource(st);node=new AudioWorkletNode(ctx,'zero-mic',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});hp=ctx.createGain();hp.gain.value=monitor.checked?1:0;source.connect(node).connect(hp).connect(ctx.destination);node.port.postMessage({gain:10**(+gain.value/20)});node.port.onmessage=async e=>{if(e.data.peak!=null)meter.value=Math.min(1,e.data.peak);if(e.data.pcm){let data=e.data.pcm,remain=until-total;if(remain>0){let use=data.length>remain?data.slice(0,remain):data;total+=use.length;parts.push(use)}if(total>=until)stop()}if(e.data.done){if(muted){ZeroDSP.setMonitorMute05(false);muted=false}if(closed)return;try{let media=wav(parts,total,sr);parts=[];if(!total)throw Error(L('Дубль пуст','Take is empty'));let name=L('Дубль-','Take-')+new Date().toISOString().replace(/[:.]/g,'-')+'.wav';let a=await(await api('/api/import?name='+encodeURIComponent(name),{method:'POST',body:media})).json();if(closed||P!==project)return;let was=historyStep();let track=id=>P.tracks.find(v=>v.id===id);if(mode.value==='replace'&&(!P.clips.includes(selected)||track(selected.track)?.locked))throw Error(L('Исходный клип изменён. Запись находится в локальной медиатеке.','Target clip changed; recording remains in local media.'));if(!P.assets.some(q=>q.id===a.id))P.assets.push(a);
 if(mode.value==='replace'){let duration=Math.min(selected.duration,total*1000/sr),replacement={id:uid(),track:selected.track,asset:a.id,in:0,start:selected.start,duration};let index=P.clips.indexOf(selected);let tail=duration+frame()/2<selected.duration?window.ZeroEdit.slice(selected,duration,selected.duration-duration):null;if(tail){tail.id=uid();delete tail.linkId}P.clips.splice(index,1,replacement,...(tail?[tail]:[]));sel=replacement.id}else{let t={id:uid(),kind:'audio',name:L('Голос за кадром','Voiceover')};P.tracks.push(t);let clip={id:uid(),track:t.id,asset:a.id,in:0,start:atMs,duration:total*1000/sr};P.clips.push(clip);sel=clip.id}saved(was);refresh();note.textContent=L('Сохранено в монтаж: ','Added to edit: ')+seconds(total*1000/sr)+' '+L('с','s')}catch(err){note.textContent=err.message}finally{if(!closed){btnRec.disabled=false;state='ready';mode.disabled=count.disabled=false}}}};
 const current=st.getAudioTracks()[0].getSettings().deviceId;let all=await navigator.mediaDevices.enumerateDevices();devices.replaceChildren();opt(devices,'',L('Системный микрофон','System microphone'));for(let dev of all.filter(u=>u.kind==='audioinput'&&u.deviceId))opt(devices,dev.deviceId,dev.label||L('Аудиовход','Audio input'));devices.value=[...devices.options].some(o=>o.value===current)?current:'';armed=true;state='ready';btnRec.disabled=false;note.textContent=L('Вход готов. Для мониторинга используйте наушники.','Input ready. Wear headphones for monitoring.')}catch(e){if(!closed){note.textContent=e.message;await release();state='idle';btnRec.disabled=true}}finally{check.disabled=false}}
 async function record(){if(!armed||state!=='ready')return;state='count';btnRec.disabled=true;mode.disabled=count.disabled=true;parts=[];total=0;atMs=mode.value==='replace'?selected.start:snap(pos);until=Math.floor((mode.value==='replace'?Math.min(cap,selected.duration/1000):cap)*sr);const token=++epoch;let delay=+count.value;while(delay>0){note.textContent=L('Начало через ','Starting in ')+delay;await new Promise(r=>setTimeout(r,1000));if(closed||epoch!==token)return;delay--}if(mute.checked){ZeroDSP.setMonitorMute05(true);muted=true}node.port.postMessage({run:true});state='rec';btnStop.disabled=false;note.textContent=L('Запись…','Recording…');if(timer)clearInterval(timer);timer=setInterval(()=>{if(state==='rec')note.textContent=L('Запись · ','Recording · ')+seconds(total*1000/sr)+' '+L('с','s')},180)}
 const check=button(L('Проверить вход','Check input'),arm),btnRec=button(L('Записать','Record'),record),btnStop=button(L('Завершить дубль','Finish take'),stop);btnRec.disabled=btnStop.disabled=true;devices.onchange=()=>{if(armed)arm()};gain.oninput=()=>node?.port.postMessage({gain:10**(+gain.value/20)});monitor.onchange=()=>{if(hp)hp.gain.setTargetAtTime(monitor.checked?1:0,ctx.currentTime,.015)};d.onclose=()=>{closed=true;epoch++;release()};let bar=n('div');bar.className='za-tools';bar.append(check,btnRec,btnStop);b.append(label(L('Аудиовход','Input'),devices),label(L('Усиление, дБ','Gain, dB'),gain),meter,label(L('Отсчёт, с','Count-in, s'),count),label(L('Назначение','Destination'),mode),label(L('Мониторинг в наушниках','Headphone monitoring'),monitor),label(L('Заглушить проект во время записи','Mute project while recording'),mute),bar,note)}
// Quick timeline takes share the voice-over encoder and 48 kHz worklet.
let quick14=null;
window.record14=async trackId=>{
 if(quick14){quick14.finish();return}
 const dest=trackId?T(trackId):T(C()?.track);
 if(trackId&&(!dest||dest.kind!=='audio'||dest.locked))return;
 const ref=dest?.kind==='audio'&&!dest.locked?dest.id:null,project=P,start=snap(pos),sequence=P.mainSequenceId;
 window.ZeroAudioUI?.cancelLevel?.();stop();
 const bar=n('div');bar.id='take14';bar.setAttribute('role','region');bar.ariaLabel=L('Запись в таймлайн','Timeline recording');
 const info=n('b',L('Подключение…','Connecting…')),clock=n('output','00:00.00 / 10:00'),meter=n('meter'),line=n('canvas');
 line.width=460;line.height=28;meter.min=0;meter.max=1;meter.high=.92;meter.optimum=.65;
 const save=ZeroAudio14.button('stop',L('Завершить','Finish'),()=>finish(),true),cancel=ZeroAudio14.button('close',L('Отменить дубль','Discard take'),()=>dispose());
 save.id='stopTake14';cancel.id='cancelTake14';save.disabled=true;
 bar.append(ZeroAudio14.icon('mic'),info,clock,meter,line,save,cancel);
 if(window.Studio17)Studio17.takes(true);$('scroll').before(bar);$('mic14').classList.add('recording14');
 const sys=new AbortController(),max=10*60*48000,parts=[],painter=line.getContext('2d');
 let ctx,stream,source,pipe,sink,state='opening',total=0,disconnected=false;
 function release(){
  stream?.getTracks().forEach(t=>t.stop());source?.disconnect();pipe?.disconnect();sink?.disconnect();
  if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});ctx=null
 }
 function dispose(){
  if(state==='done')return;
  state='done';release();sys.abort();parts.length=0;quick14=null;bar.remove();if(window.Studio17&&P===project)Studio17.takes(true);$('mic14')?.classList.remove('recording14')
 }
 function finish(){
  if(state!=='record')return;
  state='saving';save.disabled=cancel.disabled=true;info.textContent=L('Сохранение…','Saving…');pipe.port.postMessage({stop:true})
 }
 function meterBar(buf){
  let peak=0;for(const v of buf)peak=Math.max(peak,Math.abs(v));
  meter.value=Math.min(1,peak);const height=Math.max(1,Math.min(28,28*Math.sqrt(peak)));
  painter.drawImage(line,-4,0);painter.clearRect(456,0,4,28);
  painter.fillStyle=peak>.98?'#ff7569':peak>.75?'#fdc976':'#77e4bf';painter.fillRect(456,14-height/2,3,height);
  const s=total/48000;clock.value=String(Math.floor(s/60)).padStart(2,'0')+':'+(s%60).toFixed(2).padStart(5,'0')+' / 10:00'
 }
 const packet=async({data})=>{
  if(state==='done')return;
  if(data.pcm){
   const buf=data.pcm.subarray(0,Math.max(0,max-total));parts.push(buf);total+=buf.length;
   meterBar(buf);if(total>=max)finish()
  }
  if(!data.done)return;
  try{
   release();
   if(total<2400)throw Error(L('Слишком короткий дубль','Take too short'));
   const name=L('Микрофон ','Mic ')+new Date().toISOString().replace(/[:.]/g,'-')+'.wav';
   const a=await(await api('/api/import?name='+encodeURIComponent(name),{method:'POST',body:wav(parts,total,48000)})).json();
   if(P!==project||sequence!==P.mainSequenceId||state==='done')return;
   change(()=>{
    if(!P.assets.some(o=>o.id===a.id))P.assets.push(a);
    (P.takes17??=[]).push({id:uid(),asset:a.id,name:L('Дубль ','Take ')+(1+(P.takes17?.length||0)),at:start,track:ref})
   });
   status((disconnected?L('Микрофон отключён. ','Microphone disconnected. '):'')+L('Запись в панели дублей','Saved to takes'))
  }catch(e){status(e.message)}finally{dispose()}
 };
 quick14={finish};
 window.addEventListener('keydown',e=>{
  if(!['Escape','Space'].includes(e.code)||state==='saving'||e.repeat)return;
  e.preventDefault();e.stopImmediatePropagation();if(e.code==='Escape')dispose();else finish()
 },{capture:true,signal:sys.signal});
 window.addEventListener('pagehide',dispose,{once:true,signal:sys.signal});
 sys.signal.addEventListener('abort',()=>clearInterval(watch),{once:true});
 const watch=setInterval(()=>{if(P!==project||P.mainSequenceId!==sequence||ZeroHome.active)dispose()},200);
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error(L('Микрофон недоступен','No microphone'));
  const input=ZeroSettings.values.inputId;
  const st=await navigator.mediaDevices.getUserMedia({video:false,audio:{...(input?{deviceId:{exact:input}}:{}),echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  if(state==='done'){st.getTracks().forEach(t=>t.stop());return}
  stream=st;
  const audio=stream.getAudioTracks()[0];
  audio.addEventListener('ended',()=>{if(state==='record'){disconnected=true;finish()}else if(state==='opening')dispose()},{once:true});
  ctx=new AudioContext({sampleRate:48000,latencyHint:'interactive'});
  await ctx.audioWorklet.addModule('/mic05-worklet.js');if(state==='done')return;
  await ctx.resume();if(state==='done')return;
  source=ctx.createMediaStreamSource(st);
  pipe=new AudioWorkletNode(ctx,'zero-mic',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
  sink=ctx.createGain();sink.gain.value=0;source.connect(pipe).connect(sink).connect(ctx.destination);
  pipe.port.onmessage=packet;
  pipe.onprocessorerror=()=>{dispose();status(L('Ошибка записи микрофона','Microphone recording failed'))};
  info.textContent=L('Запись','Recording')+' · '+(ref?T(ref)?.name||'':'')+' '+time(start);info.title=audio.label;
  state='record';save.disabled=false;pipe.port.postMessage({run:true})
 }catch(e){
  if(state!=='done')status(L('Не удалось начать запись. ','Unable to start recording. ')+e.message);
  dispose()
 }
};
function audioShelf(side){let row=n('div');row.className='side-group04';row.append(button(L('Голос за кадром','Voiceover'),voice),button(L('Биты и ритм','Beat markers'),beats),button(L('Микшер','Mixer'),()=>ZeroAudioUI.openMixer(C()?.track)));side.append(row)}
put('zeroVoice05',L('Голос за кадром','Record voiceover'),voice);put('zeroBeats05',L('Биты и ритм','Beat markers'),beats);ZeroCmd.register({id:'tapBeat',title:{ru:'Отметить бит',en:'Tap beat'},shortcut:'Shift+M',enabled:()=>D()>0||L('Нет монтажа','No project clips'),run:tap,undo:true,group:'audio'});ZeroCmd.register({id:'analyzeBeats',title:{ru:'Найти биты',en:'Detect beats'},enabled:()=>!!sound(C())||L('Выберите звучащий клип','Select a sounding clip'),run:beats,undo:true,group:'audio'});ZeroCmd.register({id:'voiceTake',title:{ru:'Записать дубль',en:'Record voiceover'},run:voice,group:'audio'});window.ZeroAudioTools={audioShelf,star,isFavorite:r=>fav.has(r.id),voice,beats};
})();
