"""ZERO 0.5 • exact source-time integral, local cancellable speed renders.
Derived media are ordinary (portable) registered assets, never a reference to a scratch file."""
import json, math, os, re, tempfile, threading, hashlib, shutil, array, sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from fractions import Fraction
from reverse05 import Job, Aborted, digest

def val(x,lo,hi):
    if isinstance(x,bool) or not isinstance(x,(float,int)) or not math.isfinite(x) or not lo<=x<=hi:raise ValueError('Число вне поддерживаемого диапазона')
    return float(x)
def xy(points):
    if not isinstance(points,list) or not 2<=len(points)<=18:raise ValueError('Нужно от 2 до 18 точек скорости')
    if any(not isinstance(i,dict) or 't' not in i or 'rate' not in i for i in points):raise ValueError('Некорректная точка скорости')
    pts=[(val(i['t'],0,28800000)/1000,val(i['rate'],.1,100)) for i in points]
    if pts[0][0]!=0 or any(b[0]-a[0]<.000001 for a,b in zip(pts,pts[1:])):raise ValueError('Проверьте порядок точек скорости')
    return pts
def area(K,t):
    s=0
    for (x,l),(y,r) in zip(K,K[1:]):
        d=max(0,min(t-x,y-x));s+=l*d+(r-l)*d*d/(2*(y-x))
        if t<=y:break
    return s
def segments(K):
    out=[];total=K[-1][0]
    for (x,l),(y,r) in zip(K,K[1:]):
        # Piecewise-mean tempo approximates the continuous curve; denser where slope is larger.
        n=1 if abs(l-r)<.000001 else max(1,min(64,math.ceil((y-x)/max(.18,total/144)),math.ceil(1+abs(math.log2(r/l))*36)))
        for i in range(n):out.append((x+(y-x)*i/n,x+(y-x)*(i+1)/n))
    return out
def inverse(K):
    # Laplace-style exact inverse of a positive linear velocity integral. Stable for falling ramps.
    src=0;branch=[]
    for (x,l),(y,r) in zip(K,K[1:]):
        dt=y-x;end=src+dt*(l+r)/2;d=f'(T-{src:.12f})';slope=(r-l)/dt
        v=f'{x:.12f}+'+(f'{d}/{l:.12f}' if abs(slope)<1e-11 else f'(2*{d})/({l:.12f}+sqrt(max(0,{l*l:.12f}+({2*slope:.12f})*{d})))')
        branch.append((end,v));src=end
    result=f'{K[-1][0]:.12f}+(T-{src:.12f})/{K[-1][1]:.12f}'
    for end,v in reversed(branch):result=f'if(lte(T,{end:.12f}),{v},{result})'
    return result
def tempo(rate,pitch):
    if not pitch:return [f'asetrate={max(1,round(rate*48000))}','aresample=48000']
    a=[]
    while rate>2.00000001:a+=['atempo=2'];rate/=2
    while rate<.49999999:a+=['atempo=0.5'];rate*=2
    a.append(f'atempo={max(.5,min(2,rate)):.10f}');return a

def bake(job,folder,path,meta,K,offset,fps,mode,pitch,binary):
    dst=Path(folder);source=str(path);d=K[-1][0];span=area(K,d);vo=meta.get('kind')=='video';au=meta.get('hasAudio') or meta.get('kind')=='audio'
    frames=max(1,math.ceil(d*float(fps)-1e-7));samples=max(1,round(d*48000));ff=[binary('ffmpeg'),'-hide_banner','-nostdin','-v','error','-y','-threads','2','-filter_threads','2']
    base=['-protocol_whitelist','file,pipe'];fstr=str(fps);sects=segments(K)
    if au and (samples*4)>shutil.disk_usage(dst).free*.6:raise ValueError('Недостаточно свободного места для промежуточного звука')
    if vo:
        if mode=='flow' and min(meta['width'],meta['height'])<32:raise ValueError('Для оптического потока нужно изображение хотя бы 32×32')
        job.set(.06,'Пересчёт видео: '+{'flow':'оптический поток','blend':'смешивание кадров','duplicate':'исходные кадры'}[mode])
        # Seek to the last presented source frame, including a partial first frame at a fractional source-in.
        vs=json.loads(job.proc([binary('ffprobe'),'-v','error',*base,'-select_streams','v:0','-show_entries','stream=avg_frame_rate,r_frame_rate','-of','json',source]))['streams'][0]
        try:srcfps=float(Fraction(vs.get('avg_frame_rate','0/1')));assert srcfps>0
        except (ValueError,ZeroDivisionError,AssertionError):srcfps=float(fps)
        left=max(0,math.floor(offset*srcfps+1e-6)/srcfps-.0000001);phase=max(0,offset-left)
        expr=inverse(K).replace('T',f'(PTS*TB-{phase:.12f})')
        filters=['settb=AVTB',f"setpts='max(0,({expr})/TB)'",'tpad=stop_mode=clone:stop_duration=2']
        if mode=='flow':filters.append(f'minterpolate=fps={fstr}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1')
        elif mode=='blend':filters.append(f'framerate=fps={fstr}:interp_start=0:interp_end=255:scene=24:flags=scd')
        filters.extend([f'fps={fstr}:round=up:start_time=0','pad=ceil(iw/2)*2:ceil(ih/2)*2','format=yuv420p'])
        job.proc(ff+base+['-ss',f'{left:.9f}','-t',f'{span+phase+.05:.9f}','-i',source,'-map','0:v:0','-an','-vf',','.join(filters),'-frames:v',str(frames),'-c:v','libx264','-crf','13','-preset','veryfast','-threads','2','-movflags','+faststart',dst/'v.mp4'])
    if au:
        # Exact output sample boundaries; 3ms overlap across independently time-stretched subranges.
        raw=dst/'mix.raw';prev=None;total=0
        with raw.open('wb') as f:
            for i,(a,b) in enumerate(sects):
                job.set(.44+.48*i/len(sects),f'Звук: {i+1} из {len(sects)}');start=area(K,a);rate=(area(K,b)-start)/(b-a)
                n=round(b*48000)-round(a*48000);cross=min(144,n);extra=144 if i+1<len(sects) else 0
                if not n:continue
                need=n+extra;part=dst/'part.raw';filters=['aresample=48000']+(['pan=stereo|c0=c0|c1=c0'] if meta.get('audioChannels')==1 else ['aformat=channel_layouts=stereo'])+tempo(rate,pitch)+[f'apad=whole_len={need}',f'atrim=end_sample={need}']
                job.proc(ff+base+['-ss',f'{offset+start:.9f}','-t',f'{(b-a)*rate+.09*max(1,rate):.9f}','-i',source,'-map','0:a:0','-vn','-af',','.join(filters),'-ac','2','-ar','48000','-f','s16le',part])
                with part.open('rb') as rf:
                    front=array.array('h');front.frombytes(rf.read(4*cross))
                    if sys.byteorder!='little':front.byteswap()
                    if prev is not None:
                        for k in range(cross):
                            alpha=(k+1)/(cross+1)
                            for ch in (0,1):front[2*k+ch]=round((1-alpha)*prev[2*k+ch]+alpha*front[2*k+ch])
                    if sys.byteorder!='little':front.byteswap()
                    f.write(front.tobytes());rem=4*(n-cross)
                    while rem:
                        s=rf.read(min(1<<20,rem))
                        if not s:raise ValueError('Неполный звуковой блок')
                        f.write(s);rem-=len(s)
                    prev=array.array('h');prev.frombytes(rf.read(extra*4))
                    if sys.byteorder!='little':prev.byteswap()
                total+=n
        if total!=samples:raise ValueError('Звуковая сетка потеряла отсчёты')
    job.set(.95,'Сохраняем автономный кэш');out=dst/('speed.mp4' if vo else 'speed.wav');args=ff[:]
    if vo:args+=['-i',dst/'v.mp4']
    if au:args+=['-f','s16le','-ar','48000','-ac','2','-i',dst/'mix.raw']
    if vo:args+=['-map','0:v:0','-c:v','copy']
    if au:args+=['-map',('1' if vo else '0')+':a:0','-c:a','aac' if vo else 'pcm_s16le']+(['-b:a','256k'] if vo else [])
    job.proc(args+(['-movflags','+faststart'] if vo else [])+[out]);return out,dict(frames=frames if vo else 0,samples=samples if au else 0,sourceSpanMs=span*1000,outputMs=d*1000,audioSections=len(sects) if au else 0)
def studio_voice20(job,folder,path,meta,K,offset,semitones,preserve,binary):
    """High-precision audio-only cache. Uses the bundled Rubber Band filter and exact sample grid."""
    if len(K)!=2 or abs(K[0][1]-K[1][1])>1e-6:
        raise ValueError('Для студийной обработки выберите постоянную скорость')
    rate=K[0][1]
    if not .25<=rate<=4:
        raise ValueError('Студийный темп поддерживается от 0,25 до 4×')
    samples=max(1,round(K[-1][0]*48000))
    if samples*6>shutil.disk_usage(folder).free*.65:
        raise ValueError('Недостаточно места для обработки звука')
    out=Path(folder)/'studio-voice.flac'
    multiplier=2**(semitones/12)*(1 if preserve else rate)
    job.set(.12,'Высота и темп голоса')
    # Trim before stretching, so samples outside a cut cannot spill into the next clip.
    filters=['aresample=48000','pan=stereo|c0=c0|c1=c0' if meta.get('audioChannels')==1 else 'aformat=channel_layouts=stereo',
             f'atrim=end_sample={max(1,round(area(K,K[-1][0])*48000))}', 'asetpts=PTS-STARTPTS',
             f'rubberband=tempo={rate:.9f}:pitch={multiplier:.9f}:formant=preserved:channels=together:transients=mixed:pitchq=quality',
             f'apad=whole_len={samples}',f'atrim=end_sample={samples}','asetpts=N/SR/TB']
    job.proc([binary('ffmpeg'),'-hide_banner','-nostdin','-v','error','-y','-threads','2','-filter_threads','2',
              '-protocol_whitelist','file,pipe','-ss',str(offset),'-t',str(area(K,K[-1][0])+.04),'-i',str(path),'-map','0:a:0','-vn',
              '-af',','.join(filters),'-ac','2','-ar','48000','-sample_fmt','s32','-c:a','flac','-compression_level','5',out])
    job.set(.94,'Проверка длительности звука')
    return out,dict(frames=0,samples=samples,sourceSpanMs=area(K,K[-1][0])*1000,outputMs=samples/48,audioSections=1)

class Pool:
    def __init__(self,s):
        self.s=s;self.jobs={};self.lock=threading.RLock();self.pool=ThreadPoolExecutor(max_workers=1,thread_name_prefix='zero-speed')
    def start(self,r,binary):
        aid=r.get('assetId');m=self.s.registry.get(aid) if isinstance(aid,str) else None
        if not m or m.get('kind') not in ('video','audio'):raise ValueError('Сначала выберите импортированное видео или звук')
        K=xy(r.get('points'));start=val(r.get('sourceIn',0),0,m['duration'])/1000
        if area(K,K[-1][0])+start>m['duration']/1000+.002:raise ValueError('Кривая выходит за конец источника')
        fps=Fraction(val(r.get('fps',24),1,120)).limit_denominator(1001);mode=r.get('blend','duplicate');pitch=r.get('preservePitch',True)
        hq=val(r['voice20'],-12,12) if 'voice20' in r else None
        if hq is not None and not (m.get('kind')=='audio' or m.get('hasAudio')):raise ValueError('Нет звуковой дорожки')
        if mode not in ('duplicate','blend','flow') or not isinstance(pitch,bool):raise ValueError('Неподдерживаемый режим скорости')
        with self.lock:
            if sum(j.status in ('queued','running','cancelling') for j in self.jobs.values())>=3:raise ValueError('Очередь скорости заполнена')
            self.jobs={i:j for i,j in self.jobs.items() if j.status in ('running','queued','cancelling') or len(self.jobs)<30}
            j=Job('speed');self.jobs[j.id]=j
            def run():
                try:
                    with j.mutex:j.check();j.status='running'
                    with tempfile.TemporaryDirectory(dir=self.s.tmp,prefix='tempo05-') as tmp:
                        if hq is None:p,report=bake(j,tmp,self.s.paths[aid],m,K,start,fps,mode,pitch,binary)
                        else:p,report=studio_voice20(j,tmp,self.s.paths[aid],m,K,start,hq,pitch,binary)
                        h=digest(p)
                        with j.mutex:
                            j.check();a=self.s.upload(p,Path(m['name']).stem+' · скорость'+p.suffix,h);j.result={'asset':a,**report};j.progress=1;j.status='done';j.detail='Готово'
                except Aborted:
                    with j.mutex:j.status='cancelled';j.detail='Отменено'
                except Exception as ex:
                    with j.mutex:j.status='cancelled' if j.event.is_set() else 'error';j.error='' if j.event.is_set() else str(ex)[:900]
            self.pool.submit(run);return j.info()
def handle(h,key,q,state,body,binary,validate):
    with state.lock:
        if not hasattr(state,'speeds05'):state.speeds05=Pool(state)
        p=state.speeds05
    a=key.rsplit('/',1)[-1];post=h.command=='POST'
    if a=='start' and post:r=p.start(json.loads(body),binary)
    elif a in ('cancel','job') and (a=='cancel')==post:
        with p.lock:j=p.jobs.get(q.get('id',[''])[0])
        if not j:raise ValueError('Задание не найдено')
        if post:j.stop()
        r=j.info()
    else:raise ValueError('Неизвестная команда скорости')
    h.sendb(json.dumps(r,ensure_ascii=False).encode());return True
