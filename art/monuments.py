"""Two pagodas seen from the water. The old southern brick core is modelled
from the description in 西湖梦寻 and photographs taken before 1924. The northern
spire uses the present tower as a dimensional reference. Neither is a survey.
"""
from studio import *
from pond import hall
from blocks import Kit,basis,ABS,gilt,deep
grey='799095'
pewter='545957'
brick='724f39'
def plinth(m,w):
 m.piece('八角台基')
 m.lathe([(-15,w*1.039),(-1,w*1.047),(-.408,w),(.63,w),(.644,w*1.053),(.854,w*1.041),(.998,w*.947)],'635e53',STONE,8,smooth=False)
 m.lathe([(.794,w*1.049),(.965,w*1.066),(1.057,w*.983)],snow,POWDER,8,smooth=False)
def slit(m,angle,z,w,h,gap,depth,material):
 m.piece('塔门拱顶')
 side=unit(angle)
 wing=up.cross(side)
 def loc(x,y,d=0):
  return side*(w+d)+wing*x+up*(z+y)
 # Recesses in masonry. The opening is built as a narrow vaulted passage.
 stones=11
 r=gap*.5
 rim=h-r
 poly=[loc(-r,0,-depth),loc(r,0,-depth)]+[loc(r*cos(j*pi/stones),rim+r*sin(j*pi/stones),-depth)for j in range(stones+1)]
 m.planar(poly,'1b2224',STONE)
 for sign in [-1,1]:
  m.face([loc(sign*r,0,-depth),loc(sign*r,0),loc(sign*r,rim),loc(sign*r,rim,-depth)],'463729',STONE,flip=sign==1)
  m.face([loc(sign*r,0,.029),loc(sign*r,rim,.027),loc(sign*(r+.19),rim,.026),loc(sign*(r+.19),0,.03)],material,STONE,flip=sign<0)
 for j in range(stones):
  a,b=pi*j/stones,pi*(j+1)/stones
  pt=lambda t,q=0,d=0:loc((r+q)*cos(t),rim+(r+q)*sin(t),d)
  m.face([pt(a),pt(a,0,-depth),pt(b,0,-depth),pt(b)],'39342e',STONE)
  m.face([pt(a,0,.032),pt(b,0,.03),pt(b,.179,.024),pt(a,.179,.022)],tint(material,U(.68,1.18)),STONE)
 return rim,r

def bao(m):
 plinth(m,5.628)
 m.lathe([(1.,4.731),(1.411,4.669),(1.462,4.807),(1.603,4.819),(1.84,4.49)],'8a8173',STONE,8,smooth=False)
 z=1.84
 w=4.436
 # Seven octagonal tiers taper to a metal finial. The memorial plaque
 # on the modern tower and contemporary railings are intentionally omitted.
 for j,h in enumerate([8.12,5.35,4.776,4.216,3.922,3.697,3.519]):
  a0=pi/8
  radius=w*cos(a0)
  breadth=w*sin(a0)
  m.piece('叠涩座')
  tone=tint(grey,1.-j*.026)
  m.lathe([(z,w*.989),(z+.19,w*1.018),(z+.256,w),(z+.492,w*.99)],'645948',STONE,8,smooth=False)
  # Flat grey masonry bond with just enough irregularity to break up a level.
  rows=round(h/.416)
  for k in range(8):
   angle=k*tau/8+a0
   axis=unit(angle)
   tangent=up.cross(axis)
   m.local(axis*(radius-.047),angle)
   for l in range(rows):
    left=-breadth
    right=breadth
    p=l/rows
    n=3+l%2
    for index in range(n):
     size=2*breadth/n
     x=left+size*(index+.5)
     m.block((-.11-p*.071,x,z+(l+.53)*h/rows),(.194,size-.016,h/rows-.006),tint(tone,U(.868,1.137)),b=.027,tag='青砖')
   m.local()
   m.piece('倚柱与窗龛')
   # Buttresses at the eight dividing arrises.
   m.rod(unit(k*tau/8)*(w-.07)+up*z,unit(k*tau/8)*(w-.193)+up*(z+h),.217,'87837c',STONE,6,.167,smooth=False)
   span=.583*breadth
   d=min(h*.472,2.123)
   origin=z+.243*h
   if (j+k)%2==0:
    m.box(axis*(radius-.018)+up*(origin+d*.472),(.191,span*.817,d*.973),'212831',STONE,angle)
    for sign in (-1,1):
     m.box(axis*(radius+.059)+tangent*(sign*span*.454)+up*(origin+.5*d),(.227,span*.161,d*1.086),grey,STONE,angle)
     m.box(axis*(radius+.044)+up*(origin+(.5+.5*sign)*d),(.315,span*1.31,.193),'66665f',STONE,angle)
    m.box(axis*(radius+.184)+up*(origin+d+.104),(.171,span*1.199,.096),snow,POWDER,angle)
   else:
    # Shallow carved double panels, instead of apertures on every face.
    m.box(axis*(radius-.053)+up*(origin+d*.54),(.074,1.091*span,d*.817),'5c554c',STONE,angle)
    for sign in (-1,1):
     m.box(axis*(radius+.003)+tangent*sign*span*.246+up*(origin+d*.526),(.103,.443*span,d*.672),tone,STONE,angle)
  m.piece('八棱塔檐')
  t=z+h
  m.lathe([(t-.387,w-.135),(t-.304,w+.116),(t-.18,w+.124),(t-.117,w+.431),(t+.034,w+.472),(t+.277,w-.083)],'23525b',STONE,8,smooth=False)
  m.lathe([(t+.018,w+.489),(t+.094,w+.414),(t+.286,w-.049)],dust,POWDER,8,smooth=False)
  # Small projecting brick brackets on each side.
  for k in range(8):
   angle=k*tau/8+a0
   axis=unit(angle)
   for i in range(4):
    pt=axis*(radius+.195)+up.cross(axis)*(i-1.5)*breadth*.47+up*(t+.178)
    m.pin(pt,snow,POWDER,min(.63,breadth*.408),n=10)
   for side in (-1,1):
    p=axis*(radius+.395)+up.cross(axis)*side*breadth*.69+up*(t-.071)
    m.pin(p,'d89945',BRONZE,.475,basis(axis),n=10)
   m.piece('出跳')
   m.local(axis*radius,angle)
   for side in [-1,0,1]:
    m.box((.113,breadth*side*.709,t-.428),(.337,.353,.506),'766352')
    m.box((.226,breadth*side*.709,t-.265),(.363,.535,.177),grey)
   m.local()
  z+=h;w*=.914
 m.piece('刹座')
 top=45.30
 m.lathe([(z,w*1.059),(z+1.976,w*.636),(z+2.181,w*.558)],grey,STONE,8,smooth=False)
 m.lathe([(z+.088,w*1.062),(z+2.121,w*.609)],dust,POWDER,8,smooth=False)
 z+=2.134
 m.disc(up*(z+.111),1.462,.237,'685648',BRONZE,16)
 m.rod(up*(z-.333),up*top,.436,'625447',BRONZE,16,.089)
 for j in range(8):
  a=z+.383+(top-z-.969)*j/8
  v=1.136-.059*j
  m.drum(up*(a-.073),v,.131,'b68038',BRONZE,22,tag='相轮')
  m.disc(up*(a+.081),v*.98,.054,dust,POWDER,18)
 m.ovoid(up*(top-.674),(.346,.346,.451),gilt,BRONZE,12,6)
 m.drum(up*(top-.28),.232,.222,'dc8d25',BRONZE,n=16,pin=True,u=.48,tag='宝珠')

def lei(m):
 # A fire-stripped, stepped brick structure. The lower podium spans about
 # 38 m at its eight corners. The exact lost height is not asserted here.
 plinth(m,18.18)
 w=11.57;z=1.054
 for j,h in enumerate([9.17,8.88,7.884,7.248,5.816]):
  wide=w*cos(pi/8);half=w*sin(pi/8)
  for k in range(8):
   angle=(k+.5)*tau/8
   arm=unit(angle)
   gap=2.266-.138*j
   high=h*(.732 if j==0 else .773)
   start=z+.146
   rim=high-gap*.5
   m.local(arm*wide,angle)
   # The side is built up in courses. Joints, fractured corners and arched
   # openings form a single silhouette, including the view through the tower.
   rows=round(h/.471)
   for l in range(rows):
    y=(l+.48)*h/rows
    c=y-.146
    edge=gap*.5 if c<rim else sqrt(max(0,.25*gap*gap-(c-rim)**2))
    for s in [-1,1]:
     v=edge
     while v<half-.012:
      remaining=half-v
      width=min(remaining,U(.592,1.589))
      if remaining-width<.284:width=remaining
      height=h/rows
      depth=U(-.061,.098)
      span=width-.009
      if c>high and v==0:span+=.019
      if j==4 and l>=rows-2 and U(0,1)<.39:
       v+=width;continue
      tone=tint(C(['973e24','ac4f35','824431','984830']),U(.795,1.14))
      q=(depth-.502,s*(v+.5*width),z+y)
      if (k+l)%3==0 or (v==edge and v>.14):
       m.block(q,(1.066,span,height+.008),tone,b=.032,tag='塔心砖')
      else:
       m.piece('塔心砖');m.box(q,(1.066,span,height-.012),tone)
      v+=width
   m.local()
   slit(m,angle,start,wide+.114,high,gap,1.181,'916345')
   for s in [-1,1]:
    base=arm*(wide-.068)+up*z+up.cross(arm)*(s*half*.706)
    m.piece('柱础')
    m.rod(base,base+up*(h-.226),.534,'6f503b',STONE,6,.486,smooth=False)
    for n in range(3):
     pos=base+up*(h-.556*n-.329)
     m.box(pos,(1.48+.152*n,1.128-.15*n,.287),C(['89684b','745948','705640']),STONE,angle)
     if j<4:m.box(pos+up*.212,(1.478,1.197-.147*n,.158),dust,POWDER,angle)
   for n in range(7):
    pos=arm*(wide+.016)+up.cross(arm)*((n-3)*half*.244)+up*(z+h-.68)
    m.box(pos,(.821,.543,.52),C(['755547','79533a','8b6c52']),STONE,angle)
   if j==4:
    bump=U(.22,.786)+(.77+.68*sin(angle*3.476))
    for n in range(6):
     pos=arm*(wide-.51)+up.cross(arm)*((n-2.5)*half/3)
     ht=bump*U(.372,1.685)
     m.box(pos+up*(z+h+.5*ht-.614),(1.87,half*.369,ht+1.211),tint('715542',U(.744,1.233)),STONE,angle)
     m.block(pos+up*(z+h+ht+.115),(1.988,half*.381,.229),dust,POWDER,angle,pins=(3,2),u=.535,n=8,b=.048,tag='残垣覆雪')
  if j<4:
   m.piece('层檐')
   m.lathe([(z+h-.49,w-.117),(z+h-.287,w+.692),(z+h-.152,w+.599),(z+h,w-.28)],brick,STONE,8,smooth=False)
   m.lathe([(z+h-.197,w+.64),(z+h-.056,w+.552),(z+h+.146,w-.68)],dust,POWDER,8,smooth=False)
   for k in range(8):
    v=unit((k+.5)*tau/8)
    for i in range(8):m.pin(v*(wide+.164)+up.cross(v)*half*(i-3.5)*.218+up*(z+h-.029),snow,POWDER,.625,n=8)
  w*=.914;z+=h

def all(sampler):
 group('01e · 南北二塔 | 保俶与雷峰')
 band('basin')
 random.seed(1594)
 for name,key,func in [('Baochu','保俶塔',bao),('Leifeng','雷峰塔',lei)]:
  p=lake['marks'][key]
  z=sampler(*p)
  m=Kit(name)
  func(m)
  m.finish((*local(*p),z+.291))
  import terrace
  terrace.hill(name,p,z+.291,5.628 if name=='Baochu' else 18.18,name=='Leifeng')
 # A handful of roof clusters at the foot of the two pagodas and on Gushan.
 # These are period atmosphere, not georeferenced historical structures.
 for name,id,sites in [
  ('Retreat','保俶塔',[(14,-21,1.03),(6,-22,.81),(-6,-21,.973),(-17,-15,.97)]),
  ('Hermitage','孤山',[(-19,-37,1.482),(-34,-29,1.31),(-28,-47,1.139),(48,-28,1.466),(-86,16,.824),(132,-26,1.421),(219,-22,1.393),(-158,77,1.2)]),
  ('South ridge','雷峰塔',[(49,-25,1.56),(71,-20,1.232),(62,-33,1.461)])]:
  x,y=lake['marks'][id]
  m=Kit(name,WOOD)
  for k,(a,b,s) in enumerate(sites):
   e,n=x+a,y+b
   z=sampler(e,n)
   hall(m,(*local(e,n),max(1.37,z)-.92),U(-.91,.21),s,lit=k%3==0)
  m.finish()
