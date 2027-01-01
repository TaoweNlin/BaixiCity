# 开发下一条城市委托

这里是白汐市与 ArcForge 2 通用玩法包之间的适配层。任务蓝图、地图坐标、角色名、文案、界面和场景模型都属于本项目。可重用的状态机、事件判定、计时、存档、世界对象绑定与场景生命周期在 [引擎包](../../packages/gameplay/README.md) 内。

## 从现有任务改起

| 要修改的内容 | 文件与入口 |
| --- | --- |
| 目标、步骤、解锁、奖励、时限 | [catalog.js](catalog.js) 的 `locations`、`campaignDefinition` 与 `covers` |
| 走近提示和角色对应关系 | [navigation.js](navigation.js) 的 `contractResidents` 和 `createNavigation` |
| 传递任务物品、交接动作、拍照与穿环 | [simulation.js](simulation.js) 的 `use`、`handoff`、`capture` 与 `flight` |
| 暂停、输入、重试、导出和导入 | [index.js](index.js) 的 `command`、`press` 与 `onChange` |
| 双语内容、界面与主视觉 | [结算文字](panels.js)、[任务提示](hud.js)、[委托簿](../client/hour/commissions.js)、[蓝调时刻](../client/hour/README.md) 与 [封面源图](../../art/blue-hour/) |
| 城市中的委托物件、生命周期与碰撞注册 | [beacons.js](beacons.js) |
| 风环、穿环和地面标记 | [slipstream.js](craft/slipstream.js)、[guides.js](craft/guides.js)、[optics.js](craft/optics.js) |
| 样书、行李箱与三脚架相机 | [edition.js](craft/edition.js)、[voyage.js](craft/voyage.js)、[finder.js](craft/finder.js) |
| 程序化印刷、共享建模与手持近景材质 | [press.js](craft/press.js)、[assembly.js](craft/assembly.js)、[finish.js](craft/finish.js) |
| 转运仓设备与环境 | [入口](depot/apron.js)、[终端](depot/stations.js)、[轨道扫描器](depot/beam.js)、[闸门](depot/dispatch.js)、[港区](depot/horizon.js) |
| 取景与遮挡 | [lens.js](lens.js) |
| 可重玩房间 | [depot/index.js](depot/index.js)、[depot/layout.js](depot/layout.js)、[depot/kit.js](depot/kit.js) |
| 角色动作、城市环境切换 | [play.js](../client/play.js) 的 `bindInteractions`、`reach` 与 `enterScene` |
| WebGPU 场景根与光照探针 | [city-graph.js](../renderer/native/city-graph.js) 与 [lighting.js](../renderer/native/lighting.js) |

## 新增同类内容

1. 在地点表写稳定 ID、坐标、所在高度、交互半径和中英文名称。角色任务需要在市民注册前绑定身份。实体可以随分块移出渲染，导航继续追踪同一个逻辑 ID。
2. 为任务添加 `id`、`stages`、`reward` 和可选的 `requires`。使用 `all` 等待全部目标，`any` 让任一目标推进，`count` 记录次数。分支入口提供默认出口。定时器在进入指定步骤时启动，以 60 Hz 模拟步数计时。
3. 给任务添加封面、指引文字与出发点。已存在的交接、摄影、空中检测和场景接口可以组合。全新交互需要写出成功条件、动作和输入策略，补充双语提示与结算界面。引擎的校验器不知道城市里哪面墙挡住了柜台，需要在游戏内检查。
4. 从动作成功处发送事件。物品转移等到伸手动作完成，穿环使用运动段与圆面的交点。异步回调先记下 `instance` 和 `epoch`，让重试、读档或放弃前发出的事件安全失效。数值增量放在同一条信号的 `add` 中。
5. 在 [checks/contracts19.mjs](../../checks/contracts19.mjs) 增加至少一条正向路线和一个不该触发的事件。运行 `npm test` 后构建 HTML，检查入口、阻挡、退出和重载。

一条有前置条件的收发任务可以按以下结构编写。示例只展示数据定义，使用前需要登记相应角色和地图点。

```js
{
  id:'courierTwo',
  requires:['parcel'],
  reward:{first:160,repeat:50},
  stages:[
    {id:'pickup',items:{letter:1},
      goals:[{id:'takeLetter',on:'handoff',target:'clerkTwo'}]},
    {id:'returnLetter',checkpoint:true,items:{letter:-1},
      goals:[{id:'giveLetter',on:'handoff',target:'recipientTwo',
        when:[{key:'item.letter',op:'eq',value:1}]}]}
  ]
}
```

## 新增副本

- 用 `InstanceHost.register` 注册一个工厂。准备原型和材质后，在同步 `mount` 内切换控制。进入前记录父场景，入场失败或取消时释放已创建的资源。退出时，清理顺序从最后注册的资源开始。
- 每次进入使用独立的 `Space` 碰撞集合、触发器、运单顺序、计时与提示。复用同一个 WebGPU 设备、角色和动画驱动器。街区模拟暂停，光照与接触判定读取当前房间。
- 转运仓延迟创建一个场景原型。相同房间复用已有几何和牌面，临时机关状态在入场时重置。场景切换会清空时域历史。长时间驻留的房间原型目前只有一套，增加大量房间之前需扩展缓存预算与回收策略。
- 角色重试时重新定位到入口。完成、失败和放弃时，清理本次场景，恢复玩家在仓外的位置与镜头。通过 `recovery: 'checkpoint'` 避免刷新后直接出现在副本终点。
- 目前的房间是单人机关挑战。通用包还提供行为树与波次规划接口，具体敌人、战斗和掉落需要独立接入。

## 迁移与调试

活动任务、计分和缩略图一起保存，画面与输入设置沿用原有独立配置。更新内容时保留已有逻辑 ID。若改变存档结构，递增 `revision` 并为 `createCampaign` 提供迁移函数。浏览器拒绝写入时仍可导出 JSON。

本地调试可在文件地址末尾加 `#audit`。使用 `qa.jobs.model.campaign` 查看活动步骤、检查点、历史成绩和持久化状态，`qa.jobs.model.probe` 查看最近一次摄影深度统计，`qa.jobs.model.depot.host` 查看当前房间。普通游玩不会创建全局 `qa` 对象。`qa.advance` 推进模拟，`qa.show` 只用于刷新检查画面。
