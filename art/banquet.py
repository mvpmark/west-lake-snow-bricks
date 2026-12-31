"""Jinling banquet. Mosaic carpet, beaded coals and rimmed rice-wine cups."""
from studio import *
from pavilion import FLOOR,lantern
from vessel import hoop,furnace
from travellers import figure,clip_hand,body
from blocks import Kit,U as S,axes,ABS,jade,deep,ruby,gilt,ochre,pearl,nut,bark,night,oxide,yellow,aqua
import studio as st
BASE=FLOOR+.026
FIRE=V((.064,.294,BASE+.016))
CUP=(.007,-.777,BASE+.126)
SEATS=[
 ('guest',(-.971,.199,BASE+.164),1.29,1.,-.512),
 ('friend',(.988,.168,BASE+.153),-1.281,1.061,.397),
 ('child',(.356,.991,BASE+.113),-.521,.779,-.156)]
def carpet():
 m=Kit('Jinling rugs',ABS)
 for i in range(12):
  for j in range(10):
   p=V(((i-5.5)*S,(j-4.5)*S,FLOOR+.0005))
   border=i in (0,11) or j in (0,9)
   corner=i in (0,11) and j in (0,9)
   c=(gilt if corner else (oxide if (i+j)%2 else ruby)) if border else ('a21e22' if (i+j)%2 else '961c1c')
   m.block(p+up*.015,(.316,.316,.034),c,ABS,b=.005,tag='毡纹砖')
   if border:
    if (i+j)%3==0 or corner:
     m.pin(p+up*.032,ochre if corner else c,u=.273)
    else:
     m.block(p+up*.033,(.139,.139,.013),gilt,BRONZE,A=axes(pi/4),b=.004)
     m.block(p+up*.042,(.082,.082,.012),deep,ABS,A=axes(pi/4),b=.003)
 # Gold inset as if pad-printed on the adjoining tile edges.
 for i in range(4):
  a=i*pi/2
  w,d=(1.589,1.27)if i%2==0 else(1.27,1.589)
  for delta,b in [(.026,.024),(.088,.016)]:
   m.block(rot((0,d-delta,FLOOR+.033),a),(w*2-2*delta,b,.004),gilt,BRONZE,a)
 m.finish()

def cushion(m,point,angle,scale):
 m.local(point,angle,scale)
 m.block((0,0,.009),(.791,.58,.033),deep,b=.006,tag='坐垫')
 for side in (-1,1):
  m.block((.356*side,0,.02),(.049,.54,.018),gilt,BRONZE,b=.003)
  m.pin((.324*side,.181,.024),jade,u=.153)
def cup(m):
 # Thin blue line below a hand-gilded lip, cloud medallions on six panels.
 glaze='fbf1d9';blue='375267'
 m.lathe([(0,.037),(.006,.039),(.014,.037),(.018,.052),(.031,.071),(.052,.083),(.076,.088),(.081,.09),(.082,.087),(.077,.084),(.051,.08),(.029,.061),(.021,.039),(.02,.014)],glaze,CELADON,n=32)
 for h,r,c in [(.009,.039,blue),(.025,.0641,blue),(.064,.086,blue),(.071,.0875,blue),(.081,.09,'c98940')]:
  hoop(m,(0,0,h),r,.00145,c,n=28,mt=CELADON)
 for i in range(9):
  v=unit(i*tau/9)
  w=up.cross(v)
  points=[]
  for j in range(12):
   k=tau*j/11;r=.014-.0081*j/12
   h=.047+r*cos(k)
   p=v*(.0825+.41*(h-.047))+w*(r*sin(k))+up*h
   points.append(p)
  m.tube(points,.0014,blue,CELADON,n=4,cap=False)


def kettle():
 m=Kit('Stove',BRONZE)
 # Low heat stand and inset fire.
 p=FIRE
 m.disc((0,0,.0),.342,.027,'44241a',WOOD,n=12)
 furnace(m,.244,True)
 for i in range(4):
  d=unit(pi*i/2)
  m.rod(d*.216+up*.202,d*.17+up*.324,.021,'583925',BRONZE,8)
  m.rod(d*.17+up*.324,d*.088+up*.324,.021,'583925',BRONZE,8)
 m.finish(p,.21)
 m=Kit('Wine kettle',BRONZE)
 m.lathe([(0,.126),(.019,.149),(.09,.169),(.152,.159),(.192,.134),(.211,.095),(.217,.101),(.229,.097),(.23,.067)],'87482f',BRONZE,28)
 for z,r,colr in [(.018,.15,brass),(.073,.169,'c08045'),(.139,.165,'b26633'),(.214,.102,gold)]:
  hoop(m,(0,0,z),r,.005,colr,n=24)
 m.lathe([(.228,.104),(.245,.093),(.26,.067),(.267,.021)],'b97939',BRONZE,n=22)
 m.drum((0,0,.26),.049,.038,gilt,BRONZE,16,pin='hole',u=.133)
 for j in range(19):
  t=tau*j/19;d=unit(t)
  q=d*.166+up*.107
  w=up.cross(d)
  m.face([q+d*.002-up*.018,q+w*.018+d*.002,q+up*.018+d*.002,q-w*.018+d*.002],'bc7a47',BRONZE)
 m.tube([(-.124,0,.106),(-.192,0,.131),(-.206,0,.197),(-.253,0,.251),(-.293,0,.257)],[.049,.047,.03,.026,.03],brass,BRONZE,14)
 m.rod((-.293,0,.259),(-.295,0,.259),.022,onyx,INK,n=12)
 for s in (-1,1):
  m.ovoid((0,s*.156,.157),(.036,.027,.037),'734437',BRONZE,9,5)
  m.tube([(0,s*.162,.161),(0,s*.19,.226),(0,s*.181,.329),(0,s*.151,.381),(0,s*.087,.413),(0,0,.411)],.014,'65432c',BRONZE,8)
 m.rodkit((0,.087,.412),(0,-.087,.412),.036,nut,ABS,16)
 m.finish(p+up*.339,.54,track='teapot')
 mark('wineHeat',p+V((-.325,-.087,.358)),(1,.28,.052),12,.169)
 mark('wineHeat',p+V((.296,.043,.386)),(1,.291,.055),11,.163)
 mark('wineGlow',p+V((-.021,-.217,.872)),(1,.507,.15),16,.235)

def service():
 m=Kit('Offerings')
 for x,y,a in [(0,-.739,0),(-.351,-.205,.122),(.467,-.144,-.34)]:
  m.local((x,y,BASE+.011),a)
  m.block((0,0,.044),(.393,.324,.089),nut,tag='小案')
  m.block((0,0,.087),(.437,.369,.031),gilt,BRONZE)
  m.block((0,0,.104),(.409,.343,.026),oxide,ABS,b=.007)
  for k in (-1,1):
   for s in (-1,1):
    m.pin((.159*s,.129*k,.118),ruby,u=.092)
 jar=Kit('Porcelain ewer',CELADON)
 jar.barrel((0,0,0),[(0,.065),(.021,.08),(.102,.079),(.136,.047),(.193,.031),(.213,.03),(.219,.042),(.235,.042),(.238,.029),(.205,.024)],'e6fff4',n=28,tag='酒壶')
 jar.drum((0,0,.178),.044,.021,jade,n=20)
 jar.drum((0,0,.018),.081,.012,deep,n=24)
 jar.drum((0,0,.094),.081,.008,jade,n=24)
 jar.drum((0,0,.213),.024,.004,'6e341c',n=18)
 for i in range(8):
  d=unit(i*tau/8);v=up.cross(d)
  jar.face([d*.081+up*.033,d*.08+v*.018+up*.059,d*.081+up*.086,d*.08-v*.018+up*.059],jade)
 jar.finish((-.351,-.205,BASE+.128),track='ewer')
 m.local((.467,-.144,BASE+.127))
 m.barrel((0,0,0),[(.001,.082),(.014,.149),(.043,.151),(.051,.144),(.051,.134),(.025,.118)],'d1eee9',CELADON,24,tag='果盘')
 for i in range(7):
  p=unit(i*tau/6)*(.084 if i<6 else 0)+up*.022
  m.drum(p,.041,.037,C(['d16b23','e29b34','ba351f']),ABS,14,pin=True,u=.076,tag='干果')
 for role,p,a,k,_ in SEATS:cushion(m,(p[0],p[1],BASE),a,k)
 m.finish()
 m=Kit('White cup',CELADON)
 m.piece('青花盏')
 cup(m)
 m.finish(CUP,track='bai')
 surface=Mesh('Amber wine',BRONZE)
 surface.disc((0,0,0),.082,.0004,'b2692d',BRONZE,n=60,e=.294)
 hoop(surface,(0,0,.0006),.080,.00087,'ffd376',n=63,mt=BRONZE,e=.524)
 for i in range(13):
  d=unit(i*.175+.7)
  surface.ovoid(d*U(.071,.077)+up*.00036,(.0013,.0016,.0013),'ffc862',BRONZE,7,5,e=.833)
 surface.finish(V(CUP)+up*.063,track='wine')
 stream=Mesh('First drops',CELADON)
 for r,tint,c,k in [(.0048,'ffc566',.584,13),(.0021,'fff4c5',.826,7)]:
  stream.tube([V((-.044*(i/15)**2.14+(0 if k==13 else .0034),.00032*sin(i),i/15))for i in range(16)],
    [r*(.714+.421*i/15)for i in range(16)],tint,CELADON,n=k,e=c)
 hidden=stream.finish(V(CUP)+up*.045,s=(1,1,.209),track='pour');hidden.hide_render=True;hidden.hide_set(True)
 ripple=Mesh('Rippling wine',CELADON)
 for r in [.025,.051]:
  hoop(ripple,(0,0,.001),r,.000841,'ffde95',n=42,mt=CELADON,e=.647)
 hidden=ripple.finish(V(CUP)+up*.045,track='ripples');hidden.hide_render=True;hidden.hide_set(True)
 for i,(role,p,a,k,_) in enumerate(SEATS[:2]):
  v=(-.131,-.476,.469) if i==0 else (.045,-.485,.343)
  put(m.name,V(p)+rot(v,a)*k,a,track=role+'.bai')
  put('Amber wine',V(p)+rot(v,a)*k+up*.063,a,track=role+'.wine')

def meet():
 random.seed(1644)
 group('08 · 亭中 | 毡席酒炉')
 band('wine')
 carpet()
 kettle()
 service()
 group('09 · 亭中 | 两客一童')
 band('guests')
 for role,p,a,k,t in SEATS:figure(role,p,a,k,t)
 bear_cup()
 drinking_pose()

def bear_cup():
 m=Kit('Hands at the cup',SKIN)
 for s in (-1,1):
  wrist=V((.139*s,-.124,-.029))
  aim=V((.026*s,.837,.283)).normalized()
  m.rodkit(wrist-.087*aim,wrist+aim*.109,.046,yellow,SKIN,n=16)
  clip_hand(m,(.129*s,-.022,.018),up,(-s,.18,0),yellow,.861,opening=105,socket=.048)
 o=m.finish(CUP,track='hands');o.hide_render=True;o.hide_set(True)

def drinking_pose():
 def reserve(o):o.hide_render=True;o.hide_set(True)
 m=Kit('Kneeling | traveller')
 body(m,'traveller',True)
 reserve(m.finish((0,-1.33,2.574),pi,1.035,track='drinker.seated'))
 for upper in (True,False):
  label='upper' if upper else 'cuff'
  m=Kit('Offering | '+label)
  if upper:
   m.barrel((0,0,0),[(-.34,.059),(-.288,.088),(-.19,.111),(0,.122),(.91,.114),(1.15,.109),(1.229,.091),(1.31,.041)],'edf3ed',ABS,20,tag='肩臂')
  else:
   m.barrel((0,0,0),[(-.224,.088),(-.14,.109),(.725,.113),(.77,.106)],'eff6ef',ABS,20,tag='前臂')
   m.drum((0,0,.714),.117,.143,jade,ABS,20)
   m.drum((0,0,.811),.118,.044,gilt,BRONZE,20)
   m.drum((0,0,.857),.107,.105,pearl,ABS,20)
   m.drum((0,0,.924),.066,.079,yellow,SKIN,20)
  o=m.finish((.27,-1.,2.747),s=(1,1,.31),track='drinker.'+label+'0')
  reserve(o)
  reserve(put(o,(-.27,-1.,2.747),s=(1,1,.31),track='drinker.'+label+'1'))
