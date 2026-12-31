"""Render a named marker from the distributed file. Example
blender -b art/Huxinting.blend -t 4 -P art/plate.py -- 梅下 Plum 1920 1184 18
Also runs with the official bpy 4.3 Python wheel for CPU denoising.
Set SNOW_STUDY=1 for the isolated architectural study of the pavilion.
"""
import sys,os
from pathlib import Path
import bpy
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
if '开卷' not in ''.join(o.name for o in bpy.data.texts):
 bpy.ops.wm.open_mainfile(filepath=str(root/'art/Huxinting.blend'))
scene=bpy.context.scene
if os.environ.get('SNOW_STUDY'):
 # A second lighting setup for studying the timber frame. Never written
 # back into the master file. Keep every shingle and the original lamps.
 architecture={o for group in bpy.data.collections if group.name.startswith('02 ·') for o in group.objects}
 for obj in scene.objects:
  if obj.type=='MESH' and obj not in architecture:
   obj.hide_render=True
  if obj.type=='LIGHT' and obj.get('light') not in ('moon','lamp'):
   obj.hide_render=True
 tree=scene.world.node_tree
 for node in tree.nodes:
  if node.type=='BACKGROUND':
   for link in list(node.inputs[0].links):tree.links.remove(link)
   node.inputs[0].default_value=(.642,.787,.936,1)
   node.inputs[1].default_value=1.107
 for node in scene.node_tree.nodes:
  if node.type=='MIX_RGB':node.inputs[2].default_value=(.557,.738,.862,1)
 scene.view_settings.exposure=.228
arg=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if not arg:
 for marker in sorted(scene.timeline_markers,key=lambda v:v.frame):print(marker.frame,marker.name)
else:
 pattern,file,width,height,samples=arg
 views,files=pattern.split(','),file.split(',')
 assert len(views)==len(files),'Use one output filename per camera'
 scene.render.use_persistent_data=len(views)>1
 scene.render.threads_mode='FIXED'
 scene.render.threads=int(os.environ.get('THREADS','4'))
 scene.render.resolution_x=int(width)
 scene.render.resolution_y=int(height)
 scene.cycles.samples=int(samples)
 if os.environ.get('SNOW_DENOISE'):scene.cycles.use_denoising=True
 for view,name in zip(views,files):
  path=root/'work'/('look-'+name+'.png')
  if os.environ.get('SNOW_CONTINUE') and path.is_file():continue
  marker=next(m for m in scene.timeline_markers if view in m.name)
  scene.frame_set(marker.frame)
  if os.environ.get('SNOW_STUDY') and marker.frame==1:
   # The isolated study uses a more oblique angle to show the side bay.
   scene.camera.location=(11,-24.9,5)
   scene.camera.rotation_euler=(Vector((0,0,5.72))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
   scene.camera.data.lens=37
   scene.camera.data.shift_x=-.034
   scene.camera.data.shift_y=.034
  path.parent.mkdir(exist_ok=True)
  scene.render.filepath=str(path)
  print('Frame',marker.frame,marker.name,flush=True)
  bpy.ops.render.render(write_still=True)
  print(path,flush=True)
