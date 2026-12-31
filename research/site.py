"""Georeference West Lake in a local tangent plane around the mapped building.
Input OSM multi-polygons + Copernicus GLO-30 in work/source. See sources.md.
The release contains derived vector and relief data in art/site, no source photo."""
from pathlib import Path
from math import *
import json
import numpy as np
from pyproj import Transformer
import shapely as sh
import rasterio as rio
from scipy.ndimage import map_coordinates,gaussian_filter
import sys
root=Path(__file__).resolve().parents[1]
raw=root/'work'/'source'
out=root/'art'/'site'
out.mkdir(exist_ok=True)
def read_json(f):
 return json.load(open(raw/f,encoding='utf-8'))
lake=read_json('xihu.json')
rel=next(r for r in lake['elements'] if r['id']==2308774)
marks=read_json('marks.json')['elements']
building=next(f for f in marks if f['id']==30086285)
def xy(g):return [(e['lon'],e['lat']) for e in g['geometry']]
origin=sh.Polygon(xy(building)).centroid
lon,lat=origin.x,origin.y
tangent=f'+proj=aeqd +ellps=WGS84 +units=m +lat_0={lat} +lon_0={lon}'
to_m=Transformer.from_crs('EPSG:4326',tangent,always_xy=True)
to_wgs=Transformer.from_crs(tangent,'EPSG:4326',always_xy=True)
def xy_m(g):return np.column_stack(to_m.transform(*np.asarray(xy(g)).T))
def compact(f,n=2):return np.round(f,n).tolist()
def coords(g,tol=.25):
 a=g.simplify(tol)
 return compact(a.exterior.coords if hasattr(a,'exterior') else a.coords)
def dump(name,doc): (out/name).write_text(json.dumps(doc,separators=(',',':'),ensure_ascii=False),encoding='utf-8')
def rings(kind):
 lines=sh.MultiLineString([xy_m(m) for m in rel['members'] if m['role']==kind])
 merged=sh.line_merge(lines)
 parts=sh.get_parts(merged)
 assert all(q.is_closed for q in parts),[(q.is_closed,q.bounds) for q in parts]
 return sorted([sh.Polygon(q) for q in parts],key=lambda x:-x.area)
outers=rings('outer')
ins=rings('inner')
isle=next(f for f in ins if f.contains(sh.Point(0,0)))
ruan=next(f for f in ins if f.contains(sh.Point(-275,25)))
roof=xy_m(building)
facade=roof[3]-roof[0]
wall=roof[1]-roof[0]
angle=atan2(*facade[::-1])
def unrotate(x,y):return (x*cos(angle)+y*sin(angle), -x*sin(angle)+y*cos(angle))
def bridges():
 names=set('跨虹桥 压堤桥 望山桥 锁澜桥 东浦桥 映波桥 断桥 锦带桥'.split())
 ways={}; pts={};beacons={}
 for way in marks:
  id=way['id']; name=way['tags'].get('name')
  if way['type']=='way':
   if way['tags'].get('highway') and (name in names or name in ('苏堤','白堤')):
    ways[id]=[name,compact(xy_m(way)),name in names]
   if id==229726934: pts['雷峰塔']=compact(sh.Polygon(xy_m(way)).centroid.coords[0])
  elif way['type']=='node' and name in ('保俶塔','孤山'):
   pts[name]=compact(to_m.transform(way['lon'],way['lat']))
 return ways,pts
def gardens():
 # Only two types of modern detail supply locations. The historical use,
 # structure and materials of the small pavilions are artistic inferences.
 pool=read_json('pools.json')['elements']
 ways={w['id']:w for w in pool if w['type']=='way'}
 out={}
 out['stones']={str(i):compact(sh.Polygon(xy_m(ways[i])).centroid.coords[0]) for i in [975360500,975360501,975360502]}
 out['piers']={str(i):compact(xy_m(ways[i])) for i in (30086287,30086288,30086290,30086293,89568414,331627806,1583945889,1583945891,331627804,331627805,30086291)}
 return out
def waterways(ways):
 # Locate the channels on either side of the embankment, using the actual
 # surface of the water, rather than just averaging the endpoints of the way.
 gaps={}
 channel=[]
 lengths=json.loads((out/'bridges.json').read_text())
 water=sh.Polygon(outers[0].exterior,[g.exterior for g in ins])
 for k,(name,pts,span) in ways.items():
  if not span:continue
  A,B=np.array(pts)
  axis=B-A
  d=np.linalg.norm(axis)
  x=axis/d
  y=np.array([-x[1],x[0]])
  r=sh.LineString(pts)
  pieces=sh.get_parts(r.intersection(water))
  if not len(pieces):raise ValueError('Bridge has no water crossing '+name)
  piece=max(pieces,key=lambda p:p.length)
  m=piece.interpolate(.5,normalized=True)
  c=r.project(m)
  L=lengths[name][1]
  assert c>L/2 and c<d-L/2, (name,c,d,L)
  print(name,'road shift %.2f m, %.2f m mapped channel'%(c-d*.5,piece.length))
  gaps[name]={'centre':compact(m.coords[0]),'offset':round(c-d*.5,3)}
  # Soften acute embankment corners near the stone abutments. Retain
  # untouched outlines in land/outer and only export changed rings.
  if name in ['锦带桥','断桥']:continue
  poly=[]
  for side in [-1,1]:
   for off in [-26,-19,-13,-8,0,8,13,19,26]:
    u=abs(off)/14
    half=.419*L+min(9.2,4.871*u*u)
    poly.append(A+x*(c+side*half)+y*off*side)
  channel.append(sh.Polygon(poly))
 area=sh.union_all(channel)
 trimmed={}
 for i,g in enumerate(ins):
  if g.intersects(area):
   shape=g-area
   if shape.geom_type!='Polygon':shape=max(sh.get_parts(shape),key=lambda q:q.area)
   assert g.area-shape.area < .2*g.area
   trimmed[i]=coords(shape,.152)
 return gaps,trimmed,coords(outers[0].union(area),.49)
def lake_out():
 ways,points=bridges()
 print('LON LAT',lon,lat)
 assert outers[0].area>6000000
 print('lake',round(outers[0].area/1e6,3),len(ins),'holes','isle',isle.area,isle.bounds)
 print('mapped pavilion',degrees(angle),hypot(*facade),hypot(*wall))
 print('local xy',compact([unrotate(x,y) for x,y in isle.exterior.coords],1))
 print('roof',compact(roof,1))
 print(points)
 for n,f in enumerate(ins):
  if f.area>1000:print(n,round(f.area),tuple(round(v) for v in f.bounds))
 data=dict(origin=[lon,lat],grid='WGS84 / local AEQD, E N in metres',credit='© OpenStreetMap contributors · ODbL 1.0',relation=2308774,
        time=lake['osm3s']['timestamp_osm_base'],pavilion=dict(id=30086285,corners=compact(roof),angle=angle,width=hypot(*facade),length=hypot(*wall)),
        island=dict(id=4337963,outline=coords(isle,0),area=round(isle.area,2)),outer=coords(outers[0],.72),
        nested=[coords(f,.4) for f in outers[1:]],land=[coords(f,.26) for f in ins if f is not isle and f is not ruan],causeways=ways,marks=points)
 gaps,trimmed,outer=waterways(ways)
 # Exclude the island of the pavilion and the later island from land indices.
 data['pond']=gardens()
 data['gaps']=gaps
 data['facing']={str(j):trimmed[i] for j,i in enumerate([i for i,g in enumerate(ins)if g is not isle and g is not ruan]) if i in trimmed}
 data['front']=outer
 dump('lake.json',data)
 # Current-day second island for comparison only, explicitly excluded from the story.
 dump('modern.json',dict(credit=data['credit'],later=coords(ruan,0),id=4337964))
def terrain():
 with rio.open(raw/'dem.tif') as src:
  b=src.read(1)
  x0,x1,interval=-8200,5500,25
  y0,y1=-6900,6100
  X,Y=np.meshgrid(np.arange(x0,x1+1,interval),np.arange(y0,y1+1,interval))
  L,A=to_wgs.transform(X,Y)
  U,V=(~src.transform)*(L,A)
  H=map_coordinates(b,[V-.5,U-.5],order=1)
  level=np.median(H[(X>200)&(X<330)&(Y<0)&(Y>-300)])
  print('lake datum',level,'raw',H.min(),H.max(),H.shape)
  rel=np.maximum(0.,H-level)
  # Keep the hill profiles. Discard the modern high-rise fringe to the east.
  # Where hills meet the water, mesh banks/stonework define the first few metres.
  def fade(val):return np.clip(val,0,1)**2*(3-2*np.clip(val,0,1))
  city=fade((X-1070)/720.)*fade((Y+2350)/810.)
  east=fade((X-1720)/920.)
  rel=rel*(1-np.maximum(city,east))
  rel=np.where((X**2+Y**2)<400**2,0.,rel)
  rel=gaussian_filter(rel,.68)
  water=sh.contains_xy(outers[0].buffer(37),X,Y) & ~sh.contains_xy(ins[0].buffer(-24),X,Y)
  (water.astype(np.uint8)).tofile(out/"water.bin")
  meta=dict(credit='produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.',origin=[lon,lat],southwest=[x0,y0],cols=H.shape[1],rows=H.shape[0],step=interval,lake=float(level),unit=.1)
  dump('ridges.json',meta)
  np.rint(rel*10).astype('<u2').tofile(out/'ridges.bin')
def calibrate():
 # Sentinel-2 water index. It can check shoreline scale / overall alignment, not a roof or a stone pier.
 with rio.open(raw/'green.tif') as green,rio.open(raw/'nir.tif') as near,rio.open(raw/'visual.tif') as tci:
  G=green.read(1).astype(float)
  N=near.read(1).astype(float)
  U,V=np.meshgrid(np.arange(G.shape[1])+.5,np.arange(G.shape[0])+.5)
  X,Y=Transformer.from_crs(green.crs,tangent,always_xy=True).transform(*(green.transform*(U,V)))
  ndwi=(G-N)/(G+N+1.e-10)
  roi=(X**2+Y**2)<95**2
  area=np.mean((sh.contains_xy(isle,X,Y))[roi])
  print('Sentinel-2 TCI, B03, B08')
  ok=sh.contains_xy(isle,X,Y)
  for t in [-.1,-.05,0,.05,.1,.15,.2]:
   solid=(ndwi<t)&roi
   print('index <',round(t,3),'area',solid.sum()*100,'m2','centroid',round(X[solid].mean(),1),round(Y[solid].mean(),1),'Jaccard',round((solid&ok).sum()/(solid|ok).sum(),3))
  from matplotlib import pyplot as plt
  import matplotlib as mpl
  plt.ioff()
  mpl.rcParams.update({'font.family':'DejaVu Sans','font.size':10})
  fig,(a,b)=plt.subplots(1,2,figsize=(12.7,6.5),gridspec_kw={'width_ratios':[1.04,1]})
  rgb=tci.read().transpose(1,2,0)
  for h in (a,b):
   h.pcolormesh(X,Y,rgb,shading='nearest',rasterized=True)
   h.set_aspect('equal')
   h.set_xlabel('east / m');h.set_ylabel('north / m')
  a.plot(*outers[0].exterior.xy,lw=.65,c='#FFDE53')
  for f in ins:a.plot(*f.exterior.xy,lw=.72,c='#ffe79b')
  a.set_xlim(-2200,1900);a.set_ylim(-2270,1880)
  a.set_title('West Lake   /   mapped shorelines')
  b.contour(X,Y,ndwi,levels=[0],colors=['#74f5e8'],linewidths=1.4)
  b.plot(*isle.exterior.xy,lw=1.6,c='#ffda66',label='OSM island')
  b.plot(*roof.T,lw=1.4,c='w',label='present pavilion')
  b.plot([],[],c='#74f5e8',label='NDWI = 0')
  b.legend(loc='upper right',fontsize=8,framealpha=.78)
  b.set_xlim(-94,94);b.set_ylim(-94,94)
  b.set_title('Huxinting   /   10 m ground sample')
  fig.text(.065,.04,'Contains modified Copernicus Sentinel data 2024   •   S2A 51RTP  2024-03-03     /     © OpenStreetMap contributors • ODbL 1.0',fontsize=9)
  fig.tight_layout(rect=[0,.06,1,1])
  fig.savefig(root/'work'/'check-sat.png',dpi=104)
  plt.close(fig)
if __name__=='__main__':
 lake_out()
 terrain()
 calibrate()
