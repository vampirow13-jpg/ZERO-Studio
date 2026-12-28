"""Generate the same SDR display table that the monitor consumes. Never interpolate raw .cube commands into FFmpeg."""
import base64,subprocess,json,os,math,hashlib
from pathlib import Path
from functools import lru_cache
from dsp05 import jsruntime
ROOT=Path(__file__).resolve().parent
@lru_cache(maxsize=32)
def lut(key):
 js,env=jsruntime();q=subprocess.run([js,str(ROOT/'grade05-worker.cjs')],input=key.encode(),capture_output=True,timeout=15,env={**os.environ,**env})
 if q.returncode or len(q.stdout)!=17**3*4:raise ValueError('Не удалось построить таблицу цвета ZERO')
 s=q.stdout;lines=['TITLE "ZERO SDR"','LUT_3D_SIZE 17','DOMAIN_MIN 0 0 0','DOMAIN_MAX 1 1 1']
 lines+=['%.8f %.8f %.8f'%(s[i]/255,s[i+1]/255,s[i+2]/255) for i in range(0,len(s),4)]
 return ('\n'.join(lines)+'\n').encode('ascii')
def knob(x,lo=-50,hi=50):
 try:z=float(x)
 except (TypeError,ValueError):return 0
 return max(lo,min(hi,z)) if math.isfinite(z) else 0
def filters(c,work):
 q=c.get('color05')
 if not isinstance(q,dict) or not q or q.get('enabled',True) is False:return []
 strength=knob(q.get('strength',100),0,100)/100
 if not strength:return []
 key=json.dumps(q,ensure_ascii=True,separators=(',',':'),sort_keys=True)
 if len(key)>65536:raise ValueError('Слишком большой блок параметров цвета ZERO')
 name='zero-grade-'+hashlib.sha256(key.encode()).hexdigest()[:20]+'.cube';destination=Path(work)/name
 if not destination.exists():destination.write_bytes(lut(key))
 chain=['format=rgba','lut3d=file='+name+':interp=trilinear'];base=q.get('base',{})
 if not isinstance(base,dict):return chain
 sharp=knob(base.get('sharpness'))/50*.8*strength;clar=knob(base.get('clarity'))/50*.7*strength;grain=knob(base.get('grain'))/50*14*strength;vig=knob(base.get('vignette'))/50*.70*strength
 if any((sharp,clar,grain,vig)):
  # Deterministic local texture independent of rendering thread count. 1px/3px unsharp, signed edge light and fixed-pattern grain.
  fields=[]
  for ch in 'rgb':
   v=f'{ch}(X,Y)';calc=v
   for d,gain in [(1,sharp),(3,clar)]:
    if gain:calc+=f'+({gain:.8f})*({v}-({ch}(X-{d},Y)+{ch}(X+{d},Y)+{ch}(X,Y-{d})+{ch}(X,Y+{d}))/4)'
   if vig:calc+=f'-({vig:.8f})*{v}*min(1,(pow((X+0.5)/W*2-1,2)+pow((Y+0.5)/H*2-1,2))/2)'
   if grain:calc+=f'+({grain:.8f})*(mod(X*1327+Y*3929+mod(X*Y,47)*73,257)/128-1)'
   fields.append(ch+"='clip("+calc+",0,255)'")
  chain+=['format=gbrap','geq='+':'.join(fields)+":a='alpha(X,Y)':interpolation=nearest"]
 return chain
