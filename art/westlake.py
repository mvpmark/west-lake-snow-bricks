"""Geospatial skirt, the two causeways, Gushan and the south basin, in metres."""
from studio import *
import studio as st
meta=json.loads((R/'art/site/ridges.json').read_text())
W,H=meta['cols'],meta['rows']
X,Y=meta['southwest']
zmap=np.fromfile(R/'art/site/ridges.bin','<u2').reshape(H,W)*meta['unit']
wet=np.fromfile(R/'art/site/water.bin','u1').reshape(H,W)
def elevation(e,n):
 i=round((e-X)/meta['step']);j=round((n-Y)/meta['step'])
 return float(zmap[max(0,min(H-1,j)),max(0,min(W-1,i))])
def ridges():
 # Closer sampling along the visible skyline. Original 25 m samples stay in art/site.
 m=Mesh('Hills',EARTH)
 def ids(length,base):
  n=0;li=[]
  while n<length:
   li.append(n)
   r=abs(n*meta['step']+base)
   n+=1 if r<2275 else 2 if r<3650 else 4
  return li
 cols=ids(W,X);rows=ids(H,Y)
 old=None
 for j in rows:
  r=[]
  for i in cols:
   e=X+i*meta['step'];n=Y+j*meta['step']
   h=-3.8 if wet[j,i] else max(1.08,zmap[j,i])
   c=blend('465464','b1c7d5',clip(.18+h*.0017+U(-.19,.178)))
   r.append(m.vert((*local(e,n),h),tint(c,U(.86,1.047))))
  if old:
   for k in range(len(cols)-1):
    if any(m.points[t][2]>0 for t in (old[k],old[k+1],r[k],r[k+1])):m.poly([old[k],old[k+1],r[k+1],r[k]],smooth=True)
  old=r
 m.finish()
def water_geometry():
 # A flat reflective plane for the .blend. A separate GPU water shader uses the same z=0.
 mesh=bpy.data.meshes.new('西湖水面')
 mesh.from_pydata([(-9800,-9800,0),(9800,-9800,0),(9800,9800,0),(-9800,9800,0)],[],[(0,1,2,3)])
 matl=bpy.data.materials.new('西湖 · 涟漪');matl.use_nodes=True
 tree=matl.node_tree;bs=tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(.018,.068,.091,1.)
 bs.inputs['Metallic'].default_value=.348
 bs.inputs['Roughness'].default_value=.185
 bs.inputs['IOR'].default_value=1.333
 bs.inputs['Coat Weight'].default_value=.489;bs.inputs['Coat Roughness'].default_value=.20
 user=tree.nodes.new('ShaderNodeTexCoord');user.location=(-1120,40)
 mult=tree.nodes.new('ShaderNodeVectorMath');mult.operation='MULTIPLY'
 mult.inputs[1].default_value=(2.8,8.7,1);mult.location=(-930,23)
 w=tree.links.new;w(user.outputs['Object'],mult.inputs[0])
 noise=tree.nodes.new('ShaderNodeTexNoise');noise.location=(-729,50);noise.inputs['Scale'].default_value=.96
 noise.inputs['Detail'].default_value=4;noise.inputs['Roughness'].default_value=.6
 noise.inputs['Distortion'].default_value=.57
 w(mult.outputs[0],noise.inputs[0])
 bump=tree.nodes.new('ShaderNodeBump');bump.location=(-381,-18)
 bump.inputs['Strength'].default_value=.24;bump.inputs['Distance'].default_value=.041
 w(noise.outputs[0],bump.inputs['Height']);w(bump.outputs[0],bs.inputs['Normal']);w(bump.outputs[0],bs.inputs['Coat Normal'])
 mesh.materials.append(matl)
 obj=add_mesh(mesh,'湖 · 以此为零米',zone='blender')
def coast():
 # Triangulated based on the actual OSM coastline. The lake is a hole, not a coloured decal.
 m=Mesh('Lakeshore',EARTH)
 def poly(outer,holes=[],h=1.39,coat='bacbd3'):
  outlines=[outer]+holes;ids=[];allrings=[]
  for shape in outlines:
   ring=[V((*local(x,y),h)) for x,y in shape[:-1]]
   allrings.append(ring)
   ids+=[m.vert(p,coat) for p in ring]
   top=[m.vert(p,'6b756f')for p in ring]
   low=[m.vert((p[0],p[1],-1.8),'253544')for p in ring]
   m.join(low,top)
  for a,b,c in tessellate_polygon(allrings):
   A,B,C=ids[a],ids[b],ids[c]
   v=V(m.points[B])-V(m.points[A])
   w=V(m.points[C])-V(m.points[A])
   m.poly([A,C,B] if v.cross(w).z<0 else [A,B,C])
 poly([(-8200,-6500),(4900,-6500),(4900,5960),(-8200,5960),(-8200,-6500)],[lake['front']],.764,'8996a2')
 for k,g in enumerate(lake['land']):
  poly(lake['facing'].get(str(k),g),lake['nested'] if k==1 else [],1.586 if k in(0,1)else 1.36,'a6bbc4' if k==0 else 'd0dce5')
 m.finish()
def all():
 group('01 · 杭州西湖 | 高程与堤岸')
 band('basin')
 water_geometry()
 import glass
 glass.surface()
 ridges()
 coast()
 import causeway
 trees=causeway.all()
 import monuments,pond
 monuments.all(elevation)
 pond.all()
 import fringe
 fringe.copses()
 random.seed(1604)
 causeway.planted(trees)
 import banks
 banks.all()
