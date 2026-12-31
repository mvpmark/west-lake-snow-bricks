// A local exhibition. All photographs are from this Blender scene or the
// interactive renderer, with a single, attributed geospatial reference.
import {readFileSync,writeFileSync,existsSync,mkdirSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const out=resolve(root,'work/Album')
const home=resolve(root,process.env.STILLS|| (existsSync(resolve(root,'../Gallery'))?'../Gallery':'../HuxinV3/Gallery'))
mkdirSync(out,{recursive:true})
const chapters=[['壹','雪夜入湖',1],['贰','亭中相遇',5],['叁','湖山远近',11],['肆','拼搭台',19],['伍','一芥一舟',28]]
const plates=[
 ['FirstSnow','更定',521,'湖心亭一点，舟中人两三粒。灯火落到水上，把两个相距很远的地方连在一起。'],
 ['SouthLanding','亭南回望','泛舟 · 亭南','向着岛的南岸收橹。栈桥在亭阁中轴的一侧，船还要转过一小道弯。'],
 ['Arrival','载雪',181,'长橹搭在船尾一侧的橹脐上。舟子掌橹，乘舟人拢着炉火。船靠岸时，舷边垂下的草把护着船身。'],
 ['ToThePavilion','林间照夜',141,'沿着一串脚印望过去，红柱后露出一小片灯火。抬头便是清喜阁。'],
 ['Pavilion','清喜阁',1,'万历二十八年改亭为阁。暂隐树石，单独看这座清喜阁。重檐、彩画与窗格，据《西湖梦寻》的寥寥几笔想象。'],
 ['Bell','檐下铃',41,'角梁伸出，接住翘起的瓦脊。风过时，铜铃离开垂线，声响随你转头而移。'],
 ['Couplet','帐前柱联',21,'如月当空，偶似微云点河汉。在人为目，且将秋水剪瞳神。两行字逐字做成了有厚度的笔画。'],
 ['Jinling','亭中客',261,'“湖中焉得更有此人！”一人迎客，一人举盏，童子正守着烧酒的小炉。'],
 ['Plum','一枝春',881,'焦点落到枝头，花心细蕊从雪里露出，檐下灯火退成一片暖光。'],
 ['PlumInSnow','梅下看亭','步游 · 梅下','从同一枝梅向亭里看。游玩时转开视线，亭柱和窗格会重新清晰起来。'],
 ['Isle','雪汀','重游 · 雪汀','亭阁的长边相对东西方向偏了约十二度。反过来俯看，可以找到亭、树、石岸与栈桥的位置。'],
 ['Yadi','压堤桥',681,'苏堤六桥之一。取堤路中线穿过水面的那一段，定出桥心。拱口参照现有资料，净跨约六点三米。'],
 ['Duanqiao','断桥',641,'白堤东北端，柳丝垂到桥前。冬树的疏密和石栏的纹样，为这个雪夜重新安排。'],
 ['Baochu','北山保俶',781,'宝石山上的塔身细长，轮廓参照今天的八面七层。塔旁的精庐依山而设。'],
 ['Leifeng','南屏雷峰',801,'张岱所见的雷峰塔仅存塔心。这里取旧照中的砖砌轮廓，保留残缺的塔顶。'],
 ['Pond','放生池',841,'湖中有岛，岛中有水。小瀛洲借今天的岸线，曲堤与朱栏取意于《西湖梦寻》。'],
 ['ThreeLanterns','船近三潭','泛舟 · 三潭','三座石塔按地图分别定位。船泊在南侧，近处一座石塔落在船头与远岸之间。转过视角，还能找到另外两座。'],
 ['ThreePools','漏月',821,'塔腹开五个圆孔。透过中空的石壁，可以看到另一面孔口里的水光。'],
 ['Skiff','一芥舟','展台　第 1 帧','一块两列八钉的薄板，藏在龙骨中间。在拼搭台上查找 0001，可以透过船腹看见它。','boat'],
 ['Keel','船腹里的榫扣','展台　第 65 帧','从船底往上数，龙骨、船腹、铺板各占一层。船舷边的白点也是拼件。共四百六十九件，分十二层。','boat&split=1'],
 ['Court','一亭两檐','展台　第 145 帧','把清喜阁从雪夜里单独取出来。灯笼悬在檐廊，四角的翼檐从下往上挑起。阶前留了一段素白的台基。','hall'],
 ['Joinery','层檐之间','展台　第 209 帧','六千一百七十九件分作十三层。看第四层斗拱，朱柱怎样接住向外伸出的屋檐，转过来就清楚了。','hall&split=1'],
 ['Carpet','金陵席','展台　第 289 帧','三百四十二件。满地毡纹，席上一个小炉。炉上的壶可以取下，金陵客也能单看一只握杯的手。','guest'],
 ['Branch','一枝梅','展台　第 433 帧','九十九件。花萼托住一片五瓣花，每朵再点五枚细蕊。细看那一层金色的花心。','plum'],
 ['Chime','檐角铎','展台　第 577 帧','檐角小得只剩一点金光。摘一枚来，四道箍环、八枚圆钉和风板上的朱色印记都清晰可见。选「去拼这套」，把八枚钉一枚一枚扣上去。','bell&fine=1'],
 ['Tongue','铃舌与风板','展台　第 641 帧','二十件，六层。先在钟壳里安放铃舌，再接风板。小小一片迎着风，能让整座亭子有声音。','bell&split=1'],
 ['Bough','雪压松','展台　第 721 帧','松树的根部用斜砖围合。树杈的关节藏在深绿色叶片底下。白色雪板最后才扣上去。一千三百零二件。','pine'],
 ['Calibration','岛与水的边界','卫星图 · 取景记','用二〇二四年三月三日的 Sentinel-2 影像核对岛岸。十米像元只能帮助辨认湖与岛。明末的亭阁仍须借文献想象。'],
 ['BoatTrace','此行舟迹','游戏留笺','这是一次实际游玩的留笺。依次凝望的四处景物、岛上的停步和湖上的舟迹，都由这一程留下。'],
 ['Scroll','余舟一芥',541,'在这幅竖卷里，天与水各自放宽。舟子的话说完，湖上还留着一线波纹。']
]
const font=file=>readFileSync(resolve(root,file)).toString('base64')
const ready=plates.map(([id,name,site,note,kit],i)=>{
 const input=resolve(home,id+'.png')
 const preview=resolve(out,id+'.webp')
 if(!existsSync(preview)||statSync(input).mtimeMs>statSync(preview).mtimeMs){
  execFileSync('convert',[input,'-strip','-thumbnail','248x198>','-quality','80',preview])
 }
 const [w,h]=execFileSync('identify',['-format','%w %h',input]).toString().split(' ').map(Number)
 const part=chapters.filter(c=>c[2]<=i+1).at(-1)
 return {id,name,note,kit,part:part[0]+'　'+part[1],site,w,h,thumb:'data:image/webp;base64,'+readFileSync(preview).toString('base64')}
})
const html=readFileSync(resolve(root,'docs/album.html'),'utf8')
 .replace('__GALLERY__',JSON.stringify(ready))
 .replace('__BRUSH__',font('static/fonts/brush.woff2'))
 .replace('__SERIF__',font('docs/plates/gallery.woff2'))
writeFileSync(resolve(out,'index.html'),html)
console.log(ready.length,'exhibits',Math.round(html.length/1024),'KiB')
