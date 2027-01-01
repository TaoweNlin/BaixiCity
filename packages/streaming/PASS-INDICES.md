# ArcForge 2.1 渲染阶段专用索引

同一点在模型的硬边、UV 接缝上经常有多份顶点。只读取位置的投影或预深度着色器可以让这些顶点指向同一个位置，减少重复的顶点处理。彩色通道仍使用原始索引，三角形数量、绕序、绘制范围和实例顺序保持不变。

## 最小例子

在安装了 `@arcforge2/streaming` 的项目里用 Node.js 运行这段 ESM。第 0 和第 3 个顶点位置完全一致，UV 不同。位置通道可以合并两者，需要 UV 的通道必须保留它们。

```js
import assert from 'node:assert/strict'
import { PassIndexPool } from '@arcforge2/streaming/pass-indices'

const vertices = new Float32Array([
  // 每行 32 字节，前 3 个字是 XYZ，第 4 和 5 号字是 UV
  0,0,0,0, 0,0,0,0,
  1,0,0,0, 1,0,0,0,
  0,1,0,0, 0,1,0,0,
  0,0,0,0, 1,1,0,0
])
const index = new Uint16Array([0,1,2, 3,2,1])
const positions = new PassIndexPool()
const alt = positions.compile(vertices, index, 4)
assert.deepEqual(alt.index, new Uint16Array([0,1,2, 0,2,1]))
assert.equal(alt.merged, 1)

const mapped = new PassIndexPool({ preserveWords: [4,5] })
assert.equal(mapped.compile(vertices, index, 4), null)
```

`compile(packed, index, vertices, stride)` 默认步长为 32 字节。每条记录的前三个 32 位字保存 XYZ。额外的 `preserveWords` 是同一记录内从零开始的字偏移。比较使用实际位模式，保留正负零的差异。索引须为 `Uint16Array` 或 `Uint32Array`，且绘制时 `baseVertex` 为 0。无收益或超出支持范围时返回 `null`。

## 接入 SceneStreams

以下示例使用引擎的 32 字节主顶点格式。`registry` 表示传给 `SceneStreams` 的材质注册表。`material` 表示注册表为某个绘制批次返回的记录。先确认每个顶点程序实际读取哪些数据，再声明能共享的阶段。

```js
import { PassIndexPool } from '@arcforge2/streaming/pass-indices'

export function configure(registry) {
  registry.passIndices = new PassIndexPool({
    maxBytes: 8 * 1024 * 1024,
    maxVertices: 4096,
    minReuse: .16
  })
  registry.indexStages = { shadow: 2, shell: 4 }
}

export function authorize(material, rigidShadow, rigidDepth) {
  material.indexStages = (rigidShadow ? 2 : 0) | (rigidDepth ? 4 : 0)
}
```

- 分配独立的阶段位。只有注册表为当前阶段开启的位与材质记录上的位相交，才使用专用索引。未声明的通道继续用原表。
- `shadow` 表示方向光投影，`shell` 表示相机预深度。静态实心模型通常可用。UV 镂空、风动、蒙皮、顶点编号驱动的位移、额外属性依赖和换过几何的编译结果，应保留原索引，除非独立证明所有输入都相同。
- 这个优化依然执行原有材质绑定、深度偏移、剔除和 LOD 覆盖判断。每份几何只有一个附加索引区，所有启用的阶段必须满足同一组等价条件。
- 在创建流送器前配置注册表。录制好的渲染束已经绑定了索引范围，运行中切换策略时应重建相关渲染束。《白汐市》使用加载参数，在重开页面时选择策略。

## 内存、更新和验证

`SceneStreams.resources()` 把原表和专用表放进同一个索引缓冲，两段各自按 4 字节对齐。默认最多为专用表分配 8 MiB，另保留等大的 CPU 原表副本，供动态更新时恢复。对超过 4096 个顶点、索引数超过顶点预算六倍、重复比例低于 16% 或带蒙皮和位置变形目标的几何，默认走原路径。

`record()` 同时检查缓冲对象与绑定偏移。几何版本变化时，`invalidate()` 将原索引写回专用区，旧渲染束也会读到恢复后的内容。重新分配或销毁几何时，原资源所有者释放整个缓冲，`forget()` 归还额度。`pool.stats.bytes` 只统计 GPU 专用区的增量，`peakBytes` 是其峰值。

《白汐市》默认开启刚性投影入口和两个阶段的索引复用。`?shadow21=0` 关闭，`?shadow21=sun` 只启用太阳投影优化，`?shadow21=depth` 只启用预深度复用。`?shadow21=index` 与 `?shadow21=vertex` 可分别隔离太阳投影的索引和顶点入口。

在引擎工作区运行 `node --test packages/streaming/tests/shadow-index.test.js`。在游戏工程中可用 `qa/shadow21.py` 固定机位重放，再用 `qa/shadow21-check.mjs` 检查三层太阳投影及相机预深度的逐像素差异。回放读回只用于验证，游戏运行不依赖 GPU 读回。
