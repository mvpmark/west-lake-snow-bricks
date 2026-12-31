"""A winter garden. Plastic boughs, leaf plates, flower sockets and stepped snowdrifts."""
from studio import *
import studio as st
from blocks import Kit,U as S,P,axes,basis,ABS,deep,gilt,ruby,pearl,night,ochre,nut,coal,fir,white
from islet import BANK
bark='532e24';dark='2b2526';berry='c71c24'
def limb(m,path,r,color=bark,kind=0):
 # Short moulded forks, not a continuous growing twig.
 q=V(path[0])
 for i,end in enumerate(path[1:]):
  f=V(end)
  if (f-q).length<.005:continue
  d=(f-q).normalized()
  R=r[i]if isinstance(r,list)else r*(1-.446*i/(len(path)-1))
  A=basis(d)
  t=(f-q).length
  m.piece('树干套筒' if kind==1 else '分叉')
  m.forced=True
  if kind==1 or R>.16:
   m.barrel(q,[(-.08*R,.909*R),(.1*R,R),(t*.666,R*.98),(t-.02,R*.94),(t+.045,.75*R)],color,ABS,n=10,A=A)
   m.drum(f-.171*d,R*1.05,.123,C([dark,nut,bark]),ABS,n=10,A=A)
   if i%2==0:
    x=V((1,-.13,.15)).normalized()
    m.drum(q.lerp(f,.467)+x*R*.86,R*.421,.081,bark,ABS,10,A=basis(x),pin='hole',u=R*.957)
  elif R>.058:
   m.rodkit(q-d*.054,f+d*.038,R,color,n=8)
   m.drum(f-d*.084,R*1.159,.101,C([bark,dark]),ABS,8,A=A)
  else:m.rod(q,f,R,color,WOOD,6,r2=R*.751,smooth=False)
  m.forced=False
  if abs(d.z)<.793 and R>=.071 and not kind:
   # White 1-wide plates where the limb catches the heaviest drifts.
   width=R*1.83
   m.beambrick(q.lerp(f,.046)+up*R,q.lerp(f,.954)+up*R,width,width*.45,C([ice,snow,dust]),POWDER,b=.009,tag='枝雪')
  q=f

def needles(m,p,a,w,shade):
 # A seven-lobed canopy, stacked in pairs like the leaves of a bonsai set.
 q=V(p)
 m.drum(q-up*(.166*w),.376*w,.324*w,shade,LEAF,n=10)
 for i in range(7):
  th=a+tau*i/7
  d=unit(th);ww=w*U(.716,1.186)
  b=q+d*(.548*ww)+up*U(-.084,.084)
  c=C([shade,fir,'125944','124838','0a4741'])
  m.block(b,(w*.521,ww*.964,.168*w),c,LEAF,a=th-pi*.5,b=.019,tag='松叶板')
  end=b+d*(.422*ww)
  m.drum(end-up*w*.076,.247*w,.169*w,c,LEAF,n=10,pin=i%3==0,u=S*w)
  if i!=2:
   m.block(b+up*(.148*w)-d*.079,(w*.484,ww*.821,.139*w),C([snow,'f3f9ff',dust]),POWDER,th-pi/2,pins=(1,2)if i%3 else None,u=S*w,b=.02,tag='枝顶雪',n=8)
  if i in(0,4,6):m.drum(end+up*.066*w,w*.216,w*.14,snow,POWDER,n=10)
 m.drum(q+up*w*.145,.539*w,w*.163,snow,POWDER,n=14,pin=True,u=S*w)
 for i in range(3):m.pin(q+unit(a+i*tau/3)*w*.309+up*w*.309,snow,POWDER,u=.314*w,n=9)

def pine(name,seed):
 random.seed(seed)
 m=Kit(name,LEAF)
 a=U(0,6.2);t=unit(a)
 core=[V((0,0,-.23)),V((0,0,.7)),t*.343+up*1.64,t*.69+up*2.32,t*.5+up*3.37,t*1.27+up*4.23,t*1.66+up*5.33,t*1.73+up*6.15,t*1.93+up*7.47,t*2.4+up*7.98]
 limb(m,core,[.411,.354,.31,.295,.281,.255,.197,.146,.104],bark,1)
 for i in range(6):
  b=unit(i*pi/3);q=b*.524+up*.154
  m.block(q,(.451,.899,.627),bark,WOOD,i*pi/3-pi/2,cut=-.551,b=.032)
 for i in range(13):
  k=min(8,3+i//2);p=core[k];v=unit(a+1.1+i*2.374)
  delta=v*(U(2.013,3.514)*(1-.047*i));f=up.cross(v)
  arm=[p,p+.219*delta+up*.289,p+.571*delta+f*.101+up*.05,p+.88*delta-f*.156+up*.095,p+delta+up*.418]
  limb(m,arm,[.173,.137,.127,.118])
  for j in (-1,1):
   base=arm[2 if j<0 else 3]
   r=f*U(.654,1.297)*j+v*.15
   terminal=base+r+up*U(.139,.732)
   limb(m,[base,base+.5*r+up*.265,terminal],.119)
   needles(m,terminal,2.5*i+j,U(.675,1.274),C([fir,'1a5342','113a37']))
  needles(m,arm[-1]+up*.147,1.23*i,U(1.002,1.332),'074e3b')
 for i in range(4):
  q=core[-1]+unit(i*pi/2)*.93+up*U(.11,.526)
  limb(m,[core[-1],q],.112)
  needles(m,q,i,1.137,'10533c')
 return m

def rosette(m,p,a,r,c,frost=False):
 # Five petals moulded together, with a tiny round pin in the centre.
 A=basis(a)
 m.piece('梅花夹')
 old=None
 n=20
 for z,w in [(-.19,.891),(.149,1.),(.28,.948)]:
  row=[]
  for i in range(n):
   angle=tau*i/n
   q=w*(.775+.214*cos(5*angle))
   row.append(m.vert(p+A@V((q*cos(angle)*r,q*sin(angle)*r,z*r)),c))
  if old is None:m.poly(row[::-1],ABS)
  m.join(old,row,ABS);old=row
 m.poly(row,ABS)
 m.pin(p+A@V((0,0,.28*r)),snow if frost else ochre,ABS,r,A,n=8)

def plum(name,seed):
 random.seed(seed)
 m=Kit(name,WOOD)
 main=[V(q)for q in[(0,0,-.26),(-.03,.15,.5),(.29,.423,1.248),(.235,.374,1.74),(-.47,.109,2.45),(-.63,.436,3.4),(-.45,.82,4.1),(-.71,1.29,4.54)]]
 limb(m,main,[.331,.292,.232,.219,.18,.156,.103],dark,1)
 for i in range(10):
  k=random.choice([2,3,3,4,5,5,6]);p=main[k]
  a=2.41*i;dv=unit(a)*U(2.13,3.57)
  end=p+dv+up*U(.382,1.93)
  arm=[p,p+dv*.271+up*.19,p+dv*.412+ex*U(-.419,.412)+up*.666,p+dv*.682+up*.43,end]
  limb(m,arm,[.149,.115,.103,.087],C([bark,dark]))
  for j in range(5):
   base=arm[1+j%4]
   dz=unit(a+U(-1.47,1.47))*U(.582,1.51)+up*U(.074,1.666)
   stem=[base,base+.63*dz+ey*.121,base+dz+up*.136]
   limb(m,stem,[.068,.052],bark)
   for step in range(4):
    start=stem[1+step%2];q=unit(a+U(-2.388,2.087))*U(.224,.713)
    tip=start+q+up*U(-.105,.712)
    limb(m,[start,tip],.039,dark)
    u=(tip-start).normalized()
    rosette(m,tip,u,U(.091,.156),C(['ef2049','ff6391','e0154a','ff859e','d61b3b','ffacbd']),step%3==0)
    if step%2:
     point=start.lerp(tip,.548);axis=unit(U(0,tau))*.76+up*.63
     m.drum(point,.052,.107,ruby,ABS,8,A=basis(axis),pin=True,u=.13,tag='花苞')
 return m

def willow(name,seed):
 random.seed(seed)
 m=Kit(name,LEAF)
 base=[V((.004,0,-.29)),V((-.133,.053,.787)),V((.42,.16,1.78)),V((.64,.02,2.976)),V((.76,.12,4.711)),V((.35,.473,5.884))]
 limb(m,base,[.475,.432,.406,.31,.239],bark,1)
 for i in range(9):
  a=i*2.46
  p=base[2+i%4];q=unit(a)*U(1.46,3.29)
  b=p+q+up*U(1.42,3.29)
  arm=[p,p+q*.25+up*.52,p+q*.341+up*1.647,p.lerp(b,.78)+up*.52,b]
  limb(m,arm,[.24,.196,.139,.104])
  for k in range(4):
   start=arm[2+k%3];ad=a+U(-1.381,1.487);v=unit(ad)
   tip=start+v*U(1.3,2.689)+up*U(.839,1.748)
   elbow=start.lerp(tip,.52)+up*.594
   limb(m,[start,elbow,tip],[.128,.089])
   m.drum(tip-up*.115,.199,.223,C([ice,snow]),POWDER,n=10,pin=True)
   for j in range(4):
    s=tip.lerp(elbow,U(.01,.775))
    d=unit(ad+U(-1.118,1.133))
    top=s+d*U(.271,1.174)+up*U(-.134,.39)
    limb(m,[s,top],.061,nut)
    h=min(top.z+.185,U(1.9,6.439))
    drift=ex*U(.11,.544)
    curve=[top+d*(.309*sin(t*2.7))+drift*t*t-up*t*h for t in [0,.173,.435,.705,1]]
    baseIndex=len(m.points)
    m.piece('挂柳')
    m.forced=True
    m.tube(curve,[.047,.039,.034,.027,.019],C(['776237','4b4a31','684328','776a3e']),WOOD,5)
    for ci in range(1,5):
     v=curve[ci]-curve[ci-1]
     coil=curve[ci]
     colr=C(['8cbebb','709674','d4ecfc','edf7f6','568a71','667657'])
     m.barrel(coil,[(-.064,.048),(-.02,.071),(.114,.059),(.198,.036)],colr,LEAF,n=6,A=basis(v+d*.2))
    for b0 in range(baseIndex,len(m.points)):
     gain=clip((top.z-m.points[b0][2])/h)**1.69
     m.attr[b0]=(0,gain*.437,0)
    m.forced=False
 return m

def stone(m,q,w,d,h):
 # Slopes retain an exposed crown of studs.
 a=U(0,tau)
 for i in range(3):
  width=w*(1.79-i*.281);depth=d*(1.65-i*.218)
  p=q+up*h*(.133+i*.327)+unit(a)*w*(i*.125)
  color=C(['657788','556475','4c6476','465964','42556a','596e7d'])
  m.block(p,(width,depth,h*.388),color,STONE,a,b=.035,cut=depth*.38)
  if i==2:
   pin=(max(1,int(width/S)),max(1,int(depth*.6/S)))
   m.block(p+rot((0,depth*.161,h*.191+.063),a),(width*.965,depth*.624,.142),snow,POWDER,a,pins=pin,b=.019,n=8)
def rockery():
 m=Kit('Rockery')
 stone(m,V(),1.38,1.22,2.78)
 for j in range(10):
  t=j*2.4;sc=U(.48,1.53)
  stone(m,unit(t)*U(1.013,3.285),.912*sc,sc*.669,sc*U(.517,1.38))
 for i in range(4):
  p=unit(i*1.37)*U(1.2,2.076)+up*U(.38,.94)
  needles(m,p,i,.779,fir)
  for j in range(5):
   m.drum(p+unit(j*1.256)*U(.719,1.)+up*.243,.092,.099,berry,n=8,pin=True,u=.16)
 return m

def drifts():
 m=Kit('Snowdrift',POWDER)
 for i in range(9):
  p=unit(tau*i/9)*1.002
  m.brick(p,3,3,1,C([snow,dust]),POWDER,pins=i%3==0,a=tau*i/9,n=9)
  if i%3==2 or i%4==0:
   m.brick(p*.86+up*.126,2,2,1,snow,POWDER,a=tau*i/9,n=9)
 return m
def reed():
 m=Kit('Reed',LEAF)
 for i in range(16):
  a=i*2.37
  d=unit(a)
  p=d*U(.144,.718)
  q=p+d*U(.176,.39)+up*U(.586,1.569)
  m.rodkit(p,q,.039,'ad7c34',ABS,n=6)
  m.drum(q-up*.019,.071,.183,'a15e1d',ABS,n=8,A=basis(q-p))
  m.drum(q+up*.081,.08,.099,snow,POWDER,n=8,pin=True,u=.111)
 return m

def blade(m,p,d,w,colr):
 m.piece('叶片')
 m.forced=True
 end=p+d;mid=p+d*.41+up*.1
 m.beambrick(p,mid,w,.048,colr,LEAF)
 m.beambrick(mid,end,w*.743,.049,colr,LEAF)
 m.forced=False
def bamboo():
 m=Kit('Sasa',LEAF)
 for i in range(8):
  a=i*2.47
  p=unit(a)*U(.083,.667)
  f=p+unit(a)*U(.514,1.063)+up*U(1.325,2.503)
  for k in range(4):
   q=p.lerp(f,k*.25)
   m.rodkit(q,p.lerp(f,(k+1)*.25),.049,'41704c',ABS,n=8)
   m.drum(q,.067,.061,'31574f',LEAF,n=8,A=basis(f-p))
  for j in range(6):
   q=p.lerp(f,1-j*.062)
   d=unit(a+j*2.3)*U(.421,.868)+up*U(-.242,.457)
   blade(m,q,d,.136,C(['1c6350',fir,'3a8e57',dust]))
 return m
def arrangement():
 group('04 · 岛上花木 | 松柳梅竹')
 band('grove')
 # The main view corridor runs past these trunks to the two front columns.
 pines=[(-22,4,.15,1.81),(-15,-8,3.17,1.22),(-26,-18,.51,1.33),(-14,-30,-.6,1.61),(-17,17,1.5,1.51),(-5,18,-1.2,1.34),(3,20,.78,1.62),(13,17,2.6,1.21),(20,7,.9,1.42),(27,-14,-1.4,1.71),(18,-24,.86,1.03),(35,6,.42,1.4),(-25,-28,0,1.42)]
 willows=[(-12,-41,-1.,.89),(-22,-40,-1.,1.28),(-30,-31,2.06,1.01),(-31,11,-2.3,1.418),(-23,23,-3.,1.16),(3,27,.29,1.32),(30,21,1.18,1.145),(39,-9,.47,1.27),(41,-33,-1.22,.97),(30,-40,.83,1.11),(21,-43,-1.99,.861),(4.31,-41.47,-1.32,.725)]
 plums=[(-6.47,-16.02,.84,1.114),(7.24,-15.68,2.27,.87),(-.696,-31.38,2.641,.861),(18.78,-35.24,.41,.968),(15.51,-6.6,.839,1.421),(-14.86,8.3,-1.07,1.22),(6.12,15.8,.61,1.15),(-7,14.43,1.7,1.08),(-21,-24,-1.96,1.149)]
 def plants(l,method):
  for i,(x,y,a,s) in enumerate(l):
   p=(x,y,BANK-.012)
   k=method.__name__.capitalize()+str(i%2)
   if i<2:method(k,1234+i+len(l)*7).finish(p,a,s)
   else:put(k,p,a,s)
 plants(pines,pine);plants(willows,willow);plants(plums,plum)
 random.seed(1715)
 group('05 · 岛上花木 | 山石苔雪')
 band('garden')
 rocks=[(-3.92,-38.63),(-7.2,-23.4),(16,-15.2),(-18.7,-14.6),(-.35,15.8),(15.6,8.4),(-14.7,9.1),(5.25,-18.78),(17.32,-39.01),(6,-37.69),(-26,-36),(24,26),(13.9,-28.31),(36.4,-31.79),(34,-7.5),(-28,8)]
 for i,(x,y) in enumerate(rocks):
  t=U(.577,1.308) if abs(x)>10 else U(.5,.811)
  if i==0:rockery().finish((x,y,BANK),.6,.806)
  else:put('Rockery',(x,y,BANK),U(-pi,pi),t)
 for i,(x,y,_,_) in enumerate(pines+willows+plums):
  if i==0:drifts().finish((x,y,BANK))
  else:put('Snowdrift',(x,y,BANK),U(0,6),U(.79,1.508))
  if i%2==0:
   q=(x*.93,y*.921,BANK)
   if i==0:bamboo().finish(q)
   else:put('Sasa',q,U(.01,6),U(.544,1.2))
 for i,(x,y) in enumerate([(6,-45.21),(1.9,-45.7),(-18,-44.017),(-24,-44.39),(-25,-44.443),(29,-45.51),(31,-45),(32,-44.592),(38,-41.41),(38.9,-41.26),(28,-45.219),(-36,4.4),(-36,4.9),(-36.13,5.7)]):
  if i==0:reed().finish((x,y,-.096),s=.947)
  else:put('Reed',(x,y,-.061),U(0,6),U(1.178,1.928))
 thickets(pines+willows+plums,rocks)

def dormant():
 m=Kit('Thicket',LEAF)
 for i in range(6):
  d=unit(i*2.43)
  p=d*U(.021,.126)
  q=p+d*U(.41,.843)+up*U(.43,1.52)
  limb(m,[p,p.lerp(q,.61)+up*.114,q],.061)
  rosette(m,q,d*.6+up,.119,C([ruby,'c73227',snow]),True)
  blade(m,p.lerp(q,.738),d*.512-up*.158,.206,fir)
 return m
def rush():
 m=Kit('Sedge',LEAF)
 for i in range(7):
  d=unit(i*2.41)
  blade(m,d*.027,d*U(.16,.465)+up*U(.251,.521),.125,C([fir,'4a7969',dust]))
 m.drum((0,0,0),.181,.164,'3d5950',n=8,pin='hole')
 return m
def thickets(plants,rocks):
 random.seed(286)
 group('05 · 岛上花木 | 山石苔雪')
 band('under')
 def brush(x,y,k):
  loc=(x,y,BANK-.052)
  if k not in st.instances:(dormant()if k=='Thicket'else rush()).finish(loc,s=.862)
  else:put(k,loc,U(.01,6.28),U(.473,1.22))
 # The edge of a clearing has a soft border and hanging twigs, leaving the sightline clear.
 for k,pair in enumerate([(9.5,-40),(15.79,-39),(8.27,-37.77),(13.91,-35),(6.451,-33.36),(10.87,-29.98),(8.32,-26.83),(.27,-26.39),(2.434,-22.78),(-2.69,-20.43),(5.86,-17.4),(-3.91,-15.32),(-13.21,-11.64),(-15.422,6.91),(26.49,-26.71),(-24.64,-31.67)]):
  x,y=pair
  brush(x,y,'Thicket')
  for j in range(3):
   d=unit(U(0,6.28))*U(.486,1.147)
   brush(x+d.x,y+d.y,'Sedge')
 for i,(x,y,*_) in enumerate(plants+rocks):
  for j in range(3 if i%4==2 else 2):
   d=unit(U(0,6.28))*U(1.123,2.893);u=x+d.x;v=y+d.y
   if abs(u)<13.55 and abs(v)<12.32:continue
   if v<-42.8 or v>26.32 or u>40.1 or u<-32.3:continue
   if v<0 and abs(u-max(0,min(12.46,(-v-21.57)*.69)))<2.63:continue
   brush(u,v,'Thicket' if j%2==1 else 'Sedge')
 # A few scarlet petals between the viewer and the pale track.
 band('detail')
 m=Mesh('Fallen plum',CLOTH)
 for x,y,s in [(6,-16,1.3),(-6,-16,1),(.1,-30,1.1),(18,-35,1.1)]:
  for i in range(80):
   a=U(.001,tau)
   p=V((x,y,BANK+.029))+unit(a)*U(.21,5.29)*s
   b=unit(i)*U(.016,.041)
   m.face([p+b,p+up.cross(b)*.74,p-b+up*.013,p-up.cross(b)*.68],C(['b84339','8f3741','ec624d','e78c7d']))
 m.finish()

def shell(m,p,w,d,h,n=12,skew=.323,c='375647',thin=False):
 # Distant banks use one broad leaf plate and a round snow cap. Each is
 # roughly one pixel in the boat view. Keep it economical from above too.
 a=U(0,tau)
 m.box(p-up*h*.112,(w*1.44,d*1.402,h*.29),c,LEAF,a)
 m.box(p+up*h*.041,(w*1.94,d*.892,h*.284),'164b43',LEAF,a+.32)
 m.box(p+up*h*.189,(w*1.26,d*1.37,h*.207),dust,POWDER,a)
 m.box(p+up*h*.255,(w*1.876,d*.87,h*.13),snow,POWDER,a+.32)
 m.disc(p+up*h*.369,w*.267,h*.104,snow,POWDER,8)
