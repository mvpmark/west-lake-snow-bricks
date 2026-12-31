# 湖心亭看雪 · 游玩与制作手册

[返回中文首页](../README.zh-CN.md) · [English](../README.md)

本手册沿用第三卷的制作记录。命令均从仓库根目录运行。网页由 `npm run build` 生成，合卷在 [models](../models/)，底稿在 [art](../art/)。[零件清单](Pieces.csv)可与拼搭台对照。

> **关于独立发行物**　原版说明中的 `Gallery`、`Afterword`、两本 PDF 和影片均属另行发行的配套材料。相关章节供已有这些文件的读者参考。网页构建、原生模型与六景装配不依赖它们。[开卷](开卷.txt)和[归舟](归舟.txt)保存了当时随包附送的两份说明。


张岱在开头写「独往」，在天与云与山与水之间，又数出「舟中人两三粒」。把这两个尺度放在同一座三维的西湖里，就有了这场游戏。

## 第三卷 3.1

从[卷首](https://juewu.vercel.app/)开局，或单独观看[归舟与终章](https://juewu.vercel.app/#ending)。`juewu` 用作网址。网页和卷首沿用《湖心亭看雪 · 积木西湖》。网页不需要单独的密钥、音频服务或地图服务。

只看结尾，在「归舟 · 终章」里点「看终章」。有完整行程时将使用它的副本，否则使用一段示例。试映时的操作不会续写原行程，也不会解锁重游。约四十五秒后，试试点船头，再把火递给舟子。

在本仓库中请先构建游戏，双击 `dist/index.html` 即可打开。下文保留了独立发行物的使用和重建方法。

## 第一次游玩

独立发行包解压后可用现代桌面浏览器打开包根目录的 `Huxinting.html`。也可以把这一个文件作为独立静态站点的 `index.html`。游戏资源全部内嵌，菜单里的外部参考链接在点击时才会访问对应网站。开场若显示「正在备舟」，请等按钮变为「拏舟入雪」或「续前游」。建议开声音，戴耳机留出五分钟。舟子开口后，请再等片刻。

- 拢火、凝望、入席、举盏，按住圆钮，圆弧走满时松手。短按一次自动做完，过程中再点即可停下。
- 拖动转头，轻点两次空白处回正。在「湖上」先选景名，再凝望。顺序和转头幅度会改变舟迹。
- 上岸后按住「踏雪」。松手能站定。看见「辨足迹」「听檐铃」「读柱联」时可在小径上停一停。
- 右上角菜单可选「如何游玩」「取景记」「声音与画面」。关闭「对白配音」后依旧有字幕、配乐与环境声。开启「减少动态」会减轻摇晃，简化飞雪和升空。
- 浏览器允许本地存储时会自动续存。第三卷只读写 `westlake.taoan.v3.` 下的 `journal`、`lake`、`settings` 和 `bench`。第一卷、第二卷的存档可在同站保留。浏览器可能为本地文件单独划分存储空间。清除站点数据、退出无痕窗口或改变文件路径后，原进度可能不可用。设备之间不会自动同步。
- 「带走进度」可以手动接续。在卷首或暂停菜单点「存一份」，保存第三卷的 JSON 文件。到另一台设备，先打开游戏，从卷首菜单进「带走进度」，选中该文件。可以只接续看雪行程，或只接续六套拼搭与船漆。确认前先看两份进度，合卷前可「撤回接续」。浏览器存储不足时，可选「仅本页接续」，离开前请另存一份。
- 文件包含本机的看雪操作、温度与行程、重游入口、船漆、上次拼的套组、背景和两种拼搭进度。音量、对白和画质按当前设备设置。未完成的试拼分支、重游时的相机与临时照片不随文件保存。文件只在本机读写。
- `Entering.mp4` 是 74.5 秒的实机剪辑。前十九秒展示拼搭台，加速了按层搭阁和逐件拼铃的过程。后段从卷首走到归舟，隐藏部分界面，声音按镜头另混。第一音轨含金陵客的问候，切换到第二音轨可保留配乐与环境声，关闭对白。请在 HTML 里体验结尾。
- `Snowbook.pdf` 是 28 页随行册，内有张岱原文、手拼指南、两张导览图、提灯与调焦示例、制图取舍和参考链接。在故事后记前有单独的停读提示。
- `Brickbook.pdf` 是 60 页的数字拼搭册。末页可跳到任一层。图上每条引线都落在该件可见的面上。按套内编号在游戏里查件，或在逐件拼里选中同一层。
- `Gallery/index.html` 是可离线翻阅的三十幅《积木西湖图录》。第 19 至 27 幅有「去拼这套」的入口。点图进入大图，滚轮或双指缩放，拖动看细部。原倍率时可轻扫换页，键盘也可用左右键、`+`、`−` 和 `Esc`。选「存原图」保留该页 PNG。
- 游戏卷首「取景记」与图录右上角都能进「今昔叠图」。游戏文件内已含完整叠图，途中打开会暂停游历。也能单独打开 `Gallery/WestLake.html`。左右拖动分界线，在「湖心岛」和「整座西湖」之间切换。图例可以单独开关，岛上可试不同的水体指数阈值。方向键微调，Home、End 看单层。点「读图与出处」看采样方法，点「存叠图数据」取得实际使用的米制坐标与五组等值线。两张俯视图直接从本卷的 Blender 布景拍摄。

- 「取景记」还提供一座能旋转的湖山沙盘。可直接打开 `Gallery/Relief.html`，也可以在游戏网址末尾加 `#relief`。每格 27.5 米，点击「牵线量距」再选两处。看过结尾后，游戏内的沙盘可以从十五个地名直接进入重游。选「一芥舟」会从开头那片东南水面出发。

| 操作 | 按键 |
| --- | --- |
| 开始、回应、松手、略过可跳转的镜头 | 空格或回车 |
| 选湖上影子、选择炉子位置 | 数字、左右键 |
| 故事中环顾 | W A S D 或拖动 |
| 听雪或睁眼、藏字或恢复 | X、H |
| 全屏、声音、暂停 | F、M、Esc |
| 步游时行走、转头、抬头或低头 | W A S D、左右键、Q E |
| 步游时寻路、停下 | 1 至 6、空格 |
| 泛舟时进退、转舵、环顾 | W S、A D、Q E |
| 泛舟时回正、换机位、调速、舟图 | C、V、R、G |
| 近景重游时查一块积木 | I 后点积木，或回车取中央一件 |
| 沙盘转向、俯看、牵线、地名、复位 | 方向键、V、M、H、数字 0 |
| 泛舟时选去处、收橹 | 1 至 6、空格 |

### 从湖面找到一块砖

重游的前五个机位、步游和泛舟中，点右侧「查件」，再点一块积木。比如在檐铃的下端点一块垂饰，或在梅花上点一片花瓣。拼搭台会显示这块零件的编号、全貌与所在层。「回湖上」保留取景位置。雪地、波光及六套以外的布景不能取出。几枚同模的檐铃和相同的松树可在各自一套中查看。

### 给眼前的积木对焦

重游时点右手边的取景框。打开「调焦」，在照片里轻点或拖动焦点，试试从舟子的斗笠移到船灯。拖动「虚化」滑杆改变景深。也可用方向键移动焦点，按住 Shift 微调，回车确认。选「用这张」后，图笺和净景都会更新。再进调焦可改回「原片」。退出取景会丢弃这次调焦，记得先保存。

取景时在设备内保留当前时刻的色彩和深度。焦面距离沿相机光轴估算，水面按水面本身计算。以八片光圈模拟前后景的虚化，反射、透明光晕和被遮住的部分会有近似。拖动时使用小幅预览，确认后按原分辨率重新计算。

### 拼搭台

[![一芥舟从龙骨到落雪，逐层展开。](images/Keel.jpg)](https://juewu.vercel.app/#kit=boat&split=1)

卷首先去「拼搭台」，也能单独游玩。上方换一套模型，按住拖动可转到底面。滚轮或双指缩放，右键拖动或双指平移。点一块积木会亮起金边，再点同一块可以单看。点背景放回。拉开「拆分层次」可以取景。相机按钮能保存贴有题签的 PNG 明信片。

六套积木允许随时开始。选「按层拼」后，读提示，点选或拖入一组拼件。装错时可以试另一组。选「演示」看一遍不会增加手拼进度。「再拼一次」会重开这套的手拼记录。五种船漆会留在卷首、故事、重游和舟迹笺上。

「逐件拼」另存一份进度。拖右侧或下方的零件到模型上的金圈，或轻点零件或金圈。选「看近些」会对准当前零件，转动时金圈跟着它走。可以挑任一层开始。金色进度是亲手放的，灰色是「补齐本层」放的。撤销补齐时，之前手放的都在。也可以拆开一层重拼。按 1 放一件，V 切近景，Z 撤销，Page Up 和 Page Down 换层。想从最小的一套试起，可用 `#kit=bell&fine=1`，二十件就能装好一枚檐铃。加上 `&layer=4` 会从第四层开始。

| 套组 | 件 | 层 | Blender 展台合拢帧 | 展开帧 | 网址片段 |
| --- | ---: | ---: | ---: | ---: | --- |
| 一芥舟 | 469 | 12 | 1 | 65 | `#kit=boat` |
| 湖心亭 | 6,179 | 13 | 145 | 209 | `#kit=hall` |
| 金陵席 | 342 | 9 | 289 | 353 | `#kit=guest` |
| 一枝梅 | 99 | 6 | 433 | 497 | `#kit=plum` |
| 檐角铎 | 20 | 6 | 577 | 641 | `#kit=bell` |
| 雪压松 | 1,302 | 6 | 721 | 785 | `#kit=pine` |

- 在文件名或游戏网址后加上表中的片段，即可直接进入该组拼搭台。再加 `&split=1` 可以从展开状态开始。也可以用 `#kit=hall&part=3890` 直接定位零件。发行包的 `Pieces.csv` 按套组和层次列出所有编号，首行可用于筛选。
- 在模型右上角点「提灯」，或按 L。轻点画面或拖灯笼移灯，拖动其他地方转动模型。按住 Shift 再按方向键也能移灯。试试把光从瓦脊移到柱脚，再按 S 留一张雪夜明信片。按 Esc 收灯。网址 `#kit=hall&lamp=1` 会带着灯打开清喜阁。
- 「查件」可按层、形状和编号浏览。试在湖心亭输入 3890。选「位置」看它装在哪里，选「本层」看周围的斗拱，选「单件」看底面。同名不一定同尺寸。
- 方向键转动，＋、− 缩放，0 复原，R 转台，S 出图，I 查件，M 声音，方括号切换套组。1 至 3 在手拼时选零件组，在查件时切换视图。Page Up、Page Down 在本层前后换件。Esc 返回上一级。
- 按摆放位置逐件计数，共 52 层、8,411 件。单独的檐角铎也会在阁上重复出现。彩印与它附着的积木共用一个编号。作品有特制异形件和悬空效果，未做实体稳定性验证。与乐高集团无关联。

### 重游

游完后卷首会出现「重游西湖」。八处机位可切换、拖动、滚轮或双指缩放。到「西湖」「苏堤」「孤山」时，点击地名飞近。小瀛洲还有「朱栏」「三潭」「石塔」。从雪汀、清喜阁、檐铃、酒席或芥舟进入「步游湖心岛」，可点地面或地名寻路，也可以用左下角摇杆自由走动，回头看雪盖住脚印。右侧取景框可保存净景和题字图笺。

同样的五个近景可点「泛舟」。在水面上轻点，或在「舟图」上点地名和可达的水域，船会绕过岛岸。途中点「收橹」就能让船借余势滑行。左下角摇杆上下进退，左右转舵。点「舟中」坐上船，点「望舟」看全船。短途默认 4 倍速，长途 12 倍，转弯或靠近时放慢。右下角轻点切换，可以锁定在 1、4、12 倍中的一档。「舟图」金线为已走过的路，虚线随目的地改变。退回观景时结束这次泛舟，重游不会改写故事的舟迹。

默认自动选择渲染方式。硬件加速可用时会用 WebGL 2。也可在「声音与画面」里选「轻量立体」，用 WebAssembly 在 CPU 上绘制。两条路径读取相同的场景与行程，细节层级、阴影、倒影采样和帧率有差异。若手机自带文件预览器只能显示封面，请在浏览器里使用部署入口。

## 拍摄和建模

`Huxinting.blend` 是可编辑布景。打开即对准「梦忆 · 扉页」。用 Blender 4.3.2 打开后按 F12 渲染，支持 OpenImageDenoise 时可勾选降噪。所有几何和材质已在文件中，打开时不依赖脚本。文字编辑器中的「00 · 开卷」列出主场景全部 45 处取景。每隔二十帧会切换绑定相机并调整船位、雾量。第 541 帧的长卷适合 1360 × 2256 竖幅，其余为横幅。

| 帧 | 取景 | 帧 | 取景 |
| ---: | --- | ---: | --- |
| 1 | 清喜阁 · 檐下铃 | 21 | 帐前 · 柱联 |
| 81 | 岛屿 · 俯视 | 101 | 水系 · 西湖全图 |
| 121 | 初至 · 问津 | 261 | 金陵客 · 大喜 |
| 281 | 三大白 · 壶中天 | 521 | 梦忆 · 扉页 |
| 641 | 十锦塘 · 断桥 | 681 | 苏堤 · 压堤桥 |
| 781 | 北山 · 保俶塔 | 801 | 南屏 · 雷峰旧塔心 |
| 821 | 三潭 · 漏月 | 841 | 放生池 · 朱栏 |
| 861 | 小瀛洲 · 湖中有湖 | 881 | 梅下 · 一枝春 |

- 主场景每单位一米。布景在湖心亭的建筑轴系内建模，父级把场景转到东、北、上的地理坐标。许多对象共享网格，在 Blender 内单改一株树时可先复制对象数据。
- 保留网格自定义属性、逐点颜色 `Tint`、向量属性 `Response` 和跟随标记 `track`。可调两位说话人物的「语 · Jaw」形态键。舟橹和手臂联动、抬肘、举盏、酒液、下颌、声场、脚印、雪花和镜头交互在网页运行时求解。
- 主场景有 11,486 个对象。含 `Piece` 编号的网格按物体实例累计 60,560 个拼件位置，其中有为实时动作预备的隐藏件。网页读取 159 份几何、10,841 条摆放记录和 27 盏灯。表面颜色、凹凸钉、圆孔和手绘纹样随模型导出。
- 五景底稿合计 20,782 个对象、6,883 份网格数据。按网格去重计 1,623,089 个多边形。「台 · 六组积木」里可以按编号逐件选取，24 帧每秒，每套占 144 帧。移动记录在增量位置 `delta_location`。同模零件可以共享网格和运动曲线，单改一件时请先把相关数据转为单用户。切到「印 · 四枚珐琅积木」可查看最后一幕的按键。
- 全景中的 `Piece` 为每份网格内从 1 起的局部编号，`part_list` 保存对应名称。展台内的 `part_id` 是整套积木的编号，与网页「查件」和明信片一致。可以在大纲视图搜 `湖心亭 #3890`。
- 本卷用今天的骨架帮助想象明末的雪夜。湖心岛岸形、现存建筑轮廓与朝向、堤桥、水系、塔位来自现代地图，远山据高程，卫星景用来辨认岛与水。清喜阁的外观、山上台阶、建筑装饰、衣饰与雪夜路线是创作。[详细取舍、用图与署名](../research/依据与取舍.md)。

- 「盘 · 积木西湖」是单独的小比例沙盘，X 东 Y 北，一格为 8 毫米。第 1 帧看全貌，49 帧正北俯看，从第 97 帧起每 48 帧换一处微缩景点。可在编辑模式移动湖岸、积雪和山林的点，或在物体模式选择地标的父物体。50,259 个造型单元包括 49,528 个几何节点实例及 731 个独立形体，方砖与圆钉分开计数。这个量不能与六组积木的零件总数相加。

## 复现网页

在源码目录执行以下命令。发行包中这个目录叫 `Source`。已在 Node.js 24、npm、Linux 下验证。安装依赖需要网络或已有的 npm 缓存。重建网页只需要这里的源码和内置素材。

```sh
npm ci
npm run build
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

本地访问 [http://127.0.0.1:8080/](http://127.0.0.1:8080/)，或直接打开 `dist/index.html`。与前两卷同站部署时把它放在 `v3/index.html`，保留站点主页和 `v2/`。配套图录可选。把完整 `Gallery` 目录、`Entering.mp4` 与 `Snowbook.pdf` 都放在该文件旁边，访问 `v3/Gallery/` 即可。

### 发布单文件

线上版本使用 `juewu` 作为网址前缀，独立部署时可自行选名。源码部署可以用 `npm run build` 构建，公开输出目录为 `dist`。已有成品时也可直接发布只含 `index.html` 的文件夹。

若上传服务只能逐个接收小文件，运行 `npm run stage`。它将成品按 Brotli 压缩和分片，生成 `work/u0/files.json`。只上传清单列出的文件，以 `node assemble.cjs` 作为构建命令，公开目录设为 `site`。脚本会核对完整页面的 SHA-256。此方式不需要把 Blender 工程或录影片段公开。

### 检验

`npm test` 检查地图与镜头、岛上行走、六处停舟点的 30 条有向航线与手动操舟、剧情的全部 24 种凝望顺序、存档与中断、对白时序、形态键数据和结尾逻辑。浏览器测试用 Playwright，默认选择系统 Chromium 或 Playwright Chromium。必要时可先运行 `npx playwright install chromium firefox webkit`。也可通过环境变量 `CHROME` 指定 Chromium 的可执行文件。

```sh
node tests/stream.mjs
node tests/dubbing.mjs
node tests/reading.mjs
PRODUCTION=1 ALL=1 node tests/workshop.mjs
PRODUCTION=1 ALL=1 node tests/catalogue.mjs
PRODUCTION=1 node tests/kitlinks.mjs
PRODUCTION=1 MOTION=1 node tests/fitting.mjs
PRODUCTION=1 ALL=1 MOTION=1 node tests/lantern.mjs
PRODUCTION=1 node tests/finishes.mjs
PRODUCTION=1 node tests/transfer.mjs
PRODUCTION=1 QUOTA=1 node tests/transfer.mjs
PRODUCTION=1 node tests/iris.mjs
PRODUCTION=1 MOTION=1 node tests/mechanism.mjs
FF=1 node tests/album.mjs ../Gallery/index.html
FF=1 node tests/compare.mjs ../Gallery/WestLake.html
PRODUCTION=1 node tests/registration.mjs
PRODUCTION=1 node tests/relief.mjs
PRODUCTION=1 QUICK=1 node tests/scene-piece.mjs
node tests/visibility.mjs
PRODUCTION=1 node tests/voyage.mjs
PRODUCTION=1 LOCAL=1 FF=1 KEYS=1 QUICK=1 node tests/voyage.mjs
PRODUCTION=1 TOUCH=1 W=390 H=844 node tests/voyage.mjs
node build.mjs --qa
VIEWS=1 TOUCH=1 node tests/mechanism.mjs
node tests/hearing.mjs
node tests/reading.mjs
node tests/shore.mjs
node tests/island.mjs
W=390 H=844 TOUCH=1 node tests/ferry.mjs
WK=1 LOCAL=1 TOUCH=1 W=390 H=844 node tests/montage.mjs title night look1 release bell surprise boatman mirror
```

有前两卷时可运行 `node tests/editions.mjs /path/to/BuXiZhou.html /path/to/previous/Huxinting.html dist/index.html`。在独立的临时浏览器中同站交替载入三卷，分开改动声音设置、暂停和续玩，再核验各自的存档。测试只读取前两卷文件。

测试版保存在 `work/preview/index.html`，仅它开放测试入口。录制实机节选用 `tests/cut.sh` 文件头所列命令，需要 FFmpeg、NumPy、SciPy 和 Pillow。重新排随行册请用 `node tests/temperature.mjs` 和 `python3 docs/booklet.py`，另需原图目录 `Gallery` 和 `Afterword`、下述字体、ReportLab、ImageMagick 和 contourpy。运行 `python3 tests/snowbook.py work/book/Snowbook.pdf ../Afterword` 验证页链、章节、文字范围和两幅图版的引线，需 PyMuPDF 与 Pillow。用 `blender -b ../Afterword/Inside.blend --python-exit-code 1 -P tests/callouts.py` 核对九个标注指到的零件。

### 复现逐层拼搭册

在源码目录运行 `mkdir -p work && node art/cabinet.mjs`，核对生成的 `work/Pieces.csv` 与 `docs/Pieces.csv` 一致。再运行 `node docs/diagrams.mjs` 和 `python3 docs/assembly.py`。需要下述字体、原图目录 `../Gallery`、fontTools、ImageMagick 和 ReportLab。输出为 `work/manual/Brickbook.pdf`。每层依次绘制现有构件、本层或局部和若干样件，引线用当前观察角度下读出的零件编号和像素位置计算。排版时再核对套名、层名、数量、编号与清单。安装 PyMuPDF 后，可用 `python3 tests/manual.py` 检查页面、书签、插图和跳转。

### 更新图录

改动图题、说明或图版后，执行 `node docs/album.mjs`。它会读取 `../Gallery` 中的 PNG，在 `work/Album` 生成带内嵌缩略图和字体的 `index.html`。也可用环境变量 `STILLS` 指向其他原图目录。把新页面放回同组 PNG 旁边。若有新增汉字，请先用下文相同的字体原件执行 `python3 docs/gallery_font.py`，需要 fontTools 与 Brotli。生成缩略图需要 ImageMagick 的 `convert` 与 `identify`。

图版说明中的帧号可以在 Blender 中找到。当中「清喜阁」单独显示建筑，隐藏庭院与人物，重新居中，另布漫射光。题为「泛舟」「步游」「重游」的画面和留笺取自实际游戏。「岛与水的边界」是卫星图与地图的对照，图面保留拍摄日期与署名。

### 复现湖山沙盘

`node docs/relief.mjs` 生成可离线打开的 `work/Album/Relief.html`，游戏构建会自动嵌入同一页面。几何由 `game/relief/blocks.js` 构造，`art/site/relief.bin` 和 `relief.json` 已附。若修改了沙盘绘图程序，用 Zig 0.14.1 执行 `sh art/relief.sh`。网页沙盘使用正交投影和单独的深度缓冲。山地取自经过调整的地表模型，默认竖向约四倍，滑块范围一至八倍。桥塔等地标放大，水色不表示深度。

### 复现今昔叠图

执行 `node docs/westlake.mjs` 将已附的两个尺度、四个图层与矢量数据排入 `work/Album/WestLake.html`。此页单独可用，比对时不从网络载入图块。图层内嵌，外部参考、游戏、图录和随行册链接指向各自的位置。构建游戏时，`build.mjs` 从同一来源内嵌叠图，只有点开它时才解读这部分图文。若要重做图层，步骤如下。

1. 两处画框保存在 `docs/framing.json`。以现代亭址为原点，向东为横轴，向北为纵轴。使用仓库内附的五景底稿，执行 `blender -b art/Huxinting.blend -t 4 --python-exit-code 1 -P docs/orthographic.py`。它会在当前进程中重定向第 81 和 101 帧的正交相机，核对相机四角的米制坐标，输出至 `work/alignment`，保留原工程。支持降噪时可在命令前加 `SNOW_DENOISE=1`。随后执行 `node docs/westlake.mjs`，需要 ImageMagick。
2. 卫星资料的出处与获取方法见[资料说明](../research/依据与取舍.md)。`python3 docs/survey.py` 读取 `work/source` 中配准的 `visual.tif`、`green.tif`、`nir.tif`。需要 `research/requirements.txt` 所列环境。真彩色图按每个目标像素中心反算原观测位置，用最近邻显示。图面 PNG 的边界写入同组 JSON。阈值与交并比一律在原始十米网格计算。
3. 重新生成页面后，把 `work/Album/WestLake.html` 和图录的 `index.html` 放在一起。地图署名、使用条件与可导出的矢量数据附在页面内。

### 重新导出模型

五景底稿在 [art/Huxinting.blend](../art/Huxinting.blend)，六景成品在 [models/Huxinting.blend](../models/Huxinting.blend)。后续修改请针对副本。

```sh
test -f art/Huxinting.blend
blender -b art/Huxinting.blend --python-exit-code 1 -P tests/native.py
blender -b art/Huxinting.blend -t 4 -P art/plate.py -- 梅下 Plum 1920 1184 18
SNOW_STUDY=1 blender -b art/Huxinting.blend -t 4 -P art/plate.py -- 清喜阁 Pavilion 1920 1184 16
```

渲染输出在 `work/look-Plum.png` 与 `work/look-Pavilion.png`。支持 OpenImageDenoise 的 Blender 可在命令前加上 `SNOW_DENOISE=1`。单独显示建筑仅影响当次渲染，原工程内容不变。

`npm run models` 会用建模脚本和 `art/site` 中的本地数据重新生成 `art/Huxinting.blend`，会覆盖同名文件。手工修改后的工程可直接导出，跳过该命令。导出器读取原有网格、材质编号、轴心和实例，不会自动转换任意新增的节点材质。

```sh
mkdir -p work
g++ -std=c++17 -O3 -fPIC -shared -fopenmp art/occlusion.cpp -lembree4 -o work/bake.so
RAYS=64 npm run export
node art/pack.mjs
npm run build
```

上面第二行可选，需 Embree 4 头文件和库。未启用时跳过顶点遮光与接触阴影烘焙，成片使用了烘焙。若改动 CPU 渲染器，可用 Zig 0.14.1 执行 `sh art/software.sh`，然后重新打包网页。取景调焦单独用同版本 Zig 执行 `sh art/iris.sh`。

### 从建模脚本重建五个场景

只在要从零建模时使用 `npm run models`，然后运行上面的导出和封包命令。主场景与四枚珐琅积木会一同生成。`npm run cabinet` 在导出后构建第三个场景。它读取已更新的 `static/huxin.snow` 和 `static/lake.wasm`，把网页中的六套组装姿态写入 `work/assembly.json`，拆分源网格，设置各自的局部原点，绑定镜头和曲线。新副本通过原生检查后会替换工程。已有展台的工程无需重复执行这一步。

在第三个场景生成后，`npm run relief` 通过 `art/relief.mjs` 把同一套沙盘数据写入 `work/lake-table.bin` 和 `work/lake-table.json`，然后由 `art/relief.py` 添加第四个场景。接着运行 `npm run epilogue`，由九次真实转换生成第五场景的动画，并导出 `static/heart.gear`。最后运行 `npm run build`。这些命令只用于重建，成品已含五个场景。

用 `blender -b art/Huxinting.blend --python-exit-code 1 -P tests/native.py -P tests/dial.py` 检查成品。动画测试会遍历全部 625 帧，检查轮轴、指针与关键帧时序。轮齿间隙的检测在 `npm test` 中独立进行。

用官方 bpy 4.3 的 Python 环境可按下列方式拍摄两套展台。
```sh
python art/tabletop.py art/Huxinting.blend 1,65,145,209 1920 1224 10
STAGE="机 · 一念" LABEL=Instrument python art/tabletop.py art/Huxinting.blend 1,529 1884 1560 12
```

横幅、长卷和珐琅按键已随包附在 `static/`。若重画封面，使用主时间线 521、541 帧。船色分层用相同的镜头执行 `python art/lacquer.py`，需要 bpy 4.3、Node.js 与 ImageMagick。输出八幅含透明通道的 WebP，分别供四种新船漆的横幅与竖幅使用。原色保留在底图中。改变相机位置后还需重新测量 `game/weather.js` 中的灯位。第三个场景的帧对应上方拼搭台表格。

### 字体与声音

- 修改正文后用 Python 与 fontTools、Brotli 执行 `python3 art/fonts.py`。完整字体原件取自 [马善政](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 和 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc)，分别放为 `work/brush.ttf` 和 `work/NotoSerifSC.ttf`。柱联另用 [芫荽](https://github.com/ButTaiwan/iansui) 的 `work/Iansui.ttf`，`art/inscribe.py` 生成闭合轮廓，需 Shapely 2.1 或更新版本。发行包已含所需字形、轮廓及 [许可](../licenses/)。
- 金陵客和舟子的两句原文由 Gemini 3.8 Flash TTS 合成，分别选用 Iapetus 和 Algenib。`art/voices` 里有两段选定的原声，`python3 art/speech.py` 用 NumPy、SciPy 与 FFmpeg 做停连、音量、空间反射和每秒 48 帧的口型曲线。配乐与环境音沿用 Sound 生成的原素材，剪辑步骤见 `art/audio.sh`。发布的 12 个 MP3 与口型数据足够重建网页。游戏全程在本地播放，无需调用语音服务。
- 网页使用 Three.js、meshoptimizer、fflate。各项许可见 `licenses` 和游戏菜单。© OpenStreetMap contributors，衍生地图数据采用 ODbL 1.0。地形及卫星影像署名详见 [依据与取舍](../research/依据与取舍.md)。

## 终章的制作与验收

保留 `art/Huxinting.blend` 的五场景原件。在仓库根目录执行 `npm run orbit`，用 Blender 4.3.2 生成 `work/turn/OneLake.blend` 及合并六景的 `work/turn/Huxinting.blend`。脚本校验 627 帧联动、十次试拨、取景范围与内嵌卫星纹理，另行检查旧五景。已附网页用的独立投影图层。重新投影可在带 OpenImageDenoise 的版本中运行 `PLATES=all SAMPLES=20 blender -b -t 4 --factory-startup --python-exit-code 1 -P art/armillary.py`，需备 ImageMagick。采样见[影像与坐标](../research/依据与取舍.md#终章的卫星底图)。

```sh
node build.mjs --qa
node tests/faceplate.mjs
QUICK=1 TOUCH=1 W=390 H=844 node tests/orbit.mjs
QUICK=1 PLAYED=1 node tests/orbit.mjs
PRODUCTION=1 HEAR=1 node tests/orbit.mjs
PRODUCTION=1 node tests/pacing.mjs
```

若另有第三卷 3.0 的成品，可用 `node tests/cover-compare.mjs 原版路径` 比较卷首。检验时关闭动态雪层，两版使用同一窗口尺寸、语言与字体。

实录为 1,920 × 1,080 像素，每秒 24 帧。见 `tests/ending.sh` 开头四步。录制使用游戏自身的三维渲染器，隐藏顶部操作栏，在固定时刻按住、放手、递火，另加开闭场淡化和数据署名。两条可选音轨以游戏的声音引擎离线录出。切换到第二条可不听人声。

用 `python3 tests/check-cut.py` 检查时间、两条音轨和逐帧解码。准备好游戏、两个模型及实录后，在干净的源码提交上执行 `python3 tools/edition.py`，将发行包与 SHA-256 校验文件放入 `work/package/`。两个 Python 步骤均使用 Python 3.12，实录检查还需要 NumPy 和 FFmpeg。

## 舟子说完以后

[创作札记与状态转换](余温.md) 涉及结尾，建议玩过再读。

点「试拼一念」再点「看机芯」。船头指着当前的印，明亮的细环预告下一步。点三只条件键或按 1、2、3，看金环和回应如何改变。也可以直接点印，试探一步可达的结果。拨下红键、拉动摇柄或按空格，结果才接入临时路径。回到平面图，仍从刚才那一步继续。

- Z 退一步，R 重置。V 从上往下看，L 拆开或合拢，0 回正。方向键转台，滚轮或双指缩放，右键拖动或双指平移。M 切换声音，Esc 返回。
- `Afterword` 里有两张透明背景图与单独的 `Inside.blend`。也可在总工程中选「机 · 一念」。从第 1 帧播放，第 433 帧停在最后一次试拨。第 529 帧拆开，第 625 帧合拢。场景的「试拨」属性收录每一刻的输入与输出。轴上的小舟、四枚印与五只轮均可单独编辑。
- 改动印字后可用 `python3 art/inscribe.py --dial` 更新 `art/dial-ink.json`。联动关系见 `art/dial.py`。本机芯为数字演示，未测试实物承载、公差与装配。
