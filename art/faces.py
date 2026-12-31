"""Five original, pad-printed toy portraits. Each mouth follows the jaw
weight of the dialogue track. No raster texture, each mark hugs the cylinder."""
from studio import *
from blocks import Kit,U as S,ABS,axes,basis,jade,gilt,ruby,oxide,pearl,deep,night,coal,ochre,nut,aqua,yellow,white
ROLES=('guest','friend','child','ferryman','traveller')
skin=['ffca29','ffbf26','ffd035','ffbb19','ffcb2c']
ink='20191c'
RADIUS=.226

def print_face(m,role):
 idx=ROLES.index(role)
 old=role=='ferryman'
 kid=role=='child'
 joyous=role=='guest'
 c=skin[idx]
 r=RADIUS
 m.drum((0,0,-.04),.125,.076,c,SKIN,n=32,b=.009)
 m.barrel((0,0,0),[(.013,.182),(.018,.194),(.035,.216),(.05,.225),(.064,r),(.329,r),(.342,.224),(.36,.21),(.386,.181)],c,SKIN,n=48,tag='圆筒印花头')
 m.forced=True
 m.pin((0,0,.386),c,SKIN,S*1.15,n=28,open=True)
 # Cylindrical pad-print coordinates, measured in metres along the mould.
 def point(x,z,offset):
  a=x/r
  return (sin(a)*(r+offset),-cos(a)*(r+offset),z)
 def strip(xs,bottom,top,col,h=.0021,steps=1,weights=lambda t,y:0):
  prev=None
  for x in xs:
   a=bottom(x);b=top(x)
   row=[m.vert(point(x,a+(b-a)*j/steps,h),col,0,0,weights(x,j/steps)) for j in range(steps+1)]
   if prev:m.join(prev,row,INK,False,False,True)
   prev=row
 def ellipse(x,z,A,B,col,depth=.0022):
  n=16
  vs=[x-A*cos(i*pi/n) for i in range(n+1)]
  def rad(a):return B*sqrt(max(.0002,1-((a-x)/A)**2))
  strip(vs,lambda t:z-rad(t),lambda t:z+rad(t),col,depth,steps=2)
 def arc(a,b,c,d,r0,col,offset=.003,k=19,jaw=0):
  pp=bez((a[0],0,a[1]),(b[0],0,b[1]),(c[0],0,c[1]),(d[0],0,d[1]),k)
  prev=None
  for i,p in enumerate(pp):
   v=(pp[min(k,i+1)]-pp[max(0,i-1)]).normalized()
   y=V((-v.z,0,v.x))
   rr=r0*(.235+.765*sin(i*pi/k)**.595)
   row=[m.vert(point(q.x,q.z,offset),col,0,0,jaw*(.2+.8*sin(pi*i/k))) for q in(p-y*rr,p+y*rr)]
   if prev:m.join(prev,row,INK,False,False,True)
   prev=row
 dark='50463b' if old else ink
 for s in [-1,1]:
  a=s*(.099 if kid else .092)
  z=.206 if not old else .209
  if old:
   arc((a-.037,.208),(a-.017,.228),(a+.019,.228),(a+.038,.205),.009,ink)
   arc((a-.022,.19),(a,.193),(a+.012,.192),(a+.027,.188),.003,'b17126')
  else:
   ellipse(a,z,.0225 if kid else .0198,.028 if kid else .024,ink)
   ellipse(a-.005,z+.01,.0074,.0086,'fff8e2',.0037)
   if joyous or kid:arc((a-.032,.226),(a-.029,.241),(a+.014,.256),(a+.032,.23),.0045,ink)
  bias=.012 if s<0 and (joyous or old) else 0
  arc((s*.044,.253+bias),(s*.064,.275+bias),(s*.101,.277+bias),(s*.146,.249),.012 if not kid else .006,dark,.004)
  if kid or joyous:
   ellipse(.135*s,.173,.024,.0083,'ee833e',.0027)
   for i in range(2):ellipse(s*(.175+.013*i),.163+.012*i,.0034,.0039,'ba5730',.0027)
  if old:
   arc((.154*s,.204),(.173*s,.215),(.184*s,.211),(.192*s,.21),.0038,dark)
   arc((.154*s,.19),(.169*s,.193),(.176*s,.191),(.184*s,.184),.0038,dark)
  if not kid:
   # Each character has different brows, moustache and side prints.
   if not joyous:
    arc((s*.006,.147),(s*.04,.165),(s*.065,.144),(s*.108,.124),.012 if old else .011,dark,.00325)
    arc((s*.018,.139),(s*.039,.153),(s*.071,.128),(s*.099,.117),.0068,dark,.00345)
   if old or role=='friend':
    arc((s*.216,.198),(s*.156,.124),(s*.154,.051),(s*.013,.046),.0134,dark,.0024)
    arc((s*.165,.109),(s*.122,.074),(s*.095,.067),(s*.034,.058),.007,dark,.00255)
   if not old:
    arc((s*.269,.34),(s*.282,.252),(s*.24,.242),(s*.222,.144),.026,ink,.00284)
 # A dark mouth and a narrow white enamel upper row, nested in the cylindrical surface.
 width=[.078,.056,.066,.061,.058][idx]
 z0=[.121,.093,.123,.099,.093][idx]
 height=[.034,.008,.029,.011,.01][idx]
 def v(t):return max(0,1-t*t/(width*width))
 line=[(i/24-1)*width for i in range(49)]
 def lo(t):return z0-height*v(t)**.668
 def hi(t):return z0+(.007 if not old else .004)*v(t)-(.007 if joyous else .002)*v(t)**.43
 strip(line,lo,hi,ink,.004,6,lambda t,a:(1-a)**.793*v(t)**.416)
 if joyous or kid:strip(line[3:-3],lambda t:hi(t)-.0116*v(t),hi,pearl,.0057,2)
 if old or role in ['traveller','friend']:
  arc((-.034,.069),(-.026,.052),(.026,.051),(.034,.069),.0062,dark,.0031,jaw=.36)
 m.forced=False

def hat(m,role):
 old=role=='ferryman'
 if old:
  # Stacked straw-coloured dishes, a centre socket, and a white asymmetric cap.
  m.barrel((0,0,0),[(.333,.225),(.343,.241),(.292,.477),(.288,.56),(.308,.557),(.482,.182),(.485,.172)],'ae6526',ABS,36,tag='笠檐')
  for i,(z,r,c) in enumerate([(.296,.561,'8c4121'),(.318,.52,'e29a32'),(.367,.426,'bb6822'),(.418,.315,'efa839')]):
   m.drum((0,0,z),r,.026,c,n=36,b=.007,tag='笠圈')
  m.barrel((0,0,0),[(.478,.195),(.504,.19),(.573,.119),(.582,.105)],ochre,n=20,tag='笠顶')
  for i in range(12):
   d=unit(i*pi/6)
   m.rodkit(d*.195+up*.484,d*.539+up*.318,.0098,'ecaf47',ABS,n=6)
  m.drum((0,0,.58),.111,.033,snow,POWDER,n=20,pin='hole',u=.237)
  for x,y,h,s in [(-.17,.189,.453,.112),(-.316,.162,.407,.105),(.156,-.22,.444,.103),(.368,.236,.375,.079),(.418,.067,.361,.06)]:
   d=V((x,y,.52)).normalized()
   m.drum((x,y,h),s,.042,snow,POWDER,n=12,A=basis(d),pin=(s>.096),u=.169)
  # temple locks
  for s in (-1,1):
   m.block((.213*s,.022,.238),(.059,.21,.215),'544238',b=.021,tag='鬓发')
  return
 if role=='child':
  m.barrel((0,0,0),[(.279,.227),(.299,.234),(.377,.23),(.421,.207),(.46,.138),(.47,.093)],night,n=32,tag='童髻')
  for i in range(6):
   m.block(((i-2.5)*.051,-.19+.032*abs(i-2.5),.296+.009*(i%2)),(.053,.109,.089-.008*(i%2)),night,b=.01,tag='额发')
  for s in (-1,1):
   d=V((s*.76,-.09,.64));A=basis(d)
   q=V((s*.161,.014,.368))
   m.drum(q,.103,.071,ruby,A=A)
   m.drum(q+d*.069,.109,.115,night,n=16,A=A,b=.021,pin=True,u=.215,tag='圆髻')
   m.drum(q-ey*.112,.038,.035,ochre,n=12,A=axes(0,pi/2))
   m.block((s*.21,.053,.242),(.103,.208,.214),night,b=.018)
  return
 c='172336' if role=='guest' else '4a241f' if role=='friend' else '203244'
 hair='151923'
 # Clip-on back of the hair moulding, open at the face.
 m.piece('发套')
 old=None
 for k,(r,z)in enumerate([(.231,.077),(.251,.105),(.254,.262),(.235,.368)]):
  row=[]
  for i in range(29):
   a=-.192+(pi+.384)*i/28
   row.append(m.vert((cos(a)*r,sin(a)*r,z+.093*abs(cos(a))**6 if k<2 else z),hair))
  m.join(old,row,ABS,True,False);old=row
 if role=='guest':
  m.barrel((0,0,0),[(.299,.237),(.311,.247),(.365,.247),(.391,.238)],'101c27',n=28,tag='巾檐')
  m.lathe([(.337,.242,.255),(.38,.255,.258),(.585,.213,.247),(.603,.207,.232),(.606,.197,.219)],c,ABS,8,a=pi/8,smooth=False)
  for i in (-1,1):
   m.beambrick((.166*i,.14,.377),(.273*i,.32,.125),.094,.043,night,b=.009)
   m.rodkit((i*.176,-.175,.362),(i*.142,-.171,.581),.014,'344b5b')
  m.drum((0,0,.601),.104,.028,c,pin='hole',u=.247)
 else:
  m.barrel((0,0,0),[(.302,.235),(.325,.251),(.359,.251),(.377,.236),(.453,.202),(.512,.119),(.521,.102)],c,n=28,tag='六合帽')
  for i in range(6):
   d=unit(pi*i/3+pi/6)
   m.rodkit(up*.376+d*.232,up*.456+d*.204,.011,coal)
   m.rodkit(up*.456+d*.204,up*.514+d*.104,.011,coal)
  m.drum((0,0,.51),.092,.052,gilt,BRONZE,pin=True,u=.21)
  m.drum((0,0,.557),.083,.078,jade if role=='traveller' else ruby,ABS,n=20,b=.019)
  m.drum((0,0,.316),.255,.051,hair,n=30)
 for i in (-1,1):
  m.block((i*.233,.006,.237),(.036,.127,.171),hair,b=.012)
 m.drum((0,-.243,.347),.053,.024,gilt,BRONZE,n=16,A=axes(0,pi/2))
 m.drum((0,-.268,.347),.038,.015,aqua if role!='friend' else ruby,ABS,n=16,A=axes(0,pi/2))
def make(role,p,a,mag=1,offset=0):
 m=Kit('Face | '+role,SKIN)
 print_face(m,role)
 hat(m,role)
 o=m.finish(p,a+offset,mag,track=role+'.face')
 if role in ('ferryman','guest'):
  o.shape_key_add(name='静 · Rest')
  jaw=o.shape_key_add(name='语 · Jaw')
  for i,(_,_,weight)in enumerate(m.attr):
   if weight:jaw.data[i].co+=V((0,.00221,-.0204))*weight
 return o
