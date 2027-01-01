# ArcForge 2.1 静态世界编译器

`@arcforge2/compiler/world` 把代码生成的场景分成可单独读取的地块。构建时保存网格、实例变换、颜色、包围体和游戏定义的数据。运行时按地块和精度等级读取，材质、交互和动态部件继续由游戏管理。编译器不依赖 Three.js、DOM 或 GPU。

## 跑通两个精度等级

在已安装工作区依赖的项目中使用 Node.js 22.12 或更高版本。将下例保存为 `scene.mjs`，运行 `node scene.mjs`。示例把同一块招牌放进两个等级，近景多一个灯箱。两个等级只保存一份面板网格。

```js
import assert from 'node:assert/strict'
import { StaticWorldCompiler, openStaticWorld } from '@arcforge2/compiler/world'

const identity = { schema: 'harbor/parcel/1', source: 'seed-217/recipe-3' }
const writer = new StaticWorldCompiler(identity)
const panel = {
  attributes: {
    position: { itemSize: 3, array: new Float32Array([0,0,0, 1,0,0, 0,1,0]) }
  },
  index: new Uint16Array([0,1,2])
}
const sign = {
  geometry: panel,
  material: 'paint',
  matrices: new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 4,0,7,1]),
  colors: new Float32Array([1, .5, 2]),
  bounds: [4.5,.5,7,1, 4,0,7, 5,1,7]
}
const lamp = { ...sign, geometry: 'lightbox', material: 'emissive', bounds: null }
writer.addCell('pier/0', [sign, lamp], { door: [4,0,7] }, [new Float64Array([.003])])
writer.addCell('pier/1', [sign])
const bytes = writer.finish({ unit: 'm' })

const world = openStaticWorld(bytes, identity)
assert.equal(world.validate(), 3)
assert.deepEqual(world.counts, { cells: 2, geometries: 1, batches: 3, instances: 3 })
const near = world.readCell('pier/0')
const far = world.readCell('pier/1')
assert.equal(near.batches[0].geometry, far.batches[0].geometry)
assert.equal(world.geometry(far.batches[0].geometry).index.length, 3)
assert.equal(near.extras[0][0], .003)
for (const batch of near.batches) {
  const matrices = new Float32Array(16 * batch.count)
  const colors = new Float32Array(3 * batch.count)
  near.instances.copy(batch.start, matrices, colors)
  assert.deepEqual(matrices, sign.matrices)
  assert.deepEqual(colors, sign.colors)
}
assert.equal(world.readCell('missing'), null)
console.log(world.counts)
```

在游戏里把 `matrices`、`colors` 换成实际的实例缓冲。用 `batch.material` 调用现场材质工厂。几何键以 `@` 开头时调用 `world.geometry(key)`，其余字符串或数组交给项目解析。示例中的 `lightbox` 由游戏创建，距离切换和淡入淡出由流送器决定。

## 输入与生命周期

| 数据 | 约定 |
| --- | --- |
| 地块 | `addCell(key, batches, meta, extras)` 接收非空键和至少一个批次。键应唯一且稳定。示例用末尾的数字区分精度等级。 |
| 实例 | 每个批次有 N 个实例。矩阵为列主序 `Float32Array(16*N)`，RGB 为 `Float32Array(3*N)`。允许 HDR。读取偏移和数量均以实例计。 |
| 几何 | 各属性顶点数一致，索引可省略或使用无符号 8、16、32 位整数。首次登记后不要原地修改同一几何对象。编译器会复用对象引用，也会按字节合并相同的数据页。 |
| 包围体 | 依次写球心 XYZ、半径、包围盒最小 XYZ、最大 XYZ，共十个有限数。应覆盖批次全部实例。使用 `null` 时由运行时按实际几何计算。 |
| 元数据 | `meta`、`info` 和材质令牌使用普通 JSON 值。碰撞面等需要保留精度的数据放进 `extras` 的类型化数组。 |
| 读取 | `keys()` 只列地块。`validate()` 校验所有页并返回总页数，包含共享几何。语义检查仍需调用 `readCell` 和 `geometry`。构建期可跑全量检查，游玩时只读活跃地块。 |

仿射矩阵按平移和 3×3 基向量拆分。重复基向量和颜色在字典更小时才压缩，按浮点位比较。非常规第四行会保留完整矩阵。此过程保留原始精度，无法自动生成低模、材质或碰撞体。

归档使用小端序，数值流按 8 字节对齐。默认读出的类型化数组可能直接指向归档内存。保持这份内存有效且只读，不要把其底层缓冲转移给 Worker。要修改单条流可先调用 `.slice()`。底层 `openWorld` 还支持整页复制。

```js
import assert from 'node:assert/strict'
import { WorldWriter, openWorld } from '@arcforge2/compiler/world'

const id = { schema: 'road/1', source: 'seed-217/recipe-3' }
const out = new WorldWriter(id)
out.add('lane/7', { unit: 'm' }, [new Float64Array([12.25, 41.5])])
const archive = openWorld(out.finish(), id)
const editable = archive.read('lane/7', { copy: true })
editable.streams[0][0] = 100
assert.equal(archive.read('lane/7').streams[0][0], 12.25)
```

## 缓存失效和恢复

始终把预期的 `schema` 和 `source` 传给读取器。两者由项目定义。读取器只能核对传入的身份，无法推断哪份源代码最新。

| 发生变化 | 项目需要做什么 |
| --- | --- |
| 数组布局、包围体单位、材质令牌含义或锚点结构变化 | 更新 `schema`，让旧数据在打开时直接失效。 |
| 种子、布局数据、程序化几何、材质工厂或影响结果的依赖变化 | 更新 `source`。建议对全部配方输入计算确定性指纹，包含未通过 import 引用的文件。 |
| 缓存文件缺失、记录无法解析、字节数或文件摘要不一致 | 构建器重编并校验。不要只看文件名和时间戳。 |
| 构建期间修改了输入 | 重新运行构建。配套构建器会在发布前再次核对指纹，拒绝混用两次输入。 |
| 运行时身份不符、头部或目录损坏 | 打开时抛错。由游戏适配器回到同一套代码生成路径。 |
| 找不到地块、单页损坏或解析失败 | 缺失返回 `null`，校验或解析失败抛错。适配器放弃本次装配并按源代码生成该地块。共享几何损坏时，所有引用它的地块都应回退。 |

`WorldWriter` 负责 AFW2 归档。目录和各页独立校验，`intern` 对候选页做完整字节比较再复用。对文件系统缓存需要另配 Node 侧的 `@arcforge2/bundler/recipe`。它扫描声明入口的导入依赖，并把 `schema`、`seed`、入口列表、外部依赖列表和 `include` 中的文件计入指纹。标成 external 的包如果影响生成结果，应显式纳入版本或内容。不要把生成的归档和记录加入输入列表。

## 已接入的《白汐市》示例

以下路径和命令以游戏工程根目录为基准。安装独立编译器包时，游戏脚本由使用方提供。

1. `tools/world21-author.mjs` 把建筑、商铺和地标按三个等级编入地块，阅览室另编两个等级。碰撞体和锚点进元数据，屋顶三角形进双精度附加流。不同客户端字体的字形保留为令牌。
2. `tools/world21.mjs` 用 `createArchiveRecipe` 调用生成器。输入含编译入口、运行时装配器、依赖文件、Three.js 包信息和构建脚本。输出为 `game/pipeline/offline-world.bin` 与同名 JSON 记录。
3. `tools/build.mjs` 在打包前调用 `ensureWorld21()`。单 HTML 入口 `game/pipeline/offline-entry.js` 从包内字节安装归档。运行时无需网络、文件系统或 IndexedDB。
4. `game/pipeline/offline-world.js` 分步恢复网格，全部成功后才提交碰撞信息和屋顶。取消生成时释放未完成对象，避免预热改变可通行区域。

```powershell
node --no-maglev --test packages/compiler/tests/world.test.js
node --no-maglev tools/world21.mjs
node --no-maglev qa/world21.mjs
```

只想强制重建归档时使用 `node --no-maglev tools/world21.mjs --force`。CPU 对照脚本会检查实例、材质、包围体、出入口与屋顶采样。字体外观、GPU 帧耗时和最终画面需另行实机检查。
