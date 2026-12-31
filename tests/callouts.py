"""Trace the end of each printed leader to the frontmost surface in Blender.
Run on either the supplemental file or the full native scene.
"""
import bpy, re, json
from mathutils import Vector
from pathlib import Path

s=bpy.data.scenes['机 · 一念']
bpy.context.window.scene=s
s.render.resolution_x=1884
s.render.resolution_y=1560
book=(Path(__file__).resolve().parents[1]/'docs/booklet.py').read_text()
marks=re.findall(r"^plateMark\('(.+?)',([.\d]+),([.\d]+),.*$",book,re.M)
targets={
 '珐琅印':(1,'底色'),'船灯':(10,'灯帽'),'条件键':(12,'键面'),'拨键':(15,'键面'),
 '小舟':(10,'灯帽'),'摇柄':(6,'摇柄'),'随动轮':(8,'铜圈'),'中心轮':(5,'轮辐'),'键座':(25,'键轴')
}
assert len(marks)==9 and set(targets)==set(label for label,_,_ in marks)
for frame,batch in [(1,marks[:4]),(529,marks[4:])]:
 s.frame_set(frame)
 bpy.context.view_layer.update()
 view=bpy.context.evaluated_depsgraph_get()
 cam=s.camera.evaluated_get(view)
 world=cam.matrix_world.normalized() @ cam.calc_matrix_camera(view,x=1884,y=1560).inverted()
 eye=cam.matrix_world.translation
 for label,u,v in batch:
  projected=world @ Vector([2*float(u)-1,1-2*float(v),-.1,1.])
  ray=(projected.xyz/projected.w-eye).normalized()
  found,_,_,index,obj,_=s.ray_cast(view,eye,ray,distance=44)
  assert found,(frame,label)
  mesh=obj.data
  vertex=mesh.polygons[index].vertices[0]
  item=mesh.attributes['Piece'].data[vertex].value
  assert item>0,(frame,label,item)
  face=(obj['机芯组'],json.loads(mesh['part_list'])[item-1])
  assert face==targets[label],(frame,label,face)
print('NATIVE CALLOUTS VERIFIED',len(marks),'visible faces')
