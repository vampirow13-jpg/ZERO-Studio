"""Local project shelf, reusable cuts and media tools. No network services."""
import array, hashlib, json, math, os, re, subprocess, threading, time, uuid
from pathlib import Path
def js(h,value,status=200):h.sendb(json.dumps(value,ensure_ascii=False).encode(),status=status)
def audio_env(ff,path,span=42):
    p=subprocess.run([ff,'-hide_banner','-loglevel','error','-nostdin','-protocol_whitelist','file,pipe','-i',str(path),'-t',str(span),'-vn','-ac','1','-ar','8000','-f','s16le','pipe:1'],capture_output=True,timeout=60)
    if p.returncode:raise ValueError('Audio unavailable')
    a=array.array('h');a.frombytes(p.stdout)
    if len(a)<800:raise ValueError('Not enough audio')
    return [math.sqrt(sum(x*x for x in a[i:i+40])/max(1,len(a[i:i+40]))) for i in range(0,len(a),40)]
def offset(master,other,limit=2000):
    # Positive lag means matching event occurs later in the other source. Units 5 ms.
    top=(-2.,0);min_overlap=max(30,int(min(len(master),len(other))*.45))
    for lag in range(-min(limit,len(master)-min_overlap),min(limit,len(other)-min_overlap)+1):
        a=max(0,-lag);b=max(0,lag);n=min(len(master)-a,len(other)-b)
        if n<min_overlap:continue
        step=4;A=master[a:a+n:step];B=other[b:b+n:step];k=len(A)
        sx=sum(A);sy=sum(B);sxx=sum(x*x for x in A)-sx*sx/k;syy=sum(x*x for x in B)-sy*sy/k
        if sxx<=0 or syy<=0:continue
        corr=(sum(x*y for x,y in zip(A,B))-sx*sy/k)/math.sqrt(sxx*syy)
        score=corr+.00001*n/min(len(master),len(other))
        if score>top[0]:top=(score,lag)
    return round(top[1]*5), round(min(1,top[0]),3)
def handle(h,key,q,state,b,validate,atomic,binary):
    folder=state.root/'shelf';folder.mkdir(exist_ok=True)
    if key=='/api/shelf' and h.command=='GET':
        records=[]
        for f in folder.glob('*.json'):
            try:
                obj=json.loads(f.read_bytes());records.append(dict(id=f.stem,name=obj.get('name'),time=int(f.stat().st_mtime*1000),clips=len(obj.get('clips',[])),trash=obj.pop('_redconTrash',False)))
            except Exception:pass
        js(h,sorted(records,key=lambda z:-z['time']));return True
    if key.startswith('/api/shelf/'):
        action=key.rsplit('/',1)[1];data=json.loads(b or b'{}');ident=str(data.get('id',''))
        if action=='save':
            p=validate(data['project']);ident=ident or uuid.uuid4().hex
        if not re.fullmatch(r'[0-9a-f]{32}',ident):raise ValueError('Invalid project id')
        file=folder/(ident+'.json')
        with state.lock:
            if action=='save':atomic(file,json.dumps(p,ensure_ascii=False).encode());js(h,{'id':ident})
            elif action=='open':
                p=json.loads(file.read_bytes());p.pop('_redconTrash',None);js(h,validate(p))
            elif action in ('rename','duplicate','trash','restore'):
                p=json.loads(file.read_bytes())
                if action=='rename':p['name']=str(data['name']).strip()[:140] or 'RedCon'
                elif action=='duplicate':ident=uuid.uuid4().hex;file=folder/(ident+'.json');p['name']+=' (2)';p.pop('_redconTrash',None)
                else:p['_redconTrash']=action=='trash'
                atomic(file,json.dumps(p,ensure_ascii=False).encode());js(h,{'id':ident})
            else:raise ValueError('Unknown operation')
        return True
    if key=='/api/sync' and h.command=='POST':
        ids=json.loads(b)['assets']
        if not isinstance(ids,list) or not 2<=len(ids)<=4 or any(x not in state.paths for x in ids):raise ValueError('Select 2–4 local media with audio')
        env=[audio_env(binary('ffmpeg'),state.paths[x]) for x in ids]
        pairs=[(0,1)]+[offset(env[0],other) for other in env[1:]]
        js(h,[{'id':key,'lagMs':lag,'confidence':score} for key,(lag,score) in zip(ids,pairs)]);return True
    return False
