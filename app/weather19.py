"""Procedural atmosphere layers, in the same four-second time domain as Canvas."""
import math
from functools import lru_cache
from text05 import Image, ImageDraw
MODES={'rain','storm','snow','fog','leaves','fireflies'}

@lru_cache(maxsize=1)
def cloud():
    alpha=Image.new('L',(205,123))
    alpha.putdata([round(255*max(0,1-math.hypot(x/102,y/61))) for y in range(-61,62) for x in range(-102,103)])
    return alpha

@lru_cache(maxsize=47)
def mist(strength):
    return cloud().point(lambda a:round(a*strength/255))

def frame(ms,w,h,mode,amount):
    t=(ms%4000)/4000
    scale=h/540
    def rand(i,s):return ((i+5)*(i*67+103*s+281)+157*s)%2017/2017
    im=Image.new('RGBA',(w,h));g=ImageDraw.Draw(im)
    def color(rgb,a):return (*rgb,round(255*max(0,min(1,a))))
    if mode=='fog':
        # Cached falloff masks keep the inner compositing loop in Pillow.
        W,H=320,192
        alpha=Image.new('L',(1,H))
        alpha.putdata([round(.38*max(0,(y/H-.12)/.88)*255*amount) for y in range(H)])
        alpha=alpha.resize((W,H))
        for i in range(21):
            x=(rand(i,3)+t)%1
            y=.48+rand(i,1)*.52+.09*math.cos(math.tau*t+i)
            stamp=mist(round(46*amount*min(1,x*5,(1-x)*5)))
            alpha.paste(255,(round(x*W)-102,round(y*H)-61,round(x*W)+103,round(y*H)+62),stamp)
        im.paste((218,231,244),(0,0,w,h))
        im.putalpha(alpha.resize((w,h),Image.Resampling.BILINEAR))
        return im
    storm=mode=='storm';rain=mode in ('rain','storm');bugs=mode=='fireflies';leaves=mode=='leaves'
    base=None
    if storm:base=Image.new('RGBA',im.size,color((165,202,255),amount*(.08+.33*math.exp(-340*(t-.39)**2))))
    n=840 if storm else 595 if rain else 355 if mode=='snow' else 52 if bugs else 72
    for i in range(n):
        z=rand(i,2);k=1+i%3;q=math.tau*(rand(i,5)+t)
        x=rand(i,3);y=rand(i,8);a=.21+z*.66
        if rain:
            y+=t*(3+k);x-=t*(2 if storm else 1);a*=.43+.37*z
        elif bugs:
            x+=.12*math.sin(q);y+=.12*math.cos(2*q+i);a*=.5+.5*math.sin(q*k)
        else:
            y+=t*(1+(z>.75));x+=.051*math.sin(q)+.018*math.cos(2*q+y*math.tau)+(t if leaves else 0)
        x%=1;y%=1;a*=amount*min(1,x*22,y*22,(1-x)*22,(1-y)*22);x*=w;y*=h
        if rain:
            d=scale*(8+33*z*z)
            g.line((x,y,x+d*(.39 if storm else .17),y-d),fill=color((224,243,255) if z>.81 else (185,218,239),a),width=max(1,round(scale*(.42+1.12*z*z))))
        elif leaves:
            size=scale*(3+10*z);c=math.cos(q*k)*size;s=math.sin(q*k)*size;b=.42*math.cos(q*3)
            rgb=[(255,202,96),(235,125,61),(189,73,39),(249,178,50)][i%4]
            g.polygon([(x-c,y-s),(x-s*b,y+c*b),(x+c,y+s),(x+s*b,y-c*b)],fill=color(rgb,a))
        else:
            rad=max(.56,scale*(.7+3*z**3));rgb=(255,236,118) if bugs else (239,248,255)
            if bugs or z>.78:
                for j,m in [(4,1),(2,2),(1.4,3)]:
                    r=rad*j;g.ellipse((x-r,y-r,x+r,y+r),fill=color(rgb,a*(.11 if bugs else .06)*m))
            g.ellipse((x-rad,y-rad,x+rad,y+rad),fill=color(rgb,a))
    if base is not None:base.alpha_composite(im);return base
    return im
