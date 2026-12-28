"""ZERO native project v2 (240,000 ticks/s) and the v1 editing view (ms, not rounded).
Schema, defaults and extension units: docs/MODEL05.md. Pure conversions, no file IO.
"""
from copy import deepcopy
from fractions import Fraction
from math import isfinite,gcd
TPS=240000
TPMS=240
LIMIT_MS=24*60*60*1000
MAX_SEQS=256
SEQ_FIELDS=('tracks','clips','captions','markers','trackDisplayOrder')
def number(v,low,high,tag):
    if isinstance(v,bool) or not isinstance(v,(int,float)) or not isfinite(v) or not low<=v<=high: raise ValueError('Некорректное значение: '+tag)
    return v
def integer(v,low,high,tag):
    if isinstance(v,bool) or not isinstance(v,int) or not low<=v<=high:raise ValueError('Требуется целое значение: '+tag)
    return v
def ticks(ms):
    return int(round(number(ms,-LIMIT_MS,LIMIT_MS,'ms')*TPMS))
def ms(t):
    t=integer(t,-LIMIT_MS*TPMS,LIMIT_MS*TPMS,'ticks')
    return t//TPMS if t%TPMS==0 else t/TPMS
def rate(p):
    explicit=p.get('fps')
    if isinstance(explicit,dict): num,den=explicit.get('num'),explicit.get('den')
    elif p.get('fpsNum') is not None or p.get('fpsDen') is not None:
        num,den=p.get('fpsNum'),p.get('fpsDen')
        if isinstance(num,int) and isinstance(den,int) and den>0 and isinstance(explicit,(int,float)) and abs(num/den-explicit)>1e-6:
            # A v1 client changed the numeric fps but didn't know to refresh old auxiliary fields.
            return rate({'fps':explicit})
    else:
        value=number(explicit if explicit is not None else 24,1,240,'fps')
        for n,d in [(24000,1001),(30000,1001),(60000,1001),(120000,1001)]:
            if abs(value-n/d)<.000001:return {'num':n,'den':d}
        f=Fraction(str(value)).limit_denominator(100000);num,den=f.numerator,f.denominator
    integer(num,1,24000000,'fps.num');integer(den,1,100000,'fps.den');number(num/den,1,240,'fps');g=gcd(num,den)
    return {'num':num//g,'den':den//g}
def id_ok(v):
    return isinstance(v,str) and 0<len(v)<=256
def _rows(d,key,limit):
    a=d.get(key,[])
    if not isinstance(a,list) or len(a)>limit or any(not isinstance(x,dict) for x in a):raise ValueError('Некорректные данные: '+key)
    return a
def _idmap(rows,tag):
    d={}
    for row in rows:
        k=row.get('id')
        if not id_ok(k) or k in d: raise ValueError('Пустой или повторный ID: '+tag)
        d[k]=row
    return d
def check_graph(p):
    main=p.get('mainSequenceId','main')
    rows=_rows(p,'sequences',MAX_SEQS-1)
    if not id_ok(main):raise ValueError('Некорректный ID основной секвенции')
    seq=_idmap([{'id':main,**{k:p[k] for k in SEQ_FIELDS if k in p}}]+rows,'секвенция')
    links={k:set() for k in seq};tot=0;assets=_idmap(_rows(p,'assets',5000),'медиа')
    for sid,s in seq.items():
        tracks=_idmap(_rows(s,'tracks',256),'дорожка'); clips=_idmap(_rows(s,'clips',10000),'клип');tot+=len(clips)
        if tot>10000:raise ValueError('Слишком много клипов в секвенциях')
        if any(t.get('kind') not in ('video','audio','text','effect') for t in tracks.values()):
            raise ValueError('Неизвестный тип дорожки')
        for c in clips.values():
            if c.get('track') not in tracks:raise ValueError('Клип ссылается на отсутствующую дорожку')
            if c.get('asset') and c['asset'] not in assets:raise ValueError('Клип ссылается на отсутствующее медиа')
            if c.get('sequenceId'):
                if c['sequenceId'] not in seq:raise ValueError('Клип ссылается на отсутствующую секвенцию')
                if c.get('asset'):raise ValueError('У клипа не может быть двух источников')
                links[sid].add(c['sequenceId'])
            asset=assets.get(c.get('asset'),{})
            kind=asset.get('kind')
            if c.get('sequenceId'):
                kinds={t.get('kind') for t in seq[c['sequenceId']]['tracks']}
                expected=next((k for k in ('video','text','audio','effect') if k in kinds),None)
            elif not c.get('asset'):
                expected='effect' if c.get('kind')=='effect' else 'text' if c.get('kind')=='text' or isinstance(c.get('text'),str) else None
            elif c.get('kind') in ('text','effect'):expected=None
            elif c.get('audioOnly05'):expected='audio' if kind=='video' and asset.get('hasAudio') else None
            else:expected={'image':'video','video':'video','audio':'audio'}.get(kind)
            if tracks[c['track']]['kind']!=expected:raise ValueError('Клип несовместим с дорожкой '+c['track'])
            number(c.get('start'),0,LIMIT_MS,'clip.start');number(c.get('duration'),1/TPMS,LIMIT_MS,'clip.duration')
            if c.get('in') is not None:number(c.get('in'),0,LIMIT_MS,'clip.in')
        _rows(s,'markers',10000);_rows(s,'captions',30000)
    done=set();active=set()
    def visit(sid):
        if sid in active:raise ValueError('Нельзя вложить секвенцию саму в себя')
        if sid in done:return
        active.add(sid)
        for dst in links[sid]:visit(dst)
        active.remove(sid);done.add(sid)
    for k in seq:visit(k)
    return p
def _point(row,f,keys):
    row=deepcopy(row)
    for k in keys:
        if row.get(k) is not None:row[k]=f(row[k])
    return row
def _time_series(data, f):
    # Timeline coordinates, not DSP device knobs (e.g. compression attack in ms).
    for key in ('keys','volumeKeys','volumeKeys05','volumeKeys5','speedPoints'):
        if isinstance(data.get(key),list):data[key]=[_point(row,f,('t','time')) if isinstance(row,dict) else row for row in data[key]]
    if isinstance(data.get('keyframes'),dict):
        for k,v in data['keyframes'].items():
            if isinstance(v,list):data['keyframes'][k]=[_point(row,f,('t','time')) if isinstance(row,dict) else row for row in v]
    for key in ('motion04','speed05','audio05','mask05','key04'):
        if isinstance(data.get(key),dict):
            for k in ('keys','points','basePoints','volumeKeys','gainKeys'):
                if isinstance(data[key].get(k),list):data[key][k]=[_point(row,f,('t','time')) if isinstance(row,dict) else row for row in data[key][k]]
    if isinstance(data.get('speed05'),dict):data['speed05']=_point(data['speed05'],f,('offset','baseIn'))
    if isinstance(data.get('reverse05'),dict):
        rev=_point(data['reverse05'],f,('sourceIn','sourceDuration'))
        if isinstance(rev.get('speedOriginal'),dict):
            rev['speedOriginal']=_time_series(_point(rev['speedOriginal'],f,('in','duration')),f)
        data['reverse05']=rev
    if isinstance(data.get('join'),dict):data['join']=_point(data['join'],f,('duration',))
    return data
def _caption_time(c,f):
    r=_point(c,f,('start','end'))
    for name in ('tokens','words05'):
        if isinstance(r.get(name),list):r[name]=[_point(w,f,('start','end')) for w in r[name] if isinstance(w,dict)]
    return r
def _frame_props(c,f):
    return _time_series(_point(c,f,('start','duration','fadeIn','fadeOut','transitionDuration')),f)
def _encode_seq(seq):
    rows=[{**_time_series(deepcopy(r),ticks),'clips':[]} for r in seq.get('tracks',[])]
    groups={r['id']:r for r in rows}
    for order,c in enumerate(seq.get('clips',[])):
        data=_frame_props(c,ticks);tid=data.pop('track');aid=data.pop('asset',None);sid=data.pop('sequenceId',None)
        data['source']={'assetId':aid} if aid else {'sequenceId':sid} if sid else {}
        data['sourceIn']=ticks(data.pop('in',0));data['editOrder']=order
        if 'in' not in c:data['implicitSourceIn']=True
        groups[tid]['clips'].append(data)
    out={k:deepcopy(v) for k,v in seq.items() if k not in ('tracks','clips','markers','captions')}
    out.update(tracks=rows,markers=[_point(x,ticks,('t','start','end')) for x in seq.get('markers',[])],
        captions=[_caption_time(x,ticks) for x in seq.get('captions',[])])
    return out
def _decode_seq(seq):
    ts=[];cs=[]
    for track in _rows(seq,'tracks',256):
        ts.append(_time_series({k:deepcopy(v) for k,v in track.items() if k!='clips'},ms))
        for c in _rows(track,'clips',10000):
            data=_frame_props(c,ms);source=data.pop('source',{})
            if not isinstance(source,dict):raise ValueError('Некорректный источник клипа')
            data['track']=track['id'];src_in=ms(data.pop('sourceIn',0));implicit=data.pop('implicitSourceIn',False)
            if src_in or not implicit:data['in']=src_in
            for key,prop in [('assetId','asset'),('sequenceId','sequenceId')]:
                if source.get(key) is not None:data[prop]=source[key]
            ix=data.pop('editOrder',len(cs));integer(ix,0,10000,'editOrder');cs.append((ix,data))
    result={k:deepcopy(v) for k,v in seq.items() if k not in ('tracks','clips','markers','captions')}
    result.update(tracks=ts,clips=[x[1] for x in sorted(cs,key=lambda x:x[0])],markers=[_point(x,ms,('t','start','end')) for x in _rows(seq,'markers',10000)],captions=[_caption_time(x,ms) for x in _rows(seq,'captions',30000)])
    return result
def encode(p):
    if p.get('nestedPath05'):
        from nested05 import master
        p=master(p)
    check_graph(p);r=rate(p); main=p.get('mainSequenceId','main')
    root={k:deepcopy(v) for k,v in p.items() if k not in (*SEQ_FIELDS,'sequences','mainSequenceId','fps','fpsNum','fpsDen','assets','version','ticksPerSecond')}
    if isinstance(root.get('master'),dict):root['master']=_time_series(root['master'],ticks)
    seq={'id':main,**{k:p[k] for k in SEQ_FIELDS if k in p}}
    return {**root,'version':2,'ticksPerSecond':TPS,'fps':r,'mainSequenceId':main,'assets':[_point(a,ticks,('duration',)) for a in p.get('assets',[])],'sequences':[_encode_seq(seq)]+[_encode_seq(s) for s in p.get('sequences',[])]}
def decode(native):
    if not isinstance(native,dict) or native.get('version')!=2 or native.get('ticksPerSecond')!=TPS:raise ValueError('Неизвестная версия/шкала проекта ZERO')
    r=rate(native); main=native.get('mainSequenceId')
    ss=[_decode_seq(s) for s in _rows(native,'sequences',MAX_SEQS)]
    g=_idmap(ss,'секвенция');selected=g.pop(main,None)
    if not selected:raise ValueError('Не найдена основная секвенция')
    root={k:deepcopy(v) for k,v in native.items() if k not in ('version','ticksPerSecond','fps','mainSequenceId','assets','sequences')}
    if isinstance(root.get('master'),dict):root['master']=_time_series(root['master'],ms)
    root.update(version=1,ticksPerSecond=1000,fps=r['num']/r['den'],fpsNum=r['num'],fpsDen=r['den'],mainSequenceId=main,assets=[_point(a,ms,('duration',)) for a in _rows(native,'assets',5000)],sequences=list(g.values()),**{k:v for k,v in selected.items() if k in SEQ_FIELDS})
    return check_graph(root)
