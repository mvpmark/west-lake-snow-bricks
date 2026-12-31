"""Master file. Run from the project root with Blender 4.3 or via npm run models."""
import sys
import bpy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *
import studio as st
import pavilion,stage,islet,westlake,garden,vessel,banquet
arg=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
(R/'work').mkdir(exist_ok=True)
sc=begin()
pavilion.house()
islet.island()
westlake.all()
garden.arrangement()
import plum
plum.sprig()
boat=vessel.mount()
banquet.meet()
stage.rig()
cams=stage.cameras(boat)
bpy.context.view_layer.update()
print('Objects',len(sc.objects),'mesh count',len(bpy.data.meshes),'faces',sum(len(m.polygons) for m in bpy.data.meshes))
if 'test' in arg:
 for n in arg[1:]:
  if n in cams:stage.render('look-'+n,cams[n],int(os.environ.get('SAMPLES','7')),int(os.environ.get('WIDTH','1100')),int(os.environ.get('HEIGHT','652')))
elif "mesh" in arg:
 import export
else:
 import bindery,seals
 seals.make()
 bindery.prepare(sc,cams)
 bpy.ops.wm.save_as_mainfile(filepath=str(R/'art'/'Huxinting.blend'),compress=True)
