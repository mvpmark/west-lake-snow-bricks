"""Opening view and guide embedded in the .blend. No scripts need to run on open."""
import bpy
from studio import R, lake
import math

def prepare(sc,cams):
 first=cams['title']
 sc.frame_set(next(m.frame for m in sc.timeline_markers if m.camera==first))
 sc.camera=first
 sc.name='湖心亭看雪 · 第三卷 · 积木西湖'
 sc['坐标原点 / WGS84']='120.139663° E, 30.248587° N'
 sc['平面基准 / metres']='1 BU = 1 m. East, North, Up. Pavilion rotation from east %.5f°'%math.degrees(lake['pavilion']['angle'])
 sc['制作说明 / Guide']='见文本 00 · 开卷。F12 取景。See Text Editor, 00 · 开卷.'
 sc['attribution']='© OpenStreetMap contributors (ODbL 1.0) | Copernicus DEM | See 01 · 依据与取舍'
 sc.render.resolution_x=2560;sc.render.resolution_y=1568
 sc.render.resolution_percentage=100
 sc.render.filepath='//frames/Huxinting_'
 sc.cycles.samples=36
 sc.render.threads_mode='AUTO'
 sc.render.fps=24
 sc.render.use_file_extension=True
 read=bpy.data.texts.new('00 · 开卷 | Read me')
 read.write("""湖心亭看雪    /    HUXINTING IN SNOW    /    第三卷 · 积木西湖

取张岱《陶庵梦忆》卷三、《西湖梦寻》卷三、卷四之意。
本文件是游戏的可编辑三维布景。打开游戏请使用发行包里的 Huxinting.html。
模型与材质均已内嵌。无须运行外部脚本。每二十帧切换一个画面，
可直接在时间线选取。相机标记同步改变船位与雾量。首帧是靠岸的标准船位。
本文件打开时已对准「梦忆 · 扉页」，按 F12 可用 Cycles 取景。
相机「长卷 · 小舟」请使用 1360 × 2256 竖幅。其余相机推荐横幅。
如本机 Blender 支持 OpenImageDenoise，渲染前可勾选降噪。

在右上角的大纲视图里按组查看。主亭以长向为 X 建模，地理父级将其转正。
一个 Blender 单位为一米。输入小数仅便于复现，明代形制依据史料作艺术推想。
植被、台栏与瓷碗等共享网格。修改单株前可在对象数据中复制网格。
Piece 是每个拼件的局部编号，网格属性 part_list 按编号列出名称。
印 · 四枚珐琅积木 场景保存了终章的实体按键。
Tint 为逐点颜色。Response 的三分量分别供自发光、迎风和手部随动使用。
举杯时的手、曲膝衣摆、衣袖和酒液部件在静帧里隐藏，供游戏驱动。
金陵客和舟子面部的「语 · Jaw」形态键可以手动调节。游戏按语音驱动。
相机移动、雪、船橹、衣袖与手腕的联动、酒的液面和终章的交互由游戏实时计算。
制图依据、版权与许可见下一份文本以及发行包。

Editable Blender stage, not a gameplay video. No external textures or scripts required.
Press F12 for a Cycles still. Jump between bound cameras with the timeline markers.
The skiff has a different placement per composition. The first marker is its dock pose.
The camera titled 长卷 uses 1360 by 2256. Other cameras use landscape frames.
Keep vertex colours and the Response point attribute when editing linked meshes.
The browser game uses its own real-time camera, gesture system and both renderers.

帧号 / Frame     镜位 / Camera
""")
 for m in sorted(sc.timeline_markers,key=lambda m:m.frame):
  read.write('%04d             %s\n'%(m.frame,m.name))
 read.cursor_set(0)
 notes=bpy.data.texts.new('01 · 依据与取舍 | Sources')
 notes.write((R/'research/依据与取舍.md').read_text())
 notes.cursor_set(0)
 for o in sc.objects:o.select_set(False)
 for screen in bpy.data.screens:
  for area in screen.areas:
   sp=area.spaces.active
   if area.type=='TEXT_EDITOR':
    sp.text=read
    sp.show_word_wrap=True
   if area.type!='VIEW_3D':continue
   if screen.name in ('Layout','布局'):
    sp.overlay.show_overlays=False;sp.show_gizmo=False
    sp.clip_start=.03;sp.clip_end=26000
    sp.shading.light='STUDIO'
    sp.shading.color_type='VERTEX'
    sp.shading.show_cavity=True
    sp.shading.cavity_type='WORLD'
    sp.shading.show_object_outline=False
    sp.shading.background_type='VIEWPORT'
    sp.shading.background_color=(.068,.139,.182)
    sp.region_3d.view_perspective='CAMERA'
    sp.region_3d.view_camera_zoom=10.
   else:
    sp.clip_end=26000
    sp.region_3d.view_location=(0.,0.,4.)
    sp.region_3d.view_distance=26.
 bpy.context.view_layer.update()
