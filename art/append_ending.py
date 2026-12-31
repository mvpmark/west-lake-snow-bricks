"""Append the orbit to a copy. Preserve all five V3 scenes and their rigging."""
from pathlib import Path
import bpy

out=Path(__file__).resolve().parents[1]/'work/turn'
main=bpy.context.scene
previous={s.name:len(s.objects) for s in bpy.data.scenes}
title='轮 · 一湖'
assert title not in previous
assert '机 · 一念' in previous and '盘 · 积木西湖' in previous
with bpy.data.libraries.load(str(out/'OneLake.blend'),link=False) as (lib,take):
 assert title in lib.scenes and '一湖 · 读我' in lib.texts
 take.scenes=[title]
 take.texts=['一湖 · 读我']
dial=bpy.data.scenes[title]
note=bpy.data.texts['一湖 · 读我']
note.name='06 · 一湖'
note.from_string(note.as_string()+'\n\n在顶栏的场景列表切换到「轮 · 一湖」。在「机 · 一念」里还能看到原先的积木试拼台。\n')
for t in bpy.data.texts:
 if t.name.startswith('00 ·'):
  assert t.as_string().startswith('湖心亭看雪')
  t.from_string(t.as_string()+'\n\n第六景「轮 · 一湖」接在舟子的独白之后。转轮与倒影的说明收在「06 · 一湖」。\n')
assert all(len(bpy.data.scenes[k].objects)==n for k,n in previous.items())
bpy.context.window.scene=dial
dial.frame_set(259);dial.frame_set(1);bpy.context.view_layer.update()
assert len(dial.timeline_markers)==12 and dial.frame_end==627
assert not [i for i in bpy.data.images if i.filepath and i.source=='FILE' and not i.packed_file]
# Blender may still list the temporary library until the first save.
# All users and their data must be local, including the packed photograph.
assert not any(b.library for group in (bpy.data.scenes,bpy.data.objects,bpy.data.meshes,
    bpy.data.materials,bpy.data.images,bpy.data.actions,bpy.data.texts) for b in group)
bpy.context.window.scene=main
assert main.camera and '扉页' in main.camera.name
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Huxinting.blend'),compress=True)
print('NATIVE EDITION',len(previous)+1,[s.name for s in bpy.data.scenes])
