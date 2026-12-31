"""六套数字积木的逐层图解。先运行 node docs/diagrams.mjs。
Generate a PDF with 52 linked plates, from the digital assembly, without
network links, analytics, embedded scripting or external resources.
"""
from pathlib import Path
import os,json,csv,math,hashlib,subprocess
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics as types
from reportlab.pdfbase.ttfonts import TTFont as ReportFont
from reportlab.lib.utils import ImageReader
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib.instancer import instantiateVariableFont
from collections import Counter
R=Path(__file__).resolve().parents[1]
W,H=720,504
src=Path(os.environ.get('DIAGRAM_DIR',R/'work/diagrams'))
out=Path(os.environ.get('GUIDE_DIR',R/'work/manual'))
out.mkdir(parents=True,exist_ok=True)
base=R.parent/'HuxinV3' if (R.parent/'HuxinV3/Gallery').is_dir() else R.parent
album=Path(os.environ.get('BOOK_GALLERY',base/'Gallery'))
proof=os.environ.get('PROOF')=='1'
plates=json.loads((src/'layers.json').read_text())
shots=['Skiff','Court','Carpet','Branch','Chime','Bough']
colors=['#006763','#b43c28','#924714','#a93c4a','#996016','#2b6553']
warm=['#9be2d2','#ffbaa1','#ffcc88','#ffbdcd','#ffdc8b','#a1ddb2']
keys='舟亭席梅铎松'
units='壹贰叁肆伍陆'
chapter=[
 '握住船尾的长橹，把船腹翻到眼前。船底的拼缝，水面上看不到。',
 '把上下两重屋顶展开。目光从檐下的一枚铎起，沿斗拱一直看到脊吻。',
 '从铺地的毡子拼到第三只盏。两人对坐，靠外的那一席留给谁？',
 '一片梅瓣有多大？挑一朵近看，花托周围还藏着五颗细小的金蕊。',
 '第二十件扣上，铃响。试着从檐下向上看，认一认刚才拼过的每一圈。',
 '转动一圈，找出哪些雪片落在叶板上，哪些雪停在树枝上。'
]
observations=[
 [
  '先认 0001 号。它和 0003 号都是两格宽、八格长，旁边还要接短板。',
  '翻到船底，沿中线看看左右的斜面。十六块斜砖和十六块舷底砖相对。',
  '这一层从 0223 号开始。铺板先入舱，下一层再回来装两侧的舷条。',
  '在拼搭台换一种船漆。舷条随之变色，方胜纹和金钉仍留在原处。',
  '侧面看，细条贴着船沿。换到上方，能看清长条上凸起的小圆钉。',
  '把船头转向自己，沿着盘好的缆绳往外看，两侧各有一只护舷。',
  '先找 0296 号的长杆，再顺着它看向橹叶。舷边的轴座只有一格见方。',
  '从炉口上面看。七粒炭火聚在一起，外面围着一圈红铜。',
  '把 0442 号转向自己，看圆筒上的眉眼。黑色六合帽是 0444 号。',
  '笠顶、笠圈、笠檐可以分别查看。再转到背面，看看十九片蓑衣。',
  '从挑灯架向下认，先是灯芯，灯笼下方还垂着一枚小穗。',
  '绕到另一边，数数二十片舷雪。这时也可以换一种船漆，存一张图。'
 ],
 [
  '台阶这一面是正面。到第十层挂匾联时，可以循着石阶找到正中。',
  '看每根柱子的下端。十二块两格见方的平板，正好对上十二处柱脚。',
  '在十八扇菱格窗芯里先挑一扇，转到侧面看窗格和边框的厚度。',
  '从 3890 号起认。短板向外挑出，朱、金、青三色一层托着一层。',
  '从上往下看，宽檐围成一圈。中间留下的位置，稍后安放阁身。',
  '沿屋檐找 0744 号。圆形瓦当在檐口排成行，转到侧面看它们怎样起翘。',
  '这一层都是光面砖。转到下檐上方，能看见小阁和大檐之间的空隙。',
  '把上下两层飞檐放在同一视线里。上檐收窄了，四个角仍向外伸。',
  '找 3492 号鸱尾。转到最高处的正脊一端，再去另一端看它的同伴。',
  '顺着台阶抬头读匾。字与底板可以分开查，题字是全亭的最后一个编号。',
  '按灯芯来数。十一枚灯芯，配十一枚灯穗，分别藏在大小圆件之间。',
  '上下两圈共八只。每只二十件，另有一套「檐角铎」可以单独细拼。',
  '把模型展开，看看雪沿哪两层屋面分开。斜板同名，长短和倾角各异。'
 ],
 [
  '俯看四边，再转到角上看回纹。一百二十块小砖连成花边。',
  '认出三张小案和三处坐垫。数一数果盘上细小的干果。',
  '这一炉也有七粒炭火。和舟上的小炉比比，底下多出哪种配件？',
  '找出壶钮和提梁顶端的横柄。转到侧边，能望见提梁下的空隙。',
  '把它同前一把铜壶并看。烧水的留在火上，盛酒的放在旁边。',
  '先看 0249 号的笑脸。面向来人，金陵客已经开口相邀。',
  '在 0286 号圆筒上找胡须。顺着衣领往下，有九片外氅围在身边。',
  '两枚圆髻分列头顶。换到背面，看看额发、发髻和脸怎样相接。',
  '三只盏同名，位置不同。把模型转向空着的那一边，正好坐下一人。'
 ],
 [
  '从枝根看向梢头。留意细枝第一次分开的地方，花都开在末端。',
  '四颗花苞仍合着。下一层只有八枚花，找出哪四处没有开花。',
  '用「单件」看 0026 号。一朵有五瓣，转过来还能看见背面的连接处。',
  '从 0027 号金托的孔里望下去。外圈的五粒花蕊要等到下一层才出现。',
  '找 0028 号起的五粒。每朵五蕊，八朵一共四十粒。',
  '三点雪落在花上，两段雪留在枝头。拉近些，看看雪点和花蕊的大小。'
 ],
 [
  '先辨上下。细杆朝着屋檐，下面留一段接钟壳。',
  '这一层只有一件。用「单件」把它翻过来，看看下沿的开口。',
  '把 0005 号到 0008 号依次调出来，看四道金圈的直径有什么差别。',
  '在「逐件拼」里放好一颗，转台就把下一处转到面前。相邻两钉差八分之一圈。',
  '杆件连着小圆锤。把视角放低，才能看见留在铃口里面的那一截。',
  '先是 0019 号风板，再点上 0020 号朱红圆件。开声音，听最后一下。'
 ],
 [
  '六块斜砖围住根部。向上数，九个套筒接成一根主干。',
  '从任一枝梢往回看。粗细不同的分叉，都收在同一个层名下。',
  '这一层的圆形转接件最多。沿一根枝干找，先看末端，再看中段。',
  '俯看三百零一片叶板的疏密。下一层盖雪，有些绿色还会露在外面。',
  '比较两层件数。叶板比顶雪多四十三片，留出松针之间的空隙。',
  '把视线放低。叶板下方还有细雪，沿着枝杈向树干收拢。'
 ]
]
# Audit the printed specimens and counters against the independent export.
inventory=list(csv.DictReader((R/'work/Pieces.csv').open(encoding='utf-8-sig')))
cursor=2
for i,d in enumerate(plates):
 d['pg']=cursor
 cursor+=1
 assert len(d['steps'])==len(observations[i])
 for j,row in enumerate(d['steps']):
  row['pg']=cursor
  cursor+=1
  g=[p for p in inventory if p['套组']==d['name'] and p['层']==str(j+1)]
  assert len(g)==row['n'] and all(p['层名']==row['label'] for p in g)
  assert any(int(p['套内编号'])==row['mark']['id'] and p['零件']==row['mark']['label'] for p in g)
  count=Counter(p['零件'] for p in g)
  assert len(count)==row['kinds']
  for a in row['show']:
   assert count[a['name']]==a['n']
   assert any(int(p['套内编号'])==a['id'] and a['name']==p['零件'] for p in g)
assert cursor==60 and sum(x['n']for x in plates)==len(inventory)==8411

# The two OFL fonts also used in the game. Keep the text selectable.
chars=Path(__file__).read_text()+json.dumps(plates,ensure_ascii=False)+''.join(chr(i)for i in range(32,127))
glyphs=''.join(sorted({ch for ch in chars if ord(ch)>31}))
fonts={}
def font(key,file,weight=None):
 cache=out/(key+hashlib.sha1(glyphs.encode()).hexdigest()[:9]+'.ttf')
 if not cache.exists():
  f=TTFont(R/'work'/(file+'.ttf'))
  sub=subset.Subsetter();sub.populate(text=glyphs);sub.subset(f)
  if weight is not None:f=instantiateVariableFont(f,{'wght':weight},inplace=True)
  for i in [1,4,6,16]:f['name'].setName('WestLake'+key,i,3,1,0x409)
  f.save(cache)
 fonts[key]=TTFont(cache).getBestCmap()
 types.registerFont(ReportFont(key,str(cache)))
font('Brush','brush')
font('Song','NotoSerifSC',525)
font('Title','NotoSerifSC',725)
roman='Helvetica'
bold='Helvetica-Bold'
mono='Courier-Bold'
navy='#0a2131';deep='#081b28';white='#fffdf7';cotton='#f7f4ec';paper='#f8f6f0';slate='#466170'
mist='#cedfe4';snow='#edf4f4';amber='#ebc486';clay='#bd3e2a';lines='#ccd5d5';smoke='#b7cdd8';black='#142932'
pdf=Canvas(str(out/('Proof.pdf' if proof else 'Brickbook.pdf')),pagesize=(W,H),pageCompression=1,invariant=1)
pdf.setTitle('积木西湖  ·  逐层拼搭册')
pdf.setSubject('《湖心亭看雪》第三卷  /  六套数字积木  /  五十二层')
pdf.setAuthor('积木西湖  /  第三卷')
missing=set()
page=0
bounds=[]
def start(n,key,desc,bg=paper,level=0):
 global page,bounds
 page+=1
 assert page==n
 pdf.bookmarkPage(key)
 pdf.addOutlineEntry(desc,key,level=level,closed=(level==0 and key!='cover'))
 rect(0,0,W,H,bg)
 bounds=[]
def end():
 pdf.showPage()
def rect(x,y,w,h,color,r=0,edge=None,stroke=.5):
 if color:pdf.setFillColor(HexColor(color))
 if edge:pdf.setStrokeColor(HexColor(edge));pdf.setLineWidth(stroke)
 pdf.roundRect(x,H-y-h,w,h,r,stroke=bool(edge),fill=bool(color))
def line(x,y,a,b,color=lines,width=.5):
 pdf.setLineWidth(width);pdf.setStrokeColor(HexColor(color));pdf.line(x,H-y,a,H-b)
def dot(x,y,r,col,edge=None,pen=.65):
 if col:pdf.setFillColor(HexColor(col))
 if edge:pdf.setStrokeColor(HexColor(edge));pdf.setLineWidth(pen)
 pdf.circle(x,H-y,r,stroke=bool(edge),fill=bool(col))
def stud(x,y,r,base,shadow,rim):
 dot(x,y+r*.19,r,shadow)
 dot(x,y,r,base,rim,r*.045)
 pdf.setStrokeColor(HexColor(rim));pdf.setLineWidth(r*.082)
 pdf.arc(x-r*.88,H-y-r*.88,x+r*.88,H-y+r*.88,41,110)
def measure(s,size,ft='Song',space=0):
 return types.stringWidth(s,ft,size)+max(0,len(s)-1)*space
def put(x,y,s,size=12,col=black,ft='Song',align='l',space=0,maxw=None):
 s=str(s)
 if ft in fonts:
  for t in s:
   if ord(t)>126 and ord(t) not in fonts[ft]:missing.add((ft,t))
 else:assert all(ord(t)<256 for t in s),(ft,s)
 span=measure(s,size,ft,space)
 if maxw and span>maxw+.07:raise ValueError((page,s,span,maxw))
 x-=span*(1 if align=='r' else .5 if align=='c' else 0)
 assert x>=-.1 and x+span<=W+.1 and 0<y<H,(page,s,x,x+span,y)
 pdf.setFillColor(HexColor(col))
 obj=pdf.beginText(x,H-y);obj.setFont(ft,size)
 if space:obj.setCharSpace(space)
 obj.textOut(s)
 if space:obj.setCharSpace(0)
 pdf.drawText(obj)
 return x+span
def flow(x,y,s,w,n=10.9,leading=17,ink=black,maxlines=3):
 # Break on a glyph boundary, with no hanging punctuation or split numbers.
 import re
 groups=re.findall(r'[0-9]{2,}|[a-zA-Z]+|.',s)
 rows=[];cur=''
 for t in groups:
  if measure(cur+t,n)>w and cur:
   if t in '，、…》。！？）」「':
    rows.append(cur[:-1]);cur=cur[-1:]
   elif cur[-1]in '「《（':
    rows.append(cur[:-1]);cur=cur[-1:]
   else:rows.append(cur);cur=''
  cur+=t
 if cur:rows.append(cur)
 assert len(rows)<=maxlines,(page,rows)
 for i,a in enumerate(rows):put(x,y+i*leading,a,n,ink,maxw=w+.5)
 return len(rows)
def jump(key,x,y,w,h):
 assert x>=0 and y>=0 and x+w<=W and y+h<=H,(page,key,x,y,w,h)
 for X,Y,B,L,k in bounds:
  if min(x+w,B)-max(x,X)>.91 and min(y+h,L)-max(y,Y)>.91:raise ValueError(('overlap',page,key,k))
 bounds.append((x,y,x+w,y+h,key))
 pdf.linkRect('',key,(x,H-y-h,x+w,H-y),relative=0,thickness=0)
def plate(f,x,y,w,h,*,crop=False):
 if proof and (not f.exists() or os.environ.get('CHECK_LAYOUT') or (os.environ.get('PROOF_PAGES') and str(page) not in os.environ['PROOF_PAGES'].split(','))):
  rect(x,y,w,h,mist)
  put(x+w/2,y+h/2,f.stem,8,slate,mono,'c')
  return
 assert f.exists(),f
 if f.parent==album or 'look-Table' in f.name:
  small=out/(f.stem+'.jpg')
  if not small.exists() or f.stat().st_mtime>small.stat().st_mtime:
   subprocess.run(['convert','-limit','thread','1',str(f),'-strip','-sampling-factor','4:4:4','-quality','94',str(small)],check=True)
  f=small
 a,b=ImageReader(str(f)).getSize()
 z=(max if crop else min)(w/a,h/b)
 pdf.saveState()
 if crop:
  p=pdf.beginPath();p.rect(x,H-y-h,w,h);pdf.clipPath(p,stroke=0,fill=0)
 pdf.drawImage(str(f),x+(w-a*z)*.5,H-y-h+(h-b*z)*.5,width=a*z,height=b*z,mask='auto')
 pdf.restoreState()
def gallery(i):
 code=shots[i]
 f=album/(code+'.png')
 if not f.exists()and proof:f=R/'work'/('look-Table%03d.png'%plates[i]['frame'])
 return f
def stamp(x,y,s,w=20):
 pdf.saveState();pdf.translate(x,H-y);pdf.rotate(-3)
 pdf.setFillColor(HexColor('#c84028'));pdf.roundRect(0,-w*1.77,w,w*1.77,2,fill=1,stroke=0)
 pdf.setStrokeColor(HexColor('#ffe0be'));pdf.setLineWidth(.5)
 pdf.roundRect(1.65,1.65-w*1.77,w-3.3,w*1.77-3.3,1.15,stroke=1,fill=0)
 pdf.setFillColor(HexColor(white));pdf.setFont('Brush',w*.725)
 for j,a in enumerate(s):
  if ord(a) not in fonts['Brush']:missing.add(('Brush',a))
  pdf.drawCentredString(.5*w,-w*(.733+.729*j),a)
 pdf.restoreState()
def nav(i,dark=False):
 for j,d in enumerate(plates):
  x=520+j*26
  active=i==j
  if active:stud(x,25,10.3,colors[i],deep if dark else '#afbcbc','#e4d7be')
  else:dot(x,25.25,10.3,None,'#475d69' if dark else '#abbcc1')
  put(x,29.1,keys[j],10.4,white if active else smoke if dark else slate,'Title','c')
  jump(d['key'],x-12,12,24,26)
 put(692,29,'总览',10.4,amber if dark else colors[i],'Title','r')
 jump('index',662,12,43,26)
def arrow(x,y,forward,col):
 d=1 if forward else -1
 line(x-4*d,y,x+4*d,y,col,1.18)
 line(x,y-4,x+4*d,y,col,1.18)
 line(x,y+4,x+4*d,y,col,1.18)
def serial(i,level=-1,dark=False):
 d=plates[i];k=d['key'];parts=d['steps']
 fore=white if dark else black
 soft=smoke if dark else slate
 accent=warm[i] if dark else colors[i]
 at=parts[level]['stem']if level>=0 else k
 prevkey='cover'if page==2 else (plates[i-1]['steps'][-1]['stem']if level<0 else k if level==0 else parts[level-1]['stem'])
 nextkey=parts[level+1]['stem'] if level+1<len(parts) else 'index' if i==5 else plates[i+1]['key']
 line(25,462,695,462,'#425d6d'if dark else '#b7c5c7')
 put(26,487,'积木西湖',10.7,fore,'Title',space=.85)
 put(83,487,'逐层拼搭册',9.4,soft)
 jump('cover',16,467,126,30)
 x0=151
 put(x0,487,'层',9.25,soft)
 for j,q in enumerate(parts):
  x=x0+25+j*23
  if j==level:
   dot(x,483,8.82,colors[i]if not dark else amber)
  else:dot(x,483,8.82,None,('#435f71'if dark else '#c0ccce'),.57)
  put(x,486.08,str(j+1),8.68,white if j==level else soft,bold if j==level else roman,'c')
  jump(q['stem'],x-11,469,22,27)
 linkText='本套目录' if level>=0 else '开始拼搭'
 put(533,487,linkText,10.2,accent,'Title','c')
 jump(k if level>=0 else parts[0]['stem'],496,467,76,31)
 arrow(595,483,False,soft);arrow(686,483,True,accent)
 jump(prevkey,578,468,44,30);jump(nextkey,660,468,42,30)
 put(639,486.4,'%02d'%page,11.5,fore,bold,'r')
 put(642,486.4,'/ 60',9,soft,roman)

def cover():
 start(1,'cover','积木西湖   ·   逐层拼搭册',deep)
 # The unlettered photograph remains embedded at its native aspect.
 plate(album/'Joinery.png',238,0,482,H,crop=True)
 rect(232,0,6,H,'#ad432a')
 for i in [0,1]:
  for j in [0,1]:stud(35+13*i,35+13*j,5.5,'#c9452c','#7d251e','#f8ac82')
 put(68,45,'湖心亭看雪',12.7,smoke,'Title',space=2.45)
 put(22,124,'积木西湖',49.3,white,'Brush',space=-2.6)
 line(28,149,194,149,'#7b705b',.7)
 put(28,180,'逐层拼搭册',20.1,amber,'Title',space=4)
 put(29,214,'六套模型  /  五十二层  /  8,411 件',10.1,white)
 put(30,262,'选一套开始',9.3,smoke,space=1.8)
 put(199,262,'页',9.3,smoke,align='r')
 line(29,272,201,272,'#48606d')
 for i,d in enumerate(plates):
  y=292+27*i
  put(30,y-1,'%02d'%(i+1),10.5,warm[i],mono)
  put(58,y,d['name'],12.2,white,'Title',space=1.2)
  put(198,y-1,'%02d'%d['pg'],11.1,amber,bold,'r')
  line(29,y+8,201,y+8,'#2d495a',.47)
  jump(d['key'],22,y-16,185,25)
 put(30,477,'翻到末页看全部层次',10.6,amber)
 arrow(193,474,True,amber)
 jump('index',20,454,192,38)
 jump('hall',238,0,482,H)
 end()
def opener(i,d):
 name=d['name'];key=d['key'];accent=warm[i]
 start(d['pg'],key,units[i]+'   '+name,navy)
 nav(i,True)
 put(27,30,'湖心亭看雪',11.3,white,'Title',space=1)
 put(111,30,'/   第 三 卷    ·    积 木 西 湖',9.3,smoke)
 line(26,44,695,44,'#355264')
 put(22,104,name,48,white,'Brush',space=-1.3)
 stamp(167,63,'积木')
 put(408,89,format(d['n'],','),28,accent,bold,'r')
 put(431,88,'件',12.8,white,'Title','r')
 put(431,107,'%02d 层   /   展台第 %d 帧'%(len(d['steps']),d['frame']),9.7,smoke,'Song','r')
 plate(gallery(i),25,124,408,261.6)
 put(26,412,'「'+d['quote']+'」',14.1,accent,'Title',maxw=411)
 flow(27,436,chapter[i],413,10.6,14.8,white,2)
 line(455,64,455,442,'#375366')
 put(477,80,'按层索引',14.1,white,'Title',space=2.3)
 put(695,80,'点名称翻页',9.6,accent,'Song','r')
 line(477,94,695,94,'#5a7481')
 inc=min(34.5,307/len(d['steps']))
 for j,row in enumerate(d['steps']):
  y=94+inc*(j+.666)
  put(479,y,'%02d'%(j+1),10.9,accent,mono)
  put(511,y,row['label'],11.3,white,'Title',space=.7)
  put(653,y,'{:,} 件'.format(row['n']),10,smoke,'Song','r')
  put(691,y,'%02d'%row['pg'],10.5,white,roman,'r')
  line(477,94+(j+1)*inc,695,94+(j+1)*inc,'#2c4656')
  jump(row['stem'],472,94+inc*j,226,inc)
 put(478,428,'浅灰为已装部分，彩色为本层。',10.25,smoke)
 put(478,447,'在「查件」中输入引线或样件的编号。',10.25,smoke)
 serial(i,-1,True)
 end()
def part_marker(m,accent):
 x,y,u,v,mid=m['x']+25,m['y']+104,m['u']+25,m['v']+104,m['m']+25
 d=math.hypot(mid-x,v-y)
 r=3.82 if m['count']<360 else 5.27
 a=x+(mid-x)*(r+.42)/d;b=y+(v-y)*(r+.42)/d
 for col,width in ((white,2.35),(accent,.94)):
  line(a,b,mid,v,col,width)
  line(mid,v,u,v,col,width)
 dot(x,y,r,None,white,2.37)
 dot(x,y,r,None,accent,1.09)
 if r>=5:
  dot(x,y,1.24,accent,white,.6)
 rect(u-23,v-8.15,46,16.3,accent,3.44,white,.97)
 put(u,v+2.98,'#%04d'%m['id'],10.12,white,mono,'c',.25)

def sheet(i,d,j,row):
 step=j+1;key=d['key'];accent=colors[i];name=row['label']
 start(row['pg'],row['stem'],'%02d   %s   /   %s'%(step,name,d['name']),paper,1)
 nav(i)
 put(26,29,d['name'],12.85,accent,'Title',space=1.5)
 line(88,20,88,30,'#84969a')
 put(101,29,'第 %02d 层    /    共 %02d 层'%(step,len(d['steps'])),10.4,slate)
 jump(key,20,13,194,23)
 line(25,43,695,43)
 put(23,85,'%02d'%step,31,accent,bold)
 put(69,85,name,24.8,navy,'Title',space=1.6)
 put(695,70,'本层增加',10.1,slate,'Song','r')
 put(696,91,'{:,} 件'.format(row['n']),14.3,accent,'Title','r')
 put(178,82,row['hint'],13.65,navy,maxw=409)
 rect(25,104,419,262,'#e6edef',5.3)
 for a in (36,433):
  for b in (115,355):stud(a,b,3.7,'#dde7e9','#c6d2d8','#ffffff')
 plate(src/(row['stem']+'.png'),28,105,413,260)
 put(38,124,'合拢',9.65,slate,'Title')
 part_marker(row['mark'],accent)
 put(430,124 if i==2 and j>=5 else 356,'已装  {:,}  /  {:,}'.format(row['done'],d['n']),9.55,navy,'Song','r')
 detail=row.get('detail')
 dark=row['stem']in ['hall-11','hall-12','hall-13','boat-12','guest-9','pine-5','pine-6']
 rect(457,104,238,168,'#233b4d'if dark else '#fffefb',5.3,'#d8dfda')
 tag=amber if dark else accent
 if detail:
  plate(src/(row['stem']+'-detail.png'),461,106,230,139)
  put(576,259,'局部    /    '+detail,9.86,tag,'Title','c')
 else:
  plate(src/(row['stem']+'-new.png'),461,107,230,161)
  if row['stem']=='hall-10':put(576,252,'本层',9.65,tag,'Title','c')
  else:put(470,124,'本层',9.65,tag,'Title')
 line(458,287,695,287,accent,.79)
 put(459,307,'近看',11.7,accent,'Title',space=1.1)
 put(694,307,'引线所指    '+row['mark']['label'],9.72,slate,'Song','r')
 body=observations[i][j]
 first,stop,second=body.partition('。')
 if second and max(measure(t,11.04) for t in (first+stop,second))<=235:
  put(459,328,first+stop,11.04,navy)
  put(459,344.68,second,11.04,navy)
 else:flow(459,328,body,235,11.04,16.68,navy,3)
 # Numbers are per placement within the kit. The count belongs to the
 # category on this course. A printed pigment may share an ID with its body.
 N=len(row['show'])
 rect(25,378,670,73,'#fffefa',5.2,'#cfdad8')
 rect(25,378,73,73,navy,5.2)
 rect(92,378,6,73,navy)
 put(61,403,'样件',11.3,white,'Title','c',1.9)
 put(61,422,'%d / %d 类'%(N,row['kinds']),9.75,amber,'Song','c')
 put(61,438,'套内编号',8.45,smoke,'Song','c')
 gap=597/N
 for z,item in enumerate(row['show']):
  startx=98+z*gap
  if z:line(startx,389,startx,440,'#d3dcd9')
  w=73 if N==4 else 93 if N==3 else 108
  if N<3:startx+=10
  plate(src/(row['stem']+'-'+str(item['id'])+'.png'),startx+1.5,383,w,62.7)
  tx=startx+w+5
  put(tx,402,item['name'],10.41,navy,'Title',maxw=gap-w-8)
  put(tx,419,'同类 %s 件'%item['n'],9.3,slate,maxw=gap-w-7)
  put(tx,436,'#%04d'%item['id'],10.4,accent,mono)
 if N==1:
  line(376,391,376,438)
  put(399,409,'整层只含这一类积木。',11.1,accent,'Title')
  put(399,428,'在拼搭台选「本层」，转动查看各个面。',10.2,slate)
 serial(i,j)
 end()
def index():
 start(60,'index','五十二层   ·   总览',deep)
 put(25,52,'五十二层',32,white,'Title',space=1.65)
 put(195,50,'点套名或层名，直接翻页。',12,amber)
 put(693,49,'回封面',11.7,amber,'Title','r');jump('cover',628,25,72,38)
 line(25,71,695,71,'#496577')
 for i,d in enumerate(plates):
  x=26+i*113.25
  put(x+2,105,d['name'],14.8,warm[i],'Title',space=.8)
  jump(d['key'],x-3,76,105,45)
  line(x,119,x+99,119,'#72858e')
  for j,s in enumerate(d['steps']):
   y=137+j*20
   put(x+2,y,s['label'],10.75,white)
   put(x+96,y,'%02d'%s['pg'],10.4,warm[i],roman,'r')
   line(x,y+6,x+99,y+6,'#2d4656')
   jump(s['stem'],x-3,y-13,105,20)
 line(25,400,695,400,'#496577')
 put(26,426,'读图',13,amber,'Title',space=1)
 put(80,426,'在游戏卷首打开「拼搭台」。选一套，进「逐件拼」，再按层名选择起点。样件旁的同类件数按本层同名统计。',10.25,white)
 put(80,447,'同名可有不同颜色和尺寸。各层视图独立缩放。完整的 8,411 个摆放位置见包内 Pieces.csv，檐角铎也在亭中出现。',10.25,white)
 put(26,483,'数字模型有定制异形件，未验证实体拼装。作品与乐高集团无关联。',9.35,smoke)
 put(694,483,'积木西湖    /    60',10.7,white,'Title','r')
 end()
cover()
for i,d in enumerate(plates):
 opener(i,d)
 for j,row in enumerate(d['steps']):sheet(i,d,j,row)
index()
assert page==60 and not missing,(page,missing)
pdf.save()
print('Verified 60 pages and 8,411 indexed pieces.',flush=True)
