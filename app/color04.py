"""Studio 0.4 SDR display grading. The same bounded RGB lattice goes to FFmpeg and Canvas.
The 15 CC0 3-D artistic .cube files have independent creative transforms; see grade04/manifest.
"""
from pathlib import Path
from functools import lru_cache
import json, math, hashlib, re
BASE=Path(__file__).resolve().parent/'web'/'grade04'
N=17;clamp=lambda x:max(0.,min(1.,x))
def _v(q,k,default,lo,hi):
    x=q.get(k,default)
    if isinstance(x,bool):return default
    try:x=float(x)
    except (TypeError,ValueError):return default
    return max(lo,min(hi,x)) if math.isfinite(x) else default
def clean(q):
    if not isinstance(q,dict) or q.get('enabled',True) is False:return None
    lut=q.get('lut','none')
    if not isinstance(lut,str) or lut not in look_ids():lut='none'
    tup=(_v(q,'exposure',0,-3,3),_v(q,'contrast',1,0,2),_v(q,'saturation',1,0,2),_v(q,'temperature',0,-1,1),_v(q,'tint',0,-1,1),_v(q,'strength',1,0,1),lut)
    return None if tup[5]==0 or tup[:5]==(0,1,1,0,0) and lut=='none' else tup
@lru_cache(maxsize=1)
def look_ids():
    f=BASE/'manifest.json';return {r['id'] for r in json.loads(f.read_text('utf8'))['looks']} if f.is_file() else set()
@lru_cache(maxsize=25)
def read_cube(id):
    if id=='none' or id not in look_ids():return None
    values=[]
    for line in (BASE/(id+'.cube')).read_text('utf8').splitlines():
        if line and line[0].isdigit():values.extend(map(float,line.split()))
    if len(values)!=3*N**3:raise ValueError('Invalid bundled 3-D LUT')
    return values
def sample(lut,r,g,b):
    if lut is None:return (r,g,b)
    r=clamp(r)*(N-1);g=clamp(g)*(N-1);b=clamp(b)*(N-1)
    ri=min(N-2,int(r));gi=min(N-2,int(g));bi=min(N-2,int(b));r-=ri;g-=gi;b-=bi
    ix=(ri+N*gi+N*N*bi)*3; rg=N*3; bb=N*N*3
    def mix(x,y,t):return x+(y-x)*t
    return tuple(mix(mix(mix(lut[ix+k],lut[ix+3+k],r),mix(lut[ix+rg+k],lut[ix+rg+3+k],r),g),mix(mix(lut[ix+bb+k],lut[ix+bb+3+k],r),mix(lut[ix+bb+rg+k],lut[ix+bb+rg+3+k],r),g),b) for k in range(3))
def lin(x):return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def srgb(x):return 12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055
@lru_cache(maxsize=32)
def cube_bytes(key):
    ev,cn,sa,t,h,s,id=key
    lut=read_cube(id);n=N
    # Linear-light WB+exposure, followed by display-referred contrast and Rec.709 luma sat.
    times=[2**(ev+.32*t+.09*h),2**(ev-.15*h),2**(ev-.32*t+.09*h)]
    corr=[[clamp((srgb(lin(i/(n-1))*times[j])-.5)*cn+.5) for i in range(n)] for j in range(3)]
    lines=['TITLE "RedCon display-referred SDR"',f'LUT_3D_SIZE {n}','DOMAIN_MIN 0 0 0','DOMAIN_MAX 1 1 1']
    for b in range(n):
        for g in range(n):
            for r in range(n):
                rgb=(corr[0][r],corr[1][g],corr[2][b]);l=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]
                result=sample(lut,*[clamp(l+(v-l)*sa) for v in rgb])
                out=[round(math.floor((old/(n-1)*(1-s)+v*s)*255+.5)/255,7) for old,v in zip((r,g,b),result)]
                lines.append(' '.join(f'{x:.7f}' for x in out))
    return ('\n'.join(lines)+'\n').encode('ascii')
def legacy_filters(clip,work):
    k=clean(clip.get('color04'));
    if k is None:return []
    # No user-controlled path or filter expression.
    fn='grade04-'+hashlib.sha256(repr(k).encode()).hexdigest()[:20]+'.cube';p=Path(work)/fn
    if not p.is_file():p.write_bytes(cube_bytes(k))
    return ['format=rgba',f'lut3d=file={fn}:interp=trilinear']

def filters(clip,work):
    from grade05 import filters as new
    return legacy_filters(clip,work)+new(clip,work) if clip.get('color05') else legacy_filters(clip,work)
