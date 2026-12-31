"""Fetch just the map features and raster windows used while making the model.
Optional. The game and Blender build read the processed files in art/site.
Local outputs stay under work/source. No credentials are required.
"""
from pathlib import Path
from urllib.parse import urlencode
import requests
import rasterio as rio
from rasterio.windows import Window
from pyproj import Transformer

base=Path(__file__).resolve().parents[1]/'work'/'source'
base.mkdir(parents=True,exist_ok=True)
def pull(key, url):
    path=base/key
    if not path.exists():
        r=requests.get(url,timeout=150,headers={'User-Agent':'HuxintingSnow/2.0 (educational landscape study)'})
        r.raise_for_status()
        path.write_bytes(r.content)
        print(key,path.stat().st_size)
queries={
  'pools.json':'[out:json][timeout:30];(nwr(30.2382,120.1381,30.2432,120.1429);nwr(30.24782,120.13892,30.24903,120.14022););out geom;',
  'xihu.json':'[out:json][timeout:34];(nwr[natural=water](30.2201,120.088,30.270,120.16);way[place=islet](30.22,120.10,30.275,120.16););out geom;',
  'marks.json':'[out:json][timeout:32];(nwr["name"~"保俶塔|雷峰塔|长桥$|斷橋|^断桥$|^白堤$|^蘇堤$|^苏堤$|苏堤春晓|^阮公墩$|^孤山$|^小瀛洲$|^三潭印月$|^平湖秋月$|湖心亭|望山桥|东浦桥|跨虹桥|锁澜桥|映波桥|压堤桥|锦带桥"](30.22,120.11,30.28,120.169););out geom;',
}
for key,q in queries.items():
    pull(key,'https://overpass-api.de/api/interpreter?'+urlencode({'data':q}))
name='Copernicus_DSM_COG_10_N30_00_E120_00_DEM'
pull('dem.tif','https://copernicus-dem-30m.s3.amazonaws.com/'+name+'/'+name+'.tif')
s2='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/51/R/TP/2024/3/S2A_51RTP_20240303_0_L2A/'
with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',GDAL_HTTP_TIMEOUT='50'):
    for key,layer in (('visual','TCI'),('green','B03'),('nir','B08')):
        dst=base/(key+'.tif')
        if dst.is_file():continue
        with rio.open('/vsicurl/'+s2+layer+'.tif') as src:
            x,y=Transformer.from_crs('EPSG:4326',src.crs,always_xy=True).transform(120.1397171,30.2485652)
            row,col=src.index(x,y)
            win=Window(col-380,row-290,650,555)
            profile=dict(src.profile,width=win.width,height=win.height,transform=src.window_transform(win))
            with rio.open(dst,'w',**profile) as f:f.write(src.read(window=win))
