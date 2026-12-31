"""Run via Blender with the independent or the combined native file open."""
from math import cos,sin,pi
from collections import defaultdict
import bpy,json
import numpy as np
s=bpy.data.scenes['轮 · 一湖']
old=bpy.context.scene
bpy.context.window.scene=s
g=defaultdict(list);corners={}
for o in s.objects:
 if '通道' in o:
  g[o['通道']].append(o)
  if o.type=='MESH':
   co=np.ones((len(o.data.vertices),4),'float32')
   raw=np.empty(len(co)*3,'float32')
   o.data.vertices.foreach_get('co',raw)
   co[:,:3]=raw.reshape((-1,3))
   corners[o.name]=co
  else:corners[o.name]=np.array([(*p,1) for p in o.bound_box])
assert len(s.timeline_markers)==12 and s.frame_end==627 and s.render.fps==24
assert len(g['boat'])==2 and len(g['rim'])==1 and len(g['frame'])==1
assert len([a for a in g if a.startswith('gear')])==4
parts=sum(o.data.get('part_count',0)for layer in g.values() for o in layer)
assert parts>=700
tex=next(x.image for x in g['texture'][0].data.materials[0].node_tree.nodes if x.type=='TEX_IMAGE')
assert tex.packed_file and tuple(tex.size)==(1300,1300)
assert not any(x.library for group in (bpy.data.scenes,bpy.data.images,bpy.data.objects,bpy.data.meshes,bpy.data.actions) for x in group)
positions=json.loads(s['试拨'])
lo=0.;hi=0.
for i in range(1,628):
 s.frame_set(i)
 dep=bpy.context.evaluated_depsgraph_get()
 def obj(role,i=0):return g[role][i].evaluated_get(dep)
 a=obj('rim').rotation_euler.z
 for j in range(2):
  assert abs(obj('boat',j).rotation_euler.z-a)<.00001
 for j in range(4):
  side=obj('gear'+str(j))
  assert abs(side.rotation_euler.z+3.5*a-pi/16)<.00003
  assert abs(side.location.xy.length-2.88)<.0002 and not obj('key'+str(j)).rotation_euler.z
 for move in positions:
  if move['at']==i:
   assert abs(move['angle']-a)<.0002
   for j in range(4):
    assert abs(obj('cap'+str(j)).location.z-.817-(.175 if j==move['id'] else 0))<.0003
 if i%4!=1 and not i in (530,565,627):continue
 cam=s.camera.evaluated_get(dep)
 lens=cam.calc_matrix_camera(dep,x=s.render.resolution_x,y=s.render.resolution_y)@cam.matrix_world.inverted()
 for os in g.values():
  for ob in os:
   o=ob.evaluated_get(dep)
   xy=(corners[ob.name]@np.asarray(lens@o.matrix_world).T)[:,:2]
   if np.max(abs(xy))>1 and np.max(abs(xy))>max(abs(lo),hi):print('crop',i,ob.name,np.max(abs(xy)))
   lo=min(lo,float(xy.min()));hi=max(hi,float(xy.max()))
print('Bounding boxes in lens NDC',lo,hi)
assert lo> -1 and hi<1
s.frame_set(1)
bpy.context.window.scene=old
print('VERIFIED · ARMILLARY',len(corners),parts)
