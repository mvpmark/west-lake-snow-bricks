"""Add the fourth editable scene to an intact three-scene volume.
Run node art/relief.mjs before this file. DRAFT=1 builds an independent test.
Blender's point attributes and geometry nodes are sufficient at playback.
"""
import bpy,bmesh,json,math,os
from pathlib import Path
from mathutils import Vector as V
import numpy as np

root=Path(__file__).resolve().parents[1]
out=root/'work'
spec=json.loads((out/'lake-table.json').read_text())
a=np.fromfile(out/'lake-table.bin','<f4').reshape(spec['elements'],spec['stride'])
assert a.shape[1]==12 and np.all(np.isfinite(a))
assert np.all((a[:,3:6]>0))
draft=bool(os.environ.get('DRAFT'))
if draft:bpy.ops.wm.read_factory_settings(use_empty=True)
master=bpy.context.scene
name='盘 · 积木西湖'
assert name not in bpy.data.scenes
if not draft:assert '台 · 六组积木'in bpy.data.scenes and '扉页'in master.camera.name
sc=bpy.data.scenes.new(name)
sc.unit_settings.system='METRIC'
sc.unit_settings.scale_length=.008
sc['参考图幅（米）']=4180
sc['地形比例']=4
sc['正北']='+Y'
sc['单格距离（米）']=27.5
sc['格数']=152
sc['造型单元']=len(a)
sc['来源']=spec['site']['vector']+' | '+spec['site']['tint']
sc.render.engine='CYCLES'
sc.render.resolution_x=2160
sc.render.resolution_y=1440
sc.render.resolution_percentage=100
sc.render.fps=24
sc.render.image_settings.file_format='PNG'
sc.render.filepath='//frames/Relief_'
sc.cycles.samples=22
sc.cycles.use_denoising=False
sc.cycles.max_bounces=5
sc.cycles.diffuse_bounces=2
sc.cycles.sample_clamp_indirect=4
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=-.04
sc.world=bpy.data.worlds.new('沙盘 · 散射天光')
sc.world.use_nodes=True
lamp=sc.world.node_tree.nodes.get('Background')
lamp.inputs[0].default_value=(.539,.687,.831,1)
lamp.inputs[1].default_value=.582

def group(col,name):
 c=bpy.data.collections.new(name)
 col.children.link(c)
 return c
def obj(col,name,data=None):
 o=bpy.data.objects.new(name,data)
 if col:col.objects.link(o)
 return o
def rgb(colors):
 col=np.array(colors,dtype=np.uint32)
 linear=np.column_stack([((col>>s)&255)/255. for s in (16,8,0)])
 val=np.where(linear<.04045,linear/12.92,((linear+.055)/1.055)**2.4)
 return np.column_stack([val,np.ones(len(col))]).astype(np.float32)
tints=rgb(a[:,8])
styles=[
 (.288,.019,.366),(.176,.203,.421),(.225,.71,.24),
 (.317,.024,.25),(.274,.19,.456),(.372,.024,.231)]
materials={}
def resin(style,points=False):
 key=(style,points)
 if key in materials:return materials[key]
 m=bpy.data.materials.new('沙盘 · '+spec['styles'][style]+(' / 点' if points else ' / 件'))
 m.use_nodes=True
 m.diffuse_color=(.161,.386,.441,1)
 tree=m.node_tree
 bs=tree.nodes['Principled BSDF']
 r,v,w=styles[style]
 bs.inputs['Roughness'].default_value=r
 bs.inputs['Metallic'].default_value=v
 bs.inputs['Coat Weight'].default_value=w
 bs.inputs['Coat Roughness'].default_value=.173
 if points:
  u=tree.nodes.new('ShaderNodeAttribute')
  u.attribute_type='INSTANCER'
  u.attribute_name='Glaze'
 else:u=tree.nodes.new('ShaderNodeObjectInfo')
 u.location=(-283,266)
 tree.links.new(u.outputs['Color'],bs.inputs['Base Color'])
 if style==3:
  tree.links.new(u.outputs['Color'],bs.inputs['Emission Color'])
  bs.inputs['Emission Strength'].default_value=.891
 materials[key]=m
 return m

moulds={}
def mould(round_,style,points=False,body=(1.,1.,1.)):
 key=(round_,style,points,body)
 if key in moulds:return moulds[key]
 m=bpy.data.meshes.new('沙盘 · '+('圆' if round_ else '方')+' / '+spec['styles'][style])
 bm=bmesh.new()
 if round_:
  bmesh.ops.create_cone(bm,cap_ends=True,segments=20 if points else 36,radius1=.5,radius2=.5,depth=1)
 else:bmesh.ops.create_cube(bm,size=1.)
 for v in bm.verts:
  for j in range(3):v.co[j]*=body[j]
 bevel=min(.047 if round_ else .026,min(body)*.16)
 edges=[e for e in bm.edges if not round_ or abs(e.verts[0].co.z-e.verts[1].co.z)<1.e-6]
 bmesh.ops.bevel(bm,geom=edges,offset=bevel,segments=2,profile=.5,affect='EDGES')
 if round_:
  bm.normal_update()
  for face in bm.faces:face.smooth=abs(face.normal.z)<.999
 bm.to_mesh(m);bm.free();m.update()
 m.materials.append(resin(style,points))
 moulds[key]=m
 return m

def instances(style):
 # The two unlinked objects are internal templates reached by Object Info.
 # Each coloured point is editable and contains its own transform.
 g=bpy.data.node_groups.new('沙盘 · 铺设'+spec['styles'][style],'GeometryNodeTree')
 g.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
 g.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
 def node(kind,x,y,label=''):
  p=g.nodes.new(kind)
  p.location=(x,y)
  if label:p.label=label
  return p
 connect=g.links.new
 src=node('NodeGroupInput',-871,413)
 outp=node('NodeGroupOutput',487,357)
 size=node('GeometryNodeInputNamedAttribute',-760,-240,'每件尺寸')
 size.data_type='FLOAT_VECTOR';size.inputs['Name'].default_value='Size'
 select=node('GeometryNodeInputNamedAttribute',-816,181,'圆钉')
 select.data_type='BOOLEAN';select.inputs['Name'].default_value='Round'
 invert=node('FunctionNodeBooleanMath',-522,154,'方砖')
 invert.operation='NOT';connect(select.outputs['Attribute'],invert.inputs[0])
 join=node('GeometryNodeJoinGeometry',261,373)
 for circular in (False,True):
  m=mould(circular,style,True)
  p=obj(None,'暗匣 · '+m.name,m)
  y=-93 if circular else 307
  source=node('GeometryNodeObjectInfo',-415,y-161,'圆钉模具' if circular else '方砖模具')
  source.inputs['Object'].default_value=p
  source.inputs['As Instance'].default_value=False
  ins=node('GeometryNodeInstanceOnPoints',-97,y,'圆钉' if circular else '方砖')
  connect(src.outputs['Geometry'],ins.inputs['Points'])
  connect(select.outputs['Attribute'] if circular else invert.outputs[0],ins.inputs['Selection'])
  connect(size.outputs['Attribute'],ins.inputs['Scale'])
  connect(source.outputs['Geometry'],ins.inputs['Instance'])
  connect(ins.outputs['Instances'],join.inputs['Geometry'])
 connect(join.outputs['Geometry'],outp.inputs['Geometry'])
 return g

templates={}
def field(ids,parent,title,style):
 rows=a[ids]
 assert len(rows) and np.all(rows[:,7]==0)
 m=bpy.data.meshes.new('格点 · '+title)
 xyz=rows[:,:3].copy()
 xyz[:,2]+=rows[:,5]*.5
 m.from_pydata(xyz.tolist(),[],[])
 attr=m.attributes.new(name='Size',type='FLOAT_VECTOR',domain='POINT')
 attr.data.foreach_set('vector',np.ascontiguousarray(rows[:,3:6]).ravel())
 attr=m.attributes.new(name='Round',type='BOOLEAN',domain='POINT')
 attr.data.foreach_set('value',(rows[:,10]>0).ravel())
 attr=m.color_attributes.new(name='Glaze',type='FLOAT_COLOR',domain='POINT')
 attr.data.foreach_set('color',tints[ids].ravel())
 attr=m.attributes.new(name='IndexOnTray',type='INT',domain='POINT')
 attr.data.foreach_set('value',(ids+1).astype(np.int32))
 m.update()
 o=obj(parent,'格点 · '+title,m)
 o['单元个数']=len(ids)
 if style not in templates:templates[style]=instances(style)
 o.modifiers.new('积木 · 圆钉与方砖','NODES').node_group=templates[style]

def independent(index,container,holder,title,base,walled=False):
 x,y,b,w,d,h,c,s,rgb,f,cylinder,k=map(float,a[index])
 size=(w,d,h)
 m=mould(bool(cylinder),int(f),body=size if walled else (1.,1.,1.))
 o=obj(container,title,m)
 if holder is not None:o.parent=holder
 o.location=V((x,y,b+h*.5))-base
 o.color=tints[index]
 if not walled:o.scale=size
 o.rotation_euler.z=math.atan2(s,c)
 o['沙盘编号']=int(index+1)
 return o

base=group(sc.collection,'山水 · 格点、湖面与漆盘')
visitors=group(sc.collection,'点景 · 十五处')
rig=group(sc.collection,'光与镜 · 沙盘')
for i,title in enumerate(spec['names'],1):
 ids=np.flatnonzero(a[:,11]==i)
 assert len(ids)==spec['totals'][i-1]
 parent=group(visitors if i<=15 else base,'盘 %02d · %s'%(i,title))
 parent['造型单元']=len(ids)
 if 16<=i<=18:
  for style in sorted(set(a[ids,9].astype(int))):
   field(ids[a[ids,9]==style],parent,title+' · '+spec['styles'][style],int(style))
 else:
  at=V((0,0,0))
  holder=None
  if i<=15:
   p=spec['points'][i-1]
   at=V((p['u'],p['v'],p['seat']))
   holder=obj(parent,'盘 · '+title)
   holder.location=at;holder.empty_display_size=.5
   holder['东距（米）']=p['x'];holder['北距（米）']=p['y']
   holder['地标']=title
  for k,index in enumerate(ids,1):
   o=independent(index,parent,holder,'盘 %s · %03d'%(title,k),at,i==19)
print('Lake table',len(sc.objects),len(templates),'trees',len(moulds),'moulds',flush=True)
# Neutral curved-looking surface. The orthographic cameras never see its edges.
top=bpy.data.meshes.new('沙盘 · 桌布')
top.from_pydata([(-1390,-1390,-4.83),(1390,-1390,-4.83),(1390,1390,-4.83),(-1390,1390,-4.83)],[],[(0,1,2,3)])
cloth=bpy.data.materials.new('沙盘 · 蓝绒')
cloth.use_nodes=True
bs=cloth.node_tree.nodes['Principled BSDF']
bs.inputs['Base Color'].default_value=(.007,.024,.045,1)
bs.inputs['Roughness'].default_value=.728
top.materials.append(cloth)
obj(rig,'沙盘 · 背景',top)

for lampname,xyz,light_type,power,radius,tint in [
 ('雪窗',(-122,-153,197),'SUN',1.563,.128,(1,.895,.72)),
 ('湖光',(-78,-129,139),'AREA',63200,117,(.91,.959,1)),
 ('山岚',(86,149,89),'AREA',83800,109,(.694,.863,1)),
 ('金箔',(-133,88,53),'AREA',42011,81,(1,.71,.496))]:
 light=bpy.data.lights.new('盘 · '+lampname,light_type)
 ob=obj(rig,'光 · '+lampname,light)
 ob.location=V(xyz)
 ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
 light.energy=power;light.color=tint
 if light_type=='SUN':light.angle=radius
 else:light.shape='DISK';light.size=radius

def look(index,title,where,span,angle,tilt,dist):
 cam=bpy.data.cameras.new('盘镜 · '+title)
 cam.type='ORTHO';cam.ortho_scale=span
 cam.clip_start=.07;cam.clip_end=2000
 ob=obj(rig,cam.name,cam)
 v=V((math.sin(angle)*math.cos(tilt),-math.cos(angle)*math.cos(tilt),math.sin(tilt)))
 ob.location=V(where)+v*dist
 ob.rotation_euler=(math.pi/2-tilt,0,angle)
 frame=1+48*index
 m=sc.timeline_markers.new('%02d · %s'%(index+1,title),frame=frame)
 m.camera=ob
 cam.display_size=.25
 if index==0:sc.camera=ob
 return frame
look(0,'湖山全览',(0,0,2.9),239,.304,.769,414)
look(1,'正北 · 俯看',(0,0,0),248,0,math.pi*.5,414)
shots=[]
for i,p in enumerate(spec['points']):
 title=p['name']
 span,angle,tilt={
  '亭':(8.63,.471,.543),'梅':(6.94,.41,.639),'塔':(17.25,.764,.443),
  '塔心':(13.83,-2.51,.506),'岛':(19.82,.278,.784),'潭':(10.82,.491,.444),
  '舟':(9.18,.447,.449)
 }.get(p['kind'],(6.96,p['angle']-.718,.59))
 h=(p['top']+p['seat'])*.5-{'塔':.71,'塔心':.604}.get(p['kind'],0.)
 cam=look(i+2,title,(p['u'],p['v'],h),span,angle,tilt,71)
 shots.append('%03d　%s'%(cam,title))
sc.frame_start=1;sc.frame_end=48*17;sc.frame_set(1)
manifest=bpy.data.texts.new('03 · 湖山沙盘')
manifest.write('湖山沙盘　／　西湖格化小景\n\n')
manifest.write('场景「盘 · 积木西湖」。每格代表 27.5 米，正北沿 +Y。在这个模型里，一格宽 8 毫米。\n')
manifest.write('岸、湖和草木在「山水」中以几何节点布置。可在编辑模式移动格点。\n')
manifest.write('Size 是三轴尺寸，Glaze 是釉色，Round 选择方砖或圆钉，IndexOnTray 是场内顺序。\n')
manifest.write('十五处点景用独立零件组成，移动同名空物体可以带走完整地标。\n')
manifest.write('地形纵向约放大四倍，近水岸坡至少保留一层，砖面分级。仅为模型地表，无实测海拔含义。\n')
manifest.write('地图数据来自 OpenStreetMap，卫星绿光及近红外仅参与配色。\n')
manifest.write('现代地表经简化。舟是游戏出发位置，塔、桥、亭等单独放大，阮公墩依年代略去。\n')
manifest.write('方砖、圆钉和装饰体单独计数，共 %s 个造型单元，不计入六组拼搭台的件数。\n\n'%format(len(a),','))
manifest.write('001　湖山全览\n049　正北 · 俯看\n'+'\n'.join(shots)+'\n\n')
for item in ['vector','surface','tint']:
 manifest.write(spec['site'][item]+'\n')
manifest.cursor_set(0)
if draft:
 bpy.context.window.scene=sc
else:
 guide=next(t for t in bpy.data.texts if t.name.startswith('00 ·'))
 guide.cursor_set(len(guide.lines)-1,character=len(guide.lines[-1].body))
 guide.write('\n场景「盘 · 积木西湖」另有可编辑的湖山沙盘及 17 个镜头。用法见 03 · 湖山沙盘。\n')
 guide.cursor_set(0)
 assert bpy.context.scene==master
 assert '扉页'in master.camera.name
 notes=next(t for t in bpy.data.texts if t.name.startswith('01 ·'))
 notes.clear();notes.write((root/'research'/'依据与取舍.md').read_text());notes.cursor_set(0)
path=os.environ.get('OUTPUT_BLEND')or str(out/('sample-tray.blend' if draft else 'atlas.blend'))
bpy.ops.wm.save_as_mainfile(filepath=path,compress=True)
print('SAVED',path,len(sc.timeline_markers),'cameras',flush=True)
if draft and os.environ.get('PROOF'):
 sc.render.threads_mode='FIXED';sc.render.threads=1
 sc.render.resolution_x=int(os.environ.get('PROOF_SIZE',690))
 sc.render.resolution_y=int(sc.render.resolution_x*2/3)
 sc.cycles.samples=int(os.environ.get('PROOF_SAMPLES',2))
 sc.cycles.use_denoising=True
 sc.render.use_persistent_data=True
 for f in os.environ['PROOF'].split(','):
  sc.frame_set(int(f))
  sc.render.filepath=str(out/('sample-tray-'+f+'.png'))
  bpy.ops.render.render(write_still=True)
