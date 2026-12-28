"""The version 0.5 mix path shares its processing kernel with the AudioWorklet.
Clip readers use the editor's normal FFmpeg timing graph. All intermediate PCM
is local, bounded in blocks and removed with the export's temporary directory."""
import json, math, os, re, shutil, subprocess, sys, threading, time
from pathlib import Path
BASE=Path(__file__).resolve().parent
def used(p):
    if isinstance(p.get('master'),dict) and p['master'].get('audio05'):return True
    if any((c.get('weather17') or {}).get('sound19') for c in p.get('clips',[]) if isinstance(c.get('weather17'),dict)):return True
    return any(x.get('solo') or bool(x.get('audio05')) for x in [*p.get('tracks',[]),*p.get('clips',[])])
def jsruntime():
    n=shutil.which('node')
    if n:return n,{}
    raise RuntimeError('Не найден Node.js для обработки звука и цвета. Добавьте node в PATH.')
def mix(p,paths,folder,start,end,progress,cancel,ffmpeg,render):
    import studio_joins
    sr=48000;assets={a['id']:a for a in p['assets']};trs={t['id']:t for t in p['tracks']};incoming,outgoing=studio_joins.layout(p['clips'],assets);solo={k for k,t in trs.items() if t.get('solo')}
    rows=[];atmos=[]
    for c in p['clips']:
        weather=c.get('weather17')
        if c.get('kind')=='effect' and isinstance(weather,dict) and weather.get('sound19'):
            track=trs[c['track']]
            if c.get('enabled') is False or c.get('muted') or track.get('hidden') or track.get('muted') or (solo and c['track'] not in solo):continue
            lo=max(start,c['start']);hi=min(end,c['start']+c['duration'])
            if hi>lo:
                atmos.append(dict(owner=dict(track=c['track'],duration=c['duration'],volume=max(-48,min(6,float(weather.get('db19',-9))))),
                                  mode19=weather['mode'],lo=round((lo-start)*48),size=round((hi-start)*48)-round((lo-start)*48),localMs=lo-c['start']+c.get('in',0)))
            continue
        # Pick the exact time-stretched source used by the monitor before creating the stem.
        speed=c.get('speed05') or {}
        if speed.get('proxy'):
            c={**c,'asset':speed['proxy'],'in':speed.get('offset',0),'speed':1}
            c.pop('speed05',None)
        a=assets.get(c.get('asset'),{});t=trs.get(c.get('track'),{})
        if c.get('enabled') is False or c.get('muted') or c.get('detach05') or t.get('muted') or solo and c['track'] not in solo or not (a.get('kind')=='audio' or a.get('kind')=='video' and a.get('hasAudio')):continue
        lo=max(start,c['start']);hi=min(end,c['start']+c['duration'])
        if hi>lo:rows.append((c,a,lo,hi))
    samples=round((end-start)*48);demand=8*(samples+sum(round((hi-lo)*48) for _,_,lo,hi in rows))
    if shutil.disk_usage(folder).free<demand+8*1024*1024:raise RuntimeError('Для точного аудиомикса недостаточно свободного места; сократите диапазон или освободите временный диск.')
    specs=atmos;out=folder/'zero-f32-out.raw';source_channels={}
    # Web Audio treats a mono source as equal left/right, not a centre-channel -3 dB downmix.
    from app import binary
    for c,ad,_,__ in rows:
        aid=ad['id']
        if aid not in source_channels:
            count=ad.get('audioChannels')
            if not isinstance(count,int) or count<1:
                res=subprocess.run([binary('ffprobe'),'-v','error','-protocol_whitelist','file,pipe','-select_streams','a:0','-show_entries','stream=channels','-of','default=nk=1:nw=1',paths[aid]],capture_output=True,timeout=20)
                try:count=int(res.stdout.strip())
                except ValueError:count=0
            source_channels[aid]=count
    for i,(c,asset,lo,hi) in enumerate(rows):
        if cancel():raise RuntimeError('Export cancelled')
        f=folder/('zstem-%04d.raw'%i);cc=dict(c);cc.pop('audio05',None);cc.pop('audio04',None);cc.pop('soundFx',None);cc.pop('join',None);cc.update(volume=0,fadeIn=0,fadeOut=0)
        tr=dict(trs[c['track']]);tr.pop('audio05',None);tr.pop('audio04',None);tr.pop('solo',None)
        sub={**p,'tracks':[tr],'clips':[cc],'assets':[asset],'captions':[],'markers':[]};sub.pop('master',None)
        offset=round((lo-start)*48);count=round((hi-start)*48)-offset
        if count<=0:continue
        render(sub,paths,dict(format='wav',start=lo,end=lo+count/48,_zeroDry=True,_mono05=source_channels[asset['id']]==1),str(f),lambda v:progress(.54*(i+v)/len(rows)),cancel,ffmpeg)
        specs.append(dict(file=str(f),owner={k:c[k] for k in ('id','track','duration','volume','fadeIn','fadeOut','audio04','audio05','soundFx') if k in c},lo=offset,size=count,localMs=lo-c['start'],joinIn=incoming.get(c['id'],(None,0))[1],joinOut=outgoing.get(c['id'],0)))
    meter=folder/'zero-mix.progress';plan=folder/'zero-mix.json';plan.write_text(json.dumps(dict(progress=str(meter),clips=specs,samples=samples,tracks=p['tracks'],master=p.get('master') or {},output=str(out),startMs=start),ensure_ascii=True),'utf-8')
    js,env=jsruntime()
    with (folder/'zmix-error.txt').open('wb') as e:
        cmd=subprocess.Popen([js,str(BASE/'dsp05-worker.cjs'),str(plan)],env={**os.environ,**env},stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=e)
        try:
            while cmd.poll() is None:
                if cancel():raise RuntimeError('Export cancelled')
                try:progress(.54+.46*min(1,float(meter.read_text())))
                except (ValueError,OSError):pass
                time.sleep(.045)
        finally:
            if cmd.poll() is None:
                cmd.terminate()
                try:cmd.wait(2)
                except subprocess.TimeoutExpired:cmd.kill();cmd.wait()
    if cmd.returncode or not out.is_file() or out.stat().st_size!=samples*8:raise RuntimeError('Ошибка звукового экспорта: '+(folder/'zmix-error.txt').read_text('utf8',errors='replace')[-450:])
    return out
_measure_gate=threading.BoundedSemaphore(1)
def measure(v,state,binary,job=None):
    asset=v.get('asset')
    if not isinstance(asset,str) or asset not in state.paths:raise ValueError('Нет такого источника звука')
    def ms(k):
        x=v.get(k,0)
        if not isinstance(x,(int,float)) or not math.isfinite(x) or not 0<=x<=86400000:raise ValueError('Некорректный диапазон измерения')
        return x
    offset=ms('start');length=ms('length');dur=state.registry[asset].get('duration') or 0
    if dur<=offset:raise ValueError('Нет звука в этом диапазоне')
    span=min(length or dur,dur-offset);cache=state.tmp/'loudness05';cache.mkdir(exist_ok=True)
    f=cache/(asset+'-'+str(round(offset))+'-'+str(round(span))+'-20.json')
    if f.is_file():return json.loads(f.read_bytes())
    if not _measure_gate.acquire(blocking=False):raise ValueError('Анализ громкости уже выполняется')
    try:
        # Dual mono matches the gain/power in the stereo timeline. Standard EBU R128 integration.
        args=[binary('ffmpeg'),'-hide_banner','-nostdin','-v','info','-protocol_whitelist','file,pipe','-ss',str(offset/1000),'-i',state.paths[asset],'-t',str(max(.4,span/1000)),'-map','0:a:0','-vn','-af',f'atrim=end={span/1000},apad=whole_dur=0.4,loudnorm=I=-16:TP=-1:LRA=11:dual_mono=true:print_format=json','-f','null','-']
        if job is None:
            res=subprocess.run(args,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=max(15,min(900,span/6000+15)));stderr=res.stderr;code=res.returncode
        else:
            import tempfile
            args[-1:-1]=['-progress','pipe:1','-nostats']
            with tempfile.TemporaryFile() as errors:
                proc=subprocess.Popen(args,stdout=subprocess.PIPE,stderr=errors,stdin=subprocess.DEVNULL,text=True);job['proc']=proc
                try:
                    for line in proc.stdout:
                        if job['cancel']:raise ValueError('Анализ отменён')
                        if line.startswith('out_time_us='):
                            try:job['progress']=min(.999,max(0,int(line.split('=',1)[1])/(span*1000)))
                            except ValueError:pass
                    code=proc.wait()
                    if job['cancel']:raise ValueError('Анализ отменён')
                    errors.seek(0);stderr=errors.read()[-30000:]
                finally:
                    if proc.poll() is None:
                        proc.terminate()
                        try:proc.wait(2)
                        except subprocess.TimeoutExpired:proc.kill();proc.wait()
                    job['proc']=None;proc.stdout.close()
        m=re.search(r'\{\s*"input_i"\s*:.*?\}',stderr.decode('utf8','replace'),re.S)
        if code or not m:raise ValueError('Не удалось измерить громкость исходника')
        stats=json.loads(m[0]);lufs=float(stats['input_i']);peak=float(stats['input_tp'])
        if not math.isfinite(lufs) or not math.isfinite(peak):raise ValueError('В отрезке нет измеримой громкости (тишина или слишком тихий сигнал)')
        lra=float(stats.get('input_lra',0))
        result=json.dumps({'measuredLufs':lufs,'peakDb':peak,'rangeLu':lra if math.isfinite(lra) else 0,'short20':span<400,'start':offset,'length':span}).encode();tmp=f.with_suffix('.tmp');tmp.write_bytes(result);os.replace(tmp,f);return json.loads(result)
    finally:_measure_gate.release()

def handle(h,key,q,state,body,binary,validate):
    import uuid
    prefix='/api/zero/dsp/'
    if not key.startswith(prefix):return False
    action=key[len(prefix):];post=h.command=='POST'
    if action=='measure' and post:
        h.sendb(json.dumps(measure(json.loads(body),state,binary)).encode());return True
    with state.lock:
        if not hasattr(state,'z05_lufs'):state.z05_lufs={}
        jobs=state.z05_lufs
        if action=='start' and post:
            if any(j['status']=='running' for j in jobs.values()):raise ValueError('Анализ громкости уже выполняется')
            if len(jobs)>=12:jobs.pop(next(iter(jobs)))
            data=json.loads(body);jid=uuid.uuid4().hex;j=jobs[jid]={'id':jid,'status':'running','progress':0,'cancel':False,'proc':None}
            def run():
                try:
                    result=measure(data,state,binary,j)
                    j.update(status='cancelled' if j['cancel'] else 'done',result=result,progress=1)
                except Exception as e:j.update(status='cancelled' if j['cancel'] else 'error',error=str(e))
            threading.Thread(target=run,name='ZERO-LUFS',daemon=True).start()
        elif action in ('job','cancel'):
            jid=q.get('id',[''])[0]
            if not re.fullmatch('[a-f0-9]{32}',jid) or jid not in jobs:raise ValueError('Неизвестный анализ')
            j=jobs[jid]
            if action=='cancel' and post:
                j['cancel']=True
                if j.get('proc') is not None and j['proc'].poll() is None:
                    try:j['proc'].terminate()
                    except OSError:pass
        else:return False
        h.sendb(json.dumps({k:v for k,v in j.items() if k not in ('cancel','proc')},ensure_ascii=False).encode());return True
