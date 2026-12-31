"""Macro branch with five interlocking petals and a hollow, removable boss."""
from studio import *

# The eastern reach of Plum0, attached above the fork where the living limb bends.
centre=V((-4.235,-16.629,3.322))
eye=V((-4.47,-17.153,3.341))
across=V((.921,-.389,0))
face=V((-.389,-.921,0))
def coord(u,v=0,n=0):
 return centre+across*u+up*v+face*n

from blocks import Kit,ABS,bark,ruby,gilt,pearl,ochre,jade,basis,axes

def flower(m,p,axis,r,c,bud=False,frost=False):
 z=V(axis).normalized();A=basis(z)@axes(U(0,1.26))
 m.drum(p-z*r*.192,r*.39,r*.231,'852425',ABS,n=20,A=A,b=.0015)
 if bud:
  m.barrel(p,[(-.1*r,.372*r),(0,.494*r),(.38*r,.494*r),(.431*r,.398*r)],c,n=22,A=A)
  m.pin(p+z*r*.408,snow if frost else c,ABS,r*1.1,A,n=18,open=not frost)
  return
 # The petal silhouette is a moulded continuous five-leaf wreath.
 m.piece('梅花嵌件')
 prev=None
 for h,f in [(-.075,.904),(-.021,1),(.193,1),(.247,.972),(.266,.918)]:
  row=[]
  for i in range(70):
   a=tau*i/70
   radius=(.529+.471*(.5+.5*cos(5*a))**.364)*f
   row.append(m.vert(p+A@V((radius*cos(a),radius*sin(a),h+.147*radius*radius))*r,c))
  if not prev:m.poly(row[::-1],ABS)
  m.join(prev,row,ABS,True);prev=row
 inner=[]
 for i in range(70):
  angle=tau*i/70
  inner.append(m.vert(p+A@V((cos(angle)*.319,sin(angle)*.319,.218))*r,tint(c,.854)))
 m.join(prev,inner,ABS,True);m.poly(inner,ABS)
 m.drum(p+z*r*.197,r*.339,r*.233,ochre,ABS,n=26,A=A,b=.0015,tag='金色花托')
 m.pin(p+z*r*.429,pearl,ABS,u=r*.973,A=A,n=26,open=True)
 for j in range(5):
  d=A@unit(tau*j/5)
  q=p+z*r*.291+d*r*.521
  m.drum(q,r*.066,r*.063,'ffc653',BRONZE,n=12,A=A,b=.00065,tag='花蕊')
 if frost:
  d=A@unit(round(atan2((A.transposed()@up)[1],(A.transposed()@up)[0])*5/tau)*tau/5)
  m.drum(p+d*r*.756+z*r*.328,r*.227,r*.111,snow,POWDER,n=16,A=A,b=.0016,pin=True,u=r*.418,tag='雪点')
def sprig():
 random.seed(453)
 group('04 · 岛上花木 | 松柳梅竹')
 band('detail')
 wood=Kit('A living branch',WOOD)
 root=V((-6.47,-16.02,1.595))+rot((.235,.374,1.74),.84)*1.114
 line=[root,coord(-1.863,-.248,-.673),coord(-.986,-.14,-.316),coord(-.817,-.22,-.141),
       coord(-.481,-.061,-.067),coord(-.179,-.121,.018),coord(-.019,-.062,-.038),
       coord(.187,.005,-.089),coord(.34,.176,-.041),coord(.539,.224,-.102)]
 width=[.093,.074,.057,.038,.031,.019,.013,.011,.009]
 for j,(a,b)in enumerate(zip(line,line[1:])):
  r=width[j]
  wood.rodkit(a,b,r,bark,ABS,16,tag='梅枝')
  wood.drum(b-(b-a).normalized()*r,r*1.246,r*1.594,'56261c',ABS,n=16,A=basis(b-a),b=r*.116)
  if j%2:
   wood.beambrick(a.lerp(b,.107)+up*r,b.lerp(a,.201)+up*r,r*1.439,r*.632,snow,POWDER,b=r*.092,tag='枝雪')
 flowers=Kit('Cold plum',ABS)
 for i,(k,pt,r,c) in enumerate([
    (6,(0,0,0),.0453,'f05175'),(5,(-.089,.038,.027),.039,'ffa3a9'),(5,(-.148,-.036,.071),.029,'bd0f35'),
    (6,(.037,-.054,.016),.021,'bc0022'),(7,(.091,.022,-.048),.039,'df2343'),(7,(.134,.084,-.083),.043,'ff798b'),
    (4,(-.214,.079,-.048),.046,'ec384f'),(7,(.181,.018,-.031),.044,'ff6072'),(8,(.278,.209,-.061),.046,'ea3159'),
    (5,(-.261,-.236,.067),.049,'de003e'),(6,(-.034,.069,-.043),.026,'e1274f'),(4,(-.344,-.12,-.127),.071,'ff8f95')]):
  p=coord(*pt);tip=face+up*.176-across*.159 if i==0 else face*U(.49,.941)+up*U(.063,.543)+across*U(-.892,.693)
  n=tip.normalized()
  wood.rodkit(line[k],p-n*r*.061,r*.195,bark,ABS,n=10)
  flower(flowers,p,n,r,c,i in(2,3,8,10),i in(0,2,5,7,10))
 wood.finish()
 flowers.finish()
 mark('petalWarm',coord(-.134,.133,.19),(1.,.613,.41),.841,.131,name='枝上 · 雪光')
 mark('petalRim',coord(.077,.117,-.085),(.616,.831,1.),.447,.055,name='枝上 · 月光')
