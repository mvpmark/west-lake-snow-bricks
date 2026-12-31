"""A brass, openwork West Lake escapement for the playable ending.
Generate with node art/dial.mjs && blender -b -t 3 -P art/armillary.py
Only reads the embedded geometry in the existing model. No legacy scene edited.
"""
import sys,os,json,bpy
from pathlib import Path
R=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(R/'art'))
import studio as st
from blocks import *
work=R/'work'/'turn'
work.mkdir(exist_ok=True,parents=True)
sc=st.begin()
sc.name='轮 · 一湖'
sc.unit_settings.scale_length=.025
fr=st.frame;fr.rotation_euler.z=0
fr.name='原点 · 湖心亭西九十米南二百三十米'
fr.users_collection[0].name='00 · 轴线'
for o in (fr,sc):
 for key in list(o.keys()):del o[key]
meta=json.loads((R/'art/site/orbit.json').read_text())
ink=json.loads((R/'art/orbit-ink.json').read_text())
sc['地图']=meta['map']
sc['卫星影像']=meta['scene']+' · '+meta['credit']
sc['基准']='西湖 · AEQD 基点 '+str(meta['origin'])+'，正北朝上。轮心相对基点偏移 '+str(meta['centre'])+' 米。'
sc['比例']='内圈一 Blender 单位合实地 1200 米。外圈为意象。'
sc['机芯']='大轮五十六齿，带动四枚十六齿轮。铜印穿过轮轴不随转。指针是一芥舟。'
sc['解读']='经句取自鸠摩罗什译《金刚般若波罗蜜经》。这里以一个可逆的交互模型借喻无住。一念不是境界评分。'
title=['照见','应缘','系于相','守白']
signs='痕點芥粒'
names=['轮 · 56 齿','轮 · 16 齿','梭 · 一芥舟']+['印 · '+t+'.001' for t in title]+['字 · '+t for t in title]
with bpy.data.libraries.load(str(R/'art/Huxinting.blend'),link=False) as (lib,d):
 assert all('Snow.'+k in lib.meshes for k in names)
 d.meshes=['Snow.'+k for k in names]
lib=dict(zip(names,d.meshes))
spec=1200.
warm='d49b49';gold='ffce7a';high='ffe5a4';blue='123146'
plum='a53523';on='0b2732';turq='006068';mint='24968d';night='091c2b';ivory='f5efdf'
groups={};movables=[]
J='01 · 环抱'
W='02 · 湖与岸'
G='03 · 五轮'
D='04 · 四景'
Z='05 · 心印'
N='06 · 一芥'
L='07 · 光与镜头'
def ring(k,p,r,w,h,col,m=BRONZE,n=112,b=.013,label='嵌丝'):
 b=min(w*.34,h*.26,b);a=r-w
 k.barrel(p,[(0,a+b),(0,r-b),(b,r),(h-b,r),(h,r-b),(h,a+b),(h-b,a),(b,a),(0,a+b)],col,m,n=n,solid=False,smooth=False,tag=label)
def section(k,r,delta,start,arc,z,h,col,m=ABS,steps=28,tag='弧板',e=0):
 k.piece(tag)
 x=delta/2;y=min(delta*.25,h*.2,.018)
 old=None
 for off,b,v in [(-x+y,0,.76),(x-y,0,.66),(x,y,.91),(x,h-y,.91),(x-y,h,1.04),(-x+y,h,1),(-x,h-y,.84),(-x,y,.78),(-x+y,0,.76)]:
  line=[k.vert(unit(start+arc*i/steps)*(r+off)+up*(z+b),tint(col,v),e)for i in range(steps+1)]
  k.join(old,line,m,closed=False)
  if old is None:sides=[[],[]]
  sides[0].append(line[0]);sides[1].append(line[-1]);old=line
 for s in range(2):k.poly(sides[s][:-1][::(1 if s else -1)],m)
def register(o,role):
 groups.setdefault(role,[]).append(o)
 o['通道']=role
 return o
def kit(k,section,role,p=(0,0,0),a=0,s=1):
 return register(k.finish(p=p,a=a,s=s,zone='movement',where=section),role)
def piece(k,section,role,p=(0,0,0),a=0,s=1,name=None):
 return register(st.add_mesh(lib[k],name or k,p,a,s,zone='movement',where=section),role)
def dot(k,p,r=.079,c=gold,fill='0f5868',z=.049):
 k.drum(p,r,z,c,BRONZE,n=16,b=.012,tag='镶珠')
 k.drum(p+up*z,r*.61,z*.343,fill,ABS,n=16,b=.005,tag='珠心')
def carrier():
 k=Kit('抱月 · 轮缘')
 ring(k,(0,0,.06),4.027,.439,.138,night,ABS,n=208,b=.04,label='下圈')
 ring(k,(0,0,.196),4.042,.052,.049,warm,n=240)
 ring(k,(0,0,.164),3.69,.086,.073,gold,n=216)
 for i in range(28):
  a=i*tau/28
  # Four interleaved arcs of glazed 1×3 plates.
  section(k,3.832,.336,a-.1094,.2188,.207,.142,'0d6469' if i%2 else '0d444f',steps=14)
  for j in (-1,0,1):
   p=unit(a+j*tau/84)*3.829+up*.348
   c=gold if not j and i%7==0 else '378681' if j else '31a397'
   k.pin(p,c,BRONZE if c==gold else ABS,.34,n=20,open=i%2==0 or j==0,part=True)
   if not j and i%7==0:k.drum(p,.049,.069,plum,ABS,16,b=.012,tag='朱钉')
  section(k,4.035,.041,a-.107,.214,.248,.025,gold,BRONZE,12,'鎏金刻线')
 for i in range(4):
  a=pi/2*i;d=unit(a)
  # A four-web bearing, leaving the interior transparent.
  section(k,3.677,.089,a-.451,.902,.337,.028,warm,BRONZE,30)
  for sign in (-1,1):
   b=a+sign*.32;u=unit(b)
   k.block(u*2.929+up*.177,(1.463,.169,.144),blue,a=b,b=.038,tag='托梁')
   k.block(u*2.929+up*.254,(1.319,.048,.041),warm,BRONZE,b,b=.013,tag='压条')
   for h in [2.382,3.474]:
    dot(k,u*h+up*.262,.092)
  # Annular pinion wells; there is a view into the map below each arm.
  v=d*2.88
  k.drum(v+up*.207,.757,.122,night,n=80,b=.022,tag='小轮承台')
  ring(k,v+up*.332,.751,.048,.061,warm,n=80)
  ring(k,v+up*.335,.678,.143,.095,turq,ABS,n=80)
  k.block(v+up*.29,(1.501,.287,.169),on,a=a,b=.037,tag='桥')
  k.drum(v+up*.34,.174,.435,warm,BRONZE,n=36,b=.026,tag='轴肩')
  k.drum(v+up*.742,.099,.647,warm,BRONZE,n=28,b=.013,tag='不转心轴')
  # Run bearing tracks under the 56T wheel.
  a0=a+pi/4;v=unit(a0)
  k.block(v*2.878+up*.194,(1.564,.632,.164),blue,a=a0,b=.038,tag='方托臂')
  for s in [-1,1]:
   k.block(v*2.792+unit(a0+pi/2)*s*.244+up*.301,(1.178,.071,.078),gold,BRONZE,a0,b=.017,tag='鎏金护臂')
  # The index lamp is suspended above the teeth, clear of the skiff.
  k.block(v*2.566+up*1.149,(.59,.132,.135),on,a=a0,b=.025,tag='灯架')
  k.drum(v*2.313+up*1.209,.158,.146,warm,BRONZE,n=24,b=.023,tag='灯座')
  ring(k,v*2.313+up*1.353,.151,.041,.067,gold,n=32)
  k.drum(v*2.313+up*1.354,.112,.074,'e59038',WICK,n=24,b=.016,e=.17,tag='暖色镜片')
 ring(k,(0,0,.282),2.22,.187,.153,on,ABS,n=160,b=.04,label='滑道')
 ring(k,(0,0,.447),2.193,.039,.047,warm,n=160)
 ring(k,(0,0,.291),2.021,.058,.061,gold,n=160)
 for i in range(56):
  a=tau*i/56
  dot(k,unit(a)*2.086+up*.444,.049,'ffe1a2',mint,.029)
 # Static open centre. The aperture frames the photographed water.
 for i in [1,3,5,7]:
  a=tau*i/8
  k.block(unit(a)*1.124+up*.136,(1.96,.069,.081),'153747',a=a,b=.014,tag='辐条')
  k.block(unit(a)*1.085+up*.177,(1.872,.016,.014),warm,BRONZE,a,b=.004,tag='细金丝')
 k.drum((0,0,.114),.269,.732,on,n=48,b=.027,tag='中心轴')
 return kit(k,J,'frame')
carrier()
def glass():
 # A map on the underside of a transparent spindle. Its UVs use real metres
 # rather than a crop fitted by eye. All online and native bearings agree.
 n=224;r=2.043
 verts=[(cos(tau*i/n)*r,sin(tau*i/n)*r,-.012) for i in range(n)]
 mesh=bpy.data.meshes.new('湖面 · 现代影像')
 mesh.from_pydata(verts,[],[list(range(n))]);mesh.update()
 uv=mesh.uv_layers.new(name='北向上')
 for loop in mesh.loops:
  x,y,z=verts[loop.vertex_index]
  uv.data[loop.index].uv=(.5+x*spec/meta['width'],.5+y*spec/meta['width'])
 mat=bpy.data.materials.new('湖底 · 2024年3月3日');mat.use_nodes=True
 nodes=mat.node_tree.nodes;links=mat.node_tree.links
 tex=nodes.new('ShaderNodeTexImage')
 tex.image=bpy.data.images.load(str(R/'static/end/orbit.webp'));tex.image.pack()
 tex.location=(-820,110)
 tint=nodes.new('ShaderNodeMixRGB');tint.blend_type='MULTIPLY'
 tint.inputs[0].default_value=.54;tint.inputs[2].default_value=(.262,.606,.97,1);tint.location=(-492,123)
 links.new(tex.outputs[0],tint.inputs[1])
 shader=nodes['Principled BSDF'];shader.inputs['Roughness'].default_value=.424
 shader.inputs['Emission Strength'].default_value=.516
 links.new(tint.outputs[0],shader.inputs['Base Color']);links.new(tint.outputs[0],shader.inputs['Emission Color'])
 mesh.materials.append(mat)
 obj=st.add_mesh(mesh,'今 · 2024年3月3日',where=W)
 register(obj,'texture')
 k=Kit('岸 · 鎏金蚀刻')
 def trace(xy,w,c,e=0):
  pts=[V(((x-meta['centre'][0])/spec,(y-meta['centre'][1])/spec,.019)) for x,y in xy]
  s=[]
  for p in pts:
   if not s or (p-s[-1]).length>.001:s.append(p)
  if len(s)>1:
   k.piece('湖岸' if not e else '苏堤')
   k.tube(s,w,c,BRONZE,8,e=e)
 for a in meta['outlines']:trace(a,.0044,'dba151')
 trace(meta['ridge'],.0076,gold,.451)
 kit(k,W,'shore')
glass()
motor=piece(names[0],G,'rim',(0,0,.852))
for j in range(4):
 p=unit(tau*j/4)*2.88
 o=piece(names[1],G,'gear'+str(j),p+up*.852,a=pi/16)
 movables.append((o,-3.5,pi/16))
# Two tiny human figures, seen from the same vertical sightline as the lake.
boat=piece(names[2],N,'boat')
k=Kit('粒 · 两位看雪人')
for j,x in enumerate((.177,1.201)):
 c='9e5133' if j else 'd6ded7'
 k.block((x,0,1.758),(.203,.304,.186),c,b=.031,tag='毳衣' if not j else '短蓑')
 for s in [-1,1]:
  k.drum((x,.136*s,1.781),.044,.094,'c19354',ABS,14,b=.017,tag='握手')
 k.drum((x,0,1.842),.109,.129,'f5bd4b',ABS,24,b=.012,tag='首')
 if not j:
  k.drum((x,0,1.95),.122,.089,night,ABS,20,b=.017,tag='巾')
  k.pin((x,0,2.031),mint,ABS,.201,n=20,open=True,part=True)
 else:
  k.barrel((x,0,1.935),[(0,.203),(.022,.221),(.107,.099),(.128,.056)],'d79a44',ABS,24,tag='笠')
  k.pin((x,0,2.061),warm,BRONZE,.154,n=18,part=True)
crew=kit(k,N,'boat')
movables.extend([(boat,1,0),(crew,1,0)])
caps=[];studs=[]
for i,t in enumerate(title):
 v=unit(3*pi/4-i*pi*.5)*2.59*sqrt(2)
 k=Kit('方 · '+t)
 k.block((0,0,.429),(1.819,1.819,.124),on,b=.063,tag='印托')
 k.block((0,0,.537),(1.869,1.869,.088),warm,BRONZE,b=.04,tag='托箍')
 k.block((0,0,.671),(1.816,1.816,.203),blue,b=.073,tag='釉盖')
 for x in [-1,1]:
  for y in [-1,1]:
   k.pin((x*.78,y*.78,.74),warm,BRONZE,n=18,part=True)
 k.drum((0,0,.69),.388,.415,'a77836',BRONZE,24,b=.034,tag='顶销')
 kit(k,Z,'base'+str(i),p=v)
 for tag in ['印 · '+t+'.001','字 · '+t]:
  o=piece(tag,Z,'cap'+str(i) if tag.startswith('印') else 'ink'+str(i),v+up*.817,s=.794)
  caps.append((i,o))
 # The four characters stay upright while the pinions turn underneath them.
 v=unit(pi/2-i*pi/2)*2.88
 k=Kit('字钉 · '+signs[i])
 k.drum((0,0,1.183),.397,.161,night,ABS,n=56,b=.035,tag='钉座')
 ring(k,(0,0,1.344),.415,.086,.101,warm,n=52,b=.022)
 ring(k,(0,0,1.41),.395,.027,.035,gold,n=52)
 k.drum((0,0,1.331),.345,.092,'07525c',ABS,n=60,b=.024,tag='绿釉')
 k.drum((0,0,1.425),.317,.027,'142835',ABS,n=56,b=.009,tag='扶手')
 a=kit(k,D,'key'+str(i),p=v)
 studs.append((i,a))
 name='铭 · '+signs[i];cu=bpy.data.curves.new(name,'CURVE')
 cu.dimensions='2D';cu.resolution_u=1;cu.fill_mode='BOTH'
 for line in ink[signs[i]]:
  spline=cu.splines.new('POLY');spline.points.add(len(line)-1)
  for pt,(x,y) in zip(spline.points,line):pt.co=(x*.581,y*.581,0,1)
  spline.use_cyclic_u=True
 cu.extrude=.003;cu.bevel_depth=.0015;cu.bevel_resolution=1
 if i==0:
  fill=bpy.data.materials.new('铭 · 暖银');fill.use_nodes=True
  p=fill.node_tree.nodes.get('Principled BSDF')
  p.inputs['Base Color'].default_value=(1,.785,.468,1)
  p.inputs['Emission Color'].default_value=(1,.636,.263,1)
  p.inputs['Emission Strength'].default_value=.48
 cu.materials.append(fill)
 o=bpy.data.objects.new(name,cu);st.col(D).objects.link(o)
 o.location=v+up*1.458
 register(o,'type'+str(i));studs.append((i,o))
def light(name,p,col,power,x,y):
 ob=st.mark('斜照',p,col,power,kind='AREA',name=name)
 ob.data.shape='RECTANGLE';ob.data.size=x;ob.data.size_y=y
 ob.rotation_euler=(V((0,0,.73))-V(p)).to_track_quat('-Z','Y').to_euler()
def studio():
 sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=True
 sc.cycles.max_bounces=6
 sc.render.fps=24
 sc.render.resolution_percentage=100
 sc.render.resolution_x=sc.render.resolution_y=1792
 sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
 sc.render.film_transparent=True
 sc.view_settings.view_transform='AgX'
 sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.09
 w=sc.world=bpy.data.worlds.new('银蓝天空')
 w.use_nodes=True;b=w.node_tree.nodes.get('Background')
 b.inputs[0].default_value=(.114,.226,.327,1);b.inputs[1].default_value=.638
 light('檐火',(-5.5,5.44,7.31),(1,.771,.566),1217,2.6,5.8)
 light('玉色',(4.781,1.95,4.933),(.444,.773,1),762,.871,5.1)
 light('金边',(-1.338,-6.308,3.547),(1,.817,.51),602,5.128,.698)
 light('冬雪',(-5.3,-1.824,2.38),(.475,.702,.99),256,.861,4.113)
 data=bpy.data.cameras.new('水镜')
 cam=bpy.data.objects.new('正射 · 湖心',data);st.col(L).objects.link(cam)
 cam.location=(0,0,20);data.type='ORTHO';data.ortho_scale=8.79;sc.camera=cam
 return cam
cam=studio()
print('Constructed',sum(o.data.get('part_count',0)for layer in groups.values() for o in layer),'components',flush=True)
sc.render.threads_mode='FIXED';sc.render.threads=int(os.environ.get('THREADS','3'))
if os.environ.get('DENOISE','1')=='0':sc.cycles.use_denoising=False
sc.cycles.samples=int(os.environ.get('SAMPLES','24'))
def renderfile(name,width,span=8.58,x=0,y=0,ratio=1):
 cam.data.ortho_scale=span;cam.location=(x,y,20)
 sc.render.resolution_x=width;sc.render.resolution_y=round(width*ratio)
 sc.render.filepath=str(work/(name+'.png'))
 bpy.ops.render.render(write_still=True)
primary=3*pi/4
def turn(a):
 motor.rotation_euler.z=a
 for o,sign,offset in movables:o.rotation_euler.z=offset+sign*a
if os.environ.get('PROOF'):
 turn(primary)
 renderfile('proof',int(os.environ.get('PROOF')))
if os.environ.get('PLATES'):
 # Each optical plane has its own true orthographic projection. The game
 # turns them independently around the Z axes and re-computes live occlusion.
 import subprocess
 turn(0)
 out=R/'static'/'end';out.mkdir(exist_ok=True,parents=True)
 tx=[]
 def plate(label,layers,width,span,x=0,y=0,ratio=1):
  if os.environ['PLATES']!='all' and label not in os.environ['PLATES'].split(','):return
  for key,items in groups.items():
   for o in items:o.hide_render=key not in layers
  renderfile(label,width,span,x,y,ratio)
  subprocess.run(['convert',str(work/(label+'.png')),'-quality','94','-define','webp:method=6',str(out/(label+'.webp'))],check=True)
  tx.append(label)
 plate('cradle',['frame']+['base'+str(i) for i in range(4)],1728,8.42)
 plate('crown',['rim'],1056,4.766)
 plate('planet',['gear0'],384,1.552,2.88)
 plate('pointer',['boat'],928,4.24,0,0,.26)
 plate('stud',['key0'],256,.912,0,2.88)
 for i in range(4):
  v=unit(3*pi/4-i*pi*.5)*2.59*sqrt(2)
  plate('seal'+str(i),['cap'+str(i)],420,1.932,v.x,v.y)
 for layer in groups.values():
  for o in layer:o.hide_render=False
 print('Projected plates',tx)
def rig():
 story=json.loads((R/'work/dial.json').read_text())
 sc.frame_start=1;sc.frame_end=627
 sc['试拨']=json.dumps(story,ensure_ascii=False)
 # All moving teeth are driven from one spindle. The axle lamp, amber
 # pointer and both figures travel as a unit. In particular, a self-loop
 # makes a small excursion, then comes back to the same physical detent.
 for obj,ratio,bias in movables:
  curve=obj.driver_add('rotation_euler',2);drv=curve.driver
  v=drv.variables.new();v.name='wheel';v.type='SINGLE_PROP'
  v.targets[0].id=motor;v.targets[0].data_path='rotation_euler[2]'
  drv.expression=f'{bias}+wheel*({ratio})'
 def key(o,what,at):
  o.keyframe_insert(what,frame=at)
 def move(o,at,p):
  o.location=p;key(o,'location',at)
 def rotate(o,at,z):
  o.rotation_euler.z=z;key(o,'rotation_euler',at)
 prev=None
 for n,m in enumerate(story):
  at=m['at']
  sc.timeline_markers.new(m['name'],frame=at)
  if n and m['id']==prev['id']:
   rotate(motor,at-19,m['angle']+.197)
  rotate(motor,at,m['angle']);rotate(motor,at+9,m['angle'])
  for i,o in caps:
   h=.175 if m['id']==i else 0
   p=o.location.copy();p.z=.817+h
   move(o,at,p);move(o,at+13,p)
  prev=m
 for i,o in studs:
  q=o.location.copy()
  at=2+48*i
  move(o,at,q);move(o,at+8,q-up*.111);move(o,at+19,q)
 sc.timeline_markers.new('衣钵 · 分解',frame=530)
 sc.timeline_markers.new('镜 · 一湖',frame=627)
 for role,layer in groups.items():
  height=next((z for k,z in (('cap',2.16),('ink',2.16),('boat',3.14),('key',1.99),('type',1.99),('base',.71),('gear',1.13),('rim',1.14),('shore',-.485),('texture',-.488))if role.startswith(k)),0)
  for o in layer:
   p=o.location.copy()
   move(o,464,p);move(o,530,p+up*height);move(o,565,p+up*height);move(o,627,p)
 lookat=bpy.data.objects.new('镜头 · 轮轴',None)
 st.col(L).objects.link(lookat)
 track=cam.constraints.new(type='TRACK_TO')
 track.target=lookat;track.track_axis='TRACK_NEGATIVE_Z';track.up_axis='UP_Y'
 def look(at,p,target,d):
  move(cam,at,(p[0],p[1] if p[1] else -.001,p[2]))
  move(lookat,at,target)
  cam.data.ortho_scale=d*1.147;key(cam.data,'ortho_scale',at)
 look(1,(0,0,20),(0,0,.78),8.866)
 look(132,(3.11,-7.28,16.7),(0,0,.844),9.91)
 look(298,(-2.87,-6.716,16.346),(0,0,.844),9.94)
 look(445,(0,0,20),(0,0,.78),8.892)
 look(530,(11.7,-14.4,10.6),(0,0,1.551),10.37)
 look(565,(7.71,-14.3,11.7),(0,0,1.551),10.387)
 look(627,(0,0,20),(0,0,.78),8.861)
 sc.frame_set(1);bpy.context.view_layer.update()
 for screen in bpy.data.screens:
  for area in screen.areas:
   if area.type=='VIEW_3D':
    a=area.spaces.active;a.shading.type='SOLID';a.shading.color_type='VERTEX'
    a.shading.show_cavity=True;a.overlay.show_overlays=False;a.region_3d.view_perspective='CAMERA'
 txt=bpy.data.texts.new('一湖 · 读我')
 txt.write("""从舟子的一句话到湖面正上方，人的位置不再固定在看风景的这一侧。镜片里的西湖取自 2024 年 3 月 3 日的 Sentinel-2 L2A 51RTP 影像。可见光像元间距 10 米。金线依照 OpenStreetMap 的湖岸及苏堤走向绘制。不是明代实测。

时间线展示一条使用游戏转换函数运算的可能路径。第 1 帧以湖为镜，第 530 帧可分层看轴承，第 627 帧重新扣合。
一枚 56 齿轮带动四枚 16 齿轮，角速度比为 −3.5。四枚景物字钉与四枚心印各自独立。景物没有固定的心理含义。不要把印面看成等级。大轮会停，也随时能再转。

切到「渲染」看釉面与影像。网页中的指针读取本次看雪的记录。另可在三维机芯里改动条件，亲手试拨。机械结构为数字演示，未做实物制造公差或强度测试。
Contains modified Copernicus Sentinel data 2024
© OpenStreetMap contributors · ODbL 1.0
字体取自 Iansui / Ma Shan Zheng · SIL Open Font License 1.1""")
 sc.render.filepath='//OneLake-'
 bpy.ops.wm.save_as_mainfile(filepath=str(work/'OneLake.blend'),compress=True)
if os.environ.get('NATIVE'):rig()
