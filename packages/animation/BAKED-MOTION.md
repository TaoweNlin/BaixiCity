# ArcForge 2.1 动画烘焙快速入门

把可重复的曲线和骨架布局编译一次。每个角色保留自己的相位、步长、骨架、接触和上一帧姿态。这样同一条步态可以驱动整队角色，脚底、表情、抓握和衣料仍按当前帧求解。

## 跑通第一个例子

在 ArcForge 2.1 工作区安装各本地包和同级依赖后，从工作区根目录执行以下命令。使用 Node.js 22.12 或更新版本。

```sh
node packages/animation/examples/baked-motion.mjs
node --test packages/animation/tests/baked.test.js packages/animation/tests/coverage.test.js
```

[可运行示例](examples/baked-motion.mjs) 只用代码创建两个关节、一条步态和一个接触探针。程序会打印五个相位。在 0.25 周期，根节点约抬升 0.03 米。相位 1 时，姿态和接触位移都回到起点。整个过程无需浏览器或显卡。

在其他游戏中使用 `@arcforge2/animation/baked` 和 `@arcforge2/animation/coverage` 两个 ESM 子路径。它们各有独立类型声明，没有游戏目录、角色名、场景或网络依赖。构建单 HTML 时让打包器内联这两个模块。曲线采样和支撑轮廓用 JavaScript 执行。姿态矩阵、接触投影和伸手求解首次调用时会实例化包内的 WebAssembly SIMD 内核，部署端无需编译器或单独的 Wasm 文件。目标环境需允许 Wasm 编译并支持 SIMD。

## 1. 烘焙连续参数

```js
import { bakeChannels, bindChannels } from '@arcforge2/animation/baked'

const clip = bakeChannels({
  start: 0, end: 1, steps: 256, width: 5,
  loop: true, quaternions: [1],
  evaluate(phase, out) {
    const wave = Math.sin(phase * Math.PI * 2)
    out.set([.03 * wave, 0, 0, Math.sin(.2 * wave), Math.cos(.2 * wave)])
  }
})
const track = bindChannels(clip)
const sample = new Float64Array(5)
track.sample(1.25, sample)
```

- `steps` 控制区间划分，最小值为 4。256 段会生成 257 个包含两端的样本。每个样本先存值再存切线，二进制大小为 `(steps + 1) * width * 2 * 8` 字节。
- `quaternions` 写入各个四元数首分量的零基偏移，按 XYZW 排列。上例通道 0 是高度，通道 1 至 4 是旋转。所有通道每次都要写入有限值。
- 循环首尾必须连续。四元数整体变号仍代表相同旋转，采样器会处理符号与归一化。关闭循环时，超出区间的输入停在端点。
- 同一份 `track` 可以供多人读取。每个角色保留自己的输出数组。每帧用真实相位调用 `sample(phase, out, offset)`，支持负相位、非整帧时间和写入指定位置。
- 触地、发射、交接、状态切换等离散事件保留在控制器中。对有跳变的控制量分段烘焙。用项目自己的脚底误差和手部旋转误差决定采样密度。

## 2. 把姿态写入骨骼矩阵

```js
import { compilePosePalette } from '@arcforge2/animation/baked'

const inverse = y => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,y,0,1]
const rig = compilePosePalette([
  { parent: -1, mode: 'absolute', offset: {x:0,y:0,z:0}, inverse: inverse(0) },
  { parent:  0, mode: 'local', offset: {x:0,y:.5,z:0}, inverse: inverse(-.5) }
])

function pose(phase) {
  track.sample(phase, sample)
  const t = rig.transforms
  t[1] = sample[0]
  for (let i = 0; i < 4; i++) t[12 + i] = sample[1 + i]
  return rig.solve()
}
const palette = pose(.25)
```

上述片段接续第一个例子。通道 0 更新根节点的 Y 坐标，通道 1 至 4 更新第二关节的旋转。两个关节共享一次曲线采样。

骨架按父节点在前的顺序编排。每个关节占 8 个双精度值，顺序为 `x y z 保留位 qx qy qz qw`。绑定逆矩阵按列存储，须为对角缩放加平移。若原始绑定包含旋转或剪切，请沿用项目的完整矩阵求解器。请勿直接删去非对角项。

| 模式 | 每帧输入 | 适合用途 |
| --- | --- | --- |
| `absolute` | 模型空间位置和单位四元数 | 根节点、已求解 IK 的关节 |
| `local` | 父空间旋转，支点取布局中的偏移 | 铰链、手指、挂接部件 |
| `inherit` | 无需动态输入 | 固定附属骨 |

`solve()` 原地把 `transforms` 更新为模型空间结果，返回同一个 `Float32Array`，每个关节有 16 个矩阵元素。下一帧要重新写入所有局部输入。要保留上一帧供运动矢量使用，先复制到上一帧缓冲区，或轮换 GPU 缓冲。模型销毁时调用 `rig.dispose()`。若向 `compilePosePalette` 传入自有存储，请为每个关节设置初始单位四元数。

## 3. 把动态约束留在运行时

| 接口 | 可共享数据 | 每个角色的工作 |
| --- | --- | --- |
| `bakeSupportHull(points)` | 按相同变形权重分组的 YZ 支撑轮廓原始索引 | 按当前足掌变换求最低点。同一权重组须共享仿射变换 |
| `bakeContactCloud(rows)` | 静止采样点及每点 1 到 4 个关节的有序权重 | `bindContactCloud` 绑定当前体型、矩阵和探针容量 |
| `bindReach(layout)` | 校准参数 | 保存上一姿态，更新目标，调用 `solve(dt, wristSpeed)`，读取结果后再推进历史 |
| `cloud.bindLimb(layout)` | 肢段标定 | 用七个探针修正手臂。可交给 `compilePosePalette` 的第三个参数联合求解 |

```js
import { bakeContactCloud, bindContactCloud } from '@arcforge2/animation/baked'

const chart = bakeContactCloud([[.08, 0, 0, {root: 1}]])
const matrix = new Float64Array(inverse(0))
const cloud = bindContactCloud(chart, () => ({
  matrix, origin: {x:0,y:0,z:0}
}), 1)
const probes = new Float64Array([.1, 0, 0, .04])
cloud.deform(1)
const shiftX = cloud.query(probes, 0)[0] // 约 0.02 米
cloud.dispose()
rig.dispose()
```

矩阵通过引用绑定，更新元素即可。若更换数组对象，需重建投影。每次变形后先调用 `deform(side)`，再查询当前帧的全部探针。每个探针占四个连续数值，依次是投影空间 XYZ 和半径。探针数量必须与绑定容量一致。返回数组会在下一次查询时复用。

联合求解需要完整的十关节链。每条链有 6 个控制值，依次是膝盖引导点 XYZ、上次解包的前臂扭转量、历史有效标记和避让自由度。调用 `solve(true)` 后保留下次需要的历史值。手工编排的递接可直接写入已解算关节并调用 `solve()`。详见 [绑定字段说明](src/baked/README.md) 和 [类型定义](src/baked/index.d.ts)。

## 4. 在 WebGPU 复用完全覆盖的材质

```js
import {
  resolveCoverageMode, depthRangeSquared, splitOpaqueEntries
} from '@arcforge2/animation/coverage'

const mode = resolveCoverageMode(3, true)
const text = '@fragment fn jacket(i:Vertex)->@location(0) vec4f{return i.color;}'
const entries = splitOpaqueEntries(text, ['jacket'])
const rangeSq = depthRangeSquared({
  height: 1440, eye: {x:0,y:1,z:0},
  proj: {elements:[0,0,0,0,0,1.7]}
})
```

这个例子展示着色器片段的生成。调用方提供完整的 `Vertex`、材质和管线。函数识别示例中的 WGSL 签名，生成 `jacket` 和 `opaque_jacket` 两个入口，共用 `surface_jacket`。请在拆分之后仅向原入口注入覆盖测试。名字重复或签名不匹配会抛出异常。

- 档位 0 沿用原绘制路径。档位 2 对无过渡、无裁剪、完全不透明的材质选用无 `discard` 的入口。档位 3 可以对近处合格网格预写深度。缺少可单独读取的位置流时，档位 3 回到 2。
- `depthRangeSquared(frame, pixels, height)` 根据透视镜头和屏幕高度估算预写范围。默认目标为 360 像素和 1.7 米。它只决定是否多一次预写，正常颜色绘制始终保留。
- 预写沿用本帧的原始索引范围、当前骨骼、形变、顶点位置、裁剪矩阵和光栅面。两个顶点入口的裁剪位置都声明 `@invariant`。预写关闭颜色和速度写入。反向深度的正式颜色绘制允许等深通过。
- 透明面、发丝镂空、轮廓、互补显隐和任何自身可能丢弃像素的着色器都须排除。该模块只提供选择规则和入口生成，渲染器负责提交与缓存。

## 5. 缓存失效与验证

| 缓存 | 失效条件 | 处理方式 |
| --- | --- | --- |
| 曲线和采样器 | 求值公式、源数据、版本、参数域、步数、循环性、通道布局或四元数偏移变化 | 重新烘焙后再绑定 |
| 轮廓和采样点 | 点坐标、顺序、分组、权重或绑定关节变化 | 重建原始轮廓或接触数据，再重绑相关角色 |
| 角色姿态与约束 | 拓扑、体型、逆绑定、局部偏移、标定、探针数量或矩阵引用变化 | 释放旧姿态和约束，重建角色自己的绑定 |
| 管线和渲染命令 | 着色器、格式、遮罩、绘制范围、几何、绑定、骨骼缓存轮换或设备改变 | 使用正确的管线与命令页。设备丢失后重建 GPU 对象 |

示例使用内存缓存。持久化时请保存源版本与布局键，可用结构化克隆保存 `Float64Array`，或单独保存元数据和二进制内容。空缓存、键不匹配、反序列化失败、长度错误或非有限值都要从源代码重新生成。若要识别内容被改动但数值仍合法的情况，请另校验内容摘要。`bindChannels` 本身只检查格式和数值范围。求解器实例、矩阵引用、GPU 对象和上一帧状态留在当前运行环境。

最后对照未烘焙的同一动作，覆盖循环接缝、倒放、变速、换装、手部接触和骨架比例变化。测量角度时使用四元数点积的绝对值，避免把相同姿态的两个符号当作旋转跳变。测量画面时保持相同镜头、分辨率和更新频率，分别统计 CPU、GPU、原生帧与帧时间。命令复用率用一段时间内的累计计数差值计算。

在包含完整工具链的引擎仓库中可运行 `node scripts/compile-embedded.mjs` 校验内嵌内核。只改动作数据时保持内核不变。修改 C++ 或头文件后，使用仓库匹配的 Zig 工具链执行 `node scripts/compile-embedded.mjs --rebuild`，随后再次校验并运行上述测试。
