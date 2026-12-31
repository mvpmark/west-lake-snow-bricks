"""OFL Iansui. Engraving outlines in one em, plus the poem's tiny web subset."""
from pathlib import Path
from fontTools.subset import Options, Subsetter, load_font, save_font
from fontTools.pens.basePen import BasePen
import json
root=Path(__file__).resolve().parents[1]
opt=Options()
opt.flavor='woff2'
opt.hinting=False
face=load_font(str(root/'work'/'Iansui.ttf'),opt)
glyphs=face.getGlyphSet()
cmap=face.getBestCmap()
em=face['head'].unitsPerEm
class Outline(BasePen):
 def __init__(self):
  super().__init__(glyphs)
  self.lines=[]
 def _moveTo(self,p):
  self.lines.append([p])
 def _lineTo(self,p):
  self.lines[-1].append(p)
 def _qCurveToOne(self,b,c):
  a=self.lines[-1][-1]
  for j in range(1,6):
   t=j/5
   self._lineTo(tuple(x*(1-t)**2+2*y*t*(1-t)+z*t*t for x,y,z in zip(a,b,c)))
 def _curveToOne(self,b,c,d):
  a=self.lines[-1][-1]
  for j in range(1,7):
   t=j/6
   self._lineTo(tuple(x*(1-t)**3+3*y*t*(1-t)**2+3*z*t*t*(1-t)+w*t**3 for x,y,z,w in zip(a,b,c,d)))
 @property
 def result(self):
  xs,ys=zip(*(p for line in self.lines for p in line))
  cx,cy=(min(xs)+max(xs))*.5,(min(ys)+max(ys))*.5
  return [[[round((x-cx)/em,5),round((y-cy)/em,5)]for (x,y) in line]for line in self.lines]
ink={}
for c in '痕點芥粒':
 p=Outline()
 glyphs[cmap[ord(c)]].draw(p)
 ink[c]=p.result
(root/'art/orbit-ink.json').write_text(json.dumps(ink,ensure_ascii=False,separators=(',',':'))+'\n')
content='惟長堤一痕湖心亭一點與余舟一芥舟中人兩三粒而已，、。張岱雪明印水空有不二'
assert all(ord(c) in cmap for c in content)
sub=Subsetter(options=opt);sub.populate(text=content);sub.subset(face)
save_font(face,str(root/'static/end/poem.woff2'),opt)
