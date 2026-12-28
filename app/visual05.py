"""ZERO Motion Lab — original offline image functions, shared compiler for FFmpeg and Canvas.
Coordinates are normalized pixel centres. Per-clip effects preserve straight alpha.
Run python visual05.py to rebuild web/visual05-kernels.js; see docs/VISUAL05.md."""
import ast,json,math,re
from pathlib import Path
from transition_time import phase
ROOT=Path(__file__).resolve().parent
FX={};J={};labels=[]
def recipe(*defs,uv=None,alpha='1',rgb='base'):
 d=dict(defs=defs,u=(uv or ('x','y'))[0],v=(uv or ('x','y'))[1],alpha=alpha,rgb=rgb);return d
def fx(n,ru,en,group,*args,**kw):
 FX['zfx-'+n]=recipe(*args,**kw);labels.append(['zfx-'+n,ru,en,group])
def join(n,ru,en,group,inc,out=None):
 J['zj-'+n]=[inc,out];labels.append(['zj-'+n,ru,en,group])
# s0-s5 store independent scalar terms; samples are normalized positions. C is 0/1/2 (R/G/B).
fx('opening','Открытие кадра','Aperture open','motion',('s0','clip(t/.85,0,1)'),alpha='clip((s0-abs(2*y-1))*h*.5+0.5,0,1)')
fx('closing','Закрытие кадра','Aperture close','motion',('s0','clip((d-t)/.85,0,1)'),alpha='clip((s0-abs(2*y-1))*h*.5+0.5,0,1)')
fx('shake','Ручная камера','Handheld shake','motion',('s0','.022*sin(t*18+.7)+.007*sin(t*37)'),('s1','.017*cos(t*14-1)+.006*sin(t*41)'),uv=('(x-.5)*.92+.5+s0','(y-.5)*.92+.5+s1'))
fx('pulse','Зум-пульс','Lens pulse','motion',('s0','1+.13*(.5-.5*cos(t*4.8))'),uv=('(x-.5)/s0+.5','(y-.5)/s0+.5'))
fx('vhs','Видеокассета VHS','VHS tracking','film',('s0','exp(-180*(y-frac(t*.39))**2)'),('s1','(.02*s0+.003)*sin(y*35+t*27)'),uv=('x+s1','y'),rgb='get(u+.007*(1-C),v)*(.91+.05*cos(y*330))+9*s0')
fx('film','Плёнка 8 мм','8 mm gate weave','film',('s0','.2126*red(x,y)+.7152*green(x,y)+.0722*blue(x,y)'),('s1','(.95+.035*sin(floor(t*16)*12.2))'),('s2','abs(x-frac(.19+floor(t*8)*.071))'),rgb='s0*(1.02-.14*C)*s1+8+48*lt(s2,.0028)')
fx('dust','Пыль в луче','Dust motes','weather',('s0','frac(x*13+.22*sin(y*4+t*.28))-.5'),('s1','frac(y*8+t*(.11+.016*floor(x*13)))-.5'),('s2','frac((floor(x*13)+13*floor(y*8+t*(.11+.016*floor(x*13))))*.618)'),rgb='base+(204-base)*clip((.066-hypot(s0,s1))*20,0,1)*(.25+.65*s2)')
fx('leak','Световой засвет','Film burn','film',('s0','clip((.74+.16*sin(t*.9)-x-.12*sin(5*y+t))/.68,0,1)**2'),rgb='base+(255-base)*s0*(1-.43*C)')
fx('flare','Анаморфный блик','Anamorphic flare','film',('s0','.26+.27*(.5+.5*sin(t*.61))'),('s1','.30+.06*sin(t*.45)'),('s2','exp(-5*abs(x-s0)-115*abs(y-s1))'),('s3','exp(-8*abs(hypot((x-1+s0)*w/h,y-1+s1)-.065))**3'),rgb='base+(255-base)*clip(s2*(.7+.12*C)+.46*s3*(1-.32*C),0,1)')
fx('rain','Косой дождь','Slant rain','weather',('s0','x*35-y*7'),('s1','frac(s0)-.5'),('s2','frac(y*8-t*8+frac(floor(s0)*.618)*18)'),('s3','clip((.07-abs(s1))*20,0,1)*clip((.27-s2)*14,0,1)'),rgb='base+(220+14*C-base)*s3*.77')
fx('snow','Объёмный снег','Falling snow','weather',('s0','x*14+.3*sin(y*4+t*.75)'),('s1','floor(s0)'),('s2','frac(y*8-t*(.64+.18*frac(s1*.49))+s1*.618)-.5'),('s3','frac(s0)-.5'),('s4','clip((.12-hypot(s3,s2))*21,0,1)'),('s5','clip((.065-hypot(frac(x*25+.12*sin(t+y*4))-.5,frac(y*13-t*.51+floor(x*25)*.28)-.5))*26,0,1)'),rgb='base+(250-base)*clip(.9*s4+.5*s5,0,1)')
fx('confetti','Цветное конфетти','Paper confetti','weather',('s0','floor(x*12+.18*sin(y*3+t))'),('s1','y*7-t*1.24+s0*.618'),('s2','frac(x*12+.18*sin(y*3+t))-.5'),('s3','frac(s1)-.5'),('s4','(s0+floor(s1))*1.7+t*2.7'),('s5','lt(abs(s2*cos(s4)-s3*sin(s4)),.15)*lt(abs(s2*sin(s4)+s3*cos(s4)),.067)'),rgb='base*(1-s5)+(146+105*cos(s4*.32+C*2.094))*s5')
fx('split','Триптих','Three-panel split','optic',('s0','floor(x*3)'),uv=('frac(x*3)*.65+.175','clip(y+.035*(s0-1),0,1)'),rgb='base*(.8+.2*eq(s0,1))*gt(frac(x*3),.011)')
fx('mirror','Двойное зеркало','Mirror seam','optic',uv=('1-abs(2*x-1)','y'))
fx('kaleido','Калейдоскоп','Kaleidoscope','optic',('s0','(x-.5)*w/h'),('s1','y-.5'),('s2','hypot(s0,s1)'),('s3','abs(frac(atan2(s1,s0)*3/PI+.5)*2-1)*PI/6'),uv=('.5+cos(s3)*s2*h/w','.5+sin(s3)*s2'))
fx('fish','Рыбий глаз','Fisheye','optic',('s0','(x-.5)*2'),('s1','(y-.5)*2'),('s2','hypot(s0,s1)'),('s3','(.50+.50*min(1.45,s2)**2)'),uv=('.5+.5*s0*s3','.5+.5*s1*s3'))
fx('radial','Радиальное размытие','Radial zoom blur','optic',rgb='(base+get(.5+(x-.5)*.96,.5+(y-.5)*.96)+get(.5+(x-.5)*.92,.5+(y-.5)*.92)+get(.5+(x-.5)*.88,.5+(y-.5)*.88)+get(.5+(x-.5)*.84,.5+(y-.5)*.84))/5')
blur= '(.25*base+.125*(get(u+2/w,v)+get(u-2/w,v)+get(u,v+2/h)+get(u,v-2/h))+.0625*(get(u+2/w,v+2/h)+get(u-2/w,v+2/h)+get(u+2/w,v-2/h)+get(u-2/w,v-2/h)))'
fx('gauss','Гаусс • мягкий фокус','Gaussian soft focus','optic',rgb=blur)
fx('neon','Неоновые грани','Neon contours','film',('s0','abs(green(x+1/w,y)-green(x-1/w,y))+abs(green(x,y+1/h)-green(x,y-1/h))'),rgb='base*.17+min(255,s0*4)*(.68+.32*cos(7*x+4*y+C*2.1+t*.28))')
fx('comic','Комикс','Comic ink','film',('s0','abs(green(x+1/w,y)-green(x-1/w,y))+abs(green(x,y+1/h)-green(x,y-1/h))'),rgb='(floor(base/46)*46+13)*(1-.87*clip((s0-35)/50,0,1))')
# Directional slides leave A stationary; pushes move both A and B through a fixed screen window.
for n,ru,en,axis,sg in [('left','влево','left',0,-1),('right','вправо','right',0,1),('up','вверх','up',1,-1),('down','вниз','down',1,1)]:
 for push in (False,True):
  uv=['x','y'];k=uv[axis];uv[axis]=f'{k}+({sg})*(1-p)';inc=recipe(uv=uv,alpha='inside')
  uv=['x','y'];uv[axis]=f'{k}-({sg})*p';out=recipe(uv=uv,alpha='inside') if push else None
  join(('push' if push else 'slide')+n,('Выталкивание ' if push else 'Сдвиг ')+ru,('Push ' if push else 'Slide ')+en,'spatial',inc,out)
for white in (0,255):
 join('white' if white else 'black','Через белое' if white else 'Через чёрное','Dip to white' if white else 'Dip to black','optjoin',recipe(alpha='gte(p,.5)',rgb=f'{white}+(base-{white})*max(0,2*p-1)'),recipe(rgb=f'base+({white}-base)*min(1,2*p)'))
for small in (False,True):
 n='zoomout' if small else 'zoomin';s='(1.52-.52*p)' if small else '(.46+.54*p)'
 join(n,'Зум наружу' if small else 'Зум внутрь','Zoom out' if small else 'Zoom in','spatial',recipe(('s0',s),uv=('(x-.5)/s0+.5','(y-.5)/s0+.5'),alpha='inside*p'),recipe(('s0','1-.32*p' if small else '1+.42*p'),uv=('(x-.5)/s0+.5','(y-.5)/s0+.5'),alpha='inside'))
join('rotate','Оборот камеры','Camera rotation','spatial',recipe(('s0','(1-p)*.73'),('s1','(x-.5)*w/h'),('s2','y-.5'),uv=('.5+(s1*cos(s0)-s2*sin(s0))*h/w','.5+s1*sin(s0)+s2*cos(s0)'),alpha='inside*p'),recipe(('s0','-p*.45'),('s1','(x-.5)*w/h'),('s2','y-.5'),uv=('.5+(s1*cos(s0)-s2*sin(s0))*h/w','.5+s1*sin(s0)+s2*cos(s0)'),alpha='inside'))
join('page','Перелистывание','Page peel','optjoin',recipe(('s0','1-p-.20*sin(p*PI)*(1-y)'),alpha='gt(x,s0)'),recipe(('s0','1-p-.20*sin(p*PI)*(1-y)'),('s1','.20*sin(PI*p)'),('s2','clip((x-s0+s1)/max(.00001,s1),0,1)'),uv=('clip(x+s1*(s2*s2)*1.7,0,1)','y'),rgb='base*(1-.44*s2)+99*sin(PI*s2)*s2'))
join('cube','Грань куба','Cube turn','optjoin',recipe(('s0','1-p'),('s1','(x-s0)/max(.00001,p)'),('s2','1-.34*(1-p)*s1'),uv=('s1','(y-.5)/s2+.5'),alpha='inside',rgb='base*(.54+.46*p+.14*(1-p)*(1-u))'),recipe(('s0','x/max(.00001,1-p)'),('s1','1-.34*p*(1-s0)'),uv=('s0','(y-.5)/s1+.5'),alpha='inside',rgb='base*(1-.34*p-.10*p*u)'))
join('blur','Расфокус','Focus pull','optjoin',recipe(('s0','sin(PI*p)*.027'),alpha='p',rgb='(.20*base+.2*(get(u+s0,v)+get(u-s0,v)+get(u,v+s0)+get(u,v-s0)))'),recipe(('s0','sin(PI*p)*.027'),rgb='(.2*base+.2*(get(u+s0,v)+get(u-s0,v)+get(u,v+s0)+get(u,v-s0)))'))
join('flash','Импульс вспышки','Flash pulse','optjoin',recipe(('s0','sin(p*PI)**5'),alpha='p',rgb='base+(255-base)*s0*.94'),recipe(('s0','sin(p*PI)**5'),rgb='base+(255-base)*s0*.94'))
join('glitch','Цифровой срыв','Digital glitch','optjoin',recipe(('s0','floor(y*15)'),('s1','frac(s0*.681+floor(p*12)*.373)'),uv=('frac(x+.16*sin(PI*p)*(s1-.5))','y'),alpha='gt(p,s1)',rgb='get(frac(u+(1-C)*.015*sin(p*PI)),v)'))
join('ripple','Водяная рябь','Water ripple','optjoin',recipe(('s0','hypot(x-.5,y-.5)'),('s1','.035*sin(57*s0-11*p)*sin(PI*p)'),uv=('x+(x-.5)*s1','y+(y-.5)*s1'),alpha='clip((p*1.14-s0*1.414)/.14,0,1)'),recipe(('s0','hypot(x-.5,y-.5)'),('s1','.055*sin(52*s0-10*p)*sin(PI*p)'),uv=('x+(x-.5)*s1','y+(y-.5)*s1')))
def mosaic(alpha):
 return recipe(('s0','max(1,round(1+.060*w*sin(PI*p)**2))'),uv=('(floor(x*w/s0)+.5)*s0/w','(floor(y*h/s0)+.5)*s0/h'),alpha=alpha)
join('pixel','Пиксельный мост','Pixel bridge','optjoin',mosaic('p'),mosaic('1'))
from visual06 import register
register(fx,join,recipe)
from visual17 import register as register17
register17(fx,join,recipe)
from visual19 import register as register19
register19(fx,join,recipe)

def _code(src,mode,ns,C='0'):
    js=mode=='js'
    def walk(n):
        if isinstance(n,ast.Constant):return str(n.value)
        if isinstance(n,ast.Name):return ns.get(n.id,n.id)
        if isinstance(n,ast.UnaryOp):return ('-' if isinstance(n.op,ast.USub) else '+')+'('+walk(n.operand)+')'
        if isinstance(n,ast.BinOp):
            l,r=walk(n.left),walk(n.right)
            if isinstance(n.op,ast.Pow):return ('Math.pow' if js else 'pow')+'('+l+','+r+')'
            return '('+l+{ast.Add:'+',ast.Sub:'-',ast.Mult:'*',ast.Div:'/'}[type(n.op)]+r+')'
        assert isinstance(n,ast.Call)
        fn=n.func.id;args=list(map(walk,n.args))
        if fn in ('red','green','blue','get'):
            ch={'red':0,'green':1,'blue':2}.get(fn,C);x,y=args
            if js:return 'src[addr('+x+','+y+')+'+str(ch)+']'
            chan='rgb'[int(ch)];return f'{chan}(clip(floor(({x})*W),0,W-1),clip(floor(({y})*H),0,H-1))'
        if fn=='frac':return ('fract' if js else 'mod')+'('+args[0]+(')' if js else ',1)')
        if not js:return fn+'('+','.join(args)+')'
        if fn in ('gt','lt','gte','eq'):return '(+('+args[0]+{'gt':'>','lt':'<','gte':'>=','eq':'==='}[fn]+args[1]+'))'
        return ('cl' if fn=='clip' else 'Math.'+fn)+'('+','.join(args)+')'
    return walk(ast.parse(src,mode='eval').body)
def expr(rec,ch,t,p,d,k,blend):
    # Lazily omit unused registers per plane, especially on an identity alpha plane.
    ns={'x':'((X+.5)/W)','y':'((Y+.5)/H)','w':'W','h':'H','p':p,'t':t,'d':d,'k':k,'PI':'PI','C':str(ch if ch<3 else 0),'inside':'(gte(ld(6),0)*lt(ld(6),1)*gte(ld(7),0)*lt(ld(7),1))'}
    ns.update({f's{i}':f'ld({i})' for i in range(6)});ns.update(u='ld(6)',v='ld(7)')
    channel='rgba'[ch] if ch<3 else 'alpha';old=channel+'(X,Y)';base=channel+'(clip(floor(ld(6)*W),0,W-1),clip(floor(ld(7)*H),0,H-1))';ns['base']=base
    f=lambda s:_code(s,'ff',ns,str(ch))
    val=base+'*('+f(rec['alpha'])+')' if ch==3 else f(rec['rgb'])
    if blend and float(k)<1:val=f'({old}+({k})*(clip(({val}),0,255)-{old}))'
    defs=[(int(key[1:]),f(v)) for key,v in rec['defs']]+[(6,f(rec['u'])),(7,f(rec['v']))];need=val;prog=[]
    for reg,ex in reversed(defs):
        if 'ld('+str(reg)+')' in need:prog.insert(0,f'st({reg},{ex});');need+=' '+ex
    return ''.join(prog)+'floor(clip(('+val+'),0,255)+.5)'
def geq(rec,t,p,d,k,enable=None,blend=False):
    opts=':'.join(f"{x}='{expr(rec,n,t,p,d,k,blend)}'" for n,x in enumerate('rgba'))
    return ['format=gbrap','geq='+opts+':interpolation=nearest'+(f":enable='{enable}'" if enable else '')]
def clip_filters(c,offset=0):
    out=[];seq=c.get('fx05')
    for row in (seq[:4] if isinstance(seq,list) else []):
        if not isinstance(row,dict) or row.get('enabled') is False or row.get('id') not in FX:continue
        try:k=float(row.get('amount',100))*.01
        except (ValueError,TypeError):continue
        if math.isfinite(k) and k>0:out+=geq(FX[row['id']],f'(T+{offset*.001:.9f})','0',f"{c['duration']*.001:.9f}",str(min(k,1)),blend=True)
    return out
def transition(id,duration,cd=0,outgoing=False,curve=None):
    rec=J[id][int(outgoing)]
    if not rec:return []
    length=duration*.001;st=(cd-duration)*.001 if outgoing else 0.;p=phase(f'clip((T-{st:.9f})/{length:.9f},0,1)',curve)
    en=f'gte(t,{st:.9f})' if outgoing else f'lt(t,{length:.9f})'
    return geq(rec,'T',p,'0','1',en)
def js_kernel(rec):
    ns={'PI':'Math.PI'};conv=lambda s:_code(s,'js',ns,'C')
    attrs=[f'const {name}={conv(v)};' for name,v in rec['defs']];attrs+=[f'const u={conv(rec["u"])},v={conv(rec["v"])},inside=+(u>=0&&u<1&&v>=0&&v<1),idx=addr(u,v);']
    a=conv(rec['alpha']);out=conv(rec['rgb'])
    body=''.join(attrs)+f'for(let C=0;C<3;C++){{let base=src[idx+C];dst[ix+C]=Math.round(src[ix+C]+k*(cl({out},0,255)-src[ix+C]))}} dst[ix+3]=Math.round(src[ix+3]+k*(src[idx+3]*cl({a},0,1)-src[ix+3]));'
    return '(src,dst,w,h,t,d,p,k)=>{const addr=(u,v)=>(Math.min(h-1,Math.max(0,Math.floor(v*h)))*w+Math.min(w-1,Math.max(0,Math.floor(u*w))))*4;for(let j=0,ix=0;j<h;j++){const y=(j+.5)/h;for(let i=0;i<w;i++,ix+=4){const x=(i+.5)/w;'+body+'}}}'
def emit():
    allops={**FX,**{n+'-in':v[0] for n,v in J.items()},**{n+'-out':v[1] for n,v in J.items() if v[1]}}
    text='/* Generated from original ZERO equations in visual05.py; GPL-3.0-only. */\n(()=>{const cl=(v,l,h)=>Math.min(h,Math.max(l,v)),fract=x=>x-Math.floor(x);window.ZeroRaster05={labels:'+json.dumps(labels,ensure_ascii=False)+',ops:{\n'+',\n'.join(json.dumps(n)+':'+js_kernel(v) for n,v in allops.items())+'}}})();\n'
    (ROOT/'web'/'visual05-kernels.js').write_text(text,'utf8')
if __name__=='__main__':emit()

def handle(h,key,q,state,body,binary,validate):
    if key=='/api/zero/visual/sample' and h.command=='POST':
        import preview06
        h.sendb(preview06.sample(body,binary('ffmpeg'),state.tmp),'image/png')
        return True
    if key!='/api/zero/visual/favorites':return False
    import os,uuid
    target=state.root/'visual-favorites.zero.json'
    with state.lock:
        if h.command=='POST':
            if len(body)>6000:raise ValueError('Избранное слишком велико')
            import pack04,studio_fx,studio_joins
            rows=json.loads(body); valid=set(FX)|studio_joins.KINDS|pack04.FX|set(studio_fx.PRESETS)
            if not isinstance(rows,list) or len(rows)>len(valid) or not all(isinstance(x,str) and x in valid for x in rows):raise ValueError('Неизвестный визуальный пресет')
            temp=target.with_suffix('.'+uuid.uuid4().hex+'.tmp');temp.write_text(json.dumps(list(dict.fromkeys(rows))),'utf8');os.replace(temp,target)
        h.sendb(target.read_bytes() if target.is_file() else b'[]')
    return True
