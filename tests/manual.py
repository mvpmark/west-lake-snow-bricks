"""Check the finished, navigable digital building book with PyMuPDF."""
from pathlib import Path
import json,re,sys
import fitz
from collections import Counter
src=Path(__file__).resolve().parents[1]
folder=src/'work/manual'
guide=json.loads((src/'work/diagrams/layers.json').read_text())
file=Path(sys.argv[1])if len(sys.argv)>1 else folder/'Brickbook.pdf'
book=fitz.open(file)
assert len(book)==60
toc=book.get_toc()
assert [t[2] for t in toc]==list(range(1,61))
lookup={page.xref:i+1 for i,page in enumerate(book)}
tabs=[]
i=2
for kit in guide:
 tabs.append(i);i+=1+len(kit['steps'])
assert tabs==[2,15,29,39,46,53]
def connections(page):
 out=[]
 for link in page.get_links():
  assert not any(k in link for k in ('uri','file','launch'))
  t,dest=book.xref_get_key(link['xref'],'Dest')
  assert t=='array'
  x=re.match(r'\s*\[\s*(\d+)\s+0\s+R',dest)
  assert x,dest
  out.append(lookup[int(x[1])])
 return out
assert set(connections(book[0]))=={*tabs,60}
assert set(connections(book[59]))==set(range(1,60))
seen=0;figures=0
for i,kit in enumerate(guide):
 head=tabs[i];steps=list(range(head+1,head+1+len(kit['steps'])))
 assert len(book[head-1].get_images())==1
 assert toc[head-1][0]==1 and kit['name']in toc[head-1][1]
 assert set(connections(book[head-1]))>={*tabs,*steps,1,60}
 for j,item in enumerate(kit['steps']):
  page=book[steps[j]-1]
  label=item['label']
  text=page.get_text()
  assert '引线所指' in text and '已装' in text and '近看' in text
  assert kit['name'] in text and label in text,(steps[j],text[:75])
  assert toc[steps[j]-1][0]==2 and label in toc[steps[j]-1][1]
  pointers=Counter(int(t)for t in re.findall(r'#(\d{4})',text))
  assert pointers==Counter([item['mark']['id']]+[r['id']for r in item['show']])
  n=len(page.get_images())
  assert n==2+len(item['show']),(page.number+1,n)
  connected=connections(page)
  assert set(connected)>={*tabs,1,60,*steps},(steps[j],connected)
  assert connected[-2:]==[steps[j]-1,steps[j]+1],(steps[j],connected)
  seen+=item['n'];figures+=n
assert seen==8411 and figures==239
print('Book verified',len(book),'pages,',sum(len(p.get_links())for p in book),'internal links,',figures,'model diagrams,',seen,'placements.')
if '--proofs' in sys.argv:
 for page in book:
  image=page.get_pixmap(matrix=fitz.Matrix(1.4,1.4),alpha=False)
  image.save(folder/('proof-%02d.jpg'%(page.number+1)),jpg_quality=90)
