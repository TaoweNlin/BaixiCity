# 城市资产库 1.0

本目录只放通用生成代码、接口说明和包声明。资产通过 Three Core 数据结构和 ArcForge 2 模块在本机生成，无需成品模型、图片、贴图库或外部服务。车辆、路人和店铺的高精度网格由工厂按需构造。调参时可对照独立的《城市资产图鉴》。

## 在其他游戏中调用

将 `assets/` 放在项目根目录，保持各子目录的相对位置。主工程已经把它注册为 `@arcforge-kit/urban` 工作区包。拷贝到另一个工程时也可以直接按相对路径导入。引擎依赖见 `package.json`。发布游戏只导入需要的子模块即可。生产构建使用 ArcForge 2 的内联 Worker 和 Wasm 加载器。

```js
import stream from '@arcforge2/wasm/kernels/stream.wasm'
import {createAsset, prepareGeometry, assetCatalog} from './assets/index.js'

export async function placeCorner(scene) {
  await prepareGeometry(stream)
  const bench = createAsset('street.bench', {seed: 7})
  const car = createAsset('fleet.coupe', {seed: 3, color: 0xe04720})
  const tree = createAsset('foliage.cherry', {seed: 4, lod: 0})
  const courier = createAsset('character.resident.courier', {seed: 3, lod: 0})
  car.root.position.set(0, 0, 3.6)
  tree.root.position.set(-3, 0, 0)
  courier.root.position.set(2, 0, 0)
  const group = [bench, car, tree, courier]
  for (const item of group) scene.add(item.root)
  return {
    update(dt) {
      courier.root.position.z += 1.44 * dt
      courier.update(dt, {mode: 'walk', forward: 1.44, lod: 0})
      courier.present(dt)
    },
    dispose() { for (const item of group) item.dispose() }
  }
}
```

启动时初始化一次几何内核。引擎已持有 stream 时可改用 `bindGeometry(handle.exports)`。在没有 GPU 的 Node 工具中，可用 `readFileSync` 将同一个内核文件以字节传入。开发工具锁定的内核来自随工程提供的 C++ 源码。

## 接口范围

| 目录 | 条目 | 用法 |
| --- | ---: | --- |
| `character` | 16 | 4 类市民、5 个动作配置、运动鞋、主角入口及 5 个服装配置。6 个主角条目要求宿主提供兼容 Q07 的身体和手部模板 |
| `street` | 23 | 店面、橱窗、招牌、店内陈列和街具，支持批量放置、命名挂点与碰撞 |
| `fleet` | 15 | 11 类道路和轨道交通、游艇、客轮、浮码头、三态载具 |
| `foliage` | 10 | 5 种乔木和 5 种灌木、草本、花带配置 |
| `surface` | 16 | 程序材质及其颜色、法线和粗糙度贴图。WebGPU 另提供 10 层物理尺度细节配方 |
| `geometry` | 共用 | 控制笼细分、网格合并、LOD 交接 |

`assetCatalog` 用于枚举，`assetInfo(key)` 用于查询。74 个条目可直接在资产图鉴预览。条目包括参数配置，多个配置可以共用同一个网格或工厂。预览页按独立展台光照显示单帧姿态，游戏光影以实际场景为准。

`createAsset` 交回原生对象。实例返回 `root` 与 `dispose()`，路人各自持有骨骼。运动鞋交回 `BufferGeometry`。材质由场景共享，场景移除所有使用者后再调用 `materials.clearSurfaces()`。角色、街区和载具的具体输入见各自的 README。主角的头脸、基础蒙皮与手套形体由宿主注入，可参考 `game/actors/city-hero.js`。

可在第一次构建车辆前使用 `fleet.configureFleetLabels(...)` 设置路线、车牌及港口文字。书市印刷品同样由 `street.configureStreetPress(...)` 注入。模型轴向为 +Y 朝上，默认 +Z 朝前，长度用米，时间用秒。
