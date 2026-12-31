"""Append the hidden mechanical projection to an intact four-scene game."""
from pathlib import Path
import bpy
root=Path(__file__).resolve().parents[1]
original=bpy.context.scene
title='机 · 一念'
assert title not in bpy.data.scenes
assert '盘 · 积木西湖' in bpy.data.scenes
with bpy.data.libraries.load(str(root/'work'/'Inside.blend'),link=False) as (lib,local):
 assert title in lib.scenes
 local.scenes=[title]
s=bpy.data.scenes[title]
assert len(s.timeline_markers)==12 and len([o for o in s.objects if o.type=='MESH'])==35
assert original is bpy.context.scene and '扉页' in original.camera.name
bpy.context.window.scene=s
s.frame_set(2);s.frame_set(1);bpy.context.view_layer.update()
assert s.camera.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world.translation.length>10
bpy.context.window.scene=original
original.frame_set(521);bpy.context.view_layer.update()
bpy.data.texts.new('05 · 舟子说完以后').write(
 """切到「机 · 一念」再播放时间线。开场停在照见，经过拢火、静候、换事、松手与合眼。第 529 帧拆开机芯，第 625 帧重新合拢。

应用里的每一步由同一个转换函数计算。此处的动画只记录一条可行路径。看「试拨」自定义属性可对读输入、回应和帧号。

机座上四枚珐琅印的位置依照卷末图排列。带灯的小舟与主轮同轴，在当前印面前停靠。轮齿为压力角 22.5° 的渐开线外啮合。主轮 56 齿，四枚随动轮各 16 齿，角速度比为 −3.5。手动改主轮的 Z 旋转时，四枚小轮与小舟都有联动。转轴上的相位偏置用于齿隙对正。

为观察轮轴，拖到拆开状态后轻转视角。游戏里点小印可以查找单步可行的输入，点红键才会往下走一步。演算与原旅程分开保存于本次试拼，结尾之前看不到机芯。数字演示模型，没有进行实体制造验证。""")
bpy.ops.wm.save_as_mainfile(filepath=str(root/'work'/'Lacquer.blend'),compress=True)
