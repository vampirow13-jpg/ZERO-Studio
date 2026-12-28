"""Pinned, local-only speech models. Synthesis runs in a separate Python process."""
import hashlib,json,os,re,subprocess,sys,tarfile,tempfile,threading,urllib.request,uuid,zipfile
from pathlib import Path
META=json.loads(Path(__file__).with_name('voices15.json').read_text('utf8'))
VOICES=META['voices']
SOURCE='https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/'
LIB='runtime-1.13.8'
def fetch(url,path,size,digest,progress):
    h=hashlib.sha256();n=0
    with urllib.request.urlopen(url,timeout=75) as reply,path.open('wb') as dst:
        while True:
            block=reply.read(524288)
            if not block:break
            n+=len(block)
            if n>size:raise ValueError('Неверный размер модели')
            h.update(block);dst.write(block);progress(n)
    if n!=size or h.hexdigest()!=digest:raise ValueError('Ошибка проверки SHA-256')
def install(home,idx,progress):
    home.mkdir(exist_ok=True,parents=True)
    file,size,sha=VOICES[idx]
    lib=home/LIB
    wheels=[] if lib.is_dir() else META['wheels']
    total=sum(w[1] for w in wheels)+size;done=0
    with tempfile.TemporaryDirectory(dir=home) as tmp:
        tmp=Path(tmp);raw=tmp/'download'
        for url,count,digest in wheels:
            fetch(url,raw,count,digest,lambda n:progress((done+n)/total))
            with zipfile.ZipFile(raw) as z:z.extractall(tmp/LIB)
            done+=count
        if wheels and not lib.exists():(tmp/LIB).rename(lib)
        if not (home/idx).is_dir():
            fetch(SOURCE+file,raw,size,sha,lambda n:progress((done+n)/total))
            with tarfile.open(raw,'r:bz2') as tf:
                for m in tf:
                    if m.isfile():tf.extract(m,tmp,filter='data')
            (tmp/file.removesuffix('.tar.bz2')).rename(home/idx)
    progress(1)

jobs={}
joblock=threading.Lock()
def synth(home,idx,params,ref,out):
    import wave
    sys.path.insert(0,str(home/LIB))
    import sherpa_onnx as so
    import numpy as np
    loc=home/idx
    if idx=='pocket':
        pocket=so.OfflineTtsPocketModelConfig(*[str(loc/file) for file in ['lm_flow.int8.onnx','lm_main.int8.onnx','encoder.onnx','decoder.int8.onnx','text_conditioner.onnx','vocab.json','token_scores.json']])
        model=so.OfflineTtsModelConfig(pocket=pocket,num_threads=4)
    else:
        vits=so.OfflineTtsVitsModelConfig(model=str(next(loc.glob('*.onnx'))),tokens=str(loc/'tokens.txt'),data_dir=str(loc/'espeak-ng-data'))
        model=so.OfflineTtsModelConfig(vits=vits,num_threads=3)
    tts=so.OfflineTts(so.OfflineTtsConfig(model=model))
    cfg=so.GenerationConfig();cfg.speed=max(.6,min(1.6,float(params.get('speed',1))))
    if idx=='pocket':
        cfg.reference_audio=np.fromfile(ref,dtype='<f4')
        cfg.reference_sample_rate=24000;cfg.num_steps=8
    audio=tts.generate(params['text'],cfg)
    data=np.asarray(audio.samples)
    if not data.size or not np.isfinite(data).all():raise ValueError('Нет звука')
    with wave.open(str(out),'wb') as fp:
        fp.setparams((1,2,audio.sample_rate,0,'NONE',''))
        fp.writeframes((np.clip(data,-1,1)*32767).astype('<i2').tobytes())
def handle(h,key,q,state,body,binary,validate):
    # Listing is also used on first run and on read-only model volumes.
    # Only the installer creates a model directory.
    home=Path(os.environ.get('ZERO_SPEECH_MODELS',state.root/'voices15'))
    def send(obj):
        h.sendb(json.dumps(obj,ensure_ascii=False).encode());return True
    if key.endswith('/list'):
        return send(dict(runtime=sum(x[1] for x in META['wheels']) if not (home/LIB).is_dir() else 0,
            voices=[dict(id=i,size=row[1],ready=(home/i).is_dir() and (home/LIB).is_dir()) for i,row in VOICES.items()],
            jobs=jobs.copy()))
    if h.command!='POST':return False
    if key.endswith('/releases'):
        repo=json.loads(body)['repo']
        if not re.fullmatch(r'[a-zA-Z0-9_-]+/[a-zA-Z0-9_.-]+',repo) or '..' in repo:raise ValueError('Нужен адрес owner/repository')
        with urllib.request.urlopen('https://api.github.com/repos/'+repo+'/releases/latest',timeout=12) as src:
            tag=json.loads(src.read(1024*1024))['tag_name']
        parts=tuple(map(int,re.findall('[0-9]+',tag)[:3]))
        return send(dict(tag=tag,newer=parts>(0,5,0)))
    head,_,ref=body.partition(b'\n');data=json.loads(head);idx=data['id']
    if idx not in VOICES:raise ValueError('Неизвестная модель')
    if key.endswith('/install'):
        if not joblock.acquire(False):raise ValueError('Уже идёт установка')
        job=jobs[idx]=dict(status='running',progress=0)
        def worker():
            try:
                install(home,idx,lambda f:job.update(progress=f))
                job.update(status='done')
            except Exception as e:job.update(status='error',error=str(e)[:250])
            finally:joblock.release()
        threading.Thread(target=worker,daemon=True).start()
        return send(job)
    if key.endswith('/render'):
        txt=data.get('text','').strip()
        if not txt or len(txt)>(480 if idx=='pocket' else 3500):raise ValueError('Проверьте длину текста')
        if not (home/idx).is_dir():raise ValueError('Сначала установите голос')
        # Keep sample data out of the shared model store.
        with tempfile.TemporaryDirectory(prefix='voice-',dir=state.root) as tmp:
            wd=Path(tmp)
            if idx=='pocket':
                if not ref or not data.get('consent'):raise ValueError('Выберите собственный образец голоса')
                audio=subprocess.run([binary('ffmpeg'),'-v','error','-nostdin','-protocol_whitelist','pipe','-i','pipe:0','-vn','-t','12','-ac','1','-ar','24000','-f','f32le','pipe:1'],input=ref,capture_output=True,timeout=24,creationflags=0x08000000).stdout
                if len(audio)<192000:raise ValueError('Нужно минимум 2 секунды речи')
                (wd/'sample.raw').write_bytes(audio)
            (wd/'args.json').write_text(json.dumps(dict(id=idx,text=txt,speed=data.get('speed',1))),'utf8')
            runner=Path(__file__).resolve().parents[1]/'runtime'/'python.exe'
            cmd=[str(runner) if runner.is_file() else sys.executable,'-I',str(Path(__file__).resolve()),str(wd),str(home.resolve())]
            proc=subprocess.run(cmd,stdin=subprocess.DEVNULL,capture_output=True,timeout=360,creationflags=0x08000000)
            if proc.returncode:raise ValueError('Ошибка синтеза · '+proc.stderr.decode('utf8','replace')[-265:])
            h.sendb((wd/'voice.wav').read_bytes(),'audio/wav');return True
    return False
if __name__=='__main__':
    wd=Path(sys.argv[1])
    params=json.loads((wd/'args.json').read_text('utf8'))
    synth(Path(sys.argv[2]) if len(sys.argv)>2 else wd.parent,params['id'],params,wd/'sample.raw',wd/'voice.wav')
