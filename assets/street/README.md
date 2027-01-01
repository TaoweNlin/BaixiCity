# 程序化街道资产

`index.js` 面向运行时，依赖同一套 Three Core、RoundedBoxGeometry 和相邻的 `surfaces` 材质库。几何、字体轮廓、陈列和图集全部由代码生成。无需载入图片、字体文件或外部模型。

`streetCatalog` 列出 23 个工厂及其参数。`uses` 提供 19 种业态，`displays` 提供 20 种橱窗陈列。单件用 `createStreetAsset`，多件用 `createStreetGroup` 合批。已有批处理器可调用 `placeStreetAsset(builder,id,options)`。

```js
import {configureStreetPress,createStreetGroup} from './assets/street/index.js'

configureStreetPress({code:'SE',feature:'海风书季',publisher:'SEASIDE'})
const block=createStreetGroup([
  {id:'storefront',trade:'books',name:'沿海书屋',en:'TIDELINE',
   width:12,walkIn:true,entry:-1.5,palette:[0x183e49,0xfebc72,0xfff4d8,0x955040]},
  {id:'shelf',x:3,z:-1.4,w:3.1,seed:8},
  {id:'bench',x:2.5,z:3.7,shade:1},
  {id:'lamp',x:4,z:3.7,flag:false}
],{name:'Bookshop',lod:0})
scene.add(block.root)
```

单位为米，+Y 向上，+Z 朝人行道，`yaw` 用弧度。门面只含临街立面，完整建筑体块与室内由宿主项目组合。`entry` 从立面中心沿 +X 量取。门口、灯源、座位等锚点在 `block.anchors`，碰撞盒在 `block.colliders`，二者与模型同坐标。宿主注册碰撞和交互时只需取一次，层级切换不重复注册。0 为近景，1 为中景，2 为远景。

印刷品可在创建图集前用 `configureStreetPress` 统一设定。浏览器首次使用时按本地字体绘制，Node 检查使用占位材质。卸载实例调用 `disposeBuilt(block.root)`，共享资源由宿主统一管理。

## 开发期街区工具

`node tools/street-author.mjs` 读取实际的临街地块、道路、入口和树木，生成独立的 ArcForge 2 预制件和世界编辑数据。`--out review.json` 可选导出到新文件。此工具及 JSON 输出都无需打进游戏。

`openStreet()` 返回可变体化的 `registry`、受保护的 `world` 数据和可重复调用的增量 `compile()`。派生变体后用 `storefrontOptions(registry,id)` 取得可交给 `createStreetAsset('storefront',options)` 的参数。对手调店铺和地块的保护只覆盖 SDK 中的编辑及重生成。实际曲边轮廓、内景、活动和路网仍由游戏源码维护。

执行 `node checks/street-kit.mjs` 检查工厂、变体、门洞、保护和增量编译。`node checks/street-parity.mjs` 对照本次迁移前的固定街区数据，不含屏幕像素和本地字体差异。
