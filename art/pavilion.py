"""Qingxi tower. A modular system of round columns, pierced shutters,
stacked brackets, tooth rails, stamped tile lettering and translucent lights."""
from studio import *
from blocks import Kit,U as S,P,axes,basis,ABS,ruby,oxide,gilt,ochre,coal,pearl,deep,night,jade,aqua,white,nut,bark
import studio as st
from roof import tile_roof
FLOOR=2.43

def lantern(m,p,r=.25,tall=1,shade=0):
 p=V(p)
 def q(z):return p+up*(r*z*tall)
 light=1.75 if not shade else .76
 m.barrel(p,[(z*r*tall,w*r,c) for z,w,c in [(-.94,.682,'db2920'),(-.79,.934,'f84a15'),(-.6,1,'ff9029'),(-.34,1,'ffd76c'),(.34,1,'fff199'),(.565,1,'ffc747'),(.82,.944,'ff7018'),(.94,.678,'ce2018')]],'ff951e',WICK,16,e=light,tag='灯芯')
 for s in (-1,1):
  for z,d,b,c in [(.934,.72,.151,oxide),(.885,.79,.074,gilt),(.713,.99,.049,ruby),(.521,1.016,.03,'dc4218'),(.179,1.014,.025,'e35a17'),(1.072,.56,.147,gilt)]:
   m.drum(q(s*z-b*.5),d*r,r*b*tall,c,ABS if c!=gilt else BRONZE,n=16,b=.018*r,e=.176)
 for i in range(8):
  e=unit(tau*i/8+pi*.125)
  m.rodkit(e*r*.986+q(-.69),e*r*.986+q(.69),r*.039,ruby,ABS,n=6,e=.19)
 m.drum(q(1.144),r*.279,r*.235,deep,n=12,pin='hole',u=r*.66)
 m.rodkit(q(-1.42),q(-1.064),r*.079,oxide)
 m.drum(q(-1.453),r*.22,r*.141,gilt,BRONZE,n=12)
 m.barrel(q(-1.45),[(-r*.723,.176*r),(-r*.591,.176*r),(-.072*r,.108*r),(0,.108*r)],ruby,ABS,n=10,tag='灯穗')

def posts():
 m=Kit('JadeFoot')
 m.brick((0,0,0),2,2,1,'6e8294',STONE,pins=False)
 for z,r,b,c in [(.132,.313,.128,'9dacb5'),(.26,.275,.118,'ced3cd'),(.376,.231,.082,gilt)]:
  m.drum((0,0,z),r,b,c,BRONZE if c==gilt else STONE,20)
 for i in range(7):
  m.drum((0,0,.459+i*.384),.213,.381,ruby,n=24,b=.012,tag='朱漆圆柱')
 for z,h,r,c in [(.45,.026,.229,oxide),(2.947,.042,.22,gilt),(3.,.046,.241,jade),(3.113,.089,.236,gilt),(3.205,.177,.292,oxide)]:
  m.drum((0,0,z),r,h,c,BRONZE if c==gilt else ABS,22)
 return m

def bracket():
 m=Kit('Dougong')
 m.brick((0,-.106,-.167),1,2,1,jade,pins=False)
 m.brick((0,-.281,-.039),2,2,1,ruby,pins=False)
 for side in (-1,1):
  m.block((side*.268,-.261,.179),(.311,.803,.241),gilt,BRONZE,cut=.168,b=.021,tag='翘')
  m.brick((side*.326,-.463,.298),1,3,1,oxide,pins=False)
  m.brick((side*.326,-.536,.426),1,3,1,jade,pins=False)
  m.drum((side*.326,-1.014,.492),.066,.068,ochre,BRONZE,10,A=axes(0,pi/2))
  m.pin((side*.256,-.668,.164),ruby,ABS,A=axes(0,pi/2))
  m.brick((side*.468,-.571,.554),2,3,1,ruby)
 m.brick((0,-.446,.158),1,3,2,deep,pins=False)
 m.brick((0,-.581,.415),1,4,1,gilt,BRONZE,pins=False)
 m.block((0,-.66,.557),(.205,.996,.17),jade,b=.014)
 m.drum((0,-1.233,.476),.077,.067,gilt,BRONZE,10,A=axes(0,pi/2))
 for i in (-1,0,1):
  m.block((.229*i,-.299,-.161),(.122,.438,.122),gilt,BRONZE,A=axes(0,0,.78539),tag='斗眼')
 return m

def frieze():
 m=Kit('CloudPanel')
 m.block((0,0,0),(.985,.08,.282),deep)
 for s in (-1,1):
  m.block((0,-.052,.123*s),(.982,.035,.028),gilt,BRONZE)
  m.block((.263*s,-.059,0),(.282,.042,.066),jade)
  m.drum((s*.411,-.066,0),.068,.046,ochre,BRONZE,10,A=axes(0,pi/2))
  m.drum((s*.411,-.117,0),.044,.016,ruby,ABS,10,A=axes(0,pi/2))
 m.block((0,-.06,0),(.184,.083,.184),gilt,BRONZE,A=axes(0,0,.78539))
 m.drum((0,-.102,0),.072,.046,aqua,ABS,10,A=axes(0,pi/2))
 return m

def screen():
 m=Kit('Lattice')
 for s in (-1,1):
  m.block((.422*s,0,1.41),(.092,.139,2.819),oxide)
  m.pin((.422*s,0,2.819),gilt,BRONZE,u=.13)
 for z in (.083,.704,.809,2.629,2.726):
  m.block((0,0,z),(.78,.138,.091),nut)
 m.block((0,0,.393),(.764,.08,.57),'962215')
 m.block((0,-.052,.393),(.602,.077,.48),oxide)
 for i in range(3):
  m.drum(((i-1)*.178,-.09,.394),.059,.024,gilt,BRONZE,n=10,A=axes(0,pi/2))
 # Make the open centre a single pierced insert with a sequence of diamonds.
 m.piece('菱格窗芯');m.forced=True
 for i in (-1,1):
  for z in (.902,1.68,2.532):
   m.block((i*.204,0,z),(.388,.054,.039),nut)
  m.block((i*.276,0,1.716),(.034,.052,1.812),nut)
  for j in range(2):
   z=1.301+j*.807
   for k in [-1,1]:
    m.beambrick((0,0,z+k*.356),(.268*i,0,z),.042,.054,nut,b=.005)
    m.beambrick((0,0,z+k*.207),(.157*i,0,z),.037,.052,nut,b=.005)
   m.drum((0,-.024,z),.043,.021,gilt,BRONZE,n=10,A=axes(0,pi/2))
 m.forced=False
 return m

def floor():
 stone=Kit('Landing',STONE)
 stone.block((0,0,2.067),(13.57,11.032,.24),'576c81')
 for j in range(11):
  for i in range(7):
   edge=i in (0,6) or j in (0,10)
   x,y=(i-3)*6*S,(j-5)*3*S
   pins=([(k-2.5,(j>0)*2-1)for k in range(6)] if j in (0,10) and abs(i-3)>0 else [((i>0)*5-2.5,k-1)for k in range(3)] if i in (0,6) else None)
   stone.brick((x,y,FLOOR-.25),6,3,1,'8c9fa7',pins=False)
   stone.brick((x,y,FLOOR-P),6,3,1,C(['d7d3bd','dcd6c4','e9decb']) if not edge else '829aab',STONE,pins=pins)
 for k in [-1,1]:
  for j in range(3):
   z=FLOOR-.139*(j+1)
   for colm in (-1,1):
    p=V((1.029*colm,k*(5.457+j*.366),z-.14))
    stone.block(p,(2.049,.389,.28),'8b9ea9',tag='石阶')
    if j>0:
     stone.block(p+.144*up,(2.051,.365,.053),snow,POWDER,pins=[(colm*2.5,0),(colm*1.5,0)],tag='雪阶')
  for x in (-2.215,2.215):
   a=V((x,5.241*k,FLOOR+.13));b=V((x,6.61*k,FLOOR-.394))
   stone.beambrick(a,b,.31,.31,'748491')
   stone.beambrick(a+up*.19,b+up*.19,.30,.076,snow,POWDER,pins=(1,4))
 stone.finish()
def characters():
 chars=json.loads((R/'art/inscriptions.json').read_text())
 board=Kit('Tablet',LACQUER);writing=Kit('Couplet',BRONZE)
 def glyph(ch,x,y,z,s,k=1):
  for tri in chars[ch]:
   writing.face([(x+t*s,y,z+h*s*k) for t,h in tri],'f9c472',e=.23)
 # Paired verse in Zhang Dai's own account. Right column is read first.
 for i,line in [(1,'如月當空偶似微雲點河漢'),(-1,'在人為目且將秋水剪瞳神')]:
  x=i*2.04;y=-4.43
  board.block((x,y-.209,FLOOR+1.775),(.323,.078,2.85),'211919')
  for j in (-1,1):board.block((x+j*.151,y-.254,FLOOR+1.775),(.013,.018,2.844),gold,BRONZE)
  for j in (-1,1):board.block((x,y-.262,FLOOR+1.775+j*1.407),(.32,.017,.023),gold,BRONZE)
  for j,ch in enumerate(line):glyph(ch,x,y-.263,FLOOR+2.97-j*.237,.232)
 x=0;y=-4.795;z=FLOOR+3.097
 board.block((x,y,z),(2.28,.154,.818),'371e14')
 board.block((x,y-.089,z),(2.16,.043,.709),'0a2224')
 for j in (-1,1):
  board.block((x,y-.108,z+j*.374),(2.206,.031,.053),gold,BRONZE)
  board.block((x+j*1.083,y-.108,z),(.046,.031,.759),gold,BRONZE)
  for k in (-1,1):
   board.block((x+j*.977,y-.116,z+k*.29),(.156,.014,.018),gold,BRONZE)
   board.block((x+j*.921,y-.116,z+k*.234),(.02,.014,.12),gold,BRONZE)
 for j,ch in enumerate('清喜閣'):glyph(ch,x+.636-j*.638,y-.129,z,.626,1.025)
 board.finish(zone='house');writing.finish(zone='carving')

def house():
 group('02 · 清喜阁 | 两重飞檐')
 band('house')
 random.seed(1632)
 tile_roof('Main',7.4,6.056,6.64,1.34,6.45,.972,.44)
 tile_roof('High',5.89,4.48,9.19,2.63,2.65,1.056)
 group('02 · 清喜阁 | 柱梁与格扇')
 floor()
 timber=Kit('Rafters')
 lamps=Kit('RedLights',WICK)
 for x in [-5.738,-2.04,2.04,5.738]:
  for y in [-4.43,-1.55,1.55,4.43]:
   if abs(x)<4 and abs(y)<4:continue
   if 'JadeFoot' in st.instances:put('JadeFoot',(x,y,FLOOR))
   else:posts().finish((x,y,FLOOR))
 for s in range(4):
  a=s*pi/2
  W,D=(5.738,4.43) if not s%2 else (4.43,5.738)
  def p(x,y,z):return rot((x,y-D,z+FLOOR),a)
  for z,d,hh,c in [(3.617,.36,.237,oxide),(3.235,.28,.292,ruby),(3.01,.23,.106,nut),(3.53,.4,.067,gilt),(3.85,.42,.156,ruby)]:
   for j in range(6):
    dx=(W*2+.52)/6
    timber.block(p((j-2.5)*dx,0,z),(dx-.006,d,hh),c,BRONZE if c==gilt else ABS,a)
  for j in range(7):
   pos=p((j-3)*W/3,0,3.462)
   if 'Dougong' in st.instances:put('Dougong',pos,a,zone='carving')
   else:bracket().finish(pos,a,zone='carving')
  for j in range(10):
   pos=p((j-4.5)*W/5,-.195,3.232)
   if 'CloudPanel' in st.instances:put('CloudPanel',pos,a,(W*.2,1,1),zone='carving')
   else:frieze().finish(pos,a,(W*.2,1,1),zone='carving')
  if s==0:places=[(-5.04,.35),(5.04,-.35),(-4.17,-.03),(4.17,.03)]
  elif s==2:places=[(q*.96,.06)for q in [-5,-4,-3,3,4,5]]
  else:places=[(q*.98,.01)for q in [-3.7,-2.7,2.7,3.7]]
  for x,spin in places:
   pos=p(x,0,.03)
   if 'Lattice' in st.instances:put('Lattice',pos,a+spin,zone='carving')
   else:screen().finish(pos,a+spin,zone='carving')
  for i in (-1,1):
   for xpos,y,z,r,k in [(W-.59,-.781,2.575,.279,1.26)]+([(2.754,-.773,2.31,.302,1.294)] if s==0 else []):
    q=p(i*xpos,y,z)
    lantern(lamps,q,r,k)
    timber.rodkit(q+up*.363,q+up*(3.872-z),.032,oxide)
    mark('lamp',q,(1,.352,.097),96 if s==0 else 68,.395)
 tower=Kit('UpperFrame')
 for s in range(4):
  a=s*pi/2
  w,d=(4.069,3.105) if not s%2 else (3.105,4.069)
  def pt(x,y,z):return rot((x,y-d,z),a)
  for z,h,wd,c in [(8.04,.121,.368,jade),(8.21,.191,.264,oxide),(8.78,.135,.36,ruby),(8.86,.041,.395,gilt)]:
   for j in range(4):
    tower.block(pt((j-1.5)*(w*.5+.07),0,z),(w*.5+.066,wd,h),c,ABS,a)
  for i in range(16):
   x=(i-7.5)*w/8
   tower.block(pt(x,0,8.505),(w/8-.057,.113,.429),'ffc058',WICK,a,e=.69)
   tower.block(pt(x-w/16,0,8.514),(.073,.157,.79),nut,ABS,a)
   tower.block(pt(x,-.087,8.514),(.034,.054,.495),oxide,ABS,a)
   if i%4==0:put('Dougong',pt(x-w/16,-.183,8.739),a,.613,'carving')
  for t in [-1,1]:
   tower.block(pt(0,-.087,8.505+t*.102),(w*2,.055,.049),nut,ABS,a)
 tower.finish()
 for x in (-5.72,-2.04,2.04,5.72):
  timber.block((x,0,6.387),(.282,10.79,.314),nut)
 for i in range(10):
  z=6.45+i*.085;r=3.038-.207*i
  for j in range(8):
   a=j*pi/4
   timber.block(unit(a+pi/2)*r+up*z,(r*.842,.245,.097),[jade,oxide,gilt][i%3],ABS,a)
 timber.block((0,0,7.48),(9.77,7.87,.078),bark)
 lantern(lamps,(0,0,5.81),.382,1.37)
 timber.rodkit((0,0,6.253),(0,0,7.52),.047,nut)
 mark('lamp',(0,0,5.48),(1,.44,.154),209,.61)
 timber.finish();lamps.finish();characters()
