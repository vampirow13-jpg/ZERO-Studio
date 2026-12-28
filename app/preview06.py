"""Small local sample timelines, rendered with the actual export compositor."""
from pathlib import Path
import json, threading, subprocess, tempfile, time

slots=threading.BoundedSemaphore(2)

def sample(body,ffmpeg,root):
    import engine,visual05,studio_fx,pack04,studio_joins,color04,looks
    from text05 import Image
    from PIL import ImageOps
    header,_,pixels=body.partition(b'\n')
    if len(header)>8192 or len(pixels) not in (160*90*4,320*180*4):raise ValueError('Invalid sample size')
    w,h=(160,90) if len(pixels)==160*90*4 else (320,180)
    q=json.loads(header);kind=q.get('kind');key=q.get('id','')
    if not isinstance(key,str) or len(key)>120:raise ValueError('Invalid preset')
    first=dict(id='a',asset='a',track='v',start=0,duration=1700)
    p=dict(width=w,height=h,fps=10,outputColorSpace05='srgb',assets=[dict(id='a',kind='image')],tracks=[dict(id='v',kind='video')],clips=[first])
    if kind=='fx':
        if key in visual05.FX:group='fx05'
        elif key in pack04.FX:group='packFX04'
        elif key in studio_fx.PRESETS:group='studioFX'
        else:raise ValueError('Unknown effect')
        first[group]=[dict(id=key,amount=80 if group=='studioFX' else 100,enabled=True)]
    elif kind=='join' and key in studio_joins.KINDS:
        first['duration']=1500;p['assets'].append(dict(id='b',kind='image'))
        p['clips'].append(dict(id='b',asset='b',track='v',start=200,duration=1500,join=dict(leftId='a',duration=1300,kind=key)))
    elif kind=='look' and key in looks.CAT:first['lookStack']=[dict(id=key,enabled=True,amount=1)]
    elif kind=='reveal' and key in looks.CAT:first.update(lookTransition=key,transitionDuration=1200)
    elif kind=='lut' and key in color04.look_ids():first['color04']=dict(lut=key,enabled=True)
    elif kind=='grade' and isinstance(q.get('grade'),dict):
        first['color05']={k:v for k,v in q['grade'].items() if k in ('base','wheels','hsl','curves','strength')}
    elif kind in ('text','anim'):
        style=q.get('style') or {}
        p['tracks'].append(dict(id='t',kind='text'))
        p['clips'].append(dict(id='t',kind='text',track='t',start=0,duration=1700,
          text=str(q.get('text') or 'ZERO')[:48],fontSize=round(h*engine.num(style.get('ratio'),.13,.03,.2)),
          x=engine.num(style.get('x'),0,-.5,.5),y=engine.num(style.get('y'),0,-.5,.5),color=str(style.get('color','#ffffff'))[:7],
          text05=dict(entry=key,unit='char',animMs=1050) if kind=='anim' else {}))
    else:raise ValueError('Unsupported sample')
    if not slots.acquire(timeout=1.5):raise ValueError('Preview busy')
    try:
        with tempfile.TemporaryDirectory(dir=root) as tmp:
            folder=Path(tmp);src=folder/'sample.png';output=folder/'preview.mp4'
            img=Image.frombytes('RGBA',(w,h),pixels).convert('RGB');img.save(src);files={'a':str(src)}
            if kind=='join':
                dest=folder/'other.png';ImageOps.mirror(ImageOps.invert(img)).save(dest);files['b']=str(dest)
            start=time.monotonic()
            engine.render(p,files,dict(format='mp4',crf=16),output,ffmpeg=ffmpeg,cancelled=lambda:time.monotonic()-start>10)
            return subprocess.check_output([ffmpeg,'-v','error','-i',str(output),'-an','-vf','tile=5x4:nb_frames=17','-frames:v','1','-threads','1','-c:v','png','-f','image2pipe','pipe:1'],timeout=10)
    finally:slots.release()
