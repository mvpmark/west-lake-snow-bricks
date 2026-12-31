import { offerProgress } from './transfer.js'
import { Darkroom } from './darkroom.js'
import { makePrint } from './impression.js'
import { poem } from './passage.js'
import { lacquers } from './kits.js'
const $=id=>document.getElementById(id)
export const icon=(key,cl='')=>'<svg aria-hidden="true" class="'+cl+'"><use href="#ic-'+key+'"/></svg>'
const text=(x,cls='')=>'<p class="'+cls+'">'+x+'</p>'
const row=(label,action,href='right')=>'<button class="row-link" data-go="'+action+'">'+label+icon(href)+'</button>'
const link=(url,title)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+title+'</a>'
const button=(label,act,ic)=>'<button type="button" data-go="'+act+'" class="simple">'+(ic==='back'?icon(ic):'')+label+(ic!=='back'&&ic?icon(ic):'')+'</button>'
const articles={
 article:['湖心亭看雪',()=>'<article>'+text('明　张岱　／　《陶庵梦忆》卷三','byline')+poem.map(x=>text(x)).join('')+'</article>'+text('依通行本简体排印。拏读 ná。毳衣是毛皮衣，白在这里指酒杯。','fine')],
 play:['如何游玩',()=>`
 <p>从湖上到亭里，每次只需回应眼前的一件事。时间由你掌握，随时可以停下来听雪。</p>
 <ol>
 <li><strong>按住</strong>下方圆钮，或按住空格。圆弧走满，松手。也可<strong>轻点一次</strong>自动完成，再点一次停下。</li>
 <li>湖上可以自由选择四处景物，点名称或用方向键切换。按住「凝望」看清它，再松手行船。先看哪里，会改变小船的走向。</li>
 <li>拖动画面即可转头。上岛后按住「踏雪」向前走，松手站定。留意路旁新出现的小字。</li>
 <li>亭中举盏，饮尽再放下。等舟子把最后一句话说完。</li>
 </ol>
 <h3>卷首 · 拼搭台</h3>
 <p>六套积木都能转到背面或底面。按住模型拖动，滚轮或双指缩放。右键拖动或双指平移。拉动「拆分层次」看内部，点一件积木，再点「单看这件」。</p>
 <p>点「提灯」看雪落在模型上。轻点一处，或拖灯笼移光。拖动其他地方仍可转动模型。按 L 提灯或收灯，按 Shift 和方向键移灯。</p>
 <p>点「查件」，可以换层、换种类，或按编号找一件。选「位置」可透过屋顶看斗拱，选「本层」看它和哪些积木相接，选「单件」翻看背面。</p>
 <p>选「按层拼」，照提示点选一组，也可以直接拖到台上。各套的进度会分别保存。「演示」随时可以看，不改变手拼记录。小舟的五种船漆会随你入雪。</p>
 <p>选「逐件拼」，拖一块砖到金圈，或点零件和金圈中的任意一个。点「看近些」看细部。可以换层，也可以「补齐本层」。撤销补齐，手放的积木都会留下。按层拼和逐件拼分别记进度。</p>
 <p class="fine">方向键旋转，＋、− 缩放，0 复原，R 自动转动，S 留影。按层拼用 1 至 3 选组。逐件拼按 1 扣上，V 看近些，Z 退一步，Page Up 和 Page Down 换层。Esc 逐层返回。</p>
 <h3>随时可用</h3>
 <p><strong>听雪</strong>可以合眼片刻。再点「睁眼」即回原处。点「藏字」拍一张干净的景，再轻点恢复。</p>
 <p class="fine">空格或回车操作。左右键选景，上下键抬头或低头。W、A、S、D 转头。X 听雪，H 藏字，F 全屏，M 声音，Esc 暂停。点两下空白处回正视角。</p>
 <p class="fine">若想只读字幕，在「声音与画面」关闭「对白配音」。<br>行程和选择只记在本设备。浏览器若禁止本地存储，刷新会丢失进度。</p>`],
 again:['重游指南',()=>`
 <p>从下方选一处，拖动画面，滚轮或双指缩放。「西湖」「苏堤」「孤山」可以点地名飞近，展开标有细景的地名，还能再走一程。</p>
 <h3>步游湖心岛</h3>
 <p>从「雪汀」至「芥舟」的五个近景，都能落地步游。点下方任一处，沿路走近，到了再细看。也可点地面前往，途中轻点画面停下。</p>
 <p>按住左下方摇杆拖动行走，另一只手拖动画面转头。走过雪地，回头看，雪会慢慢盖住脚印。</p>
 <p class="fine">W、A、S、D 行走，左右箭头转头，Q、E 俯仰，数字 1 至 6 寻路，空格停步。「回正」转身朝向亭心。</p>
 <h3>自由泛舟</h3>
 <p>在「雪汀」至「芥舟」里点「泛舟」。摇杆上下进退，左右转舵。拖动环顾，点「回正」向船头看。「舟中」切到船上，「望舟」切到船外。</p>
 <p>点水面，或选下方六处之一，舟子会绕开浅滩，划到近旁。点「舟图」可见来路，也可在图上择一片深色水面前往。途中轻点画面或按「收橹」，让船滑行一会。</p>
 <p>近处徐行，远渡自动加快。点右下的倍速可以锁定舟速。沿岸、堤下、石塔旁留有浅水，不穿桥洞。</p>
 <p class="fine">W、S 进退，A、D 转舵，方向键也能操舟。Q、E 环顾，空格收橹。V 换视角，C 回正，R 调速，G 舟图，1 至 6 选景。</p>
 <h3>从景里拿一件</h3>
 <p>在雪汀、清喜阁、檐铃、酒席或芥舟，点右侧「查件」，再轻点积木。拼搭台会亮出这一件和它的编号。点「回湖上」回到刚才的视角。步游时还能近看一枝梅。</p>
 <p class="fine">键盘按 I 开关查件，回车取正中一件。相同模具的松树和檐铃在台上归入各自的单套。仅六套模型的零件可查。</p>
 <h3>留影</h3>
 <p>点右手边的取景框，保存一张题字图笺或一帧净景。点「调焦」，试试从舟子的斗笠移到船灯。拖动虚化滑杆，再点「用这张」。想恢复原来的景深，回到调焦选「原片」。</p>`],
 place:['取景记',()=>`
 <h3>岛有尺度，雪有留白</h3>
 <p>以今天湖心亭的地图轮廓为参照。亭阁长边约 14.8 米，东偏北约 12.1 度。岛岸外包框约 87 米乘 83 米。苏堤六桥、白堤、孤山和南面放生池也各有位置。</p>
 ${row('湖山沙盘　·　旋转与量距','relief','map')}
 ${row('今昔叠图　·　卫星与模型','survey','map')}
 <button class="atlas" aria-label="放大湖心岛校核图" data-go="large"><img alt="同一位置的真彩色卫星图、水体指数和地图岛岸对照" class="photo" ></button>
 <p class="fine">点击上图放大。绿色光与近红外光之差有助于辨认岛岸。2024 年 3 月 3 日的 Sentinel-2 影像每像元 10 米，用来校验水陆关系，也给沙盘的岸色提供参考。Contains modified Copernicus Sentinel data 2024.</p>
 <h3>一格有多大</h3>
 <p>在亭、舟和人物身上，每隔三十二厘米排一个圆钉。树梢、檐铃和花心用了更小的尺寸。桥塔与远岸保留地图中的位置，按观景距离简化了拼缝。图录按三维模型中的独立件计数，包含专为这个故事设计的异形件，不能直接用作实体零件清单。</p>
 <p>在湖山沙盘里，一格代表二十七点五米。可转看、量距或改变山势起伏。听过舟子的话后，选一个地名，便能回到那一处重游。</p>
 <h3>张岱那一夜</h3>
 <p>《西湖梦寻》追述湖心亭的几次营建。这里依万历年间「清喜阁，金碧辉煌，规模壮丽」想象亭阁，台地与石栏参照更早的文字。柱联也见于同卷。</p>
 <blockquote>如月当空，偶似微云点河汉<br>在人为目，且将秋水剪瞳神</blockquote>
 <p>阮公墩到清代才有，因此从冬夜的湖面上移去。南岸雷峰塔只留下旧塔心。现代岸线、地表高程与实景照片帮助确定尺度，屋顶、斗栱、园木和人物服饰均为美术推想。</p>
 <h3>把目光移向岸边</h3>
 <p>张岱写十锦塘「遍植桃柳」，写崇祯初年的苏堤「树皆合抱」。从水面看去，桃枝向上，柳梢向下。苏堤六桥与白堤两桥参照近现代桥长、桥宽、净跨建模，石栏与步级取古意。道路标线会连带引道，苏堤桥心另外用水道校正。</p>
 <p>孤山取「山麓多梅」的意境。小瀛洲参照今日岛中水面和曲桥走向，借《放生池》里「朱栏屈曲，桥跨如虹」想象亭廊。在三潭的石塔旁，可以从五个小孔望见对面的水。</p>
 <p>北望宝石山，保俶塔的八面七层取今塔为尺度。南岸塔心参照雷峰塔倒塌前的照片，照片比那场雪晚了几百年。两塔形制、附屋和山间林木都有想象。地名沿用今称，距离为从亭阁算起的直线约数。</p>
 <h3>舟从何来</h3>
 <p>张岱没有写明从哪里上船，也没有点名「长堤」。游戏选了湖心亭东南的一段水面作为起点，压缩了行船所用的时间。雪中的脚印、一盏船灯和席间视角是为这次游历所作的铺陈。</p>
 <p class="fine">本作无意复原崇祯五年的精确测绘。人物为虚构造型，观者借「余」的视线进入故事。</p>
 `+row('资料、署名与许可','credit','book')],
 credit:['资料与署名',()=>`
 <h3>两种小记</h3>
 <p>张岱 ${link('https://zh.wikisource.org/wiki/湖心亭看雪','《湖心亭看雪》')}，${link('https://zh.wikisource.org/wiki/西湖夢尋/卷3#湖心亭','《西湖梦寻》卷三')}与${link('https://zh.wikisource.org/wiki/西湖夢尋/卷4#雷峯塔','卷四')}。另参${link('https://www.hzarchives.org.cn/info/6801','杭州市档案馆资料')}。文内标点与分行依游玩节奏略有调整。</p>
 <p>另读张岱 ${link('https://zh.wikisource.org/wiki/西湖夢尋/卷1#保俶塔','《保俶塔》')}。取景参考${link('https://www.thepaper.cn/newsDetail_forward_19443734','杭州发布的苏堤六桥图文')}、${link('http://www.anc-bridge.org.cn/pro_view.asp?id=26','断桥')}与${link('http://www.china-qiao.com/ql15/hz_ql/hzvql094.htm','锦带桥')}。另见${link('https://z.hangzhou.com.cn/011xhsy/content/2011-06/21/content_3773112.htm','小瀛洲与三潭')}、${link('https://ywhz.hangzhou.com.cn/yjls/content/content_6218600.htm','保俶塔资料')}和${link('https://commons.wikimedia.org/wiki/File:Leifeng_Pagoda_taken_before_1924_01.jpg','雷峰塔旧照')}。</p>
 <h3>今天的山与湖</h3>
 <p>杭州西湖，亭阁参考点东经 120.139663 度，北纬 30.248587 度。远山由 Copernicus DEM GLO-30 地表高程估计。岸线和亭阁取自${link('https://www.openstreetmap.org/way/4337963','湖心岛')}及${link('https://www.openstreetmap.org/way/30086285','建筑轮廓')}。</p>
 <p class="fine">© ${link('https://www.openstreetmap.org/copyright','OpenStreetMap contributors')}. Derived vector data under ${link('https://opendatacommons.org/licenses/odbl/1-0/','ODbL 1.0')}. The lake vector database is included in the project archive and is available below.</p>
 <p class="fine">Terrain and its renderings produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA. All rights reserved. Contains modified Copernicus Sentinel data 2024. Imagery via Element 84 Earth Search.</p>
 <h3>制作</h3>
 <p>Blender 建模，Cycles 取景。Three.js 与 WebAssembly 实时绘制。两句对白由 Gemini 3.8 Flash TTS 配音。金陵客用 Iapetus，舟子用 Algenib。琴箫、钟与环境音由 Sound 生成并剪辑。字取马善政毛笔楷书、思源宋体系列 Noto Serif SC 及芫荽。</p>
 <p class="fine">所有资源随本卷载入。点开外部资料才会访问相应网站。积木版有自己的本地记录。</p>
 `+row('保存湖岸地图数据','database')+row('字体与开源组件许可','licenses')],
 licenses:['许可文本',()=>'<pre id="legal"></pre>'],
 large:['岛岸对照',()=>'<div class="map-scroller"><img  alt="湖心亭岸线校核图，横向滑动可看全"></div><p class="fine">在图上横向滑动。Contains modified Copernicus Sentinel data 2024.</p>'],
 meaning:['经与游戏之间',()=>`
 <p>须菩提先问「应云何住？云何降伏其心？」问的人，是已经发心的人。</p>
 <blockquote>菩萨于法，应无所住，行于布施。</blockquote>
 <blockquote>不应住色生心，不应住声、香、味、触、法生心，应无所住而生其心。</blockquote>
 <p>这里把「无所住」读作每次回应都能遵循的一条原则。当下仍需照料，就继续。当境遇改变，就让下一刻有别的走法。若非要把心守成空白，空白也可能成了所住之处。</p>
 <p>「而」把两件事放在同一刻。手正在拢火，也可以不占住这份功劳。火留下来，手才可以空出来，照料另一个人。「生其心」承接发心、布施、利益众生的语境。</p>
 <p>再上船时，试着把铜炉拖近一双手，或让它停在两人之间。手指还冷，和两人都已暖和时，做同一个动作，看看有何不同。</p>
 <h3>从两三粒看回去</h3>
 <p>船离远了，舟子小到看不见。握橹的手还会冷吗？看见的「粒」随远近而变，冷暖却有因缘。若把舟子认死为一点，便漏掉了那双手。若把空读成什么也没有，火就不必递了。</p>
 <p>点「痕、點、芥、粒」四枚字钉，可重看你是怎样凝望又松开的。字钉指遇见的景，四角印面指当下的回应。同一处景也能走出不同的路。</p>
 <p>轻点船灯，或按住空格。火旺时，试试继续按住，再松手。按 X 合眼或睁眼，数字 1 至 4 回看四景。试拨只改变盘中的火。若想把炉子交到舟子手边，选「再会舟子」。</p>
 <p class="fine">正射参照为 2024 年 3 月 3 日西湖的 Sentinel-2 影像，像元间距 10 米。发光的舟、人、游迹和金线是叠加的游戏图形。蓝色调、明暗反转和积木化为本作处理。Contains modified Copernicus Sentinel data 2024. © OpenStreetMap contributors.</p>
 <h3>一叶舟上的三个「我」</h3>
 <p>叙述里「余」是看雪的人。金陵客眼里，「余」是另一个踏雪而至的客人。到舟子开口时，「余」也成了被说「痴」的那个人。视线一换，「独往」便不能穷尽这一船人的关系。</p>
 <p>可以把这一程写成一台有输出的状态机。下一步看此刻的关系和新来的事。手松开后，已经做过的事仍在世界里发生作用。图里没有一个名叫「无住」的终点。</p>
 <p class="fine">图解是游戏对经文的一种借读，只记录操作与情境。它不推断你的内心，不给修行打分，也没有把张岱笔下的「痴」判作佛学的「痴」。原文止于舟子的话，后面的移炉是游戏续笔。</p>
 <p class="fine">引文据鸠摩罗什译${link('https://zh.wikisource.org/wiki/金剛般若波羅蜜經_(鳩摩羅什)','《金刚般若波罗蜜经》')}，通行分段第二、四、十、十四分。</p>`]
}
export class Reader{
 constructor(host){
  this.host=host;this.history=[]
  this.el=$('page')
  this.el.addEventListener('cancel',e=>{e.preventDefault();if(this.lens?.active)this.lens.cancel();else this.close()})
  this.el.addEventListener('click',e=>{
   if(e.target===this.el)this.close()
   const target=e.target.closest('[data-go]')
   if(target)this.go(target.dataset.go)
  })
  this.el.addEventListener('input',e=>{
   if(e.target.type==='range'&&e.target.id!=='iris-radius'){
    const v=+e.target.value
    e.target.parentElement.querySelector('output').textContent=v+'%'
    this.host.set('volume',v/100)
   }
  })
  this.el.addEventListener('change',e=>{
   if(e.target.type==='range')return
   if(e.target.name)this.host.set(e.target.name,e.target.type==='checkbox'?e.target.checked:e.target.value)
  })
  $('close').onclick=()=>this.close()
  window.addEventListener('message',e=>{
   if(!this.open||!e.source||e.source!==$('land-view')?.contentWindow)return
   if(e.data==='close-west-lake-comparison'){this.go('back');return}
   if(this.key==='relief'&&this.mayWander&&e.data?.atlas==='west-lake')this.host.atlas.enterFromMap(e.data.place)
  })
 }
 get open(){return this.el.open}
 get mayWander(){
  const a=this.host
  return !!((a.unlocked||a.preview)&&(!a.g||a.tour||a.g.w.everUnveiled))
 }
 show(key='menu',record=true){
  if(!this.open){
   this.history=[]
   this.host.pause(true)
   this.el.showModal()
  }else if(record)this.history.push(this.key)
  if(this.lens||this.key==='transfer')this.dropPrints()
  this.key=key
  let title='',words=''
  const p=this.host.prefs,scene=this.host.g?.stage
  const end=this.host.g?.w.everUnveiled
  if(key==='menu'){
   title=scene?this.host.preview?'终章试映':'暂歇':'湖心亭看雪'
   words=(this.host.tour?row('重游指南','again','walk'):row('如何游玩','play'))+row('读张岱原文','article','book')+row('取景记','place','map')+row('声音与画面','settings')+(this.host.preview?'':row('带走进度','transfer','save'))+(end?row('经与游戏之间','meaning','book'):'')+row('资料与署名','credit')
   if(scene&&!this.host.tour)words+=row('回到卷首','home','back')
   if(this.host.tour)words+=row('结束重游','tourEnd','back')
   if(this.host.tour)words+=row('保存取景','photo','frame')
   if(end&&scene&&!this.host.tour&&['mirror','share'].includes(this.host.g?.stage))words+=row('重看舟子','reprise','cycle')
  }else if(key==='ending'){
   title='归舟 · 终章'
   words=text('「及下船，舟子喃喃曰……」')+
    text(this.host.saved?.everUnveiled?'从你的归舟处重看，保留原来的存档。':'从舟子开口前看起。约四十五秒后，可亲手续写。这次使用示例行程，原存档不变。')+
    row('看终章','screen','go')+row('声音与画面','settings','audio')
  }else if(key==='chart'&&this.host.ferry.p){
   title='西湖舟图'
   words='<div id="chart"></div>'
  }else if(key==='letter'||key==='photo'){
   title=key==='letter'?'此行舟迹':'此刻西湖'
   words='<div id="printable" aria-live="polite">正在取景…</div>'
  }else if(key==='settings'){
   title='声音与画面'
   const check=(id,title,help)=>'<label class="setting"><span>'+title+(help?'<small>'+help+'</small>':'')+'</span><input type="checkbox" name="'+id+'" '+(p[id]?'checked':'')+'></label>'
   words=`<label class="setting"><span>音量</span><span class="choice-field"><input type="range" aria-label="音量" min="0" max="100" value="${Math.round(p.volume*100)}"> <output>${Math.round(p.volume*100)}%</output></span></label>
   ${check('muted','静音')}${check('voices','对白配音','关闭后仍有字幕、配乐和环境声。')}${check('reduced','减少动态','降低摇晃，简化升空与飞雪')}
   <label class="setting"><span>立体画面</span><select name="quality" aria-label="立体画面">${[['auto','自动选择'],['paper','轻量立体'],['balanced','均衡 · WebGL'],['high','精细 · WebGL'],['soft','节能 · WebGL']].map(([v,name])=>'<option value="'+v+'"'+(p.quality===v?' selected':'')+'>'+name+'</option>').join('')}</select></label>
   <p class="fine">更换画质后按「合卷」生效。硬件加速不可用时推荐轻量立体。两种方式使用相同的三维模型和行程。</p>`
   if(this.host.lake)words+=text('当前使用'+(this.host.lake.paper?'轻量立体绘制。':'WebGL 2。'),'fine')
  }else if(key==='transfer'){
   title='带走进度'
   words='<div id="progress-files"></div>'
  }else if(key==='reset'){
   title='从头再看'
   words=text('拏一小舟，重新入湖。这一卷之前的行程会被新行程替换。重游入口会为你保留。')+row('重新入雪','resetYes','cycle')
  }else if(key==='survey'||key==='relief'){
   title=key==='relief'?'湖山沙盘':'今昔叠图'
   words='<iframe id="land-view" title="'+title+'"></iframe>'
  }else if(articles[key]){
   const page=articles[key]
   title=page[0];words=page[1]()
  }else{this.close();return}
  $('page-title').textContent=title
  $('paper').innerHTML=words
  this.el.classList.toggle('comparison',key==='survey'||key==='relief')
  this.el.classList.toggle('nautical',key==='chart')
  if(key==='chart')this.host.ferry.chart($('chart'))
  this.el.classList.toggle('wide',key==='large'||key==='photo')
  this.el.classList.toggle('album',key==='letter'||key==='photo')
  if(key==='licenses')$('legal').textContent=$('rights').textContent
  for(const img of $('paper').querySelectorAll('img'))img.src=$('map-data').textContent
  $('paper').scrollTop=0
  $('spine').innerHTML=(this.history.length?button('返回','back','back'):'<span></span>')+button(scene?'继续':'合卷','close','right')
  if(key==='survey'||key==='relief'){
   const body='<body data-in-book="1" data-unlock="'+Number(this.mayWander)+'" data-quiet="'+Number(!!p.reduced)+'" data-hull="'+(lacquers[p.enamel]||lacquers[0])[1]+'">'
   $('land-view').srcdoc=key==='survey'?JSON.parse($('land-data').textContent):JSON.parse($('relief-data').textContent).replace('<body>',body)
   const nav=$('spine')
   const heading=document.createElement('span')
   heading.textContent=title
   nav.insertBefore(heading,nav.lastElementChild)
   nav.querySelector('button').focus({preventScroll:true})
  }else $('close').focus({preventScroll:true})
  if($('printable'))this.album($('printable'),key)
  if(key==='transfer')offerProgress(this,$('progress-files'),icon)
 }
 async album(container,kind){
  try{
   const result=await makePrint(this.host,kind)
   const png=c=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('Print failed')),'image/png'))
   const art=await png(result.art)
   if(!container.isConnected||!this.open)return
   const capture=(blob,label)=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download='湖心亭看雪 · '+result.label+(label==='存净景'?' · 净景':'')+'.png'
    a.textContent=label
    a.className='simple'
    links.append(a)
    this.urls.push(a.href)
    return a
   }
   this.dropPrints()
   this.urls=[]
   const links=document.createElement('div')
   links.className='save-links'
   const img=document.createElement('img')
   const a=capture(art,kind==='letter'?'保存舟迹笺':'保存图笺')
   img.alt=result.label
   img.src=a.href
   img.onclick=()=>{img.classList.toggle('large')}
   const note=document.createElement('p')
   note.textContent=kind==='letter'?'弯曲的金线，是这次到亭的舟迹。点图放大。':'点图放大。净景保留此刻画面，省去题字。'
   note.className='fine'
   container.replaceChildren(img,note)
   $('spine').children[0].replaceWith(links)
   if(result.clean){
    const bare=await png(result.clean)
    if(!container.isConnected||!this.open)return
    capture(bare,'存净景')
    if(result.negative?.inv)this.lens=new Darkroom(this,result,img,note,links,png)
   }
  }catch(e){
   if(container.isConnected)container.textContent='这一帧没来得及印下，请合卷再试一次。'
  }
 }
 dropPrints(){
  this.lens?.dispose()
  this.lens=null
  const old=this.urls
  this.urls=[]
  if(old?.length)setTimeout(()=>old.forEach(s=>URL.revokeObjectURL(s)),60000)
 }
 go(to){
  if(to==='screen'){this.close();this.host.start(false,false,true);return}
  if(to==='reprise'){this.close();this.host.reprise();return}
  if(to==='database'){this.host.database();return}
  if(to==='back')this.show(this.history.pop()||'menu',false)
  else if(['home','tourEnd','resetYes','close'].includes(to)){
   this.close()
   if(to==='home')this.host.home()
   if(to==='tourEnd')this.host.tourEnd()
   if(to==='resetYes')this.host.start(true)
  }else this.show(to)
 }
 close(){
  if(!this.open)return
  this.el.close()
  if(['survey','relief','transfer'].includes(this.key))$('paper').replaceChildren()
  this.dropPrints()
  this.host.pause(false)
 }
}
