"""Procedural transitions in normalized coordinates for both raster backends."""
def register(fx,join,recipe):
    pulse=('s0','4*p*(1-p)')
    def glitch(key,ru,en,shift,rgb='base',dy='y'):
        def side(alpha):
            return recipe(pulse,('s1',shift),uv=('x+s0*s1',dy),alpha=alpha,rgb=rgb)
        join(key+'17',ru,en,'pulse17',side('p'),side('1'))
    rgb='get(u+.024*s0*(C-1),v)'
    glitch('tracking','Срыв сигнала','Signal break','.12*sin(floor(y*15)*34+floor(p*17)*12)*gt(sin(4+y*11+p*22),.28)',rgb)
    glitch('splice','Склейка ленты','Tape splice','.15*sin(p*10)*exp(-28*abs(y-p))','base*(1-.26*s0*abs(sin(y*160)))','frac(y+2*p)')
    glitch('bits','Битый поток','Bit crusher','.084*sin(floor(x*10)+floor(y*10)*6+floor(p*13)*7)',rgb)
    glitch('rgb','Призма RGB','RGB prism','0','get(x+(C-1)*s0*.19*(x-.5),y+(C-1)*s0*.19*(y-.5))')
    glitch('scan','Сканер','Scanline','.06*cos(y*23+p*8)','base+(255-base)*s0*exp(-38*abs(y-p))')
    glitch('fan','Жалюзи','Split shutter','.22*(2*frac(floor(y*10)*.5)-.5)')
    glitch('kick','Удар объектива','Lens kick','(.5-x)*.44',rgb,'y+(.5-y)*s0*.44')
    glitch('wobble','Упругая волна','Wobble','.085*sin(11*y-p*10)','base','y+.04*s0*cos(10*x+p*6)')
    def sweep(key,ru,en,dist,hue):
        zone=('s1','p*1.24-.12-('+dist+')')
        def side(alpha):
            return recipe(pulse,zone,alpha=alpha,rgb='base+(255-base)*exp(-18*abs(s1))*s0*('+hue+')')
        join(key+'17',ru,en,'glow17',side('clip(.5+s1*8,0,1)'),side('1'))
    sweep('gold','Золотой луч','Gold ray','x*.8+y*.2','1-C*.38')
    sweep('ice','Ледяная волна','Cold wave','y*.91+.045+.045*sin(12*x+p*5)','.34+.32*C')
    sweep('halo','Неоновый круг','Neon iris','hypot(x-.5,y-.5)*1.414','.96-.7*eq(C,1)')
    sweep('diam','Световой ромб','Diamond','abs(x-.5)+abs(y-.5)','1')
    sweep('iris','Сцена','Stage curtains','2*abs(x-.5)','1-C*.26')
    sweep('glass','Грани','Facets','.64*x+.36*frac(7*x+2*y)','.6+C*.2')
    sweep('mirage','Мираж','Mirage','1-y*.84-.16*frac(x*9)','1-.42*C')
    sweep('flight','Разгон','Takeoff','1-2*abs(y-.5)','.18+.4*C')
    fx('drift17','Разбег каналов','Channel drift','lens06',('s0','.012+.009*cos(6*t)'),rgb='get(x+(C-1)*s0,y)')
    fx('rip17','Помехи ленты','Tape tear','lens06',('s0','exp(-35*abs(y-frac(t*.54)))'),uv=('x+.11*s0*sin(y*63+t*18)','y'),rgb='base*(1-.33*s0)+74*s0')
    fx('glint17','Лучи заката','Sundown rays','film',('s0','exp(-7*abs(x*.73+y*.27-frac(t/4)*2+.5))'),rgb='base+(255-base)*s0*(.68-.28*C)')
    fx('breath17','Дыхание света','Pulse glow','film',('s0','.5-.5*cos(t*3.14159265)'),rgb='base+(255-base)*s0*(.13+.05*C)')
