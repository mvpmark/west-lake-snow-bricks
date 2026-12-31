"""Four enamelled, hollow-stud switches appear with the final graph.
The four photographic sprites are rendered here in a separate orthographic
scene, in one frame with a transparent background. Labels remain live text.
"""
import bpy, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import studio as st
from studio import *
from blocks import Kit,ABS,axes,basis

def plaque(name,coat,light):
 k=Kit('印 · '+name,ABS)
 # Four-corner plate with a flanged brass insert. Large bevels let the
 # miniature read in views where each corner occupies only six pixels.
 k.block((0,0,.076),(2.227,2.227,.138),'081626',b=.06,tag='底板')
 k.block((0,0,.166),(2.221,2.221,.097),'a77b41',BRONZE,b=.042,tag='嵌线')
 k.block((0,0,.323),(2.189,2.189,.251),coat,b=.094,tag='釉面板')
 k.drum((0,0,.449),1.008,.062,'151b20',ABS,n=96,b=.021,u=.75,tag='圆槽')
 k.drum((0,0,.497),.957,.099,'dcac5a',BRONZE,n=96,b=.034,u=.74,tag='金圈')
 k.drum((0,0,.566),.915,.102,coat,ABS,n=96,b=.033,u=.73,tag='印面')
 k.drum((0,0,.658),.844,.016,'d2a868',BRONZE,n=96,b=.005,tag='金线')
 k.drum((0,0,.671),.828,.015,tint(coat,.625),ABS,n=96,b=.006,tag='底色')
 for i in [-1,1]:
  for j in [-1,1]:
   p=V((.794*i,.794*j,.446))
   k.drum(p,.193,.013,light,ABS,n=36,b=.004,u=.559,tag='角钉座')
   k.pin(p+up*.009,light,ABS,u=.568,n=36,open=True,part=True)
 for d in [ex,ey,-ex,-ey]:
  v=d*1.033+up*.458
  k.drum(v,.028,.032,'fec16a',BRONZE,n=14,b=.005,tag='装饰钉')
 return k.finish(zone='blender',where='印 · 制作台')

def make():
 sc=bpy.data.scenes.new('印 · 四枚珐琅积木')
 sc.render.engine='CYCLES';sc.cycles.samples=17
 sc.render.film_transparent=True
 sc.render.resolution_percentage=100
 sc.render.resolution_x=sc.render.resolution_y=960
 sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
 sc.view_settings.view_transform='AgX'
 sc.view_settings.look='AgX - Medium High Contrast'
 sc.view_settings.exposure=.06
 sc.world=bpy.data.worlds.new('印 · 柔光')
 sc.world.use_nodes=True;bc=sc.world.node_tree.nodes.get('Background')
 bc.inputs[0].default_value=(.326,.458,.638,1);bc.inputs[1].default_value=.734
 a=.307
 target=up*.411
 for i,(name,coat,light)in enumerate([
 ('照见','07515e','17929a'),('应缘','99421c','e88832'),
 ('系于相','6d2c40','b34550'),('守白','385773','89b7cd')]):
  o=plaque(name,coat,light)
  for group in list(o.users_collection):group.objects.unlink(o)
  sc.collection.objects.link(o);o.parent=None
  o.location=((-1 if i%2==0 else 1)*1.364,(1 if i<2 else -1)*1.364/cos(a),0)
  o['印面']=name
 bpy.data.collections.remove(st.col('印 · 制作台'));st.cols.pop('印 · 制作台')
 camdata=bpy.data.cameras.new('印 · 正射')
 camdata.type='ORTHO';camdata.ortho_scale=1.364*4
 sc.camera=cam=bpy.data.objects.new('印 · 正射',camdata);sc.collection.objects.link(cam)
 cam.location=target+V((0,-sin(a),cos(a)))*17.2
 cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
 for i,(p,col,intensity,w,h)in enumerate([
  ((-4,4.27,5.29),(1,.81,.584),813,2.3,4.3),
  ((5.022,3.191,4.983),(.625,.824,1),601,.725,4.563),
  ((.235,-3.953,2.675),(1,.81,.597),286,4.822,.591),
  ((-4.773,-2.268,1.889),(.422,.664,.95),248,.744,2.71)
 ]):
  data=bpy.data.lights.new('印 · 灯 %d'%i,'AREA')
  data.color=col;data.energy=intensity;data.shape='RECTANGLE';data.size=w;data.size_y=h
  o=bpy.data.objects.new(data.name,data);sc.collection.objects.link(o);o.location=p
  o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
 return sc
if __name__=='__main__':
 st.begin()
 sc=make()
 sc.cycles.samples=int(os.environ.get('SAMPLES','12'))
 sc.cycles.use_denoising=True
 sc.render.threads_mode='FIXED';sc.render.threads=2
 sc.render.filepath=str(R/'work'/'brass.png')
 bpy.ops.render.render(write_still=True,scene=sc.name)
