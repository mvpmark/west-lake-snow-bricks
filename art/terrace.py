"""The last few human-scale metres between the sampled mountains and the towers.
The landings, flagstones and exposed rubble are an interpretation in the snow.
They do not describe surviving structures, and are grouped separately on purpose.
"""
from studio import *
from banks import relief,low,brush,pine

def hill(key,place,z,width,ruin=False):
 old=random.getstate()
 random.seed(1601+int(ruin))
 m=Mesh('Hillside '+key)
 e,n=place
 def grade(p):
  u,v=world(p.x,p.y)
  return relief(u+e,v+n)-z
 r=width
 run=5.8 if ruin else 4.22
 a0=cos(pi/8)
 palette=['6e6358','7d7469','5b5b56','6f6257','8a8478','695f56','797665']
 # Roughly octagonal, stepped outward in thin irregular bands. The last band
 # meets the hill mesh below the sub-sampled terrain even on the steeper side.
 previous=None
 count=144 if ruin else 104
 def oct_radius(theta,r):
  return a0*r/cos(theta%(pi/4)-pi/8)
 for row,(delta,t,amount) in enumerate([(-.623,.806,.17),(.346,.408,.14),(1.188,.211,.58),(1.998,.055,.758),
     (.664*run,-.04,.842),(.908*run,-.24,.74),(run+.291,-.496,.236),(run+2.,-1.886,0)]):
  ring=[]
  for k in range(count):
   a=tau*k/count
   resp=(.5*sin(11*a)+.4*cos(13*a)+.68*sin(3*a-.65))
   b=oct_radius(a,r)+delta+min(1.,row*.237)*(.514*resp+U(-.229,.216))
   point=unit(a)*b
   weight=ease((row-1.4)/4.38)
   h=t+weight*grade(point)
   h+=min(1,row*.268)*(U(-.056,.072)+.099*resp)
   if row<7:h=max(h,grade(point)+.12)
   base=blend(C(['465258','4d565f','5e5b52']),C([snow,dust,'b4c6cf','d0e0e3']),amount)
   ring.append(m.vert(point+up*h,tint(base,U(.923,1.014))))
  if previous:m.join(previous,ring,EARTH,True,flip=True)
  previous=ring
 # A face-to-face band of weathered blocks between the snow cap and hillside.
 # Each course is aligned to the eight actual faces of the plinth.
 staircases=[-pi/8,5*pi/8] if ruin else [3*pi/8,-3*pi/8]
 for j in range(8):
  a=(j+.5)*pi/4
  u=unit(a);v=up.cross(u)
  d=r*a0*1.041
  L=r*1.041*sin(pi/8)
  for y in range(4):
   num=round(2*L/1.263)+y%2
   for i in range(num):
    sc=2*L/num
    p=u*(d-.067+U(-.027,.028))+v*((i+.5)*sc-L)
    h=.859-.391*y
    m.box(p+up*(h-.185),(.391,sc-U(.022,.057),.368),tint(C(palette),U(.911,1.052)),STONE,a)
    if y==0:
     m.box(p+up*.896,(.537,sc-.033,.121),C([dust,snow,'adb9bc']),POWDER,a)
  # Inset walk of old flagstones, partially covered by snow. Missing stones
  # and a broken edge mark the fire-damaged southern site.
  for k in range(2 if ruin else 1):
   rr=(1.045*r*a0-.827-k*1.071)
   L=rr*tan(pi/8)
   num=round(2*L/(1.193+k*.316))
   for i in range(num):
    if U(0,1)<(.162 if ruin else .059):continue
    p=u*rr+v*((2*(i+.5)/num-1)*L)
    color=C(['b6c3c7','858786','9dabae','a9ada8','839299'])
    m.box(p+up*1.035,(1.05,2*L/num-.046,.094),color,STONE,a)
    if U(0,1)<.821:
     m.box(p+up*1.097,(1.03,2*L/num-.068,U(.054,.104)),C([dust,snow,'bccdd7']),POWDER,a)
 # Stairs are draped over the sampled slope, and are embedded for at least
 # two metres to hide the difference between bilinear and triangulated ground.
 flights=[]
 for angle in staircases:
  u=unit(angle);v=up.cross(u)
  begin=r*a0*1.021
  span=8.48 if ruin else 6.356
  end=grade(u*(begin+span))
  turns=round(span/.45)
  span2=U(1.58,1.84) if ruin else U(1.22,1.44)
  flights.append((u,v,begin,span,span2))
  for i in range(turns):
   f=(i+.5)/turns
   d=begin+f*span
   q=u*d
   # A level step for the first half metre, then two shallow sloping flights.
   t=(i/max(1,turns-1))
   t=min(1.,.04+t*.973)
   h=max(grade(q)+.091,1.122*(1-t)+end*t+.184+.177*sin(pi*f))
   body=U(.911,1.143)
   m.box(q+up*(h-2.64),(span/turns+.031,span2*1.969,5.023),tint(C(palette),body),STONE,angle)
   m.box(q+up*(h-.092),(span/turns+.043,span2*2.053,.171),C(['898983','74716b','9b8f7b']),STONE,angle)
   m.box(q+up*(h+.023),(span/turns-.05,span2*U(1.83,1.987),.087),C([snow,dust,'d5dfdf']),POWDER,angle)
   for side in (-1,1):
    a=q+v*span2*side
    if ruin and U(0,1)<.263:continue
    m.box(a+up*(h-.398),(span/turns-.026,.369,1.211),C(palette),STONE,angle)
    m.box(a+up*(h+.244),(span/turns-.022,.416,.086),dust,POWDER,angle)
    if i in (0,turns//2,turns-1) and (not ruin or U(0,1)<.34):
     m.box(a+up*(h+.381),(.42,.446,1.114),C(palette),STONE,angle)
     m.box(a+up*(h+.926),(.53,.522,.186),'626561',STONE,angle)
     m.lathe([(0,.32),(.116,.297),(.157,.13)],snow,POWDER,7,a+up*(h+1.014),angle)
 def near_walk(p):
  return any(-2.1<p.dot(u)-start<span+2. and abs(p.dot(v))<w+.682 for u,v,start,span,w in flights)
 # Sedimentary outcrops and the low skirt of the canopy. Leave the old
 # southern tower mostly exposed to distinguish the brick from the spire.
 def outcrop(p,r):
  for _ in range(4):
   q=p+unit(U(0,tau))*U(.12,1.1)*r
   w,h=U(.76,1.078)*r,U(.317,.928)*r
   m.lathe([(-4.41,w,w),(.26*h,w*1.14,w*.817),(.628*h,w*.987,w*.723),(.827*h,w*.854,w*.68,C(palette)),(.87*h,w*.826,w*.658,dust),(.975*h,w*.533,w*.416,snow),(h,.161*w,.216*w,snow)],C(['526168','5b666d','6a675d']),STONE,7,q,U(0,tau),smooth=False,f=.184)
 for _ in range(72 if ruin else 38):
  a=U(0,tau);distance=oct_radius(a,r)+U(1.04,run+3.43)
  q=unit(a)*distance
  if near_walk(q):continue
  h=max(grade(q),(.86-(distance-oct_radius(a,r))*.36) if distance-oct_radius(a,r)<3.2 else -15.)
  if U(0,1)<.671:
   outcrop(q+up*(h-.15),U(.57,1.782))
  else:
   low(m,q+up*(h-.188),U(.513,.981))
 for j in range(17 if ruin else 13):
  a=j*2.399+.24
  d=oct_radius(a,r)+U(3.166,8.61 if ruin else 5.136)
  q=unit(a)*d
  if near_walk(q):continue
  p=q+up*grade(q)
  # A few gnarled leafless trees survive close to the brick core.
  if j%4 in (1,3):brush(m,p,U(.823,1.064),False)
  else:pine(m,p,U(.595,.916),U(3.76,6.769))
 if ruin:
  # Loose bricks lie in patches, with clumps of dead grass gathered along
  # cracks where the stairs once met the wooden galleries.
  for j in range(43):
   a=U(0,tau)
   q=unit(a)*(oct_radius(a,r)-U(.28,5.016))
   if near_walk(q):continue
   for i in range(random.randint(2,16)):
    p=q+unit(U(0,tau))*U(.083,1.413)
    angle=U(0,pi)
    if p.length>oct_radius(atan2(p.y,p.x),r)-.224 or p.length<11.8:continue
    top=p+up*U(1.124,1.32)
    m.box(top,(U(.28,.692),U(.194,.392),.218),C(['6f5646','736358','6c574e','a58c72']),STONE,angle)
    if U(0,1)<.581:m.box(top+up*.134,(.371,.206,.076),dust,POWDER,angle)
   if U(0,1)<.539:
    for k in range(28):
     off=unit(U(0,tau))
     b=q+off*U(.045,.329)+up*1.106
     v=up.cross(off)*U(.021,.052)
     m.face([b-v,b+v,b+off*U(.142,.43)+up*U(.226,.994)],C(['534836','927858','8e8570']),LEAF)
 m.finish((*local(e,n),z))
 random.setstate(old)
