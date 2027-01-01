# 蓝调时刻 · 正式游戏界面

这里是白汐市 19.5 的界面源。画面独立于 WebGPU 交换链，菜单通过游戏的命令与状态工作。游戏时间、地图坐标、天气、任务进度和物品都从当前会话读取。单文件里不需要第二个网页或局域网服务。

## 维护入口

| 源文件 | 工作范围 |
| --- | --- |
| [origin.js](origin.js) | 舞台、双语显示文本、选择状态和按需创建的图像 URL。菜单关闭时释放页面节点，保留已建立的只读图像地址。 |
| [director.js](director.js) | 面板进入和返回、确认弹窗、键盘焦点、输入分发与游戏状态同步。Esc 先关弹窗，打开地图再返回时回到来源页。 |
| [interact.js](interact.js) | 主菜单分层悬停，委托封面推移，转盘的拖拽、滚轮和惯性，弹回、入场和焦点复位。新增动效应调用 motion 并响应减少动效。 |
| [terminal.js](terminal.js)、[icons.js](icons.js) | 日夜菜单、图标、独立分层小物、任务焦点卡和入口。 |
| [commissions.js](commissions.js) | 读取任务簿、奖励、记录、重试提示和相册。选择中的卡片不改变已接任务，实际进度由游戏的 [任务模块](../../contracts/index.js) 管理。 |
| [gallery.js](gallery.js)、[guide.js](guide.js) | 五套衣装、三种载具的展示与召唤，导览入口与原有快捷操作。图鉴展示图不替换玩家身上的模型。 |
| [options.js](options.js) | 六页设置、播放状态、音量、分区光照调节、无障碍选项。世界参数委托给游戏，界面偏好沿用 [原存储键](../preferences.js)。 |
| [edition.css](edition.css) | 引入原型确认的层级与动效，随后加载世界、委托、设置、地图、取景、同行与载具等正式场景样式。 |
| [ui.js](../ui.js)、[chart-ui.js](../chart-ui.js)、[photograph.js](../photograph.js) | 漫游与空中仪表、地点检索、路线、地图手势、实际渲染取景、原片导出。三处委托取景需要通过游戏的构图和遮挡检测。 |

新增按钮请使用 `btn` 和稳定的 `data-action`，在 `director` 或 `interact` 中接到现有命令。在地图和游玩界面保留原有的命令层，控件切换不要直接写入任务图。按键分发应考虑自由漫游、室内副本、飞行、取景和确认弹窗各自占用的键位。要增加新时段和语言时，先查看 [光照与天气设置](options.js) 及 [地名翻译](../locale/index.js)。

## 界面美术

原画和图鉴素材在 [art/blue-hour](../../../art/blue-hour/)。保留了确认稿中的两张主视觉、四幅委托封面、三张透明小物图集、十张衣装图、七张载具图和九张场景图。地图、任务距离、进度、天气、速度和相机内容都来自游戏。

- `hero` 与 `noon` 是日夜菜单用图。切换时段还会改变实际城市光照。
- `dockKit` 和 `deskKit` 采用 3×3，`taskKit` 采用 2×2，合计 22 格。每个物件要保留透明边界，索引顺序见 [terminal.js](terminal.js)。换画时保持文件名和格子顺序。
- `parcel`、`frames`、`current`、`relay` 对应四张委托封面。图鉴里的 `Day/Back` 为正背两面，`Main/Rear/Air` 为车辆机位和逐汐形态。
- 原始 WebP 由 [tools/blue-hour.mjs](../../../tools/blue-hour.mjs) 校验后封入 `prints.bin`。运行 `npm run build` 会自动重建，所以工程包只收录源图，不重复收录大体积中间文件。

## 外港入口

`commissions.js` 保留四个城市任务位，另设 B–07 行动徽标与独立存档入口。`guide.js` 调用 `port-cover.js` 绘制岸桥导览图。菜单显示后由 `director.js` 处理 F6，漫游时由上层 `keys.js` 处理。两处均通过 `raid.brief` 使用现有会话。战役中由 `../operations.js` 接管菜单、连续输入、声音状态与返回路径，`harbor.css` 负责外港视觉和移动端布局。键帽、字幕和角色档案的英语由 `../locale/harbor.js` 提供。

## 验收

请从工程根目录运行 [主说明中的命令](../../../README.md)。`qa/blue194.py` 会给每条检查路线创建独立无头离线环境，不读取用户浏览器的数据。旧存档样例 `qa/fixtures/delivery-193.json` 由 19.3 程序在内存中生成，包含一次完整交件和第二次待交件进度。浏览器录像中的指针标记仅用于说明点击位置。
