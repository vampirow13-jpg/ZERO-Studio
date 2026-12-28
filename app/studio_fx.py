"""CPU adapters of selected GPUImage shader functions. See licences/GPUImage/License.txt."""
import math
PRESETS={'amber':('rgb',(1.14,1.01,.82)),'polar':('rgb',(.85,1.03,1.18)),
    'negative':('invert',()),'light':('expo',(.75,)),'shadow':('gamma',(.69,)),
    'screenprint':('poster',(5,)),'graphite':('contrast',(1.48,)),'bleach':('bright',(.15,))}
def filters(clip):
    expressions=[]
    for row in (clip.get('studioFX') or [])[:6]:
        if not isinstance(row,dict) or row.get('enabled') is False or row.get('id') not in PRESETS:continue
        try:k=float(row.get('amount',80))/100
        except (TypeError,ValueError):continue
        if not math.isfinite(k): continue
        k=min(1,max(0,k))
        if not k:continue
        typ,p=PRESETS[row['id']];fields=[]
        for i,ch in enumerate('rgb'):
            x='val/255'
            y={'rgb':f'({x})*{p[i] if typ=="rgb" else 1}','invert':f'1-({x})','expo':f'({x})*{2**(p[0] if p else 0):.10f}','gamma':f'pow({x},{p[0] if p else 1})','poster':f'floor(({x})*5+0.5)/5','contrast':f'(({x})-.5)*1.48+.5','bright':f'({x})+.15'}[typ]
            fields.append(f"{ch}='floor(val*(1-{k:.7f})+255*clip(({y}),0,1)*{k:.7f}+.5)'")
        expressions.append('lutrgb='+':'.join(fields))
    return expressions
