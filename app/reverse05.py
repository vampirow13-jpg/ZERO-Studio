"""ZERO: bounded, cancellable range operations on registered sources only."""
from concurrent.futures import ThreadPoolExecutor
from fractions import Fraction
from pathlib import Path
import hashlib, json, math, os, re, shutil, subprocess, tempfile, threading, time, uuid

def num(x,hi):
    if isinstance(x,bool) or not isinstance(x,(int,float)) or not math.isfinite(x) or not 0<=x<=hi:raise ValueError('Время вне исходного файла')
    return float(x)
def sec(t):return f'{float(t):.9f}'
def digest(p):
    h=hashlib.sha256()
    with open(p,'rb') as f:
        for b in iter(lambda:f.read(1<<20),b''):h.update(b)
    return h.hexdigest()
class Aborted(Exception):pass
class Job:
    def __init__(self,mode):
        self.id=uuid.uuid4().hex;self.mode=mode;self.status='queued';self.progress=0.;self.detail='В очереди';self.result=None;self.error='';self.event=threading.Event();self.mutex=threading.RLock();self.active=None
    def stop(self):
        with self.mutex:
            if self.status not in ('queued','running','cancelling'):return
            self.status='cancelling';self.event.set()
            if self.active and self.active.poll() is None:
                try:self.active.terminate()
                except OSError:pass
    def check(self):
        if self.event.is_set():raise Aborted()
    def set(self,v,msg):
        with self.mutex:self.check();self.progress=max(self.progress,round(v,5));self.detail=msg
    def info(self):
        with self.mutex:return dict(id=self.id,status=self.status,progress=self.progress,stage=self.detail,result=self.result,error=self.error)
    def proc(self,args):
        self.check()
        with tempfile.TemporaryFile() as log:
            with self.mutex:
                self.check();p=subprocess.Popen([str(x) for x in args],stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=log);self.active=p
            try:
                out=p.communicate()[0];self.check()
                if p.returncode:
                    log.seek(max(0,log.tell()-1900));err=log.read().decode('utf8','replace').strip();raise ValueError('Медиадвижок: '+(err[-850:] or 'не удалось обработать фрагмент'))
                return out
            finally:
                with self.mutex:self.active=None
class Jobs:
    def __init__(self,state):
        self.state=state;self.jobs={};self.lock=threading.RLock();self.pool=ThreadPoolExecutor(max_workers=1,thread_name_prefix='zero-reverse');self.cache=state.root/'reverse05-index';self.cache.mkdir(exist_ok=True)
    def submit(self,mode,req,binary):
        aid=req.get('assetId','')
        if not isinstance(aid,str) or not re.fullmatch('[0-9a-f]{64}',aid) or aid not in self.state.paths:raise ValueError('Импортируйте исходный файл')
        meta=self.state.registry[aid];kind=meta.get('kind')
        if kind not in ('video','audio') or (mode in ('freeze','extract') and kind!='video'):raise ValueError('Нужен видеоклип' if mode=='freeze' else 'Нужен видео- или аудиоклип')
        if mode=='extract' and not meta.get('hasAudio'):raise ValueError('В видео нет звукового потока')
        dur=max(0,float(meta.get('duration',0)));start=num(req.get('sourceTime' if mode=='freeze' else 'sourceIn',0),dur);length=0 if mode=='freeze' else dur if mode=='extract' else num(req.get('duration'),dur+2)
        if start>=dur or mode!='freeze' and (length<=0 or start+length>dur+2):raise ValueError('Фрагмент выходит за пределы исходника')
        length=min(length,dur-start)
        timeline_fps=num(req.get('fps',0),120)
        key=hashlib.sha256(json.dumps(['v7',aid,mode,timeline_fps,round(start*240),round(length*240)]).encode()).hexdigest()
        with self.lock:
            if sum(j.status in ('queued','running','cancelling') for j in self.jobs.values())>=4:raise ValueError('Очередь обработки заполнена')
            for old in list(self.jobs.values()):
                if len(self.jobs)<40:break
                if old.status in ('done','error','cancelled'):self.jobs.pop(old.id,None)
            j=Job(mode);self.jobs[j.id]=j
            def work():
                try:
                    with j.mutex:j.check();j.status='running'
                    idx=self.cache/(key+'.json')
                    if idx.is_file():
                        try:
                            info=json.loads(idx.read_text('utf8'))
                            if info['asset']['id'] in self.state.paths and Path(self.state.paths[info['asset']['id']]).is_file():
                                with j.mutex:j.check();j.result={**info,'cached':True};j.status='done';j.progress=1;j.detail='Из кэша'
                                return
                        except (KeyError,ValueError,OSError):pass
                    with tempfile.TemporaryDirectory(dir=self.state.tmp,prefix='range05-') as d:
                        result,report=self._convert(j,Path(d),self.state.paths[aid],meta,mode,start,length,binary,timeline_fps)
                        j.set(.985,'Сохраняем готовый файл');ident=digest(result);ext=result.suffix
                        with j.mutex:
                            j.check()
                            a=self.state.upload(result,Path(meta['name']).stem+({'freeze':' · стоп-кадр','extract':' · звук'}.get(mode,' · реверс'))+ext,ident)
                            info={'asset':a,'sourceIn':start,'sourceDuration':length,**report}
                            tmp=idx.with_suffix('.part');tmp.write_text(json.dumps(info,ensure_ascii=False),'utf8');os.replace(tmp,idx)
                            j.result=info;j.status='done';j.progress=1;j.detail='Готово'
                except Aborted:
                    with j.mutex:j.status='cancelled';j.error='';j.detail='Отменено'
                except Exception as e:
                    with j.mutex:j.status='cancelled' if j.event.is_set() else 'error';j.error='' if j.event.is_set() else str(e)[-980:];j.detail='Отменено' if j.event.is_set() else 'Ошибка'
            self.pool.submit(work);return j.info()
    def _convert(self,j,d,src,meta,mode,start,length,binary,timeline_fps=0):
        ff=[binary('ffmpeg'),'-v','error','-nostdin','-y','-threads','2','-filter_threads','1','-filter_complex_threads','1']
        local=['-protocol_whitelist','file,pipe']; probe=[binary('ffprobe'),'-v','error',*local,'-show_streams','-of','json',src]
        j.set(.01,'Читаем параметры источника');streams=json.loads(j.proc(probe))['streams']
        v=next((s for s in streams if s.get('codec_type')=='video' and not s.get('disposition',{}).get('attached_pic')),None)
        a=next((s for s in streams if s.get('codec_type')=='audio'),None)
        if not (v or a):raise ValueError('Нет подходящего потока')
        if mode=='extract':
            if not a:raise ValueError('Нет аудиопотока')
            hz,ch=int(a['sample_rate']),int(a['channels'])
            if not (1<=hz<=384000 and 1<=ch<=16):raise ValueError('Неподдерживаемая конфигурация аудиопотока')
            # Decode a complete stream at its native sample rate and channel layout.
            # A precise stream duration discards AAC final packet padding if signalled.
            try:secs=float(Fraction(a['time_base'])*int(a['duration_ts']))
            except (ValueError,KeyError,TypeError,ZeroDivisionError):secs=length/1000
            if not math.isfinite(secs) or not 0<secs<=86400:raise ValueError('Длительность звука вне диапазона')
            n=max(1,round(secs*hz))
            if n*ch*3>min(4*1024**3-65536,shutil.disk_usage(d).free-16*1024**2):raise ValueError('Недостаточно места для WAV или превышен предел 4 ГиБ; экспортируйте диапазон')
            file=d/'звук.wav';j.set(.15,'Извлекаем исходный аудиопоток')
            j.proc(ff+local+['-i',src,'-map','0:'+str(a['index']),'-vn','-sn','-dn','-t',sec(n/hz),'-map_metadata','-1','-c:a','pcm_s24le',file])
            return file,{'sampleRate':hz,'channels':ch,'chunks':1}
        if mode=='freeze':
            if not v:raise ValueError('Нет видеокадра')
            # Seek slightly early and write the last frame whose presentation timestamp is
            # no later than the cursor, rather than using the first later timestamp.
            left=max(0,start/1000-2);rel=start/1000-left;out=d/'frame.png'
            j.set(.20,'Извлекаем показанный кадр')
            j.proc(ff+local+['-ss',sec(left),'-t',sec(rel+1.0),'-i',src,'-map','0:'+str(v['index']),'-an','-vf',f"select='lte(t,{rel+1e-7:.9f})'",'-t',sec(rel+.35),'-fps_mode','passthrough','-threads','1','-update','1',out])
            if not out.is_file():raise ValueError('Нет кадра в позиции курсора')
            return out,{'frameTime':start,'chunks':0}
        j.set(.04,'Подготавливаем диапазон');lengths=length/1000;clipStart=start/1000;parts=[]
        fps=Fraction(25)
        if v:
            for rate in ('avg_frame_rate','r_frame_rate'):
                try:
                    f=Fraction(v.get(rate,'0/1'))
                    if 1<=f<=240:fps=f;break
                except (ValueError,ZeroDivisionError):pass
            # Disk-based staging. No buffer holds all decoded video frames. All FFV1
            # intermediate frames seek independently. Under load make chunks shorter than 2s.
            if timeline_fps>=1:fps=Fraction(timeline_fps).limit_denominator(1001)
            from engine import frame_count
            w,h=int(v['width']),int(v['height']);frames=frame_count(length,float(fps))
            per=max(1,min(int(2*fps),int((80<<20)/max(1,w*h*4))))
            n=(frames+per-1)//per
            j.set(.06,'Декодируем используемый диапазон')
            # Sample on the same timeline grid as a forward export, including VFR.
            lead=min(math.ceil(float(fps)*.5),math.floor(clipStart*float(fps)+1e-6))
            seekTime=max(0,clipStart-float(lead/fps))
            j.proc(ff+local+['-ss',sec(seekTime),'-i',src,'-map','0:'+str(v['index']),'-an','-vf',f'fps=fps={fps.numerator}/{fps.denominator}:start_time=0,trim=start_frame={lead},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=1','-r',str(fps),'-fps_mode','cfr','-frames:v',str(frames),'-c:v','ffv1','-g','1','-threads','2','-f','segment','-segment_time',sec(per/fps),'-segment_time_delta',sec(.45/fps),'-reset_timestamps','1','-segment_format','nut',d/'v%07d.nut'])
            parts=sorted(d.glob('v*.nut'))
            if len(parts)!=n:raise ValueError(f'Неполный диапазон видео: {len(parts)} из {n} блоков')
        else:
            per=2;n=max(1,math.ceil(lengths/2))
        pcm=d/'source.pcm'; pcmout=d/'reverse.pcm'
        if a:
            hz=int(a['sample_rate']);ch=int(a['channels'])
            if hz>384000 or ch>16:raise ValueError('Слишком большой аудиоформат')
            samples=max(1,round(lengths*hz));pcmargs=['-f','s24le','-ar',str(hz),'-ac',str(ch)]
            # Keep A/V selection time, decode first then trim samples on the normalized
            # timeline. Do not seek AAC to zero: some demuxers then omit encoder preroll.
            first=round(clipStart*hz);j.proc(ff+local+['-i',src,'-map','0:'+str(a['index']),'-vn','-af',f'atrim=start_sample={first}:end_sample={first+samples},asetpts=N/SR/TB,apad=whole_len={samples},atrim=end_sample={samples}',*pcmargs,'-c:a','pcm_s24le',pcm])
            if pcm.stat().st_size!=samples*ch*3:raise ValueError('Не совпало число отсчётов PCM')
        j.set(.22,'Переворачиваем блоки'); bitout=d/'reverse.h264'; va=d/'block.h264';ao=d/'block.pcm';ai=d/'slice.pcm'
        with bitout.open('wb') as vf,pcmout.open('wb') as af:
            for z,i in enumerate(range(n-1,-1,-1)):
                j.set(.22+.73*z/n,f'Реверс: блок {z+1} из {n}');cmd=list(ff);k=0
                if v:cmd+=['-i',parts[i]];k+=1
                if a:
                    t1=round(i*per/float(fps)*hz) if v else round(i*2*hz)
                    t2=min(samples,round((i+1)*per/float(fps)*hz)) if v and i<n-1 else samples if i==n-1 else min(samples,round((i+1)*2*hz))
                    with pcm.open('rb') as rf:rf.seek(t1*ch*3); ai.write_bytes(rf.read(max(0,t2-t1)*ch*3))
                    cmd+=pcmargs+['-i',ai]
                if v:cmd+=['-map','0:v:0','-vf','reverse,pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-preset','ultrafast','-crf','13','-pix_fmt','yuv420p','-bf','0','-threads','2','-f','h264',va]
                if a:cmd+=['-map',f'{k}:a:0','-af','areverse','-c:a','pcm_s24le','-f','s24le',ao]
                j.proc(cmd)
                if v:
                    with va.open('rb') as f:shutil.copyfileobj(f,vf)
                    parts[i].unlink()
                if a:
                    with ao.open('rb') as f:shutil.copyfileobj(f,af)
        j.set(.96,'Соединяем без повторного кодирования');out=d/('готово.mov' if v else 'готово.wav')
        cmd=list(ff)
        if v:cmd+=['-r',str(fps),'-f','h264','-i',bitout]
        if a:cmd+=pcmargs+['-i',pcmout]
        if v:cmd+=['-map','0:v:0','-c:v','copy','-video_track_timescale',str(min(2000000000,fps.numerator*16))]
        if a:cmd+=['-map',('1' if v else '0')+':a:0','-c:a','pcm_s24le']
        if v:cmd+=['-movflags','+faststart']
        j.proc(cmd+[out])
        return out,{'chunks':n,'maxChunkFrames':per if v else 0,'fps':str(fps) if v else None,'videoFrames':frames if v else 0,'audioSamples':samples if a else 0,'sampleRate':hz if a else 0}

def handle(h,key,q,state,body,binary,validate):
    if not key.startswith('/api/zero/reverse/'):return False
    with state.lock:
        if not hasattr(state,'reverse05'):state.reverse05=Jobs(state)
        pool=state.reverse05
    name=key.rsplit('/',1)[-1];post=h.command=='POST'
    if name in ('start','freeze','extract') and post:result=pool.submit('reverse' if name=='start' else name,json.loads(body),binary)
    elif name in ('job','cancel') and (name=='cancel')==post:
        jid=q.get('id',[''])[0]
        with pool.lock:job=pool.jobs.get(jid)
        if not job:raise ValueError('Задание не найдено')
        if name=='cancel':job.stop()
        result=job.info()
    else:raise ValueError('Неизвестная операция')
    h.sendb(json.dumps(result,ensure_ascii=False).encode('utf8'));return True
