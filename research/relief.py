"""Down-sample the independent OSM, DSM and spectral layers for the brick table.
Run from the root after research/site.py and docs/survey.py. No network access.
The layout has the same 4,180 m footprint as the comparison plate.
"""
from pathlib import Path
import json
import numpy as np
import rasterio as rio
from pyproj import Transformer
import shapely as sh
from scipy.ndimage import map_coordinates, distance_transform_edt

root=Path(__file__).resolve().parents[1]
dst=root/'art/site'
raw=root/'work/source'
def read(path):
    return json.loads(path.read_text())
lake=read(dst/'lake.json')
meta=read(dst/'ridges.json')
frame=read(root/'docs/framing.json')['lake']
L=152
pitch=frame['width']/L
assert meta['origin']==lake['origin'] and pitch==27.5
x0,y0=frame['centre']
grid=(np.arange(L)+.5-L*.5)*pitch
X,Y=np.meshgrid(grid+x0,grid+y0)
# East first. Row zero is the southernmost row.
V,U=[(c-o)/meta['step'] for c,o in zip((Y,X),meta['southwest'][::-1])]
dem=np.fromfile(dst/'ridges.bin','<u2').reshape(meta['rows'],meta['cols'])
# This is already the model surface relative to the water, with city heights
# attenuated and the two mainland cliffs smoothed. No absolute altitudes.
dm=map_coordinates(dem,[V,U],order=1,mode='nearest')
# The map already excludes the later Ruan Gong islet. Restore the pavilion
# island exactly once. Use five sub-samples in each axis before discretising.
land=[sh.Polygon(lake['facing'].get(str(i),p),lake['nested'] if i==1 else [])
      for i,p in enumerate(lake['land'])]
isle=sh.Polygon(lake['island']['outline'])
wet=sh.Polygon(lake['front']).difference(sh.union_all([isle,*land]))
sh.prepare(wet)
steps=pitch*(np.arange(-2,3)/5)
coverage=sum(sh.contains_xy(wet,X+a,Y+b).astype('u1')for a in steps for b in steps)
cells=(coverage<=12).astype('u1')
cells[sh.contains_xy(land[0],X,Y)]=2
cells[sh.contains_xy(land[1],X,Y)]=3
cells[sh.contains_xy(isle,X,Y)]=4
# Use continuous vectors for the narrow causeways. Rounded blocks are
# intentionally no narrower than one pitch. Bridges are separately modelled.
roads=[sh.LineString(p) for name,p,bridge in lake['causeways'].values()]
banks=sh.union_all(roads).buffer(pitch*.561,quad_segs=5)
cells[sh.contains_xy(banks,X,Y)]=5
points=[]
def cell(x,y):
    return int(np.floor((x-x0)/pitch+L/2)),int(np.floor((y-y0)/pitch+L/2))
def point(name,xy,kind,angle=0):
    x,y=xy
    i,j=cell(x,y)
    assert 0<=i<L and 0<=j<L
    points.append(dict(name=name,x=x,y=y,i=i,j=j,kind=kind,angle=round(float(angle),6)))
point('湖心亭',[0,0],'亭',lake['pavilion']['angle'])
point('孤山',lake['marks']['孤山'],'梅')
point('保俶塔',lake['marks']['保俶塔'],'塔')
point('雷峰塔',lake['marks']['雷峰塔'],'塔心')
point('小瀛洲',[83,-827],'岛')
pillars=list(lake['pond']['stones'].values())
point('三潭',np.round(np.mean(pillars,axis=0),2).tolist(),'潭')
for name in '断桥 锦带桥 跨虹桥 东浦桥 压堤桥 望山桥 锁澜桥 映波桥'.split():
    a,b=next(line for mark,line,yes in lake['causeways'].values()if yes and mark==name)
    x,y=lake['gaps'][name]['centre']
    i,j=cell(x,y)
    cells[j,i]=6
    point(name,[x,y],'白堤' if name in ('断桥','锦带桥') else '苏堤',np.arctan2(b[1]-a[1],b[0]-a[0]))
dm[(cells==0)|(cells>=3)]=0
# Green/NIR contrast modulates the blue-green palette. It is not a botanical
# classification. Never use satellite colour to insert present-day structures.
lon,lat=lake['origin']
tangent=f'+proj=aeqd +ellps=WGS84 +units=m +lat_0={lat} +lon_0={lon}'
with rio.open(raw/'green.tif') as green,rio.open(raw/'nir.tif') as nir:
    assert green.transform==nir.transform and green.crs==nir.crs and green.res==(10,10)
    transform=Transformer.from_crs(tangent,green.crs,always_xy=True)
    G=green.read(1).astype(float)
    N=nir.read(1).astype(float)
    tone=(N-G)/(N+G+1e-9)
    def sample(x,y):
        u,v=~green.transform*transform.transform(x,y)
        assert u.min()>0 and u.max()<green.width and v.min()>0 and v.max()<green.height
        return map_coordinates(tone,[v-.5,u-.5],order=1)
    contrast=np.mean([sample(X+a,Y+b)for a in (-9,0,9)for b in (-9,0,9)],axis=0)
# Independent aesthetic water tones follow distance to shore, not bathymetry.
d=distance_transform_edt(cells==0)
shade=np.where(cells==0,np.minimum(1,d/13),np.clip((contrast-.1)*1.4,0,1))
raster=np.zeros((L,L,4),dtype='u1')
raster[:,:,0]=dm&255
raster[:,:,1]=dm>>8
raster[:,:,2]=cells
raster[:,:,3]=np.rint(shade*255).astype('u1')
raster.tofile(dst/'relief.bin')
piers=[sh.LineString(path).simplify(5.7) for path in lake['pond']['piers'].values()]
rails=[np.round(line.coords,2).tolist() for line in piers if line.length>3]
info=dict(rails=rails,size=L,centre=frame['centre'],pitch=pitch,origin=lake['origin'],points=points,stones=pillars,
          vector=lake['credit'],surface=meta['credit'],tint='Contains modified Copernicus Sentinel data 2024',
          date='2024-03-03',scene='S2A_51RTP_20240303_0_L2A',
          meaning='South to north, west to east. uint16 LE in dm above model lake; uint8 class; uint8 palette weight.',
          kinds=['水面','雪岸','孤山','小瀛洲','湖心岛','长堤','桥'])
(dst/'relief.json').write_text(json.dumps(info,ensure_ascii=False,indent=1)+'\n')
assert cells[cell(0,0)[::-1]]==4
assert cells[cell(-275,25)[::-1]]==0
assert (cells==6).sum()==8 and len(points)==14
for i,name in enumerate(info['kinds']):
    mask=cells==i
    print(name,int(mask.sum()),'height dm',int(dm[mask].max()),'tone',np.percentile(shade[mask],[0,25,50,75,100]).round(3))
print('markers',[(p['name'],int(cells[p['j'],p['i']]),int(dm[p['j'],p['i']])) for p in points])
