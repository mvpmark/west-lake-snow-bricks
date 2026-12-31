"""Injection-moulded parts for the game, in the measured frame of the pavilion.

U, P and STUD define the common pitch, plate and stud. There are two systems:
the island, people and boat share U, the outlying lake uses macro pieces.
Part IDs on Blender points survive packing, so the assembly bench moves whole
parts, including pins, pads, enamel and any undersides, with the same transform.
"""
from studio import *
import studio as st
U=.32
P=.4*U
STUD=.30*U
LIP=.186*U
snow='f8fbff'
ice='bedde9'
mist='dceefa'
jade='077677'
aqua='47b4ab'
deep='053f50'
sea='154871'
coal='1c2b38'
ruby='bd221d'
oxide='751d20'
ochre='efaf37'
gilt='e99f32'
nut='873e22'
bark='582d20'
pine='0b6048'
fir='124838'
sky='68accc'
pearl='fff3cb'
night='152033'
yellow='ffca24'
black='151c26'
white='fbfaff'
# The byte names are kept stable for the two renderers and the lamp map.
ABS=LACQUER
TURN=MX.Rotation
def axes(a=0,tilt=0,lean=0):
 mat=TURN(a,3,'Z')
 if tilt:mat=mat@TURN(tilt,3,'X')
 if lean:mat=mat@TURN(lean,3,'Y')
 return mat
def basis(d):
 z=V(d).normalized()
 x=(up if abs(z.z)<.98 else ey).cross(z).normalized()
 return MX((x,z.cross(x),z)).transposed()

@lru_cache(maxsize=None)
def circle(n):
 return [(cos(tau*i/n),sin(tau*i/n)) for i in range(n)]

class Kit(Mesh):
 def __init__(self,name,m=ABS):
  super().__init__(name,m)
  self.ids=[]
  self.labels=[]
  self.starts=[]
  self.pins=0
  self.forced=False
 def piece(self,kind):
  if self.forced:return
  i=len(self.points)
  if i and not self.starts:self.starts=[0];self.labels=['配件']
  if self.starts and self.starts[-1]==i:self.labels[-1]=kind
  else:self.starts.append(i);self.labels.append(kind)
 def pin(self,p,c,m=None,u=U,A=None,n=12,open=False,e=0,part=False):
  """Anti-aliased lip, toroidal edge and a separate cap land. Axis may be horizontal."""
  if part:self.piece('圆钉')
  self.pins+=1
  p=V(p);old=None
  a=self.vert
  design=[(-.007,.3),(.157,.3),(.186,.267)]
  if open:design+=[(.186,.212),(.165,.19),(.004,.19)]
  xy=circle(n)
  for k,(z,r) in enumerate(design):
   col=tint(c,.69) if open and k>=4 else tint(c,1.043 if k==2 else .924 if k==0 else 1)
   if A is None:
    row=[a((p.x+x*r*u,p.y+y*r*u,p.z+z*u),col,e)for x,y in xy]
   else:row=[a(p+(A@V((x*r,y*r,z)))*u,col,e) for x,y in xy]
   # Soft cylindrical wall, a separate stamped top.
   self.join(old,row,m,k in (1,4,5));old=row
  if not open:self.poly(row,m)
 def block(self,p,d,c,m=None,a=0,pins=None,u=U,b=None,e=0,A=None,cut=0,tag=None,foot=False,n=12):
  """Centred box, its chamfers, studs, and optional underside coupling as one moulding.
  cut = signed offset reducing top y width at the front lip.
  """
  L,W,H=d
  assert min(L,W,H)>0
  self.piece(tag or ('斜坡砖' if cut else '凸点砖' if pins else '光面砖'))
  x,y,z=L*.5,W*.5,H*.5
  p=V(p)
  if A is None and a:A=axes(a)
  if b is None:b=u*.030
  b=min(b,x*.282,y*.282,z*.36)
  # A constant-radius barrel has a 45-degree specular bevel at the separation line.
  ca=min(x*.32,y*.32,1.52*b)
  prev=None
  def t(q):return p+(A@q if A is not None else q)
  def ring(cutback,h,c1,col):
   xx=x-cutback
   lo=-y+cutback+max(0.,c1)
   hi=y-cutback+min(0.,c1)
   r=min((hi-lo)*.23,xx*.32,max(.000095,ca-cutback*.47))
   if b==0:pairs=((-xx,lo),(xx,lo),(xx,hi),(-xx,hi))
   else:pairs=((-xx+r,lo),(xx-r,lo),(xx,lo+r),(xx,hi-r),(xx-r,hi),(-xx+r,hi),(-xx,hi-r),(-xx,lo+r))
   if A is None:return [self.vert((p.x+vx,p.y+vy,p.z+h),col,e) for vx,vy in pairs]
   return [self.vert(t(V((vx,vy,h))),col,e)for vx,vy in pairs]
  for i,(f,h,delta,g) in enumerate([(b,-z,0,.755),(0,-z+b,cut*b/H,.96),(0,z-b,cut*(1-b/H),1),(b,z,cut,1.05)] if b else [(0,-z,0,.88),(0,z,cut,1)]):
   row=ring(f,h,delta,tint(c,g))
   if not prev:
    if not foot:self.poly(row[::-1],m)
    else:
     edge=ring(u*.152,-z,0,tint(c,.72));deep=ring(u*.152,z-b-.104*u,0,tint(c,.56))
     self.join(edge,row,m)
     self.join(edge,deep,m,flip=True);self.poly(deep[::-1],m)
   self.join(prev,row,m);prev=row
  self.poly(prev,m)
  if pins:
   if isinstance(pins,tuple):
    k,j=pins; centers=[(i-(k-1)/2,l-(j-1)/2)for i in range(k)for l in range(j)]
   else:centers=pins
   for dx,dy in centers:
    self.pin(t(V((dx*u,dy*u,z))),c,m,u,A,n,e=e)
  if foot:
   k,j=round(L/u),round(W/u)
   if min(k,j)>=2:
    for i in range(k-1):
     for l in range(j-1):
      self.barrel(t(V(((i+1-k*.5)*u,(l+1-j*.5)*u,-z))),[(0,.408*u),(H-.107*u,.408*u),(H-.107*u,.308*u),(0,.308*u),(0,.408*u)],tint(c,.806),m,A=A,n=n,solid=False,part=False)
   elif max(k,j)>=2:
    for i in range(max(k,j)-1):
     x0=(i+1-max(k,j)*.5)*u
     self.barrel(t(V(((x0 if j==1 else 0),(x0 if k==1 else 0),-z))),[(0,.154*u),(H-.104*u,.154*u)],tint(c,.821),m,A=A,n=n,part=False)
  return self
 def brick(self,p,x,y,h,c,m=None,pins=True,u=U,a=0,A=None,b=None,e=0,tag=None,foot=False,n=12):
  # p = centre of the footprint, *bottom* elevation. h in plates.
  d=V((0,0,h*.2*u))
  p=V(p)+(A@d if A is not None else d)
  if pins is True:pins=(x,y)
  kind=tag or ('薄板' if h==1 and pins else '平板' if h==1 else '积木')
  if type(x)==int and type(y)==int and not tag:kind+=' '+str(x)+'×'+str(y)
  return self.block(p,((x-.024)*u,(y-.024)*u,(h*.4-.009)*u),c,m,a,pins,u,b,e,A,tag=kind,foot=foot,n=n)
 def beambrick(self,q,j,w,h,c,m=None,b=None,t=0,tag='梁',pins=None,u=U):
  # along local +Y. The top studs point outwards from a roof or deck.
  p,d=V(q),V(j);r=(d-p).normalized()
  x=r.cross(up if abs(r.z)<.99 else ey).normalized()
  z=x.cross(r)
  A=MX((x,r,z)).transposed()
  if t:A=A@TURN(t,3,'Y')
  self.block((p+d)*.5,(w,(d-p).length,h),c,m,b=b,A=A,tag=tag,pins=pins,u=u)
 def barrel(self,p,profile,c,m=None,n=16,A=None,e=0,solid=True,smooth=True,part=True,tag='圆件'):
  if part:self.piece(tag)
  p=V(p);old=None
  xy=circle(n)
  for row in profile:
   z,r=row[:2];co=row[2] if len(row)>2 else c
   if A is None:bottom=[self.vert((p.x+r*x,p.y+r*y,p.z+z),co,e)for x,y in xy]
   else:bottom=[self.vert(p+A@V((r*x,r*y,z)),co,e)for x,y in xy]
   if old is None and solid:self.poly(bottom[::-1],m)
   self.join(old,bottom,m,smooth=smooth);old=bottom
  if solid:self.poly(old,m)
 def drum(self,p,r,h,c,m=None,n=18,A=None,b=None,e=0,pin=False,tag='圆砖',u=U):
  if b is None:b=min(r*.115,h*.22,.035*u)
  self.barrel(p,[(0,r-b,tint(c,.77)),(b,r),(h-b,r),(h,r-b)],c,m,n,A,e,tag=tag)
  if pin:
   self.pin(V(p)+(A@up if A is not None else up)*h,c,m,u,A,n,pin=='hole',e)
 def rodkit(self,p,q,r,c,m=None,n=10,e=0,tag='杆件'):
  self.drum(p,r,(V(q)-V(p)).length,c,m,n,A=basis(V(q)-V(p)),e=e,tag=tag)
 def finish(self,*args,**kw):
  obj=super().finish(*args,**kw)
  if not self.starts:self.starts=[0];self.labels=[self.name]
  count=len(self.starts)
  repeat=np.diff(np.asarray(self.starts+[len(self.points)],dtype=np.int32))
  assert np.min(repeat)>0 and count<65536,(self.name,repeat.min())
  attr=obj.data.attributes.new('Piece',type='INT',domain='POINT')
  attr.data.foreach_set('value',np.repeat(np.arange(1,count+1,dtype=np.int32),repeat))
  obj.data['part_list']=json.dumps(self.labels,ensure_ascii=False,separators=(',',':'))
  obj.data['part_count']=count
  obj.data['pins']=self.pins
  return obj
