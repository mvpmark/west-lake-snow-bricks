# 湖心亭看雪 · 积木西湖

[English](README.md) · **简体中文**　|　**[拏舟入雪](https://juewu.kapitec.app/)** · [备用入口](https://juewu.vercel.app/) · [直达终章](https://juewu.kapitec.app/#ending) · [终章备用入口](https://juewu.vercel.app/#ending)

**[阅读公众号全文 · 18 张配图](docs/article.zh-CN.md)**　·　**[观看完整视频 · 5:46](https://cdn.jsdelivr.net/gh/mvpmark/west-lake-snow-bricks@ff44583d280a66afd740960fea872ec9a59984ac/docs/media/bilibili.mp4)**　·　[下载 MP4](https://raw.githubusercontent.com/mvpmark/west-lake-snow-bricks/main/docs/media/bilibili.mp4)　·　[离线图文 HTML](docs/article.zh-CN.html)

[![点击观看《湖心亭看雪》B 站横屏完整版，中文双人对谈，5 分 46 秒。](docs/media/bilibili-cover.jpg)](https://cdn.jsdelivr.net/gh/mvpmark/west-lake-snow-bricks@ff44583d280a66afd740960fea872ec9a59984ac/docs/media/bilibili.mp4)

点击封面播放 B 站横屏讲解片，中文双人对谈，960 × 540，17.5 MB。在线播放由 jsDelivr 读取 GitHub 仓库中的同一份视频。克隆仓库后，打开 [docs/video.html](docs/video.html) 即可离线观看。

网页游戏另有独立音轨，金陵客与舟子的可选对白由 Gemini TTS 合成，配乐和环境音来自 Sound。

张岱说自己「独往」。几行之后，他望向白茫茫的湖面，数出「舟中人两三粒」。一个人站在哪里，才能把自己也看成其中一粒？

**第三卷 3.1** 把这个问题放进一程约五分钟的夜航。拢炭，过湖，上亭，与金陵客饮三大白。第一杯看见自己的手。第二杯从对座望来，才看清自己也是从风雪里走进来的一位客人。到第三杯，主客都在一张毡上。

## 第一次游玩

[![舟头一盏灯。隔着积雪的湖面，能看见湖心亭檐下的灯火。](docs/images/cover.jpg)](https://juewu.kapitec.app/)

1. 点「拏舟入雪」。按住圆钮，等圆弧走满再松手。轻点一次也能自动做完，键盘可用空格或回车。
2. 拖动环顾，轻点两次空白处回正。在湖上选一处景，再凝望。上岸后按住「踏雪」，途中可辨足迹、听檐铃、读柱联。
3. 舟子说完以后，留在船上等一等。若只想看[终章](https://juewu.vercel.app/#ending)，点「看终章」。有完整行程时会取用副本，否则用示例行程。试映不会改动原存档。

在「声音与画面」里可关闭「对白配音」，字幕、配乐和环境声依旧保留。可选「减少动态」，也可切到「轻量立体」，由 WebAssembly 在 CPU 上绘制。两个网址各有自己的本地存档，换设备或换入口请用「带走进度 → 存一份」。

| 亭内，酒炉正沸 | 亭外，拆开重檐 |
| :---: | :---: |
| ![金陵客对坐，童子在炉边温酒。](docs/images/Jinling.jpg) | [![清喜阁的瓦面、斗拱与立柱逐层展开。](docs/images/Joinery.jpg)](https://juewu.vercel.app/#kit=hall&split=1) |

## 先拼一枚檐铃

六套积木共有 **8,411 件**。卷首可独立进入「拼搭台」，也可从下表直达。拖动转台，滚轮或双指缩放。逐件拼时按 **1** 安放，按 **V** 看近些，按 **Z** 撤销。想看看灯光沿着瓦脊走的样子，打开湖心亭，拖动提灯。

| 套组 | 件数 | 层数 | Blender 展台合拢帧 → 展开帧 |
| --- | ---: | ---: | ---: |
| [一芥舟](https://juewu.vercel.app/#kit=boat&split=1) | 469 | 12 | 1 → 65 |
| [湖心亭](https://juewu.vercel.app/#kit=hall&lamp=1) | 6,179 | 13 | 145 → 209 |
| [金陵席](https://juewu.vercel.app/#kit=guest) | 342 | 9 | 289 → 353 |
| [一枝梅](https://juewu.vercel.app/#kit=plum) | 99 | 6 | 433 → 497 |
| [檐角铎](https://juewu.vercel.app/#kit=bell&fine=1) | 20 | 6 | 577 → 641 |
| [雪压松](https://juewu.vercel.app/#kit=pine) | 1,302 | 6 | 721 → 785 |

试着打开[湖心亭第 3890 件](https://juewu.vercel.app/#kit=hall&part=3890)，对照[零件清单](docs/Pieces.csv)，再在 Blender 大纲视图搜索 `湖心亭 #3890`。同种造型在不同位置出现，按实际摆放逐件计数。沙盘与终章机芯另计。

<details>
<summary><strong>舟子说完以后 · 状态机的读法</strong>（含结尾）</summary>

> 惟長堤一痕，湖心亭一點，與余舟一芥，舟中人兩三粒。

镜头从船上升起，转至正北，与今天的西湖卫星影像合拢。岸上一粒粒积木隆起，轮盘合上，湖形的空处仍然透出湖水。四枚字钉记住看过的景，四枚方印记住当时怎样回应。同一片雪，下一次再看，手上的事可能已经不同。

| 湖面与卫星影像重合 | 归舟后的可操作机芯 |
| :---: | :---: |
| ![一颗颗凸钉在湖岸合拢，留下西湖形状的空处。](docs/images/satellite.jpg) | ![小舟指向四枚方印，机芯旁浮现「应无所住而生其心」。](docs/images/ending.jpg) |

*Contains modified Copernicus Sentinel data 2024. 地图轮廓 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。*

游戏借一个动作来读「应无所住而生其心」。炭火将熄，手还按着，是在照料。火已经旺了，舟子却在搓手。此时一直按着，眼前的新事就被挡住了。松开手，炉子仍然热着，正好可以递到另一个人手里。

[转移函数](game/heart.js)采用米利型有限状态机。船的位置、炉温和相遇的经过由世界保存。状态机只记此刻与手上之事的关系。输入由眼前的请求、动作、手上的事是否完成组成。每次转换都给出下一状态和这一刻的作用。

| 此刻 | 手上发生的事 |
| --- | --- |
| 照见 | 手空出来，可以看见新的请求。 |
| 应缘 | 正在照料眼前的事。 |
| 系于相 | 旧事还握在手里，遮住了新请求。 |
| 守白 | 只求眼前空白，连请求也一同遮住。 |

没有一个格子叫作通关。点「试拼一念」，只换一个条件，就能对照另一条走法，原行程照旧。[组合测试](tests/heart.test.mjs)覆盖 40 种配置 × 5 个动作 × 35 种请求 × 2 种完成情况。可接着读[创作札记《余温》](docs/余温.md)，或查看[行程](game/passage.js)、[分支推演](game/possibility.js)与[终章](game/ending.js)。

</details>

## 在本地运行

已用 **Node.js 24** 和 npm 在 Linux 验证。重建网页只需仓库内附的处理后素材和 npm 依赖，无需安装 Blender、配置密钥或连接地图服务。

```sh
git clone https://github.com/mvpmark/west-lake-snow-bricks.git
cd west-lake-snow-bricks
npm ci
npm run build
npm test
```

直接打开 `dist/index.html` 即可离线游玩。也可以运行 `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist`，访问[本地页面](http://127.0.0.1:8080/)。静态部署只需发布 `dist/`。模型、字体、声音、着色器、WebAssembly 和地图全部由 [build.mjs](build.mjs) 嵌入单页。[game/](game/) 包含剧情、WebGL 2 渲染和交互界面，[art/](art/) 包含建模脚本和软件渲染器源码。

浏览器测试可用 `npx playwright install chromium` 安装 Chromium，或通过 `CHROME` 指定现有程序。构建后在仓库根目录执行以下命令。

```sh
PRODUCTION=1 HEAR=1 node tests/orbit.mjs
PRODUCTION=1 TOUCH=1 W=390 H=844 node tests/voyage.mjs
```

## 打开 Blender 布景

使用 **Blender 4.3.2**。克隆仓库或下载下表的原始文件，打开场景无需执行脚本。主场景第 **521** 帧是卷首，第 **81** 帧俯看全岛，第 **261** 帧可见亭中相迎。

| 文件 | 内容 |
| --- | --- |
| [models/Huxinting.blend](models/Huxinting.blend) | 六景合卷。主场景有 45 处取景，另有珐琅按键、六套积木展台、湖山沙盘、「机 · 一念」和「轮 · 一湖」。 |
| [models/OneLake.blend](models/OneLake.blend) | 独立终章。707 个构件，内嵌卫星纹理，24 帧每秒，共 627 帧。 |
| [art/Huxinting.blend](art/Huxinting.blend) | 导出与装配脚本使用的五景底稿。请和六景合卷分开存放。 |

```sh
# 已执行 npm ci，且命令行可调用 blender
npm run orbit
# 从游戏网格重新导出六套积木清单
node art/cabinet.mjs
```

前一条命令生成并验证 `work/turn/OneLake.blend` 和 `work/turn/Huxinting.blend`，后一条生成 `work/Pieces.csv`。另有从零建模的 `npm run models`，它会**覆盖五景底稿**，请在独立副本中运行。详细步骤见[游玩与制作手册](docs/handbook.zh-CN.md)，包括布景导出、图层渲染、字体、配音、制图与测试。

## 依据与取舍

- 底本为张岱[《湖心亭看雪》](https://zh.wikisource.org/wiki/湖心亭看雪)，参读[《西湖梦寻》卷三](https://zh.wikisource.org/wiki/西湖夢尋/卷3#湖心亭)。原文止于舟子的独白。递火是游戏续笔，以[《金刚经》](https://zh.wikisource.org/wiki/金剛般若波羅蜜經_%28鳩摩羅什%29)读这一刻，是本作的创作选择。
- 岛岸、堤桥与现存亭阁轮廓依据现代地图。行舟路线、明末建筑细节、服饰与雪夜布景是艺术推想。终章叠合 2024 年 3 月 3 日 Sentinel-2A 的 51RTP 影像，每像元 10 米，无法分辨舟中人。可打开[湖山沙盘](https://juewu.vercel.app/#relief)，参阅[调查与精度说明](research/依据与取舍.md)。
- 金陵客与舟子的可选对白用 Gemini TTS 合成，分别采用 Iapetus 与 Algenib。配乐和环境音来自 Sound。仓库含选用的两段对白原声、游戏音频和口型曲线。仓库附独立的 5 分 46 秒讲解片。原版终章影片、未剪辑的原始音频和旧版独立图册未收录。
- [署名与权利说明](CREDITS.md) · [第三方许可](licenses/) · [地图处理脚本](research/)。本作与乐高集团无关联。数字异形件未经实体拼搭与承重验证。仓库没有为整个项目授予统一许可。
