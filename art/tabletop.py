"""Render the physical workbench. File, frames, width, height, samples.
    python art/tabletop.py work/edition.blend 1,65,145,209 2200 1420 15
Use the official bpy 4.3 wheel for OpenImageDenoise on CPU.
"""
from pathlib import Path
import bpy,sys,os
root=Path(__file__).resolve().parents[1]
args=sys.argv[sys.argv.index('--')+1:]if'--'in sys.argv else sys.argv[1:]
file,frames,w,h,count=args
bpy.ops.wm.open_mainfile(filepath=str(Path(file).resolve()))
sc=bpy.data.scenes[os.environ.get('STAGE','台 · 六组积木')]
bpy.context.window.scene=sc
assert bpy.context.scene==sc
sc.render.resolution_x=int(w);sc.render.resolution_y=int(h)
sc.cycles.samples=int(count)
sc.cycles.use_denoising=True
sc.render.threads_mode='FIXED'
sc.render.threads=int(os.environ.get('THREADS',3))
sc.render.use_persistent_data=True
for item in frames.split(','):
 n=int(item);sc.frame_set(n)
 bpy.context.evaluated_depsgraph_get()
 f=root/'work'/('look-'+os.environ.get('LABEL','Table')+'%03d.png'%n)
 if os.environ.get('SNOW_CONTINUE')and f.is_file():continue
 sc.render.filepath=str(f)
 print('Table',n,sc.camera.name,f,flush=True)
 bpy.ops.render.render(write_still=True)
