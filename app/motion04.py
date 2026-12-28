"""Windows Studio 0.4: paired RGB key / piecewise-linear 2D animation."""
from math import isfinite, sqrt, sin, cos, radians, ceil, floor
import re
from studio_transform import normalized as geometry

RANGES={'x':(0,-3,3),'y':(0,-3,3),'scale':(1,.05,4),'angle':(0,-720,720),'opacity':(1,0,1)}
def v(n,d,lo,hi):
    try:x=float(n)
    except (ValueError,TypeError,OverflowError):return d
    return max(lo,min(hi,x)) if isfinite(x) else d
def keys(c):
    m=c.get('motion04');out={}
    if not isinstance(m,dict) or m.get('enabled') is not True or not isinstance(m.get('keys'),list):return []
    for k in m['keys'][:32]:
        if not isinstance(k,dict):continue
        t=round(v(k.get('t'),0,0,c.get('duration',28800000)))
        out[t]={'t':t,'curve05':k.get('curve05',{}),**{n:v(k.get(n),*r) for n,r in RANGES.items()}}
    return [out[i] for i in sorted(out)]
def field(K,n,u):
    a=K[0];expr=f'{a[n]:.7f}'
    for b in K[1:]:
        if a[n]!=b[n]:
            p=f"clip((({u})-{a['t']/1000:.6f})/{(b['t']-a['t'])/1000:.6f},0,1)"
            cfg=a.get('curve05') or {};cfg=cfg if isinstance(cfg,dict) else {};kind=cfg.get('type')
            if kind in ('hold','easein','easeout','easeboth','bezier'):
                l=v(cfg.get('from'),0,0,1);r=v(cfg.get('to'),1,0,1);c1=v(cfg.get('p1'),.1,0,1);c2=v(cfg.get('p2'),.9,0,1)
                def poly(x):
                    if kind=='hold':return float(x>=1-1e-10)
                    if kind=='easein':return x*x
                    if kind=='easeout':return x*(2-x)
                    if kind=='easeboth':return x*x*(3-2*x)
                    return 3*(1-x)**2*x*c1+3*(1-x)*x*x*c2+x**3
                y0=poly(l);dy=poly(r)-y0
                if abs(dy)>1e-12:
                    x=f'({l:.8f}+{(r-l):.8f}*{p})'
                    if kind=='hold':y=f'gte({x},0.9999999999)'
                    elif kind=='easein':y=f'({x})^2'
                    elif kind=='easeout':y=f'({x})*(2-{x})'
                    elif kind=='easeboth':y=f'({x})^2*(3-2*{x})'
                    else:y=f'({x}*({(3*c1):.8f}+{x}*({(3*c2-6*c1):.8f}+{x}*{(1+3*c1-3*c2):.8f})))'
                    p=f'(({y}-{y0:.9f})/({dy:.9f}))'
            expr+=f"+({(b[n]-a[n]):.7f})*({p})"
        a=b
    return '('+expr+')'
def export_key(c,ad,offset,directory,index):
    """Native static RGB key for opaque sources. Keep the full expression for animated keys and source alpha."""
    k=c.get('key04')
    if not isinstance(k,dict) or k.get('enabled') is not True:return []
    if (ad.get('codec06') not in ('h264','mpeg4','mpeg2video','mjpeg') or ad.get('kind')!='video'
        or k.get('keys') or k.get('shadow') or k.get('strength',1)!=1):
        return chroma(c,offset)
    color=k.get('color','#00ff00')
    if not isinstance(color,str) or not re.fullmatch(r'#[0-9a-fA-F]{6}',color):return chroma(c,offset)
    tol=v(k.get('tolerance'),.15,.00001,1);soft=v(k.get('softness'),.08,.0001,1)
    spill=v(k.get('spill'),.55,0,1)
    filters=['format=rgba',f'colorkey=0x{color[1:]}:{tol:.8f}:{soft:.8f}']
    rgb=[int(color[i:i+2],16)/255 for i in (1,3,5)]
    dom=rgb.index(max(rgb));first=(dom+1)%3;second=(dom+2)%3
    if spill and rgb[dom]-max(rgb[first],rgb[second])>24/255:
        # Bake a bounded spill correction once per shot. The native key computes alpha at full precision.
        lut=directory/f'spill{index}.cube'
        step=32;span=max(.22,soft*2);values=[n/step for n in range(step+1)]
        with lut.open('w',encoding='ascii') as fp:
            fp.write(f'LUT_3D_SIZE {step+1}\n')
            for b in values:
                for g in values:
                    for r in values:
                        src=[r,g,b]
                        delta=sqrt(((r-rgb[0])**2+(g-rgb[1])**2+(b-rgb[2])**2)/3)
                        strength=spill*max(0,min(1,1-(delta-tol)/span))
                        src[dom]-=strength*max(0,src[dom]-max(src[first],src[second]))
                        fp.write('%.7f %.7f %.7f\n'%tuple(src))
        filters.extend([f'lut3d=file={lut.name}:interp=tetrahedral','format=rgba'])
    return filters

def chroma(c,offset=0):
    k=c.get('key04')
    if not isinstance(k,dict) or k.get('enabled') is not True:return []
    color=k.get('color','#00ff00')
    if not isinstance(color,str) or not re.fullmatch(r'#[0-9a-fA-F]{6}',color):color='#00ff00'
    rgb=[int(color[i:i+2],16) for i in (1,3,5)]
    tol=v(k.get('tolerance'),.15,0,1);soft=v(k.get('softness'),.08,0,1);spill=v(k.get('spill'),.55,0,1)
    from visualkeys05 import expression,CHROMA
    p=lambda n:expression(k,n,CHROMA,offset)
    tp,sp,pp,sr,shad=(p(n) for n in ('tolerance','softness','spill','strength','shadow'))
    chans=[f'{n}(X,Y)' for n in 'rgb']; dist='sqrt('+ '+'.join(f'({x}-{q})^2' for x,q in zip(chans,rgb))+f')/{255*sqrt(3):.10f}'
    mask=f"clip((({dist})-{tp})/max(.0001,{sp}),0,1)"
    dom=rgb.index(max(rgb));other=[i for i in range(3) if i!=dom]
    if (spill or k.get('keys')) and rgb[dom]-max(rgb[i] for i in other)>24:
        a=chans[dom];mx='max('+','.join(chans[i] for i in other)+')'
        near=f"clip(1-(({dist})-{tp})/max(.22,({sp})*2),0,1)"
        chans[dom]=f'{a}-gt({dist},{tp})*max(0,{a}-{mx})*({pp})*({near})'
    opts=':'.join(f"{n}='{ex}'" for n,ex in zip('rgb',chans))
    mask=f"(1-({sr})+({sr})*({mask}))"
    out=['format=gbrap',f"geq={opts}:a='alpha(X,Y)*{mask}':interpolation=nearest"]
    if shad!='0.000000000':
        dx='max(1,round(W*.007))';dy='max(1,round(H*.012))'
        m=f"(gte(X,{dx})*gte(Y,{dy})*alpha(X-{dx},Y-{dy})*({shad})*.75/255)"
        a=f"(alpha(X,Y)+(255-alpha(X,Y))*{m})"
        opts=':'.join(f"{n}='{n}(X,Y)*alpha(X,Y)/max(.001,{a})'" for n in 'rgb')
        out.append(f"geq={opts}:a='{a}':interpolation=nearest")
    return out+['format=rgba']
def fit(c,ad,w,h):
    iw=max(1,v(ad.get('width'),w,1,65536));ih=max(1,v(ad.get('height'),h,1,65536));l,t,r,b,ang,_,_=geometry(c)
    iw=max(1,floor(iw*(1-r/100)+.5)-floor(iw*l/100+.5));ih=max(1,floor(ih*(1-b/100)+.5)-floor(ih*t/100+.5))
    a=radians(ang);iw,ih=ceil(iw*abs(cos(a))+ih*abs(sin(a))-1e-8),ceil(iw*abs(sin(a))+ih*abs(cos(a))-1e-8)
    sc=v(c.get('scale'),1,.005,5);sx=max(2,round(w*sc/2)*2);sy=max(2,round(h*sc/2)*2);f=min(sx/iw,sy/ih)
    return max(2,round(iw*f/2)*2),max(2,round(ih*f/2)*2)
def compose(c,ad,w,h,fps,a,st,start,oldx,oldy):
    K=keys(c);chain=[]
    from transform05 import normalized
    zy,baseangle,ax,ay=normalized(c);zx=v(c.get('scale'),1,.005,5);stretch=zy/zx if c.get('transform05') else 1
    if not K and (baseangle or stretch!=1):K=[{k:r[0] for k,r in RANGES.items()}|{'t':0}]
    if not K:return chain,oldx,oldy
    # Frame-based coordinates in perspective use 'on' (FFmpeg starts at 1). T in geq uses seconds.
    u=f'(T+{(a-st)/1000:.9f})'
    if any(k['opacity']!=1 for k in K):
        op=field(K,'opacity',u);chain+=['format=gbrap',f"geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='alpha(X,Y)*{op}':interpolation=nearest"]
    geom=baseangle or stretch!=1 or any(k['scale']!=1 or k['angle']!=0 for k in K)
    if not geom:
        for axis in ('x','y'):
            if any(k[axis]!=0 for k in K):
                val=field(K,axis,f'(t+{(start-st)/1000:.8f})')
                if axis=='x':oldx+='+'+val
                else:oldy+='+'+val
        return chain,oldx,oldy
    iw,ih=fit(c,ad,w,h); pad=max(2,ceil(max(iw,ih)*.012))
    u=f'((on-1)/{fps:.9f}+{(a-st)/1000:.9f})'; outputT=f'((on-1)/{fps:.9f}+{(a-start)/1000:.9f})'
    x=f"(0.5+({re.sub(r'(?<![A-Za-z])t(?![A-Za-z])',outputT,oldx)})+{field(K,'x',u)})*W"
    y=f"(0.5+({re.sub(r'(?<![A-Za-z])t(?![A-Za-z])',outputT,oldy)})+{field(K,'y',u)})*H"
    sc=field(K,'scale',u);rot=f"({field(K,'angle',u)}+{baseangle:.8f})*PI/180"
    ax=(ax-.5)*iw;ay=(ay-.5)*ih*stretch;x=f"({x}+{ax:.7f}*{sc})";y=f"({y}+{ay:.7f}*{sc})"
    opts=[]
    for i,(hx,hy) in enumerate(((-1,-1),(1,-1),(-1,1),(1,1))):
        dx=hx*(iw+2*pad)/2-ax;dy=hy*(ih+2*pad)*stretch/2-ay
        opts.extend([f"x{i}='{x}+{sc}*({dx:.5f}*cos({rot})-({dy:.5f})*sin({rot}))'",f"y{i}='{y}+{sc}*({dx:.5f}*sin({rot})+({dy:.5f})*cos({rot}))'"])
    # 1 fixed-size transparent intermediate (not a zoom-dependent 4× scratch). The outside
    # border prevents the perspective filter's edge-extension from repeating colored corners.
    chain+=['format=gbrap',f'pad=iw+{2*pad}:ih+{2*pad}:{pad}:{pad}:color=black@0',f'scale={w}:{h}:flags=bilinear','format=gbrap','perspective='+':'.join(opts)+':sense=destination:eval=frame:interpolation=linear','setsar=1']
    return chain,'0','0'
