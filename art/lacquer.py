"""Four alternate painted rails under the lighting of both title shots.

Run with the official bpy 4.3 wheel, Node and ImageMagick.
The production cameras, the sky and the gold fittings stay fixed. Only the
rail's pigment attribute changes. Render a padded border for denoising and
export the result in full camera coordinates, with a soft transparent seam.
"""
from pathlib import Path
import bpy,json,os,subprocess as sp
import numpy as np
from bpy_extras.object_utils import world_to_camera_view

root=Path(__file__).resolve().parents[1]
out=root/'work'/'finishes'
out.mkdir(exist_ok=True,parents=True)
dest=root/'static'/'rails'
dest.mkdir(exist_ok=True,parents=True)
paints=json.loads(sp.check_output(['node','--input-type=module','-e',
  "import {lacquers} from './game/kits.js';console.log(JSON.stringify(lacquers))"],cwd=root))
if '开卷' not in ''.join(o.name for o in bpy.data.texts):
 bpy.ops.wm.open_mainfile(filepath=str(root/'art/Huxinting.blend'))
scene=bpy.context.scene
rail=next(ob for ob in scene.objects if ob.type=='MESH' and ob.data.get('key')=='Skiff rail')
mesh=rail.data
labels=json.loads(mesh['part_list'])
ids=np.zeros(len(mesh.vertices),np.int32)
mesh.attributes['Piece'].data.foreach_get('value',ids)
co=mesh.color_attributes['Tint'].data
base=np.empty((len(ids),4),np.float32)
co.foreach_get('color_srgb',base.ravel())
names=np.array([labels[i-1] for i in ids])
def colour(i):
 p=paints[i]
 current=base.copy()
 for k,tag in enumerate(['舷条','蓝边','舷钉']):
  channel,divisor=[(1,118),(2,80),(1,164)][k]
  mask=names==tag
  if k==2:mask&=base[:,0]<=base[:,1]
  assert mask.sum()>0
  pigment=np.array([int(p[k+1][j:j+2],16)for j in (0,2,4)])
  factor=base[mask,channel]/divisor
  current[mask,:3]=np.clip(factor[:,None]*pigment,0,1)
 co.foreach_set('color_srgb',current.ravel())
 mesh.update()
 rail.update_tag()
 bpy.context.view_layer.update()
 print('Lacquer',i,p[0],len(current),flush=True)

def pack(path,w,h,x,y,a,b):
 # ImageMagick places the rendered rectangle in a full-size, transparent
 # WebP so CSS cover, canvas printing and all responsive crops agree.
 assert sp.check_output(['identify','-format','%wx%h',path]).decode()==f'{a}x{b}'
 image=dest/(path.stem+'.webp')
 sp.run(['convert',path,'(','-size',f'{a}x{b}','xc:black','-fill','white',
  '-draw',f'roundrectangle 23,23 {a-24},{b-24} 48,48','-blur','0x6',')',
  '-alpha','off','-compose','CopyOpacity','-composite','-compose','over',
  '-gravity','northwest','-background','none','-extent',f'{w}x{h}-{x}-{y}',
  '-strip','-quality','95','-define','webp:method=6',image],check=True)
 print('Packed',image,image.stat().st_size,flush=True)
 assert image.stat().st_size>7000

render=scene.render
render.threads_mode='FIXED'
render.threads=int(os.environ.get('THREADS','3'))
render.use_persistent_data=True
render.resolution_percentage=100
scene.cycles.samples=int(os.environ.get('SAMPLES','13'))
scene.cycles.use_denoising=True
for frame,name,W,H,left,top,right,bottom in [
  (521,'front',2560,1568,1248,948,2320,1396),(541,'scroll',1360,2256,288,1340,1096,1776)]:
 scene.frame_set(frame)
 render.resolution_x=W
 render.resolution_y=H
 render.use_border=False
 bpy.context.view_layer.update()
 # Confirm the actual projection, including animated boat and both parents.
 xyz=[world_to_camera_view(scene,scene.camera,rail.matrix_world@v.co) for v in mesh.vertices]
 x0,x1=min(p.x for p in xyz)*W,max(p.x for p in xyz)*W
 y0,y1=(1-max(p.y for p in xyz))*H,(1-min(p.y for p in xyz))*H
 print('PROJECT',frame,scene.camera.name,(x0,x1,y0,y1),flush=True)
 assert x0>left+36 and x1<right-36 and y0>top+36 and y1<bottom-36
 render.use_border=render.use_crop_to_border=True
 render.border_min_x=(left+.125)/W
 render.border_max_x=(right+.125)/W
 render.border_min_y=(H-bottom+.125)/H
 render.border_max_y=(H-top+.125)/H
 for k in range(1,len(paints)):
  if os.environ.get('SINGLE')and k!=int(os.environ['SINGLE']):continue
  path=out/f'{name}{k}.png'
  if not path.is_file() or not os.environ.get('SNOW_CONTINUE'):
   colour(k)
   if os.environ.get('PREFLIGHT'):continue
   render.filepath=str(path)
   bpy.ops.render.render(write_still=True)
  pack(path,W,H,left,top,right-left,bottom-top)
