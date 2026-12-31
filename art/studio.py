"""Snow at Huxinting. Modelling tools in Blender coordinates, one unit per metre.
The Pavilion frame follows the long side of the mapped footprint. All generated
objects remain editable locally. Mesh copies share their datablocks on purpose.
"""
from math import *
from pathlib import Path
from mathutils import Vector as V, Matrix as MX
from mathutils.geometry import tessellate_polygon
import bpy
import numpy as np
import os,sys,json,random
from random import uniform as U,choice as C
from functools import lru_cache
R=Path(__file__).resolve().parents[1]
lake=json.loads((R/'art/site/lake.json').read_text())
north=lake['pavilion']['angle']
def local(e,n):
 return e*cos(north)+n*sin(north),-e*sin(north)+n*cos(north)
def world(u,v):
 return u*cos(north)-v*sin(north),u*sin(north)+v*cos(north)
def rot(p,a):
 x,y,z=p
 return V((x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z))
up=V((0,0,1));ex=V((1,0,0));ey=V((0,1,0))
def unit(a):return V((cos(a),sin(a),0))
def mix(a,b,t):return V(a).lerp(V(b),t)
def clip(t):return max(0,min(1,t))
def ease(t):
 t=clip(t)
 return t*t*(3-2*t)
def bez(a,b,c,d,n=10):
 return [V(a)*(1-t)**3+V(b)*(3*t*(1-t)**2)+V(c)*(3*t*t*(1-t))+V(d)*(t**3) for t in [i/n for i in range(n+1)]]
# Material categories also serve as shader codes in the interactive renderer.
STONE,WOOD,POWDER,LACQUER,BRONZE,CLOTH,LEAF,WICK,SKIN,INK,CELADON,EARTH=range(12)
snow='f0f7fb';ice='bed6e3';dust='d5e4ec';gold='d29b4e';brass='96623b';onyx='263039'
cedar='6d3726';paint='7b251c';red='aa3825';teal='236061';roof='204445';slate='536676';deck='83513b'
@lru_cache(maxsize=6000)
def sw(c):
 return tuple(int(c[i:i+2],16)/255 for i in (0,2,4))
def tint(c,g=1):
 c=sw(c) if type(c)==str else c
 return tuple(min(1,max(0,x*g)) for x in c)
def blend(a,b,t):
 return tuple(x*(1-t)+t*y for x,y in zip(tint(a),tint(b)))
def asset(n):return 'Snow.'+n
def col(n):
 if n not in cols:
  c=bpy.data.collections.new(n);scene.collection.children.link(c)
  cols[n]=c
 return cols[n]
def group(n):
 global active
 active=n;col(n)
def band(n):
 global mode
 mode=n

def mat(name,rough=.6,spec=0,scale=0,bump=.05):
 m=bpy.data.materials.new(name)
 m.use_nodes=True
 tree=m.node_tree
 b=tree.nodes.get('Principled BSDF')
 b.location=(310,60)
 tree.nodes.get('Material Output').location=(620,60)
 m.diffuse_color=(.55,.64,.68,1)
 def add(kind,x,y):
  n=tree.nodes.new('ShaderNode'+kind);n.location=(x,y);return n
 ln=tree.links.new
 ac=add('VertexColor',-790,440);ac.layer_name='Tint'
 data=add('Attribute',-790,220);data.attribute_name='Response'
 sep=add('SeparateXYZ',-540,170);ln(data.outputs['Vector'],sep.inputs[0])
 b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=spec
 b.inputs['Specular IOR Level'].default_value=.455
 if 'Coat Weight' in b.inputs:
  b.inputs['Coat Weight'].default_value=.184 if not spec else .108
  b.inputs['Coat Roughness'].default_value=.193
 ln(ac.outputs[0],b.inputs['Emission Color'])
 ln(sep.outputs[0],b.inputs['Emission Strength'])
 if scale:
  coord=add('TexCoord',-1020,-130)
  noise=add('TexNoise',-540,-130);noise.inputs['Detail'].default_value=2.8
  noise.inputs['Scale'].default_value=scale
  if '木' in name:
   vec=add('VectorMath',-794,-110);vec.operation='MULTIPLY';vec.inputs[1].default_value=(2.,1.,.18)
   ln(coord.outputs['Object'],vec.inputs[0]);ln(vec.outputs[0],noise.inputs[0])
  else:ln(coord.outputs['Object'],noise.inputs[0])
  relief=add('Bump',17,-236)
  relief.inputs['Strength'].default_value=bump
  relief.inputs['Distance'].default_value=.018
  ln(noise.outputs[0],relief.inputs['Height']);ln(relief.outputs[0],b.inputs['Normal'])
  mod=add('MixRGB',-5,320);mod.blend_type='MULTIPLY';mod.inputs[0].default_value=.16 if scale>75 else .32
  ln(ac.outputs[0],mod.inputs[1]);ln(noise.outputs[0],mod.inputs[2]);ln(mod.outputs[0],b.inputs['Base Color'])
 else:ln(ac.outputs[0],b.inputs['Base Color'])
 return m

def begin():
 global scene,mats,cols,frame,mode,active,instances
 random.seed(163301)
 bpy.ops.wm.read_factory_settings(use_empty=True)
 scene=bpy.context.scene
 scene.name='湖心亭看雪 · 清喜阁'
 scene.unit_settings.system='METRIC'
 scene['origin_wgs84']=lake['origin']
 scene['credits_vector']='© OpenStreetMap contributors · ODbL 1.0'
 scene['credits_dem']=json.loads((R/'art/site/ridges.json').read_text())['credit']
 scene['about']='明末意境重构 · 现代地理参照。展开卷页，选择书签相机，按 F12 查看。'
 mats=[mat(*spec) for spec in [
  ('缎面 · 石阶',.364,0),('棕色拼板',.316,0),('雪白砖',.252,0),
  ('亮面 ABS',.216,0),('珠光金漆',.221,.52),('印花件',.306,0),
  ('叶片与枝杈',.304,0),('透光件',.215,0),('人偶',.251,0),('移印墨线',.391,0),
  ('光面件',.184,0),('远山',.62,0)
 ]]
 cols={};instances={};mode='site';active='00 · 地理基准'
 frame=bpy.data.objects.new('清喜阁局部坐标 · 东偏北 12.11°',None)
 col(active).objects.link(frame);frame.rotation_euler.z=north;frame.empty_display_size=1.
 frame['lnglat']=lake['origin']
 frame['local_axes']='u=architectural east, v=architectural north, z=height'
 return scene

def add_mesh(mesh,name,p=(0,0,0),a=0,s=1,zone=None,track='',where=None):
 o=bpy.data.objects.new(name,mesh)
 col(where or active).objects.link(o)
 o.parent=frame;o.location=p;o.rotation_euler.z=a;o.scale=(s,)*3 if isinstance(s,(float,int)) else s
 o['layer']=zone or mode
 if track:o['track']=track
 return o
def put(o,p=(0,0,0),a=0,s=1,zone=None,track='',where=None,n=None):
 if type(o)==str:o=instances[o]
 return add_mesh(o.data,n or o.data['key'],p,a,s,zone,track,where)
def positions(label):
 return [o for o in bpy.context.scene.objects if o.get('track')==label]
def mark(role,p,color,power,radius=1,kind='POINT',name=None):
 data=bpy.data.lights.new(name or role,type=kind);data.energy=power;data.color=color
 if kind=='AREA':data.shape='DISK';data.size=radius
 if kind=='POINT':data.shadow_soft_size=radius
 o=bpy.data.objects.new(data.name,data);col('10 · 月与灯火').objects.link(o)
 o.parent=frame;o.location=p;o['light']=role
 return o
class Mesh:
 def __init__(self,name,m=STONE):
  self.name=name;self.m=m;self.points=[];self.colors=[];self.attr=[];self.faces=[];self.mat=[];self.smooth=[]
  self.off=None;self.ang=0;self.mag=1
 def local(self,p=None,a=0,s=1):
  self.off=V(p) if p!=None else None;self.ang=a;self.mag=s
 def vert(self,p,c,e=0,w=0,q=0):
  if self.off is not None:p=self.off+rot(p,self.ang)*self.mag
  self.points.append(tuple(p))
  self.colors.append((*((sw(c)) if type(c)==str else c),1))
  self.attr.append((e,w,q))
  return len(self.points)-1
 def poly(self,f,m=None,smooth=False):
  self.faces.append(f);self.mat.append(self.m if m is None else m);self.smooth.append(smooth)
 def face(self,poly,c,m=None,e=0,w=0,flip=False):
  f=[self.vert(p,c,e,w) for p in poly]
  self.poly(f if not flip else f[::-1],m)
 def join(self,old,new,m=None,smooth=False,closed=True,flip=False):
  if old is None:return
  for i in range(len(old)-int(not closed)):
   j=(i+1)%len(old)
   f=[old[i],old[j],new[j],new[i]]
   self.poly(f[::-1] if flip else f,m,smooth)
 def box(self,p,d,c,m=None,a=0,e=0,w=0):
  x=unit(a)*(.5*d[0]);y=unit(a+pi/2)*(.5*d[1]);z=up*(.5*d[2])
  p=V(p);v=[p-x-y,p+x-y,p+x+y,p-x+y]
  A=[self.vert(q-z,c,e,w) for q in v]
  B=[self.vert(q+z,c,e,w) for q in v]
  self.poly(A[::-1],m);self.poly(B,m);self.join(A,B,m)
 def beam(self,a,b,width,height,c,m=None,e=0,slant=0):
  a,b=V(a),V(b);t=(b-a).normalized()
  r=(up if abs(t.z)<.99 else ey).cross(t).normalized()
  if slant:r=MX.Rotation(slant,3,t)@r
  h=t.cross(r)*(.5*height);r*=.5*width
  A=[self.vert(a+i*r+j*h,c,e) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
  B=[self.vert(b+i*r+j*h,c,e) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
  self.poly(A[::-1],m);self.poly(B,m);self.join(A,B,m)
 def lathe(self,profile,c,m=None,n=16,p=(0,0,0),a=0,e=0,w=0,cap=True,smooth=True,f=0):
  # row = (z, rx[, ry[, color[, x[, y]]]])
  old=None;p=V(p)
  S=[(cos(a+i*tau/n),sin(a+i*tau/n))for i in range(n)]
  for k,row in enumerate(profile):
   z,x=row[:2];y=row[2] if len(row)>2 else x
   co=row[3] if len(row)>3 else c
   q=V((row[4] if len(row)>4 else 0,row[5] if len(row)>5 else 0,z))+p
   ring=[]
   for j,(dx,dy) in enumerate(S):
    u=f*(.62*cos(j*tau*7/n+k*.25)+.38*sin(j*tau*5/n))
    ring.append(self.vert(q+V((dx*x*(1+u),dy*y*(1+u),0)),tint(co,1+u*1.6) if f else co,e,w))
   if old is None and cap:self.poly(ring[::-1],m)
   self.join(old,ring,m,smooth)
   old=ring
  if cap:self.poly(old,m)
 def ovoid(self,p,scale,c,m=None,n=9,k=6,e=0,w=0,smooth=True):
  sx,sy,sz=scale
  self.lathe([(-cos(pi*i/k)*sz,max(.001,sin(i*pi/k))*sx,max(.001,sin(i*pi/k))*sy) for i in range(k+1)],c,m,n,p,e=e,w=w,cap=False,smooth=smooth)
 def tube(self,path,r,c,m=None,n=7,e=0,w=0,smooth=True,cap=True):
  path=[V(p) for p in path]
  old=None;axis=None
  for i,p in enumerate(path):
   t=(path[min(len(path)-1,i+1)]-path[max(0,i-1)]).normalized()
   if axis is None or abs(t.dot(axis))>.98:axis=up if abs(t.z)<.91 else ey
   v=t.cross(axis).normalized();axis=v.cross(t)
   rad=r[i] if isinstance(r,(tuple,list)) else r
   wind=w[i] if isinstance(w,(tuple,list)) else w
   co=c[i] if isinstance(c,list) else c
   A=[self.vert(p+(axis*cos(tau*j/n)+v*sin(tau*j/n))*rad,co,e,wind) for j in range(n)]
   if old is None and cap:self.poly(A[::-1],m)
   self.join(old,A,m,smooth);old=A
  if cap:self.poly(old,m)
 def rod(self,a,b,r,c,m=None,n=7,r2=None,e=0,w=0,smooth=True):
  self.tube([a,b],[r,r if r2==None else r2],c,m,n,e,w,smooth)
 def disc(self,p,r,h,c,m=None,n=16,e=0):
  self.lathe([(-h*.5,r),(h*.5,r)],c,m,n,p,e=e)
 def planar(self,pts,c,m=None,flip=False):
  # Decompose a simple concave planar outline. Editable triangles rather than a fan.
  vs=[V(x) for x in pts];ids=[self.vert(x,c) for x in pts]
  for tri in tessellate_polygon([vs]):
   f=[ids[i] for i in tri]
   self.poly(f if not flip else f[::-1],m)
 def finish(self,p=(0,0,0),a=0,s=1,zone=None,track='',where=None):
  assert self.name not in instances,self.name
  if not self.points:raise ValueError('Empty '+self.name)
  b=bpy.data.meshes.new(asset(self.name))
  b.from_pydata(self.points,[],self.faces)
  b.update()
  ids=sorted(set(self.mat))
  for i in ids:b.materials.append(mats[i])
  b.polygons.foreach_set('material_index',np.searchsorted(ids,self.mat).astype(np.int32))
  b.polygons.foreach_set('use_smooth',np.asarray(self.smooth,dtype=bool))
  co=b.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='POINT')
  co.data.foreach_set('color_srgb',np.asarray(self.colors,np.float32).ravel())
  b.color_attributes.active_color=co
  response=b.attributes.new(name='Response',type='FLOAT_VECTOR',domain='POINT')
  response.data.foreach_set('vector',np.asarray(self.attr,np.float32).ravel())
  b['key']=self.name;b['materials']=ids
  o=add_mesh(b,self.name,p,a,s,zone,track,where)
  instances[self.name]=o
  print(self.name, len(self.points),'verts /',len(self.faces),'faces')
  return o
