"""Two-source overlap joins; CPU equivalents of curated MIT GL Transitions. See licences/gl-transitions."""
import math
import pack04,visual05
from transition_time import phase
KINDS={'fade','wipeLeft','wipeUp','diagonal','circle','angular','diamond','dots','curtain','slices'}
KINDS |= pack04.JOINS|set(visual05.J)
def layout(clips,assets):
    incoming={};outgoing={};tracks={}
    for c in clips:
        if not c.get('audioOnly05') and c.get('asset') in assets and assets[c['asset']].get('kind') in ('image','video'):tracks.setdefault(c.get('track'),[]).append(c)
    for lane in tracks.values():
        lane.sort(key=lambda q:q['start'])
        for l,r in zip(lane,lane[1:]):
            j=r.get('join')
            if not isinstance(j,dict) or j.get('overlay08') or j.get('kind') not in KINDS or j.get('leftId')!=l['id']:continue
            d=j.get('duration');actual=l['start']+l['duration']-r['start']
            if isinstance(d,bool) or not isinstance(d,(int,float)) or not math.isfinite(d):continue
            if not 1<=d<=min(l['duration'],r['duration'],10000) or abs(actual-d)>1.001 or l['start']>=r['start']:continue
            incoming[r['id']]=(j['kind'],float(d));outgoing[l['id']]=float(d)
    return incoming,outgoing
def video(kind,d,curve=None):
    """Assumes clip-local PTS. Full strength only during actual geometric overlap; alpha preserved."""
    if kind in visual05.J:return visual05.transition(kind,d,curve=curve)
    if kind in pack04.JOINS:return pack04.join(kind,d,curve=curve)
    sec=d/1000
    t=phase(f'clip(T/{sec:.9f},0,1)',curve);x='((X+.5)/W)';y='((Y+.5)/H)';hyp=lambda x,y: f'hypot({x},{y})'
    def ease(q):return f'(st(2,clip(({q}),0,1));ld(2)*ld(2)*(3-2*ld(2)))'
    p='ld(0)'
    if kind=='fade': k=p
    elif kind=='wipeLeft': k=f'lt({x},{p})'
    elif kind=='wipeUp':k=f'lt(1-{y},{p})'
    elif kind=='diagonal':k=f'lt(({x}+{y})/2,{p})'
    elif kind=='circle':k=ease(f'({p}*1.10-{hyp(x+"-.5",y+"-.5")}*1.41421356237)/.10')
    elif kind=='diamond':k=ease(f'({p}*1.03-2*(abs({x}-.5)*W+abs({y}-.5)*H)/(W+H))/.03')
    elif kind=='angular':k=f'lte(mod((atan2(.5-{y},{x}-.5)+1.5*PI)/(2*PI)+1,1),{p})'
    elif kind=='dots':k=f'lt({hyp("mod("+x+"*12,1)-.5","mod((1-"+y+")*12,1)-.5")}*{hyp(x,"1-"+y)},{p})'
    elif kind=='curtain':k=ease(f'(2*{p}-abs({x}-.5)/max(.000001,{p}))/.5')
    else:k=f'gte(mod(10*{x},1),{ease(f"({x}-{p}*1.5+.5)/.5")})'
    alpha=f"st(0,{t});alpha(X,Y)*if(lte(ld(0),0),0,if(gte(ld(0),1),1,{k}))"
    return ["format=gbrap",f"geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='{alpha}':interpolation=nearest:enable='lt(t,{sec:.9f})'"]
def audio(incoming,outgoing,clip_duration):
    out=[]
    if incoming:out.append(f'afade=t=in:st=0:d={incoming[1]/1000:.9f}:curve=qsin')
    if outgoing:out.append(f'afade=t=out:st={(clip_duration-outgoing)/1000:.9f}:d={outgoing/1000:.9f}:curve=qsin')
    return out

def overlays(clips,assets,fps):
    # New transitions extend only the visible edges. Never move source or audio time.
    before={};after={};tracks={}
    for c in clips:
        if c.get('enabled') is not False and not c.get('audioOnly05') and assets.get(c.get('asset'),{}).get('kind') in ('image','video'):
            tracks.setdefault(c.get('track'),[]).append(c)
    for lane in tracks.values():
        lane.sort(key=lambda c:c['start'])
        for l,r in zip(lane,lane[1:]):
            j=r.get('join')
            if not isinstance(j,dict) or not j.get('overlay08') or j.get('leftId')!=l['id'] or j.get('kind') not in KINDS:continue
            if abs(l['start']+l['duration']-r['start'])>1.001:continue
            d=j.get('duration')
            if not isinstance(d,(int,float)) or not math.isfinite(d) or not 0<d<=10001:continue
            frames=min(math.floor(d*fps/1000+.5),math.floor(min(l['duration'],r['duration'],10000)*fps/1000+1e-4))
            if frames<2:continue
            before[r['id']]=(frames//2,j['kind'],frames)
            after[l['id']]=(frames-frames//2,j['kind'],frames)
    return before,after
