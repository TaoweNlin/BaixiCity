# 角色、服装和动作

从 `assets/character/index.js` 导入。独立项目保留同级 `assets/surfaces/native-surface.js`，使用与主工程同一份 Three.js 和 `@arcforge2/core`、`@arcforge2/animation`、`@arcforge2/physics`。打包时使用 ArcForge 2.0 的内联 Worker 支持。库本身不导入游戏、编辑器、外部图片或成品模型。可读取 `characterCatalog` 查看参数和用途，或直接导入所需的子模块。

## 从代码生成行人

```js
import {createResident, residentStats} from './assets/character/index.js'

const actor = createResident({role:'courier', seed:3, style:'day', lod:0})
scene.add(actor.root)
function frame(dt) {
  actor.root.position.z += 1.44 * dt
  actor.update(dt, {mode:'walk', forward:1.44, lod:0})
  actor.present(dt)
}
function remove() {
  actor.dispose()
  console.log(residentStats().residents)
}
```

- `role` 支持 `commuter`、`clerk`、`courier`、`passenger`。种子 0 至 7 对应该角色的八套身体和造型组合，更多种子可复用同一版型。步态风格有 `day`、`rush`、`carry`、`stroll`、`jog`。
- 坐标单位为米，时间单位为秒，局部前方为 +Z。宿主更新角色在世界里的位置，并将同方向速度传给动作驱动，避免脚步与位移脱节。
- LOD 0、1、2 依次为近、中、远。可用 `distance` 代替固定 `lod` 让实例自行选级。宿主渲染器支持 `bxActorMask` 时，可再传 `blend:true` 并逐帧调用 `present(dt)`。没有浏览器 Worker 时走同一套同步生成代码。
- 同一版型和精度共享只读网格，各自持有骨骼、附件和动作状态。不要单独释放共享几何，调用每位演员的 `dispose()` 即可。

## 复用主角动作和衣装

```js
import {createPilot} from './assets/character/index.js'

const avatar = createPilot({Skin, body, hand, sculptGloves}, {outfit:'tide'})
scene.add(avatar.root)
avatar.update(1/60, {mode:'run', forward:4.15})
avatar.setOutfit('lune')
avatar.dispose()
```

`createPilot` 需要宿主提供与 Q07 衣片拓扑兼容的 123 骨人体、身体和手部尺寸、手套整形函数。宿主保留自有头脸、头发和基础蒙皮。游戏绑定样例见 `game/actors/city-hero.js`。已用原版 AzureSkin 和城市精修版 CitySkin 两个同拓扑模板验证。四类行人和其他人体比例无法直接穿这套衣装。跨拓扑复用前应先重映射衣片、关节、手掌和鞋底接触面。

衣装编号为 `relay`、`tide`、`lune`、`festival`、`echo`。衣摆的 XPBD 求解器由服装显式注入。节庆织锦与电台印花在浏览器使用 Canvas 2D 和 Path2D 绘制，纯 Node 环境仅验证其几何和物理。待机、移动、转身、跨步、空中惯性、车辆姿势和手部约束共用同一角色驱动。`air` 和 `physics` 输入由宿主依照实际运动状态提供。

## 复用球鞋

```js
import {createTrainerGeometry} from './assets/character/index.js'
const shoe = createTrainerGeometry({side:'right', scale:1})
const sole = shoe.userData.soleMM
// Build a mesh, then release the geometry when finished.
shoe.dispose()
```

左右鞋共用主角鞋楦生成器。输出独立的 BufferGeometry，带顶点色、表面参数、法线和鞋口胫骨权重。鞋底截面 `soleMM` 单位为毫米。镜像时同步翻转三角形绕序。

## 两个核心检查

- `node --no-maglev checks/character-kit.mjs` 验证跨项目入口、几何共享、骨骼独立、左右鞋和第二个同拓扑模板的五套换装。
- `node --no-maglev checks/character-parity.mjs` 对比提炼前后的行人三级网格、主角骨骼和脚掌、动态衣片、空中切换与落地接触。基线来自 17.1 接入 2.0 后、资产提炼前的 Node 24 样本。原始网格按字节核对，动作按每个矩阵分量保留六位小数后核对。
