"""Five articulated toy figures. Waist hinge is at z=0 in the body frame.
Local -Y is forward. Hand weights follow the oar and cups in both players."""
from studio import *
from blocks import Kit,U as S,P,ABS,axes,basis,jade,gilt,ruby,oxide,pearl,deep,night,coal,ochre,nut,aqua,yellow,white,black
import studio as st
import vessel,faces
robe={
 'traveller':('eef4e9','9ecacc','efaa48','31495d','34798a'),
 'guest':('00736b','063850','f9cb62','441927','075668'),
 'friend':('bc311b','591c18','ffca64','321827','840d1c'),
 'ferryman':('1e5483','0b3556','d79031','642f19','0c3859'),
 'child':('737bb2','304575','f9bd4c','92262d','364773')
}

def uniform(m,role):
 # Tapered injection moulding with 45° parting chamfers.
 co,trim,metal,belt,dark=robe[role]
 m.piece('彩印躯干')
 m.forced=True
 prev=None
 for z,rx,ry in[(.093,.279,.153),(.109,.292,.162),(.143,.292,.162),(.533,.239,.162),(.592,.221,.162),(.61,.212,.155),(.621,.198,.149)]:
  b=.019
  row=[m.vert((x,y,z),co)for x,y in [(-rx+b,-ry),(rx-b,-ry),(rx,-ry+b),(rx,ry-b),(rx-b,ry),(-rx+b,ry),(-rx,ry-b),(-rx,-ry+b)]]
  if not prev:m.poly(row[::-1],ABS)
  m.join(prev,row,ABS);prev=row
 m.poly(row,ABS)
 m.drum((0,0,.619),.117,.116,faces.skin[faces.ROLES.index(role)],SKIN,n=24)
 def decal(hull,c,order=0):
  m.face([(x,-.16356-order*.00081,z)for x,z in hull],c,INK)
 def band(a,b,r,c,order=1):
  x,y=a;s,t=b;len0=hypot(t-y,s-x)
  u,v=-(t-y)/len0*r,(s-x)/len0*r
  decal([(x-u,y-v),(s-u,t-v),(s+u,t+v),(x+u,y+v)],c,order)
 def gem(x,z,r,c,k):
  decal([(x,z-r),(x+r,z),(x,z+r),(x-r,z)],c,k)
 # The same pair of folded lapels is always printed right over left.
 decal([(-.147,.592),(.133,.592),(.005,.371)],pearl)
 for i,((a,b),(x,y)) in enumerate([((-.142,.569),(.069,.327)),((.138,.576),(-.148,.232))]):
  for r,c,k in [(.051,dark,1),(.038,trim,2),(.007,metal,3)]:band((a,b),(x,y),r,c,k+3*i)
 # Continuous waistband front and back, clasp, dangling knotted cord.
 for z,y,c in [(.234,.085,belt),(.192,.012,metal),(.273,.009,metal)]:
  m.block((0,0,z),(.559,.349,y),c,ABS,b=.005)
 m.block((.034,-.186,.23),(.128,.037,.086),metal,BRONZE,b=.009)
 m.block((.034,-.206,.23),(.084,.011,.056),jade if role!='guest' else ruby,ABS,b=.005)
 m.drum((.034,-.211,.23),.019,.009,pearl,n=10,A=axes(0,pi/2))
 for s in [-1,1]:
  for i in range(4):
   x=(.092+i*.055)*s
   gem(x,.154,.019,metal,6);gem(x,.154,.01,trim,7)
  m.drum((s*.249,-.176,.232),.021,.009,metal,BRONZE,n=10,A=axes(0,pi/2))
  # A small auspicious cloud printed on either side of the crossed robe.
  colr=metal if role!='traveller' else 'a1bfb6'
  z=.366 if s==1 else .445
  x=s*.165
  for angle in range(0,360,60):
   a=radians(angle)
   gem(x+cos(a)*.033,z+sin(a)*.031,.016,colr,5)
  gem(x,z,.011,trim,5)
 m.forced=False

def feet(m,role,standing):
 co,trim,metal,belt,dark=robe[role]
 m.block((0,0,.057),(.571,.342,.111),dark,b=.018,tag='髋座')
 # Hips and feet are two hinged parts. Seated figures have their legs folded forward.
 for i in (-1,1):
  x=i*.14
  m.piece(('左' if i==1 else '右')+'腿');m.forced=True
  m.drum((x-.131,0,.014),.159,.263,dark,ABS,n=24,A=axes(0,0,pi/2),tag='髋铰')
  if standing:
   m.block((x,0,-.304),(.265,.301,.519),dark,b=.016)
   m.block((x,-.053,-.557),(.267,.408,.142),coal,b=.017)
   m.block((x,-.051,-.631),(.27,.406,.038),black,b=.006)
   m.block((x,.001,-.425),(.269,.309,.043),nut,b=.008)
   for z in (-.384,-.136):
    m.drum((x,.148,z),.094,.013,black,ABS,n=18,A=axes(0,-pi/2))
    m.drum((x,.16,z),.073,.005,night,n=16,A=axes(0,-pi/2))
  else:
   m.block((x,-.198,.013),(.264,.337,.278),dark,b=.017)
   m.block((x,-.374,.023),(.269,.132,.298),trim,b=.012)
   m.block((x,-.448,.018),(.263,.077,.291),dark,b=.012)
   m.block((x,-.399,.163),(.257,.153,.036),belt,b=.007)
   m.pin((x,-.401,.186),trim,u=.199,open=True)
   m.drum((x,-.477,.048),.088,.016,coal,n=16,A=axes(0,pi/2),pin='hole',u=.17)
  m.forced=False
  m.drum((i*.272,0,.016),.108,.023,belt,n=16,A=basis(i*ex),pin=True,u=.168)

def wrap(m,role,standing):
 # Keyed shoulder mantle and a fan of short rigid cape segments.
 straw=role=='ferryman'
 if not straw and role not in ('traveller','friend'):return
 main= 'a46222' if straw else 'd8e5e4' if role=='traveller' else 'dda470'
 trim= 'dfa043' if straw else 'fffbeb' if role=='traveller' else 'ffcf92'
 height=.79 if straw else .512
 count=19 if straw else 9
 for i in range(count):
  a=pi*i/(count-1)
  d=unit(a)
  top=V((d.x*.234,d.y*.199,.593))
  mid=V((d.x*.365,d.y*.243,.477))
  p=V((d.x*(.431 if straw else .398),d.y*.343,.598-height+(.117 if not straw else .219)*abs(cos(a))**4))
  m.piece('蓑衣片' if straw else '外氅');m.forced=True
  co=main if i%3 else trim
  m.beambrick(top,mid,.091 if straw else .185,.061,co,b=.009)
  m.beambrick(mid,p,.085 if straw else .18,.049,co,b=.009)
  if straw:
   m.rodkit(mid+d*.022,p+d*.021,.014,'77401c' if i%2 else 'b77521',ABS,6)
   m.rodkit(mid+d*.047,p+d*.041,.007,'e6a646',ABS,6)
  else:
   m.block(p,(.193,.079,.043),trim,a=a-pi/2,b=.012)
  m.forced=False
 m.piece('领圈')
 if straw:
  m.lathe([(.47,.361,.245),(.511,.374,.253),(.577,.327,.23),(.633,.159,.168)],main,ABS,n=20,smooth=False)
  m.tube([(-.217,-.166,.578),(-.085,-.197,.474),(0,-.199,.431),(.121,-.186,.519),(.211,-.165,.587)],.017,trim,CLOTH,8)
 else:
  m.lathe([(.501,.29,.201),(.537,.335,.217),(.589,.331,.194),(.626,.222,.159)],trim,ABS,n=24)
  for i in range(9):
   a=pi*(1+i/8)
   m.ovoid((.299*cos(a),.203*sin(a),.551),(.062,.057,.076),trim,ABS,n=10,k=5)
 m.drum((0,-.195,.478),.049,.043,gilt,BRONZE,n=16,A=axes(0,pi/2))
 m.drum((0,-.24,.478),.03,.015,jade,ABS,n=12,A=axes(0,pi/2))

def body(m,role,kneel=False):
 feet(m,role,role=='ferryman')
 uniform(m,role)
 wrap(m,role,role=='ferryman')
def clip_hand(m,center,axis,facing,col,scale=1,opening=70,socket=.043,tag='握夹'):
 # Rounded C section with an actual central hole. Shaft normal = axis,
 # thumb gap = facing. Eight strips give the two bevels on each lip.
 z=V(axis).normalized()
 d=V(facing);d-=z*d.dot(z)
 if d.length<.001:d=up.cross(z) if abs(z.z)<.9 else ex
 x=d.normalized();y=z.cross(x)
 center=V(center)
 m.piece(tag);old=None
 for i in range(25):
  a=radians(opening)/2+(tau-radians(opening))*i/24
  axis0=x*cos(a)+y*sin(a)
  rad=-.002 if i in (0,24) else 0
  row=[]
  for r,h in [(socket+.005,-.049),(.077+rad,-.049),(.087+rad,-.039),(.087+rad,.039),(.077+rad,.049),(socket+.005,.049),(socket,.043),(socket,-.043)]:
   row.append(m.vert(center+(r*axis0+h*z)*scale,col))
  if old is None:m.poly(row,SKIN)
  m.join(old,row,SKIN,True,True,True);old=row
 m.poly(old[::-1],SKIN)

def sleeve(m,role,s,end,grasp):
 co,trim,metal,belt,dark=robe[role]
 col=faces.skin[faces.ROLES.index(role)]
 anchor=V((s*.247,-.003,.489));hand=V(end)
 pole=V((s*.354,-.158,.261))
 if role=='ferryman':
  pole=(anchor+hand)*.5+V((s*.135,.015,-.079))
 if role=='child' and s>0:pole+=V((.023,-.136,.126))
 v=hand-pole
 if v.length<.194:pole-=v.normalized()*(.202-v.length)
 aim=(hand-pole).normalized()
 m.piece('铰接袖臂');m.forced=True
 m.ovoid(anchor,(.124,.126,.131),co,ABS,18,9)
 m.rodkit(anchor,pole,.114,co,ABS,18)
 m.ovoid(pole,(.113,.113,.113),co,ABS,16,8)
 m.rodkit(pole,hand-aim*.136,.109,co,ABS,18)
 start=hand-.182*aim
 for h,H,r,c in [(0,.031,.114,trim),(.029,.018,.115,metal),(.047,.026,.105,pearl)]:
  m.rodkit(start+aim*h,start+aim*(h+H),r,c,ABS,18)
 m.drum(anchor+ex*s*.102,.057,.027,trim,ABS,n=16,A=basis(s*ex))
 m.forced=False
 # Weight sleeves along the reach, rigid mounting at shoulder, pin locked
 # to the sweep or the cup even as contact is moved by the game.
 x=hand-anchor;off=m.off if m.off is not None else V((0,0,0))
 for i,v in enumerate(m.points):
  t=clip((V(v)-off-anchor).dot(x)/max(.022,x.length_squared))
  m.attr[i]=(0,0,ease(clip((t-.105)/.666)))
 n=len(m.points)
 man=role=='ferryman'
 if man:
  axis=rot(V(vessel.SHAFT)-V(vessel.TILR),-(pi-.776)).normalized()
 elif grasp:axis=up
 else:axis=(aim.cross(up)).normalized()
 line=(aim-axis*aim.dot(axis)).normalized()
 m.rodkit(hand-aim*.158,hand-line*.053,.047,col,SKIN,16,tag='手腕')
 clip_hand(m,hand,axis,line,col,scale=1.08 if man else .994,opening=74 if man else 87)
 for i in range(n,len(m.points)):m.attr[i]=(0,0,1)

def figure(role,p,a,mag=1,headAngle=0):
 p=V(p);man=role=='ferryman'
 r=.649 if man else 0.
 m=Kit('Mantle | '+role,ABS)
 m.local((0,0,r))
 body(m,role)
 m.finish(p,a,mag,track=role+'.robe')
 neck=V((0,-.012,r+.619))
 nsize=1.154 if role=='child' else 1.0
 faces.make(role,p+rot(neck,a)*mag,a,mag*nsize,headAngle)
 arms={
  'guest':[(.014,-.463,.435),(-.236,-.47,.487)],
  'friend':[(.144,-.452,.359),(-.282,-.414,.189)],
  'traveller':[(.119,-.481,.257),(-.123,-.474,.226)],
  'child':[(.069,-.598,.451),(-.224,-.376,.251)]
 }
 if man:arms[role]=[rot(V(q)-p,-a)/mag-up*r for q in (vessel.TILR,vessel.SHAFT)]
 for i,end in enumerate(arms[role]):
  m=Kit('Sleeve '+str(i)+' | '+role,ABS)
  m.local((0,0,r))
  grasp=man or role=='traveller' or role=='child' and i==0 or role=='guest' and i==1 or role=='friend' and i==0
  sleeve(m,role,1-2*i,end,grasp)
  m.finish(p,a,mag,track=role+'.arm'+str(i))
def aboard():
 group('07 · 芥舟 | 舟子与看雪客')
 band('passenger')
 figure('ferryman',vessel.MAN,pi-.776,1,.24)
 figure('traveller',vessel.SEAT,pi-.069,1.035,.27)
