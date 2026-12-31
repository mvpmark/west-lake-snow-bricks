"""Mechanical projection for the epilogue. Blender 4.3.

Run node art/dial.mjs, then blender -b -t 2 --python-exit-code 1 -P art/dial.py.
The source is independent of the landscape and never rewrites the master.
"""
import sys, struct, gzip, ctypes
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import studio as st
from blocks import *
from seals import plaque
R=Path(__file__).resolve().parents[1]
work=R/'work'
ink=json.loads((R/'art/dial-ink.json').read_text())
time=json.loads((work/'dial.json').read_text())
sc=st.begin()
sc.name='机 · 一念'
for k in list(sc.keys()): del sc[k]
sc.unit_settings.scale_length=.025
sc['场合']='舟子说完以后 · 试拼一念'
sc['拨动']='转动大轮，金梭与中心轮同轴。四枚小轮反向转动。金梭所指的一枚印就是当前的应对方式。'
sc['比数']='五枚渐开线外齿轮。中心 56 齿，周围各 16 齿，压力角 22.5 度。'
sc['试拨']=json.dumps(time,ensure_ascii=False)
sc['说明']='互动模型，未检验实体装配公差和承载能力。按钮的应答由游戏的转换函数计算。'
sc.frame_start=1;sc.frame_end=625;sc.render.fps=24
f=st.frame
for k in list(f.keys()):del f[k]
f.name='机 · 平面原点';f.rotation_euler.z=0;f.empty_display_size=.32
f.users_collection[0].name='00 · 轴线'
keys=[];entries=[]
night='101e32';lacquer='122c3a';warm='7a3723';deep='0b5156';roundel='1d6c6b'
brass='c99348';glint='ffcc71';tarnish='97532c'
pitch=.08
bearing=2.88
tiles=[('照见','07515e','17929a'),('应缘','99421c','e88832'),
 ('系于相','6d2c40','b34550'),('守白','385773','89b7cd')]
def letters(k,word,p,h,c='ffde94',e=.15,step=.974):
 # The raised inscriptions share their cap's Piece number.
 for i,ch in enumerate(word):
  for tri in ink[ch]:
   q=V(p)+ex*(h*step*(i-(len(word)-1)*.5))
   k.face([q+V((h*x,h*y,0)) for x,y in tri],c,INK,e=e)

def ring(k,p,inner,r,z,col,m=BRONZE,n=48,b=.01,label='铜圈'):
 b=min(b,z*.32,(r-inner)*.34)
 prof=[(0,inner+b),(0,r-b),(b,r),(z-b,r),(z,r-b),(z,inner+b),(z-b,inner),(b,inner),(0,inner+b)]
 k.barrel(p,prof,col,m,n=n,solid=False,smooth=False,tag=label)

def put(obj,name,p=(0,0,0),scale=1,group=0,layer=0,angle=0):
 if isinstance(obj,Kit):obj=obj.finish(zone='blender',where=name)
 obj.location=p;obj.scale=(scale,)*3;obj.rotation_euler.z=angle
 obj['机芯组']=group;obj['拆分']=layer
 if obj.users_collection[0].name!=name:
  for c in list(obj.users_collection):c.objects.unlink(obj)
  st.col(name).objects.link(obj)
 entries.append((obj,{'name':obj.name,'id':group,'level':layer,'p':list(p),'s':scale,'a':angle}))
 return obj

def brasswheel(n,m,colour,core,spokes):
 # Involute flank from base circle to addendum. Dedendum clearance is .25m.
 # The three short radial sections ease the join at the root and tooth tip.
 k=Kit('轮 · '+str(n)+' 齿')
 pressure=radians(22.5)
 rp=n*m*.5;rb=rp*cos(pressure);rt=rp+m;rf=rp-1.25*m
 inv=lambda x:tan(x)-x
 def side(r):
  return pi/(2*n)+inv(pressure)-inv(acos(min(1.,rb/r)))-.0017/rp
 base=max(rb,rf+.008)
 rootHalf=side(base)+.004/rp
 inside=rf-(.144 if n==56 else .087)
 pairs=[]
 for i in range(n):
  a=tau*i/n
  pairs.append((a-pi/n,rf))
  pairs.append((a-rootHalf,rf))
  radii=[base+(rt-base)*k/4 for k in range(5)]
  for r in radii:pairs.append((a-side(r),r))
  pairs.append((a,rt))
  for r in reversed(radii):pairs.append((a+side(r),r))
  pairs.append((a+rootHalf,rf))
 assert all(a[0]<b[0] for a,b in zip(pairs,pairs[1:]))
 height=.146
 k.piece(str(n)+' 齿外轮')
 old=None
 for z,outer,offset,gain in [(0,False,.009,.62),(0,True,-.009,.72),(.009,True,0,.78),
                             (height-.009,True,0,.88),(height,True,-.009,1.08),
                             (height,False,.009,1),(height-.009,False,0,.8),
                             (.009,False,0,.69),(0,False,.009,.62)]:
  row=[k.vert(unit(a)*((r if outer else inside)+offset)+up*z,tint(colour,gain)) for a,r in pairs]
  k.join(old,row,BRONZE);old=row
 for i in range(spokes):
  a=tau*i/spokes;d=unit(a)
  w=.119 if n==56 else .066
  k.block(d*((inside+core)*.5)+up*.074,(inside-core+.028,w,.103),colour,BRONZE,a,b=.017,tag='轮辐')
  if n==56:
   k.block(d*((inside+core)*.5)+up*.129,(inside-core-.146,.033,.012),glint,BRONZE,a,b=.005,tag='轮辐金线')
   k.drum(d*(inside-.134)+up*.124,.046,.017,tarnish,BRONZE,n=10,tag='铆钉')
   k.drum(d*(inside-.134)+up*.141,.028,.011,glint,BRONZE,n=10,tag='钉帽')
   k.block(d*(inside-.32)+up*.061,(.078,.229,.105),tarnish,BRONZE,a,b=.012,tag='束圈')
 k.drum((0,0,-.012),core,.193,colour,BRONZE,n=32,b=.018,tag='轮毂')
 ring(k,(0,0,.15),inside-.019,rf-.019,.029,glint,n=max(36,n*2),b=.008)
 if n==56:
  ring(k,(0,0,.181),.62,.996,.083,deep,ABS,n=80,b=.022)
  for i in range(16):
   a=tau*i/16
   k.pin(unit(a)*.807+up*.264,roundel,ABS,n=12,open=True,part=True)
  ring(k,(0,0,.265),.944,.987,.024,glint,n=80)
  ring(k,(0,0,.183),inside-.253,inside-.065,.071,deep,ABS,n=96)
  for i in range(32):
   d=unit(tau*i/32)
   k.pin(d*(inside-.157)+up*.254,roundel,ABS,u=.26,n=12,part=True)
 else:
  ring(k,(0,0,.18),.119,core-.019,.049,colour,n=32)
  for i in range(4):
   a=tau*i/4
   k.drum(unit(a)*.338+up*.116,.046,.042,glint,BRONZE,n=12,tag='铆钉')
 return k

def base():
 k=Kit('承 · 榫座')
 for x in [-1,1]:
  for y in [-1,1]:
   p=(x*3.192,y*3.686-.64)
   k.drum((*p,0),.406,.109,night,n=24,b=.028,tag='盘足')
   k.drum((*p,.109),.35,.075,brass,BRONZE,n=24,b=.019,tag='足环')
 k.block((0,-.64,.268),(7.643,8.925,.176),night,b=.077,tag='下托板')
 k.block((0,-.64,.395),(7.654,8.929,.085),brass,BRONZE,b=.032,tag='金箍')
 for j in range(7):
  for i in range(4):
   p=V(((i-1.5)*1.92,(j-3)*1.28-.64,.44))
   k.brick(p,6,4,1,lacquer if (i+j)%2 else '153243',pins=False,b=.018,foot=True)
   if j!=0:
    for u in range(6):
     for v in range(4):
      pt=p+V(((u-2.5)*U,(v-1.5)*U,.128))
      if pt.xy.length>2.43 and min(abs(pt.x),abs(pt.y))>.91:continue
      k.pin(pt,'1a3847',u=.312,n=10,open=(u+v)%3==0)
 k.drum((0,0,.569),2.524,.059,night,n=112,b=.016,tag='转台底盘')
 ring(k,(0,0,.629),2.393,2.478,.033,brass,n=112)
 for j in range(8):
  a=tau*j/8
  for i in [-1,1]:
   p=unit(a)*2.506+unit(a+pi/2)*(.876*i)
   k.drum(p+up*.568,.144,.081,tarnish,BRONZE,n=16,tag='嵌钉')
   k.pin(p+up*.647,glint,BRONZE,n=12)
 for j in range(8):
  a=tau*j/8
  for i in range(2):
   d=unit(a+(.113+.063*i))
   k.block(d*1.364+up*.646,(.582,.028,.027),deep,BRONZE,a+.113+.063*i,tag='刻线')
 for i in range(72):
  a=tau*i/72
  k.block(unit(a)*1.233+up*.66,(.188 if i%3==0 else .076,.016,.033),brass if i%3==0 else '47635d',BRONZE,a,b=.003,tag='刻度')
 for i in range(4):
  p=unit(i*pi/2)*bearing
  k.drum(p+up*.566,.754,.083,night,n=48,b=.02,tag='轴承座')
  ring(k,p+up*.65,.61,.705,.051,deep,ABS)
  k.drum(p+up*.662,.239,.137,tarnish,BRONZE,n=24,b=.022,tag='止推垫')
 for a in range(2):
  for sign in [-1,1]:
   p=V((sign*3.68,-.64,0)) if a else V((0,-.64+sign*4.32,0))
   for i in range(4):
    q=p+(ey if a else ex)*((i-1.5)*(2.08 if a else 1.76))
    k.block(q+up*.614,(.31,2.063 if a else 1.75,.106),deep,a=0 if a else pi/2,b=.024,tag='护边')
    for j in [-1,1]:
     k.pin(q+(ey if a else ex)*(.61*j)+up*.667,roundel,n=12,open=True)
    k.block(q+up*.677,(.037,.63,.023),brass,BRONZE,a=0 if a else pi/2,b=.007,tag='金线')
 for a in [-1,1]:
  for b in [-1,1]:
   p=V((3.68*a,4.32*b-.64,.571))
   k.drum(p,.154,.166,brass,BRONZE,16,tag='角铆')
   k.pin(p+up*.166,glint,BRONZE,open=True)
 put(k,'01 · 漆盘')

def dials():
 # The four pads do not rotate with the train. Their lower edges clear the
 # addenda even at a corner. The chosen one is lifted by a quarter-stud.
 for i,(name,coat,lit) in enumerate(tiles):
  a=3*pi/4-i*pi/2
  p=unit(a)*(2.59*sqrt(2))
  k=Kit('托 · '+name)
  k.block((0,0,.692),(1.842,1.842,.221),night,b=.079,tag='印座')
  k.block((0,0,.829),(1.823,1.823,.081),brass,BRONZE,b=.036,tag='座箍')
  k.block((0,0,.914),(1.8,1.8,.103),deep,b=.026,tag='玉板')
  k.drum((0,0,.942),.471,.083,tarnish,BRONZE,24,tag='顶销')
  for x in [-1,1]:
   for y in [-1,1]:
    k.drum((.774*x,.774*y,.946),.072,.073,glint,BRONZE,n=12,tag='脚垫')
  put(k,'02 · 四角',p,group=21+i,layer=.71)
  cap=plaque(name,coat,lit)
  q=p+up*1.015
  size=.767
  put(cap,'03 · 印面',q,size,1+i,2.15)
  # Retain the raised character outlines as independent editable geometry.
  k=Kit('字 · '+name)
  letters(k,name,(0,0,.691),.505 if len(name)==2 else .415,'fff1bb',e=.596)
  k.drum((0,0,-.26),.354,.342,tarnish,BRONZE,n=24,b=.022,tag='印柄')
  put(k,'03 · 印面',q,size,1+i,2.15)
  d=unit(a)
  k=Kit('指 · '+name)
  k.block(d*.155+up*1.103,(.488,.159,.096),night,a=a,b=.026,tag='灯臂')
  k.drum((0,0,1.077),.148,.073,night,n=20,tag='灯座')
  ring(k,(0,0,1.145),.096,.142,.044,glint,n=20)
  k.drum((0,0,1.184),.094,.055,lit,ABS,n=18,b=.017,e=.4,tag='釉珠')
  put(k,'02 · 四角',d*2.307,group=21+i,layer=1.84)

def drive():
 motor=put(brasswheel(56,pitch,brass,.389,8),'04 · 传动',(0,0,.852),group=5,layer=1.68)
 # Equal pinions in quadrature. In neutral position there is a tooth on
 # each axis on the large wheel, a space on each axis on the small ones.
 small=brasswheel(16,pitch,'dc9858',.183,4)
 for i in range(4):
  v=unit(i*pi*.5)*bearing
  wheel=small if i==0 else st.put(first,n='轮 · 16 齿 · '+str(i+1),where='04 · 传动')
  obj=put(wheel,'04 · 传动',v+up*.852,group=6+i,layer=1.68,angle=pi/16)
  if i==0:first=obj
  k=Kit('轴 · '+str(i+1))
  k.drum((0,0,.742),.098,.371,brass,BRONZE,20,tag='轴')
  k.drum((0,0,1.105),.146,.077,deep,ABS,n=20,tag='轴帽')
  k.pin((0,0,1.182),roundel,ABS,open=True,n=16)
  if i==0:
   k.block((.232,0,1.241),(.733,.171,.116),brass,BRONZE,b=.043,tag='摇柄')
   k.drum((.515,0,1.296),.085,.269,tarnish,BRONZE,n=18,tag='摇柄轴')
   k.barrel((.515,0,1.328),[(0,.119),(.044,.143),(.311,.126),(.358,.136),(.37,.114)],'ba3e22',ABS,n=22,tag='手柄')
   k.pin((.515,0,1.701),glint,BRONZE,n=16,open=True)
  put(k,'04 · 传动',v,group=6+i,layer=1.68,angle=pi/16)
 # A little skiff with a lantern serves as the hand. It is no longer than
 # the clear area between the four fixed plaques.
 k=Kit('梭 · 一芥舟')
 k.drum((0,0,.88),.216,.415,tarnish,BRONZE,n=32,b=.025,tag='轮轴')
 k.drum((0,0,1.238),.373,.071,glint,BRONZE,n=36,b=.021,tag='轴肩')
 k.block((.573,0,1.349),(2.963,.194,.123),tarnish,BRONZE,b=.021,tag='金针')
 k.block((.573,0,1.409),(2.937,.096,.051),glint,BRONZE,b=.014,tag='针脊')
 k.drum((-.872,0,1.322),.226,.117,brass,BRONZE,n=24,tag='平衡坠')
 k.drum((-.872,0,1.431),.173,.07,deep,ABS,n=24,tag='坠嵌')
 k.pin((-.872,0,1.501),roundel,open=True,n=18)
 k.block((.786,0,1.449),(1.773,.437,.128),warm,b=.056,tag='船底')
 k.block((.771,0,1.558),(1.772,.46,.113),deep,b=.033,tag='乌篷木')
 for j in range(5):
  k.block((.227+.286*j,0,1.635),(.269,.377,.073),('aa6640','9c5231')[j%2],b=.019,tag='舱板')
 for i in [-1,1]:
  for x,x1,y in [(-.344,-.065,.112),(-.065,1.612,.236),(1.612,1.968,.112)]:
   p=V((x,(.236 if x>-.3 else .026)*i,1.646 if x>-.3 else 1.748))
   q=V((x1,(.236 if x1<1.67 else .024)*i,1.646 if x1<1.67 else 1.783))
   k.beambrick(p,q,.097,.147,'97371e',b=.021,tag='朱舷')
   k.beambrick(p+up*.084,q+up*.084,.088,.031,glint,BRONZE,b=.009,tag='船舷嵌线')
  for j in range(5):
   k.pin((.222+.278*j,.237*i,1.743),'ffe2a2',u=.166,n=12)
 k.drum((.687,0,1.66),.174,.112,brass,BRONZE,n=18,tag='舟灯')
 k.barrel((.687,0,1.766),[(0,.109),(.067,.143),(.281,.143),(.346,.109)],'ffad44',WICK,n=16,e=2.61,tag='灯芯')
 for i in range(5):
  k.drum((.687,0,1.832+.0527*i),.149,.012,tarnish,BRONZE,n=20,tag='灯条')
 k.drum((.687,0,2.109),.166,.039,tarnish,BRONZE,n=18,tag='灯帽')
 k.pin((.687,0,2.144),glint,BRONZE,n=16,open=True)
 k.drum((1.404,0,1.668),.107,.079,'a4241a',ABS,16,pin=True,tag='舟首铆')
 k.drum((1.929,0,1.793),.097,.082,glint,BRONZE,18,b=.033,e=.41,tag='舟头珠')
 put(k,'05 · 指针',group=10,layer=3.12)
 return motor

def buttons():
 for i,(x,caption,coat,mark) in enumerate([
  (-2.684,'眼前','154d5f','9ddddd'),(-.87,'动作','984428','ffd48f'),
  (.939,'手上','3c4e64','d1e9f7'),(2.717,'拨','b73122','ffcf85')]):
  p=(x,-4.266,0)
  s=Kit('匣 · '+caption)
  s.block((0,0,.662),(1.717,1.044,.18),night,b=.06,tag='键盒')
  s.block((0,0,.775),(1.655,1.001,.072),brass,BRONZE,b=.025,tag='键圈')
  s.block((0,0,.811),(1.574,.914,.054),night,b=.021,tag='边槽')
  s.drum((0,0,.833),.276,.154,tarnish,BRONZE,n=20,tag='键轴')
  put(s,'06 · 机键',p,group=25+i,layer=.38)
  k=Kit('键 · '+caption)
  k.block((0,0,1.026),(1.453,.874,.297),coat,b=.078,tag='键帽',foot=True)
  k.block((0,0,1.164),(1.344,.711,.06),tint(coat,.856),b=.026,tag='键面')
  letters(k,caption,(0,0,1.2),.533 if i<3 else .648,mark,.519)
  for j in [-1,1]:
   for y in [-1,1]:k.pin((.592*j,.245*y,1.2),mark,BRONZE,u=.142,n=12,part=True)
  put(k,'06 · 机键',(x,p[1],.084),group=12+i,layer=1.76)

base()
motor=drive()
dials()
buttons()
bpy.context.view_layer.update()
print('Built',len(entries),'parts',sum(len(o.data.polygons)for o,_ in entries),'faces',flush=True)

def light(name,p,c,power,size):
 l=bpy.data.lights.new(name,'AREA')
 l.shape='DISK';l.size=size;l.color=sw(c);l.energy=power
 o=bpy.data.objects.new(name,l);st.col('07 · 灯与相机').objects.link(o)
 o.location=p;o.rotation_euler=(V((0,0,1))-V(p)).to_track_quat('-Z','Y').to_euler()

def stage():
 w=sc.world=bpy.data.worlds.new('匣 · 暮色')
 w.use_nodes=True;bg=w.node_tree.nodes.get('Background')
 bg.inputs[0].default_value=(.142,.248,.336,1);bg.inputs[1].default_value=.857
 sc.render.engine='CYCLES';sc.cycles.samples=24
 sc.render.resolution_percentage=100
 sc.render.resolution_x=1824;sc.render.resolution_y=1512
 sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
 sc.render.film_transparent=True
 sc.view_settings.view_transform='AgX'
 sc.view_settings.look='AgX - Medium High Contrast'
 sc.view_settings.exposure=.056
 light('左 · 纸窗',(-6,-5,10),'ebb986',1854,5.9)
 light('右 · 天光',(7,2,7),'8acbff',1345,6.3)
 light('边 · 背火',(-2,8,6),'caf4ff',1114,4.36)
 light('前 · 束光',(3,-9,5),'ffe5b9',412,3.84)
 c=bpy.data.cameras.new('卷末 · 机芯')
 cam=bpy.data.objects.new('卷末 · 机芯',c);st.col('07 · 灯与相机').objects.link(cam)
 c.lens=61;c.shift_x=-.03;c.shift_y=-.052;sc.camera=cam
 def look(at,eye,target):
  cam.location=eye;cam.rotation_euler=(V(target)-V(eye)).to_track_quat('-Z','Y').to_euler()
  cam.keyframe_insert('location',frame=at);cam.keyframe_insert('rotation_euler',frame=at)
 for at in [1,433,625]:look(at,(3.86,-13.13,21.042),(0,-.66,.94))
 look(529,(12.62,-16.51,16.691),(0,-.47,2.238))
 def couple(o,sign,offset):
  curve=o.driver_add('rotation_euler',2);driver=curve.driver
  v=driver.variables.new();v.name='wheel';v.type='SINGLE_PROP'
  v.targets[0].id=motor;v.targets[0].data_path='rotation_euler[2]'
  driver.expression=str(offset)+'+wheel*('+str(sign)+')'
 for obj,meta in entries:
  group=meta['id']
  if group==10:couple(obj,1,0)
  if group in (6,7,8,9):couple(obj,-3.5,pi/16)
  previous=None
  home=meta['p'][2]
  for item in time:
   t=item['at']
   if group==5:
    a=item['angle']
    if previous:
     motor.rotation_euler.z=previous['angle']
     motor.keyframe_insert('rotation_euler',index=2,frame=t-32)
     if previous['id']==item['id']:
      motor.rotation_euler.z=a+.217
      motor.keyframe_insert('rotation_euler',index=2,frame=t-19)
    motor.rotation_euler.z=a;motor.keyframe_insert('rotation_euler',index=2,frame=t-6 if t>1 else 1)
   if group in (1,2,3,4,15):
    if previous:
     obj.location.z=last;obj.keyframe_insert('location',index=2,frame=t-40)
     obj.location.z=home-(.104 if group==15 else 0)
     obj.keyframe_insert('location',index=2,frame=t-31)
     obj.keyframe_insert('location',index=2,frame=t-12)
    last=home+(.157 if item['id']+1==group else 0)
    obj.location.z=last;obj.keyframe_insert('location',index=2,frame=t)
   previous=item
  if meta['level']:
   current=obj.location.z
   for at,k in [(433,0),(514,1),(544,1),(625,0)]:
    obj.location.z=current+meta['level']*k
    obj.keyframe_insert('location',index=2,frame=at)
 for moment in time:
  sc.timeline_markers.new(moment['name'],frame=moment['at'])
 sc.timeline_markers.new('拆开 · 同轴与啮合',frame=529)
 sc.timeline_markers.new('合拢',frame=625)
 sc.frame_set(1);bpy.context.view_layer.update()
 bpy.context.view_layer.objects.active=motor
 for screen in bpy.data.screens:
  for area in screen.areas:
   if area.type=='VIEW_3D':
    a=area.spaces.active
    a.shading.type='SOLID';a.shading.color_type='VERTEX'
    a.shading.show_cavity=True
    a.overlay.show_overlays=False;a.region_3d.view_perspective='CAMERA'
stage()
bpy.ops.wm.save_as_mainfile(filepath=str(work/'Inside.blend'),compress=True)
print('Gears',motor.rotation_euler.z,'ports',sum(o.data.get('part_count',0) for o,_ in entries),flush=True)

from dial_archive import archive
archive(entries)
