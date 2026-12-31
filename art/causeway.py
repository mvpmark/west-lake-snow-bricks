"""OSM centre lines locate the individual masonry bridges. The geometry of the central
spans is independent of the length of a mapped pedestrian way including approach roads.
Sources and the period choices are in research/依据与取舍.md.
"""
from studio import *
from blocks import Kit,basis,axes,ABS,deep,ochre,jade
measures=json.loads((R/'art/site/bridges.json').read_text())
glyphs=json.loads((R/'art/inscriptions.json').read_text())
maps=lake['causeways']
paths=[]
for key,(name,points,bridge) in maps.items():
 for u,v in zip(points,points[1:]):
  A=V((*local(*u),0));B=V((*local(*v),0))
  paths.append((A,B,name,bridge,key))
def lined(p,margin=14.):
 for A,B,_,_,_ in paths:
  q=p-A;u=B-A
  if (q-u*clip(q.dot(u)/u.length_squared)).length<margin:return True
 return False
def bridge(key,name,points):
 label,L,deck,span=measures[name]
 A=V((*local(*points[0]),0));B=V((*local(*points[-1]),0))
 mid=V((*local(*lake['gaps'][name]['centre']),0));a=atan2(B.y-A.y,B.x-A.x)
 white=name in ('断桥','锦带桥')
 W=deck*.5+.339
 R=span*.5
 half=L*.5
 spring=.112
 arch=R if not white else R*.767
 base=1.649
 crown=arch+spring+1.098
 # On the two short bridges of Baidi, spread the climb over the approach.
 edge=base if not white else max(2.63,crown-.703)
 top=lambda x:edge+(crown-edge)*(.5+.5*cos(pi*x/half))
 m=Kit('Arch'+key,STONE)
 m.piece('桥洞基座')
 old=None
 steps=38
 xs=[-half,-(half+R)*.5]+[-R*cos(pi*j/steps) for j in range(steps+1)]+[(half+R)*.5,half]
 # Separate abutment sides and a true arched soffit.
 xs.insert(2,-R-.0003);xs.insert(-2,R+.0003)
 for x in xs:
  low= -2.1 if abs(x)>R+.0001 else spring+arch*sqrt(max(0,1-(x/R)**2))
  z=top(x)
  v=[m.vert((x,y,h),k) for y,h,k in [(-W,z,'c4d1db'),(-W,low,'626669'),(W,low,'5f6467'),(W,z,'d7d7d6')]]
  if old:m.join(old,v,STONE,False)
  old=v
 # Snow on the roadway, broken into partly buried stone steps.
 n=round(L/.43)
 for i in range(n):
  x=half*((2*i+1)/n-1)
  z=top(x)+.058
  pitch=L/n
  m.piece('踏步')
  m.box((x,0,z-.106),(pitch+.009,W*2+.096,.212),tint('686c72',U(.896,1.121)))
  c=tint(snow,U(.926,1.04))
  for side in (-1,1):
   start=(-.36 if i%2==1 else .36)
   r=(W+.05-start*side)
   y=.5*r*side+start
   m.block((x,y,z+.046),(pitch-.007,r-.01,.094),c,POWDER,b=.014,tag='雪面踏板')
   if i%3!=0:
    for u in range(2 if (i*side)%5!=0 else max(1,int((W-.62)/pitch))):
     pt=V((x,side*(W-.69-pitch*(u+.41)),z+.091))
     m.pin(pt,c,POWDER,pitch,n=8)
 # Hand-dressed dark courses, radiating voussoirs and a snow ledge.
 for sign in [-1,1]:
  y0=W*sign
  for side in [-1,1]:
   for j in range(14):
    y=.356*j-.34
    def start(h):return (R+.49)*sqrt(max(0,1-(max(0,h-spring)/(arch+.49))**2))
    here=start(y+.337)
    while here<half-.024:
     right=min(half,here+U(.742,1.47))
     l=max(start(y),here)
     r=right-.009
     z=top((l+r)*.5)-.031
     if r-l<.016 or y>z:break
     z1=min(y+.338,z)
     pts=[(side*x,y0+sign*.017,h) for x,h in ((l,y),(r,y),(r,z1),(here,z1))]
     m.piece('拱肩砖')
     m.face(pts,tint(C(['878481','9e9385','8c877e','8d8578','868587']),U(.89,1.048)),flip=side!=sign)
     here=right
  for j in range(25):
   pair=((pi*j+.023)/25,(pi*(j+1)-.023)/25)
   stone=tint('b5afa0',U(.79,1.04))
   def tile(t,r,d):return ((R+r)*cos(t),y0+sign*d,(arch+r)*sin(t)+spring)
   left,right=pair
   q=[tile(t,r,.105)for t,r in [(left,0),(left,.503),(right,.503),(right,0)]]
   m.piece('拱券石')
   m.face(q,stone,flip=sign==1)
   # Low round boss in the face of alternating wedge pieces.
   if j%2==0:
    m.pin(V(tile(.5*(right+left),.249,.104)),tint(stone,1.046),STONE,min(.43,R*.192),basis(ey*sign),n=10)
   m.face([tile(left,0,-W),tile(left,0,.114),tile(right,0,.114),tile(right,0,-W)],tint(stone,U(.476,.612)),flip=sign==1)
   m.face([q[1],tile(left,.503,0),tile(right,.503,0),q[2]],tint('c8c6bf',U(.84,1.026)),flip=sign==1)
  def curb(x,h=.246):return V((x,y0-sign*.2,top(x)+h))
  # Carved balustrade, recessed stone panels and four-sided capped posts.
  panels=max(2,round((half-1.053)/1.868))
  pts=sorted([d*(1.053+i*(half-1.053)/panels) for d in [-1,1] for i in range(panels+1)])
  for x in pts:
   origin=curb(x,.157)
   m.block(origin+up*.525,(.354,.339,1.25),'72808a',b=.016,tag='望柱')
   for sz,z,h,c in [(.481,.093,.196,'999990'),(.391,1.,.089,'b1ad9e'),(.419,1.095,.093,'b8b7b3'),(.325,1.203,.131,'a49f95')]:
    m.block(origin+up*z,(sz,sz,h),c,b=.013,tag='望柱套件')
   m.drum(origin+up*1.226,.192,.139,'6e8387',STONE,n=12,u=.421)
   m.drum(origin+up*1.352,.215,.124,snow,POWDER,n=12,u=.421,pin=True,tag='雪钉')
  for x0,x1 in zip(pts,pts[1:]):
   p=curb(x0);q=curb(x1)
   m.piece('栏板')
   m.beam(p,q,.491,.212,'909d9e')
   m.beam(p+up*.791,q+up*.791,.335,.208,'aba797')
   m.beambrick(p+up*.93,q+up*.93,.379,.113,snow,POWDER,b=.016,tag='雪扶手')
   for f in (.23,.408,.59,.767):
    m.pin(p.lerp(q,f)+up*.984,snow,POWDER,.337,n=8)
   center=x0*x1<0
   if center:
    at=(p+q)*.5+up*.394
    m.box(at,(2.084,.207,.751),'c0bcaf')
    for side in (-1,1):
     rim=at+ey*(.112*side)
     for d in (-1.,1.):
      m.box(rim+up*(.312*d),(1.889,.045,.052),'918977')
     for j,character in enumerate(label):
      cx=side*.452*(j-(len(label)-1)*.5)
      for tri in glyphs[character]:
       m.face([rim+V((cx+t*.409,.024*side,z*.421))for t,z in tri],'51483e',INK,flip=side==1)
   else:
    for t in (.33,.67):
     o=p.lerp(q,t)
     m.box(o+up*.404,(.155,.218,.71),'a39f94')
     for v in (.17,.623):m.box(o+up*v,(.286,.261,.122),'b4ad9f')
     m.drum(o+ey*sign*.079+up*.37,.171,.124,'91a1a1',STONE,n=8,A=basis(ey*sign),pin=True,u=.294,tag='栏心')
  m.block((0,y0+sign*.069,crown-.266),(1.378,.183,.538),'466069',b=.017,tag='桥名石')
  for j,character in enumerate(label):
   cx=sign*.388*(j-(len(label)-1)*.5)
   for tri in glyphs[character]:
    m.face([(cx+t*.352,y0+sign*.176,crown-.257+h*.343)for t,h in tri],'e6d7b0',flip=sign==1)
 obj=m.finish(mid,a)
 # Rough foundations, winter rushes and pockets of powder below the parapets.
 # These remain local to each bridge rather than altering the mapped lake.
 m=Kit('Masonry'+key,STONE)
 for along in (1,-1):
  for sign in (-1,1):
   x0=half-.35
   y0=W-.47
   foot=V((along*x0,sign*y0,0))
   turn=V((along*.56,sign*.83,0))
   if white:turn=V((along*.765,sign*.647,0))
   reach=5.46 if white else 11.92
   for i in range(13):
    p=foot+turn*(i*reach/12.)+ex*U(-.36,.33)*along
    h=mixV(edge,1.392,ease(i/4.))*U(.792,1.04)
    w=U(.795,1.389);r=U(.742,1.29)
    color=tint(C(['485159','696b65','77716b','585454']),U(.784,1.245))
    ang=U(.116,2.85)
    m.piece('岸石')
    m.lathe([(-1.,w,r),(.326*h,w*1.167,r*1.245,'4f565a'),(.884*h,w*.985,r),(h,w*.791,r*.576)],color,STONE,7,p,ang,smooth=False,f=.185)
    m.lathe([(.846*h,w*.983,r),(.967*h,w*1.006,r*.965,dust),(h+.094,w*.816,r*.651,snow),(h+.189,w*.466,r*.44,snow)],'92a7b7',POWDER,7,p,ang,smooth=True,f=.086)
    for t in (-1,1):m.pin(p+ex*(w*.204*t)+up*(h+.155),snow,POWDER,min(w,r)*.47,n=8)
    if i%2==0:
     u=p+V((-along*.746,sign*.773,.11))
     for j in range(6):
      root=u+unit(U(0,tau))*U(.21,.726)
      q=unit(U(0,tau))*U(.085,.393)+up*U(.48,1.129)
      m.tube([root-up*.18,root+q*.66,root+q],[.027,.018,.006],'977a58',LEAF,3,cap=False)
      if j%3==0:m.rod(root+q*.82,root+q,.044,'ae8f53',LEAF,4,r2=.016)
   if white:
    for i in range(10):
     p=V((along*(half+.31+i*1.223),sign*(W+min(.24*i,2.048)),.26))
     m.piece('系岸砖')
     m.box(p,(1.358,.491,1.419),tint('6b6561',U(.7,1.22)),STONE,sign*along*.13)
     m.box(p+up*.761,(1.387,.578,.192),dust,POWDER,sign*along*.13)
 m.finish(mid,a)
 obj['名称']=name;obj['参考净跨']=span;obj['参考净宽']=deck;obj['参考桥长']=L

def embankments():
 # Continue both causeways across approach lines. In OSM some ways named
 # after bridges include as much as 50 metres of approach on either side.
 m=Mesh('Dike',EARTH)
 trees=[]
 for A,B,name,isbridge,key in paths:
  axis=(B-A).normalized()
  alpha=atan2(axis.y,axis.x)
  tangent=V((-axis.y,axis.x,0))
  length=(B-A).length
  white=name in ('锦带桥','白堤','断桥')
  edge=1.649
  ranges=[(-.38,length+.38,0)]
  if isbridge:
   text,L,W,span=measures[name]
   if white:edge=max(2.63,span*.5*.767+.112+1.098-.703)
   c=.5*length+lake['gaps'][name]['offset']
   ranges=[(-.17,c-L*.5+.039,1),(c+L*.5-.039,length+.17,-1)]
  for low,high,d in ranges:
   if high-low<.1:continue
   def walk(x):
    dist=high-x if d>0 else x-low
    s=ease(dist/13) if d else 1.
    h=mixV(edge,1.648+.062*sin(.034*x),s)
    width=mixV(min(6.8,W*.5+.452) if d else 5.,6.8 if white else 7.82,s)
    return (A+axis*x+up*h,width)
   n=max(2,ceil((high-low)/4))
   old=None
   for j in range(n+1):
    x=low+(high-low)*j/n
    c,w=walk(x)
    row=[m.vert(c+tangent*w*u+up*z,k)for u,z,k in [(-1.071,-3.,'454a48'),(-1.,-.096,'777975'),(-.916,.127,'bdc8d2'),(-.501,.092,'cfdae3'),(.518,.082,'dae4ef'),(.921,.103,'afbdc8'),(1.,-.112,'777976'),(1.069,-3.,'484845')]]
    if old:
     m.join(old,row,EARTH,False,False,True)
    old=row
   count=floor((high-low)/11)
   if count>0:
    for j in range(count):
     for side in [-1.,1.]:
      x=low+(high-low)*(j+.5+side*.16)/count
      c,w=walk(x);site=c+tangent*(side*w*U(.71,.809))
      trees.append((site,alpha+(pi if side<0 else 0)+U(-.46,.46),j%2==int(side>0)))
 m.finish()
 return trees
def mixV(a,b,v):return a+(b-a)*v

def all():
 random.seed(1488)
 group('01b · 苏堤白堤 | 八座桥')
 band('basin')
 for key,(name,line,isbridge) in maps.items():
  if isbridge:bridge(key,name,line)
 return embankments()

def wintertree(name,willow):
 m=Mesh(name,WOOD)
 ht=1.18 if willow else .941
 bark=C(['494441','3c3936','473630'])
 root=V((0,0,0))
 joints=[root-up*.35,root,root+V((.091,.18,.684)),root+V((-.176,.214,1.62)),root+up*2.273]
 m.tube(joints,[.481,.458,.366,.327,.242],bark,WOOD,n=8,cap=False)
 for j in range(8):
  vec=unit(tau*j/8+U(-.232,.232))
  m.tube([joints[2],joints[1]+vec*.49,vec*.92-up*.041],[.186,.113,.023],bark,WOOD,5,cap=False)
  if j%2==0:m.ovoid(vec*U(.147,1.141)+up*.086,(U(1.06,1.711),U(.612,1.499),U(.186,.298)),C([dust,snow,'c1d0dc']),POWDER,n=6,k=4)
  p=joints[3].lerp(joints[4],U(.25,1.))
  a=p+vec*U(.32,1.178)+up*U(.765,1.45)*ht
  b=a+vec*U(.644,.823)+up*U(.702,1.92)*ht
  c=b+vec*U(.816,1.89)+up*U(.747,1.62)*ht
  m.tube([p,a,b,c],[.234,.174,.085,.028],bark,WOOD,6,cap=False)
  m.tube([p+up*.14,a+up*.159,b+up*.094,c+up*.035],[.116,.134,.063,.037],snow,POWDER,5,cap=False)
  for k in [-1,1]:
   d=rot(vec,U(.35,1.03)*k)
   q=b+d*U(.79,1.273)+up*U(.216,.84)
   end=q+d*U(.516,1.01)+up*U(.32,1.4)
   m.tube([a,q,end],[.092,.061,.023],bark,WOOD,5,cap=False)
   m.tube([a+up*.093,q+up*.066,end+up*.022],[.057,.064,.023],dust,POWDER,4,cap=False)
   for z in (end,c):
    if willow:
     r=z+vec*U(.223,.78)-up*U(.01,.53)
     for t in range(3):
      R0=r+rot(vec,tau*t/3.)*U(.043,.565)
      stop=R0-up*U(1.571,4.723)-vec*U(.144,.587)
      m.tube([z,R0,R0.lerp(stop,.588)+vec*.124,stop],[.038,.037,.021,.009],C(['544240','827965','968973']),WOOD,3,w=.46,cap=False)
    else:
     r=z+d*U(.42,.882)+up*U(.04,.294)
     m.tube([z,r,r+up*.77-.1*vec],[.044,.02,.008],C(['695050','513630']),WOOD,3,cap=False)
     m.tube([z+up*.043,r+up*.02],[.051,.036],dust,POWDER,3,cap=False)
     m.tube([r,z-.2*d+up*.68],[.031,.008],bark,WOOD,3,cap=False)
     for f in [-1,1]:
      v=rot(d,f*.592)*U(.441,1.102)+up*U(.41,1.07)
      m.tube([r,r+v*.429+d*.105,r+v],[.036,.025,.011],bark,WOOD,3,cap=False)
      m.tube([r+v*.462,r+v*.577+vec*.38],[.023,.013],dust,POWDER,3,cap=False)
  rock=vec*1.022+ey*1.827
  h=U(.44,.867)
  m.lathe([(-1.16,.831,.882),(-.44,.868,.854),(.15-h,.745,.69),(.456-h,.497,.578)],'4e5c64',EARTH,6,rock,smooth=False,f=.185)
  m.ovoid(rock+up*(.393-h),(.756,.719,.221),dust,POWDER,6,4)
 return m

def planted(trees):
 group('01c · 冬堤 | 桃柳')
 band('wayside')
 for i,(p,a,willow) in enumerate(trees):
  k=('Bank willow' if willow else 'Bank peach')+str((i//7)%2)
  s=U(.816,1.296)
  if k not in instances:wintertree(k,willow).finish(p,a,s)
  else:put(k,p,a,s)
