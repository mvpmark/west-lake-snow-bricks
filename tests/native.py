"""blender -b art/Huxinting.blend --python-exit-code 1 -P tests/native.py"""
import bpy, math, json
from pathlib import Path
sc=bpy.context.scene
keys={m['key']:m for m in bpy.data.meshes if 'key'in m}
print(sc.name,sc.camera.name,sc.frame_current)
assert '扉页' in sc.camera.name
assert len(sc.timeline_markers)>=43
assert len({m.frame for m in sc.timeline_markers})==len(sc.timeline_markers)
names=[m.camera.name for m in sc.timeline_markers]
for detail in ('梅下','放生池','三潭','保俶塔','雷峰','跨虹桥','压堤桥','东浦桥','锁澜桥','映波桥','望山桥','锦带桥','断桥'):
 assert any(detail in name for name in names),detail
assert len(bpy.data.texts)>=2
assert len(keys)>=142
assert 'Cold plum' in keys and 'A living branch' in keys
assert all('Tint' in k.color_attributes and 'Response' in k.attributes for k in keys.values())
# All kit metadata is editable on point attributes. Non-buildable scenery
# and the Cycles-only glass relief have no part partition.
kits={k:v for k,v in keys.items()if 'Piece'in v.attributes}
assert len(kits)>=85
for k,m in kits.items():
 ids=m.attributes['Piece']
 assert ids.domain=='POINT' and ids.data_type=='INT'
 assert len(ids.data)==len(m.vertices)
 assert m['part_count']==len(json.loads(m['part_list']))
assert all('Piece' in keys[k].attributes for k in ('GlazeHigh','Jinling rugs','Keel','White cup','Face | guest','Cold plum','Pine0','Baochu','Five openings'))
patches=[o for o in sc.objects if o.get('钉距')]
assert len(patches)>480
centres={(round(o.location.x/10.24),round(o.location.y/7.68)) for o in patches}
assert len(centres)==len(patches)
assert {(i,j)for i in range(-9,11)for j in range(-13,11)}<=centres
fill=[o for o in patches if o.get('俯拍延伸')]
assert fill and len({q.animation_data.action for q in fill})==1
assert not any(im.filepath and im.source=='FILE' and not im.packed_file for im in bpy.data.images)
for marker in sc.timeline_markers:
 sc.frame_set(marker.frame)
 assert sc.camera==marker.camera
 assert all(o.hide_render==(marker.frame!=81) and o.hide_viewport==o.hide_render for o in fill)
 assert all(math.isfinite(v) for v in sc.camera.matrix_world.translation)
# Registered local axes, and two views where tree branches once clipped
# through the near foreground. Short ray tests do not bake any geometry.
data=json.loads((Path(__file__).resolve().parents[1]/'art/site/lake.json').read_text())
axis=next(o for o in sc.objects if o.name.startswith('清喜阁局部坐标'))
assert abs(axis.rotation_euler.z-data['pavilion']['angle'])<1.e-5
for frame,dist in [(1,3.15),(41,1.37)]:
 sc.frame_set(frame)
 camera=sc.camera
 dg=bpy.context.evaluated_depsgraph_get()
 tr,br,bl,tl=camera.data.view_frame(scene=sc)
 for x,y in [(.08,.16),(.22,.096),(.29,.218),(.35,.23),(.5,.46),(.81,.51)]:
  local=tl.lerp(tr,x).lerp(bl.lerp(br,x),y)
  d=camera.matrix_world.to_quaternion()@local.normalized()
  ok,at,normal,idx,obj,transform=sc.ray_cast(dg,camera.matrix_world.translation,d,distance=dist)
  assert not ok,(camera.name,x,y,obj.name,at)
sc.frame_set(1)
track=[o.get('track') for o in sc.objects]
required=['teapot','ewer','pour','wine','bai','sweep','drinker.upper0','traveller.robe','ferryman.face','hands']
assert all(k in track for k in required)
for who in ('ferryman','guest'):
 mesh=keys['Face | '+who]
 jaw=mesh.shape_keys.key_blocks['语 · Jaw']
 assert sum((b.co-a.co).length>.001 for a,b in zip(mesh.vertices,jaw.data))>208
print('CAMERAS',len(sc.timeline_markers),'OBJECTS',len(sc.objects),'MESHES',len(bpy.data.meshes),'FACES',sum(len(m.polygons) for m in bpy.data.meshes),'MATERIALS',len(bpy.data.materials))
print('NATIVE VERIFIED')

enamel=bpy.data.scenes['印 · 四枚珐琅积木']
assert {o.get('印面')for o in enamel.objects if o.get('印面')}=={'照见','应缘','守白','系于相'}
if '台 · 六组积木' in bpy.data.scenes:
 stage=bpy.data.scenes['台 · 六组积木']
 bpy.context.window.scene=stage
 assert stage.frame_end==864 and len(stage.timeline_markers)==12
 assert len(stage.collection.children)==6
 assert sum(len(c.children) for c in stage.collection.children)==52
 assert sc['积木台零件数']==8411
 guide=next(t.as_string()for t in bpy.data.texts if t.name.startswith('00 ·'))
 assert guide.startswith('湖心亭看雪') and '台 · 六组积木' in guide
 from mathutils import Vector
 roots=[o for o in stage.objects if o.get('part_count')]
 byroot={r:[]for r in roots}
 for kit in stage.collection.children:
  for layer in kit.children:
   assert '装配' in layer
   for o in layer.objects:
    byroot[o.parent].append(o)
 assert len(roots)==6
 assert [o['part_count']for o in sorted(roots,key=lambda o:o.name)]==[469,6179,342,99,20,1302]
 for index,root in enumerate(sorted(roots,key=lambda o:o.name)):
  set0=byroot[root]
  assert len(set(set0))==len(set0)==root['part_count']
  assert {o['part_id'] for o in set0}==set(range(1,root['part_count']+1))
  for o in set0:
   assert 'Tint' in o.data.color_attributes and 'Response'in o.data.attributes
   assert o.data['source']in keys and len(o.data.materials)>0
   assert o['kit']==root['kit'] and 1<=o['group']<=13
  for off in (1,65,144):
   stage.frame_set(index*144+off)
   dg=bpy.context.evaluated_depsgraph_get()
   assert stage.camera.name.endswith(root.name.split(' · ')[1])
   travelling=sum(o.evaluated_get(dg).delta_location.length>1e-5 for o in set0)
   assert (travelling>0 if off==65 else travelling==0),(root.name,off,travelling)
   if off!=144:
    cam=stage.camera.evaluated_get(dg)
    scale=cam.data.ortho_scale
    inv=cam.matrix_world.inverted()
    for o in set0:
     transform=inv@o.evaluated_get(dg).matrix_world
     for point in o.bound_box:
      pt=transform@Vector(point)
      assert abs(pt.x)<scale*.49 and abs(pt.y)<scale*.312 and -cam.data.clip_end<pt.z<-.1,(index,off,o.name,pt,scale)
  print(root.name,root['part_count'])
 print('WORKBENCH VERIFIED')

if '盘 · 积木西湖' in bpy.data.scenes:
 # Every point retains the editable transform, colour, mould and its source index.
 import numpy as np
 from mathutils import Vector
 tray=bpy.data.scenes['盘 · 积木西湖']
 bpy.context.window.scene=tray
 assert tray.frame_start==1 and tray.frame_end==816 and len(tray.timeline_markers)==17
 assert tray['造型单元']==50259 and tray['格数']==152 and tray['地形比例']==4
 assert math.isclose(tray.unit_settings.scale_length,.008,abs_tol=1e-8)
 assert tray['单格距离（米）']*tray['格数']==tray['参考图幅（米）']
 assert len(tray.collection.children)==3
 assert '盘 · 积木西湖' in next(t.as_string()for t in bpy.data.texts if t.name.startswith('00 ·'))
 assert '50,259' in bpy.data.texts['03 · 湖山沙盘'].as_string()
 cases={o['地标']:o for o in tray.objects if o.get('地标')}
 assert len(cases)==15
 assert {'小瀛洲','三潭','一芥舟','压堤桥'}<=cases.keys()
 for p in [*data['marks'].items(),*((name,g['centre'])for name,g in data['gaps'].items()),('湖心亭',[0,0])]:
  name,(east,north)=p
  o=cases[name]
  assert abs(o['东距（米）']-east)+abs(o['北距（米）']-north)<.001
  assert abs(o.location.x*27.5-east-115)<.00031
  assert abs(o.location.y*27.5-north-254)<.00031
 tags=[int(o['沙盘编号'])for o in tray.objects if o.get('沙盘编号')]
 population={}
 for o in tray.objects:
  if not o.get('单元个数'):continue
  m=o.data;n=o['单元个数']
  population[o.name]=n
  assert len(m.vertices)==n
  assert len(o.modifiers)==1 and o.modifiers[0].type=='NODES'
  g=o.modifiers[0].node_group
  models=[node.inputs['Object'].default_value for node in g.nodes if node.type=='OBJECT_INFO']
  assert len(models)==2 and all(x and x.type=='MESH'for x in models)
  assert all(m.attributes[k].domain=='POINT'for k in ['Round','Glaze','Size','IndexOnTray'])
  q=np.empty(n,dtype='i')
  m.attributes['IndexOnTray'].data.foreach_get('value',q)
  tags.extend(q.tolist())
  sizes=np.empty(n*3,dtype='f')
  m.attributes['Size'].data.foreach_get('vector',sizes)
  assert np.isfinite(sizes).all() and sizes.min()>0
  col=np.empty(n*4,dtype='f')
  m.attributes['Glaze'].data.foreach_get('color',col)
  assert np.isfinite(col).all() and 0<=col.min()<=col.max()<=1.001
 assert sorted(tags)==list(range(1,50260))
 tray.frame_set(1)
 dg=bpy.context.evaluated_depsgraph_get()
 counts={k:0 for k in population}
 for sample in dg.object_instances:
  if sample.is_instance and sample.parent and sample.parent.name in counts:
   counts[sample.parent.name]+=1
 assert counts==population,(counts,population)
 for m in sorted(tray.timeline_markers,key=lambda q:q.frame):
  tray.frame_set(m.frame)
  dg=bpy.context.evaluated_depsgraph_get()
  cam=tray.camera.evaluated_get(dg)
  assert tray.camera==m.camera and cam.data.type=='ORTHO'
  M=cam.matrix_world.inverted()
  scale=cam.data.ortho_scale
  if m.frame<=49:
   pts=[(x,y,z)for x in (-78,78)for y in (-78,78)for z in (-4.83,.524)]
  else:
   label=m.name.split(' · ',1)[1]
   children=[o.evaluated_get(dg)for o in cases[label].children]
   pts=[o.matrix_world@Vector(p)for o in children for p in o.bound_box]
   assert len(pts)>64,(m.frame,label,len(pts))
  for v in pts:
   p=M@Vector(v)
   assert abs(p.x)<scale*.491 and abs(p.y)<scale*.328 and -cam.data.clip_end<p.z<-.1,(m.frame,m.name,p,scale)
 print('TABLE VERIFIED',sum(population.values()),'instances',len(tags),'units',len(cases),'stops')
