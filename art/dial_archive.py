"""Compressed local-space models for the moving heart of the instrument.
The twelve-byte surface layout matches the interactive workbench. Geometry
is taken back from the actual Blender mesh, including the raised writing.
"""
from pathlib import Path
import struct, json, ctypes, gzip
from ctypes import c_int, c_float, c_void_p
from math import sin,cos
import numpy as np
R=Path(__file__).resolve().parents[1]

def get(seq,key,n=1,t=np.float32):
 v=np.empty(len(seq)*n,t)
 seq.foreach_get(key,v)
 return v if n==1 else v.reshape((-1,n))

def occlude(subs):
 libfile=R/'work/bake.so'
 if not libfile.is_file():return
 lib=ctypes.CDLL(str(libfile))
 lib.setup.argtypes=[c_int,c_int,c_void_p,c_void_p]
 lib.probe.argtypes=[c_int,c_int,c_void_p,c_void_p,c_void_p,c_float,c_float,c_int]
 lib.probe.restype=lib.done.restype=None
 pos=[];tri=[];base=0
 for name,s in subs.items():
  v=s['world']
  # The hand and the rotating gears move over a large fraction of the
  # instrument. They receive occlusion, but never leave an imprint of
  # their original pose on the dial.
  if s['id']in (5,6,7,8,9,10):continue
  pos.append(np.pad(v,((0,0),(0,1))))
  tri.append(s['tri']+base)
  base+=len(v)
 p=np.ascontiguousarray(np.concatenate(pos),np.float32)
 t=np.ascontiguousarray(np.concatenate(tri),np.uint32)
 assert t.max()<len(p)
 if lib.setup(len(p),len(t),p.ctypes.data,t.ctypes.data):raise RuntimeError('Cannot initialise Embree')
 try:
  for s in subs.values():
   a,b=s['world'],s['normal']
   light=np.empty((len(a),2),np.float32)
   lib.probe(len(a),48,a.ctypes.data,b.ctypes.data,light.ctypes.data,.661,.005,0)
   s['attrs'][:,9]=np.rint((.092+.908*light[:,0])*127).astype(np.uint8)
 finally:lib.done()

def archive(entries):
 subs={};registry=[]
 for obj,row in entries:
  m=obj.data;key=m.name
  if key not in subs:
   pos=get(m.vertices,'co',3)
   normals=get(m.vertices,'normal',3)
   attrs=get(m.attributes['Response'].data,'vector',3)
   ink=get(m.color_attributes['Tint'].data,'color_srgb',4)
   m.calc_loop_triangles()
   tri=get(m.loop_triangles,'vertices',3,np.int32)
   polys=get(m.loop_triangles,'polygon_index',1,np.int32)
   assert len(pos)<65535 and tri.max()<len(pos)
   smooth=get(m.polygons,'use_smooth',1,np.bool_)
   mats=np.array(list(m['materials']),np.uint8)[get(m.polygons,'material_index',1,np.int32)]
   smoothV=np.zeros(len(pos),np.bool_)
   smoothV[tri]=smooth[polys,None]
   out=np.zeros((len(pos),16),np.uint8)
   assert np.max(abs(pos))<7.99
   out[:,:6]=np.rint(pos*4096).astype('<i2').view(np.uint8)
   out[:,6:9]=np.rint(127*np.clip(normals,-1,1)*smoothV[:,None]).astype(np.int8).view(np.uint8)
   out[:,9]=116
   out[:,10:13]=np.rint(255*np.clip(ink[:,:3],0,1)).astype(np.uint8)
   out[tri,13]=mats[polys,None]
   out[:,14]=np.rint(np.clip(attrs[:,0]/6,0,1)*255).astype(np.uint8)
   a=row['a'];rot=np.array([[cos(a),sin(a),0],[-sin(a),cos(a),0],[0,0,1]],np.float32)
   subs[key]={'index':len(subs),'id':row['id'],'attrs':out,'tri':tri,
     'world':np.ascontiguousarray((pos@rot)*row['s']+row['p'],np.float32),
     'normal':np.ascontiguousarray(normals@rot,np.float32)}
  registry.append(dict(**row,mesh=subs[key]['index']))
 occlude(subs)
 pieces=[];description=[]
 for s in subs.values():
  indices=s['tri'].astype('<u2')
  description.append([len(s['world']),indices.size])
  pieces.append(s['attrs'].tobytes());pieces.append(indices.tobytes())
 header=json.dumps({'models':description,'entries':registry},ensure_ascii=False,separators=(',',':')).encode()
 if len(header)%2:header+=b' '
 packet=struct.pack('<4sI',b'DIAL',len(header))+header+b''.join(pieces)
 payload=gzip.compress(packet,compresslevel=9,mtime=0)
 (R/'static/heart.gear').write_bytes(payload)
 print('Instrument',len(description),'meshes',len(registry),'poses',len(packet),'bytes',len(payload),'compressed',flush=True)
