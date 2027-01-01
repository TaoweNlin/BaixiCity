# 三态载具

从 `assets/fleet/transform/index.js` 导入。该目录只依赖 Three.js、其随附的几何合并工具和 `@arcforge2/vehicles`。轮毂、胎面、车架、导流罩、驾驶台、双侧浮筒、机翼、喷管、液压杆和材质均来自生成代码，无模型文件、联网或浏览器初始化要求。

```js
import {createTransformVehicle, ModeSequence, VEHICLE_MODES} from './assets/fleet/transform/index.js'

const vehicle = createTransformVehicle({mode:VEHICLE_MODES.GROUND})
const seq = new ModeSequence(VEHICLE_MODES.GROUND)
scene.add(vehicle.root)
seq.select(VEHICLE_MODES.AIR)

let t = 0
function frame(dt) {
  t += dt
  const latch = seq.advance(dt)
  vehicle.pose({air:seq.air,water:seq.water,spin:t*6,power:.8,time:t})
  return latch
}

function remove() {
  vehicle.dispose()
}
```

- `mode` 的 0、1、2 分别为地面、水面、飞行。切换途中可直接再次调用 `seq.select()`，新动作会从当前展开量继续。每次 `seq.advance(dt)` 返回的布尔值用于触发机械锁扣声，`seq.locked` 表示完成变形。
- 模型以米为单位，局部 +Z 向前。传入 `pose` 的时间单位为秒，`travel` 是累计地面里程，`speed` 是米每秒，`steer`、`spin` 和 `roll` 使用弧度。`pose` 仅改变机构姿态，宿主负责位移、碰撞、镜头与交互。可用 `toVehicleMetres(...handPoint)`、`toVehicleMetres(...pegPoint)` 获取同一模型的左握把和脚踏基准，右侧在转换前将第三个分量取反。
- 默认按刚性机构合批，保留转轴独立运动。`editable:true` 保留子模块分组，`raw:true` 保留单个零件。默认 `nativeWinding:true` 为固定正面的 WebGPU 管线处理镜像绕序。会按节点变换行列式自行切换正面的宿主应传 `false`。
- 实车接入见 `game/fleet/zhuxi/course.js`。AF2 的 `GroundDrive` 处理变速、转向、刹车和倒车，`AeroWing` 处理展开和升降。游戏负责驳岸、渡轮、道路坡度、碰撞和落地许可等场景规则。机体 VFX 与骑乘交互也留在游戏中。
- 执行 `node --no-maglev checks/vehicle-transform.mjs` 可核对迁移前后的几何、六向展开、变形中途改向、惯性、刹车、倒车与实车路线。
