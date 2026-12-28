"""RedCon preset lab, GPL-3.0-only. No user string is evaluated as FFmpeg code."""
import json, math, re
from pathlib import Path

GRADES=[
 ('honey','Медовый','Honey'),('polar','Полярный свет','Polar'),('dusk','Сумерки','Dusk'),
 ('slate','Сланец','Slate'),('copper','Медь','Copper'),('moss','Мшистый лес','Moss'),
 ('pearl','Жемчуг','Pearl'),('print','Газетная печать','Newsprint'),
 ('berry','Брусника','Lingonberry'),('amber','Янтарная плёнка','Amber print')]
FX=[
 ('bloom','Мягкое свечение','Soft bloom'),('crisp','Микроконтраст','Microcontrast'),
 ('defocus','Расфокус','Defocus'),('grain','Зерно','Film grain'),
 ('poster','Постеризация','Posterize'),('chroma','Сдвиг палитры','Palette twist'),
 ('negative','Инверсия','Solar negative'),('duotone','Дуотон','Two-tone'),
 ('matte','Матовые тени','Matte blacks'),('noir','Серебро','Silver noir'),
 ('bleach','Выбеливание','Bleach bypass'),('split','Цветные тени','Split tint'),
 ('ghost','Шлейф движения','Motion trail'),('dream','Рассеянный свет','Diffusion'),
 ('ink','Контурная печать','Ink edges')]
TRANS=[
 ('lr','Шторка вправо','Wipe right'),('rl','Шторка влево','Wipe left'),
 ('tb','Шторка вниз','Wipe down'),('bt','Шторка вверх','Wipe up'),
 ('diag','Диагональ','Diagonal'),('iris','Диафрагма','Iris'),
 ('diamond','Ромб','Diamond'),('blinds','Жалюзи','Blinds'),('fan','Веер','Fan'),
 ('wave','Морская волна','Wavefront')]
MOTION=[
 ('driftx','Горизонтальный дрейф','Horizontal drift'),('drifty','Вертикальный дрейф','Vertical drift'),
 ('orbit','Орбита','Orbit'),('figure8','Восьмёрка','Figure eight'),
 ('bounce','Поплавок','Bob'),('swing','Качание','Swing'),
 ('rise','Вход снизу','Rise in'),('fly','Вход слева','Fly in'),
 ('fall','Выход вниз','Drop out'),('leave','Выход вправо','Exit right')]
STRENGTH=[.18,.26,.34,.42,.50,.58,.66,.75,.86,1.]
def bounded(v,d=1,l=0,h=1):
    try:r=float(v)
    except (ValueError,TypeError,OverflowError):return d
    return max(l,min(r,h)) if math.isfinite(r) else d
def catalog():
    out=[]
    labels=['I','II','III','IV','V','VI','VII','VIII','IX','X']
    for typ,fams,n in [('grade',GRADES,10),('effect',FX,10),('transition',TRANS,10),('motion',MOTION,6)]:
        for code,ru,en in fams:
            for i in range(n):
                out.append(dict(id=f'{typ}/{code}/{i+1}',type=typ,family=code,ru=ru+' · '+labels[i],en=en+' · '+labels[i],level=i+1))
    return out
CAT={r['id']:r for r in catalog()}
def make_lut(row,folder,j,k):
    lut=row.get('cube')
    if not isinstance(lut,dict): raise ValueError('Bad CUBE data')
    size=lut.get('size');points=lut.get('rgb')
    if not isinstance(size,int) or not (2<=size<=33) or not isinstance(points,list) or len(points)!=size**3*3:raise ValueError('Unsupported CUBE dimensions')
    a=bounded(row.get('amount'));vals=[]
    for n in range(0,len(points),3):
        x=n//3;coord=(x%size,(x//size)%size,x//size**2)
        for i in range(3):
            q=points[n+i]
            if not isinstance(q,(float,int)) or not math.isfinite(q) or abs(q)>16:raise ValueError('Invalid CUBE point')
            t=coord[i]/(size-1);vals.append(f'{t+a*(q-t):.7f}')
    name=f'grade_{int(j)}_{int(k)}.cube'
    (Path(folder)/name).write_text('LUT_3D_SIZE '+str(size)+'\n'+'\n'.join(' '.join(vals[n:n+3]) for n in range(0,len(vals),3)),encoding='ascii')
    return 'lut3d=file='+name+':interp=tetrahedral'

def single(code,u):
    # These short chains operate on RGB where available. All arguments derive from a bounded scalar.
    balances={'honey':(.14,.05,-.12),'polar':(-.13,.03,.17),'dusk':(.08,-.11,.15),'slate':(-.08,-.03,.08),'copper':(.16,-.025,-.13),'moss':(-.055,.12,-.06),'pearl':(.065,.035,.065),'berry':(.15,-.11,.015),'amber':(.12,.05,-.155)}
    if code in balances:
        r,g,b=balances[code]
        sat={'slate':-.56,'pearl':-.3,'berry':.23,'amber':-.18,'moss':.11}.get(code,.08)
        c={'slate':.17,'copper':.12,'pearl':-.13,'amber':-.10}.get(code,.055)
        return [f'colorbalance=rm={r*u:.5f}:gm={g*u:.5f}:bm={b*u:.5f}:rs={r*u*.32:.5f}:bs={b*u*.32:.5f}',f'eq=saturation={1+sat*u:.6f}:contrast={1+c*u:.6f}']
    if code=='print':return [f'eq=saturation={1-.78*u:.5f}:contrast={1+.22*u:.5f}:brightness={.025*u:.5f}']
    if code=='bloom':return [f'gblur=sigma={.38+1.3*u:.5f}',f'eq=gamma={1+.30*u:.5f}:brightness={.025*u:.5f}']
    if code=='crisp':return [f'unsharp=5:5:{.25+1.9*u:.5f}:5:5:0']
    if code=='defocus': return [f'gblur=sigma={.35+3.85*u:.5f}']
    if code=='grain':return [f'noise=c0s={round(2+35*u)}:c1s={round(2+35*u)}:c2s={round(2+35*u)}:c3s=0:all_seed=73:allf=t+u']
    if code=='poster':
        n=round(38-32*u);return [f"lutrgb=r='round(val*{n}/255)*255/{n}':g='round(val*{n}/255)*255/{n}':b='round(val*{n}/255)*255/{n}'"]
    if code=='chroma':return [f'hue=h={147*u:.4f}:s={1+.28*u:.4f}']
    if code=='negative':return [f"lutrgb=r='val*(1-{u:.5f})+(255-val)*{u:.5f}':g='val*(1-{u:.5f})+(255-val)*{u:.5f}':b='val*(1-{u:.5f})+(255-val)*{u:.5f}'"]
    if code=='duotone':return [f'eq=saturation={1-u:.6f}',f'colorbalance=rs={-.32*u:.6f}:bs={.30*u:.6f}:rh={.30*u:.6f}:bh={-.26*u:.6f}']
    if code=='matte':return [f'eq=contrast={1-.27*u:.6f}:brightness={.12*u:.6f}:saturation={1-.27*u:.6f}']
    if code=='noir':return [f'eq=saturation={1-u:.6f}:contrast={1+.49*u:.6f}:gamma={1-.22*u:.6f}']
    if code=='bleach':return [f'eq=contrast={1+.32*u:.6f}:brightness={.085*u:.6f}:saturation={1-.66*u:.6f}']
    if code=='split':return [f'colorbalance=rs={-.26*u:.6f}:gs={.14*u:.6f}:bs={.25*u:.6f}:rh={.31*u:.6f}:gh={.10*u:.6f}:bh={-.23*u:.6f}']
    if code=='ghost':return [f"tmix=frames=4:weights='1 {u*.7:.6f} {u*.45:.6f} {u*.2:.6f}'"]
    if code=='dream':return [f'gblur=sigma={.3+2.7*u:.6f}',f'eq=saturation={1-.22*u:.6f}:contrast={1-.22*u:.6f}:gamma={1+.38*u:.6f}']
    if code=='ink':return [f'unsharp=7:7:{2.2*u:.5f}:5:5:0',f'eq=contrast={1+.6*u:.6f}:saturation={1-.45*u:.6f}']
    return []
def manual_filters(c,folder,j):
    m=c.get('manualColor')
    if not isinstance(m,dict):return []
    vals=[bounded(m.get(k),d,lo,hi) for k,d,lo,hi in (('exposure',0,-2,2),('brightness',0,-.3,.3),('contrast',1,.5,2),('saturation',1,0,2),('gamma',1,.5,2),('temperature',0,-1,1),('tint',0,-1,1),('hue',0,-180,180),('sharpen',0,0,1.5),('shadows',0,-1,1),('highlights',0,-1,1))]
    ev,bright,con,sat,gam,tmp,tint,hue,sharp,sh,hi=vals; out=[]
    if ev:out.append(f'exposure=exposure={ev:.5f}:black=0')
    if (bright,con,sat,gam)!=(0,1,1,1):out.append(f'eq=contrast={con:.5f}:brightness={bright:.5f}:saturation={sat:.5f}:gamma={gam:.5f}')
    if tmp or tint or sh or hi:out.append(f'colorbalance=rm={.20*tmp:.5f}:gm={.18*tint:.5f}:bm={-.20*tmp:.5f}:rs={sh*.2:.5f}:gs={sh*.2:.5f}:bs={sh*.2:.5f}:rh={hi*.2:.5f}:gh={hi*.2:.5f}:bh={hi*.2:.5f}')
    if hue:out.append(f'hue=h={hue:.5f}')
    if sharp:out.append(f'unsharp=5:5:{sharp:.5f}:5:5:0')
    sectors=m.get('sectors')
    if isinstance(sectors,list) and len(sectors)==8:
        sectors=[bounded(x,1,0,2) for x in sectors]
        if any(x!=1 for x in sectors):
            import colorsys
            name=f'hsl8_{int(j)}.cube';v=['LUT_3D_SIZE 17']
            for b in range(17):
                for g in range(17):
                    for r in range(17):
                        h,light,sa=colorsys.rgb_to_hls(r/16,g/16,b/16);pos=(h*8)%8;k=int(pos);f=pos-k
                        sa=min(1,sa*(sectors[k]*(1-f)+sectors[(k+1)%8]*f));rgb=colorsys.hls_to_rgb(h,light,sa)
                        v.append(' '.join(f'{x:.6f}' for x in rgb))
            (Path(folder)/name).write_text('\n'.join(v),encoding='ascii')
            out.append('lut3d=file='+name+':interp=tetrahedral')
    return out

def effect_filters(c,folder,j):
    out=manual_filters(c,folder,j)
    for k,row in enumerate((c.get('lookStack') or [])[:8]):
        if not isinstance(row,dict) or row.get('enabled') is False:continue
        u=bounded(row.get('amount'))
        if u<=0:continue
        if row.get('id')=='lut/cube':out.append(make_lut(row,folder,j,k));continue
        r=CAT.get(str(row.get('id')))
        if r and r['type'] in ('grade','effect'):out.extend(single(r['family'],u*STRENGTH[r['level']-1]))
    return out

def transition_filters(c):
    r=CAT.get(str(c.get('lookTransition')))
    if not r or r['type']!='transition':return []
    d=bounded(c.get('transitionDuration'),400,1,60000)/1000
    q=(r['level']-1)/9;feather=.018+.18*q
    x='(X/max(W-1,1))';y='(Y/max(H-1,1))';k=r['family']
    field={'lr':x,'rl':'(1-'+x+')','tb':y,'bt':'(1-'+y+')','diag':f'(.58*{x}+.42*{y})','iris':f'(hypot({x}-.5,{y}-.5)/.707107)','diamond':f'(abs({x}-.5)+abs({y}-.5))','blinds':f'mod({x}*{3+r["level"]},1)','fan':f'((atan2({y}-.5,{x}-.5)+PI)/(2*PI))','wave':f'(({x}+.10*sin(2*PI*{y})+.10)/1.20)'}[k]
    prog=f'pow(clip(T/{d:.8f},0,1),{.78+.44*q:.5f})'
    mask=f'if(gte(T,{d:.8f}),1,if(lte(T,0),0,clip(({prog}*{1+2*feather:.6f}-{feather:.6f}-{field})/{feather:.6f},0,1)))'
    # Use local timeline T (onset preserves phase in range exports). Explicit RGB pass-through and alpha multiplication.
    return ["format=gbrap","geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='alpha(X,Y)*"+mask+"':interpolation=nearest","format=rgba"]

def motion(c,axis,left):
    r=CAT.get(str(c.get('lookMotion')))
    if not r or r['type']!='motion' or axis not in ('x','y'):return ''
    dur=bounded(c.get('duration'),1000,1,28800000)/1000
    t=f'clip((t+({bounded(left,0,-28800000,28800000)/1000:.8f}))/{dur:.8f},0,1)'
    a=.035+.023*r['level']; p=f'(2*PI*{t})'
    shapes={'driftx':(f'sin({p})','0'),'drifty':('0',f'sin({p})'),'orbit':(f'sin({p})',f'(.7-.7*cos({p}))'),'figure8':(f'sin({p})',f'.53*sin(2*{p})'),'bounce':('0',f'-(1-cos(2*{p}))*.5'),'swing':(f'.65*sin({p})',f'-.35*sin({p})^2'),'rise':('0',f'pow(max(0,1-3*{t}),2)*2'),'fly':(f'-pow(max(0,1-3*{t}),2)*2','0'),'fall':('0',f'pow(max(0,3*{t}-2),2)*2'),'leave':(f'pow(max(0,3*{t}-2),2)*2','0')}
    shape=shapes[r['family']][0 if axis=='x' else 1]
    return '' if shape=='0' else f'+({shape})*{a:.7f}'
if __name__=='__main__':
    (Path(__file__).parent/'web/looks-catalog.json').write_text(json.dumps(catalog(),ensure_ascii=False,separators=(',',':')),encoding='utf8')
