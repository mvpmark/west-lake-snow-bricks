"""Blender checks, for both the addendum and the full native file."""
import bpy,numpy as np
from pathlib import Path
from math import pi,cos,sin,isclose
import json
r=Path(__file__).resolve().parents[1]
s=bpy.data.scenes['机 · 一念']
bpy.context.window.scene=s
mesh=[o for o in s.objects if o.type=='MESH']
by={i:[o for o in mesh if o.get('机芯组')==i] for i in range(32)}
assert len(by[5])==len(by[10])==1
assert all(len(by[i])==2 for i in [1,2,3,4,6,7,8,9])
assert len(s.timeline_markers)==12 and s.frame_end==625
assert s.render.fps==24
assert all('Piece' in o.data.attributes for o in mesh)
moves=json.loads(s['试拨'])
assert [x['id'] for x in moves]==[0,1,1,2,0,3,0,1,0,0]
coords={}
for m in mesh:
 a=np.ones((len(m.data.vertices),4),np.float32)
 b=np.empty(len(a)*3,np.float32);m.data.vertices.foreach_get('co',b)
 a[:,:3]=b.reshape((-1,3));coords[m]=a
assert all(o.rotation_euler.x==0. and o.rotation_euler.y==0. for o in mesh)
lo,hi=np.ones(2)*2,np.ones(2)*-2
motor=by[5][0]
hand=by[10][0]
for frame in range(1,626):
 s.frame_set(frame);bpy.context.view_layer.update();dep=bpy.context.evaluated_depsgraph_get()
 theta=motor.evaluated_get(dep).rotation_euler.z
 assert abs(theta-hand.evaluated_get(dep).rotation_euler.z)<.000018,(frame,theta,hand.rotation_euler.z)
 for i in range(6,10):
  for o in by[i]:
   o=o.evaluated_get(dep)
   assert abs(o.rotation_euler.z-pi/16+3.5*theta)<.000024,(o.name,theta,o.rotation_euler.z)
   assert abs(o.location.xy.length-2.88)<.0002
 for q in moves:
  if q['at']==frame:
   assert isclose(theta,q['angle'],abs_tol=.0002)
   for j in range(4):
    assert abs(by[j+1][0].evaluated_get(dep).location.z-1.015-(.157 if j==q['id']else 0))<.0003
 if frame%12!=1 or (frame>1 and frame<433 and frame%48!=1):continue
 cam=s.camera.evaluated_get(dep)
 m=cam.calc_matrix_camera(dep,x=s.render.resolution_x,y=s.render.resolution_y)@cam.matrix_world.inverted()
 for o,a in coords.items():
  o=o.evaluated_get(dep)
  t=a@np.asarray(m@o.matrix_world).T
  assert t[:,3].min()>.5,(frame,o.name,cam.name,cam.location[:],cam.type,cam.data.lens,cam.matrix_world,o.matrix_world,t[:,3].min(),bpy.context.scene.name)
  xy=t[:,:2]/t[:,3:4]*.5+.5
  lo=np.minimum(lo,xy.min(axis=0));hi=np.maximum(hi,xy.max(axis=0))
print('Visible area',lo,hi,flush=True)
assert lo.min()>.019 and hi.max()<.981,(lo,hi)
print('INSTRUMENT VERIFIED',len(mesh),'objects',sum(len(x) for x in coords.values()),'vertices',flush=True)
