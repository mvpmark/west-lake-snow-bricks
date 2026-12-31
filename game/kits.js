// The workshop references named moulds, not indices in a particular export.
// The layer vectors are the travel of the part at full separation in site metres.
export const cabinets=[
 {
  key:'boat',name:'一芥舟',mark:'舟',quote:'余拏一小舟，拥毳衣炉火。',yaw:2.11,pitch:.323,
  includes:(name,zone)=>zone==='boat'||zone==='passenger',
  layer:(key,name,k,p,track)=>track.startsWith('traveller.')?8:track.startsWith('ferryman.')?9:
   ({Keel:0,Skiff:1,'Skiff planks':2,'Skiff rail':3,'Skiff rim':4,MooringLine:5,Thole:6,Sweep:6,
     'Copper brazier':7,BowlLamp:10,'Skiff snow':11})[key],
  steps:[
   ['龙骨','两块八格长板，沿中线接成船底。',-1.48],
   ['船腹','一对斜边抱紧龙骨，船头向上翘起。',-.801,.071],
   ['铺板','在船舱中央铺满四排木色短板。',-.128],
   ['描金舷','彩漆绕船一周，金钉与方胜相间。',.05,.387],
   ['压舷','两侧细长的木条，上面要留出圆钉。',.54,.371],
   ['系缆','缆绳绕成圆盘，两舷各垂一只滚木。',.29,.78],
   ['安橹','长杆穿过右舷的轴座，叶片斜入水中。',.872,.34,1.125,-.68],
   ['暖炉','一只红铜小炉，几粒炭火。',1.476,0,.961,.175],
   ['毳衣','白氅与黑帽，留一席给看雪的人。',1.312,0,.191,.596],
   ['蓑笠','掌橹的人戴着圆笠，立在船尾。',1.248,0,-.455,-.247],
   ['挑灯','将亮着的灯笼挂在船头的横杆上。',1.908,0,-.815,.87],
   ['落雪','最后，一层薄白搭在两舷。',2.842,.901],
  ]
 },
 {
  key:'hall',name:'湖心亭',mark:'亭',quote:'湖心亭一点。',yaw:.505,pitch:.298,
  includes:(name,zone)=>zone==='house'||zone==='carving',
  layer:key=>({
   Landing:0,JadeFoot:1,CloudPanel:2,Lattice:2,Rafters:3,Dougong:3,
   GlazeMain:4,FasciaMain:4,TileRowsMain:5,RooflineMain:5,UpperFrame:6,
   GlazeHigh:7,FasciaHigh:7,TileRowsHigh:8,RooflineHigh:8,Tablet:9,Couplet:9,RedLights:10,
   WindHigh:11,WindMain:11,SnowcapMain:12,SnowcapHigh:12
  })[key],
  steps:[
   ['台基','先有向湖面伸出的石阶和一整面地砖。',-3.6],
   ['立柱','十二根朱柱各有一座石础。',-2.039],
   ['花窗','侧扇嵌菱花格，梁下接彩画。',-.97,.36],
   ['斗拱','朱柱往上，层层短木托起梁架。',.63],
   ['下檐','先架外圈宽大的飞檐，中央留空。',2.34],
   ['下瓦','瓦当沿大檐排开，四角起翘。',3.27,.12],
   ['阁身','第二层的小窗紧排成圈。',4.211],
   ['上檐','这层屋顶略窄，檐角也向上弯。',5.541],
   ['脊吻','将最高的一条正脊和两端的装饰合上。',6.904],
   ['匾联','正中悬匾，朱柱边挂联。',-.74,.71,0,-2.87],
   ['点灯','在四周挂起一圈暖灯。',.605,1.061],
   ['悬铎','让八只铜铃各守一个檐角。',2.08,1.54],
   ['积雪','两层素白压住上下青瓦。',8.483,.079]
  ]
 },
 {
  key:'guest',name:'金陵席',mark:'酒',quote:'有两人铺毡对坐，一童子烧酒炉正沸。',yaw:.194,pitch:.412,
  includes:(key,zone,track)=>['guests','wine'].includes(zone)&&
    key!=='Amber wine'&&!/^(hands|pour|ripples|wine|drinker)/.test(track),
  layer:(key,name,k,p,track)=>key==='White cup'?8:track.startsWith('guest.')?5:track.startsWith('friend.')?6:track.startsWith('child.')?7:
    ({'Jinling rugs':0,Offerings:1,Stove:2,'Wine kettle':3,'Porcelain ewer':4,'White cup':8})[key],
  steps:[
   ['铺毡','找一张四周回纹、朱红为地的毡子。',-.729],
   ['设案','小案有三，金橘、糕点分放左右。',-.141,.35],
   ['生火','找出烧着炭火的矮炉，安在正中间。',.205,.05],
   ['沸水','铜壶有一把高提梁，放到炉上。',1.023,0,.127],
   ['备酒','蓝白瓷壶装着待客的酒。',.605,0,-.54,-.29],
   ['迎客','左边这位面带笑意，着绿袍。',.505,0,-.992],
   ['对坐','右边一位有胡须，穿着红衣。',.641,0,1.073],
   ['看火','穿灰衣、梳双髻的小童照看着炉子。',.968,0,.028,.754],
   ['三盏','留一只小盏在靠近你的案上。',.386,.495,0,-.278]
  ]
 },
 {
  key:'plum',name:'一枝梅',mark:'梅',quote:'雾凇沆砀，天与云与山与水，上下一白。',yaw:-.495,pitch:.21,
  includes:key=>key==='Cold plum'||key==='A living branch',
  layer:(key,name,k)=>key==='A living branch'?(k<11?-1:name==='枝雪'?5:0):
    ({圆砖:1,圆件:1,梅花嵌件:2,金色花托:3,花蕊:4,雪点:5})[name],
  steps:[
   ['发枝','先接一截细枝，让枝梢朝右。',-.112],
   ['花萼','十二处红萼，四颗花苞还未开。',-.018,.126],
   ['五瓣','每朵梅花都是一枚连着五瓣的嵌件。',.107,.168,-.023,-.089],
   ['花心','在每朵花中央扣上一个有孔的金托。',.243,.174,-.059,-.123],
   ['点蕊','每个小孔周围点五颗金蕊。',.337,.198,-.061,-.196],
   ['枝雪','让雪停在枝上，也落一点在花尖。',.439,.155,-.051,-.19]
  ]
 },
 {
  key:'bell',name:'檐角铎',mark:'铃',quote:'大雪三日，湖中人鸟声俱绝。',yaw:.157,pitch:.079,
  includes:key=>key==='WindMain',once:true,
  layer:(key,name,k)=>k<=3?0:k===4?1:k<=8?2:k<=16?3:k<=18?4:5,
  steps:[
   ['吊扣','先找出伸向檐底的细杆与顶扣。',.417],
   ['钟壳','上窄下宽，开口向下。',.121],
   ['镶边','用四道金圈分别箍住上下两端。',.028,.083],
   ['点金','八颗圆钉围住铜铃。',-.037,.154],
   ['铃舌','穿入一支小锤，垂在铃口。',-.258],
   ['风板','迎风摆动的菱形片，中间一点朱红。',-.437]
  ]
 },
 {
  key:'pine',name:'雪压松',mark:'松',quote:'湖上影子，惟长堤一痕。',yaw:-.34,pitch:.268,
  includes:key=>key==='Pine0',once:true,
  layer:(key,name)=>({树干套筒:0,斜坡砖:0,分叉:1,圆砖:2,松叶板:3,枝顶雪:4,枝雪:5})[name],
  steps:[
   ['扎根','短斜砖护住根部，层层套筒叠成主干。',-2.26],
   ['分叉','粗枝之上再接细枝。',-.576,.289],
   ['转接','用圆形接口把枝与叶连在一起。',.375,.314],
   ['舒叶','一片片深绿的叶板，朝四周铺开。',1.732,.364],
   ['冠雪','最大的一层雪，覆在树冠上。',3.189,.408],
   ['枝雪','把余下的细长雪片铺在树枝上。',.475,.211]
  ]
 }
]

// Clipped areas are confined to the decorative shell. All scenes, including
// an existing CPU surface, receive the same pigment edit.
export const lacquers=[
 ['孔雀青','077677','053f50','37a492'],['胭脂红','be2832','761d2b','ff8161'],
 ['靛蓝','2855af','182853','69b4fb'],['蜜蜡黄','ed9b13','944122','ffe786'],
 ['月白','efe9d2','607689','ffffff']
]
const rails={舷条:1,蓝边:2,舷钉:3}
export function paintHull(archive,choice){
 const set=lacquers[choice]||lacquers[0]
 const plank=archive.records[archive.info.structures.findIndex(x=>x.key==='Skiff rail')][0]
 const attrs=plank.attributes,mesh=archive.info.structures.find(x=>x.key===plank.name)
 const p=attrs.pigment.array,parts=attrs.piece.array
 const base=archive.enamel??=p.slice()
 const table=set.slice(1).map(t=>[0,2,4].map(k=>parseInt(t.slice(k,k+2),16)))
 for(let i=0;i<parts.length;i++){
  const j=i*4,c=rails[mesh.pieces[parts[i]-1]]
  if(!c||c===3&&base[j]>base[j+1])continue
  const f=c===3?base[j+1]/164:c===2?base[j+2]/80:base[j+1]/118
  for(let b=0;b<3;b++)p[j+b]=set===lacquers[0]?base[j+b]:Math.min(255,Math.round(f*table[c-1][b]))
 }
 attrs.pigment.needsUpdate=true
 return plank
}
