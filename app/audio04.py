"""RedCon 0.4 audio racks: clip processing, post-sum track buses and an offline A/B monitor."""
import concurrent.futures
import hashlib
import json
import math
import re
import threading
import uuid
from pathlib import Path


def _n(x,lo,hi,default=0):
    if isinstance(x,bool): return default
    try: v=float(x)
    except (TypeError,ValueError): return default
    return max(lo,min(hi,v)) if math.isfinite(v) else default


def rack(owner):
    """Return only predefined FFmpeg operations, with bounded numerical coefficients."""
    f=owner.get('audio04')
    if not isinstance(f,dict) or f.get('enabled') is False:return []
    out=[]
    pitch=_n(f.get('pitch'),-12,12)
    if abs(pitch)>.001:
        # Repitch, then time-stretch at the reciprocal tempo; exact sample count fixed below.
        newrate=round(48000*2**(pitch/12))
        out += [f'asetrate={newrate}','aresample=48000',f'atempo={48000/newrate:.10f}']
    hp=_n(f.get('hp'),0,1400)
    lp=_n(f.get('lp'),0,20000)
    if hp>10:out.append(f'highpass=f={hp:.2f}')
    if lp>100:out.append(f'lowpass=f={lp:.2f}')
    for k,hz,name in [('low',130,'bass'),('mid',1900,'equalizer'),('high',6200,'treble')]:
        g=_n(f.get(k),-16,16)
        if abs(g)>.001:
            out.append(f'{name}=f={hz}:g={g:.4f}'+(':t=o:w=1.25' if k=='mid' else ':t=q:w=0.707'))
    comp=_n(f.get('ratio'),1,16,1)
    if comp>1.001:
        th=_n(f.get('threshold'),-48,-2,-18);attack=_n(f.get('attack'),.5,150,8);release=_n(f.get('release'),20,900,130)
        out.append(f'acompressor=threshold={10**(th/20):.8f}:ratio={comp:.5f}:attack={attack:.3f}:release={release:.3f}:makeup=1:detection=peak')
    trem=_n(f.get('tremolo'),0,1)
    if trem>.001:out.append(f'tremolo=f={_n(f.get("rate"),.2,65,4.5):.4f}:d={trem:.4f}')
    wet=_n(f.get('space'),0,1)
    if wet>.0001:
        mode=f.get('room')
        if mode=='echo':
            delay=round(_n(f.get('delay'),25,850,210));delays=[delay,delay*2,delay*3];gains=[.60,.34,.18]
        elif mode=='hall':delays=[21,41,73,117,163,239,331,443];gains=[.34,.33,.27,.22,.19,.14,.11,.075]
        elif mode=='room':delays=[11,17,29,37,53,71];gains=[.37,.3,.24,.18,.13,.08]
        else:delays=[];gains=[]
        if delays:
            # Finite early/diffuse taps, not an impulse-response simulation. Direct signal remains.
            # Normalize wet energy moderately; an independent output trim is available.
            lev=1/(1+.38*wet)
            out.append('aecho=1:'+f'{lev:.7f}:'+ '|'.join(map(str,delays))+':'+'|'.join(f'{p*wet:.6f}' for p in gains))
    gain=_n(f.get('gain'),-24,12)
    if abs(gain)>.001:out.append(f'volume={gain:.4f}dB')
    return out


def clip_filters(clip,length,local_seconds):
    r=rack(clip)
    if not r:return []
    # A clip is a time box. Preserve both the project/source offset and its sample span after WSOLA.
    return ['asetpts=PTS-STARTPTS']+r+[f'apad=whole_len={length}',f'atrim=end_sample={length}',f'asetpts=PTS-STARTPTS+{local_seconds}/TB']


def mix_buses(graph,track_inputs,tracks,samples):
    """A nonlinear track processor acts once on the sum, not separately on each contributor."""
    sources=[]
    for i,(tid,labels) in enumerate(track_inputs.items()):
        r=rack(tracks.get(tid,(None,{}))[1])
        if not r:sources.extend(labels);continue
        lbl=f'bus04_{i}';head=''.join('['+x+']' for x in labels)
        pre=[f'amix=inputs={len(labels)}:normalize=0:duration=longest:dropout_transition=0'] if len(labels)>1 else ['anull']
        graph.append(head+','.join(pre+['asetpts=PTS-STARTPTS']+r+[f'atrim=end_sample={samples}','asetpts=PTS-STARTPTS'])+f'[{lbl}]')
        sources.append(lbl)
    return sources


def make_preview(req,validate):
    p=validate(req['project'])
    mode=req.get('target','clip'); ident=req.get('id')
    if mode not in ('track','clip') or not isinstance(ident,str):raise ValueError('Unknown audition target')
    clips=p['clips']; tracks=p['tracks']; assets={a['id']:a for a in p['assets']}
    if mode=='clip':
        c=next((c for c in clips if c['id']==ident),None)
        if not c:raise ValueError('Clip not found')
        tid=c['track']
    else:tid=ident
    t=next((t for t in tracks if t['id']==tid),None)
    if not t or t.get('muted'):raise ValueError('Дорожка выключена / Track is muted')
    def audible(c):
        a=assets.get(c.get('asset'),{})
        return not c.get('muted') and (a.get('kind')=='audio' or a.get('kind')=='video' and a.get('hasAudio'))
    lane=[dict(c) for c in clips if c['track']==tid]
    candidates=[c for c in lane if audible(c) and (mode=='track' or c['id']==ident)]
    if not candidates:raise ValueError('Нет слышимого источника / No audible source')
    lo=min(c['start'] for c in candidates);hi=max(c['start']+c['duration'] for c in candidates)
    requested=int(_n(req.get('start'),0,86400000,lo))
    start=requested if lo<=requested<hi else lo
    end=min(round(hi),start+int(_n(req.get('length'),250,6000,6000)))
    # Jump forward to the next clip rather than auditioning six seconds of empty track.
    if not any(c['start']<end and c['start']+c['duration']>start for c in candidates):
        start=min((c['start'] for c in candidates if c['start']>=start),default=lo);end=min(round(hi),start+int(_n(req.get('length'),250,6000,6000)))
    if end<=start:raise ValueError('Empty audition')
    dry=req.get('dry') is True
    for c in lane:
        if mode=='clip':
            if c['id']!=ident:c['muted']=True
            elif dry:c.pop('audio04',None)
    t=dict(t)
    if mode=='track' and dry:t.pop('audio04',None)
    used={c.get('asset') for c in lane}
    sub=dict(p,tracks=[t],clips=lane,assets=[a for a in p['assets'] if a['id'] in used],captions=[],markers=[])
    return sub,int(start),int(end)


class Auditions:
    def __init__(self,state):
        self.dir=state.tmp/'audio04-auditions';self.dir.mkdir(exist_ok=True)
        for f in self.dir.glob('*.wav'):
            try:f.unlink()
            except OSError:pass
        self.pool=concurrent.futures.ThreadPoolExecutor(max_workers=1,thread_name_prefix='audio04')
        self.lock=threading.RLock();self.jobs={}
    def start(self,p,paths,span,exe):
        body=json.dumps([p,span],ensure_ascii=True,sort_keys=True,separators=(',',':')).encode()
        cache=hashlib.sha256(body).hexdigest()
        with self.lock:
            for j in self.jobs.values():
                if j['cache']==cache and j['status'] not in ('error','cancelled'):return self.info(j)
            for old in list(self.jobs.values()):
                if old['status'] in ('working','waiting'):old['status']='cancelled'
            for k in list(self.jobs):
                if len(self.jobs)<8:break
                old=self.jobs[k]
                if old['status'] in ('done','error','cancelled'):
                    try:old['file'].unlink(missing_ok=True)
                    except OSError:pass
                    self.jobs.pop(k)
            jid=uuid.uuid4().hex;j=dict(id=jid,cache=cache,file=self.dir/(jid+'.wav'),status='waiting',span=span,error='')
            self.jobs[jid]=j
        def work():
            try:
                from engine import render
                with self.lock:
                    if j['status']=='cancelled':return
                    j['status']='working'
                render(p,paths,dict(format='wav',start=span[0],end=span[1]),j['file'],cancelled=lambda:j['status']=='cancelled',ffmpeg=exe)
                with self.lock:
                    if j['status']!='cancelled':j['status']='done'
            except Exception as e:
                with self.lock:
                    if j['status']!='cancelled':j.update(status='error',error=str(e)[-800:])
            finally:
                if j['status']!='done':
                    try:j['file'].unlink(missing_ok=True)
                    except OSError:pass
        self.pool.submit(work)
        return self.info(j)
    @staticmethod
    def info(j):return dict(id=j['id'],status=j['status'],start=j['span'][0],end=j['span'][1],url=('/api/audio04/wav?id='+j['id'] if j['status']=='done' else None),error=j['error'])


def handle(h,key,query,state,body,binary,validate):
    route=key.removeprefix('/api/audio04/')
    if route not in ('preview','job','wav','cancel'):return False
    with state.lock:
        if not hasattr(state,'audio04_service'):state.audio04_service=Auditions(state)
        svc=state.audio04_service
    def answer(row):h.sendb(json.dumps(row,ensure_ascii=False).encode())
    if h.command=='POST' and route=='preview':
        p,start,end=make_preview(json.loads(body),validate)
        paths={a['id']:state.paths[a['id']] for a in p['assets']};answer(svc.start(p,paths,(start,end),binary('ffmpeg')));return True
    jid=query.get('id',[''])[0]
    if not re.fullmatch('[a-f0-9]{32}',jid):raise ValueError('Invalid audition identifier')
    with svc.lock:
        j=svc.jobs.get(jid)
        if not j:raise ValueError('Audition expired')
        if route=='cancel' and h.command=='POST':
            if j['status'] in ('waiting','working'):j['status']='cancelled'
            answer(svc.info(j));return True
        if route=='job' and h.command in ('GET','HEAD'):answer(svc.info(j));return True
        if route=='wav' and h.command in ('GET','HEAD') and j['status']=='done':path=j['file']
        else:raise ValueError('Preview not available')
    h.sendfile(path);return True
