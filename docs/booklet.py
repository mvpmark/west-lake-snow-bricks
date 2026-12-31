"""《湖心亭看雪》随行册。Run from the project with python3 docs/booklet.py.
The sketches and the two geographic maps are native vector objects. Text stays
selectable. The plate proofs and photographs are the game's own renders.
"""
import hashlib,os,re,json,math,subprocess
from pathlib import Path
from math import pi,cos,sin,atan2,hypot
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics as met
from reportlab.pdfbase.ttfonts import TTFont as ReportFont
from reportlab.lib.utils import ImageReader
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib.instancer import instantiateVariableFont
R=Path(__file__).resolve().parents[1]
P=R/'docs/plates'
home=R.parent/'HuxinV3' if (R.parent/'HuxinV3').is_dir() else R.parent
gallery=home/'Gallery' if (home/'Gallery').is_dir() else home
gallery=Path(os.environ.get('BOOK_GALLERY',gallery))
afterword=Path(os.environ.get('BOOK_AFTERWORD',home/'Afterword'))
work=Path(os.environ.get('BOOK_OUT',R/'work/book'))
work.mkdir(exist_ok=True,parents=True)
geo=json.loads((R/'art/site/lake.json').read_text())
bridges=json.loads((R/'art/site/bridges.json').read_text())
heat=json.loads((P/'heat.json').read_text())
sourcetext=Path(__file__).read_text()+'白堤苏堤雷峰塔保俶塔孤山湖心亭小瀛洲放生池三潭春夏秋冬南屏山甲乙丙丁喜怒哀乐'+''.join(bridges)+''.join(chr(i) for i in range(32,127))
glyphs=''.join(sorted(set(c for c in sourcetext if ord(c)>31)))
maps={}
def face(key,file,weight=None):
 cache=work/(key+hashlib.sha1(glyphs.encode()).hexdigest()[:10]+'.ttf')
 if not cache.exists():
  f=TTFont(R/'work'/(file+'.ttf'))
  sub=subset.Subsetter()
  sub.populate(text=glyphs)
  sub.subset(f)
  if weight is not None:f=instantiateVariableFont(f,{'wght':weight},inplace=True)
  for i in [1,4,6,16]:f['name'].setName('Lake'+key,i,3,1,0x409)
  f.save(cache)
 maps[key]=TTFont(cache).getBestCmap()
 met.registerFont(ReportFont(key,str(cache)))
face('Ink','brush')
face('Song','NotoSerifSC',490)
W,H=504,708
M=39
D=W-2*M
bay='#0c2233';deep='#071928';ivory='#f5f2e9';rice='#fff6df';teal='#304f5d'
rust='#a53a28';orange='#bc4832';lake='#26495d';gray='#526b75';lt='#b7cfda'
mist='#d3e2e6';gold='#e4bd7a';bronze='#805621';paper='#ebe9df'
c=Canvas(str(work/'Snowbook.pdf'),pagesize=(W,H),pageCompression=1,invariant=1)
c.setTitle('湖心亭看雪  ·  积木西湖随行册')
c.setAuthor('积木西湖  /  第三卷')
c.setViewerPreference('DisplayDocTitle','true')
c.setSubject('《陶庵梦忆》卷三与一场可重游的三维雪夜')
c.setPageMode('UseNone') if hasattr(c,'setPageMode') else None
pg=0;fore=bay;muted=gray;accent=rust
unknown=set()
def line(x,y,a,b,color,width=.6):
 c.setStrokeColor(HexColor(color))
 c.setLineWidth(width)
 c.line(x,H-y,a,H-b)
def block(x,y,w,h,color):
 c.setFillColor(HexColor(color));c.rect(x,H-y-h,w,h,fill=1,stroke=0)
def dot(x,y,r,col,edge=None,stroke=.55):
 if col:c.setFillColor(HexColor(col))
 if edge:c.setStrokeColor(HexColor(edge));c.setLineWidth(stroke)
 c.circle(x,H-y,r,fill=bool(col),stroke=bool(edge))
def path(pts,color,width=.55,fill=None,close=False):
 p=c.beginPath();p.moveTo(pts[0][0],H-pts[0][1])
 for x,y in pts[1:]:p.lineTo(x,H-y)
 if close:p.close()
 if color:c.setStrokeColor(HexColor(color));c.setLineWidth(width)
 if fill:c.setFillColor(HexColor(fill))
 c.drawPath(p,stroke=bool(color),fill=bool(fill))
def bend(a,b,d,e,color,width=1):
 c.setLineWidth(width);c.setStrokeColor(HexColor(color))
 c.bezier(a[0],H-a[1],b[0],H-b[1],d[0],H-d[1],e[0],H-e[1])
def width(s,size,ft='Song',space=0):
 return met.stringWidth(s,ft,size)+space*(len(s)-1)
def put(x,y,s,size=11,col=None,ft='Song',align='l',space=0):
 s=str(s)
 if ft in maps:
  for a in s:
   if ord(a)>126 and ord(a) not in maps[ft]:unknown.add((ft,a))
 span=width(s,size,ft,space)
 x-=span*(.5 if align=='c' else 1 if align=='r' else 0)
 if x<-.2 or x+span>W+.2 or y>=H:print('outside page',pg,x,y,s)
 c.setFillColor(HexColor(col or fore))
 obj=c.beginText(x,H-y)
 obj.setFont(ft,size)
 if space:obj.setCharSpace(space)
 obj.textOut(s)
 if space:obj.setCharSpace(0)
 c.drawText(obj)
 return x+span
def words(x,y,s,w=D,size=12.15,lead=21.36,col=None,gap=4.62):
 for part in s.split('\n'):
  a=''
  for t in part:
   if width(a+t,size)>w+.05 and a and t not in '，。？！、”」〉》）〕】：；·':
    if a[-1] in '「『《（【“':b,a=a[:-1],a[-1:]
    else:b,a=a,''
    put(x,y,b,size,col);y+=lead
   a+=t
  if a:put(x,y,a,size,col);y+=lead
  y+=gap
 return y
def stamp(x,y,s,w=20):
 c.saveState();c.translate(x,H-y);c.rotate(-3)
 c.setFillColor(HexColor(orange));c.roundRect(0,-w*1.74,w,w*1.74,w*.141,fill=1,stroke=0)
 c.setStrokeColor(HexColor(rice));c.setLineWidth(.42);c.roundRect(1.5,-w*1.74+1.5,w-3,w*1.74-3,1.4,stroke=1,fill=0)
 for j,t in enumerate(s[:2]):
  c.setFont('Ink',w*.704);c.setFillColor(HexColor(rice))
  c.drawCentredString(.51*w,-w*(.711+.71*j),t)
 c.restoreState()
def link(x,y,title,ref,size=10.5,color=None,web=False):
 a=put(x,y,title,size,color or accent)
 line(x,y+3.1,a,y+3.1,color or accent,.46)
 zone=(x,H-y-5,a,H-y+size+3)
 if web:c.linkURL(ref,zone,relative=0,thickness=0)
 else:c.linkRect('',ref,zone,relative=0,thickness=0)
def photo(name,x,y,w,h,sx=.5,sy=.5):
 f=P/(name+'.jpg') if (P/(name+'.jpg')).is_file()else gallery/(name+'.png')
 extra=[]
 if name in ('mechanism','exploded'):
  f=afterword/(name.capitalize()+'.png')
  extra=['-background',deep if name=='mechanism' else ivory,'-alpha','remove','-alpha','off']
 assert f.exists(),f
 if f.suffix=='.png' and name!='Calibration':
  jpeg=work/(name+'.jpg')
  if not jpeg.exists()or f.stat().st_mtime>jpeg.stat().st_mtime:
   subprocess.run(['convert',str(f),*extra,'-strip','-sampling-factor','4:4:4','-quality','93',str(jpeg)],check=True)
  f=jpeg
 a,b=ImageReader(str(f)).getSize()
 scale=max(w/a,h/b)
 if name=='Pavilion':
  # Fit the complete roofline to the plate. The neutral background extends
  # behind the illustration, preserving its native proportions.
  scale=min(w/a,h/b)*1.051
  im=ImageReader(str(f))
  r,g,bg=im.getRGBData()[:3]
  c.saveState();c.setFillColorRGB(r/255,g/255,bg/255);c.rect(x,H-y-h,w,h,stroke=0,fill=1);c.restoreState()
 c.saveState();p=c.beginPath();p.rect(x,H-y-h,w,h);c.clipPath(p,stroke=0)
 c.drawImage(str(f),x+(w-scale*a)*sx,H-y-h+(h-scale*b)*(1-sy),width=scale*a,height=scale*b,mask='auto')
 c.restoreState()
def plateMark(txt,u,v,at,left,light=False):
 # Targets are normalised on the 1884 x 1560 camera frames. The crop and
 # both endpoints use the same image plane, including the lens shift.
 x=47+410*u;y=120+(410*1560/1884)*v
 pigment=bronze if light else gold
 floor=ivory if light else deep
 anchor=(M if left else W-M)
 size=9.73
 a=width(txt,size,'Song',.71)+8
 a=anchor+(a if left else -a)
 b=a+(13 if left else -13)
 path([(a,at-3.23),(b,at-3.23),(x,y)],floor,2.112)
 path([(a,at-3.23),(b,at-3.23),(x,y)],pigment,.766)
 dot(x,y,3.19,floor,pigment,.82)
 dot(x,y,1.149,pigment)
 put(anchor,at,txt,size,pigment,align='l' if left else 'r',space=.71)
def title(title,sub='',y=89):
 put(M,y,title,31,fore,'Ink',space=2.1)
 if sub:put(M,y+24,sub,10.33,muted,space=.5)
def number(y,n,name):
 put(M,y,n,10,accent)
 put(M+27,y,name,14.1,fore,space=1.2)
def caption(x,y,words,col=None):
 put(x,y,words,8.68,col or muted,space=.166)
def note(text,y,x=M,w=D):
 return words(x,y,text,w,9.53,16.77,muted)
def skiff(x,y,a,k=1):
 for j in (-1,1):
  bend((x-15*k,y),(x-11*k,y+j*k*5.06),(x+8*k,y+j*k*5.9),(x+15*k,y),a,.78)
 line(x-3*k,y+2*k,x+6*k,y-2*k,a,.81)
 dot(x-5.4*k,y,1.4*k,a)
def page(name,chapter,titleidx=None,dark=False,plain=False):
 global pg,fore,muted,accent
 if pg:c.showPage()
 pg+=1
 print('page',pg,name,flush=True)
 fore=rice if dark else bay;muted=lt if dark else gray;accent=gold if dark else rust
 block(0,0,W,H,deep if dark else ivory)
 ref=titleidx or 'p%02d'%pg
 c.bookmarkPage(ref)
 if name:c.addOutlineEntry(name,ref,level=1 if chapter.startswith('肆') else 0,closed=True)
 if plain:return
 rule='#416071' if dark else '#bec6c4'
 put(M,34,'湖 心 亭 看 雪',9.36,fore)
 put(W-M,34,chapter,9.59,accent,align='r',space=.391)
 line(M,44,W-M,44,rule)
 line(M,H-42,W-M,H-42,rule)
 put(M,H-23,'积木西湖     /     随行册',8.41,muted,space=.211)
 skiff(W*.5,H-26,accent,.717)
 if ref!='original':c.linkRect('','original',(W*.5-18,12,W*.5+18,40),relative=0,thickness=0)
 if ref=='light':link(W-M-113,H-23,'回到查件图解','finder',8.41)
 if ref=='focus':link(W-M-113,H-23,'回到再游西湖','again',8.41)
 put(W-M,H-23,'%02d'%pg,10.12,fore,align='r',space=1)
def scale(x,y,w,label,col):
 line(x,y,x+w,y,col,.88)
 for u in [x,x+w]:line(u,y-3.23,u,y+2.14,col,.88)
 put(x+w*.5,y-6.128,label,8.13,col,align='c')
def north(x,y,col):
 put(x,y-13,'北',8.98,col,align='c')
 path([(x,y-8),(x-5.2,y+9),(x,y+4),(x+5.2,y+9)],col,.81,None,True)
 path([(x,y-8),(x-5.2,y+9),(x,y+4)],None,.5,col,True)
def tag(p,txt,dx,dy,col=gold,hue=rice,size=9.45):
 x,y=p
 dot(x,y,1.99,col)
 side=-1 if dx<0 else 1
 path([p,(x+dx*.61,y+dy),(x+dx,y+dy)],col,.562)
 # Knock the trees, banks and contour lines out behind each place name.
 anchor=x+dx+side*4.36
 span=width(txt,size)
 start=anchor-(span if side<0 else 0)
 c.saveState()
 c.setFillColor(HexColor('#0a2233'))
 c.setFillAlpha(.833)
 c.roundRect(start-3.1,H-(y+dy+size*.734),span+6.2,size*1.49,size*.28,fill=1,stroke=0)
 c.restoreState()
 put(start,y+dy+size*.331,txt,size,hue)
def dotline(a,b,col,dotSize=.929,count=24):
 for i in range(count):
  t=i/(count-1);dot(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),dotSize,col)

# These two maps use the exact packaged geometry, transposed back from the
# rotated construction axes into a north-up local azimuthal projection.
import gzip
with gzip.open(R/'static/huxin.snow') as pack:
 assert pack.read(4)==b'HXT3'
 mesh=json.loads(pack.read(int.from_bytes(pack.read(4),'little')))
def isle():
 mid=(W/2,309);scaleM=3.856
 theta=geo['pavilion']['angle']
 def en(q):return (mid[0]+scaleM*q[0],mid[1]-scaleM*q[1])
 def here(x,y):return en((x*cos(theta)-y*sin(theta),x*sin(theta)+y*cos(theta)))
 def fence(x,y,ink,col,width=.6):path([here(a*x,b*y)for a,b in ((-1,-1),(-1,1),(1,1),(1,-1))],ink,width,col,True)
 coast=[en(q)for q in geo['island']['outline']]
 for d,col in [(1.084,'#19364b'),(1.042,'#264756'),(1.023,'#3b606c')]:
  path([(mid[0]+d*(x-mid[0]),mid[1]+d*(y-mid[1]))for x,y in coast],col,.51,None,True)
 path(coast,'#a3bbc2',1.2,'#567382',True)
 for i,p,a,s,*_ in mesh['objects']:
  key=mesh['structures'][i]['key']
  if not re.match('Pine[01]$|Willow[01]$|Plum[01]$',key)or max(abs(p[0]),abs(p[1]))>51:continue
  x,y=here(*p[:2]);rad=scaleM*(3.451 if 'Pine' in key else 2.69)*s[0]
  shade='#274557' if 'Plum'not in key else '#523f42'
  for j in range(6):
   u=a+j*pi/3
   dot(x+cos(u)*rad*.442,y+sin(u)*rad*.451,rad*.648,shade,'#86a1a9',.4)
  dot(x,y,rad*.365,shade)
 fence(13.4,12.1,'#b0cad0','#748d94',.85)
 fence(12.54,11.13,'#577988','#81989a')
 path([en(q)for q in geo['pavilion']['corners']],rice,.86,'#1b3547',True)
 fence(5.88,4.46,'#ccaf78','#2e4a58')
 line(*here(0,-4.46),*here(0,4.46),'#ccaf78')
 for sign in [1,-1]:
  for d in [1,-1]:
   line(*here(5.88*sign,4.46*d),*here(7.4*sign,6.056*d),gold,.413)
 path([here(10.5,-50),here(10.5,-42),here(14.4,-42),here(14.4,-50)],rice,.62,bronze,True)
 road=[here(*q[:2])for q in mesh['stroll']]
 path(road,'#605948',2.86)
 path(road,'#ffe0a0',1.01)
 for p in road:dot(*p,1.11,gold)
 pins=[((0,0),'清喜阁',-38,-4),((7.4,-6.056),'檐铃',34,12),((-4.23,-16.63),'梅下',-42,-4),((0,-5.2),'柱联',-29,18),((12.45,-49),'舟边',36,8),((-2,28.6),'亭北',41,1)]
 for p,txt,u,v in pins:tag(here(*p),txt,u,v)
 north(435,169,gold);scale(57,469,10*scaleM,'10 米',rice)

def basin():
 # Relief outlines trace the same public DEM tiles used by the lake.
 import numpy as np
 from contourpy import contour_generator
 info=json.loads((R/'art/site/ridges.json').read_text())
 d=info['step'];x,y=info['southwest']
 h=np.fromfile(R/'art/site/ridges.bin','<u2').reshape(info['rows'],info['cols'])*info['unit']
 e=x+d*np.arange(info['cols']);n=y+d*np.arange(info['rows'])
 u,v=np.where((e>-2630)&(e<2320))[0][[0,-1]]
 a,b=np.where((n>-2690)&(n<1910))[0][[0,-1]]
 contours=contour_generator(x=e[u:v],y=n[a:b],z=h[a:b,u:v])
 k=.0973
 def loc(q):return (W/2+k*(135+q[0]),307-k*q[1])
 c.saveState()
 o=c.beginPath();o.rect(34,H-550,W-68,427);c.clipPath(o,stroke=0)
 block(34,123,W-68,427,'#193a48')
 for level in range(20,290,20):
  for pts in contours.lines(level):
   if len(pts)>6:path([loc(q) for q in pts],'#2a5360',.495)
 path([loc(q)for q in geo['front']],'#7595a0',.815,'#0b2236',True)
 for i,pts in enumerate(geo['land']):
  edge=geo['facing'].get(str(i),pts)
  if len(edge)>2:path([loc(q)for q in edge],'#728f96',.56,'#27495a',True)
  if i==1:
   for hole in geo['nested']:path([loc(q)for q in hole],'#698793',.48,'#0b2236',True)
 for name,pts,bridge in geo['causeways'].values():
  path([loc(q) for q in pts],gold if bridge else '#90a8ac',.94 if bridge else 1.428)
 c.restoreState()
 north(444,183,rice);scale(56,524,k*500,'500 米',rice)
 for j,(name,data)in enumerate(geo['gaps'].items()):
  dx,dy={'断桥':(23,-13),'锦带桥':(31,5),'跨虹桥':(-29,-10),'东浦桥':(-26,-2),'压堤桥':(-29,5),'望山桥':(-26,-1),'锁澜桥':(-41,4),'映波桥':(-46,7)}[name]
  tag(loc(data['centre']),name,dx,dy,col=mist,hue=mist,size=8.869)
 for name,z in geo['marks'].items():
  dx,dy={'孤山':(4,-25),'保俶塔':(-31,-2),'雷峰塔':(28,7)}[name]
  tag(loc(z),name,dx,dy)
 dot(*loc((0,0)),6.109,None,gold)
 tag(loc((0,0)),'湖心亭',35,-14,gold,rice,11.5)
 tag(loc((91,-810)),'小瀛洲',36,1)
 tag(loc((-6,-1003)),'三潭',30,15)
 put(*loc((-1247,-483)),'苏  堤',10.36,lt,space=1.6)
 put(*loc((430,720)),'白  堤',10.36,lt,space=1.6)
 put(*loc((830,-465)),'外 西 湖',12.67,'#74919b',space=2.87)

# I. Reading. The first fifteen pages and all early bookmarks protect the end.
page('湖心亭看雪','卷首','cover',True,True)
photo('Scroll',0,0,W,H,.43,.671)
put(W/2,62,'陶 庵 梦 忆     /     卷 三',11.2,deep,align='c',space=.84)
line(196,81,308,81,teal,.54)
put(242,157,'湖心亭看雪',57,deep,'Ink','c',3.31)
stamp(413,109,'张岱',21)
put(W/2,198,'大 雪 三 日 ， 湖 中 人 鸟 声 俱 绝 。',11.4,bay,align='c')
put(M,H-33,'积木西湖   ·   雪夜随行册',10,rice,space=.685)
put(W-M,H-33,'第三卷     /     V3',10,rice,align='r',space=.516)

page('张岱原文','壹   /   从文字入湖','original')
title('湖心亭看雪','明末清初   ·   张岱       《陶庵梦忆》卷三')
stamp(438,64,'陶庵',20)
original=[
 '崇祯五年十二月，余住西湖。大雪三日，湖中人鸟声俱绝。',
 '是日更定矣，余拏一小舟，拥毳衣炉火，独往湖心亭看雪。',
 '雾凇沆砀，天与云与山与水，上下一白。湖上影子，惟长堤一痕、湖心亭一点、与余舟一芥、舟中人两三粒而已。',
 '到亭上，有两人铺毡对坐，一童子烧酒，炉正沸。见余大喜曰：“湖中焉得更有此人！”拉余同饮。余强饮三大白而别。问其姓氏，是金陵人，客此。',
 '及下船，舟子喃喃曰：“莫说相公痴，更有痴似相公者。”']
y=words(M,158,'\n'.join(original),D,13.674,25.8,bay,9.16)
line(M,487,W-M,487,'#babeb5')
note('拏，读 ná。毳衣，毛皮衣。白，酒杯。原文依通行本简体排印。旧历十二月没有写明哪一天。案头另参《西湖梦寻》卷三的《湖心亭小记》。',513)
put(M,585,'初游可读到第十五页。请听舟子说完，再翻过隔页。',11.43,rust)
put(W-M,653,'点页脚的小舟回到这里',8.99,gray,align='r',space=.19)
for x,tx,k in [(M,'如何游玩','start'),(129,'拼搭台','assembly'),(209,'岛上导览','island'),(299,'实景对照','map'),(388,'资料署名','credits')]:link(x,630,tx,k)

page('如何游玩','壹   /   从文字入湖','start')
title('先拢一炉火','在卷首点「拏舟入雪」。戴上耳机，给这一夜留几分钟。')
photo('release',M,135,D,238,.5,.51)
caption(M,389,'游戏实景     /     开始时，手边的灯还暗着。')
number(425,'01','按住，等圆弧走满，再松手')
y=words(M+27,450,'用鼠标、手指或空格都可以。也可以轻点一次，自动做完。若想停下，趁动作还在进行，再点一次。',D-27,11.82,19)
number(511,'02','转身，也能看见另一双手')
words(M+27,536,'拖动湖面环顾。两下轻点空白处回正。按 X 听雪，按 H 藏字，按 Esc 暂停。F 切换全屏，M 切换声音。',D-27,11.82,19)
line(M,587,W-M,587,'#c0c5be')
note('在「声音与画面」单独关闭「对白配音」，字幕、琴声和风雪依旧。点「带走进度」再点「存一份」。换设备或改用离线版后，在卷首菜单打开这个文件，勾选行程、拼搭或两者。',611)

page('动手拼一只船','壹   /   拼搭台','assembly',True)
title('先拼一只船','卷首点「拼搭台」。你可以先把它搭好，再乘它去看雪。')
photo('Keel',M,132,D,271,.5,.459)
caption(M,418,'一芥舟     /     拆开的十二层。最下方是龙骨，最上方是几块刚落的雪。')
number(450,'01','选一组，扣上去')
words(M+27,474,'点「按层拼」。读完提示，从三组里找出下一组，点一下或拖进画面。卡住时可以看提示、退一步，也可以先看「演示」。',D-27,11.8,19.8)
number(535,'02','翻到船底，或给船舷换一种漆')
words(M+27,558,'点「看全貌」，拖动小船，滚轮或双指缩放。点「提灯」后，拖着灯笼看五种船漆。回卷首入雪，湖面上就是这条船。',D-27,11.8,19.8)
line(M,603,W-M,603,'#425968')
note('想试一块块扣上去，选「逐件拼」。把一块积木拖到金圈，或点它一下。可以挑一层开始，选「补齐本层」后再撤销，亲手放的都会留下。',623)

page('六套积木图鉴','壹   /   拼搭台','sets')
title('方寸之间','每行右边两数，是 Blender 展台合拢和展开时的帧号。')
for i,(still,name,n,k,first)in enumerate([
 ('Skiff','一芥舟',469,12,1),('Court','湖心亭',6179,13,145),
 ('Carpet','金陵席',342,9,289),('Branch','一枝梅',99,6,433),
 ('Chime','檐角铎',20,6,577),('Bough','雪压松',1302,6,721)]):
 x=M+(i%2)*219;y=132+(i//2)*161
 photo(still,x,y,207,131,.5,.54)
 put(x,y+17+131,name,13.99,bay,'Ink',space=.49)
 put(x+52,y+147,f'{n:,} 件 · {k} 层',9.319,teal)
 put(x+207,y+147,f'{first:03d}  /  {first+64:03d}',8.915,rust,align='r')
line(M,616,W-M,616,'#bdc8ca')
note('六套共 8,411 件，按数字模型中的摆放逐件计。单独的风铎也装在亭檐下。含专门设计的异形砖与悬空细节，未做实物拼装验证。',632)

page('找出第三八九零号','壹   /   拼搭台','finder',True)
title('一块砖藏在哪里','试把一座六千多件的楼阁，翻到足够小的地方。')
photo('lookup',M,131,D,255)
caption(M,403,'查件     /     3890 号在第四层斗拱。外层退为虚线，就能看见它在檐下的位置。')
number(438,'01','找到那一层')
words(M+27,462,'在湖心亭点「查件」。输入 3890，点「查找」。选「本层」，转到下方，看看这一块和旁边的短木如何接合。',D-27,11.89,20.5)
number(521,'02','记住这块小平板')
words(M+27,545,'选「单件」，只留下一块一乘二的平板。切回「位置」，轮廓会把整座亭子带回来。点另一处，还可以换一件。',D-27,11.89,20.5)
line(M,601,W-M,601,'#425968')
note('按 I 查件，数字 1、2、3 切换看法。Brickbook.pdf 有逐层图解，Pieces.csv 可按层筛选。',622)
note('在 Blender 的「台 · 六组积木」里，搜「湖心亭 #3890」可选中它。',644)
link(381,644,'提一盏灯看雪','light',9.53)

page('四处湖上影子','壹   /   从文字入湖','sights',True)
title('湖上影子','四处景，四次凝望。第一眼想看什么，由你来定。')
for j,(name,word,phrase)in enumerate([('长堤','痕','山脚下一线灰。'),('湖心亭','点','灯先从雾里出来。'),('小舟','芥','往下看，船小得像一粒种子。'),('舟中人','粒','船上还有谁？')]):
 x=M+(D/2+7)*(j%2);y=135+201*(j//2)
 photo('read'+str(j),x,y,D/2-7,127)
 put(x+1,y+158,word,23,gold,'Ink')
 put(x+37,y+154,name,12,rice,space=1.8)
 put(x+37,y+175,phrase,9.54,lt)
line(M,542,W-M,542,'#435e68')
words(M,573,'选景名或按数字 1 至 4。按住「凝望」，等画面清楚再松手。这样看过四次，小船就会靠岸。',D,12.13,20.7)
note('四景合计有二十四种观看顺序。凝望时偏向哪边，也会影响航线。文中没有说明「长堤」是哪一条，游戏把两堤都留在湖面。',621)

page('步量湖心岛','贰   /   在亭内外','island',True)
title('步量湖心岛','图中上北下南。循金线由南岸步入亭中。')
isle()
caption(M,523,'岛岸与建筑朝向据地图。台阶、栈桥、花木及步行线为创作。')
line(M,542,W-M,542,'#425a68')
words(M,572,'上岸后按住「踏雪」。先看脚下，有三个人走过的印子。走近台阶听一回檐铃，站到门前再看看灯旁的柱联。',D,12,20.27)
note('路旁小字亮起时可以驻足。没有一处非看不可。\n© OpenStreetMap contributors    /    ODbL 1.0',621)

page('清喜阁与檐铃','贰   /   在亭内外','pavilion')
title('灯下是清喜阁','张岱《西湖梦寻》卷三记下了湖心亭的几次改建。')
photo('Pavilion',M,132,D,188,.5,.54)
photo('Bell',M,326,168,107,.5,.5)
photo('Couplet',M+174,326,D-174,107,.5,.58)
caption(M,451,'上为抽去花木的亭阁模型。下为斗栱、铜铃与柱联。匾额自右向左读。')
words(M,485,'孙孟初建时有「露台亩许，周以石栏」的记述。万历二十八年，亭改建为清喜阁，张岱写它「金碧辉煌，规模壮丽」。游戏取前一次的台地与石栏作参照，依后一次的文字想象屋宇。',D,11.99,20.415)
put(W/2,579,'如月当空，偶似微云点河汉',15.38,bronze,'Ink','c',1.616)
put(W/2,604,'在人为目，且将秋水剪瞳神',15.38,bronze,'Ink','c',1.616)
put(W/2,637,'张岱《清喜阁柱对》',9.23,gray,align='c',space=.54)

page('席上三次举盏','贰   /   在亭内外','wine',True)
title('席上多了一人','「湖中焉得更有此人！」')
photo('Jinling',0,135,W,261,.5,.48)
caption(M,417,'三维场景     /     两位客人铺毡对坐，童子守着火。')
for j,label in enumerate(['我看他们','客看我','一席人']):
 x=M+j*144
 photo('sip'+str(j),x,442,138,87)
 put(x+69,549,label,10.618,gold,align='c',space=.92)
words(M,586,'第一盏里，你能看见自己捧碗的手。第二盏，从客人那边看，自己也成了雪夜的来客。第三盏，视线退到席外。三次都是举盏，谁在看谁却变了。',D,12.12,21.98)

page('把岛放回湖中','叁   /   实景与推想','map')
title('把岛放回湖中','现亭图斑中心约在东经 120.139663°、北纬 30.248587°。')
photo('Calibration',M,136,D,218)
caption(M,371,'左为全湖，右为湖心岛。在「取景记」里点「今昔叠图」，拖动比较卫星影像与模型。')
number(406,'01','岛岸取形，影像校核')
words(M+27,431,'金线取自 OpenStreetMap，蓝线由 2024 年 3 月 3 日 Sentinel-2 的绿光与近红外波段推算。像元宽 10 米。在亭址周围 95 米半径内取样。水体指数阈值为零时，两种方法圈出的 69 个陆地采样点中有 53 个重合。北岸约差一格，树冠、阴影和水陆混合都会影响读数。',D-27,11.4,19.43)
number(536,'02','亭从何处来')
words(M+27,561,'岛岸外包框约 87 米乘 83 米，图斑面积约 5,341 平方米。现亭长边约 14.8 米，东偏北约 12.1 度。重檐、梁架、灯火和冬季花木依文字与美术推想补足。',D-27,11.4,19.43)
put(M,642,'© OpenStreetMap contributors   /   Contains modified Copernicus Sentinel data 2024.',8.13,gray)

page('外西湖导览图','叁   /   实景与推想','basin',True)
title('从苏堤望回去','地名随你在湖上转动。回到纸上，仍以北为上。')
basin()
words(M,578,'「取景记」中另有湖山沙盘，每格 27.5 米。牵一根线，量量从亭到断桥有多远。游完故事，还能从沙盘选地名入景。',D,11.49,18.83)
note('山地线据 Copernicus DEM 绘制，间隔 20 米。湖面取相对零高程。\n岸形 © OpenStreetMap contributors    /    ODbL 1.0',621)

page('桥孔与堤影','叁   /   实景与推想','bridges')
title('水从桥下过','苏堤桥心据水道校正。白堤两桥以地图上的桥段中点定位。')
photo('Yadi',M,133,212,131)
photo('Duanqiao',M+217,133,209,131)
caption(M,281,'压堤桥     /     苏堤')
caption(M+217,281,'断桥     /     白堤')
put(M,323,'八座桥的建模参照',15.72,bay)
put(W-M,323,'单位  米',9,gray,align='r')
xs=[M+3,M+103,M+238,M+320,W-M-5]
for x,label,k in zip(xs,['位置','桥名','桥长','桥宽','净跨'],['l','l','r','r','r']):put(x,352,label,10,muted,align=k)
line(M,362,W-M,362,'#829398')
for j,name in enumerate(['跨虹桥','东浦桥','压堤桥','望山桥','锁澜桥','映波桥','锦带桥','断桥']):
 y=382+26*j
 place='苏堤' if j==0 else '白堤' if j==6 else ''
 put(xs[0],y,place,10.25,accent)
 put(xs[1],y,name,10.59)
 for x,value in zip(xs[2:],bridges[name][1:]):put(x,y,'%.1f'%value,10.59,align='r')
 if j in [5,7]:line(M,y+9,W-M,y+9,'#acb8b5')
note('尺寸来自已发表的图文资料，用于约束模型比例。古桥历经改筑，表中数值不能反推到崇祯年间。游戏内点桥名可以看到桥孔，拖动能转看两侧。',607)

page('两塔之间','叁   /   实景与推想','towers',True)
title('两塔之间','从西湖北面看一座细塔，再回身看南面的砖塔心。')
photo('Baochu',M,138,210,162,.415,.33)
photo('Leifeng',M+216,138,210,162,.426,.36)
for x,title1,para in [(M,'北山   ·   保俶塔','塔位参照宝石山一带地图，七层细长的轮廓取自后世形制。'),(M+216,'南屏   ·   雷峰塔','据张岱所记「仅存塔心」，参看倒塌前的旧照，留下残砌的砖身。')]:
 put(x,326,title1,12.37,gold)
 words(x,349,para,206,10.93,18.4,lt)
photo('Pond',M,414,244,129)
photo('ThreePools',M+250,414,D-250,129)
put(M,567,'南边湖中还有湖',13.37,gold)
words(M,590,'小瀛洲借今天的岛岸，参照《放生池》所记曲堤、朱栏。三座石塔依地图分别定位，塔身留出圆孔。今天西湖三岛有一座阮公墩，成于清代，因而没有放进这个雪夜。',D,11.22,19.224)

page('再游与留影','叁   /   实景与推想','again')
title('到梅下，回头看','游完故事，卷首会多出「重游西湖」。')
photo('Plum',0,134,W,269,.5,.49)
caption(M,421,'梅下     /     从亭前一枝斜梅回望灯火。Blender 时间线第 881 帧。')
number(451,'01','步游湖心岛')
words(M+27,474,'从雪汀、清喜阁、檐铃、酒席或芥舟，点「步游湖心岛」。摇杆行走，拖动环顾。点地面前往，轻点停步。点取景框可留影。',D-27,11.27,18.45)
number(548,'02','泛舟与收橹')
words(M+27,571,'从同样五处点「泛舟」。摇杆掌舵，点「舟图」选水路，金线是来路，白虚线是去路。试着中途收橹，听船在水里又滑了多远。',D-27,11.27,18.45)
note('要再看一回结尾，回到故事末尾，从暂停菜单选「重看舟子」。',643)
link(364,643,'怎样给船上的人调焦','focus',9.56)

# The printed spread has an explicit stopping point and a link past the afterword.
page('舟子开口以后','隔页','gate',True,True)
photo('boatman',0,0,W,358,.5,.463)
line(M,395,165,395,'#a08b60')
put(W/2,402,'原 文 至 此',12.516,gold,align='c')
line(339,395,W-M,395,'#a08b60')
put(W/2,463,'莫说相公痴，',26,rice,'Ink','c',3)
put(W/2,507,'更有痴似相公者。',26,rice,'Ink','c',3)
put(W/2,574,'以下七页会揭开结尾。',12.5,lt,align='c',space=1.165)
link(106,637,'已听舟子说完，往下读','tail',10.6)
link(304,637,'直接看制作资料','making',10.6)
skiff(W/2,675,gold,.825)

page('回看这一念','肆   /   故事之后','tail',True)
title('湖上有舟迹。心上呢？','回看时，金线只画你这一回经过的路。')
photo('sky168',0,136,W,281,.5,.467)
caption(M,438,'尾声实景     /     舟迹浮起，四字归位，湖面变成一张可以再走的图。')
words(M,479,'你先看了什么？一痕、一点、一芥、两三粒，依你凝望的顺序升起。路留在水上，手里的犹豫、前行与停步，也在另一张图上留下了线。',D,12.313,21.83)
words(M,562,'打开「回看这一念」，逐次看输入和结果。用「改一个条件」试想同一刻的另一种走法。原来的行程会一直保留。',D,12.313,21.83)
note('沿发生过的路回放，也可以点一处没去过的地方。推想会另作标记。',643)

page('把同一刻再走一次','肆   /   故事之后','machine')
title('手还按着，境遇变了','这是一台有输出的有限状态机。下面只把一个分岔放大。')
words(M,147,'假设你正在护火，而且仍然按着。固定这个动作，只换眼前的情形。',D,12.091,20.738)
dot(W/2,227,31,None,'#ae7b43',.971)
put(W/2,233,'应缘',17,bronze,'Ink','c')
for i,(name,dest,answer) in enumerate([('火仍微','应缘','添火'),('火已旺，暂无他事','应缘','停一停'),('该启程，橹声已起','系于相','旧事盖过新声')]):
 x=[94,W/2,410][i]
 middle=(W/2+x)/2
 if i!=1:
  bend((W/2+(-31 if i==0 else 31),227),(x,224),(x,252),(x,284),'#8c9691',.863)
 else:line(x,259,x,284,'#8c9691',.863)
 put(x,303,name,10.741,teal,align='c')
 line(x,314,x,331,'#8c9691',.873)
 path([(x-3.8,327),(x,333),(x+3.8,327)],teal,.879)
 hue=bronze if i!=2 else rust
 put(x,362,dest,19.25,hue,'Ink','c',1.323)
 put(x,386,answer,10.82,gray,align='c')
line(M,414,W-M,414,'#b9c0b9')
words(M,450,'完整状态要记住两样东西，当前如何回应，以及手上还握着什么。输入包括这次的动作、眼下有什么事、上件事是否做完。每走一步，同时给出下一状态和动作的结果。',D,12.19,21.115)
words(M,536,'能重新留意眼前，叫「照见」。还有事要做，叫「应缘」。旧事挡住新事，叫「系于相」。如果为了守住一片白，连呼唤都听不见，游戏称它「守白」。',D,12.19,21.115)
note('长按本身不构成执着。无事待应时，停留、歇手或听雪都可以。',641)

page('试拼一念','肆   /   故事之后','possible',True)
title('只换一块试试','从一段亲历的行程出发，保留你当时的动作。')
photo('trial2',M,133,D,263)
caption(M,414,'试拼一念     /     三块条件可以改动。图中亮起的是这次选择会走的一条路。')
number(449,'01','仍然按住，眼前换了')
words(M+27,472,'手在护火，炭火还微，继续护着它。把「眼前」换成舟子搓手。仍然按住，旧事就挡着新事。两个结果用的是同一个动作。',D-27,11.77,19.8)
number(534,'02','再接一步')
words(M+27,557,'把动作换成松手，点「接下一步」。如果那双手还冷，这一刻便能伸手。这条推想可以退回或重置，湖上走过的路仍留在原处。',D-27,11.77,19.8)
note('取一块砖放好，手空出来，砖仍然在。人却不像图纸，下一刻需要什么，还得回到眼前去看。',632)

page('拨一念，船头转向','肆   /   故事之后','movement',True)
title('拨一念，船头转向','在「试拼一念」点「看机芯」。四角的印，在湖面那张图上也能找到。')
photo('mechanism',47,120,410,410*1560/1884)
plateMark('珐琅印',.397,.132,169,True)
plateMark('船灯',.521,.303,149,False)
plateMark('条件键',.211,.627,373,True)
plateMark('拨键',.684,.769,402,False)
line(M,458,W-M,458,'#455b66')
number(485,'01','一盏灯，一圈金线')
words(M+27,508,'舟头指着此刻。换一个条件，金环先去下一刻。也可以点一枚印，看看能否一步到那里。拉摇柄，或点红键「拨」，才走这一步。',D-27,11.79,19.4)
number(564,'02','试着让船头不动')
words(M+27,587,'护着炭火，仍然按住。只把「未做完」换成「已做完」。金环留在原处，读一读轮下的字。继续照料与停一停，怎么会落在同一枚印上？',D-27,11.79,19.4)
note('图上可以同在「应缘」，这一刻做的事却有分别。读一条路，要连同它的回应一起读。',644)

page('把机芯拆开','肆   /   故事之后','openwork')
title('让船头浮起来','点「拆开」，从侧面看中心轮与指针。原来这只带灯的小船也有自己的轴。')
photo('exploded',47,120,410,410*1560/1884)
plateMark('小舟',.5352,.1797,143,True,True)
plateMark('摇柄',.6866,.4838,208,False,True)
plateMark('随动轮',.4039,.314,206,True,True)
plateMark('中心轮',.6306,.4418,324,False,True)
plateMark('键座',.2222,.5723,364,True,True)
words(M,483,'中心轮有五十六齿，四枚随动轮各有十六齿。大轮转两圈，小轮就反向转七圈。小舟跟着大轮转，有时只在原处轻轻一晃。',D,11.98,20.63)
line(M,535,W-M,535,'#c2c5bc')
put(M,559,'机',14.41,bronze,'Ink')
dot(M+21,554,1.02,bronze)
put(M+30,559,'一念',14.41,bronze,'Ink',space=1.573)
put(W-M,558,'Blender   /   时间线帧号',9.94,gray,align='r')
line(M+18,594,W-M-18,594,'#ac9270',.641)
for i,(at,tx) in enumerate([(1,'初见'),(49,'拢火'),(145,'事变'),(193,'松手'),(529,'拆开'),(625,'合拢')]):
 xx=M+18+i*(D-36)/5
 put(xx,586,'%03d'%at,10.21,teal,align='c')
 dot(xx,594,2.38,ivory,bronze,.792)
 put(xx,612,tx,10.73,bay,align='c')
note('在工程中选「机 · 一念」，按空格播放一条示例路径。游戏里能另选条件，走出不同的路。',644)

page('移炉的三个位置','肆   /   故事之后','warm')
title('一炉火，两双手','游戏续笔     /     这一段不见于张岱原文。')
words(M,150,'点「再会舟子」，把炉子拖到两人中间。松手以后再等片刻。没人再扶着炉子，舟子的手还会暖起来吗？',D,12.21,21.34)
x0,x1,y0,y1=72,449,382,229
for q,txt in [(0.,'0'),(.5,'0.5'),(1.,'1')]:
 y=y0-(y0-y1)*q
 line(x0,y,x1,y,'#c7ccc5')
 put(x0-8,y+3,txt,9.23,gray,align='r')
for t in range(9):
 x=x0+(x1-x0)*t/8
 line(x,y0,x,y0+3.7,gray,.59)
 put(x,y0+17,str(t),8.94,gray,align='c')
put(x0,215,'暖意   /   游戏内部数值',9.51,teal)
put(x1,415,'秒',9.21,gray,align='r')
y=y0-(y0-y1)*.813
c.setDash(2.91,3.086);line(x0,y,x1,y,'#968458');c.setDash()
put(x0+202,y-6,'暖手阈值',8.147,bronze,align='r')
x=x0+(x1-x0)/8
line(x,y1-4,x,y0,'#9a8c7f',.79)
put(x+6,y1+9,'松手',9.32,rust)
for idx,hue in [(1,rust),(2,'#196476')]:
 pts=[(x0+a[0]*(x1-x0)/8,y0-(y0-y1)*a[idx])for a in heat[1]['samples']]
 path(pts,hue,1.764)
 for j in [0,10,30,50,70]:dot(*pts[j],2.283,ivory,hue,.97)
 y=pts[10][1]
 put(x+9,y+3,'乘舟人' if idx==1 else '舟子',9.378,hue)
caption(M,435,'同一次移炉，曲线取自游戏中的暖意数值，刻度与实际温度无关。')
words(M,476,'只改铜炉的位置，第一秒松手。再过五秒，炉留身前，舟子的暖意为 0.13。推到舟子身旁，自己的暖意为 0.53。停在正中，两边分别为 1.00 和 0.97。',D,12.02,21.231)
words(M,563,'要紧的是，手松开，热仍在传递。下一刻不必再抓住刚才的动作，上一刻的照料仍在发生作用。',D,12.02,21.231)
note('这里的起始暖意一高一低。换了处境，把炉子推给更冷的人也有道理。',641)

page('经与这一夜','肆   /   故事之后','sutra',True)
title('一个「而」字','鸠摩罗什译《金刚般若波罗蜜经》')
put(M,166,'菩萨于法，应无所住，行于布施。',16.2,gold,space=.44)
put(M,204,'不应住色生心，不应住声、香、味、触、法生心，',14.3,rice)
put(M,248,'应无所住而生其心。',25.8,rice,'Ink',space=1.82)
line(M,278,W-M,278,'#465f6c')
words(M,318,'须菩提问的是，已经发心的人，心该怎样安住。经文谈到布施。给出去的时候，如果紧握着「我曾给过」「他欠我一谢」，一只空了的手，仍有东西放不下。',D,12.538,22.521)
words(M,410,'游戏把「无所住」放在每次转向的那一刻。火还弱，就继续护火。火稳了，还能听见别人的声音。照料正发生时，就可以不把善行据为己有。所以图上没有一个名为「无住」的终点。',D,12.538,22.521)
words(M,521,'再听「独往」。金陵客眼里，你是另一个看雪的人。舟子眼里，你又是和他们一样痴的人。每次换一个视角，那个孤身看雪的「我」，就松动一点。',D,12.538,22.521)
note('这是创作者从经文借来的一种读法。状态机记录操作与处境，不能判定人的内心。也请给张岱的「痴」留下它的亲切与风雅。',621)

page('模型与制作','伍   /   制作附记','making')
title('在三维场景里看雪','用 Blender 4.3.2 或更新版本打开 Huxinting.blend。')
photo('ToThePavilion',M,134,D,199,.5,.146)
caption(M,352,'可编辑的模型     /     实时游戏取景与 Blender 中的光照、雾量会有差异。')
words(M,389,'按 F12 渲染。主场景有四十五处机位，每隔二十帧换一次景。「盘 · 积木西湖」另有十七处机位。文本「00 · 开卷」收有索引。',D,11.955,20.73)
for i,(frame,name)in enumerate([(1,'檐下铃'),(21,'柱联'),(81,'岛屿俯视'),(121,'初至问津'),(261,'金陵客'),(281,'三大白'),(521,'梦忆扉页'),(541,'小舟长卷'),(641,'断桥'),(681,'压堤桥'),(781,'保俶塔'),(801,'雷峰旧塔心'),(821,'三潭漏月'),(841,'放生池'),(881,'一枝春')]):
 x=M+146*(i%3);y=474+(i//3)*25
 put(x,y,'%03d'%frame,10.82,rust)
 put(x+33,y,name,10.93,teal)
line(M,592,W-M,592,'#b8c0bd')
note('两位说话的人有独立的下颌形态键。浏览器按录音的强弱驱动，举盏的肘部按手与肩的位置求解。交互、对白及实时动作在 Huxinting.html 中运行。',619)

page('提一盏灯','伍   /   制作附记','light',True)
title('灯过瓦当','在拼搭台点「提灯」。把灯从檐口挪到瓦脊，看看哪一边先亮。')
photo('lampprint',62,132,380,326.37,.5,.46)
caption(62,474,'拼搭台留影     /     提灯看雪。整座清喜阁共 6,179 件，灯可单独移动。')
line(M,494,W-M,494,'#425968')
for x,n,sub,body in [
 (M,'01','怎样移灯','轻点一处，灯就悬到那里。也能握着灯笼拖动，或按住 Shift 用方向键移动。拖别处能翻到檐下。'),
 (261,'02','怎样看雪','点「展开」看层间的阴影。把灯停在飞檐旁，近处的雪粒亮起来，屋瓦背后还有暗处。试试另五套。')]:
 put(x,519,n,10.4,accent)
 put(x+27,519,sub,13.42,rice,space=1.113)
 words(x,544,body,200,11.57,18.13)
note('按 L 收灯或提灯。点相机可将画面存成明信片，保留当时的船漆、拆分层次、灯影和落雪。',643)

page('对焦与留影','伍   /   制作附记','focus')
title('一样的雪，两处清晰','重游时选「芥舟」，点取景框，再点「调焦」。这两幅取自同一次快门。')
photo('closeplane',M,132,D,185,.5,.472)
caption(M,333,'近处     /     轻点舟子的斗笠。背后的船灯慢慢化开。')
photo('farplane',M,352,D,185,.5,.472)
caption(M,553,'远处     /     把焦点移到船灯。眼前的蓑衣和斗笠渐渐模糊。')
words(M,586,'拖动「虚化」滑杆，选「用这张」。保存图笺会带上题字，「存净景」只留画面。再点「调焦」选「原片」，可以取回最初那一帧。',D,11.96,20.51)
note('方向键也能移动焦点。按住 Shift 微调，回车确认。离开取景前，记得先把喜欢的画面存下来。',643)

page('文献与数据','伍   /   制作附记','credits')
title('文献与数据','点带线文字打开原资料。详细取舍随工程保存在「依据与取舍」中。')
def sources(y,items):
 x=M
 for t,u in items:
  link(x,y,t,u,10.6,teal,True)
  x+=width(t,10.6)+17
wiki='https://zh.wikisource.org/wiki/'
from urllib.parse import quote
mk=lambda x:wiki+quote(x)
number(155,'01','文学与经文')
sources(183,[('湖心亭看雪',mk('湖心亭看雪')),('西湖梦寻卷三',mk('西湖夢尋/卷3')),('西湖梦寻卷四',mk('西湖夢尋/卷4')),('金刚般若波罗蜜经',mk('金剛般若波羅蜜經_(鳩摩羅什)'))])
note('经文引自鸠摩罗什译本，借读通行分段第二、四、十、十四分。故事的出发地点、行舟路线、人物衣饰和动作均按叙事需要设计。',210)
number(270,'02','山水与建筑')
sources(296,[('现亭轮廓','https://www.openstreetmap.org/way/30086285'),('湖心岛岸','https://www.openstreetmap.org/way/4337963'),('外西湖','https://www.openstreetmap.org/relation/2308774'),('苏堤六桥','https://www.thepaper.cn/newsDetail_forward_19443734'),('雷峰塔旧照','https://commons.wikimedia.org/wiki/File:Leifeng_Pagoda_taken_before_1924_01.jpg')])
sources(324,[('地表高程','https://registry.opendata.aws/copernicus-dem/'),('卫星原景  51RTP','https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2A_51RTP_20240303_0_L2A'),('地图署名','https://www.openstreetmap.org/copyright'),('ODbL  1.0','https://opendatacommons.org/licenses/odbl/1-0/')])
note('地形截取约 13.7 公里乘 13 公里。使用现代海拔数据推算远山，弱化城市建筑。水面也历经填浚。这里呈现的是有地理参照的文学场景。',353)
number(417,'03','制作与许可')
for j,t in enumerate([
 'Blender 与 Cycles 建模取景。Three.js 与 WebAssembly 实时渲染。',
 '两句对白由 Gemini 3.8 Flash TTS 配音。器乐与环境声由 Sound 生成并剪辑。',
 '字形来自马善政毛笔楷书、Noto Serif SC 和芫荽。许可文本随源码附上。']):
 assert width(t,9.53)<D
 put(M,444+j*16.77,t,9.53,muted)
line(M,502,W-M,502,'#b9c3bd')
for j,t in enumerate(['© OpenStreetMap contributors. Derived vector database under ODbL 1.0.',
 'Contains modified Copernicus Sentinel data 2024. Imagery via Element 84 Earth Search.',
 'Terrain and its renderings produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014',
 'and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the',
 'European Union and ESA. All rights reserved.']):
 put(M,527+j*14,t,8.37,gray,'Helvetica')
link(M,635,'回到张岱原文','original',10.26)
link(373,635,'重看导览图','basin',10.26)

page('一芥','封底','back',True,True)
photo('FirstSnow',0,0,W,H,.83,.62)
put(39,77,'天与云与山与水，',15.36,rice,'Ink',space=1.719)
put(39,103,'上下一白。',15.36,rice,'Ink',space=1.719)
line(M,635,W-M,635,'#94aeb8',.49)
put(M,659,'湖 心 亭 看 雪',11.42,rice)
put(W-M,659,'一 芥',11.42,rice,align='r')
assert pg==28
c.save()
print('unmapped',sorted(unknown))
assert not unknown
print('saved',work/'Snowbook.pdf')
