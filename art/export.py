"""Export the editable mesh datablocks and the pivot/track catalogue for the viewer.
Run with Blender. An optional Embree 4 helper bakes contact shadows to a vertex channel.
Keeping a single entry per datablock preserves all the links for instanced geometry.
"""
from pathlib import Path
import bpy, numpy as np, os,sys,ctypes,json
from math import cos,sin
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'art'))
import islet,vessel,banquet
from studio import lake
from ctypes import c_int,c_float,c_void_p
sc=bpy.context.scene;sc.frame_set(1);bpy.context.view_layer.update()
D=root/'work'/'mesh';D.mkdir(parents=True,exist_ok=True)
def get(seq,key,ct,dtype=np.float32):
 a=np.empty(len(seq)*ct,dtype=dtype)
 seq.foreach_get(key,a)
 return a.reshape((-1,ct)) if ct>1 else a
def triple(x):return [round(a,7) for a in x]
def attribute(mesh):
 pos=get(mesh.vertices,'co',3)
 normals=get(mesh.vertices,'normal',3)
 attrs=get(mesh.attributes['Response'].data,'vector',3)
 rgb=get(mesh.color_attributes['Tint'].data,'color_srgb',4)
 mesh.calc_loop_triangles()
 tri=get(mesh.loop_triangles,'vertices',3,np.int32)
 pp=get(mesh.loop_triangles,'polygon_index',1,np.int32)
 ids=np.array(list(mesh['materials']),np.int32)
 smooth=get(mesh.polygons,'use_smooth',1,np.bool_)
 mats=ids[get(mesh.polygons,'material_index',1,np.int32)]
 # A point on a material boundary inherits the last adjoining polygon's code.
 # The vertex colour remains unique, and diffuse/specular classes only differ slightly.
 material=np.zeros(len(pos),np.uint8);smooth_v=np.zeros(len(pos),np.bool_)
 material[tri]=mats[pp,None]
 smooth_v[tri]=smooth[pp,None]
 assert np.all(np.isfinite(pos)) and np.all(np.isfinite(normals))
 return pos,normals,rgb[:,:3],attrs,smooth_v,material,tri
def structure():
 meshes=[];actors=[];lights=[];data={}
 for o in sc.objects:
  if o.type=='LIGHT' and o.get('light'):
   lights.append([o['light'],triple(o.location),round(o.data.energy,4),triple(o.data.color),o.get('platform','')])
   continue
  if o.type!='MESH' or not o.data.get('key') or o.get('layer')=='blender':continue
  name=o.data['key']
  if name not in data:
   i=len(data)
   fields=attribute(o.data)
   meshes.append(dict(key=name,i=i,zone=o['layer'],vertices=len(fields[0]),elements=fields[-1].size))
   if 'Piece' in o.data.attributes:
    piece=get(o.data.attributes['Piece'].data,'value',1,np.int32)
    assert piece.min()==1 and piece.max()==o.data['part_count'] and piece.max()<65536
    piece.astype('<u2').tofile(D/(str(i)+'.parts'))
    meshes[-1]['pieces']=json.loads(o.data['part_list'])
    meshes[-1]['pins']=o.data['pins']
   data[name]=(i,fields)
  else:i=data[name][0]
  actors.append([i,triple(o.location),round(o.rotation_euler.z,7),triple(o.scale),o.get('layer',''),o.get('track',''),o.get('platform','')])
 return meshes,actors,lights,data
meshes,actors,lights,data=structure()
F=vessel
scene=dict(version=3,pitch=.32,metres=True,up='z',north=lake['pavilion']['angle'],origin=lake['origin'],
           structures=meshes,objects=actors,lights=lights,stroll=islet.stroll,moor=F.MOOR,
           home=F.HOME,man=F.MAN,seat=F.SEAT,sole=F.SOLE,shaft=F.SHAFT,tiller=F.TILR,
           cup=banquet.CUP,fire=triple(banquet.FIRE))
def coordinates(ii):
 i,p,a,k,layer,track,platform=ii
 fields=data[meshes[i]['key']][1]
 p=np.array(p,dtype=np.float32);s=np.array(k,dtype=np.float32)
 if platform:p+=np.array(F.MOOR,np.float32)
 rot=np.array([[cos(a),sin(a),0],[-sin(a),cos(a),0],[0,0,1]],np.float32)
 return fields[0]*s@rot+p,fields[1]/s@rot
def prepare():
 global P,T
 lib=ctypes.CDLL(str(root/'work'/'bake.so'))
 lib.setup.argtypes=[c_int,c_int,c_void_p,c_void_p]
 lib.probe.argtypes=[c_int,c_int,c_void_p,c_void_p,c_void_p,c_float,c_float,c_int]
 lib.probe.restype=lib.done.restype=None
 n=0;plist=[];tlist=[]
 for ii in actors:
  i,_,_,_,layer,track,platform=ii
  if (layer in ('basin','wayside','woodland','verge','waterside') and not meshes[i]['key'].startswith(('Arch','Masonry','Dike','Hillside ','Baochu','Leifeng','Five openings','Red galleries','Hermitage','Retreat','South ridge'))) or track in ('hands','pour','ripples') or track.startswith('drinker.'):continue
  v,_=coordinates(ii)
  plist.append(np.pad(v,((0,0),(0,1))))
  f=data[meshes[i]['key']][1][-1]
  tlist.append(f+n);n+=len(v)
 P=np.ascontiguousarray(np.concatenate(plist),np.float32)
 T=np.ascontiguousarray(np.concatenate(tlist),np.uint32)
 assert T.max()<len(P)
 code=lib.setup(len(P),len(T),P.ctypes.data,T.ctypes.data)
 if code:raise Exception('Failed to create Embree scene: '+str(code))
 print('Embree shadow scene:',len(P),'points',len(T),'triangles',flush=True)
 del plist,tlist
 def bake(p,n,dist=2.,off=.007,samples=32,atlas=0):
  p=np.ascontiguousarray(p,np.float32);n=np.ascontiguousarray(n,np.float32)
  out=np.empty((len(p),2),np.float32)
  lib.probe(len(p),samples,p.ctypes.data,n.ctypes.data,out.ctypes.data,dist,off,atlas)
  return out
 return bake,lib.done
if (root/'work'/'bake.so').exists() and 'FLAT' not in os.environ:
 cast,done=prepare()
else:cast=None
def quant(x,maximum=255):
 return np.clip(np.rint(x*maximum),0,maximum).astype(np.uint8)
def pack():
 for name,(i,fields) in data.items():
  info=meshes[i];actor=next(a for a in actors if a[0]==i)
  p,n,col,attrs,smooth,mat,tri=fields
  layer=actor[4]
  light=np.ones((len(p),2),np.float32)
  if cast and (layer not in ('basin','under','detail','wayside','woodland','verge','waterside') or name.startswith(('Arch','Masonry','Dike','Hillside ','Baochu','Leifeng','Five openings','Red galleries','Hermitage','Retreat','South ridge'))) and name not in ('Isle','Footpath','Terrace'):
   if layer in ('passenger','boat','wine','guests'):dist=.423;off=.0039
   elif layer in ('grove','garden'):dist=3.18;off=.019
   else:dist=1.794;off=.008
   px,nx=coordinates(actor)
   light=cast(px,nx,dist,off,int(os.environ.get('RAYS','30')))
  path=D/str(i)
  p.astype('<f4').tofile(str(path)+'.positions')
  tri.astype('<u4').tofile(str(path)+'.indices')
  output=np.zeros((len(p),12),np.uint8)
  output[:,:3]=(np.rint(np.clip(n,-1,1)*127*smooth[:,None])).astype(np.int8).view(np.uint8)
  output[:,3]=quant(light[:,0])
  output[:,4:7]=quant(col)
  output[:,7]=mat
  output[:,8]=quant(attrs[:,0]/6)
  output[:,9]=quant(attrs[:,1])
  output[:,10]=quant(attrs[:,2])
  output[:,11]=quant(light[:,1])
  output.tofile(str(path)+'.shade')
 (D/'map.json').write_text(json.dumps(scene,ensure_ascii=False,separators=(',',':')))
 print(len(meshes),'linked meshes /',len(actors),'objects /',sum(m['elements']//3 for m in meshes),'unique triangles',flush=True)
def atlas():
 size=636
 out=np.ones((size**2,2),np.float32)
 if cast:
  y,x=np.mgrid[:size,:size]
  u=(x.ravel()+.5)*100/size-46.
  v=(y.ravel()+.5)*100/size-58.
  z=np.where((abs(u)<=13.65)&(abs(v)<=12.36),1.965,1.713)
  z=np.where((abs(u)<6.67)&(abs(v)<5.3),2.467,z)
  z=np.where((abs(u-12.45)<1.84)&(v<-45.24),.707,z)
  p=np.stack([u,v,z],axis=1);norm=np.zeros_like(p);norm[:,2]=1
  out=cast(p,norm,12.49,.006,32,1)
  # Two small filters keep low-frequency winter penumbrae smooth at grazing angles.
  out=out.reshape(size,size,2)
  for j in range(4):
   out=(np.roll(out,1,j%2)+out*2+np.roll(out,-1,j%2))*.25
 quant(out).tofile(D/'shade.rg')
pack()
atlas()
if cast:done()
print('Pavilion exports complete.',flush=True)
