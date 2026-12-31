"""Layered shoreline vegetation for the distant winter landscape.
Hill clusters are linked meshes, separate from the more detailed garden. Low
silhouette meshes are hidden in Cycles and only used in the real-time viewer.
"""
from studio import *
import studio as st
import westlake as ridge
from garden import shell
def pine(m,p,k,h):
 a=U(0,tau)
 d=unit(a)*k
 stem=[p-up*k*6.,p+up*.29*h,p+d*.44+up*.47*h,p+d*.81+up*.793*h,p+d*.535+up*.9*h]
 m.tube(stem,[.496*k,.326*k,.279*k,.145*k,.046*k],C(['473930','594238','423931']),WOOD,6,cap=False)
 for j in range(7):
  t=j/7;v=unit(a+j*2.398)
  r=k*(1.08-t*.535)
  head=p+v*U(1.48,3.153)*r+up*(.364+.524*t)*h+d*(.131+j*.077)
  arm=stem[1+int(t>.43)+int(t>.69)]
  m.tube([arm,head-v*r-up*.13*r,head],[.143*k,.102*k,.046*k],'392e26',WOOD,4,cap=False)
  shell(m,head,r*U(1.375,2.128),r*U(1.244,1.781),k*U(1.823,2.67),n=7,skew=.269,c=C(['1d3532','2a403c','334943']),thin=True)
  if j%3==0:shell(m,head+v*r+t*d+up*.66*r,r*1.378,r*1.118,r*1.46,6,thin=True)
 shell(m,stem[-1],1.47*k,1.276*k,2.296*k,n=8,c='243a39',thin=True)

def brush(m,p,r,willow):
 c=C(['4e3731','43312b','3b3330','53473e'])
 a=U(0,tau)
 d=unit(a)*r
 m.tube([p-up*(4.82*r),p+up*r*1.425,p+d*.542+up*r*2.169],[.461*r,.252*r,.145*r],c,WOOD,6,cap=False)
 for i in range(8):
  u=unit(a+i*2.399)*r;v=up.cross(u)
  root=p+d*.16+up*1.459*r
  k=root+u*U(.5,1.568)+up*U(1.04,2.075)*r
  f=k+u*U(1.458,2.134)+v*.375+up*U(.235,1.717)*r
  m.tube([root,k,f],[.216*r,.159*r,.043*r],c,WOOD,5,cap=False)
  m.tube([root+up*.19*r,k+up*.111*r,f+up*.067*r],[.126*r,.136*r,.046*r],dust,POWDER,4,cap=False)
  for j in [-1.,1.]:
   leaf=f+u*.232+v*j*.819+up*U(.241,.919)*r
   m.tube([k,leaf],[.076*r,.042*r],C([c,dust]),WOOD,4,cap=False)
   if willow:
    for end in (f,leaf):
     q=end+(u+v*j*.396)*U(.17,.543)+up*.305*r
     m.tube([end,q,q-up*U(1.47,3.81)*r],[.069*r,.045*r,.016*r],'746653',WOOD,3,cap=False)
   else:
    for end in (f,leaf):
     lim=end+v*U(-.472,.496)+up*r*U(.628,1.692)
     m.tube([end,lim],[.05*r,.017*r],C([c,'d2dce1']),WOOD,3,cap=False)
     if U(0,1)<.53:
      scale=r*U(.073,.171)
      m.ovoid(lim,(scale,scale,scale),C(['d4b1a9','b17d7a','d3bacb','f4ebed']),CLOTH,4,2)
def low(m,p,r):
 for j in range(5):
  u=unit(1.257*j+U(-.44,.44))
  c=p+u*U(.116,1.67)*r+up*r*U(.28,.969)
  shell(m,c,r*1.56,r*1.274,r*1.828,n=6,skew=.345,c=C(['314a44','384140','1d3d2e']),thin=True)
def crag(m,p,r):
 for j in range(6):
  u=unit(j*1.047)*U(.2,1.348)
  q=p+u*r
  w=r*U(.721,1.453);h=r*U(.344,1.147)
  gray=tint(C(['626460','616970','6e6b61','475560']),U(.836,1.148))
  m.lathe([(-r*4.,w*.951,w),(-.12*r,w*1.141,w*.879),(.527*h,w,w*.695),(.861*h,w*.712,w*.553,'7d8081'),(.973*h,w*.541,w*.476,dust),(1.021*h,w*.267,w*.259,snow)],gray,STONE,6,q,U(0,tau),smooth=False,f=.232)
def cluster(key,k):
 m=Mesh(key,LEAF)
 if k=='Ledge':
  crag(m,V((0,0,0)),3.082)
  low(m,unit(.7),1.471)
 elif k in ('Reed','Shore'):
  crag(m,V((0,0,0)),1.683)
  if k=='Shore':brush(m,V((.285,.149,.081)),1.189,True)
  else:low(m,V((0,0,.145)),1.232)
 elif k=='Wold':
  low(m,V((0,0,0)),2.15)
  for j in range(4):
   q=unit(j*pi/2)*U(1.33,3.77)
   low(m,q-up*.39,U(.74,1.57))
 elif k=='Spring':
  for j in range(4):
   q=unit(j*tau/4.)*U(.721,4.418)
   brush(m,q,U(.651,1.226),False)
  low(m,V((0,0,0)),1.872)
 elif k=='Willows':
  for j in range(2):
   q=unit(j*pi)*U(.521,2.31)
   brush(m,q,U(.98,1.55),True)
  low(m,V((0,0,0)),1.359)
 else:
  for j in range(4):
   q=unit(j*pi*.5)*U(.881,4.673)
   k=U(.69,1.136)
   pine(m,q,k,U(6.51,11.812)*k)
  low(m,V((0,0,0)),1.774)
 return m

def relief(e,n):
 x=(e-ridge.X)/ridge.meta['step'];y=(n-ridge.Y)/ridge.meta['step']
 i=floor(x);j=floor(y);x-=i;y-=j
 h=lambda a,b:-3.8 if ridge.wet[b,a]else max(1.08,float(ridge.zmap[b,a]))
 a,b,c,d=h(i,j),h(i+1,j),h(i+1,j+1),h(i,j+1)
 return (1-x)*((1-y)*a+y*d)+x*((1-y)*b+y*c)
def contains(poly,e,n):
 yes=False
 for (ax,ay),(bx,by) in zip(poly,poly[1:]):
  if (ay>n)!=(by>n) and e<ax+(bx-ax)*(n-ay)/(by-ay):yes=not yes
 return yes
def avoid(x,y,site):
 if site=='保俶塔':
  return hypot(x,y)<13 or -27<x<26 and -28<y<0
 if site=='雷峰塔':return hypot(x,y)<23 or 31<x<84 and -39<y<-8
 if site=='孤山':
  return any(hypot(x-u,y-v)<r for u,v,r in [(-26,-36,22),(48,-28,13),(-86,16,8),(132,-26,11),(219,-22,11),(-158,77,11)])
 return False

def silhouette(m,p,r,winter):
 # For views hundreds of metres out. Snow and dark canopies share vertices to
 # preserve their streaks of white even at very small angular size.
 center=p
 size=r*U(4.13,6.341)
 ht=size*U(1.15,1.937)*(.78 if winter else 1)
 m.lathe([(-size*.816,size*.173),(ht*.264,size*.583,size*.649,'263134'),(ht*.574,size*1.1,size*.834,'2d4446'),(ht*.824,size*.859,size*.711,'91a3ae'),(ht*.991,size*.537,size*.369,'d9e5eb')],'253637',LEAF,6,center,U(.04,tau),smooth=True,f=.241)
def plant(typ,p,s,unique=2,a=None,zone='woodland'):
 name=typ+str(random.randrange(unique))
 v=U(0,tau) if a==None else a
 if name in st.instances:return put(name,p,v,s,zone=zone)
 else:return cluster(name,typ).finish(p,v,s,zone=zone)
def ghost(m):
 obj=m.finish(zone='basin')
 obj.hide_render=True
 obj.hide_set(True)
 obj['用途']='仅供远景分级显示'

def small_island():
 sh=lake['land'][1]
 wet=lake['nested'][0]
 pool=lake['pond']
 roads=[]
 for line in pool['piers'].values():
  for a,b in zip(line,line[1:]):
   p,q=V((*a,0)),V((*b,0))
   roads.append((p,q-p))
 def close(pt):
  for x,v in roads:
   d=pt-x;dist=(d-v*clip(v.dot(d)/v.length_squared)).length
   if dist<6.963:return True
  return any(hypot(pt.x-x,pt.y-y)<r for x,y,r in [(140,-685,13),(103,-859,19),(-49,-811,12),(48,-947,10)])
 m=Mesh('Bank canopy 小瀛洲',LEAF)
 for i in range(39):
  for j in range(44):
   x=-88+9.079*i+U(-3.3,3.3);y=-989+8.41*j+U(-2.97,2.97)
   if not contains(sh,x,y) or contains(wet,x,y) or close(V((x,y,0))):continue
   p=V((*local(x,y),1.573))
   s=U(.691,1.119)
   typ=C(['Grove','Grove','Grove','Willows','Spring','Wold','Wold'])
   plant(typ,p,s)
   silhouette(m,p,s,typ in ('Spring','Willows'))
 ghost(m)
 for ring in [sh,wet]:
  for a,b in zip(ring,ring[1:]):
   A=V((*a,0));B=V((*b,0))
   cnt=ceil((B-A).length/4.69)
   for j in range(cnt):
    v=A.lerp(B,(j+.5)/cnt)
    if close(v) or U(0,1)<.19:continue
    p=V((*local(v.x,v.y),.762))
    plant('Shore'if U(0,1)<.23 else 'Reed',p,U(.726,1.371))
def banks_at_bridges():
 import causeway
 # Work from the waterline (not the centre line). Leave the arch axis
 # clear so an arch can be seen from both sides without moving a tree down
 # into the channel. Fill the rest with independent reeds and rocks.
 from bisect import bisect_left
 group('01g · 桥口 | 苇与石')
 runs=[(V((*local(*g['centre']),0)),name)for name,g in lake['gaps'].items()]
 dirs={name:V((*local(*(np.array(q[-1])-np.array(q[0]))),0)).normalized() for name,q,bridge in lake['causeways'].values()if bridge}
 for k,ring in enumerate([lake['front']]+[lake['facing'].get(str(i),q) for i,q in enumerate(lake['land']) if i>=2]):
  A=np.asarray([local(*q)for q in ring])
  dists=np.cumsum(np.hypot(*np.diff(A,axis=0).T))
  for h in np.arange(U(.05,1.3),dists[-1],5.773):
   i=bisect_left(dists,h)
   v=A[i+1]-A[i];L=np.linalg.norm(v)
   if L<=.01:continue
   x,y=A[i+1]+v*(h-dists[i])/L
   p=V((x,y,0))
   w,name=min(runs,key=lambda item:(item[0]-p).length)
   dist=(p-w).length
   if dist>89 and (dist>480 or not causeway.lined(p,42)):continue
   d=dirs[name];along=abs((p-w).dot(d));transverse=abs((p-w).dot(up.cross(d)))
   if along<8.26 or dist<12.7:continue
   tree=along>15.73 and transverse<1.219*along
   if causeway.lined(p,9.420):continue
   # Keep the reeds low in front of the view. Tall growth is behind the sides.
   if tree and U(0,1)<.482:plant(C(['Willows','Grove','Spring']),p+up*1.091,U(.539,.918),zone='waterside')
   plant('Reed' if not tree or U(.01,1)<.581 else 'Shore',p+up*.509,U(.689,1.151),zone='waterside')

def all():
 random.seed(1608)
 band('woodland')
 group('01f · 沿岸 | 松梅与山石')
 for site,radius,state in [('保俶塔',208.,11.92),('雷峰塔',185.,12.6),('孤山',321.,12.6)]:
  center=V((*lake['marks'][site],0))
  m=Mesh('Bank canopy '+site,LEAF)
  shape=.441 if site=='孤山'else 1.
  A=ceil(radius/state);B=ceil(radius*shape/state)
  if site=='孤山':A=43;B=22
  for i in range(-A,A+1):
   for j in range(-B,B+1):
    u=V((i*state+U(-5.6,5.6),j*state+U(-5.6,5.6),0))
    if avoid(u.x,u.y,site):continue
    e,n,_=center+u
    z=relief(e,n)
    if site=='孤山':
     if not contains(lake['land'][0],e,n):continue
     if z<3 and U(0,1)<.338:continue
     z=max(z,1.578)
    elif z<2.863 or u.length>radius+U(-21.,21.):continue
    s=U(.847,1.582)
    p=V((*local(e,n),z-.287))
    typ=C(['Grove']*7+['Wold','Ledge','Spring']+(['Spring']*4 if site=='孤山' else []))
    # Old pines frame the pagodas, plums favour the bank of Gushan.
    if site!='孤山'and u.length<54:
     s*=.862
     if u.length<35:typ=C(['Ledge','Grove','Spring','Wold'])
    plant(typ,p,s,3 if typ=='Grove' else 2)
    silhouette(m,p,s,typ=='Spring')
  ghost(m)
 # Detail only at the water's edge. Native stills use the real 3D trees.
 ring=lake['land'][0]
 for a,b in zip(ring,ring[1:]):
  A=V((*a,0));B=V((*b,0))
  cnt=ceil((B-A).length/7.69)
  for j in range(cnt):
   v=A.lerp(B,(j+.5)/cnt)
   p=V((*local(v.x,v.y),.828))
   plant('Shore'if U(0,1)<.478 else 'Reed',p,U(1.1,1.781))
 small_island()
 banks_at_bridges()
