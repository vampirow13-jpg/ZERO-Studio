"""Original geometric wipes, lens moves and colour treatments for both ZERO renderers."""
def register(fx,join,recipe):
    def wipe(k,ru,en,field,group='paper19'):
        # The matte is identically empty at p=0 and full at p=1.
        join(k+'19',ru,en,group,recipe(('s0',field),alpha='clip((1.065*p-s0)/.065,0,1)'))
    wipe('shred','Бумажная кромка','Torn paper','x*.87+.065+.04*sin(y*28)+.022*sin(170*y)')
    wipe('fold','Сгиб','Corner fold','(.5-abs(x-.5))*.8+y*.6')
    wipe('lace','Зигзаг','Zigzag','y*.75+.5*abs(frac(7*x)-.5)')
    wipe('filmstrip','Фотополосы','Photo strips','x*.65+.35*frac(floor(y*6)*.66)')
    wipe('board','Шахматный ход','Checkers','x*.48+y*.22+.6*frac((floor(x*8)+floor(y*5))*.5)')
    wipe('screen','Трафарет','Stencil','.5*x+.68*hypot(frac(x*20)-.5,frac(y*12)-.5)')
    for k,ru,en,field in [
        ('fan','Лепестки','Petals','hypot(x-.5,y-.5)*(.96+.36*cos(8*atan2(y-.5,x-.5)))'),
        ('clock','Циферблат','Clock hand','(atan2(x-.5,.5-y)+PI)/(2*PI)'),
        ('rings','Рябь','Ripples','.6*hypot(x-.5,y-.5)+.57*frac(7*hypot(x-.5,y-.5))'),
        ('shards','Калейдоскоп','Kaleidoscope','.5+.34*sin(10*atan2(y-.5,x-.5))+.16*cos(16*hypot(x-.5,y-.5))'),
        ('tide','Прилив','Ocean tide','.66*y+.17+.17*cos(x*7+y*5)'),
        ('spiral','Спираль','Spiral','frac(1.7*hypot(x-.5,y-.5)+1+atan2(y-.5,x-.5)/(2*PI))')]:
        wipe(k,ru,en,field,'radial19')
    pulse=('s0','4*p*(1-p)')
    def optical(k,ru,en,u,v):
        def side(alpha):return recipe(pulse,uv=(u,v),alpha=alpha)
        join(k+'19',ru,en,'moves19',side('p'),side('1'))
    optical('twist','Вихрь','Whirl','.5+((x-.5)*cos(s0)-(y-.5)*sin(s0))*(1-.44*s0)','.5+((x-.5)*sin(s0)+(y-.5)*cos(s0))*(1-.44*s0)')
    optical('pan','Панорама','Whip pan','abs(1-abs(1-x-s0*.63))','y')
    optical('lift','Взлёт','Lift off','x','abs(1-abs(1-y-s0*.72))')
    optical('dolly','Наезд снизу','Low dolly','x+s0*(.5-x)*.52','y+s0*(.81-y)*.52')
    optical('tunnel','Туннель','Tunnel','x+(.5-x)*s0*.94*hypot(x-.5,y-.5)','y+(.5-y)*s0*.94*hypot(x-.5,y-.5)')
    optical('jelly','Желе','Jelly','x+s0*(.5-x)*.14+.036*s0*sin(22*y+8*p)','y+s0*(.5-y)*.19+.042*s0*cos(28*x-9*p)')
    for k,ru,en,light in [
        ('ruby','Рубиновая вспышка','Ruby burn','(1-.38*C)*exp(-2*abs(x-p))'),
        ('prism','Спектр','Spectrum','(.55+.44*cos(6*x-9*p+2*C))'),
        ('sun','Рассвет','Daybreak','(1-.27*C)*exp(-3*abs(y-1+p))'),
        ('lunar','Лунная дуга','Moon ring','(.45+.27*C)*exp(-12*abs(hypot(x-.5,y-.5)-p*.71))'),
        ('luma','Люмен','Lumen','base/255'),
        ('shutter','Выдержка','Negative flash','(.5-.45*cos(p*14))*(1-base/255)')]:
        def side(alpha):return recipe(pulse,alpha=alpha,rgb='base+(255-base)*s0*('+light+')')
        join(k+'19',ru,en,'lux19',side('p'),side('1'))
    for k,ru,en,uv in [
        ('vortex','Пульс линзы','Lens swell',('x+(.5-x)*s0*.6*hypot(x-.5,y-.5)','y+(.5-y)*s0*.6*hypot(x-.5,y-.5)')),
        ('mirror','Двойник','Twin mirror',('abs(2*x-1)','y')),
        ('tiles','Четыре экрана','Quad view',('frac(2*x)','frac(2*y)')),
        ('steps','Пиксельный ритм','Pixel groove',('floor(x*96)/96','floor(y*54)/54')),
        ('swell','Горячий воздух','Heat haze',('x+.006*sin(48*y+3*t)','y+.004*cos(36*x+7*t)')),
        ('echo','Складки','Concertina',('x+.021*sin(22*x+t*4)','y'))]:
        fx(k+'19',ru,en,'lens19',('s0','.5+.5*sin(t*2)'),uv=uv)
    for k,ru,en,rgb in [
        ('film','Кинопроектор','Projector','base*(.86+.08*cos(t*23)+.06*cos(y*280))'),
        ('duo','Манго и индиго','Mango duotone','(38+29*C)*(1-s0)+(252-92*C)*s0'),
        ('thermal','Тепловизор','Heat map','128+127*cos((s0-.83+.32*C)*5)'),
        ('silver','Серебряный растр','Silver dots','255*clip((s0-hypot(frac(x*122)-.5,frac(y*69)-.5)*1.48)*22,0,1)'),
        ('signal','Сетка ЭЛТ','CRT grid','base*(.77+.23*eq(floor(frac(x*166)*3),C))*(.94+.06*sin(y*610))'),
        ('sunbeam','Солнечный зайчик','Sun spot','base+(255-base)*(1-.31*C)*exp(-8*hypot(x-.48-.38*sin(t),y-.37-.18*cos(t*2)))')]:
        fx(k+'19',ru,en,'print19',('s0','(.213*red(x,y)+.715*green(x,y)+.072*blue(x,y))/255'),rgb=rgb)
