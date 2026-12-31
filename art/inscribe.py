"""Flatten Iansui's Traditional Chinese contours into closed paths in em units.
Run with ordinary Python (fontTools, shapely>=2.1), outside Blender.
"""
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
import json,sys
import shapely as sh
import numpy as np
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
dial='--dial' in sys.argv
font=TTFont(ROOT/'work'/('brush.ttf' if dial else 'Iansui.ttf'))
names=font.getBestCmap()
glyphs=font.getGlyphSet()
em=font['head'].unitsPerEm
class Pen(BasePen):
 def __init__(self):
  super().__init__(glyphs)
  self.parts=[]
 def _moveTo(self,p):
  self.parts.append([np.asarray(p)])
 def _lineTo(self,p):
  self.parts[-1].append(np.asarray(p))
 def _closePath(self): pass
 def _qCurveToOne(self,q,p):
  a=self.parts[-1][-1]
  q,p=np.asarray(q),np.asarray(p)
  n=max(1,min(7,int(1.3+np.sqrt(np.linalg.norm(p+a-2*q))*.26)))
  for t in [i/n for i in range(1,n+1)]:
   self._lineTo((1-t)**2*a+2*t*(1-t)*q+t*t*p)
 def _curveToOne(self,q,s,p):
  a=self.parts[-1][-1]
  for t in [i/5 for i in range(1,6)]:
   self._lineTo((1-t)**3*a+3*t*(1-t)**2*np.array(q)+3*t*t*(1-t)*np.array(s)+t**3*np.array(p))
data={}
characters='清喜閣如月當空偶似微雲點河漢在人為目且將秋水剪瞳神映波橋鎖瀾望山壓堤東浦跨虹錦帶斷'
if dial:characters='照见应缘系于相守白一念眼前动作手上拨机芯'
for ch in characters:
 pen=Pen()
 glyphs[names[ord(ch)]].draw(pen)
 shape=sh.Polygon()
 for ring in pen.parts:
  if len(ring)>2:
   poly=sh.Polygon(ring).buffer(0)
   shape=shape.symmetric_difference(poly)
 shape=shape.simplify(em*.00265)
 x,y,u,v=shape.bounds
 triangles=[]
 for pl in sh.get_parts(shape):
  if pl.geom_type!='Polygon':continue
  for tri in sh.get_parts(sh.constrained_delaunay_triangles(pl)):
   points=[(round((a-(x+u)/2)/em,4),round((b-(y+v)/2)/em,4)) for a,b in list(tri.exterior.coords)[:3]]
   if not tri.exterior.is_ccw:points.reverse()
   triangles.append(points)
 data[ch]=triangles
print(sum(map(len,data.values())),'triangles')
(ROOT/'art'/('dial-ink.json' if dial else 'inscriptions.json')).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
