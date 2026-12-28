"""Local opt-in Whisper ASR. Only the install action ever contacts the model hub."""
import collections, hashlib, json, math, os, re, shutil, subprocess, sys, tempfile, threading, time, urllib.request, uuid
from pathlib import Path
from engine import render
import asr_windows05 as winasr

ROOT=Path(__file__).resolve().parent
MODELS={
'tiny':(77691713,'be07e048e1e599ad46341c8d2a135645097a538221678b7acdd1b1919c6e1b21'),
'base':(147951465,'60ed5bc3dd14eea856493d334349b405782ddcaf0028d4b5df4088345fba2efe'),
'small':(487601967,'1be3a9b2063867b937e64e2ec7483364a79917e157fa98c5d94b5c1fffea987b'),
'medium':(1533763059,'6c14d5adee5f86394037b4e4e8b59f1673b6cee10e3cf0b11bbdbee79c156208'),
'large-v3-turbo':(1624555275,'1fc70f774d38eb169993ac391eea357ef47c88757ef72ee5943879b7e8e2bc69'),
'silero-v6.2.0':(885098,'2aa269b785eeb53a82983a20501ddf7c1d9c48e33ab63a41391ac6c9f7fb6987')}
VAD='silero-v6.2.0'
JOBS=collections.OrderedDict(); LOCK=threading.RLock(); VERIFIED={}
def binary(file):
    suffix='.exe' if os.name=='nt' else ''
    p=os.environ.get('REDCON_WHISPER_CLI' if file=='whisper-cli' else 'REDCON_FFMPEG')
    options=[p] if p else []
    options.extend(str(d/(file+suffix)) for d in [ROOT/'asr-bin',ROOT/'bin',ROOT/'tools',ROOT.parent/'bin',Path('/opt/homebrew/bin'),Path('/usr/local/bin')]);options.append(shutil.which(file))
    return next((str(Path(x).resolve()) for x in options if x and Path(x).is_file()),None)
def asr_candidates():
    if os.environ.get('REDCON_WHISPER_FRAMEWORK') or (sys.platform=='darwin' and (ROOT/'asr-bin'/'whisper').is_file()):
        return [[sys.executable,str(ROOT/'asr_native.py')]]
    cli=binary('whisper-cli')
    return winasr.choices(ROOT, [cli] if cli else [], os.environ.get('REDCON_WHISPER_CLI'))
def asr_prefix():
    options=asr_candidates();return options[0] if options else []
def model(state,n,verify=False):
    if n not in MODELS:raise ValueError('Unsupported model')
    for d in ([Path(os.environ['REDCON_ASR_MODELS'])] if os.environ.get('REDCON_ASR_MODELS') else [])+[state.root/'asr-models',ROOT/'models']:
        p=d/('ggml-'+n+'.bin')
        if p.is_file() and p.stat().st_size==MODELS[n][0]:
            if verify:
                k=(str(p),p.stat().st_size,p.stat().st_mtime_ns)
                if k not in VERIFIED:
                    h=hashlib.sha256()
                    with p.open('rb') as f:
                        for b in iter(lambda:f.read(4<<20),b''):h.update(b)
                    if h.hexdigest()!=MODELS[n][1]:raise ValueError('Model SHA-256 mismatch: '+n)
                    VERIFIED[k]=True
            return p
    return None
def checkpoint(job):
    if job.get('_cancel'):raise InterruptedError('Cancelled')
def dl(state,n,job):
    existing=model(state,n,True)
    if existing:return
    d=state.root/'asr-models';d.mkdir(exist_ok=True);out=d/('ggml-'+n+'.bin');size,want=MODELS[n]
    url='https://huggingface.co/'+ ('ggml-org/whisper-vad' if n==VAD else 'ggerganov/whisper.cpp')+'/resolve/main/'+out.name
    tmp=out.with_suffix('.'+uuid.uuid4().hex+'.part')
    try:
        with urllib.request.urlopen(url,timeout=40) as src,tmp.open('xb') as f:
            h=hashlib.sha256();pos=0
            while True:
                checkpoint(job);b=src.read(1<<19)
                if not b:break
                pos+=len(b)
                if pos>size:raise ValueError('Model exceeds declared size')
                h.update(b);f.write(b);job['progress']=pos/size
        if pos!=size or h.hexdigest()!=want:raise ValueError('Model download checksum mismatch')
        os.replace(tmp,out)
    finally:tmp.unlink(missing_ok=True)
def run_cmd(args,job,work,progress=False):
    with (work/'child.log').open('wb+') as f:
        try:proc=subprocess.Popen(args,stdin=subprocess.DEVNULL,stdout=f,stderr=subprocess.STDOUT,cwd=work,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        except OSError as e:
            code=getattr(e,'winerror',None)
            if winasr.dll_failure(code):raise winasr.NativeLoadError(winasr.guidance(code)) from e
            raise
        try:
            while proc.poll() is None:
                checkpoint(job)
                if progress:
                    with (work/'child.log').open('rb') as log:
                        log.seek(max(0,log.seek(0,2)-2048));m=re.findall(rb'progress\s*=\s*(\d+)%',log.read())
                        if m:job['progress']=min(.98,.20+.78*int(m[-1])/100)
                time.sleep(.15)
            if proc.returncode:
                if os.name=='nt' and winasr.dll_failure(proc.returncode):raise winasr.NativeLoadError(winasr.guidance(proc.returncode))
                f.seek(max(0,f.seek(0,2)-1200));raise ValueError('Local process: '+f.read().decode('utf8','replace'))
        finally:
            if proc.poll() is None:
                proc.terminate()
                try:proc.wait(timeout=2)
                except subprocess.TimeoutExpired:proc.kill();proc.wait()
def do_asr(state,r,job):
    from app import validate
    project=validate(r['project']);kind=r.get('scope','all')
    p=dict(project);clips=project['clips']
    if kind=='track':clips=[c for c in clips if c['track']==r.get('target')]
    elif kind=='clip':clips=[c for c in clips if c['id']==r.get('target')]
    elif kind not in ('all','range'):raise ValueError('Invalid scope')
    if not clips:raise ValueError('В выбранном диапазоне нет клипов')
    p['clips']=clips
    start=min(c['start'] for c in clips) if kind in ('track','clip') else 0;end=max(c['start']+c['duration'] for c in clips)
    if kind=='range':start=int(r.get('start',0));end=min(end,int(r.get('end',end)))
    if not (0<=start<end<=86400000) or end-start>8*3600000:raise ValueError('Invalid time range')
    lang=r.get('language','ru');n=r.get('model','tiny')
    if lang not in ('ru','en') or n==VAD or n not in MODELS:raise ValueError('Invalid ASR settings')
    candidates=asr_candidates();ff=binary('ffmpeg');mp=model(state,n,True)
    if not candidates or not ff or not mp:raise ValueError('Нужны комплектные локальный whisper-cli, FFmpeg и модель речи. Распакуйте весь ZERO ZIP.')
    vp=model(state,VAD,True) if r.get('vad') else None
    if r.get('vad') and not vp:raise ValueError('No verified Silero model')
    with tempfile.TemporaryDirectory(prefix='asr-',dir=state.tmp) as tmp:
        w=Path(tmp);job['stage']='mix'
        render(p,{a['id']:state.paths[a['id']] for a in p['assets']},dict(format='wav',start=start,end=end),str(w/'mix.wav'),lambda v:job.update(progress=.15*v),lambda:job.get('_cancel',False),ff)
        checkpoint(job);run_cmd([ff,'-loglevel','error','-nostdin','-i','mix.wav','-ac','1','-ar','16000','-c:a','pcm_s16le','speech.wav'],job,w)
        job.update(stage='recognize',progress=.20)
        args=['-m',winasr.model_arg(mp,w,'model.bin'),'-l',lang,'-t',str(max(1,min(4,os.cpu_count() or 2))),'-f','speech.wav','-ojf','-of','captions','-pp','-ml','76','-sow','-ng']
        if vp:args+=['--vad','--vad-model',winasr.model_arg(vp,w,'vad.bin')]
        winasr.infer(candidates,args,job,w,run_cmd)
        data=json.loads((w/'captions.json').read_text(encoding='utf-8'));rows=[]
        for x in data.get('transcription',[]):
            text=x.get('text','').strip();offs=x.get('offsets',{})
            a=min(end,max(start,start+int(offs.get('from',0))));b=min(end,max(a,start+int(offs.get('to',0))))
            if not text or a>=b:continue
            tok=[]
            for token in x.get('tokens',[]):
                s=token.get('text','');t=token.get('offsets')
                if not t or not s.strip() or s.startswith('[_') or not 0<=t.get('from',-1)<t.get('to',0):continue
                pt=max(a,min(b,start+int(t['from'])));en=max(pt,min(b,start+int(t['to'])))
                if en>pt:tok.append(dict(start=pt,end=en,text=s))
            rows.append(dict(start=a,end=b,text=text,tokens=tok))
        from captions05 import rowwords
        for row in rows:row['words05']=rowwords(row)
        job.update(captions=rows,language=(data.get('result') or {}).get('language',lang),range=[start,end])
def public(j):return {k:v for k,v in j.items() if not k.startswith('_')}
def handle(handler,key,query,state,body):
    if not key.startswith('/api/asr'):return False
    def send(data,status=200):handler.sendb(json.dumps(data,ensure_ascii=False).encode(),status=status);return True
    if key=='/api/asr' and handler.command in ('GET','HEAD'):
        return send(dict(cli=bool(asr_prefix()),models=[dict(name=k,size=v[0],installed=bool(model(state,k))) for k,v in MODELS.items()]))
    r=json.loads(body or b'{}')
    if key in ('/api/asr/job','/api/asr/cancel'):
        ident=query.get('id',[''])[0]
        with LOCK:
            if ident not in JOBS:return send({'error':'Unknown ASR job'},404)
            j=JOBS[ident]
            if key.endswith('/cancel') and body is not None:j['_cancel']=True
            return send(public(j))
    if key in ('/api/asr/start','/api/asr/install') and body is not None:
        with LOCK:
            if any(j['status']=='running' for j in JOBS.values()):return send({'error':'ASR job is already running'},409)
            while len(JOBS)>15:JOBS.popitem(last=False)
            jid=uuid.uuid4().hex;j=dict(id=jid,status='running',stage='prepare',progress=0);JOBS[jid]=j
        def worker():
            try:
                if key.endswith('/install'):j['stage']='download';dl(state,r.get('model','tiny'),j)
                else:do_asr(state,r,j)
                checkpoint(j);j.update(status='done',progress=1)
            except Exception as e:j.update(status='cancelled' if j.get('_cancel') else 'error',error=str(e)[:2000])
        threading.Thread(target=worker,daemon=True).start();return send({'id':jid},202)
    return send({'error':'Unknown ASR action'},404)
