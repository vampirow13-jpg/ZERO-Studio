"""ZERO editable sequence graph: projection, visible-window clipping and per-instance leaf identity."""
from copy import deepcopy
from model05 import SEQ_FIELDS,check_graph
def active_seq(p):
    return {'id':p.get('mainSequenceId','main'),'name':p.get('nestedName05',p.get('name','')),**{k:p[k] for k in SEQ_FIELDS if k in p}}
def master(p):
    path=p.get('nestedPath05')
    if not path:return p
    sid=path[0]['id'];seqs=[active_seq(p),*p.get('sequences',[])];s=next((x for x in seqs if x['id']==sid),None)
    if s is None:raise ValueError('Основная секвенция не найдена')
    out={k:v for k,v in p.items() if k not in (*SEQ_FIELDS,'nestedName05','nestedPath05')}
    out.update({k:s[k] for k in SEQ_FIELDS if k in s},mainSequenceId=sid,sequences=[x for x in seqs if x is not s]);return out
def speed(c):
    v=c.get('speed',1)
    if isinstance(v,dict):v=v.get('rate',1)
    return max(.1,min(100,float(v))) if isinstance(v,(float,int)) else 1.
def gain13(n,x,c,low,v,track):
    outer=c.get('audio05') or {}
    child=x.get('audio05') or {}
    if child.get('enabled') is False:child={}
    after=list(child.get('after14') or [])
    rest={k:v for k,v in outer.items() if k not in ('gainDb','gainKeys','enabled','after14')}
    if rest and outer.get('enabled') is not False:
        after.append(dict(v=rest,offset=n['start']-c['start'],duration=c['duration']))
    bus=track.get('audio05') or {}
    if bus and bus.get('enabled') is not False:
        after.append(dict(v=bus,offset=n['start']))
    if after:
        child={**child,'after14':after}
        n['audio05']=child
    if outer.get('enabled') is False or not outer.get('gainKeys') and outer.get('gainDb') is None:return
    offset=low-x['start'];at=n['start']-c['start']
    inner=child.get('gainKeys') or [];group=outer.get('gainKeys') or []
    def level(keys,t,default):
        if not keys:return default
        if t<=keys[0]['t']:return keys[0]['db']
        for a,b in zip(keys,keys[1:]):
            if t<=b['t']:return a['db']+(b['db']-a['db'])*(t-a['t'])/max(1e-8,b['t']-a['t'])
        return keys[-1]['db']
    def val(t):
        db=level(inner,offset+t*v,child.get('gainDb',x.get('volume',0)+(x.get('audio04') or {}).get('gain',0)))+level(group,at+t,outer.get('gainDb',0))
        return max(-60,min(20,db))
    n['audio05']={**child,'gainDb':val(0),'enabled':True}
    if inner or group:
        times={0,n['duration']}|{(k['t']-offset)/v for k in inner}|{k['t']-at for k in group}
        n['audio05']['gainKeys']=[dict(t=t,db=val(t)) for t in sorted(times) if 0<=t<=n['duration']]

def flatten(p):
    if not any(c.get('sequenceId') for c in p['clips']):return p
    check_graph(p)
    graph={s['id']:s for s in p.get('sequences',[])};remaining=[50000]
    def rec(s,depth):
        if depth>32:raise ValueError('Более 32 уровней составных клипов')
        tracks=[];clips=[];caps=list(s.get('captions',[]));layers={}
        for c in s['clips']:layers.setdefault(c['track'],[]).append(c)
        for t in s['tracks']:
            tracks.append(t)
            for c in layers.get(t['id'],[]):
                if c.get('enabled') is False:continue
                if not c.get('sequenceId'):
                    remaining[0]-=1
                    if remaining[0]<0:raise ValueError('Слишком много развёрнутых клипов')
                    clips.append(c);continue
                child=graph[c['sequenceId']];rr,cc,ct=rec(child,depth+1);prefix=c['id']+'/';begin=c.get('in',0);v=speed(c);end=begin+c['duration']*v;start=c['start']
                vis=lambda a,b:(max(a,begin),min(b,end))
                for lane in rr:tracks.append({**lane,'id':prefix+lane['id'],'hidden':bool(t.get('hidden') or lane.get('hidden')),'muted':bool(t.get('muted') or c.get('muted') or c.get('detach05') or lane.get('muted'))})
                for x in cc:
                    a,b=vis(x['start'],x['start']+x['duration'])
                    if b<=a:continue
                    xx={**x,'id':prefix+x['id'],'track':prefix+x['track'],'start':start+(a-begin)/v,'duration':(b-a)/v,'in':x.get('in',0)+(a-x['start'])*speed(x)}
                    if v!=1:xx['speed']=v*speed(x)
                    if c.get('audioOnly05'):gain13(xx,x,c,a,v,t)
                    if x.get('join'):xx['join']={**x['join'],'leftId':prefix+x['join']['leftId'],'duration':x['join']['duration']/v}
                    clips.append(xx)
                for x in ct:
                    a,b=vis(x['start'],x['end'])
                    if b>a and not t.get('hidden'):caps.append({**x,'start':start+(a-begin)/v,'end':start+(b-begin)/v})
        return tracks,clips,caps
    tracks,clips,caps=rec(active_seq(p),0);return {**p,'tracks':tracks,'clips':clips,'captions':caps,'sequences':[]}
