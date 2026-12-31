"""Reproject the TCI and compute a small family of shoreline checks.
Run after research/fetch.py with the packages in research/requirements.txt.
Map geometry is distributed separately, in art/site, under ODbL.
"""
from pathlib import Path
import json
import contourpy
import numpy as np
import rasterio as rio
from rasterio.transform import from_bounds
from pyproj import Transformer
from shapely import Polygon,contains_xy

root=Path(__file__).resolve().parents[1]
src=root/'work/source'
out=root/'docs/plates'
out.mkdir(exist_ok=True,parents=True)
lake=json.loads((root/'art/site/lake.json').read_text())
framing=json.loads((root/'docs/framing.json').read_text())
lon,lat=lake['origin']
tangent=f'+proj=aeqd +ellps=WGS84 +units=m +lat_0={lat} +lon_0={lon}'
island=Polygon(lake['island']['outline'])
with rio.open(src/'green.tif') as green,rio.open(src/'nir.tif') as near,rio.open(src/'visual.tif') as scene:
    assert green.crs==scene.crs==near.crs
    assert green.shape==near.shape==scene.shape
    assert green.transform==near.transform==scene.transform
    assert green.res==(10,10) and scene.count==3 and scene.dtypes[0]=='uint8'
    transform=Transformer.from_crs(green.crs,tangent,always_xy=True)
    # The comparison grid is the centre of each *original* pixel. No
    # oversampled or filtered pixels enter the intersection counts.
    cols,rows=np.meshgrid(np.arange(scene.width)+.5,np.arange(scene.height)+.5)
    X,Y=transform.transform(*(green.transform*(cols,rows)))
    G=green.read(1).astype(float)
    N=near.read(1).astype(float)
    water=(G-N)/(G+N+1e-10)
    circle=np.hypot(X,Y)<95
    assert np.all((G+N)[circle]>0)
    good=contains_xy(island,X,Y)
    outer=np.nonzero(np.maximum(abs(X),abs(Y))<133)
    sl=np.s_[outer[0].min():outer[0].max()+1,outer[1].min():outer[1].max()+1]
    iso=contourpy.contour_generator(x=X[sl],y=Y[sl],z=water[sl])
    records=[]
    for level in (-.1,-.05,0,.05,.1):
        solid=(water<level)&circle
        a=int((good&solid).sum())
        b=int(((good|solid)&circle).sum())
        paths=[np.round(line,3).tolist()for line in iso.lines(level)]
        records.append(dict(level=level,intersection=a,union=b,contours=paths,solid=int(solid.sum())))
        print('NDWI',level,'I/U',a,b,'=',a/b,'polylines',len(paths))
    assert round(records[2]['intersection']/records[2]['union'],3)==.768
    # Preserve native samples. Additional display pixels represent the same
    # observation and never imply resolution finer than ten metres.
    source=scene.read()
    for name,spec in framing.items():
        x,y=spec['centre']
        d=spec['width']*.5
        size=1056 if name=='island' else 1254
        dest=np.zeros((3,size,size),dtype=np.uint8)
        target=from_bounds(x-d,y-d,x+d,y+d,size,size)
        # Invert the projection at *each* target pixel. Avoid approximating
        # curved scanlines near the boundaries of the native samples.
        back=Transformer.from_crs(tangent,scene.crs,always_xy=True)
        for y0 in range(0,size,32):
            y1=min(size,y0+32)
            dx,dy=np.meshgrid(np.arange(size)+.5,np.arange(y0,y1)+.5)
            cx,cy=~scene.transform*back.transform(*(target*(dx,dy)))
            assert np.all((cx>0)&(cx<scene.width)&(cy>0)&(cy<scene.height))
            dest[:,y0:y1,:]=source[:,np.floor(cy).astype(int),np.floor(cx).astype(int)]
        # Independently verify registration at regular points, avoiding
        # rare sub-centimetre differences at a source pixel boundary.
        I,J=np.meshgrid(np.arange(11,size,24),np.arange(9,size,23))
        uv=transform.transform(x-d+(I+.5)*2*d/size,y+d-(J+.5)*2*d/size,direction='INVERSE')
        c=(uv[0]-green.bounds.left)/10
        r=(green.bounds.top-uv[1])/10
        assert np.all((c>0)&(c<scene.width)&(r>0)&(r<scene.height))
        off=np.any(source[:,r.astype(int),c.astype(int)]!=dest[:,J,I],axis=0)
        if np.any(off):
            err=np.minimum(abs(c-np.rint(c)),abs(r-np.rint(r)))[off]
            assert err.max()<.001,err.max()
        print(name,len(I.flat),'samples',int(off.sum()),'at pixel edges')
        with rio.open(out/(name+'-sat.png'),'w',driver='PNG',height=size,width=size,count=3,dtype='uint8',zlevel=9) as f:
            f.write(dest)
details=dict(scene='S2A_51RTP_20240303_0_L2A',attribution='Contains modified Copernicus Sentinel data 2024',
             framing=framing,groundSampleDistance=10,domainRadius=95,records=records)
(out/'checkpoints.json').write_text(json.dumps(details,separators=(',',':'))+'\n')
