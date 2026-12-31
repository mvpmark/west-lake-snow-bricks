"""Double-eaved roof. Separate courses of hipped, studded slope pieces sit
on a lap of teal plates. End cuts taper to meet at the corner bosses."""
from blocks import Kit,U as pitch,P,axes,basis,ABS,ruby,gilt,ochre,oxide,deep,jade,aqua,coal,pearl,night,white
from studio import *
import studio as st

def bell(name,p,a):
 if name in st.instances:
  return put(name,p,a,zone='carving',track='bell')
 b=Kit(name,BRONZE)
 b.drum((0,0,-.126),.115,.12,deep,ABS,16,pin=True)
 b.rodkit((0,0,-.294),(0,0,-.09),.036,night)
 b.drum((0,0,-.299),.076,.074,gilt,BRONZE,18)
 b.barrel((0,0,-.581),[(0,.167),(.05,.164),(.078,.144),(.166,.111),(.214,.111),(.235,.097),(.255,.082)],'aa5a21',BRONZE,28,tag='钟壳')
 for z,r,h,colr in [(-.595,.178,.041,gilt),(-.518,.153,.018,ochre),(-.37,.114,.022,gilt),(-.346,.093,.058,gilt)]:
  b.drum((0,0,z),r,h,colr,BRONZE,n=24,b=.005)
 for i in range(8):
  d=unit(i*tau/8)
  b.drum(d*.126-up*.466,.022,.012,'ffe789',n=8,A=basis(d),b=.003)
 b.rodkit((0,0,-.81),(0,0,-.55),.018,'8b4c21')
 b.drum((0,0,-.687),.058,.098,ochre,n=14)
 b.block((0,0,-.852),(.162,.038,.162),gilt,BRONZE,A=axes(0,0,pi/4),tag='风铎')
 b.drum((0,-.019,-.852),.045,.021,ruby,ABS,n=12,A=axes(0,pi/2))
 return b.finish(p,a,zone='carving',track='bell')

def wedge(m,quad,low,height,color,mat,studs=(),name='斜瓦'):
 # Planar quads with an inset perimeter. The 4 top points follow the curved
 # corner as a group, rather than letting a strip pass through its neighbour.
 m.piece(name)
 center=sum(quad,V((0,0,0)))*.25
 b=min(.013,height*.18)
 old=None
 for h,bd,c in [(0,.005+b,.75),(b,.005,.92),(height-b,.005,1),(height,.005+b,1.04)]:
  loop=[]
  for p in quad:
   inward=(center-p).normalized()
   loop.append(m.vert(p+up*(low+h)+bd*inward,tint(color,c)))
  if old is None:m.poly(loop[::-1],mat)
  m.join(old,loop,mat);old=loop
 m.poly(old,mat)
 for p,A,s in studs:
  m.pin(p+up*(low+height-.002),color,mat,pitch*s,A,n=10)

def tile_roof(label,W,D,h,ridge,climb,lift,stop=1):
 high=label=='High'
 W,D,ridge=(18.5*pitch,14*pitch,8*pitch) if high else (23*pitch,19*pitch,4.2*pitch)
 step=14 if high else 8
 cornice=Kit('Fascia'+label)
 ribs=Kit('TileRows'+label,CELADON)
 clay=Kit('Glaze'+label,CELADON)
 caps=Kit('Snowcap'+label,POWDER)
 line=Kit('Roofline'+label,CELADON)
 for side in range(4):
  front=not side%2
  a=side*pi/2
  x=unit(a);out=-unit(a+pi/2)
  w=W if front else D
  d=D if front else W
  remain=ridge if front else 0
  span=stop*d if front else stop*(d-ridge)
  md=span/step
  def half(j):return max(.004,w-(w-remain)*stop*j/step)
  def plane(i,j):
   frac=stop*j/step
   u=half(j)
   level=climb*(.201*frac+.799*frac**1.94)
   tip=lift*max(0,1-frac)**3.67*(abs(i)/max(.01,u))**5.12
   return x*i+out*(d-j*md)+up*(h+level+tip)
  def at(t,j):return plane(t*half(j),j)
  def top(t,j):
   n=(at(t+.0001,j)-at(t-.0001,j)).normalized()
   f=(at(t,j+.00027)-at(t,j-.00027)).normalized()
   z=n.cross(f).normalized()
   return MX((n,z.cross(n),z)).transposed()
  # Slate deck, narrow gaps showing at the overhang.
  for j in range(step):
   div=max(1,round((half(j)+half(j+1))/(pitch*5)))
   for k in range(div):
    t0=2*k/div-1;t1=2*(k+1)/div-1
    Q=[at(t0,j),at(t1,j),at(t1,j+1),at(t0,j+1)]
    wedge(clay,Q,-.23,.234,deep if j%3 else '0d5462',CELADON,name='檐底')
   # Staggered groups of two or three with a few bare tiles at the lip.
   div=max(1,round((half(j)+half(j+1))/(pitch*(2 if j%2 else 2.65))))
   for k in range(div):
    t0=2*k/div-1;t1=2*(k+1)/div-1
    t=(t0+t1)*.5; mid=j+.5
    w2=half(mid)*(t1-t0)
    edge=U(0,1)
    bare=j==0 and edge>.56 or j==1 and edge>.956
    c=C(['246675',teal,deep]) if bare else C([snow]*9+['e2f2fa','e4eff8','f5fcff','ecf9ff'])
    mt=CELADON if bare else POWDER
    group=ribs if bare else caps
    Q=[at(t0,j),at(t1,j),at(t1,j+1),at(t0,j+1)]
    cnt=round(w2/pitch)
    A=top(t,mid)
    # The centre of the *top face* rather than the analytic curve
    # avoids either clipping or floating studs on the more steeply kicked corners.
    pins=[]
    if (j<2 or j%3==0 or edge<.40) and not (j==step-1 and not front and high):
     for b in range(cnt):
      f=(b+.5)/cnt
      pos=Q[0].lerp(Q[1],f)*.5+Q[3].lerp(Q[2],f)*.5
      pins.append((pos,A,min(1,md/.294)))
    wedge(group,Q,-.004,P*.96 if bare else P*1.271,c,mt,pins,'琉璃坡砖' if bare else '覆雪斜板')
    if j==0 and k%4==1:
     pos=at(t,0)+out*.026+up*.047
     ribs.rodkit(pos,pos+up*.102,.064,ice,CELADON)
     ribs.barrel(pos,[(0,.068),(.19,.019),(.248,.008)],'b6eeff',CELADON,8,A=axes(a,pi),tag='冰锥')
  count=round(w*2/pitch)
  for i in range(count):
   t=(i+.5)*2/count-1
   p=at(t,0)-.068*up
   ribs.drum(p-out*.094,.139,.196,jade if i%2==0 else deep,CELADON,12,A=basis(out),b=.012,tag='瓦当')
   ribs.drum(p+out*.103,.081,.046,gilt if i%4==0 else '57a6aa',BRONZE if i%4==0 else CELADON,10,A=basis(out))
   q=at(t,step*.737)-up*.347
   if i%2==0:
    cornice.beambrick(p-.237*up+.053*out,q,.189,.156,oxide,b=.014,tag='檐椽')
    cornice.block(p-.241*up+.06*out,(.151,.059,.119),ruby,ABS,a,b=.008)
    cornice.drum(p-.241*up+.094*out,.039,.027,ochre,BRONZE,n=8,A=basis(out))
  # Highlights under the eaves are hinged in short, colour-blocked courses.
  spans=max(10,int(2*w/.755))
  for i in range(spans):
   p0=at(i*2/spans-1,0)
   p1=at((i+1)*2/spans-1,0)
   for z,dy,h0,width,c in [(-.189,.011,.078,.198,'0b3947'),(-.272,-.09,.141,.198,ruby),(-.381,-.115,.073,.22,gilt),(-.474,-.182,.126,.223,'60212b')]:
    offset=up*z+out*dy
    cornice.beambrick(p0+offset,p1+offset,width,h0,c,BRONZE if c==gilt else ABS,b=.009)
  # Hip chain and ridge animals. Each cylinder has an axle around which
  # the next segment could turn; they are not deforming ribbon strips.
  d0=(-x+out).normalized()
  for j in range(step):
   v0,v1=at(-1,j)+up*.198,at(-1,j+1)+up*.198
   line.beambrick(v0,v1,.344,.281,deep,b=.022,tag='脊筒')
   line.beambrick(v0+.155*up,v1+.155*up,.29,.117,snow,POWDER,b=.014,tag='脊雪')
   if j in (1,2,3):
    r=v0+up*.197
    line.drum(r,.121,.159,jade,ABS,n=12,pin=True,u=.193)
    line.drum(r+d0*.074+up*.14,.102,.089,gilt,BRONZE,n=10)
    line.drum(r+d0*.074+up*.224,.072,.045,snow,POWDER,n=10)
  tip=at(-1,0)
  p=tip+up*.206
  for k in range(3):
   q=p+d0*[.278,.14,-.059][k]+up*[.026,.211,.212][k]
   line.beambrick(p,q,.335-k*.04,.256-k*.038,['176073',jade,deep][k],b=.023,tag='檐角')
   p=q
  line.drum(p-up*.021,.099,.13,ochre,BRONZE,pin=True,u=.18)
  bell('Wind'+label,tip-up*.221,a-.41)
 if high:
  z=h+climb+.16
  for j in range(4):
   x=(j-1.5)*4*pitch
   line.brick((x,0,z-.164),4,2,3,deep,pins=False)
   line.brick((x,0,z+.22),4,2,1,jade,pins=False)
   line.brick((x,0,z+.348),4,1,1,snow,POWDER)
   for side in (-1,1):
    for k in range(4):
     b=V((x+(k-1.5)*pitch,side*pitch,z+.059))
     line.drum(b,.081,.064,gilt,BRONZE,n=10,A=basis(side*ey))
  for s in (-1,1):
   b=V((s*ridge,0,z))
   # Upturned finial with a recessed gold medallion and three crests.
   base=b
   for i,(dx,dz)in enumerate([(.29,.094),(.192,.342),(.034,.327),(-.254,.267)]):
    q=base+V((dx*s,0,dz))
    line.beambrick(base,q,.331,.384-.05*i,deep,b=.021)
    for v in (-1,1):
     n=base+ey*(.171*v);end=q+ey*(.171*v)
     line.rodkit(n,end,.029,ochre,BRONZE)
    base=q
   line.drum(base-up*.041,.157,.11,snow,POWDER,pin=True,u=.287)
   for i in range(3):
    p=b+V((s*(.233+i*.157),0,.476+i*.178))
    line.block(p,(.162,.304,.437),jade,A=axes(0,0,.67*s),tag='鸱尾')
   for v in (-1,1):
    p=b+V((.227*s,v*.184,.221))
    line.drum(p,.162,.052,gilt,BRONZE,A=basis(ey*v),pin=True,u=.21)
 for m in [clay,caps,ribs,cornice,line]:m.finish(zone='house' if m!=ribs else 'carving')
