"""Two metre-registered Cycles orthophotos for the comparison page.
Run in a disposable Blender process. Never changes the .blend on disk.
blender -b art/Huxinting.blend -t 4 --python-exit-code 1 -P docs/orthographic.py
"""
from pathlib import Path
import json, os, bpy
from mathutils import Matrix, Vector

root=Path(__file__).resolve().parents[1]
if '开卷' not in ''.join(t.name for t in bpy.data.texts):
    bpy.ops.wm.open_mainfile(filepath=str(root/'art/Huxinting.blend'))
out=root/'work'/'alignment'
out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
scene.render.threads_mode='FIXED'
scene.render.threads=int(os.environ.get('THREADS',4))
scene.render.use_persistent_data=True
scene.render.resolution_percentage=100
scene.render.resolution_y=scene.render.resolution_x=int(os.environ.get('PROOF_SIZE',1320))
scene.render.pixel_aspect_x=scene.render.pixel_aspect_y=1
if os.environ.get('SNOW_DENOISE'):scene.cycles.use_denoising=True
scene.cycles.samples=int(os.environ.get('PROOF_SAMPLES',5))
geo=json.loads((root/'art/site/lake.json').read_text())
axis=next(ob for ob in scene.objects if ob.name.startswith('清喜阁局部坐标'))
for name,spec in json.loads((root/'docs/framing.json').read_text()).items():
    path=out/(name+'.png')
    if path.exists() and os.environ.get('SNOW_CONTINUE'):continue
    scene.frame_set(spec['frame'])
    camera=scene.camera
    assert camera.data.type=='ORTHO'
    x,y=spec['centre']
    # The art is built on rotated axes. Work in *world* coordinates.
    camera.parent=None
    camera.matrix_world=Matrix.Translation(Vector((x,y,spec['altitude'])))
    camera.data.shift_x=camera.data.shift_y=0
    camera.data.ortho_scale=spec['width']
    scene.view_settings.exposure=.79 if name=='island' else .936
    scene.cycles.max_bounces=3
    scene.cycles.diffuse_bounces=2
    scene.cycles.glossy_bounces=1
    bpy.context.view_layer.update()
    assert abs(axis.matrix_world.to_euler('XYZ').z-geo['pavilion']['angle'])<.0001
    assert scene.node_tree.nodes['湖雾浓度'].inputs[1].default_value==0
    corners=[camera.matrix_world@v for v in camera.data.view_frame(scene=scene)]
    for c in corners:
        assert abs(abs(c.x-x)-spec['width']*.5)<.0003
        assert abs(abs(c.y-y)-spec['width']*.5)<.0003
    print('REGISTERED',name,spec['width'],'m',[(round(p.x,4),round(p.y,4))for p in corners])
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
    print('SAVED',path)
