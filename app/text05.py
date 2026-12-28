"""ZERO titles: a shared offline RGBA compositor for previews and files; animated sticker sampling."""
import bisect, functools, io,json,math,os,re,subprocess,sys,threading
from pathlib import Path
ROOT=Path(__file__).resolve().parent
if sys.platform=='win32':sys.path.insert(0,str(ROOT/'vendor_text05'))
from PIL import Image,ImageDraw,ImageFilter,ImageFont,ImageChops
FACES={x['id'] for x in json.loads((ROOT/'typefaces/manifest.json').read_text())}
def n(v,d,l,h):
 try:v=float(v);return min(h,max(l,v)) if math.isfinite(v) else d
 except (ValueError,TypeError):return d
def col(v,d):return v if isinstance(v,str) and re.fullmatch('#[a-fA-F0-9]{6}',v) else d
def ink(c,alpha):
 p=Image.new('RGBA',alpha.size,c);p.putalpha(alpha);return p
def shift(im,x,y):
 p=Image.new('L',im.size);p.paste(im,(round(x),round(y)));return p
def key(c,pw,ph):
 return json.dumps({k:c.get(k) for k in ('text','fontFamily','fontSize','color','text05')},ensure_ascii=False,sort_keys=True),int(n(pw,1920,16,8192)),int(n(ph,1080,16,8192))
@functools.lru_cache(12)
def label(spec,pw,ph):
 c=json.loads(spec);s=c.get('text05') or {};text=str(c.get('text') or '')
 if len(text)>1536:raise ValueError('Титр с оформлением рассчитан на 1536 знаков. Разделите длинный текст на несколько титров.')
 ref=min(1,1080/ph,1920/pw);W=int(pw*ref);H=int(ph*ref)
 fs=max(4,round(n(c.get('fontSize'),64,3,800)*ref)); face=c.get('fontFamily');font=ImageFont.truetype(str(ROOT/'typefaces'/face/'regular.ttf' if face in FACES else ROOT/'fonts/LiberationSans-Regular.ttf'),fs)
 if s.get('case')=='upper':text=text.upper()
 if s.get('case')=='lower':text=text.lower()
 if s.get('vertical'):text='\n'.join(q for q in text if not q.isspace())
 tracking=n(s.get('tracking'),0,-15,80)*ref;lineH=max(fs*.65,fs*n(s.get('leading'),1.25,.65,3));bold=max(1,round(fs*.033)) if s.get('bold') else 0
 stroke=round(ref*n(s.get('stroke'),0,0,32));outer=round(ref*n(s.get('outer'),0,0,32));pad=round(ref*n(s.get('pad'),16,0,96));dist=ref*n(s.get('distance'),4,0,96);blur=ref*n(s.get('blur'),3,0,40);glow=ref*n(s.get('glow'),0,0,50);curve=ref*n(s.get('curve'),0,-160,160)
 margin=math.ceil(max(3,pad+8,stroke+outer+4,(blur*2+dist if s.get('shadow') else 0),glow*2,fs*.19 if s.get('italic') else 0));margin=min(margin,max(3,W//4))
 lines=[];widths=[];maxline=max(8,W-2*margin);lens={}
 for line in text.split('\n'):
  dr=[];cw=0
  for ch in line:
   if ch not in lens:lens[ch]=font.getlength(ch)
   adv=max(1,lens[ch]+tracking+bold*.4)
   if cw+adv>maxline and dr:lines.append(dr);widths.append(cw);dr=[];cw=0
   dr.append((ch,cw,adv));cw+=adv
  lines.append(dr);widths.append(cw)
  if len(lines)*lineH>=H:break
 lines=lines[:max(1,int((H-margin*2)/lineH)+1)];widths=widths[:len(lines)]
 maxw=max(1,max(widths,default=1));size=(max(4,min(W,math.ceil(maxw+2*margin))),max(4,min(H,math.ceil((len(lines)-1)*lineH+fs*1.4+2*margin+abs(curve)))))
 glyph=Image.new('L',size);st1=Image.new('L',size);st2=Image.new('L',size);d=[ImageDraw.Draw(x) for x in (glyph,st1,st2)];groups={'char':[],'word':[],'line':[]};align=s.get('align','center')
 for i,line in enumerate(lines):
  x0=margin+({'left':0,'right':maxw-widths[i]}.get(align,(maxw-widths[i])/2));y0=margin+i*lineH+(abs(curve) if curve<0 else 0);word=[]
  for ch,xx,adv in line:
   t=((xx+adv/2)/max(1,widths[i])-.5)*2;y=y0+curve*t*t;gx=x0+xx
   for j,sw in enumerate((bold,bold+stroke,bold+stroke+outer)):
    if j==1 and not stroke or j==2 and not outer:continue
    d[j].text((gx,y+fs*.98),ch,font=font,anchor='ls',fill=255,stroke_width=sw,stroke_fill=255)
   if s.get('underline') and not ch.isspace():d[0].line((gx,y+fs*1.08,gx+adv,y+fs*1.08),fill=255,width=max(1,fs//18))
   rr=(int(gx),max(0,int(y0-fs*.1)),math.ceil(gx+adv),min(size[1],math.ceil(y0+lineH+abs(curve))));groups['char'].append(rr)
   if not ch.isspace():word.append(rr)
   if ch.isspace() and word:groups['word'].append((word[0][0],word[0][1],word[-1][2],word[-1][3]));word=[]
  if word:groups['word'].append((word[0][0],word[0][1],word[-1][2],word[-1][3]))
  if line:groups['line'].append((0,max(0,int(y0-fs*.1)),size[0],min(size[1],math.ceil(y0+lineH+abs(curve)))))
 if s.get('italic'):
  def slant(m):return m.transform(size,Image.Transform.AFFINE,(1,.13,-.13*size[1]/2,0,1,0),resample=Image.Resampling.BICUBIC)
  glyph,st1,st2=map(slant,(glyph,st1,st2))
 out=Image.new('RGBA',size);bubble=s.get('bubble','none');background=Image.new('RGBA',size)
 if bubble in ('plate','pill','speech','ticket','banner'):
  b=ImageDraw.Draw(background);x=max(0,margin-pad);y=max(0,margin-pad);x2=size[0]-1-x;y2=size[1]-1-y
  if x2>x and y2>y:
   fill=col(s.get('background'),'#242838');rr=min((y2-y)//2,round(n(s.get('radius'),12,0,120)*ref));b.rounded_rectangle((x,y,x2,y2),radius=(y2-y)//2 if bubble=='pill' else rr,fill=fill)
   if bubble=='speech':b.polygon([(x+(x2-x)*.22,y2-1),(x+(x2-x)*.32,y2-1),(x+(x2-x)*.20,min(size[1]-1,y2+pad))],fill)
   elif bubble=='ticket':
    for xx in (x,x2):b.ellipse((xx-pad//2,(y+y2)//2-pad//2,xx+pad//2,(y+y2)//2+pad//2),fill=(0,0,0,0))
   elif bubble=='banner':
    for xx,sg in ((x,1),(x2,-1)):b.polygon(((xx,y),(xx+sg*(y2-y)*.21,(y+y2)/2),(xx,y2)),fill=(0,0,0,0))
 if s.get('shadow'):
  rad=math.radians(n(s.get('angle'),45,-360,360));out.alpha_composite(ink(col(s.get('shadowColor'),'#10151e'),shift(glyph.filter(ImageFilter.GaussianBlur(blur)),math.cos(rad)*dist,math.sin(rad)*dist)))
 if glow:out.alpha_composite(ink(col(s.get('glowColor'),'#7adfff'),glyph.filter(ImageFilter.GaussianBlur(glow/2))))
 if outer:out.alpha_composite(ink(col(s.get('outerColor'),'#f8d46c'),st2))
 if stroke:out.alpha_composite(ink(col(s.get('strokeColor'),'#111827'),st1))
 out.alpha_composite(ink(col(c.get('color'),'#ffffff'),glyph));return background,out,groups,ref
def animated(c):return bool(c.get('caption16')) or any((c.get('text05') or {}).get(k,'none')!='none' for k in ('entry','exit','loop'))
def render_title(c,pw,ph,t):
 from caption16 import MODES
 s=c.get('text05') or {};is_cap=(c.get('caption16') or {}).get('mode') in MODES
 if is_cap:
  from caption16 import artwork
  art,ref=artwork(c,pw,ph,t);base=Image.new('RGBA',art.size);groups={'char':[(0,0,*art.size)]}
 else:base,art,groups,ref=label(*key(c,pw,ph))
 w,h=art.size;t=max(0,t);d=n(c.get('duration'),3000,1,86400000);span=n(s.get('animMs'),500,40,5000);span=min(d/2,span);mode='none';v=1;loop=False
 if t<span and s.get('entry','none')!='none':mode=s['entry'];v=t/span
 elif d-t<span and s.get('exit','none')!='none':mode=s['exit'];v=max(0,(d-t)/span)
 elif s.get('loop','none')!='none':mode=s['loop'];v=(t/max(100,span*2))%1;loop=True
 bg=base.copy(); fg=art
 if mode in ('type','reveal'):
  g=groups.get('char' if mode=='type' else s.get('unit','word'),groups['char']);count=math.ceil(len(g)*v)
  if count<len(g):
   mask=Image.new('L',fg.size);dd=ImageDraw.Draw(mask)
   for rect in g[:count]:dd.rectangle(rect,fill=255)
   fg=fg.copy();fg.putalpha(ImageChops.multiply(fg.getchannel('A'),mask))
 bg.alpha_composite(fg);scale=1.;dx=dy=0;alpha=1
 if mode=='fade':alpha=(.35+.65*(1-math.cos(2*math.pi*v))/2) if loop else v
 if mode=='slide':dx=(math.sin(2*math.pi*v) if loop else 1-v)*w*.26
 if mode=='zoom':scale=(.88+.12*(1-math.cos(2*math.pi*v))/2) if loop else .45+.55*v
 if mode=='bounce':dy=-math.sin(math.pi*v*(2 if loop else 3))*h*.13*(1 if loop else 1-v)
 if mode=='wave':
  warp=Image.new('RGBA',bg.size)
  for left in range(0,w,4):warp.paste(bg.crop((left,0,min(w,left+4),h)),(left,round(math.sin(2*math.pi*(v-left/max(1,w)))*h*.045*(1 if loop else 1-v))))
  bg=warp
 if mode=='pulse':scale=.92+.08*math.cos(2*math.pi*v)
 if mode=='blink':alpha=1 if (v*4)%1<.65 else .12
 if mode in ('spring19','lift19','swing19','iris19','scan19','focus19'):
  q=(1-math.cos(2*math.pi*v))*.5 if loop else 1-v
  a=q*q*(3-2*q)
  if mode=='lift19':dy=h*.35*a;alpha=1-a*.23 if loop else 1-a
  if mode=='spring19':
   scale=1-.12*a if loop else 1-.68*q**3+.85*q*q*(1-q)
   alpha=min(1,v*4) if not loop else 1
  if mode=='swing19':
   ang=5*math.sin(v*2*math.pi) if loop else -12*a
   bg=bg.rotate(ang,resample=Image.Resampling.BICUBIC);alpha=1 if loop else 1-a
  if mode=='focus19' and a>.002:
   bg=bg.filter(ImageFilter.GaussianBlur(a*min(12,h*.072)));alpha=1-a*(.25 if loop else 1)
  if mode in ('iris19','scan19'):
   margin=round(w*a*(.5 if mode=='iris19' else 1))
   if mode=='iris19':bg.paste((0,0,0,0),(0,0,margin,h))
   bg.paste((0,0,0,0),(w-margin,0,w,h))
 if scale!=1 or dx or dy:
  nw,nh=max(1,round(w*scale)),max(1,round(h*scale));im=bg.resize((nw,nh),Image.Resampling.BICUBIC) if scale!=1 else bg;bg=Image.new('RGBA',(w,h));bg.paste(im,(round((w-nw)/2+dx),round((h-nh)/2+dy)))
 if alpha<1:bg.putalpha(bg.getchannel('A').point(lambda a:round(a*alpha)))
 return bg,ref
def sticker_info(path):
 with Image.open(path) as im:
  if not getattr(im,'is_animated',False):return None
  if im.width*im.height>4096**2 or im.n_frames>600:raise ValueError('Анимация: максимум 600 кадров, 16 Мп на кадр.')
  delays=[]
  for i in range(im.n_frames):
   im.seek(i); im.load(); delays.append(int(n(im.info.get('duration'),100,10,60000)))
  return {'delays':delays,'cycle':sum(delays),'width':im.width,'height':im.height}
@functools.lru_cache(8)
def _frames(path,mtime):
 info=sticker_info(path)
 if not info:raise ValueError('Нет кадров анимации')
 return info
def sticker_frame(path,t,maxside=1920):
 info=_frames(str(path),os.stat(path).st_mtime_ns);u=t%info['cycle'];idx=0
 for i,delay in enumerate(info['delays']):
  if u<delay:idx=i;break
  u-=delay
 with Image.open(path) as im:
  im.seek(idx);im=im.convert('RGBA');im.thumbnail((maxside,maxside),Image.Resampling.LANCZOS);return im
def save_seq(path,frame,first,count,fps,ffmpeg,cancel):
 im=frame(first);w,h=im.size
 if count>30000 or count*w*h*4>5*1024**3:raise ValueError('Этот анимированный слой превышает бюджет временного рендера (5 ГиБ RGBA или 30 000 кадров). Экспортируйте меньший диапазон либо отключите циклическую анимацию.')
 cmd=[ffmpeg,'-v','error','-nostdin','-y','-f','rawvideo','-pix_fmt','rgba','-s',str(w)+'x'+str(h),'-framerate',str(fps),'-i','pipe:0','-an','-c:v','qtrle','-pix_fmt','argb',str(path)]
 proc=subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
 try:
  for i in range(count):
   if cancel():raise RuntimeError('Export cancelled')
   proc.stdin.write((im if i==0 else frame(first+i*1000/fps)).tobytes())
  proc.stdin.close()
  if proc.wait():raise ValueError(proc.stderr.read(1024).decode(errors='replace'))
 finally:
  if proc.poll() is None:proc.kill()
  proc.wait()
 return w,h
def title_input(args,graph,j,idx,c,p,pw,ph,w,h,fps,st,a,b,start,fg,xexpr,yexpr,exe,cancel):
 sample=lambda t:render_title(c,pw,ph,math.floor(max(0,t)*fps/1000+.000002)*1000/fps)
 im,ref=sample(a-st);anim=animated(c) and b-a>1000/fps+.01;f=p/('type05-'+str(j)+('.mov' if anim else '.png'));first=(math.ceil((a-start)*fps/1000-1e-7)*1000/fps+start-st)
 if anim:save_seq(f,lambda t:sample(t)[0],first,max(1,math.ceil((b-a)*fps/1000)+1),fps,exe,cancel)
 else:sample(first)[0].save(f)
 args+=['-threads','1']+([] if anim else ['-loop','1','-framerate',str(fps)])+['-t',str((b-a)/1000+1/fps),'-i',str(f)]
 sw=max(1,round(im.width*w/pw/ref));sh=max(1,round(im.height*h/ph/ref));dst='zt05_'+str(j);ov='zta05_'+str(j)
 graph.append(f'[{idx}:v]scale={sw}:{sh}:flags=bicubic,format=rgba,setpts=PTS-STARTPTS+{(a-start)/1000:.9f}/TB[{ov}]')
 graph.append(f"[{fg}][{ov}]overlay=x='(W-w)/2+W*({xexpr})':y='(H-h)/2+H*({yexpr})':format=yuv444:enable='gte(t,{(a-start)/1000:.9f})*lt(t,{(b-start)/1000:.9f})'[{dst}]");return dst
_limiter=threading.BoundedSemaphore(3)
def handle(h,key,q,state,body,binary,validate):
 if key=='/api/zero/text/track' and h.command=='POST':
  with _limiter:result=track_sticker(state,body,binary)
  h.sendb(json.dumps(result).encode());return True
 if key!='/api/zero/text/sheet' or h.command!='POST':return False
 if len(body)>32768:raise ValueError('Слишком большой титр')
 js=json.loads(body);c=js.get('clip') or {};fps=n(js.get('fps'),24,1,120);first=n(js.get('first'),0,0,5120000);count=round(n(js.get('count'),1,1,6));pw=n(js.get('width'),1920,16,8192);ph=n(js.get('height'),1080,16,8192);is_sticker=bool(js.get('asset'));scale=n(js.get('preview'),1,.02,1)
 with _limiter:
  if is_sticker:
   path=state.paths.get(str(js['asset']));meta=state.registry.get(str(js['asset']),{})
   if not path or Path(path).suffix.lower() not in ('.gif','.webp'):raise ValueError('Стикер не найден')
  tiles=[]
  for i in range(count):
   t=n(js.get('still16'),(first+i)*1000/fps,0,86400000)
   if is_sticker:im=sticker_frame(path,t,round(1280*scale));ref=1
   else:
    im,ref=render_title(c,pw,ph,t)
    if scale<.995:im=im.resize((max(1,round(im.width*scale)),max(1,round(im.height*scale))),Image.Resampling.LANCZOS)
   tiles.append(im)
  out=Image.new('RGBA',(im.width,im.height*count))
  for i,tile in enumerate(tiles):out.paste(tile,(0,i*im.height))
  data=io.BytesIO();out.save(data,format='PNG',compress_level=2)
  h.sendb(data.getvalue(),'image/png')
 return True

def track_sticker(state,body,binary):
 from PIL import ImageStat
 o=json.loads(body);id=o.get('asset');path=state.paths.get(str(id));a=state.registry.get(str(id),{})
 if not path or a.get('kind')!='video':raise ValueError('Для трекинга выберите видео под стикером')
 dur=n(o.get('duration'),3000,150,15000);pw=n(o.get('width'),1920,16,8192);ph=n(o.get('height'),1080,16,8192);ratio=min(184/pw,144/ph);w=max(24,round(pw*ratio/2)*2);h=max(24,round(ph*ratio/2)*2)
 x=int(n(o.get('x'),.5,0,1)*w);y=int(n(o.get('y'),.5,0,1)*h);rad=5
 if not rad<=x<w-rad or not rad<=y<h-rad:raise ValueError('Поставьте центр стикера на объект внутри видео')
 count=max(2,min(31,round(dur/180)));rate=(count-1)/(dur/1000);ss=n(o.get('in'),0,0,86400000);args=[binary('ffmpeg'),'-v','error','-nostdin','-threads','2','-protocol_whitelist','file,pipe','-ss',str(ss/1000),'-i',str(path),'-an','-vf',f'fps={rate:.8f}:start_time=0,scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2','-frames:v',str(count),'-threads','1','-pix_fmt','gray','-f','rawvideo','pipe:1'];r=subprocess.run(args,capture_output=True,timeout=30)
 if r.returncode or len(r.stdout)<2*w*h:raise ValueError('Не удалось получить кадры фонового видео')
 keys=[];box=lambda a,b:(a-rad,b-rad,a+rad+1,b+rad+1);cx,cy=x,y;seed=None;loss=0
 for i in range(len(r.stdout)//(w*h)):
  img=Image.frombytes('L',(w,h),r.stdout[i*w*h:(i+1)*w*h])
  if i==0:
   seed=img.crop(box(cx,cy))
   if ImageStat.Stat(seed).stddev[0]<10:raise ValueError('В выбранной точке нет деталей: укажите контрастный край объекта')
  else:
   best=1000;bx,by=cx,cy
   for yy in range(max(rad,cy-9),min(h-rad,cy+10)):
    for xx in range(max(rad,cx-9),min(w-rad,cx+10)):
     diff=ImageChops.difference(seed,img.crop(box(xx,yy)));score=ImageStat.Stat(diff).mean[0]+.025*((cx-xx)**2+(cy-yy)**2)
     if score<best:best,bx,by=score,xx,yy
   if best>48:loss=1;break
   cx,cy=bx,by
  keys.append(dict(t=round(i*1000/rate),x=(cx-x)/w,y=(cy-y)/h,scale=1,angle=0,opacity=1))
 if len(keys)<2:raise ValueError('Объект потерян. Укажите более контрастную точку.')
 return {'keys':keys,'partial':bool(loss),'samples':len(keys)}
