[![白汐市 · 杏花里，青岚主菜单原画](docs/media/cover.jpg)](https://taowenlin.github.io/BaixiCity/)

<div align="center">

**[在线游玩](https://taowenlin.github.io/BaixiCity/play/)**　 · 　**[下载离线单文件](https://github.com/TaoweNlin/BaixiCity/releases/download/v19.6.0/BaixiCity-19.6.html)**　 · 　[观看实机预告](https://taowenlin.github.io/BaixiCity/#film/baixi)　 · 　[English](README.md)

</div>

# 白汐市 · 19.6 杏花里

一款在浏览器里运行的单人开放世界游戏。你从杏花里的晴海书房门口出发，替店里赶在末班船前送出样书，骑车穿过晚霞下的云渡川，或从 613 米高的云汐之巅起飞，在楼群上空展开滑翔伞。

游戏使用 **ArcForge 2.1 和 WebGPU**。仓库包含游戏源码、用到的引擎源码、通用资产库、构建工具、测试和实机媒体。游戏本体打包成一个约 **52.6 MiB** 的 HTML，可离线运行。

> 推荐使用支持 WebGPU 并已开启硬件加速的桌面 Chrome 或 Edge。首次载入会解包城市并编译着色器，请稍候。网页和下载版首次都使用英文。点站点顶部的 **中文**，或进游戏按 **O → General → Language → 简体中文**，即可切换并保存偏好。街上招牌和角色语音保留中文。

## 实机影像

[![白汐市实机片段合集](docs/media/preview.webp)](https://taowenlin.github.io/BaixiCity/#film/baixi)

<table>
  <tr>
    <td width="33%"><a href="https://taowenlin.github.io/BaixiCity/#film/baixi"><img src="site/thumbs/bay.webp" alt="Inner Bay waterfront in the gameplay trailer"><br><b>▶ 实机预告</b> · 0:43</a></td>
    <td width="33%"><a href="https://taowenlin.github.io/BaixiCity/#film/xinghua"><img src="site/thumbs/lane.webp" alt="Flowering trees outside Qinghai Books"><br><b>▶ 漫步杏花里</b> · 0:14</a></td>
    <td width="33%"><a href="https://taowenlin.github.io/BaixiCity/#film/bridge"><img src="site/thumbs/moto.webp" alt="A motorbike on the bridge at sunset"><br><b>▶ 跨越云渡川</b> · 0:12</a></td>
  </tr>
  <tr>
    <td><a href="https://taowenlin.github.io/BaixiCity/#film/flight"><img src="site/thumbs/glide.webp" alt="A glider over the financial district"><br><b>▶ 沿海岸飞行</b> · 0:20</a></td>
    <td><a href="https://taowenlin.github.io/BaixiCity/#film/circuit"><img src="site/thumbs/race.webp" alt="A blue gate on the Sky Circuit time trial"><br><b>▶ 云端竞速</b> · 0:16</a></td>
    <td><a href="https://taowenlin.github.io/BaixiCity/#film/harbor"><img src="site/thumbs/fire.webp" alt="A firefight among cargo containers"><br><b>▶ 断讯泊位</b> · 0:11</a></td>
  </tr>
</table>

[浏览 26 张实机画面](https://taowenlin.github.io/BaixiCity/#gallery) · [原图和 MP4 文件索引](docs/media.md) · [游戏主菜单原画](art/blue-hour/)

## 第一次游玩

| 体验 | 操作 |
| --- | --- |
| 杏花里 | WASD 移动，Shift 疾跑，拖动视角，E 互动。步行时按 5 回到晴海书房。 |
| 全城漫游 | Tab 主菜单，F1 导览，M 地图，O 设置，C 换装。Q 召电摩，J 叫轿跑，E 上下车，F 切换视角。 |
| 高空移动 | 步行时按 2 到云汐之巅。G 起飞，空格上升，Z 下降。空中按 1、2、3 切换喷气背包、滑翔伞和牵索摆荡。 |
| 城市委托 | F2 打开「末班前的样书」「城市取景计划」「云端竞速」「潮汐分拣线」。可体验限时配送、摄影、穿环和转运仓机关。 |
| 外港交锋 | 落地后按 F6 配装，Enter 部署。右键瞄准，左键射击，R 换弹，Q 换肩，空格进出掩体，V 翻越。Esc 暂停或返城。 |
| 摄影 | T 切换时间，Y 切换天气，H 隐藏界面，P 取景，Enter 导出 PNG。 |

城市委托和外港战役分别存档。网页、下载版或不同路径的 HTML 可能使用不同的浏览器存储。换电脑或迁移文件前，请在 F2 存档管理中分别导出两份进度。

[![杏花里的青岚](site/thumbs/portrait.webp)](site/gallery/portrait.jpg) | [![云汐之巅夜景](site/thumbs/tower-night.webp)](site/gallery/tower-night.jpg)
:---:|:---:
[![城市委托](site/thumbs/jobs.webp)](site/gallery/jobs.jpg) | [![外港配装](site/thumbs/briefing.webp)](site/gallery/briefing.jpg)

## 从源码构建

准备 Node.js 24、npm 和自带 `lzma` 的 Python 3。常规构建直接使用随源码提供的 WebAssembly，不需要另装 C++ 工具链。

```sh
git clone https://github.com/TaoweNlin/BaixiCity.git
cd BaixiCity
npm ci
npm run build
```

双击 `dist/BaixiCity-19.6.html`。开发中可用 `npm run build:fast` 生成 `work/preview.html`。修改街道和城市配方后，构建器会根据依赖指纹重新编译。

### 静态部署

```sh
npm run site
python -m http.server 8080 --bind 127.0.0.1 --directory _site
```

访问 [本地预览](http://localhost:8080/)。把 `_site/` 的内容部署到支持 HTTPS 的静态服务器即可同时提供介绍页、图库、视频和游戏。只想部署游戏时，把单文件改名为 `index.html` 即可。[GitHub Pages 配置](.github/workflows/pages.yml) · [部署与校验](docs/deployment.md)

## 用到的技术

| 模块 | 主要做法 | 源码入口 |
| --- | --- | --- |
| 主循环 | JavaScript 模块、固定步长模拟、输入分派、镜头、设备丢失恢复 | [游戏入口](game/main.js) |
| 渲染 | 自研 WebGPU 渲染管线、WGSL、渲染图、深度预通道、多目标输出、GPU 剔除和间接绘制 | [城市渲染图](game/renderer/native/city-graph.js) |
| 光照 | 级联阴影、局部动态阴影、分块光源、LTC 面光、辐照度探针、接触遮蔽、分区重光照 | [引擎光照](packages/lighting/src/) |
| 材质 | 多层 PBR、POM 视差遮蔽、程序化纹理、按需分页、射线烘焙 | [材质](packages/materials/src/procedural/) · [GPU 烘焙](packages/baker/src/) |
| 天空与河海 | 体积云、气象、空气透视、水深、波浪、平面反射与屏幕空间追踪 | [天空](packages/atmosphere/src/sky/) · [水体](packages/water/src/) |
| 后处理 | 时域重投影、色调映射、分区调色、泛光、运动模糊、可选插帧 | [后处理](packages/post/src/) |
| 世界编译 | 程序街道、建筑立面、地块编译、分级实例页、按通道组织的索引 | [静态世界](packages/compiler/WORLD.md) · [HLOD](packages/streaming/HLOD.md) · [绘制索引](packages/streaming/PASS-INDICES.md) |
| 角色动作 | 烘焙步态曲线、实时 IK、关节接触、主动身体响应、布料、换装、市民生成与复用 | [动作烘焙](packages/animation/BAKED-MOTION.md) · [角色库](assets/character/) |
| 玩法 | 导航、任务状态机、触发器、副本、载具、掩体、武器和敌方行为 | [城市委托](game/contracts/) · [外港](game/raid/) |
| 底层与打包 | Three.js 场景数据与数学、C++17、WebAssembly SIMD、Worker、IndexedDB、Web Audio、esbuild、LZMA1、Base92 | [内核](packages/wasm/) · [单文件构建](tools/build.mjs) |

19.6 的静态归档包含 1,556 个地块、5,488 份几何数据和 715,707 个摆放实例。每帧会筛选当前视角需要的内容。除程序化资产外，仓库还包括角色网格、权重、界面原画、战役配音和九首原声。

在原版 19.6 的 RTX 3070 离线测试中，杏花里边走边转镜，1080p 高画质关闭帧生成时的平均原生帧率为 **53.9 FPS**。密集街区仍有长帧。视频按固定模拟步长录制，实际流畅度取决于设备。

[技术详解与性能记录](docs/technology.md) · [开发与测试](CONTRIBUTING.md) · [第三方说明](THIRD_PARTY_NOTICES.md)

本项目的自有代码、游戏素材和展示媒体使用 [MIT 许可证](LICENSE)，允许商用、改编和再发布，需保留对应的版权及许可声明。
