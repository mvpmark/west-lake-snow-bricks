"""Leafless screen and clusters of pine on the landward side of the mapped banks.
A tree sits inside an islet or outside the outline of the open lake. Every
candidate is checked in ENU metres. Trees share their geometry across the basin.
"""
from studio import *
import studio as st
from garden import shell
from bisect import bisect_right

def rime(m,start,r,peaks=3):
 for j in range(peaks):
  a=tau/peaks*j+U(-.69,.69)
  p=start+unit(a)*r*U(.146,1.24)
  k=U(.62,1.28)*r
  leaf=C(['364943','364b48','36433e','52635e'])
  shell(m,p+up*.441*k,1.4*k,.98*k,1.35*k,n=6,c=leaf,thin=True)
def rock(m,z):
 for i in range(5):
  p=unit(U(0,tau))*U(.25,2.22)+up*z
  r=U(.35,1.167)
  grey=C(['71716f','64717b','6f6760','4b5b63'])
  m.lathe([(-3.21,r*1.17,r),(.29*r,r*1.2,r*.794),(.636*r,r,r*.563,'777a73'),(.739*r,r*.863,r*.467,dust),(.82*r,r*.47,r*.26,snow)],grey,STONE,6,p,U(0,tau),smooth=False,f=.254)
def tree(m,kind):
 dark=C(['2e2c29','40372d','4c433c','3b3231','312e2c'])
 z=U(7.27,12.42) if kind==0 else U(5.82,10.104)
 axis=unit(U(.453,2.852))
 p=V((0,0,0))
 q=axis*U(.254,1.54)+up*(z*.281)
 mid=axis*U(.683,1.04)+up*z*.473
 stem=[p-up*4.8,q,mid]
 if kind!=1:stem.extend([mid*1.623+axis*.216,up*z+axis*.485])
 m.tube(stem,[.548,.379,.306,.141,.09],dark,WOOD,6,cap=False)
 if kind==1:
  for j in range(8):
   u=unit(j*2.4)
   b=mid+u*U(1.03,1.46)+up*U(.45,1.793)
   c=b+u*U(1.13,2.517)+up*U(.42,2.661)
   m.tube([mid,b,c],[.203,.153,.068],dark,WOOD,4,cap=False)
   m.rod(b+up*.098,c+up*.038,.081,dust,POWDER,3,.029)
   v=up.cross(u)
   for i in (-1,1):
    d=c+i*v*U(.063,.876)+up*U(.63,1.125)+u*U(.41,.962)
    m.tube([b,d,d+u*.321-up*U(1.528,4.887)],[.076,.036,.013],'67594a',WOOD,3,cap=False)
 else:
  for j in range(8):
   u=unit(j*2.399+U(-.34,.34))
   branch=mid+up*z*(j*.062-.084)
   out=U(1.51,3.787)*(1-.037*j)
   target=branch+u*out+up*U(.24,1.046)
   m.rod(branch-up*.47,target,.139,dark,WOOD,4,.056)
   h=U(1.191,2.321)
   k=out*U(.568,.887)
   shell(m,target,k,k*.692,h,n=6,skew=.34,c=C(['2b433c','2a453f','33463d','35443e']),thin=True)
  shell(m,stem[-1],1.739,1.43,1.985,n=6,thin=True)
 if kind==2:rock(m,-.02)
 rime(m,p,U(1.,1.81),4 if kind==1 else 3)

def model(name,kind):
 m=Mesh(name,LEAF)
 if kind==3:
  rime(m,V((0,0,0)),2.36,5)
  rock(m,-.161)
 else:tree(m,kind)
 return m

def plant(p,kind,s,turn):
 k='Rime '+str(kind)+'_'+str(random.randrange(3))
 if k in st.instances:put(k,p,turn,s)
 else:model(k,kind).finish(p,turn,s)

def copses():
 from causeway import lined
 from banks import relief,contains
 group('01g · 沿湖 | 霜枝与汀石')
 band('verge')
 random.seed(1598)
 gaps=[V((*local(*g['centre']),0)) for g in lake['gaps'].values()]
 # Two large islands already have hand-planted gardens. Small islands in the
 # western arms use their individually corrected shorelines.
 for i in [-1]+list(range(2,len(lake['land']))):
  coast=i==-1
  rim=lake['front'] if coast else lake['facing'].get(str(i),lake['land'][i])
  points=np.array(rim,dtype=float)
  delta=np.diff(points,axis=0)
  lengths=np.linalg.norm(delta,axis=1)
  end=np.cumsum(lengths)
  ccw=float(points[:-1,0]@points[1:,1])>float(points[:-1,1]@points[1:,0])
  sign=1 if ccw!=coast else -1
  # Arclength sampling avoids the density spikes caused by adding more OSM
  # nodes at bends. The local tangent is filtered over four metres.
  def along(d):
   d%=end[-1]
   j=min(len(delta)-1,bisect_right(end,d))
   return points[j+1]+delta[j]*((d-end[j])/max(.0001,lengths[j]))
  s=U(1.31,4.127)
  while s<end[-1]:
   d=s
   s+=U(8.31,17.27) if coast else U(5.527,11.387)
   origin=along(d)
   tangent=along(d+2.)-along(d-2.)
   if np.linalg.norm(tangent)<.082:continue
   normal=np.array([-tangent[1],tangent[0]])*sign/np.linalg.norm(tangent)
   away=U(2.67,10.76) if coast else U(1.704,4.791)
   e,n=origin+normal*away
   if contains(rim,e,n)==coast:
    away=1.116
    e,n=origin+normal*away
    if contains(rim,e,n)==coast:continue
   p=V((*local(e,n),0))
   if lined(p,25.) or any((p-q).length<65.3 for q in gaps):continue
   if coast and e>950 and U(0,1)<.58:continue
   grade=.764 if coast else 1.36
   p.z=max(grade,relief(e,n))-.122
   patch=sin(d*.0231)+sin(d*.071-.82)*.45
   kind=C([0,0,1,1,1,3,3]) if patch<-.2 else C([0,0,0,1,2,2,3])
   s0=U(.674,1.219) if not coast else U(.82,1.317)
   turn=atan2(tangent[1],tangent[0])-north+U(-1.01,1.12)
   plant(p,kind,s0,turn)
   # An occasional low foreground clump makes a broken rather than a continuous edge.
   if away>4 and U(0,1)<.411:
    e,n=origin+normal*1.145
    if contains(rim,e,n)!=coast:
     plant((*local(e,n),max(grade,relief(e,n))-.241),3,U(.612,1.151),turn+1.09)
