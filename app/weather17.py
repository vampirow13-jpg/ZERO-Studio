"""One short periodic transparent layer, streamed for the visible edit range."""
import math, weather19
from text05 import Image, ImageDraw, save_seq

def rand(i,k):
    return ((i+7)*(i*53+k*271+47)+k*67)%997/997

def frame(ms,w,h,mode,amount):
    if mode in weather19.MODES:return weather19.frame(ms,w,h,mode,amount)
    im=Image.new('RGBA',(w,h));g=ImageDraw.Draw(im)
    f=(ms%4000)/4000
    def color(rgb,a):
        return (*rgb,int(min(255,255*amount*a)))
    scale=h/540
    if mode in ('ice','frost'):
        ice=mode=='ice'
        rgb=(165,223,255) if ice else (240,251,255)
        for i in range(64):
            t=i/64
            dx,dy=round(t*w*.12),round(t*h*.21)
            g.rectangle((dx,dy,w-dx-1,h-dy-1),outline=color(rgb,.62*(1-t)**2),width=max(1,math.ceil(max(.12*w,.21*h)/64)))
        for i in range(170):
            r=rand(i,1);x=w*rand(i,3);y=h*(i%2);d=(1-2*(i%2))*h*(.02+.19*r*r)
            a=color(rgb,.18+.49*rand(i,6)+.11*math.cos(math.tau*(r+f)))
            if ice:g.polygon([(x-abs(d)*.13,y),(x+abs(d)*.12,y),(x+.06*d,y+d)],fill=a)
            else:
                g.line((x,y,x+.36*d,y+d),fill=a,width=max(1,round(scale)))
                for j in range(1,6):
                    z=d*j/7
                    for s in (-1,1):g.line((x+.36*z,y+z,x+.36*z+d*s*.12,y+z+.14*d),fill=a)
        return im
    for i in range(215 if mode in ('snow','embers') else 315):
        z=rand(i,7);k=1+i%3
        x=rand(i,1);y=rand(i,2);sx=sy=0;rgb=(221,240,255);a=.22+z*.51
        if mode=='rain':
            y+=f*(4+k);x-=f;sx=5+6*z;sy=-18-24*z
        elif mode=='wind':
            x+=k*f;y+=.044*math.sin(math.tau*(x+z));sx=-20-77*z;sy=5*math.cos(x*math.tau);a*=.35
        else:
            up=mode=='embers'
            x+=.034*math.sin(math.tau*(k*f+y))
            y+=-k*f if up else (1+i%2)*f
            if up:rgb=(255,126+int(107*z),64);a*=.54+.46*math.sin(math.tau*(f+z))
        x=(x%1)*w;y=(y%1)*h
        a*=min(1,x/(.04*w),(w-x)/(.04*w),y/(.04*h),(h-y)/(.04*h))
        col=color(rgb,a)
        if sx:g.line((x,y,x+scale*sx,y+scale*sy),fill=col,width=max(1,round(scale*(.55+z))))
        else:
            rad=max(.65,scale*(.72+2.55*z*z));g.ellipse((x-rad,y-rad,x+rad,y+rad),fill=col)
    return im

def render(args,graph,j,n,c,p,w,h,fps,st,a,b,start,vcur,exe,cancelled):
    config=c['weather17'];amount=max(0,min(1,float(config.get('amount',.8))))
    mode=config['mode'];scale=min(1,1280/max(w,h))
    W,H=max(2,round(w*scale)),max(2,round(h*scale))
    dest=p/f'weather{j}.mov'
    speed=max(.5,min(2,float(config.get('rate19',1))))
    period=4/speed
    count=min(480,max(4,round(fps*period)));rate=count/period
    first=float(c.get('in',0))+a-st
    save_seq(dest,lambda t:frame(t*speed,W,H,mode,amount),first,min(count,math.ceil((b-a)*rate/1000)+2),rate,exe,cancelled)
    lo=(a-start)/1000;hi=(b-start)/1000
    args+=['-stream_loop','-1','-threads','1','-t',str(hi-lo+2/rate),'-i',str(dest)]
    graph.append(f'[{n}:v]format=rgba,scale={w}:{h},settb=AVTB,setpts=PTS-STARTPTS+{lo:.9f}/TB[wx{j}]')
    graph.append(f"[{vcur}][wx{j}]overlay=format=yuv444:enable='gte(t,{lo:.9f})*lt(t,{hi:.9f})'[sky{j}]")
    return f'sky{j}'
