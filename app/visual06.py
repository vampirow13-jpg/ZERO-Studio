"""Original ZERO presets. The same recipes compile to Canvas kernels and FFmpeg filters."""
def register(fx,join,recipe):
 # GL Transitions adaptations. MIT headers and original source in licences/gl-transitions.
 def smooth(x):return [('s0','clip('+x+',0,1)'),('s1','s0*s0*(3-2*s0)')]
 zoom=('(x-.5)*(1-s1)+.5','(y-.5)*(1-s1)+.5')
 join('crosswarp06','Перелив масштаба','CrossWarp','masks06',
      recipe(*smooth('p*2+x-1'),uv=('(x-.5)*s1+.5','(y-.5)*s1+.5'),alpha='s1'),
      recipe(*smooth('p*2+x-1'),uv=zoom))
 join('simplezoom06','Наезд с наплывом','SimpleZoom','masks06',
      recipe(*smooth('(p-.6)/.4'),alpha='s1'),recipe(*smooth('p/.8'),uv=zoom))
 # Each reveal stores the arrival time of the incoming frame at (x,y).
 masks=[
 ('fan','Веер','Fan','abs(x-.5)+.5*y'),
 ('prism','Призма','Prism','.5*(x+abs(2*y-1))'),
 ('ribbon','Лента','Ribbon','.8*x+.1+.1*sin(12*y)'),
 ('stairs','Ступени','Staircase','.65*x+.05*floor(y*8)'),
 ('blinds','Жалюзи','Venetian blinds','frac(9*y)'),
 ('star','Звезда','Star iris','hypot(x-.5,y-.5)*(1.15+.24*cos(atan2(y-.5,x-.5)*5))'),
 ('tiles','Плитка','Tiles','.7*frac(floor(x*12)*.618+floor(y*8)*.414)+.3*frac(12*x)'),
 ('wave','Прибой','Tide','.7*y+.15+.15*cos(16*x)'),
 ('bands','Сегменты','Segments','.5*frac(6*x)+.5*y'),
 ('cross','Перекрестие','Cross','2*min(abs(x-.5),abs(y-.5))')]
 for key,ru,en,mask in masks:
  for backward in (False,True):
   m='1-('+mask+')' if backward else mask
   join('mask-'+key+('-back' if backward else ''),ru+(' · обратно' if backward else ''),en+(' · reverse' if backward else ''),'masks06',
        recipe(('s0',m),alpha='clip((p*1.04-s0)*25,0,1)'))
 fx('glitch06','Срыв сигнала','Data glitch','lens06',('s0','floor(y*19)+floor(t*14)*2.2'),uv=('x+.095*sin(s0*15)*gt(sin(s0),.65)','y'),rgb='get(u+(1-C)*.008,v)')
 fx('neon06','Неоновая линия','Neon edges','lens06',rgb='base*.16+abs(get(x+.003,y)-get(x-.003,y))*(2+C)+abs(get(x,y+.005)-get(x,y-.005))*3')
 fx('smear06','Смаз движения','Motion smear','lens06',rgb='(base+get(x-.015,y)+get(x-.03,y)+get(x-.045,y))*.25')
 fx('flash06','Фотовспышка','Shutter flash','lens06',rgb='base+(255-base)*exp(-45*frac(t*1.5))')
 fx('beat06','Удар баса','Bass shake','lens06',('s0','exp(-8*frac(t*2))'),uv=('.5+(x-.5)*.9+.044*sin(90*t)*s0','.5+(y-.5)*.9+.03*cos(70*t)*s0'))
 fx('ripple06','Круги на воде','Water ripples','lens06',('s0','hypot(x-.5,y-.5)'),('s1','1+.048*sin(54*s0-5*t)'),uv=('.5+(x-.5)*s1','.5+(y-.5)*s1'))
 fx('mirror06','Зеркало','Mirror fold','lens06',uv=('abs(2*x-1)','y'))
 fx('pix06','Крупный пиксель','Pixel blocks','lens06',uv=('floor(48*x)/48','floor(27*y)/27'))
 fx('bend06','Волна','Sine bend','lens06',uv=('x+.04*sin(12*y+t*4)','y+.02*sin(8*x+t*6)'))
 fx('duo06','Двойной экран','Twin screen','lens06',uv=('frac(x*2)*.6+.2','y'))
 fx('mono06','Негатив','Film negative','lens06',rgb='255-base')
 fx('echo06','Двоение','Double vision','lens06',rgb='.55*base+.45*get(x+.09*sin(t),y+.03)')
 fx('solar06','Соляризация','Solarization','lens06',rgb='255-abs(2*base-255)')
 fx('prism06','Спектр','Spectral shift','lens06',rgb='get(x+(C-1)*.03*sin(t*4),y)')
 # Two-tone print stocks with four distinct tonal transfers per stock.
 for key,ru,en,lo,hi in [
 ('indigo','Индиго','Indigo',(13,8,48),(179,194,255)),('peach','Персик','Peach',(58,20,43),(255,202,136)),
 ('ice','Лёд','Ice',(9,30,46),(146,255,243)),('mint','Мята','Mint',(8,50,39),(216,253,182)),
 ('rose','Роза','Rose',(53,8,29),(255,159,191)),('amber','Карамель','Caramel',(28,16,8),(255,218,153)),
 ('silver','Серебро','Silver',(9,12,15),(234,235,237))]:
  def channel(v):return '('+'+'.join(f'{n}*eq(C,{i})' for i,n in enumerate(v))+')'
  for variant,r,e,curve in [('ink','тушь','Ink','s0'),('paper','бумага','Paper','sqrt(s0)'),('silk','шёлк','Silk','s0*s0'),('poster','плакат','Poster','floor(s0*5)/5')]:
   fx(key+'-'+variant,ru+' · '+r,en+' · '+e,'print06',('s0','clip((.213*red(x,y)+.715*green(x,y)+.072*blue(x,y))/255,0,1)'),('s1',curve),rgb=channel(lo)+'*(1-s1)+'+channel(hi)+'*s1')

 # Soft reveals, normalized to the clip dimensions and transition duration.
 for key,ru,en,mask,edge in [
  ('doors14','Створки','Sliding doors','abs(2*x-1)',.09),
  ('slats14','Вертикальные жалюзи','Vertical blinds','abs(2*frac(8*x)-1)',.18),
  ('shutter14','Диафрагма · ромб','Diamond shutter','abs(x-.5)+abs(y-.5)',.14)]:
  join(key,ru,en,'masks06',recipe(*smooth(f'(p*{1+edge}-({mask}))/{edge}'),alpha='s1'))
 flare='base+(255-base)*s0*(.92-.29*C)'
 beam=('s0','4*p*(1-p)*exp(-13*(x+.18*y-1.45*p+.13)**2)')
 join('leak14','Тёплая засветка','Warm light sweep','masks06',
      recipe(beam,alpha='p',rgb=flare),recipe(beam,rgb=flare))
 # Gentle zoom with a three-tap radial smear at the centre of the cut.
 def lens(angle,alpha):
  return recipe(('s0',angle),('s1','.038*4*p*(1-p)'),
    uv=('.5+(x-.5)*s0','.5+(y-.5)*s0'),alpha=alpha,
    rgb='base*.5+.25*(get(u+s1*(x-.5),v+s1*(y-.5))+get(u-s1*(x-.5),v-s1*(y-.5)))')
 join('glide14','Мягкий пролёт','Zoom glide','masks06',lens('.84+.16*p','p'),lens('1-.16*p','1'))
 fx('scan14','Строчная развёртка','Scan lines','lens06',
    ('s0','cos(2*PI*floor(y*h)/4)'),rgb='base*(.89+.11*s0)+5*exp(-180*(y-frac(t*.24))**2)')
 fx('breathe14','Дыхание объектива','Breathing lens','lens06',
    ('s0','.958+.042*cos(PI*1.25*t)'),uv=('.5+s0*(x-.5)','.5+s0*(y-.5)'))
 fx('sun14','Край плёнки','Film edge light','lens06',
    ('s0','(.6+.23*sin(1.7*t))*exp(-6*x-2*(y-.45-.25*sin(t))**2)'),rgb=flare)
 fx('halftone14','Печатный растр','Halftone dots','film',
    ('s0','(.2126*red(x,y)+.7152*green(x,y)+.0722*blue(x,y))/255'),
    ('s1','hypot(frac(x*68)-.5,frac(y*68*h/w)-.5)'),
    rgb='(13+8*C)+(228-15*C)*clip(13*(.69*sqrt(s0)-s1),0,1)')
 fx('split14','Холодные тени','Cool shadows','film',rgb='base*.95+(C-1)*(24-38*base/255)+6')
 fx('dusk14','Медовый закат','Honey dusk','film',rgb='base*(1.08-.095*C)+6+6*C-12*(x-.5)**2')
 fx('silver14','Серебро · контраст','Silver contrast','film',
    ('s0','(.26*red(x,y)+.66*green(x,y)+.08*blue(x,y))/255'),
    rgb='8+239*s0*(.72+.28*s0*(3-2*s0))+2*C')
