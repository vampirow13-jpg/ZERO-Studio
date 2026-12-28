"""Streaming keyframe expressions for GEQ. Curves are graph text, never per-frame files."""
from math import isfinite
MASK={'cx':(.5,-1,2),'cy':(.5,-1,2),'width':(.65,.01,3),'height':(.65,.01,3),'rotation':(0,-360,360),'feather':(0,0,1),'roundness':(0,0,1)}
CHROMA={'strength':(1,0,1),'tolerance':(.15,0,1),'softness':(.08,0,1),'spill':(.55,0,1),'shadow':(0,0,1)}
def cap(x,d,a,b):
 try:
  n=float(x)
  return max(a,min(n,b)) if isfinite(n) else d
 except (ValueError,TypeError,OverflowError):return d
def expression(cfg,k,schema,offset=0):
 d,a,b=schema[k];base=cap(cfg.get(k),d,a,b);pts=cfg.get('keys')
 if not isinstance(pts,list) or not pts:return f'{base:.9f}'
 if len(pts)>66:raise ValueError('Слишком много ключей маски или хромакея (максимум 66)')
 K=sorted({cap(p.get('t'),0,0,86400000)/1000:cap(p.get(k),base,a,b) for p in pts if isinstance(p,dict)}.items())
 if not K:return f'{base:.9f}'
 # Each segment is linear and is clamped only at the two outer ends. Balanced lookups.
 t=f'(T+{max(0,offset)/1000:.9f})'
 def seg(lo,hi):
  if hi-lo<=1:
   x,y=K[lo];u,v=K[hi]
   if v==y:return f'{y:.9f}'
   return f'({y:.9f}+({v-y:.9f})*clip(({t}-{x:.9f})/{u-x:.9f},0,1))'
  j=(hi+lo)//2;left=seg(lo,j);right=seg(j,hi)
  return left if left==right else f'if(lt({t},{K[j][0]:.9f}),{left},{right})'
 return seg(0,len(K)-1)
