"""Short, wet, moulded relief on the route of the skiff.

These linked tiles are for the physical camera in Cycles. In the game, both
renderers evaluate this grid relative to the lake so the boat can travel freely.
"""
from studio import *

def glaze(index):
 mat=bpy.data.materials.new(['涟漪 · 青瓷','涟漪 · 月青','涟漪 · 靛色','涟漪 · 凝珠'][index])
 mat.use_nodes=True;nodes=mat.node_tree.nodes
 bs=nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=[(.012,.046,.072,1),(.018,.065,.085,1),(.009,.038,.071,1),(.049,.132,.19,1)][index]
 bs.inputs['IOR'].default_value=1.434
 bs.inputs['Roughness'].default_value=.161 if index!=3 else .146
 bs.inputs['Metallic'].default_value=.303 if index!=3 else .17
 if index==3:
  bs.inputs['Emission Color'].default_value=(.034,.129,.204,1)
  bs.inputs['Emission Strength'].default_value=.0915
 bs.inputs['Transmission Weight'].default_value=.116 if index==3 else .135
 bs.inputs['Coat Weight'].default_value=.469;bs.inputs['Coat Roughness'].default_value=.111
 mat.diffuse_color=(.008,.141,.191,1)
 # A restrained long reflection, leaving the cap and bevel highlights clear.
 if index!=3:
  ln=mat.node_tree.links.new
  loc=nodes.new('ShaderNodeTexCoord');loc.location=(-988,56)
  v=nodes.new('ShaderNodeVectorMath');v.operation='MULTIPLY';v.location=(-791,55)
  v.inputs[1].default_value=(2.49,6.791,1)
  noise=nodes.new('ShaderNodeTexNoise');noise.location=(-586,52)
  noise.inputs['Scale'].default_value=1;noise.inputs['Detail'].default_value=2.1
  bump=nodes.new('ShaderNodeBump');bump.location=(-368,-15)
  bump.inputs['Strength'].default_value=.134;bump.inputs['Distance'].default_value=.018
  ln(loc.outputs['Object'],v.inputs[0]);ln(v.outputs[0],noise.inputs[0]);ln(noise.outputs[0],bump.inputs['Height'])
  ln(bump.outputs[0],bs.inputs['Normal']);ln(bump.outputs[0],bs.inputs['Coat Normal'])
 return mat

def patch(seed,materials):
 rng=random.Random(seed+1499)
 pos=[];faces=[];mats=[];smooth=[]
 n=12
 ring=[(cos(tau*i/n),sin(tau*i/n))for i in range(n)]
 def loop(x,y,z,contour,old=None,mat=0,soft=False,cover=False):
  start=len(pos)
  pos.extend((x+a,y+b,z)for a,b in contour)
  count=len(pos)-start
  if old!=None:
   for i in range(count):
    j=(i+1)%count
    faces.append((old+i,old+j,start+j,start+i))
   mats.extend([mat]*count);smooth.extend([soft]*count)
  if cover:
   faces.append(tuple(range(start,start+count)));mats.append(mat);smooth.append(False)
  return start
 for i in range(8):
  for j in range(12):
   h=rng.random();x=1.28*(i+.5)-.64*(j%2);y=(j+.5)*.64
   idx=0 if h<.538 else 1 if h<.893 else 2
   z=.0085+.005*h
   old=None
   for top,inset in [(-.017,.002),(.001,.002),(z,.009)]:
    a,b=.64-inset,.32-inset;r=.014
    old=loop(x,y,top,[(a,b-r),(a-r,b),(-a+r,b),(-a,b-r),(-a,-b+r),(-a+r,-b),(a-r,-b),(a,-b+r)],old,idx,top==z,top==z)
   if h<.813:continue
   for u in (-1.5,-.5,.5,1.5):
    for v in [-.5,.5]:
     old=None
     for lift,r in [(-.002,.096),(.019,.096),(.028,.081)]:
      old=loop(x+.32*u,y+.32*v,z+lift,[(r*a,r*b)for a,b in ring],old,3,lift==.019,lift==.028)
 b=bpy.data.meshes.new('湖蓝板 · %02d'%seed)
 b.from_pydata(pos,[],faces)
 for mat in materials:b.materials.append(mat)
 b.polygons.foreach_set('material_index',mats);b.polygons.foreach_set('use_smooth',smooth)
 b.update()
 return b

def surface():
 mats=[glaze(i) for i in range(4)]
 tiles=[patch(i,mats)for i in range(4)]
 rng=random.Random(317)
 # Linked patches keep the working file small. Adjacent strips overlap
 # nowhere, including the staggered half-course at y = 0.
 for i in range(-5,9):
  for j in range(-34,6):
   x,y=i*10.24,j*7.68
   if y<-173 and abs(x+.226*y)>14:continue
   if y<-85 and abs(x+.226*y)>33:continue
   if y<-43 and abs(x+.226*y)>49:continue
   if y>=-43 and abs(x)>52:continue
   item=add_mesh(rng.choice(tiles),'半透 · 水纹板',(x,y,0),zone='blender',where='01f · 近水 | 半透积木板')
   item['板长']=1.28;item['钉距']=.32
   item.visible_shadow=False
 extend_for_plan()

def extend_for_plan():
 """Complete the close-up field on all four sides of the overhead camera.

 These linked pieces use the same half-course offset and thickness as the
 foreground. One shared action limits them to the island survey interval,
 where the camera sees beyond the regular boat corridor.
 """
 group=bpy.data.collections['01f · 近水 | 半透积木板']
 stock=sorted({o.data for o in group.objects},key=lambda m:m.name)
 assert len(stock)==4
 seed=next(iter(group.objects))
 seen={(round(o.location.x/10.24),round(o.location.y/7.68))for o in group.objects}
 rng=random.Random(163211)
 action=None
 added=0
 for i in range(-9,11):
  for j in range(-13,11):
   if (i,j) in seen:continue
   ob=seed.copy()
   ob.data=rng.choice(stock)
   ob.name='俯视 · 水纹板'
   ob.location=(i*10.24,j*7.68,0)
   ob['俯拍延伸']=True
   group.objects.link(ob)
   if action is None:
    for f,v in [(1,True),(81,False),(101,True)]:
     for field in ['hide_render','hide_viewport']:
      setattr(ob,field,v)
      ob.keyframe_insert(data_path=field,frame=f)
    action=ob.animation_data.action
    action.name='湖心岛俯视 · 补齐近水'
    for fc in action.fcurves:
     for key in fc.keyframe_points:key.interpolation='CONSTANT'
   else:
    ob.animation_data_create().action=action
    ob.hide_render=ob.hide_viewport=True
   added+=1
 print('Island plan · additional linked patches',added)
 return added
