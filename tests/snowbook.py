"""Text, navigation and image placement in the printed travel companion.
python3 tests/snowbook.py work/book/Snowbook.pdf [../Afterword]
"""
import fitz,sys,re
from pathlib import Path
from PIL import Image
from urllib.parse import urlsplit

book=fitz.open(sys.argv[1])
assert book.page_count==28 and not book.is_encrypted
toc=book.get_toc(simple=False)
assert len(toc)==28
assert [q[2] for q in toc]==list(range(1,29))
assert [q[0]for q in toc]==[1]*16+[2]*7+[1]*5
assert toc[15][3].get('collapse') is True,toc[15]
targets={p.xref:j for j,p in enumerate(book,1)}
refer={2:[3,4,8,11,27],6:[25],15:[26],16:[17,24],25:[6],26:[15],27:[2,12]}
uris=[];edges=0
required={2:'湖中焉得更有此人',3:'带走进度',4:'逐件拼',5:'8,411',6:'3890',8:'OpenStreetMap',11:'Copernicus',12:'OpenStreetMap',
          16:'以下七页',18:'有限状态机',19:'试拼',20:'金环',21:'五十六齿',22:'暖意',23:'应无所住而生其心',
          24:'Blender',25:'提灯',26:'调焦',27:'ODbL'}
for i,p in enumerate(book,1):
 assert p.rect==fitz.Rect(0,0,504,708)
 text=''.join(p.get_text().split())
 assert text and not any(ch in text for ch in ['\ufffd','\0']),(i,'text')
 if i in required:assert required[i] in text,(i,required[i],text[:100])
 if i==27:assert 'Gemini 3.8 Flash TTS' in p.get_text()
 if i==3:assert '对白配音' in text
 if i<16:assert all(q not in text for q in ['状态机','系于相','守白','应无所住','金刚般若'])
 for r in p.get_text('blocks',flags=0):
  assert p.rect.contains(fitz.Rect(*r[:4])),(i,r)
 for img in p.get_image_info():
  region=fitz.Rect(img['bbox'])&p.rect
  if region.get_area()>25000:
   assert img['width']>500 and img['height']>225,(i,img)
 dest=[];boxes=[]
 for l in p.get_links():
  box=l['from']
  assert p.rect.contains(box)and box.get_area()>80,(i,box)
  assert not any(box.intersects(o)for o in boxes),(i,boxes,box)
  boxes.append(box)
  if l.get('uri'):
   assert i==27 and urlsplit(l['uri']).scheme in ('https','http')
   uris.append(l['uri']);continue
  t,a=book.xref_get_key(l['xref'],'Dest')
  m=re.match(r'\s*\[\s*(\d+)\s+0\s+R',a)
  assert t=='array' and m,a
  dest.append(targets[int(m[1])])
 expected=refer.get(i,[]).copy()
 if i not in [1,2,16,28]:expected.append(2)
 assert sorted(dest)==sorted(expected),(i,dest,expected)
 edges+=len(dest)
assert len(uris)==13
for xref in {font[0]for page in book for font in page.get_fonts()if 'Lake'in font[3]}:
 assert len(book.extract_font(xref)[-1])>200
if len(sys.argv)>2:
 source=Path(__file__).resolve().parents[1]/'docs/booklet.py'
 s=source.read_text()
 marks=re.findall(r"^plateMark\('(.+?)',([.\d]+),([.\d]+),.*$",s,re.M)
 assert len(marks)==9
 for name,pts in [('Mechanism',marks[:4]),('Exploded',marks[4:])]:
  f=Image.open(Path(sys.argv[2])/(name+'.png'))
  assert f.mode=='RGBA'and f.size==(1884,1560)
  for label,u,v in pts:
   assert f.getpixel((round(float(u)*f.width),round(float(v)*f.height)))[3]>128,label
print('SNOWBOOK VERIFIED',len(toc),'pages,',edges,'internal links,',len(uris),'references')
