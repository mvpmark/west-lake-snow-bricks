"""Cameras and Cycles lighting for the editable file and the still gallery."""
from studio import *
import studio as st

def camera(name,p,aim,lens=44,shift=0,scale=None):
 data=bpy.data.cameras.new(name)
 cam=bpy.data.objects.new(name,data)
 col('11 · 取景').objects.link(cam)
 cam.parent=st.frame
 cam.location=p
 cam.rotation_euler=(V(aim)-V(p)).to_track_quat('-Z','Y').to_euler()
 data.lens=lens;data.sensor_width=36;data.shift_x=shift
 data.clip_start=.032;data.clip_end=27000;data.display_size=.45
 if scale:data.type='ORTHO';data.ortho_scale=scale
 return cam
def nightcolors(sc,sky,colors,b,moon,mix):
 sky.mist_settings.start=17
 sky.mist_settings.depth=1260
 sc.view_settings.exposure=.353
 colors[0].color=(.061,.144,.23,1)
 colors[1].color=(.377,.497,.579,1)
 colors[2].color=(.16,.267,.392,1)
 colors[3].color=(.064,.167,.277,1)
 colors[-1].color=(.021,.086,.177,1)
 b.inputs[1].default_value=.808
 mix.inputs[2].default_value=(.173,.314,.442,1)
 moon.data.energy=1.623
 moon.data.angle=.24
 for lamp in sc.objects:
  if lamp.get('light') in ('lamp','garden'):lamp.data.energy*=1.325
  if lamp.get('light')=='boatLamp':lamp.data.energy*=1.743
  if lamp.get('light')=='boatFire':lamp.data.energy*=1.857

def rig():
 sc=st.scene
 sc.render.engine='CYCLES';sc.cycles.device='CPU'
 sc.cycles.max_bounces=4;sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=2
 sc.cycles.volume_bounces=0;sc.cycles.transparent_max_bounces=4
 sc.cycles.use_denoising=bool(os.environ.get("SNOW_DENOISE"));sc.render.threads_mode="FIXED";sc.render.threads=4;sc.cycles.samples=24;sc.cycles.use_adaptive_sampling=True
 sc.cycles.adaptive_threshold=.048;sc.cycles.sample_clamp_indirect=5
 sc.render.resolution_x=2100;sc.render.resolution_y=1260;sc.render.resolution_percentage=100
 sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGB'
 sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
 sc.view_settings.exposure=.48
 sky=bpy.data.worlds.new('更定 · 湖上雪光');sky.use_nodes=True;sc.world=sky
 T=sky.node_tree;ln=T.links.new
 def node(typ,x,y=0):
  n=T.nodes.new('ShaderNode'+typ);n.location=(x,y);return n
 b=T.nodes.get('Background');b.location=(250,0);b.inputs[1].default_value=.94
 T.nodes.get('World Output').location=(540,0)
 q=node('TexCoord',-1000);split=node('SeparateXYZ',-770,88);ln(q.outputs['Generated'],split.inputs[0])
 ramp=node('ValToRGB',-90);scal=node('Math',-495);scal.operation='MULTIPLY_ADD'
 scal.inputs[1].default_value=1.24;scal.inputs[2].default_value=.23
 ln(split.outputs[2],scal.inputs[0]);ln(scal.outputs[0],ramp.inputs[0])
 colors=ramp.color_ramp;color=colors.elements
 color[0].color=(.214,.299,.44,1);color[1].color=(.061,.11,.223,1)
 for key,rgb in [(.22,(.837,1.015,1.18)),(.32,(.452,.658,.891)),(.57,(.136,.249,.423))]:
  el=color.new(key);el.color=(*rgb,1)
 # Layers of undulating stratus soften the transition from mountains to sky.
 strata=node('VectorMath',-713,428);strata.operation='MULTIPLY'
 strata.inputs[1].default_value=(1.43,1.43,8.21)
 ln(q.outputs['Generated'],strata.inputs[0])
 noise=node('TexNoise',-517,402);noise.inputs['Scale'].default_value=3.87
 noise.inputs['Roughness'].default_value=.633;noise.inputs['Detail'].default_value=5.5
 ln(strata.outputs[0],noise.inputs[0])
 stratus=node('ValToRGB',-226,442)
 stratus.color_ramp.elements[0].position=.26
 stratus.color_ramp.elements[0].color=(.304,.48,.672,1)
 stratus.color_ramp.elements[1].position=.764
 stratus.color_ramp.elements[1].color=(1.154,1.212,1.151,1.)
 ln(noise.outputs['Fac'],stratus.inputs[0])
 veil=node('MixRGB',68,237);veil.blend_type='MULTIPLY';veil.inputs[0].default_value=.763
 ln(stratus.outputs[0],veil.inputs[2]);ln(ramp.outputs[0],veil.inputs[1])
 ln(veil.outputs[0],b.inputs[0])
 moon=mark('moon',(0,0,16),(.69,.827,1.),1.43,1,'SUN','雪夜轮光')
 moon.data.angle=.201
 moon.rotation_euler=V((.58,-.75,-.84)).to_track_quat('-Z','Y').to_euler()
 sc.use_nodes=True;t=sc.node_tree;t.nodes.clear()
 rl=t.nodes.new('CompositorNodeRLayers');rl.location=(-384,0)
 glare=t.nodes.new('CompositorNodeGlare');glare.glare_type='FOG_GLOW';glare.quality='HIGH'
 glare.threshold=1.16;glare.size=7;glare.mix=-.342;glare.location=(-80,0)
 # Depth-based perspective with an independently clear orthographic survey view.
 sc.view_layers[0].use_pass_mist=True
 sky.mist_settings.use_mist=True;sky.mist_settings.start=22
 sky.mist_settings.depth=1540;sky.mist_settings.falloff='LINEAR'
 rl.location=(-894,0)
 factor=t.nodes.new('CompositorNodeMath');factor.operation='MULTIPLY';factor.location=(-650,-140)
 factor.name='湖雾浓度';factor.inputs[1].default_value=.892
 mix=t.nodes.new('CompositorNodeMixRGB');mix.location=(-340,0)
 mix.inputs[2].default_value=(.732,.929,1.11,1)
 t.links.new(rl.outputs['Mist'],factor.inputs[0])
 # The sky keeps its graded light above the skyline. Screen-space mist
 # retains the geographic depth of the island and the mountains.
 sc.view_layers[0].use_pass_z=True
 onlysky=t.nodes.new('CompositorNodeMath');onlysky.operation='GREATER_THAN'
 onlysky.location=(-853,-406);onlysky.inputs[1].default_value=17121
 haze=t.nodes.new('CompositorNodeMath');haze.operation='MULTIPLY_ADD';haze.location=(-629,-442)
 haze.inputs[1].default_value=-.84;haze.inputs[2].default_value=1.
 fog=t.nodes.new('CompositorNodeMath');fog.operation='MULTIPLY';fog.location=(-426,-295)
 t.links.new(rl.outputs['Depth'],onlysky.inputs[0])
 t.links.new(onlysky.outputs[0],haze.inputs[0]);t.links.new(haze.outputs[0],fog.inputs[0])
 t.links.new(factor.outputs[0],fog.inputs[1])
 t.links.new(fog.outputs[0],mix.inputs[0]);t.links.new(rl.outputs['Image'],mix.inputs[1])
 t.links.new(mix.outputs[0],glare.inputs['Image'])
 result=t.nodes.new('CompositorNodeComposite');result.location=(242,0)
 t.links.new(glare.outputs['Image'],result.inputs[0])
 if os.environ.get('NIGHT'):
  nightcolors(sc,sky,colors.elements,b,moon,mix)
  # A graduated dome for the camera. Retain the original, brighter dome
  # for reflected rays and every lamp-lit recess of the model.
  eye=node('LightPath',-124,802)
  atr=node('Math',-460,734);atr.operation='ABSOLUTE'
  breeze=node('Math',-216,592);breeze.operation='MULTIPLY'
  breeze.inputs[1].default_value=2.261
  ln(split.outputs[2],atr.inputs[0]);ln(atr.outputs[0],breeze.inputs[0])
  shade=node('ValToRGB',33,654)
  ramp=shade.color_ramp
  ramp.elements[0].color=(.542,.743,.941,1)
  ramp.elements[1].color=(.031,.078,.158,1)
  step=ramp.elements.new(.245);step.color=(.212,.387,.586,1)
  step=ramp.elements.new(.641);step.color=(.059,.157,.312,1)
  ln(breeze.outputs[0],shade.inputs[0])
  cloud=node('MixRGB',339,707);cloud.blend_type='MULTIPLY'
  cloud.inputs[0].default_value=.873
  ln(stratus.outputs[0],cloud.inputs[2]);ln(shade.outputs[0],cloud.inputs[1])
  lens=node('MixRGB',553,437);b.location=(861,104);T.nodes.get('World Output').location=(1097,117)
  ln(eye.outputs[0],lens.inputs[0]);ln(veil.outputs[0],lens.inputs[1])
  ln(cloud.outputs[0],lens.inputs[2]);ln(lens.outputs[0],b.inputs[0])
def cameras(boat):
 sc=st.scene
 cams={}
 # Frame the two eaves from inside the garden, clear of the foreground foliage.
 cams['arch']=camera('清喜阁 · 檐下铃',(4.5,-22.58,6.32),(0,0,6.12),31.5)
 cams['face']=camera('帐前 · 柱联',(-1.66,-13.72,4.09),(0,-4,4.27),32)
 cams['eaves']=camera('铜铃 · 斗栱',(-8.9784,-7.6966,6.8668),(-5.16,-3.99,6.41),31.9)
 cams['wide']=camera('湖心 · 登临',(54,-101,27),(1,-1,6),52)
 cams['plan']=camera('岛屿 · 俯视',(8,-8,134.),(8,-7.999,0),50,scale=171)
 cams['lake']=camera('水系 · 西湖全图',rot((0,-304,7230),-north),rot((0,-303,0),-north),52,scale=6490)
 cams["dock"]=camera("初至 · 问津",(11.88,-57.82,2.2),(-1.4,-1.6,4.46),48)
 cams["walk"]=camera("林间 · 照夜",(5.62,-28,3.22),(0,-3.8,5.47),36)
 cams["moon"]=camera("西湖 · 水面",(67,-142,3),(-1,0,5.6),52)
 cams['craft']=camera("小舟 · 载雪",(17.439,-58.67,2.52),(12.45,-53.9,.68),30)
 cams['coal']=camera("炉火 · 余温",(12.035,-53.444,1.312),(12.612,-52.85,.467),36)
 cams['aft']=camera("舟尾 · 风声",(12.968,-54.577,1.434),(12.315,-56.077,1.632),29)
 cams['small']=camera("一芥 · 雪夜",(12.382,-58.635,1.937),(11.844,-50.813,1.823),29)
 cams['meet']=camera("金陵客 · 大喜",(.111,-2.726,3.839),(-.012,.34,3.042),29)
 cams['tea']=camera("三大白 · 壶中天",(-.439,-1.471,3.396),(-.052,.224,2.86),38)
 cams['guest']=camera("知音 · 客此",(-.07,-.934,3.459),(-.967,.18,3.395),34.4)
 cams['child']=camera("童子 · 烧酒",(-.602,-.862,3.661),(.287,.977,3.218),49)
 cams['roof']=camera("入亭 · 坐客",(.045,-6.044,3.735),(0,.274,3.34),26)
 # Position the same real boat within a different camera frustum for each still.
 shots={
  'winter':('雪夜 · 芥与点',(16.7,-95.6,3.71),(1.2,0,-2.42),50,-.133,(13.14,-77.36,0),.949),
  'lantern':('灯下 · 夜行',(15.75,-74,2.842),(1.2,0,-1.),42,-.107,(13.511,-60.9,0),-.685),
  'distant':('湖光 · 一点',(25.1,-152,4.96),(0,0,-2.042),69,-.127,(21.646,-128.,0),.879),
  'near':('坐看 · 无声',(14.918,-78.512,2.213),(.45,0,1.918),35,-.033,(13.39,-70.277,0),.556),
  'long':('余住西湖',(37.98,-235.31,5.53),(.112,0,.26),92,-.143,(31.91,-190.157,0),1.128),
  'cover':('上下一白 · 夜雪',(21.7,-132,3.636),(.15,0,-2.95),61,-.135,(18.98,-107.018,0),1.071),
  'snow':('湖心亭看雪',(32.473,-161.064,3.93),(1,0,-4.11),68,-.141,(26.395,-133.471,0),1.17),
  'jade':('清空 · 夜抵',(21.6,-111.7,4.196),(0,0,-2.97),55,-.151,(18.251,-90.523,0),.965),
  'title':('梦忆 · 扉页',(29.61,-156.193,4.26),(2,0,-5.646),59,-.177,(25.187,-130.68,0),1.022),
  'scroll':('长卷 · 小舟',(30.74,-151.4,3.501),(0,0,6.536),50,-.009,(25.046,-123.921,0),1.134),
  'veil':('未夜 · 画屏',(21.146,-131.347,4.01),(-.4,0,-4.12),53,-.189,(17.826,-111.52,0),-.898),
  'gilt':('彩舟 · 横湖',(29.54,-161.193,4.172),(2,0,-3.647),61,-.178,(25.351,-137.607,0),.995),
  'onboard':('入湖 · 晚雪',(70.213,-254.129,1.368),(-3,0,8.45),39,0,(70,-253.8,0),.314)
 }
 for key,(caption,p,look,f,shift,_,_) in shots.items():
  cams[key]=camera(caption,p,look,f,shift)
 # Eight surveyed channel centres, the five openings and the two tower profiles.
 # Views are expressed in the same rotated metre frame as the walkthrough.
 for ident,(n,line,bridge) in lake['causeways'].items():
  if not bridge:continue
  A=V((*local(*line[0]),0));B=V((*local(*line[-1]),0))
  axis=atan2(B.y-A.y,B.x-A.x)
  target=V((*local(*lake['gaps'][n]['centre']),2.51))
  if n in ('断桥','锦带桥'):target.z=2.193
  yaw={'跨虹桥':-.387,'断桥':.243,'锦带桥':2.89,'锁澜桥':-.229,'望山桥':2.862}.get(n,.236)
  r=23.42 if n in ('断桥','锦带桥') else 31.843 if n=='跨虹桥' else 26.11
  view=target+rot((0,-r,r*(.087 if n!='断桥' else .045)),axis+yaw)
  cams[ident]=camera(('十锦塘' if n in ('断桥','锦带桥') else '苏堤')+' · '+n,view,target,32)
 for name,txt,a,r,h in [('Baochu','北山 · 保俶塔',2.61,87.6,21.13),('Leifeng','南屏 · 雷峰旧塔心',.841,101.,18.48)]:
  org=V(st.instances[name].location)
  target=org+up*h
  p=target+rot((0,-r,17.4),a)
  cams[name]=camera(txt,p,target,32)
 p=V((*local(*lake['pond']['stones']['975360502']),.973))
 cams['stone']=camera('三潭 · 漏月',p+rot((0,-3.761,.169),-.617),p,30)
 cams['pool']=camera('放生池 · 朱栏',(*local(175,-800),28.1),(*local(120,-723),2.31),31)
 cams['garden']=camera('小瀛洲 · 湖中有湖',(*local(45,-1112),302),(*local(81,-829),2.4),26)
 import plum
 cam=cams['Plum']=camera('梅下 · 一枝春',plum.eye,plum.centre,67)
 cam.data.dof.use_dof=True
 cam.data.dof.focus_distance=(plum.eye-plum.centre).length-.017
 cam.data.dof.aperture_fstop=6.78
 dock=tuple(boat.location)
 sc.camera=cams['arch']
 for i,cam in enumerate(cams.values()):
  marker=sc.timeline_markers.new(cam.name,frame=i*20+1)
  marker.camera=cam
  spec=shots.get(next(k for k,v in cams.items() if v==cam))
  boat.location=spec[5] if spec else dock
  boat.rotation_euler.z=spec[6] if spec else 0
  for label in ['location','rotation_euler']:
   for time in [i*20+1,i*20+20]:boat.keyframe_insert(data_path=label,frame=time)

  amount=sc.node_tree.nodes['湖雾浓度'].inputs[1]
  amount.default_value=.892 if cam.data.type=='PERSP' else 0.
  amount.keyframe_insert(data_path='default_value',frame=i*20+1)
  amount.keyframe_insert(data_path='default_value',frame=i*20+20)
 for curve in boat.animation_data.action.fcurves:
  for f in curve.keyframe_points:f.interpolation='CONSTANT'
 sc.frame_end=20*len(cams);sc.frame_set(1)
 return cams
def render(name,cam,n=9,w=1100,h=652):
 sc=st.scene;sc.frame_set(next((m.frame for m in sc.timeline_markers if m.camera==cam),1));sc.camera=cam;sc.cycles.samples=n
 sc.render.resolution_x=w;sc.render.resolution_y=h
 sc.render.filepath=str(R/'work'/(name+'.png'))
 bpy.ops.render.render(write_still=True)
