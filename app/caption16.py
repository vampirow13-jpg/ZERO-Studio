"""Word-timed caption artwork shared by library, viewer, title clips and film output."""
import bisect, math
from functools import lru_cache
from text05 import Image,ImageDraw,ImageFont,ROOT,FACES,n,col

MODES=('bold','light','sing','pop','flash','box','quiet','news','tape19','terminal19','coral19','ink19','duo19','bracket19')
DYNAMIC={'light','sing','pop','flash','box','tape19','terminal19','coral19','ink19','duo19','bracket19'}

def marks(c):
    words=str(c.get('text','')).split()
    if not words:return []
    a,b=c['start'],c['end']
    stamps=c.get('words05') or c.get('tokens') or []
    if len(stamps)==len(words) and all(isinstance(w,dict) and isinstance(w.get('start'),(int,float)) for w in stamps):
        ts=[0]+[max(0,min(b-a,w['start']-a)) for w in stamps[1:]]
        if ts==sorted(ts):return ts
    return [i*(b-a)/len(words) for i in range(len(words))]

def cue(c,key,ph):
    s=c.get('style05') or {}
    return dict(text=c['text'],color=s.get('color'),fontSize=ph*n(s.get('size'),3.5 if key=='quiet' else 6 if key=='flash' else 4.6,1,15)/100,
                caption16=dict(mode=key,starts=marks(c),boxed=s.get('boxed',key in ('quiet','news','terminal19','ink19')),box=s.get('box')))

@lru_cache(maxsize=48)
def font(face,fs):
    return ImageFont.truetype(str(ROOT/'typefaces'/face/'regular.ttf'),fs)

@lru_cache(maxsize=96)
def layout(text,key,face,fs,maxw):
    f=font(face,fs)
    lines=[];word=0
    for raw in text.splitlines():
        row=[];linew=0;space=round(f.getlength(' ')+fs*.06)
        for token in raw.split():
            if key in ('flash','pop','news','tape19','bracket19'):token=token.upper()
            length=round(f.getlength(token))
            if row and (key=='flash' or linew+space+length>maxw):
                lines.append((linew,row));row=[];linew=0
            if row:linew+=space
            row.append((word,token,linew,length));linew+=length;word+=1
        if row:lines.append((linew,row))
    return lines or [(0,[])]

def artwork(c,pw,ph,t,measure=False):
    opt=c['caption16'];key=opt['mode'];sty=c.get('text05') or {}
    starts=opt.get('starts') or [0]
    count=len(str(c.get('text') or '').split())
    if count and len(starts)!=count and 'duration' in c:
        starts=[i*n(c['duration'],3000,1,86400000)/count for i in range(count)]
    active=max(0,bisect.bisect_right(starts,t+.00001)-1)
    ref=min(1,1080/ph,1920/pw)
    fs=max(6,round(ref*n(c.get('fontSize'),ph*.046,3,800)))
    face=c.get('fontFamily')
    if face not in FACES:face={'pop':'oswald','flash':'rubikmonoone','quiet':'spectral','news':'oswald','tape19':'oswald','terminal19':'ibmplexmono','coral19':'comfortaa','ink19':'playfairdisplay','duo19':'rubik','bracket19':'russoone'}.get(key,'golostext')
    if key=='flash':fs=round(fs*1.14)
    maxw=max(8,round(pw*ref*.87))
    text=str(c.get('text') or '')[:4096]
    lines=layout(text,key,face,fs,maxw)
    if key=='flash' or len(lines)>3:
        # Keep the dimensions of all pages stable, including the final short page.
        cap=1 if key=='flash' else 2
        page=next((i//cap for i,(_,r) in enumerate(lines) if r and r[-1][0]>=active),(len(lines)-1)//cap)
    else:cap=len(lines);page=0
    step=round(fs*1.48);pad=max(3,round(fs*.38));width=max(2,2*pad+max(x[0] for x in lines))
    height=max(2,step*cap+pad)
    ratio=min(1,(pw*ref*.97)/width,(ph*ref*.78)/height)
    if ratio<.999 and fs>7:
        return artwork({**c,'fontSize':max(5,math.floor((fs-1)*ratio/(1.14 if key=='flash' else 1)))/ref},pw,ph,t,measure)
    width=min(2048,width);height=min(1400,height)
    if measure:return width,height,key in DYNAMIC or len(lines)>3
    out=Image.new('RGBA',(width,height));d=ImageDraw.Draw(out)
    f=font(face,fs);fg=col(c.get('color'),'#ffffff');ink='#11151e'
    dark=col(opt.get('box'),'#163a66' if key=='news' else '#121820')
    boxed=opt.get('boxed',key in ('quiet','news','terminal19','ink19'))
    if key=='news' and boxed:
        d.rounded_rectangle((0,0,width-1,height-1),radius=fs*.12,fill=dark)
        d.rectangle((0,0,max(1,fs*.11),height-1),fill='#ffd643')
    for i,(linew,row) in enumerate(lines[page*cap:page*cap+cap]):
        y=round(pad/2+step*(i+.5));left=(width-linew)//2 if key!='news' else pad
        if key=='terminal19' and (not row or row[0][0]>active):continue
        if boxed and key!='news':
            d.rounded_rectangle((left-pad*.85,y-step*.47,left+linew+pad*.85,y+step*.47),radius=fs*.16,fill=dark+'dc')
        for ix,s,x,w in row:
            if key=='pop' and ix>active:continue
            x+=left;hot=active==ix
            color=fg
            if key=='box' and hot:
                d.rounded_rectangle((x-fs*.14,y-fs*.64,x+w+fs*.14,y+fs*.64),radius=fs*.16,fill='#8247dc')
            if key=='light' and hot:color='#ffda39'
            if key=='sing':color='#69ffce' if ix<=active else '#929baa'
            if key=='pop' and hot:color='#89ff58'
            if key=='news' and ix==0:color='#ffdf63'
            if key=='flash':d.rounded_rectangle((x,y+fs*.51,x+w,y+fs*.6),radius=2,fill='#ff5869')
            if key=='sing' and hot:d.rounded_rectangle((x,y+fs*.56,x+w,y+fs*.62),radius=1,fill=color)
            thick=0 if key in ('quiet','flash') else max(1,round(fs*(.042 if key in ('pop','bold') else .022)))
            edge=round(n(sty.get('stroke'),0,0,32)*ref) or (0 if boxed or (key=='box' and hot) else max(1,round(fs*.065)))
            # Use a common baseline for all words on a line.
            xy=(x,y+round(fs*.36))
            if key=='tape19' and hot:
                d.rectangle((x-fs*.1,y-fs*.59,x+w+fs*.1,y+fs*.59),fill='#ffe952')
                color='#191522';edge=0
            if key=='terminal19':
                if ix>active:continue
                color='#66ffd8' if hot else fg
                if hot:d.rectangle((x+w+fs*.05,y-fs*.4,x+w+fs*.15,y+fs*.4),fill=color)
            if key=='coral19' and hot:
                d.rounded_rectangle((x-fs*.13,y-fs*.62,x+w+fs*.13,y+fs*.62),radius=fs*.54,fill='#e43254')
                edge=0
            if key=='ink19':
                color='#e9edff' if ix<=active else '#848fae'
                if hot:d.rectangle((x,y+fs*.47,x+w,y+fs*.59),fill='#5ad7ff')
            if key=='duo19':
                color='#ff95dd' if ix%2 else '#96fff4'
                if hot:color=fg;d.text(xy,s,font=f,anchor='ls',stroke_width=max(1,round(fs*.17)),stroke_fill='#5243ca',fill=color)
            if key=='bracket19' and hot:
                color='#c6ff61'
                for xx,sign in ((x-fs*.09,1),(x+w+fs*.09,-1)):
                    d.line([(xx+sign*fs*.14,y-fs*.55),(xx,y-fs*.55),(xx,y+fs*.55),(xx+sign*fs*.14,y+fs*.55)],fill=color,width=max(1,round(fs*.055)))
            if edge:d.text(xy,s,font=f,anchor='ls',fill=ink,stroke_width=edge+thick,stroke_fill=col(sty.get('strokeColor'),ink))
            d.text(xy,s,font=f,anchor='ls',fill=color,stroke_width=thick,stroke_fill=color)
    return out,ref

def overlay(cues,default,pw,ph,w,h,start,end,args,graph,fg,idx,p,cancel):
    """A sparse variable-frame-rate overlay. Only word changes require an image."""
    events={0:[]}; prepared=[]
    for c in cues:
        s=c.get('style05') or {};key=s.get('preset15') or default
        if key not in MODES or c['end']<=start or c['start']>=end or not c['text'].strip():continue
        v=cue(c,key,ph);a=c['start'];b=c['end'];i=len(prepared)
        prepared.append((a,b,v,s))
        events.setdefault(max(0,a-start),[]).append((i,True))
        if b<end:events.setdefault(b-start,[]).append((i,False))
    if not prepared:return fg,idx
    ref=min(1,1080/ph,1920/pw);W,H=round(pw*ref),round(ph*ref)
    positions=[];top=H;bottom=0
    for a,b,v,s in prepared:
        if cancel():raise InterruptedError('Отменено')
        aw,ah,animated=artwork(v,pw,ph,0,True)
        if animated:
            for off in v['caption16']['starts'][1:]:
                if start<a+off<min(b,end):events.setdefault(a+off-start,[])
        x=round(W*n(s.get('x'),50,0,100)/100-aw/2)
        y=round(H*n(s.get('y'),86,0,100)/100-ah/2)
        y=max(0,min(H-ah,y));x=max(0,min(W-aw,x))
        top=min(y,top);bottom=max(y+ah,bottom);positions.append((x,y))
    ticks=sorted(events);active=set();desc=['ffconcat version 1.0'];prev=None
    for j,t in enumerate(ticks):
        if cancel():raise InterruptedError('Отменено')
        for i,on in events[t]:
            if on:active.add(i)
            else:active.discard(i)
        current=tuple((i,bisect.bisect_right(prepared[i][2]['caption16']['starts'],t+start-prepared[i][0]+.00001)-1) for i in sorted(active))
        # Reuse a PNG when the appearance has not changed.
        if current!=prev:
            dst=Image.new('RGBA',(W,max(1,bottom-top)))
            for i,_ in current:
                a,b,v,s=prepared[i];x,y=positions[i]
                dst.alpha_composite(artwork(v,pw,ph,t+start-a)[0],(x,y-top))
            name='cap16_'+str(j)+'.png';dst.save(p/name,compress_level=1);prev=current
        duration=(ticks[j+1] if j+1<len(ticks) else end-start)-t
        desc.extend(['file '+name,'option framerate 1000',f'duration {duration/1000:.9f}'])
    script=p/'captions16.ffconcat';script.write_text('\n'.join(desc)+'\n',encoding='ascii')
    args+=['-threads','1','-f','concat','-safe','0','-protocol_whitelist','file','-i',str(script)]
    graph.append(f'[{idx}:v]scale={w}:{max(1,round((bottom-top)*h/H))}:flags=lanczos,format=rgba[ink16]')
    graph.append(f'[{fg}][ink16]overlay=x=0:y={round(top*h/H)}:format=yuv444[subs16]')
    return 'subs16',idx+1
