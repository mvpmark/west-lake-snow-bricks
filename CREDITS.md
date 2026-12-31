# Credits and rights · 署名与权利说明

[English overview](README.md) · [中文概览](README.zh-CN.md) · [逐项资料与取舍](research/依据与取舍.md)

This is an independent digital game. Public access to this repository does not grant a blanket license to copy, republish or commercialize its code, art, audio or models. The separate terms of each third-party component continue to apply.

本仓库公开供查阅。作者没有对整套代码、美术、声音和模型授予统一的再发布或商用许可。下列第三方材料保留各自的权利和许可。古籍原文、开放数据和第三方软件按各自适用的条件使用。

## Text and staging · 文本与改编

- Zhang Dai, [《陶庵梦忆·湖心亭看雪》](https://zh.wikisource.org/wiki/湖心亭看雪) and [《西湖梦寻》卷三](https://zh.wikisource.org/wiki/西湖夢尋/卷3#湖心亭). The game adapts the essay in simplified Chinese and paces punctuation for the screen. The alternate viewpoints, snow route, gestures and the act of offering warmth are staged for this edition.
- [《金刚般若波罗蜜经》](https://zh.wikisource.org/wiki/金剛般若波羅蜜經_%28鳩摩羅什%29), Chinese translation attributed to Kumārajīva. The machine is a playable interpretation. It makes no claim about Zhang Dai’s intentions or a player’s spiritual attainment.
- 「独往」和「舟中人两三粒」见张岱原文。杯盏间的视角变换、递炉与状态机出自本作。现存亭阁和旧影仅供观察，未附旅行照片或商业地图瓦片。本作与乐高集团无隶属、授权或赞助关系。The LEGO Group has no affiliation with this project.

## Geography · 地理数据

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived vector database is made available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [art/site/](art/site/) for the lake, modern features, bridges, channels, orbit outlines and map geometry and cell classifications of the relief table. The [processing scripts](research/) and [navigation generator](art/channels.py) accompany the data.
- Contains modified Copernicus Sentinel data 2024. Source [Sentinel-2A L2A, 51RTP, 3 March 2024](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2A_51RTP_20240303_0_L2A) via Element 84 Earth Search. Cropped, reprojected and color-adjusted for the finale, the calibration plots and the relief table. The measured resolution is 10 m per pixel for the bands used. The boat, people, glints and traces in the finale are drawn by the game.
- Terrain and its renderings produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. All rights reserved. [DEM source](https://registry.opendata.aws/copernicus-dem/) · [Terms and attribution](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM).
- 坐标原点取现代湖心亭图斑质心，局部等距方位投影，向东为 X，向北为 Y。湖岛线形依据现代地图，卫星影像用于校对水陆和终章叠合，远山据现代地表高程概括。明代雪景属于艺术重构。数据不供航行、测绘或建筑修复。详见[出处、方法及局限](research/依据与取舍.md)。

## Sound and image · 声音与图像

- The two synthetic Mandarin takes are [Iapetus](art/voices/Iapetus.wav) for the Jinling guest and [Algenib](art/voices/Algenib.wav) for the boatman, generated with Gemini TTS. [Speech processing](art/speech.py) creates the playback files and [48 Hz lip curves](game/dialogue.json). Sound generated the music and ambience. The [mixing recipe](art/audio.sh) refers to original session WAVs outside this repository. All twelve [playback tracks](static/audio/) are included.
- 金陵客与舟子均采用合成声音。播放器可单独关闭对白配音。游戏运行和网页打包均无需调用音频服务。首页插图取自本作卷首、Blender 图录与终章实机画面。图中的卫星和地图内容适用上方的署名与许可。

## Runtime and fonts · 运行库与字体

- [Three.js](licenses/three.txt) · [meshoptimizer](licenses/meshoptimizer.txt) · [fflate](licenses/fflate.txt). Package versions and development dependencies are recorded in [package-lock.json](package-lock.json).
- Ma Shan Zheng [马善政](licenses/brush.txt), [Noto Serif SC](licenses/serif.txt), [Iansui 芫荽](licenses/iansui.txt) and the [booklet type notice](licenses/booklet-serif.txt). Font software is covered by the included SIL Open Font License notices. For subsetting and lettering, see [art/fonts.py](art/fonts.py), [art/inscribe.py](art/inscribe.py) and [docs/gallery_font.py](docs/gallery_font.py).
