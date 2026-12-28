"""ZERO local clip geometry, alpha masks, composition and stabilisation. No plug-ins."""
import math,json,subprocess,threading,uuid,tempfile,shutil,os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from reverse05 import Job,Aborted,digest
MODES={'darken':'darken','multiply':'multiply','lighten':'lighten','screen':'screen','overlay':'overlay','softlight':'softlight','hardlight':'hardlight','add':'addition','difference':'difference'}
def num(v,d,l,h):
 try:n=float(v);return min(h,max(l,n)) if math.isfinite(n) else d
 except (ValueError,TypeError):return d
def normalized(c):
 s=c.get('transform05') or {};sx=num(c.get('scale'),1,.01,5);return (sx if s.get('linked',True) is not False else num(s.get('scaleY'),sx,.01,5),num(s.get('angle'),0,-360,360),num(s.get('anchorX'),.5,0,1),num(s.get('anchorY'),.5,0,1))
def mask(c,offset=0):
 m=c.get('mask05') or {};sh=m.get('shape','off')
 if sh not in ('rect','ellipse','heart','star','diamond','linear','band','triangle'):return []
 v=lambda k,d,lo,hi:num(m.get(k),d,lo,hi)
 cx,cy=v('cx',.5,-1,2),v('cy',.5,-1,2);ww=v('width',.65,.01,3);hh=v('height',.65,.01,3);rot=math.radians(v('rotation',0,-360,360));fe=v('feather',0,0,1);rr=v('roundness',0,0,1)
 # Normalized source-space coordinates are identical at proxy and original resolutions.
 prefix=f"st(0,((X+.5)/W-{cx:.8f})*{math.cos(rot):.9f}+((Y+.5)/H-{cy:.8f})*{math.sin(rot):.9f});st(1,-((X+.5)/W-{cx:.8f})*{math.sin(rot):.9f}+((Y+.5)/H-{cy:.8f})*{math.cos(rot):.9f});st(0,ld(0)/{ww/2:.8f});st(1,ld(1)/{hh/2:.8f});"
 x,y='ld(0)','ld(1)';ax,ay=f'abs({x})',f'abs({y})'
 if sh=='ellipse':dist=f'1-hypot({x},{y})'
 elif sh=='diamond':dist=f'1-{ax}-{ay}'
 elif sh=='band':dist=f'1-{ay}'
 elif sh=='linear':dist=f'-{y}'
 elif sh=='rect':dist=f"{rr:.8f}-hypot(max({ax}-1+{rr:.8f},0),max({ay}-1+{rr:.8f},0))-min(max({ax}-1+{rr:.8f},{ay}-1+{rr:.8f}),0)"
 elif sh=='heart':dist=f'-(pow({x}*{x}+({y}-.12)^2-.82,3)+{x}*{x}*pow(({y}-.12),3))'
 elif sh=='triangle':dist=f'min({y}+.75,min(1.05-{y},(.85+.5*{y})-{ax}*1.35))' # replaced below by symmetric triangle
 else:
  prefix+=f'st(2,abs(mod(atan2({y},{x})+PI/2+4*PI+PI/5,2*PI/5)-PI/5));'
  dist=f'.42*sin(PI/5)/(.42*sin(PI/5-ld(2))+sin(ld(2)))-hypot({x},{y})'
 if sh=='triangle':dist=f'min(1-{y},({y}+1)/2-{ax})'
 if m.get('keys'):
  from visualkeys05 import expression,MASK
  e=lambda k:expression(m,k,MASK,offset)
  # Registers 3..9 hold seven per-pixel numeric values; 0/1 are source coordinates, 2 a star sector.
  pref=''.join(f'st({i},{e(k)});' for i,k in enumerate(('cx','cy','width','height','rotation','feather','roundness'),3))
  pref+="st(0,((X+.5)/W-ld(3))*cos(ld(7)*PI/180)+((Y+.5)/H-ld(4))*sin(ld(7)*PI/180));st(1,-((X+.5)/W-ld(3))*sin(ld(7)*PI/180)+((Y+.5)/H-ld(4))*cos(ld(7)*PI/180));st(0,ld(0)*2/ld(5));st(1,ld(1)*2/ld(6));"
  if sh=='star':pref+=prefix[prefix.index('st(2,'):]
  if sh=='rect':dist=dist.replace(f'{rr:.8f}','ld(9)')
  prefix=pref
 alpha=f"clip(.5+({dist})/{max(fe*.9,.0001):.9f},0,1)"
 if m.get('keys'):alpha=f"clip(.5+({dist})/max(.0001,ld(8)*.9),0,1)"
 if m.get('invert') is True:alpha='(1-('+alpha+'))'
 return ['format=gbrap',"geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='"+prefix+'alpha(X,Y)*'+alpha+"':interpolation=nearest",'format=rgba']
def blended(graph,c,bg,fg,dst,where,en,w,h,fps,span):
 mode=MODES.get((c.get('transform05') or {}).get('blend'))
 if not mode:
  graph.append(f"[{bg}][{fg}]overlay={where}:format=yuv444:enable='{en}':eof_action=pass:repeatlast=0[{dst}]");return
 if mode=='addition':
  # Canvas lighter clamps *after* premultiplication: min(1, bg + fg * alpha).
  graph+=[f"color=c=black:s={w}x{h}:r={fps}:d={span:.9f},format=rgb24[dark{dst}]",f"[dark{dst}][{fg}]overlay={where}:format=rgb:enable='{en}':eof_action=pass:repeatlast=0,format=gbrp[prem{dst}]",f"[{bg}]format=gbrp[bc{dst}]",f"[bc{dst}][prem{dst}]blend=all_mode=addition,format=yuv444p[{dst}]"];return
 blendop='all_mode='+mode
 if mode=='softlight':
  # Canvas/W3C soft light (FFmpeg's named softlight uses a different curve).
  blendop="all_expr='if(lte(B,127.5),A-(1-2*B/255)*A*(1-A/255),A+(2*B/255-1)*(if(lte(A,63.75),((16*A/255-12)*A/255+4)*A,255*sqrt(A/255))-A))'"
 # Keep the separate foreground alpha; blending must never affect background outside the positioned clip.
 graph+=[f"color=c=black@0:s={w}x{h}:r={fps}:d={span:.9f},format=rgba[z{dst}]",f"[z{dst}][{fg}]overlay={where}:format=rgb:enable='{en}':eof_action=pass:repeatlast=0,split[cf{dst}][aa{dst}]",f"[aa{dst}]alphaextract[m{dst}]",f"[{bg}]split[b1{dst}][b2{dst}]",f"[b1{dst}]format=gbrp[bf{dst}]",f"[cf{dst}]format=gbrp[ff{dst}]",f"[bf{dst}][ff{dst}]blend={blendop},format=gbrp[blend{dst}]",f"[blend{dst}][m{dst}]alphamerge[over{dst}]",f"[b2{dst}][over{dst}]overlay=format=yuv444:eof_action=pass:repeatlast=0[{dst}]"]
def background(args,graph,c,ad,source,media,bg,j,n,w,h,fps,st,a,b,start,rate):
 from engine import sec,color
 cfg=c.get('background05') or {};typ=cfg.get('type');dst='back05'+str(j);enable=f"gte(t,{sec(a-start)})*lt(t,{sec(b-start)})"
 if typ=='color':
  graph.append(f"[{bg}]drawbox=x=0:y=0:w=iw:h=ih:color={color(cfg.get('color'),'black')}:t=fill:enable='{enable}'[{dst}]");return dst,n
 path=media.get(cfg.get('asset')) if typ=='image' else source
 if typ not in ('image','blur') or not path or not Path(path).is_file():return bg,n
 img=typ=='image' or ad.get('kind')=='image';dt=(b-a)/1000;seek=(num(c.get('in'),0,0,86400000)+(a-st)*rate)/1000
 args+=['-threads','1','-protocol_whitelist','file,pipe']
 if img:args+=['-loop','1','-framerate',str(fps)]
 elif seek>0:args+=['-ss',str(seek)]
 args+=['-t',str(dt*(1 if img else rate)+1/float(fps)),'-i',str(Path(path).resolve())]
 box=f"setpts=(PTS-STARTPTS)/{1 if img else rate:.9f},fps={fps},scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},setsar=1"
 if typ=='blur':box+=f",gblur=sigma={max(1,round(h*(.005,.012,.024,.043)[int(num(cfg.get('level'),2,1,4))-1],2))}"
 graph+=[f"[{n}:v]{box},setpts=PTS-STARTPTS+{sec(a-start)}/TB[bg05{j}]",f"[{bg}][bg05{j}]overlay=format=yuv444:enable='{enable}':eof_action=pass:repeatlast=0[{dst}]"];return dst,n+1
class Stabilize:
 def __init__(self,state):self.s=state;self.jobs={};self.lock=threading.RLock();self.pool=ThreadPoolExecutor(max_workers=1,thread_name_prefix='zero-stab')
 def start(self,r,binary):
  aid=r.get('assetId');a=self.s.registry.get(aid);level=r.get('level')
  if not a or a.get('kind')!='video' or level not in (1,2,3):raise ValueError('Выберите видеоклип и уровень 1–3')
  duration=a.get('duration',0)/1000
  if not 0<duration<=600 or a.get('width',0)*a.get('height',0)>4096*2160:raise ValueError('Анализ: видео до 10 минут и до 4096×2160')
  if shutil.disk_usage(self.s.tmp).free<max(32*1024**2,duration*a.get('width',0)*a.get('height',0)*.55):raise ValueError('Недостаточно места для стабилизированной копии')
  with self.lock:
   if sum(j.status in ('queued','running','cancelling') for j in self.jobs.values())>=2:raise ValueError('Очередь стабилизации занята')
   j=Job('stabilize');self.jobs={k:v for k,v in self.jobs.items() if v.status not in ('done','error','cancelled') or len(self.jobs)<24};self.jobs[j.id]=j
  def work():
   try:
    j.status='running';j.set(.02,'Анализ движения')
    with tempfile.TemporaryDirectory(dir=self.s.tmp,prefix='stab05-') as td:
     td=Path(td);out=td/'stabilized.mp4';file=self.s.paths[aid];radii=[16,32,48];contrast=[85,48,26];fl=f"deshake=rx={radii[level-1]}:ry={radii[level-1]}:edge=mirror:blocksize=8:contrast={contrast[level-1]}:filename=movement.csv"
     cmd=[binary('ffmpeg'),'-hide_banner','-v','error','-nostdin','-threads','2','-filter_threads','2','-i',file,'-map','0:v:0','-map','0:a?','-vf',fl,'-c:v','libx264','-threads','2','-preset','veryfast','-crf','14','-c:a','aac','-b:a','256k','-pix_fmt','yuv420p','-progress','pipe:1','-nostats',str(out)]
     with tempfile.TemporaryFile() as err:
      with j.mutex:j.check();proc=subprocess.Popen(cmd,cwd=td,stdout=subprocess.PIPE,stderr=err,stdin=subprocess.DEVNULL);j.active=proc
      try:
       for raw in proc.stdout:
        j.check()
        if raw.startswith(b'out_time_us='):
         try:j.set(.025+.92*max(0,min(1,float(raw.split(b'=')[1])/1e6/duration)),'Анализ и компенсация движения')
         except ValueError:pass
       code=proc.wait();j.check()
       if code:err.seek(0);raise ValueError(err.read(1600).decode('utf-8','replace') or 'Не удалось рассчитать движение')
      finally:
       if proc.poll() is None:proc.terminate();proc.wait()
       j.active=None
     rows=(td/'movement.csv').read_text().splitlines();j.set(.97,'Регистрируем результат')
     with j.mutex:
      j.check();v=self.s.upload(out,Path(a['name']).stem+' · стабилизация '+str(level)+'.mp4',digest(out));j.result={'asset':v,'level':level,'framesAnalysed':max(0,len(rows)-1),'motionSample':rows[1:4]};j.status='done';j.progress=1;j.detail='Готово'
   except Aborted:j.status='cancelled';j.detail='Отменено'
   except Exception as e:j.status='cancelled' if j.event.is_set() else 'error';j.error=str(e)[:400];j.detail='Отменено' if j.event.is_set() else 'Ошибка'
  self.pool.submit(work);return j.info()
def handle(h,key,q,state,body,binary,validate):
 with state.lock:
  if not hasattr(state,'zTransform'):state.zTransform=Stabilize(state)
  svc=state.zTransform
 op=key.rsplit('/',1)[-1]
 if op=='start' and h.command=='POST':r=svc.start(json.loads(body),binary)
 elif op in ('cancel','job'):
  j=svc.jobs.get(q.get('id',[''])[0])
  if not j:raise ValueError('Задача не найдена')
  if op=='cancel':
   if h.command!='POST':return False
   j.stop()
  r=j.info()
 else:return False
 h.sendb(json.dumps(r,ensure_ascii=False).encode());return True
