"""RedCon Visual Packs: audited local raster adapters (see packs/visual04/manifest.json)."""
import math
from transition_time import phase
JOINS={'p04-'+x for x in ('stairs','saw','bowtie','chess','comb','wind','squares','rings','spiral','tide')}
FX={'p04-'+x for x in ('dotpress','cmy','etch','riso','block','split','grain','irisglass','swirl','halation')}
def phase_expr(kind):
    x,y='((X+.5)/W)','((Y+.5)/H)';mx,my=f'({x}-.5)',f'({y}-.5)';R=f'hypot({mx},{my})*1.41421356237';angle=f'mod(1+atan2({my},{mx})/(2*PI),1)'
    fract=lambda a:f'(({a})-floor({a}))'
    if kind=='stairs':return f'(.55*{x}+.45*floor({y}*8)/7)',.012
    if kind=='saw':return f'(.86*{x}+.14*abs(2*mod({y}*7,1)-1))',.014
    if kind=='bowtie':return f'(min({x},1-{x})+abs({my}))',.018
    if kind=='chess':return f'((mod(floor({x}*12)+floor({y}*7),2)+mod({x}*12,1))*.5)',.006
    if kind=='wind':return f'(.66*{x}+.34*{fract("sin(floor("+y+"*103)*78.233)*43758.5453")})',.09
    if kind=='squares':return fract(f'sin(floor({x}*13)*12.9898+floor({y}*8)*78.233)*43758.5453'),.17
    if kind=='rings':return f'(.47*floor(min(.999999,{R})*6)/5+.53*if(mod(floor(min(.999999,{R})*6),2),1-{angle},{angle}))',.025
    if kind=='spiral':return f'(.43*({R})+.57*mod(1+2.5*({R})-{angle},1))',.07
    if kind=='tide':return f'(.70*{y}+.20*(.5+.5*sin(2*PI*{x}+4*{y}))+.10*(.5+.5*sin(10*PI*{x}-5*{y})))',.03
    raise ValueError('Bad join')
def join(kind,ms,curve=None):
    n=kind[4:];d=ms/1000;t=phase(f'clip(T/{d:.9f},0,1)',curve);plane='gbrap'
    if n=='comb':
        band='if(mod(floor((Y+.5)*10/H),2),-1,1)';shift=f'({band})*({t})';sx=f'mod(X+W*(1-({shift})),W)';mask=f'if(gt({band},0),lt((X+.5)/W,{t}),gte((X+.5)/W,1-{t}))'
        eq=[f"{ch}='{ch}({sx},Y)'" for ch in 'rgb'];eq.append(f"a='alpha({sx},Y)*({mask})'")
    else:
        field,s=phase_expr(n);v=f'clip((({t})*(1+{2*s})-{s}-({field}))/{s}+.5,0,1)';eq=[f"{ch}='{ch}(X,Y)'" for ch in 'rgb'];eq.append(f"a='st(0,{v});alpha(X,Y)*ld(0)*ld(0)*(3-2*ld(0))'")
    return ['format='+plane,'geq='+':'.join(eq)+f":interpolation=nearest:enable='lt(t,{d:.9f})'"]
def _op(n,k):
    x,y='((X+.5)/W)','((Y+.5)/H)';lum='(.2126*r(X,Y)+.7152*g(X,Y)+.0722*b(X,Y))';channels='rgb';coeff=[(20,234),(31,220),(44,191)]; ret=[]
    for i,c in enumerate(channels):
        v=f'{c}(X,Y)';dx='max(1,round(W/220))';dy='max(1,round(H/140))';offset=f'{c}(X+({dx}),Y-({dy}))'
        if n=='dotpress':
            z=f'clip((({lum})/255*10-5+sin(2*PI*(22*{x}+7*{y}))*sin(2*PI*(4*{x}-17*{y}))*4),0,1)'
            lo,hi=coeff[i];out=f'{lo}+{hi-lo}*({z})'
        elif n=='cmy':
            a,b,cc,dd=((21,9,-7,14),(16,-13,12,11),(25,2,-2,17))[i]
            out=f'24+218*clip(({v}/255*7-3+sin(2*PI*({a}*{x}+{b}*{y}))*sin(2*PI*({cc}*{x}+{dd}*{y}))*2.8),0,1)'
        elif n=='etch':
            out=f'clip(238-2.8*abs(g(X+{dx},Y)-g(X-{dx},Y))-.34*(255-{lum})-58*lt(mod(37*{x}+23*{y},1),.22)*lt({lum},138),14,246)'
        elif n=='riso':
            v1='(g(X,Y)/255)';v2=f'(r(X+{dx},Y-{dy})/255)';out=['37+201*'+v2,'25+140*'+v1+'+55*'+v2,'79+125*'+v1][i]
        elif n=='block':
            sx='clip(floor((X+.5)*31/W)*W/31+W/62,0,W-1)';sy='clip(floor((Y+.5)*19/H)*H/19+H/38,0,H-1)';out=f'{c}({sx},{sy})'
        elif n=='split':
            dr=(1,0,-1)[i];out=f'{c}(X+({dr})*max(1,round(W*.012)),Y)'
        elif n=='grain':
            # Integer hash over normalized fixed grid prevents cross-implementation/platform drift.
            h=f'mod(mod(floor({x}*316)*71+floor({y}*197)*199,251)*mod(floor({x}*316)*17+floor({y}*197)*101+31,251),251)/250'
            out=f'{v}+82*(({h})-.5)'
        elif n=='irisglass':
            z=f'clip((hypot({x}-.5,{y}-.5)-.21)/.48,0,1)';out=f'{v}*(1-.84*({z})*({z})*(3-2*({z})))'
        elif n=='swirl':
            radius=f'hypot(({x}-.5)*W/H,{y}-.5)';ang=f'1.15*pow(max(0,1-({radius})/.55),2)';px=f'(X-(W-1)/2)';py=f'(Y-(H-1)/2)';out=f'{c}(round((W-1)/2+{px}*cos({ang})-{py}*sin({ang})),round((H-1)/2+{px}*sin({ang})+{py}*cos({ang})))'
        else:
            ddx='max(1,round(W*.013))';ddy='max(1,round(H*.015))';hl=f'max(0,(r(X+{ddx},Y)+r(X-{ddx},Y)+r(X,Y+{ddy})+r(X,Y-{ddy}))/4-105)'
            out=f'{v}+{(.64,.27,.07)[i]}*({hl})*(1-{v}/255)'
        ret.append(f"{c}='floor({v}*(1-{k:.5f})+clip(({out}),0,255)*{k:.5f}+.5)'")
    return ['format=gbrap','geq='+':'.join(ret)+":a='alpha(X,Y)':interpolation=nearest"]
def filters(c):
    seq=[]
    rows=c.get('packFX04')
    if not isinstance(rows,list):return seq
    for r in rows[:4]:
        if not isinstance(r,dict) or r.get('enabled') is False or r.get('id') not in FX:continue
        try:k=float(r.get('amount',80))*.01
        except (TypeError,ValueError):continue
        if not math.isfinite(k) or k<=0:continue
        seq+=_op(r['id'][4:],min(k,1))
    return seq
