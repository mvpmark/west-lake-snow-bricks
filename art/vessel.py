"""A stud-built skiff. Short angled bow pieces meet above a two-stud keel."""
from studio import *
import studio as st
from pavilion import lantern
MOOR=(12.45,-53.993,0)
HOME=(.209,1.10,.252)
MAN=(-.135,-2.11,.348)
SEAT=(-.193,.301,.525)
SOLE=(.798,-2.315,.793)
TILR=(.169,-1.644,1.464)
SHAFT=(.394,-1.881,1.231)
EMBER=(1,.24,.051)
from blocks import Kit,U as S,P,basis,axes,ABS,jade,gilt,pearl,white,night,nut,bark,ruby,oxide,deep,aqua,ochre,coal
def hoop(m,p,r,t,c,side=up,e=0,n=20,mt=BRONZE):
 u=side.cross(ex if abs(side.x)<.91 else ey).normalized();v=side.cross(u)
 m.tube([V(p)+u*(cos(i*tau/n)*r)+v*(sin(i*tau/n)*r)for i in range(n+1)],t,c,mt,5,e,cap=False)

def hull():
 # The first two layers are stitched across the centre line with plates.
 m=Kit('Keel')
 for j in (-1,1):
  m.brick((0,j*4*S,-.382),2,8,1,night,pins=True,foot=True)
  m.brick((0,j*8.5*S,-.25),2,1,1,bark,pins=True,foot=True)
 for i in (-1,1):
  for j in (-1,1):
   m.brick((i*S,j*3.5*S,-.254),2,7,1,'411f18',pins=True,foot=True)
   m.brick((i*.5*S,j*8*S,-.121),1,2,1,oxide,pins=True)
  m.brick((i*S,0,-.125),2,6,1,bark,pins=False)
  for j in (-1,1):
   m.brick((i*S,j*5.5*S,-.125),2,5,1,bark,pins=False)
 m.finish(track='vessel')

 # Four rigid rails have a shipbuilder's angle between them. End pieces carry
 # a line of small gold round tiles on the outside and sockets for the snow.
 m=Kit('Skiff')
 rail=Kit('Skiff rail')
 rim=Kit('Skiff rim')
 cap=Kit('Skiff snow',POWDER)
 for side in (-1,1):
  ys=[-3.225,-2.84,-2.205,-1.28,0,1.28,2.21,2.831,3.27]
  xs=[.196,.482,.701,.8,.8,.8,.708,.513,.192]
  lift=[.108,.051,.014,0,0,0,.031,.181,.295]
  outer=V((side,0,0))
  for i in range(8):
   a=V((side*xs[i],ys[i],lift[i]));b=V((side*xs[i+1],ys[i+1],lift[i+1]))
   length=(b-a).length
   along=(b-a).normalized()
   normal=along.cross(up).normalized();perp=normal*side
   A=MX((normal,along,normal.cross(along))).transposed()
   mid=(a+b)*.5
   m.beambrick(a-.15*outer-.037*up,b-.15*outer-.037*up,.361,.394,bark,b=.015,tag='船底斜砖')
   m.beambrick(a-.081*outer+.132*up,b-.081*outer+.132*up,.395,.302,nut if i%2 else '642820',b=.016,tag='船舷底砖')
   rail.beambrick(a+up*.271,b+up*.271,.324,.139,deep,tag='蓝边')
   rail.beambrick(a+up*.359,b+up*.359,.326,.043,ochre,BRONZE,b=.007,tag='描金线')
   rail.beambrick(a+up*.429,b+up*.429,.317,.11,jade,b=.009,tag='舷条')
   n=max(1,round(length/S))
   for j in range(n):
    q=mid+(j-(n-1)*.5)*S*along
    A0=basis(perp)
    if (j+i)%3!=2:
     rail.drum(q+perp*.155+up*.273,.061,.022,ochre,BRONZE,n=12,A=A0,b=.005,tag='舷钉')
    else:
     rail.block(q+perp*.168+up*.288,(.122,.121,.026),gilt,BRONZE,A=A0@axes(pi/4),tag='方胜纹')
    rail.drum(q+perp*.154+up*.433,.047,.031,'37a492',ABS,n=12,A=A0,b=.004,tag='舷钉')
   if i in (1,4,6) or side==1 and i==3:
    rim.beambrick(a+up*.524,b+up*.524,.303,.091,nut,pins=(1,n),tag='舷缘')
    for j in range(n):
     if (i+j)%3==1:continue
     q=mid+(j-(n-1)*.5)*S*along
     cap.drum(q+up*.569,.143,.086,snow,POWDER,n=14,A=A,b=.009,pin=(i+j)%2==1,tag='舷雪')
   else:
    rim.beambrick(a+up*.523,b+up*.523,.303,.086,'7f371e',b=.011,tag='舷缘')
    cap.beambrick(a+up*.609,b+up*.609,.294,.089,snow,POWDER,b=.013,pins=(1,n)if i%2 else None,tag='舷雪')
 for m in (m,rail,rim,cap):m.finish(track='vessel')
 m=Kit('Skiff planks')
 for j in range(4):
  for i in range(4):
   y=(j-1.5)*3*S;x=(i-1.5)*S
   m.brick((x,y,.0),1,3,2,[nut,'b45823','9b441d','b15a23'][i%4],pins=[(0,k)for k in (-1,0,1) if (i in (0,3) or j==3) and (j,i,k)!=(3,2,-1)] or None)
 # The tiller stand, foredeck and stem are stepped separate parts.
 for sign in (-1,1):
  m.brick((0,sign*6.5*S,.0),4,1,2,bark,pins=False)
  m.brick((0,sign*7.5*S,.006),3,1,2,nut,pins=False)
  m.brick((0,sign*8.5*S,.006),2,1,3,bark,pins=False)
  m.brick((0,sign*9.5*S,.108),2,1,3,deep,pins=True)
  m.block((0,sign*3.239,.45+max(sign,0)*.117),(.397,.248,.562),nut,A=axes(0,-.218*sign),pins=(1,1),tag='艏柱')
  m.drum((0,sign*3.284,.712+max(0,sign)*.127),.158,.082,gilt,BRONZE,pin=True)
  m.drum((0,sign*3.284,.79+max(0,sign)*.127),.148,.061,snow,POWDER,pin=True)
  for x in (-.346,.346):
   m.drum((x,sign*2.656,.258),.13,.314,oxide,n=16,pin=True)
   m.drum((x,sign*2.656,.556),.156,.061,gilt,BRONZE)
   m.drum((x,sign*2.656,.613),.15,.061,snow,POWDER,pin=True)
 m.block((0,-2.268,.301),(1.176,.71,.091),'a65024',pins=[(x,0)for x in(-1.296,1.296)])
 m.block((0,2.292,.378),(1.046,.764,.272),nut,pins=[(0,0),(1,0),(-1,0)])
 for x in (-1,1):m.brick((.473*x,.311,.256),1,1,1,'54251b')
 m.brick((0,.311,.387),4,1,1,nut,pins=False)
 m.block((-.188,.303,.519),(.744,.376,.024),deep)
 m.finish(track='vessel')
 m=Kit('MooringLine')
 # A spiral of flexible tube on a removable rope drum. Discrete clip-on fenders.
 for i in range(3):
  z=.551+.027*i
  hoop(m,V((.013,2.284,z)),.203-i*.027,.021,ochre,n=22,mt=ABS)
 for side in (-1,1):
  for j in (-1,1):
   b=V((side*.973,-.466+j*.183,.419))
   m.rodkit(b,b+ex*(side*.081)-up*.196,.031,bark)
   m.drum(b-.047*ex*side,.089,.11,night,ABS,14,A=basis(ex*side),pin='hole',u=.211)
  q=V((1.058*side,-.745,.217))
  m.drum(q,.129,.58,'e7af67',ABS,18,A=basis(ey),pin='hole',tag='护舷')
  for j in range(6):
   m.drum(q+ey*(.076+j*.076),.14,.048,nut if j in (0,5) else ochre,n=16,A=basis(ey))
 m.finish(track='vessel')
def propel():
 m=Kit('Thole')
 m.brick((.776,-2.327,.47),1,1,2,bark)
 m.drum(V(SOLE)-up*.071,.17,.098,gilt,BRONZE,pin=True)
 m.finish(track='vessel')
 m=Kit('Sweep')
 d=V(SOLE)-V(TILR);e=d.normalized()
 v=ex.cross(d).normalized();w=e.cross(v)
 m.rodkit(-1.024*d,d*1.606,.036,nut,ABS,n=16,tag='橹身')
 for t,r,h,c in [(-1.05,.052,.069,gilt),(-.518,.047,.055,gilt),(-.069,.077,.137,oxide),(1.121,.074,.086,gilt)]:
  m.drum(d*t,r,h,c,BRONZE if c==gilt else ABS,A=basis(d),n=14)
 for i in range(3):
  m.block(d*(1.268+.202*i),(.169+.067*i,.087,.281),[bark,nut,jade][i],ABS,A=MX((w,v,e)).transposed(),tag='橹叶')
 m.finish(SOLE,track='sweep')
 m=Kit('BowlLamp')
 p=V((-.696,1.68,.398))
 m.drum(p,.122,.178,gilt,BRONZE)
 m.drum(p+up*.113,.071,.851,nut,n=14,pin='hole',u=.173)
 m.block(p+up*.969+ex*.152,(.552,.151,.124),oxide,pins=(2,1),u=.204,tag='挑灯架')
 m.block(p+up*1.041+ex*.13,(.528,.151,.056),snow,POWDER,pins=(2,1),u=.196)
 m.rodkit(p+up*.66,p+ex*.261+up*.917,.031,bark)
 q=p+ex*.282+up*.665
 lantern(m,q,.141,1.204)
 m.rodkit(q+up*.172,q+up*.295,.018,gilt,BRONZE)
 m.finish(track='vessel')
 mark('boatLamp',q,(1,.433,.106),18,.149)

def furnace(m,r=.188,hearth=False):
 m.block((0,0,.024),(r*2.073,r*2.073,.049),bark,ABS,b=.013,tag='炉脚')
 for z,f,h,c in [(.046,1.019,.041,'984221'),(.081,.91,.041,gilt),(.12,.983,.089,'a94616'),(.198,.961,.026,ochre)]:
  m.drum((0,0,z),r*f,h,c,BRONZE,24,b=.007)
 for i in range(12):
  d=unit(i*tau/12)
  m.drum(d*(r*.968)+up*.159,r*.119,r*.07,gilt,BRONZE,10,A=basis(d))
 m.drum((0,0,.213),r*.817,.026,'ff6e0b',WICK,n=24,e=3.85)
 for j in range(7):
  a=tau*j/6
  p=unit(a)*(r*.515 if j>0 else 0)+up*.229
  m.drum(p,r*.232,.031,'ff5110' if j%2 else 'ffac28',WICK,10,e=1.74,pin=True,u=r*.433,tag='炭粒')
 for k in (-1,1):
  p=ex*(r*k)+up*.164
  m.tube([p+ey*.071,p+ex*.071*k+ey*.073,p+ex*.087*k+ey*.048,p+ex*.087*k-ey*.048,p+ex*.071*k-ey*.073,p-ey*.071],.018,gilt,BRONZE,10)
 if not hearth:
  for k in range(5):
   d=unit(pi*k/5)
   m.tube([d*(r*.86*cos(i*pi/10))+up*(.239+.101*sin(pi*i/10))for i in range(11)],.009,'86351b',BRONZE,8)
  for j in range(3):
   hoop(m,(0,0,.239+.035*j),r*(.872-.071*j),.009,gilt,n=24)
  m.drum((0,0,.335),.056,.04,gilt,BRONZE,14,pin='hole',u=.115)
def mount():
 group('06 · 芥舟 | 底板与行灯')
 band('boat')
 random.seed(1632)
 before=set(st.scene.objects)
 hull()
 propel()
 wakes()
 m=Kit('Copper brazier',BRONZE)
 furnace(m)
 m.finish(HOME,.04,track='coal')
 mark('boatFire',V(HOME)+up*.385,EMBER,18,.178)
 # Soft moonlight and bounce from the snow piled in the stern.
 fill=mark('blueBounce',(-.6,-1.5,4.26),(.621,.795,1.),86,3.91,'AREA')
 fill.rotation_euler=V((.36,.38,-1.)).to_track_quat('-Z','Y').to_euler()
 mark('amberBounce',(.014,-1.112,1.438),(1.,.42,.183),6,.57)
 import travellers
 travellers.aboard()
 # Local child pivots let the viewer scrub the scene and still move the boat as a unit.
 rig=bpy.data.objects.new('一芥 · 舟身坐标',None)
 col('06 · 芥舟 | 底板与行灯').objects.link(rig)
 rig.parent=st.frame;rig.empty_display_size=.63
 rig.location=MOOR;rig['platform']='boat'
 for o in set(st.scene.objects)-before:
  if o!=rig:
   o.parent=rig;o['platform']='boat'
 return rig

def wakes():
 # Splintered ripples in the lee of the skiff, for the native Cycles gallery.
 # The interactive renderer recomputes a moving wake from the boat transform.
 random.seed(2637)
 m=Mesh('Ripples',CELADON)
 for side in (-1,1):
  for j in range(5):
   for i in range(31):
    k=i/31
    if U(0,1)<.23+j*.077:continue
    y=2.93-k*10.4
    x=.473+.282*j+sqrt(k)*1.192+.509*k+.027*sin(k*14)
    d=V((side*.202,-1,0))*U(.051,.419)
    p=V((x*side+U(-.079,.064),y,.004))
    w=U(.013,.068)*(1-.516*k)
    m.face([p-d,p+ex*w,p+d*1.517,p-ex*w*.45],C(['4d7888','406a7c','2d556a','315a70','6494a7']),e=.074)
 for i in range(22):
  x=U(-1.645,1.637)
  p=V((x,-3.636+U(-3.7,.41)+.339*abs(x),.003))
  m.face([p-ey*.036,p+ex*U(.17,.45),p+ey*.021,p-ex*U(.11,.24)],C(['486577','527e86','1c4353']),e=.063)
 m.finish(zone='blender')
