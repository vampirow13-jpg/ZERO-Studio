"""RedCon DSP definitions. Only finite numbers and allowlisted filter strings."""
import math
from pathlib import Path
def clamp(x,lo,hi,default=0):
    try:x=float(x)
    except (TypeError,ValueError):return default
    return min(hi,max(lo,x)) if math.isfinite(x) else default
def chain(clip):
    fx=clip.get('soundFx');out=[]
    if not isinstance(fx,dict):return out
    pan=clamp(fx.get('pan'),-1,1)
    if pan:out.append(f'pan=stereo|c0={min(1,1-pan):.5f}*c0|c1={min(1,1+pan):.5f}*c1')
    if fx.get('mono') is True:out.append('pan=stereo|c0=0.5*c0+0.5*c1|c1=0.5*c0+0.5*c1')
    freqs=(31,63,125,250,500,1000,2000,4000,8000,16000)
    for f,g in zip(freqs,fx.get('eq',[]) if isinstance(fx.get('eq'),list) else []):
        g=clamp(g,-18,18)
        if g:out.append(f'equalizer=f={f}:t=o:w=1:g={g:.3f}')
    if fx.get('mode')=='radio':out+=['highpass=f=170','lowpass=f=3900','acompressor=threshold=0.1:ratio=3']
    if fx.get('mode')=='telephone':out+=['highpass=f=370','lowpass=f=2800']
    if fx.get('mode')=='room':out+=['aecho=0.8:0.65:37|71:0.25|0.14']
    if fx.get('mode')=='echo':out+=['aecho=0.7:0.65:218|427:0.37|0.14']
    if fx.get('mode')=='robot':out+=['tremolo=f=42:d=0.8']
    if fx.get('gate') is True:out.append('agate=threshold=0.009:ratio=2:attack=4:release=90')
    if fx.get('compress') is True:out.append('acompressor=threshold=0.13:ratio=2.6:attack=8:release=110')
    if fx.get('deesser') is True:out.append('deesser=i=0.4:m=0.45:f=0.55')
    if fx.get('denoise') is True:out.append('afftdn=nf=-30')
    if fx.get('limit') is True:out.append('alimiter=level_in=1:level_out=1:limit=0.92:attack=5:release=50:level=0:latency=1')
    return out
