"""Studio crop/flip/rotate: crop in source space, mirror, rotate, fit."""
import math
def finite(x, lo, hi):
    try: n=float(x)
    except (ValueError, TypeError, OverflowError): return 0.
    return max(lo,min(hi,n)) if math.isfinite(n) else 0.
def normalized(clip):
    t=clip.get('studioTransform') or {}; t=t if isinstance(t,dict) else {}
    c=t.get('crop'); c=c if isinstance(c,dict) else {}
    L,T,R,B=(finite(c.get(k),0,98) for k in ('left','top','right','bottom'))
    R=min(R,98-L);B=min(B,98-T)
    a=(finite(t.get('rotate'),-36000,36000)+180)%360-180
    return L,T,R,B,a,t.get('flipX') is True,t.get('flipY') is True
def filters(clip):
    l,t,r,b,a,fx,fy=normalized(clip)
    interior=finite((clip.get('studioTransform') or {}).get('interiorAngle',0),-180,180)
    if not any((l,t,r,b,a,fx,fy,interior)):return []
    v=['format=rgba']
    if interior:v+=[f"rotate='{interior:.9f}*PI/180':ow=iw:oh=ih:c=none:bilinear=1"]
    if any((l,t,r,b)):
        # Independent endpoints rounded once identically to Canvas, even on odd-size files.
        left=f'floor(iw*{l/100:.10f}+.5)';right=f'floor(iw*{1-r/100:.10f}+.5)'
        top=f'floor(ih*{t/100:.10f}+.5)';bottom=f'floor(ih*{1-b/100:.10f}+.5)'
        v += [f"crop=w='max(1,{right}-{left})':h='max(1,{bottom}-{top})':x='{left}':y='{top}':exact=1"]
    if fx:v+=['hflip']
    if fy:v+=['vflip']
    if a==90:v+=['transpose=clock']
    elif a==-90:v+=['transpose=cclock']
    elif a==-180:v+=['hflip','vflip']
    elif a:
        # FFmpeg/Canvas both positive clockwise, bounding box must grow, RGBA outside transparent.
        rad=a*math.pi/180;sn=abs(math.sin(rad));cs=abs(math.cos(rad))
        v+=[f"rotate='{rad:.12f}':ow='ceil(iw*{cs:.12f}+ih*{sn:.12f})':oh='ceil(ih*{cs:.12f}+iw*{sn:.12f})':c=none:bilinear=1"]
    return v
