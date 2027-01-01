# ArcForge 2.1 静态实例 HLOD

街区里的窗框、墙板和屋顶设备可以共享几何与材质。`compileHLOD` 把兼容实例合入固定页，每帧仅更新可见区间。原模型、颜色、阴影和距离渐变都保留。渲染时使用 ArcForge `SceneStreams`，由它读取页上的 `afHLOD` 区间。

## 接入

下面假设每个 `cell` 有世界坐标包围盒 `bounds`，以及完成摆放的 `meshes`。盒子应包住屋顶、雨棚和所有外挑结构。源节点及其父节点的世界矩阵应为单位矩阵，实际摆放写进 `instanceMatrix`。

```js
import { compileHLOD, HLODIndex } from '@arcforge2/streaming/hlod'

const index = new HLODIndex(cells)
const leaves = []
for (const cell of cells) {
  cell.visible = false
  for (const source of cell.meshes) leaves.push({ source, owner: cell })
}
const pages = compileHLOD(leaves, { name: '街区立面', maxInstances: 6144 })
for (const { source } of leaves) source.removeFromParent()
scene.add(pages.root)

const active = []
function selectDistrict(eye, range, shadowRange) {
  for (const cell of active) cell.visible = false
  active.length = 0
  index.query(eye, range, (cell, distance) => {
    cell.visible = true
    cell.shadows = distance < shadowRange
    active.push(cell)
  })
  return pages.update()
}
```

每帧在 `SceneStreams.collect` 前调用一次 `selectDistrict`。范围要覆盖现有渐变末端、镜面可见物与离屏投影物。示例保留全方向邻居。若额外传入 `index.query(eye, range, visit, frustum, guard)`，`guard` 内跳过视锥剔除，外侧仍需自行合并其他视图需要的格子。距离按相机到包围盒的最近点计算，严格小于 `range` 才回调。

- 仅接收可见、静止、无子节点的单材质不透明 `InstancedMesh`。透明、蒙皮和实时形变对象留在各自管线。自定义着色器差异可用 `variant` 分组。`casts` 默认继承源节点的 `castShadow`。
- `maxInstances` 默认 16384。超过上限的单个源节点仍保持完整。`owner` 和可选 `source.userData.afBand` 保留对象引用，后续原位更新 `visible`、`shadows` 和覆盖参数。更换几何、材质、矩阵、颜色或区域边界时重新编译。
- 卸载时调用 `pages.dispose()`。源节点、共享几何和材质仍由项目管理。常规接入无需直接构造 `HLODRanges`。

## 验证

从工作区根目录运行 `node --test packages/streaming/tests/hlod*.test.js`，无需显卡。测试覆盖矩阵、HDR 颜色、投影标志、渐变、首次可见历史、包围盒查询、重复上传和释放。

实机对照同一路线下的 `pages.stats`。`objects` 是可见页数，`submitted` 是交给下一级裁剪的实例数，`runs` 是连续区间数，`jobs` 是每批最多 256 实例的任务数。核对 `submitted` 与原选择器的实例总数一致，再比较对象和任务数量。快速转镜时检查新出现的立面、投影及倒影是否连续。
