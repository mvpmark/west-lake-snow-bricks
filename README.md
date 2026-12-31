# West Lake in Snow · 湖心亭看雪

**English** · [简体中文](README.zh-CN.md)　|　**[Play in your browser](https://juewu.kapitec.app/)** · [Mirror](https://juewu.vercel.app/) · [Skip to the finale](https://juewu.kapitec.app/#ending) · [Finale mirror](https://juewu.vercel.app/#ending)

**[Read the WeChat article in Chinese · 18 illustrations](docs/article.zh-CN.md)**　·　**[Watch the full video · 5:46](https://cdn.jsdelivr.net/gh/mvpmark/west-lake-snow-bricks@ff44583d280a66afd740960fea872ec9a59984ac/docs/media/bilibili.mp4)**　·　[Download MP4](https://raw.githubusercontent.com/mvpmark/west-lake-snow-bricks/main/docs/media/bilibili.mp4)　·　[Offline article](docs/article.zh-CN.html)

[![Watch the full 5:46 video in Mandarin. The brick pavilion opens to reveal its layers.](docs/media/bilibili-cover.jpg)](https://cdn.jsdelivr.net/gh/mvpmark/west-lake-snow-bricks@ff44583d280a66afd740960fea872ec9a59984ac/docs/media/bilibili.mp4)

Select the cover to watch a two-person conversation in Mandarin. This widescreen Bilibili edition (960 × 540, 17.5 MB) streams from the GitHub file via jsDelivr. To watch offline after cloning, open [docs/video.html](docs/video.html).

The game has its own soundtrack, with optional Gemini TTS dialogue and music and ambience created with Sound.

Zhang Dai says he went alone. A few lines later, looking out over the white lake, he counts “two or three grains” in his boat. Where would you have to stand to see yourself as one of them?

**V3.1** is a five-minute interactive reading of *Watching Snow at the Lake Pavilion*. You tend a brazier, cross Hangzhou’s West Lake, then drink three cups with two strangers from Jinling. With each cup the eye moves. By the second, you are the stranger arriving out of the snow.

The game is in Chinese. The models, scripts and source for the self-contained browser edition are here. No account, API keys or live map service are needed to play.

## Take the boat

[![The opening view of West Lake. A lantern glows at the bow of a small brick boat in front of a snow-covered island.](docs/images/cover.jpg)](https://juewu.kapitec.app/)

1. Choose **拏舟入雪**. Hold the round control and let go when the circle fills. A single tap completes the same gesture. Space and Enter also work.
2. Drag to look around. On the water, choose a sight and linger. On land, hold **踏雪** to walk. Look for tracks, a bell under the eaves and the couplet on the pillars.
3. After the boatman speaks, stay with the boat. For a short visit use [the finale](https://juewu.vercel.app/#ending) and press **看终章**. It uses a copy of a finished trip or a sample journey and leaves your save intact.

**声音与画面** controls sound and motion. Turn off **对白配音** to keep subtitles, music and environmental sound. **轻量立体** switches to the WebAssembly software renderer. Browser saves are local to each origin. Use **带走进度 → 存一份** to transfer a trip between the two sites or devices.

| At the pavilion | Inside the roof |
| :---: | :---: |
| ![Two Jinling guests warm wine while a boy tends the fire.](docs/images/Jinling.jpg) | [![An exploded Blender render of the tiled roofs, brackets and columns.](docs/images/Joinery.jpg)](https://juewu.vercel.app/#kit=hall&split=1) |

## Build a piece of the lake

The six workshop sets contain **8,411 individually numbered digital pieces**. Open **拼搭台** before sailing, or jump to a set below. Drag to orbit, pinch or scroll to zoom and choose a part to inspect it. In fine assembly, press **1** to fit a piece, **V** to move closer and **Z** to undo.

| Set | Pieces | Layers | Blender frames, closed → open |
| --- | ---: | ---: | ---: |
| [Skiff · 一芥舟](https://juewu.vercel.app/#kit=boat&split=1) | 469 | 12 | 1 → 65 |
| [Pavilion · 湖心亭](https://juewu.vercel.app/#kit=hall&lamp=1) | 6,179 | 13 | 145 → 209 |
| [Jinling gathering · 金陵席](https://juewu.vercel.app/#kit=guest) | 342 | 9 | 289 → 353 |
| [Plum branch · 一枝梅](https://juewu.vercel.app/#kit=plum) | 99 | 6 | 433 → 497 |
| [Eaves bell · 檐角铎](https://juewu.vercel.app/#kit=bell&fine=1) | 20 | 6 | 577 → 641 |
| [Snowy pine · 雪压松](https://juewu.vercel.app/#kit=pine) | 1,302 | 6 | 721 → 785 |

Try [pavilion piece 3890](https://juewu.vercel.app/#kit=hall&part=3890). Find the same ID in [Pieces.csv](docs/Pieces.csv) or search the Blender Outliner for `湖心亭 #3890`. The count covers these six sets, with repeated parts counted by placement. The miniature terrain and finale mechanism are counted separately.

<details>
<summary><strong>After the last oar stroke · how the state machine works</strong> (spoilers)</summary>

> 惟長堤一痕，湖心亭一點，與余舟一芥，舟中人兩三粒。

> A trace of causeway, a dot of pavilion, a speck of boat, two or three grains of people.

The camera turns north and rises until the model meets a modern satellite image. A brass wheel closes around a lake-shaped opening. The four studs recall what you saw. The four seals show how you responded. The same sight can lead to different responses.

| Lake and image | The playable wheel |
| :---: | :---: |
| ![A lake-shaped opening in a field of studs over the satellite image.](docs/images/satellite.jpg) | ![A skiff points between four linked gears beside the line from the Diamond Sutra.](docs/images/ending.jpg) |

*Contains modified Copernicus Sentinel data 2024. Map geometry © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).*

The game reads **应无所住而生其心** from the *Diamond Sutra* through a small experiment. Hold the brazier while the coals need tending. Keep holding after the boatman starts to shiver. The same gesture now obscures a new need. Let go and the fire stays warm. Your hand is free to offer it.

[`turn(state, input)`](game/heart.js) is a Mealy machine. The world retains the boat, the people and the heat. The machine remembers the relation to the action in hand. A signal, the current call and a completion flag determine both the next state and an effect.

| Mode | What it means in play |
| --- | --- |
| 照见 · open | A new call can be noticed. |
| 应缘 · attend | The hand is engaged with the present task. |
| 系于相 · tied | Holding the old task screens a different call. |
| 守白 · blank | Closing out the scene can also close out a call. |

No mode is a final score. **试拼一念** lets you change one input and replay the branch without altering the trip. [Tests](tests/heart.test.mjs) exercise 40 configurations × 5 operations × 35 calls × 2 completion values. Read [the design essay](docs/余温.md) in Chinese or trace [the journey](game/passage.js), [alternative transitions](game/possibility.js) and [ending](game/ending.js).

</details>

## Run from source

Use **Node.js 24** and npm. The browser build uses the processed assets in this repository. Blender and Python are optional for this step.

```sh
git clone https://github.com/mvpmark/west-lake-snow-bricks.git
cd west-lake-snow-bricks
npm ci
npm run build
npm test
```

Open `dist/index.html` directly or serve **only** `dist/` with `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist` and visit [localhost](http://127.0.0.1:8080/). The game includes its geometry, fonts, audio, shaders, WebAssembly and maps in that single HTML file. [build.mjs](build.mjs) creates it. [game/](game/) holds the story, WebGL 2 renderer and user interface. The software rendering sources are in [art/](art/).

For browser checks install Chromium with `npx playwright install chromium` or set `CHROME` to its executable. From the repository root on Linux or macOS run the following after building.

```sh
PRODUCTION=1 HEAR=1 node tests/orbit.mjs
PRODUCTION=1 TOUCH=1 W=390 H=844 node tests/voyage.mjs
```

## Open the Blender project

Use **Blender 4.3.2**. Download the raw files or clone the repository. The scenes can be opened without running scripts. In the main scene, frame **521** is the opening shot, **81** is the island from above and **261** is the encounter in the pavilion.

| File | Contents |
| --- | --- |
| [models/Huxinting.blend](models/Huxinting.blend) | Complete six-scene edition. The main set has 45 camera views. Other scenes contain enamel keys, the six kits, the terrain table and two working mechanisms. |
| [models/OneLake.blend](models/OneLake.blend) | The finale alone, with 707 components, a packed satellite texture and 627 frames at 24 fps. |
| [art/Huxinting.blend](art/Huxinting.blend) | Five-scene authoring input used by the export and assembly scripts. Keep this separate from the six-scene result. |

```sh
# After npm ci, with blender on PATH
npm run orbit
# Regenerate the six inventories from the game meshes
node art/cabinet.mjs
```

The first command assembles and tests `work/turn/OneLake.blend` and `work/turn/Huxinting.blend`. The second writes `work/Pieces.csv`. The separate command `npm run models` **overwrites the five-scene input**. Use a clean copy when rebuilding the scenery from scratch. The [production handbook](docs/handbook.zh-CN.md) covers mesh export, geometry generation, rendering, captions, voice processing, maps and test commands.

## Sources and scope

- The story follows Zhang Dai’s [《湖心亭看雪》](https://zh.wikisource.org/wiki/湖心亭看雪), read alongside [《西湖梦寻》](https://zh.wikisource.org/wiki/西湖夢尋/卷3#湖心亭). His essay ends with the boatman’s words. The extended encounter with the brazier and the reading of the [*Diamond Sutra*](https://zh.wikisource.org/wiki/金剛般若波羅蜜經_%28鳩摩羅什%29) are interpretations made for this game.
- Today’s mapped island, bridges and pavilion footprint anchor the model. The route, late-Ming roof structure, costumes, snow and staging are artistic choices. The satellite layer comes from **3 March 2024**, Sentinel-2A tile 51RTP at 10 m per pixel. It cannot resolve the people in a boat. Explore the [terrain table](https://juewu.vercel.app/#relief) or read the [source notes and survey limits](research/依据与取舍.md).
- The two optional Mandarin lines use Gemini TTS voices Iapetus and Algenib. Sound supplied the music and ambience. The selected dialogue takes, playback audio and lip curves are included. The repository includes the separate 5:46 walkthrough. The original finale film, unedited audio sessions and earlier companion books are outside the source tree.
- [Credits and rights](CREDITS.md) · [Third-party notices](licenses/) · [Map processing scripts](research/). The project is independent of the LEGO Group. The custom digital pieces have not been tested for physical fit or structural stability. No blanket license is granted for the whole project.
