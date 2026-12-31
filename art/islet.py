"""Map-registered island, pier, path and stone terrace."""
from studio import *
import studio as st
from pavilion import lantern
from blocks import Kit,U as S,P,axes,basis,ABS,ochre,nut,bark,deep,jade,ruby,gilt,night,aqua,oxide
BANK=1.607
TERRACE=1.946
# The recess on the lake's southern shore. The pier and stairs are reconstructed.
DOCK=(12.45,-49.2)
stroll=[(12.45,-49.1,.65),(12.45,-45.3,.65),(12.45,-42.65,1.65),(12.43,-40.68,1.65),(11.2,-36.15,1.65),(8.15,-31.12,1.65),(5.58,-27.88,1.65),(2.43,-25.06,1.65),(.78,-21.95,1.65),(0,-16.42,1.65),(0,-13.25,1.65),(0,-12.07,TERRACE),(0,-6.53,TERRACE),(0,-5.18,2.43),(0,-2.82,2.43)]
def island():
 group('03 · 湖心洲 | 石驳岸与栈埠')
 band('site')
 m=Mesh('Isle',STONE)
 ring=[V((*local(x,y),0))for x,y in lake['island']['outline'][:-1]]
 if sum(p.x*q.y-p.y*q.x for p,q in zip(ring,ring[1:]+[ring[0]]))<0:ring.reverse()
 m.planar([v+up*BANK for v in ring],snow,POWDER)
 top=[m.vert(p+up*(BANK-.019),'85847d')for p in ring]
 base=[m.vert(p-up*.8,'243642')for p in ring]
 m.join(base,top)
 m.finish()
 fields(ring)
 quay=Kit('Quay',STONE)
 stones=Kit('QuayFacing',STONE)
 for p,q in zip(ring,ring[1:]+[ring[0]]):
  vector=q-p;L=vector.length;direction=vector.normalized()
  out=direction.cross(up)
  a=atan2(direction.y,direction.x)
  recess=7<=p.x<=18.6 and 7<=q.x<=18.6 and (p.y+q.y)/2<-42.5 and L>7
  if recess:continue
  n=ceil(L/1.86)
  for i in range(n):
   center=p+direction*(L*(i+.5)/n)
   quay.block(center+up*1.461,(L/n-.018,.735,.307),C(['718197','8396a2','71899a','536779']),STONE,a)
   quay.block(center+up*1.676,(L/n-.009,.696,.12),C([snow,dust,'ebf7ff']),POWDER,a,pins=(max(1,int(L/n/S)),1)if i%3 else None,n=10)
  for j in range(4):
   n=ceil(L/U(1.04,1.87))
   for t in range(n):
    center=mix(p,q,(t+.5)/n)+out*U(.019,.132)+up*(1.12-.317*j)
    stones.block(center,(L/n-.013,.368,.312),tint(C(['61798b','8393a2','778c99','7890a3','586d79']),.99-j*.074),STONE,a,b=.017)
  if L>3:
   for i in range(ceil(L/1.49)):
    pos=mix(p,q,U(.03,.97))+out*U(.19,.61)+up*U(-.22,.16)
    w=U(.21,.5)
    quay.block(pos,(w*1.8,w*1.28,w*1.46),'364857',STONE,a,b=.033,cut=w*.53)
    if pos.z>-.09:quay.block(pos+up*w*.821,(w*1.724,w*.756,w*.294),snow,POWDER,a,pins=(1,1)if w>.36 else None)
 quay.finish()
 stones.finish(zone='near')
 # Open hand-hewn landing, 1.9 metres clear, followed by stone stair.
 d=Kit('Mooring',WOOD)
 for x in (-1.57,1.57):
  d.block((12.45+x,-46.63,.457),(.305,7.85,.23),bark)
  for y in [-43.15,-46.85,-50.3]:
   for i in range(5):d.drum((12.45+x,y,-.87+i*.384),.168,.382,nut,ABS,n=16)
   d.drum((12.45+x,y,.82),.181,.081,gilt,BRONZE,n=16)
   d.drum((12.45+x,y,1.054),.17,.101,snow,POWDER,n=16,pin=True)
 for j in range(23):
  y=-50.5+.305*j
  d.block((12.45,y,.599),(3.62,.302,.11),C(['7e4329','954c28','a75323','93421d']),pins=[(k,0)for k in [-3,3]])
  for sign in (-1,1):
   count=C([1,1,1,2,2]);d.block((12.45+sign*(1.798-count*.16),y,.705),(.309*count,.302,.104),snow,POWDER,pins=(count,1)if j%3 else None)
 for i in range(9):
  r=.251-.015*i
  d.tube([(13.5+r*cos(t*tau/21),-48.92+r*.817*sin(t*tau/21),.686+i*.009)for t in range(22)],.021,'b6946b',WOOD,n=5)
 for i in range(6):
  h=.66+(i+1)*.166
  d.block((12.45,-45.04+i*.446,h-.356),(3.39,.473,.702),'778da1',STONE)
  d.block((12.45,-45.04+i*.446,h+.022),(3.34,.429,.063),snow,POWDER,pins=[(v,0)for v in [-4.5,-3.5,3.5,4.5]])
 for x in [-1.75,1.75]:
  d.beam((12.45+x,-45.31,.84),(12.45+x,-42.52,1.851),.279,.39,'737679',STONE)
  d.beam((12.45+x,-45.31,1.077),(12.45+x,-42.52,2.086),.265,.085,snow,POWDER)
 d.finish()
 path=Kit('Footpath',STONE)
 random.seed(304)
 total=0;stride=[.1,.23,.266]
 tracks=Mesh('Old tracks',POWDER)
 def across(v):
  return V((v.y,-v.x,0)).normalized()
 chain=[V(p) for p in stroll[2:11]]
 def miter(k):
  n=across(chain[k+1]-chain[k]);l=across(chain[k]-chain[k-1])
  d=(n+l).normalized()
  return d/max(.8,n.dot(d))
 for i,(a,b) in enumerate(zip(chain,chain[1:])):
  vec=b-a;L=vec.length;n=max(1,round(L/.723));u=across(vec);along=vec.normalized()
  for j in range(n):
   f=mix(a,b,(j+.5)/n)
   ang=atan2(vec.y,vec.x)-pi/2
   v0=miter(i) if j==0 and i else u
   v1=miter(i+1) if j==n-1 and i+2<len(chain) else u
   v=a+vec*(j/n);w=a+vec*((j+1)/n)
   def section(l,r,z,h,c,mat,gap=.006,pegs=False):
    # Bisect each turn. The two adjoining runs terminate in the same
    # cross-section instead of leaving triangular openings in the snow.
    path.piece('斜接砖')
    old=None
    for dz,g,t in [(0,0,.79),(h-.008,0,.96),(h,.009,1)]:
     d=up*(dz+z);e=along*(gap+g)
     R=[v+v0*(l+g)+d+e,v+v0*(r-g)+d+e,w+v1*(r-g)+d-e,w+v1*(l+g)+d-e]
     row=[path.vert(p,tint(c,t))for p in R]
     if not old:path.poly(row[::-1],mat)
     path.join(old,row,mat);old=row
    path.poly(old,mat)
    if pegs:
     p,q=(R[0]+R[1])*.5,(R[2]+R[3])*.5
     count=1 if (q-p).length<.477 else 2
     for k in range(count):path.pin(p.lerp(q,(k+.5)/count),c,mat,n=12)
   section(-1.373,1.373,-.108,.109,'7d93a7',STONE,gap=.001)
   section(-1.047,1.047,.0007,.0354,C(['d6e4ed','e8f3fa','e2eaed']),POWDER)
   for side in (-1,1):
    section(1.219*side-.191,1.219*side+.191,.0005,.146,C([dust,snow]),POWDER,pegs=True)
  # Half-filled prints in three meandering trails, a first hint of company.
  for k in range(3):
   while stride[k]<total+L:
    t=(stride[k]-total)/L;ang=atan2(vec.y,vec.x)-pi/2
    drift=sin(stride[k]*.68+.13*k)*.113
    sign=-1 if int(stride[k]/.554)%2 else 1
    off=(k-1)*.441+drift+sign*.078
    p=mix(a,b,t)+unit(ang)*off+up*.0362
    stride[k]+=U(.467,.591)
    if U(0,1)>.818:continue
    if not .143<t<.917 and U(0,1)<.39:continue
    ang-=sign*.146
    tracks.local(p,ang,U(.746,.842)if k==1 else U(.972,1.065))
    s=U(.89,.994);mask=tint('c3d6df',s)
    # A toy foot makes a rectangular mark with two round imprints.
    for z,h,w,d,shade in [(.001,.006,.177,.296,dust),(.004,.004,.157,.262,mask),(.006,.002,.128,.238,tint(mask,.914))]:
     tracks.box((0,0,z),(w,d,h),shade,POWDER)
    for y in [-.061,.061]:
     tracks.disc((0,y,.0085),.048,.002,tint(mask,.788),POWDER,n=12)
     tracks.disc((0,y,.01),.035,.002,tint(mask,.925),POWDER,n=12)
  total+=L
 path.finish()
 tracks.finish(zone='detail')
 terrace()
 standing_lights()

def terrace():
 group('03 · 湖心洲 | 石驳岸与栈埠')
 m=Kit('Terrace')
 m.box((0,0,1.743),(27.17,24.61,.33),'918577',STONE)
 for a in range(11):
  for b in range(12):
   x=(a-5)*2.464;y=(b-5.5)*2.047
   pins=([(k-3,2.46*(1 if y>0 else -1))for k in range(7)] if b in(0,11)and a!=5 else [(3.126*(1 if x>0 else -1),j-2.5) for j in range(6)]if a in (0,10)else None)
   m.block((x,y,1.892),(2.454,2.038,.105),C(['ecf5fa','e3f3f7','e8f1f9']),POWDER,pins=pins,n=10)
   if not pins and a not in [4,5,6] and ((b+a)%5==0 or b in(0,11)):
    m.brick((x,y,1.944),3,2,1,snow,POWDER,n=10)
 for j in (-1,1):
  for i in range(2):
   h=TERRACE-.146*(i+1)
   m.box((0,j*(12.481+i*.368),h-.144),(4.19,.494,.293),'949593')
   m.block((0,j*(12.481+i*.368),h+.034),(4.18,.399,.069),snow,POWDER,pins=[(x,0)for x in (-5,-4,4,5)])
  for i in range(8):
   m.block((0,j*(5.697+i*.83),TERRACE+.012),(3.613,.811,.041),C(['ccd9e0','c4d3dc','b2c9d8']),POWDER,pins=[(x,y)for x in (-5,5)for y in(-.59,.59)])
 m.finish()
 h=Kit('Baluster')
 for z,w in [(0,.351),(.09,.296),(.823,.313),(.914,.266)]:
  h.block((0,0,z+.048),(w,w,.106),'899fac',STONE)
 h.box((0,0,.501),(.213,.213,.857),'b0ada2',STONE)
 h.lathe([(.963,.136),(1.036,.077),(1.09,.148),(1.164,.107),(1.262,.018)],'a5a49b',STONE,n=8)
 h.drum((0,0,1.098),.169,.173,snow,POWDER,n=12,pin=True)
 rails=Kit('PiercedRail')
 for z,h1,w,c in [(.115,.207,.178,'969891'),(.754,.118,.121,'b1ab9a'),(.854,.086,.124,snow)]:
  rails.block((0,0,z),(.995,w*1.707,h1),c,POWDER if c==snow else STONE)
 for x in [-.301,0,.301]:
  rails.block((x,0,.466),(.062,.125,.513),'9eacb2')
  rails.drum((x,0,.894),.065,.058,snow,POWDER,12)
  for i in [-1,1]:
   for j in [-1,1]:
    rails.beam((x,0,.455+j*.136),(x+.089*i,0,.455),.071,.039,'aea894')
 for s in range(4):
  a=s*pi/2
  hw,hd=(13.41,12.092)if not s%2 else(12.092,13.41)
  spans=[(-hw,-2.134,6),(2.134,hw,6)] if not s%2 else [(-hw,hw,13)]
  for x0,x1,n in spans:
   L=(x1-x0)/n
   for j in range(n+1):
    p=rot((x0+j*L,-hd,TERRACE),a)
    if j!=n or x1!=hw:
     if h.name not in st.instances:h.finish(p,a)
     else:put(h.name,p,a)
    if j<n:
     p+=unit(a)*(.5*L)
     if rails.name not in st.instances:rails.finish(p,a,(L,1,1))
     else:put(rails.name,p,a,(L,1,1))
def standing_lights():
 from blocks import Kit
 m=Kit("Waylight",WOOD)
 for h,w,d,c,mt in [(.1,.489,.215,'6b6761',STONE),(.226,.354,.082,'aba495',STONE),(.369,.218,.355,cedar,WOOD),(1.046,.131,1.381,'71402a',WOOD),(1.803,.295,.134,teal,LACQUER),(1.876,.559,.076,'3e3431',WOOD)]:
  m.box((0,0,h),(w,w,d),c,mt)
 lantern(m,(0,0,2.135),.248,1.085)
 for i in [-1,1]:
  for j in [-1,1]:m.box((.229*i,.229*j,2.168),(.036,.036,.62),'572f19')
 m.lathe([(2.421,.518),(2.476,.476),(2.675,.178),(2.731,.094)],roof,CELADON,4,a=pi*.25,smooth=False)
 m.lathe([(2.45,.551),(2.544,.486),(2.76,.161),(2.791,.067)],snow,POWDER,4,a=pi*.25,smooth=False)
 m.drum((0,0,2.731),.113,.12,gilt,BRONZE,pin='hole',u=.211)
 for x,y,z in [(9.93,-42.8,BANK),(14.91,-43.12,BANK),(10.28,-30.64,BANK),(-1.8,-20.69,BANK),(3.68,-11.55,TERRACE),(-3.68,-11.55,TERRACE)]:
  if m.name not in st.instances:m.finish((x,y,z))
  else:put(m.name,(x,y,z))
  mark('garden',(x,y,z+2.149),(1,.393,.109),66,.253)

def fields(ring):
 # Inset 8×8 modules. Pin-free in the walking strip, hull, and terrace.
 def inside(x,y):
  hit=False;prev=ring[-1]
  for q in ring:
   if (prev.y>y)!=(q.y>y) and x<(prev.x-q.x)*(y-q.y)/(prev.y-q.y)+q.x:hit=not hit
   prev=q
  return hit
 rng=random.Random(1854)
 d=8*S
 seg=[(V(p[:2]),V(q[:2])-V(p[:2]))for p,q in zip(stroll,stroll[1:])]
 for i in range(-19,19):
  for j in range(-20,18):
   x=(i+.5)*d;y=(j+.5)*d
   if abs(x)<13.62 and abs(y)<12.25:continue
   if not all(inside(x+u,y+v)for u in (-d/2,d/2)for v in (-d/2,d/2)):continue
   q=V((x,y))
   smooth=min(((q-a)-b*clip((q-a).dot(b)/b.length_squared)).length for a,b in seg)<3.86
   k=0 if smooth else rng.choices([0,1,2,3,4],[.481,.167,.133,.109,.11])[0]
   key='Frost base '+str(k)
   a=rng.randrange(4)*pi/2;p=(x,y,BANK+.014)
   if key in st.instances:put(key,p,a,zone='near')
   else:
    m=Kit(key,POWDER)
    m.block((0,0,-.057),(d-.008,d-.008,.118),C([snow,'edf5fa','e4eff5']),POWDER,b=.016)
    if k:
     for v in range(2 if k!=4 else 4):
      m.brick(((v-1)*2*S if k!=4 else ((v%2)-.5)*2*S,(2 if k==1 else -2 if k<4 else (v//2-.5)*2)*S,.005),2,2,1,snow if k!=1 else 'edf7fb',POWDER,pins=v%2==0 or k==4,n=10)
    m.finish(p,a,zone='near')
