"""Xiaoyingzhou, winter after the moon season. The three lanterns are hollow:
a ray passes through each circular opening, not a decal or a black disc.
Island walkways and the lantern centres use the ODbL database in art/site.
"""
from studio import *
import studio as st
from blocks import Kit,basis,ABS,axes
pond=lake['pond']

def stone_lantern():
 m=Kit('Five openings',STONE)
 m.piece('石塔台座')
 ash='6c7780';tuff='94a1a4'
 # Part of the plinth sits below the normalized lake surface.
 m.lathe([(-.74,.449),(-.078,.452),(.032,.397),(.077,.393),(.106,.382),(.159,.357),
  (.184,.337),(.216,.288),(.269,.266),(.316,.303),(.346,.236)],ash,STONE,30,f=.025)
 m.lathe([(.113,.356),(.139,.372),(.156,.331)],'818582',STONE,30)
 R=.369
 z=.598
 phi=.908
 def point(a,b,t=0):
  return unit(a)*((R+t)*cos(b))+up*(z+(R+t)*sin(b))
 # Polar coordinates map each hole annulus onto a spherical patch. The
 # outermost four edges coincide with both neighbours and the stone rims.
 for face in range(5):
  m.piece('五孔球腹')
  centre=tau*face/5-.37
  prev=None
  brick=C([ash,'797066','7e7565','8a8278'])
  for ring in range(10):
   row=[]
   for v in range(32):
    t=tau*v/32;cx=cos(t);cy=sin(t)
    x=pi/5*cx/max(abs(cx),abs(cy));y=phi*cy/max(abs(cx),abs(cy))
    f=clip((ring-4)/5)
    u=(.188 if ring<3 else .204 if ring==3 else .229)
    a=centre+cx*u*(1-f)+x*f;b=cy*u*(1-f)+y*f
    depth=[-.069,-.019,.008,.016,.008,0,0,0,0,0][ring]
    p=point(a,b,depth)
    color=['2d2c27','473931','ab987d','c8b499','948679'][ring] if ring<5 else brick
    if b>.65:color=blend(color,'ddeaf3',ease((b-.65)*4.1)*.865)
    row.append(m.vert(p,tint(color,U(.949,1.053))))
   if prev:m.join(prev,row,STONE,True,True,True)
   prev=row
  # A shallow inside surface and the return of the cut reveal.
  prev=None
  for k in range(5):
   row=[]
   for v in range(32):
    t=tau*v/32;cx=cos(t);cy=sin(t)
    x=pi/5*cx/max(abs(cx),abs(cy));y=phi*cy/max(abs(cx),abs(cy))
    f=k/4
    row.append(m.vert(point(centre+cx*.188*(1-f)+x*f,cy*.188*(1-f)+y*f,-.069),'443c34'))
   if prev:m.join(prev,row,STONE,True)
   prev=row
  # A clear through-hole with a smooth, concentric outer collar.
  A=basis(unit(centre))
  axis=unit(centre)
  m.piece('透月环')
  prev=None
  for h,r,c in [(.344,.119,ash),(.38,.119,tuff),(.387,.11,'c6cbd0'),(.387,.081,tuff),(.366,.069,'566773')]:
   row=[m.vert(axis*h+up*z+A@unit(tau*j/28)*r,c)for j in range(28)]
   m.join(prev,row,STONE,True);prev=row
  u=unit(centre+pi/5)
  for sign in (-1,1):
   n=(u+up*.307*sign).normalized()
   m.drum(up*z+n*.356,.049,.032,'859194',STONE,14,basis(n),b=.004,tag='圆钉')
 m.piece('塔盖')
 m.lathe([(.851,.241),(.882,.291),(.911,.371),(.932,.385),(.948,.376),(.977,.284),(1.033,.187)],tuff,STONE,30)
 m.lathe([(.938,.386),(.964,.378),(.999,.251),(1.034,.213)],dust,POWDER,30,f=.018)
 for k in range(12):m.pin(unit(tau*k/12)*.309+up*.971,snow,POWDER,.143,n=12)
 m.piece('腰檐')
 m.lathe([(1.005,.197),(1.034,.238),(1.065,.211),(1.083,.208)],ash,STONE,12)
 for j in range(6):
  a=(j+.5)*tau/6
  m.piece('塔柱')
  m.lathe([(1.068,.053),(1.095,.044),(1.22,.043),(1.239,.057)],tuff,STONE,8,unit(a)*.165)
 m.piece('上檐')
 m.lathe([(1.218,.2),(1.232,.258),(1.259,.319),(1.304,.301),(1.326,.211),(1.365,.154)],ash,STONE,24)
 m.lathe([(1.276,.316),(1.3,.329),(1.34,.24),(1.377,.157)],snow,POWDER,24,f=.023)
 m.lathe([(1.347,.134),(1.366,.155),(1.381,.151),(1.404,.117)],ash,STONE,24)
 for k in range(10):m.pin(unit(tau*k/10)*.259+up*1.327,snow,POWDER,.112,n=12)
 m.piece('葫芦宝顶')
 m.ovoid(up*1.51,(.176,.176,.143),tuff,STONE,24,13)
 m.ovoid(up*1.706,(.128,.128,.121),tuff,STONE,24,13)
 m.lathe([(1.739,.114),(1.794,.078),(1.854,.043),(1.946,.038),(1.974,.047)],ash,STONE,18)
 m.drum(up*1.962,.059,.038,snow,POWDER,18,pin=True,u=.123,tag='顶雪')
 # Partial caps after wind erodes the far side.
 for center,r,h in [(1.51,.177,.148),(1.706,.131,.125)]:
  m.lathe([(center+h*t,r*sqrt(1-t*t)) for t in [.33,.411,.563,.72,.791,.916,.982]],dust,POWDER,18,p=(.005,.003,.012),f=.042)
 return m

def hall(m,p,a,r,lit=False,detailed=True):
 # Small open halls inspired by the arcaded roofs in period landscape painting.
 m.local(p,a,r)
 if hasattr(m,'piece'):m.piece('水榭')
 m.box((0,0,-2.261),(9.412,7.464,6.273),'4c4642',STONE)
 m.box((0,0,1.283),(9.9,7.94,1.217),'857e71',STONE)
 m.box((0,0,1.892),(10.1,8.2,.231),snow,POWDER)
 m.box((0,.456,3.232),(7.41,4.975,2.683),'762921',LACQUER)
 for side in (-1,1):
  for x in (-4.,-2.,0.,2.,4.):
   j=V((x,3.29*side,0))
   m.disc(j+up*2.093,.29,.342,'998d77',STONE,7)
   m.rod(j+up*2.2,j+up*4.787,.178,'912820',LACQUER,8)
   if x<3.9:
    c=(x+1,2.979*side,3.365)
    m.box(c,(1.574,.113,1.72),'ffb865' if lit else '433638',WOOD,a=0,e=.763 if lit else 0)
    if detailed:
     m.box(c,(.114,.143,1.735),'682421',LACQUER)
     m.box(c,(1.576,.153,.126),'682421',LACQUER)
  m.box((0,side*3.312,4.698),(9.995,.326,.532),'764432',WOOD)
 m.box((0,0,5.098),(10.312,7.634,.423),'18404a',WOOD)
 # A continuous curved roof with snow, rolled ridge and upturned corners.
 for side in (-1,1):
  prev=None
  for i in range(7):
   t=i/6.;row=[]
   for j in range(15):
    x=j/7.-1
    y=side*t*4.986
    z=7.583-3.537*t+1.258*t*t+.915*abs(x)**6*(.482+t*.563)
    tint0=C(['c9d7df','e2ebf0','dae6ed'])
    px=V((x*(3.873+t*2.356),y,z))
    if hasattr(m,'pin') and i in (2,4,5) and j not in (0,14) and ((i+j)%3!=1):
     m.pin(px-up*.031,tint0,POWDER,.639,axes(0,-side*(.571-.295*t)),n=8)
    row.append(m.vert(px,tint0))
   if prev:m.join(prev,row,POWDER,True,False,side<0)
   prev=row
  def hip(x):return V((x*6.229,4.986*side,5.235+.956*abs(x)**6))
  m.tube([hip(j/7-1) for j in range(15)],.182,'126269',WOOD,6)
  m.tube([hip(j/7-1)+up*.136 for j in range(15)],.117,snow,POWDER,5)
 m.tube([(x*.631,0,7.62+.615*abs(x/7)**6) for x in range(-7,8)],.214,slate,STONE,7)
 m.tube([(x*.631,0,7.811+.615*abs(x/7)**6)for x in range(-7,8)],.139,dust,POWDER,6)
 m.local()

def walkway():
 m=Kit('Red galleries',STONE)
 for k,line in pond['piers'].items():
  causeway=int(k)in (331627804,331627805,30086291,1583945891)
  prev=None
  for idx,(A,B) in enumerate(zip(line,line[1:])):
   p=V((*local(*A),0));q=V((*local(*B),0))
   u=q-p;length=u.length;u.normalize()
   a=atan2(u.y,u.x)
   perp=up.cross(u);w=1.442 if not causeway else 2.115
   n=ceil(length/2.346)
   def point(t):
    h=1.827+(.927*sin(pi*t)**2 if not causeway and length>12 else 0)
    return p.lerp(q,t)+up*h
   for j in range(n):
    b=point(j/n);c=point((j+1)/n);d=c-b
    v=d.normalized()*.098
    h=3.467 if causeway else .479
    m.piece('水榭连桥')
    m.beam(b-v-up*h*.5,c+v-up*h*.5,w*2,h,'717672',STONE)
    m.beam(b-v,c+v,w*2+.086,.185,dust,POWDER)
    for sign in (-1,1):
     side=perp*sign*(w-.171)
     first=b+side;next=c+side
     if j%2==0 and not causeway:m.rod(first-up*3,first,.221,'675e53',STONE,6)
     m.box(first+up*.486,(.204,.204,1.254),'91382a',LACQUER,a)
     m.block(first+up*1.146,(.27,.27,.177),snow,POWDER,a,pins=(1,1),u=.247,n=8,tag='望柱雪钉')
     for z in (.37,.891):
      m.beam(first+up*z,next+up*z,.176,.189,'a93a2d',LACQUER)
     m.beam(first+up*1.045,next+up*1.045,.216,.129,snow,POWDER)
     if j%2==0:m.pin(first.lerp(next,.5)+up*1.105,snow,POWDER,.212,n=8)
 # The precise positions and size of the Ming monastic buildings aren't known.
 # Avoid presenting Qing or modern named structures as surviving Ming ones.
 for x,y,r,a in [(124,-796,.821,1.07),(110,-831,1.182,1.07),(140,-763,.968,1.23),(103,-859,1.739,1.032),(93,-868,1.034,1.063),(114,-852,1.023,1.05),(139,-685,1.329,-.331),(-49,-811,1.033,-.46),(48,-947,.958,-.28)]:
  hall(m,(*local(x,y),.011),a-north,r,lit=r>=1.16)
 m.finish()
def all():
 group('01d · 放生池 | 湖中有湖')
 band('basin')
 random.seed(1621)
 for i,xy in enumerate(pond['stones'].values()):
  p=(*local(*xy),0)
  if i==0:stone_lantern().finish(p)
  else:put('Five openings',p,0)
 walkway()
