"""Build the third Blender scene from the exact workbench placements.
    node art/cabinet.mjs
    blender -b art/Huxinting.blend -t 4 --python-exit-code 1 -P art/cabinet.py
The bake writes a temporary master, never an incremental second copy of a set.
No driver, Python handler, external asset or auto-execution is needed on open.
"""
from pathlib import Path
import math,bpy,json,os
from math import cos,sin,pi,tau
from mathutils import Vector as V,Matrix
import numpy as np
root=Path(__file__).resolve().parents[1]
master=bpy.context.scene
meshes={m['key']:m for m in bpy.data.meshes if m.get('key')}
doc=json.loads((root/'work'/'assembly.json').read_text())
assert '台 · 六组积木' not in bpy.data.scenes,'Use a fresh copy from npm run models'
sc=bpy.data.scenes.new('台 · 六组积木')
sc.render.engine='CYCLES'
sc.render.resolution_x=2200;sc.render.resolution_y=1420
sc.render.resolution_percentage=100;sc.render.fps=24
sc.render.image_settings.file_format='PNG'
sc.render.filepath='//frames/Stage_'
sc.cycles.samples=26;sc.cycles.use_denoising=False
sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=2
sc.cycles.sample_clamp_indirect=4
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=.191
sc.world=bpy.data.worlds.new('青釉 · 柔光')
sc.world.use_nodes=True
world=sc.world.node_tree.nodes.get('Background')
world.inputs[0].default_value=(.389,.536,.684,1);world.inputs[1].default_value=.401
def array(field,prop,d=1,kind='i'):
 a=np.empty(len(field)*d,dtype=kind)
 field.foreach_get(prop,a)
 return a if d==1 else a.reshape(-1,d)

def unpack(key):
 """Split a single linked mould at the native Piece point attribute.
 Preserve winding, polygon shading, per-vertex print and curved double lips."""
 mesh=meshes[key]
 vert=mesh.vertices;poly=mesh.polygons
 points=array(vert,'co',3,'f')
 colour=array(mesh.color_attributes['Tint'].data,'color_srgb',4,'f')
 attr=array(mesh.attributes['Response'].data,'vector',3,'f')
 owner=array(mesh.attributes['Piece'].data,'value')
 indices=array(mesh.loops,'vertex_index')
 starts=array(poly,'loop_start')
 shade=array(poly,'use_smooth',kind='?')
 ids=array(poly,'material_index')
 holder=owner[indices[starts]]
 assert np.all(np.diff(holder)>=0) and np.all(np.diff(owner)>=0)
 labels=json.loads(mesh['part_list'])
 result=[]
 for k,label in enumerate(labels):
  a,b=np.searchsorted(owner,[k+1,k+2])
  low,high=np.searchsorted(holder,[k+1,k+2])
  assert b>a and high>low,(key,k)
  st=starts[low];end=starts[high] if high<len(starts)else len(indices)
  links=indices[st:end]-a
  assert links.min()>=0 and links.max()<(b-a)
  centre=.5*(points[a:b].min(0)+points[a:b].max(0))
  # Bulk fill avoids temporary Python face lists and repeated tessellation.
  geom=bpy.data.meshes.new('件 · '+key+' %04d '%(k+1)+label)
  geom.vertices.add(int(b-a))
  geom.vertices.foreach_set('co',(points[a:b]-centre).ravel())
  geom.loops.add(int(end-st))
  geom.loops.foreach_set('vertex_index',links)
  geom.polygons.add(int(high-low))
  geom.polygons.foreach_set('loop_start',starts[low:high]-st)
  used=np.unique(ids[low:high])
  for index in used:geom.materials.append(mesh.materials[int(index)])
  geom.polygons.foreach_set('material_index',np.searchsorted(used,ids[low:high]).astype(np.int32))
  geom.polygons.foreach_set('use_smooth',shade[low:high])
  geom.update(calc_edges=True)
  data=geom.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='POINT')
  data.data.foreach_set('color_srgb',colour[a:b].ravel())
  geom.color_attributes.active_color=data
  data=geom.attributes.new(name='Response',type='FLOAT_VECTOR',domain='POINT')
  data.data.foreach_set('vector',attr[a:b].ravel())
  geom['source']=key;geom['piece']=k+1
  result.append((geom,V(centre),V(points[a:b].min(0)),V(points[a:b].max(0))))
 return result

def group(parent,name):
 collection=bpy.data.collections.new(name)
 parent.children.link(collection)
 return collection
def obj(col,name,block=None,parent=None):
 o=bpy.data.objects.new(name,block)
 col.objects.link(o)
 if parent:o.parent=parent
 if block==None:o.empty_display_size=.226
 return o
def coat(name,color,rough,metal=0):
 m=bpy.data.materials.new(name);m.use_nodes=True
 m.diffuse_color=(*color,1)
 p=m.node_tree.nodes['Principled BSDF']
 p.inputs['Roughness'].default_value=rough
 p.inputs['Metallic'].default_value=metal
 p.inputs['Base Color'].default_value=m.diffuse_color
 return m
ground=coat('靛 · 拼搭台',(.008,.022,.042),.593)
cyan=coat('汝 · 展座',(.046,.118,.141),.276,.073)
gold=coat('嵌 · 金线',(.528,.291,.096),.276,.684)
stripe=coat('碧 · 底圈',(.016,.064,.082),.233,.155)
def stand(index,folder,where,r):
 v=[];faces=[];mats=[];n=144
 shape=[(-.456,r*.934,3),(-.333,r*.969,1),(-.297,r*.985,2),(-.272,r*.987,2),(-.254,r*.985,3),(-.071,r,1),(-.039,r,1),(-.009,r-.03,1),(0,r-.093,1),(0,r-.157,2),(0,r-.176,1)]
 for j,(z,s,c)in enumerate(shape):
  v.extend((cos(tau*i/n)*s,sin(tau*i/n)*s,z) for i in range(n))
  if j:
   for i in range(n):
    k=(i+1)%n;l=(j-1)*n
    faces.append((l+i,l+k,l+k+n,l+i+n));mats.append(c)
 faces.append(tuple(range(len(v)-n,len(v))));mats.append(1)
 faces.append(tuple(range(n))[::-1]);mats.append(3)
 block=bpy.data.meshes.new('座 · '+str(index))
 block.from_pydata(v,[],faces)
 for m in [ground,cyan,gold,stripe]:block.materials.append(m)
 block.polygons.foreach_set('material_index',mats)
 block.update()
 o=obj(folder,'影台 · %02d'%(index+1),block)
 o.location=where
 # Short radial brass inlays at five-degree intervals, with four longer
 # quarter marks. Geometry holds up in grazing reflections across the glaze.
 v=[];faces=[]
 for i in range(72):
  t=i*tau/72
  a=.131 if i%18==0 else .082 if i%6==0 else .046
  b=.021 if i%18==0 else .012 if i%6==0 else .008
  k=len(v);s=r-.198
  for j,h in [(0,.0013),(.003,.0051)]:
   for x,y in [(s-a+j,-b+j),(s-j,-b+j),(s-j,b-j),(s-a+j,b-j)]:
    v.append((x*cos(t)-y*sin(t),x*sin(t)+y*cos(t),h))
  faces.append(tuple(range(k+4,k+8)))
  for l in range(4):
   m=k+(l+1)%4
   faces.append((k+l,m,4+m,4+k+l))
 ring=bpy.data.meshes.new('嵌铜 · 度')
 ring.from_pydata(v,[],faces)
 ring.materials.append(gold);ring.update()
 obj(folder,'嵌铜 · %02d'%(index+1),ring).location=where

def cove(folder,where,flat,u,index):
 path=[(-11.,-.455),(3.74,-.455)]
 for k in range(1,49):
  t=k*pi/96
  path.append((3.74+3.8*sin(t),-.455+3.8*(1-cos(t))))
 path.append((7.54,20.))
 v=[];faces=[];z=V((0,0,1))
 for i,(y,h)in enumerate(path):
  for x in (-12.,12.):v.append(where+x*u-y*flat+h*z)
  if i:
   a=2*i-2
   faces.append((a,a+1,a+3,a+2))
 sheet=bpy.data.meshes.new('黛色背景 · %02d'%index)
 sheet.from_pydata(v,[],faces)
 for face in sheet.polygons:face.use_smooth=True
 sheet.materials.append(ground);sheet.update()
 obj(folder,'弧幕 · 靛 %02d'%(index+1),sheet)

def orbit(folder,where,index,name,eye,u,v):
 # Light coordinates are relative to the eye, keeping the directions
 # consistent across the long hull and the forward-facing meal scene.
 flat=V((eye.x,eye.y,0)).normalized()
 cove(folder,where,flat,u,index)
 z=V((0,0,1))
 for i,(x,y,h,col,energy,w,dy)in enumerate([
  (-4.874,2.205,7.96,(1,.842,.688),1342,4.622,3.102),
  (4.236,3.681,5.936,(.784,.876,1),853,1.527,4.918),
  (3.21,-4.36,5.014,(.563,.818,1),1215,4.713,1.136),
  (-3.796,-3.813,3.93,(1,.682,.47),632,2.82,.866),
 ]):
  p=u*x+flat*y+z*h
  data=bpy.data.lights.new('柔光 · '+name+' %d'%i,'AREA')
  data.shape='RECTANGLE';data.size=w;data.size_y=dy
  data.color=col;data.energy=energy;data.use_custom_distance=True;data.cutoff_distance=14
  light=obj(folder,data.name,data)
  light.location=where+p
  light.rotation_euler=(z*1.11-p).to_track_quat('-Z','Y').to_euler()
 cam=bpy.data.cameras.new('架 · '+name)
 cam.type='ORTHO';cam.ortho_scale=8.1;cam.clip_end=24;cam.display_size=.56
 eye_obj=obj(folder,'镜 · '+name,cam)
 eye_obj.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
 return eye_obj
def marker(camera,name,start):
 item=sc.timeline_markers.new(name,frame=start)
 item.camera=camera
curves={}
def animate(o,times,delta):
 if delta.length_squared<1.e-11:return
 movement=tuple(delta)
 cache=times+movement
 if cache not in curves:
  action=bpy.data.actions.new('展开 · %d · %05d'%(times[0],len(curves)))
  for n,a in enumerate(movement):
   if abs(a)<1.e-8:continue
   curve=action.fcurves.new(data_path='delta_location',index=n)
   curve.keyframe_points.add(4)
   for key,t,s in zip(curve.keyframe_points,times,[0,1,1,0]):
    key.co=(t,s*a);key.interpolation='BEZIER'
    key.handle_left_type='AUTO_CLAMPED';key.handle_right_type='AUTO_CLAMPED'
   curve.update()
  curves[cache]=action
 o.animation_data_create().action=curves[cache]

cache={}
manifest=bpy.data.texts.new('02 · 拼搭台 | Exploded views')
manifest.write('湖心亭看雪　·　积木西湖　/　拼搭台\n\n场景栏切换到「台 · 六组积木」。每组占 144 帧。\n分层运动写在增量位置（Delta Location），拼件可单独移动和上色。\n同模零件共享网格。如需只改单件的顶点，请先复制对象数据。\n数字模型含定制形状与彩印，层次用于观赏，不作为实体搭建说明。\n\n')
def mount(index,kit):
 name=kit['name'];label='%02d · %s'%(index+1,name)
 print('preparing',label,len(kit['pieces']),flush=True)
 delay=index*144+1
 outer=group(sc.collection,label)
 root0=obj(outer,label+' · 总座')
 root0['kit']=kit['key'];root0['part_count']=len(kit['pieces'])
 layers=[]
 manifest.write('%s   ·   %d 件    合拢 %d    展开 %d\n'%(label,len(kit['pieces']),delay,delay+64))
 for j,(groupname,note)in enumerate(kit['groups']):
  short=label+' / %02d '%(j+1)+groupname
  folder=group(outer,short)
  folder['装配']=note
  manifest.write('  %02d   %s    %s\n'%(j+1,groupname,note))
  layers.append(folder)
 manifest.write('\n')
 yaw=kit['yaw'];pitch=kit['pitch']
 eye=V((sin(yaw)*cos(pitch),-cos(yaw)*cos(pitch),sin(pitch)))
 u=V((cos(yaw),sin(yaw),0))
 v=eye.cross(u)
 data=[];p0=[];p1=[]
 for num,key,number,part,layer,matrix,travel in kit['pieces']:
  if key not in cache:cache[key]=unpack(key)
  block,pivot,lo,hi=cache[key][number-1]
  tr=V(travel)
  transform=Matrix([matrix[i:i+4]for i in (0,4,8,12)]).transposed()
  data.append((num,block,part,layer,transform@Matrix.Translation(pivot),tr))
  for x in (lo.x,hi.x):
   for y in (lo.y,hi.y):
    for z in (lo.z,hi.z):
     a=transform@V((x,y,z))
     p0.append(a);p1.append(a+tr)
 p0=np.array(p0);p1=np.array(p1)
 bottom=p0.min(0);top=p0.max(0)
 center=.5*(bottom+top);center[2]=bottom[2]
 size=5.55/max(top-bottom)
 origin=V((index*36,0.,0.))
 rise=V((0,0,max(0.,bottom[2]-p1[:,2].min())*size))
 root0.location=origin;root0.scale=(size,)*3
 times=tuple(delay+t for t in (8,51,83,130))
 animate(root0,times,rise)
 for n,geom,title,layer,local,tr in data:
  o=obj(layers[layer],'%s #%04d · %s'%(name,n,title),geom,root0)
  o.matrix_basis=Matrix.Translation(-V(center))@local
  o['part_id']=n;o['kit']=kit['key'];o['group']=layer+1
  animate(o,times,tr)
 pA=(p0-center)*size;pB=(p1-center)*size+np.array(rise)
 radius=math.sqrt(max((pA[:,:2]**2).sum(axis=1)))+.331
 radius=max(radius,2.18)
 stand(index,outer,origin,radius)
 cam=orbit(outer,origin,index,name,eye,u,v)
 for t,p in zip(times,[pA,pB,pB,pA]):
  # Projection extents along the physical camera frame, with a small
  # allowance for oblique viewing of the ceramic foot.
  lip=np.array([(radius*cos(tau*k/72),radius*sin(tau*k/72),z)
   for k in range(72) for z in [-.46,0]])
  bounds=np.vstack((p,lip))
  dx=bounds@np.array(u);dy=bounds@np.array(v)
  w=dx.max()-dx.min();h=dy.max()-dy.min()
  target=u*(.5*(dx.max()+dx.min()))+v*(.5*(dy.max()+dy.min())-.013)
  cam.location=origin+target+eye*11.74
  cam.data.ortho_scale=max(w*1.104,1.59*h*1.131)
  cam.keyframe_insert(data_path='location',frame=t)
  cam.data.keyframe_insert(data_path='ortho_scale',frame=t)
 marker(cam,label+' · 合',delay)
 marker(cam,label+' · 分',delay+64)
 return cam
cameras=[mount(i,kit)for i,kit in enumerate(doc)]
sc.camera=cameras[0]
sc.frame_start=1;sc.frame_end=len(doc)*144;sc.frame_set(1)
guide=next(t for t in bpy.data.texts if t.name.startswith('00 ·'))
guide.cursor_set(len(guide.lines)-1,character=len(guide.lines[-1].body))
guide.write('\n\n场景栏内另有「台 · 六组积木」。切换后播放，或跳到“分”“合”标记。\n分件索引和帧号详见文本 02 · 拼搭台。各组使用游戏中的同一套部件编号。\n')
guide.cursor_set(0);manifest.cursor_set(0)
notes=next(t for t in bpy.data.texts if t.name.startswith('01 ·'))
notes.clear();notes.write((root/'research'/'依据与取舍.md').read_text())
notes.cursor_set(0)
master['积木台零件数']=sum(len(kit['pieces'])for kit in doc)
assert master['积木台零件数']==sum('part_id'in o for o in sc.objects)
assert bpy.context.scene==master
print('Native kits',len(cache),'mould families,',len(curves),'motions',flush=True)
out=os.environ.get('OUTPUT_BLEND')or str(root/'work'/'edition.blend')
bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
