"""Extract and register the modern-day satellite view for the last shot.
The left/right shoulders of the frame dissolve for displays beyond 2.6:1.
Read only the requisite window of the 10 m Sentinel-2 L2A visible product.
"""
from pathlib import Path
import json
import numpy as np
import rasterio as rio
from rasterio.windows import Window
from rasterio.warp import reproject
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
from pyproj import Transformer
root=Path(__file__).resolve().parents[1]
site=json.loads((root/'art/site/lake.json').read_text())
lon,lat=site['origin']
src=root/'work'/'source'
src.mkdir(exist_ok=True,parents=True)
scene='S2A_51RTP_20240303_0_L2A'
url='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/51/R/TP/2024/3/'+scene+'/TCI.tif'
tangent=f'+proj=aeqd +ellps=WGS84 +units=m +lat_0={lat} +lon_0={lon}'
centre=[-90,-230]
n=1300
path=src/'orbit.tif'
if not path.is_file():
    with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',GDAL_HTTP_TIMEOUT='52',GDAL_HTTP_MAX_RETRY='1'):
        with rio.open('/vsicurl/'+url) as sat:
            row,col=sat.index(*Transformer.from_crs(tangent,sat.crs,always_xy=True).transform(*centre))
            print('reading',row,col,sat.width,sat.height,flush=True)
            win=Window(col-695,row-695,1390,1390)
            profile=dict(sat.profile,width=win.width,height=win.height,transform=sat.window_transform(win))
            window=sat.read(window=win)
            with rio.open(path,'w',**profile) as f:f.write(window)
with rio.open(path) as sat:
    assert sat.count==3 and sat.res==(10,10) and sat.crs.to_epsg()==32651
    x,y=centre
    d=n*5
    target=from_bounds(x-d,y-d,x+d,y+d,n,n)
    data=np.empty((3,n,n),'uint8')
    reproject(source=sat.read(),destination=data,src_crs=sat.crs,src_transform=sat.transform,dst_crs=tangent,
              dst_transform=target,resampling=Resampling.bilinear,ERROR_THRESHOLD=0)
    assert not np.any(data.sum(axis=0)==0)
    with rio.open(src/'register.png','w',driver='PNG',height=n,width=n,count=3,dtype='uint8') as f:f.write(data)
    print(data.shape,data.mean(),data.min(),data.max())
# North-up in local WGS84 metres. The ground is a single calibrated layer.
# Runtime re-projects it via the overhead camera. The waypoints and shoreline
# stay in local metres, not preplaced in screen coordinates.
from shapely.geometry import LineString
from shapely import unary_union, line_merge
import subprocess
dest=root/'static'/'end'
dest.mkdir(exist_ok=True,parents=True)
subprocess.run(['convert',str(src/'register.png'),'-define','webp:method=6',
                '-quality','91',str(dest/'orbit.webp')],check=True)
lines=[]
names={'苏堤','跨虹桥','压堤桥','望山桥','锁澜桥','映波桥','东浦桥'}
for name,coords,_ in site['causeways'].values():
    if name in names:lines.append(LineString(coords))
cause=line_merge(unary_union(lines))
assert cause.geom_type=='LineString' and 2560<cause.length<3100
if cause.coords[0][1]<0:cause=cause.reverse()
def simplify(coords,mm):
    return [[round(x,2),round(y,2)] for x,y in LineString(coords).simplify(mm).coords]
outlines=[simplify(p,9.5) for p in [site['outer']]+site['nested'] if LineString(p).length>135]
marks={
    'scene':scene,'credit':'Contains modified Copernicus Sentinel data 2024',
    'map':'© OpenStreetMap contributors · ODbL 1.0',
    'origin':[lon,lat],'bearing':site['pavilion']['angle'],
    'projection':'AEQD','centre':centre,'width':n*10,'sample':10,
    'ridge':simplify(list(cause.coords),1.6),'outlines':outlines,
}
def samples(g):
    # Cross-check the plane used by the end scene against the surveyed data.
    inv=Transformer.from_crs(tangent,g.crs,always_xy=True)
    xy=np.asarray([[0,0], *site['marks'].values(),*(m['centre'] for m in site['gaps'].values())])
    u,v=~g.transform*inv.transform(xy[:,0],xy[:,1])
    gx,gy=~target*(xy[:,0],xy[:,1])
    assert np.all(np.abs(np.r_[gx,gy]-n/2)<n/2)
    frame=g.read().astype(float)
    X,Y=target*(gx.astype(int)+.5,gy.astype(int)+.5)
    pairs=~g.transform*inv.transform(X,Y)
    from scipy.ndimage import map_coordinates
    direct=np.array([map_coordinates(r,[pairs[1]-.5,pairs[0]-.5],order=1)for r in frame])
    errors=np.abs(direct-data[:,gy.astype(int),gx.astype(int)])
    print(len(u),'control samples, mean',errors.mean(),'max',errors.max())
    assert errors.max()<=3
with rio.open(path) as sat:samples(sat)
(root/'art/site/orbit.json').write_text(json.dumps(marks,ensure_ascii=False,separators=(',',':'))+'\n')
print('causeway',round(cause.length,3),'m',len(marks['ridge']),'points')
