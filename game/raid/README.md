# 19.5 外港交锋

## 运行路径

- 城市从 `game/main.js` 开始。F2 行动按钮、F1 导览与 F6 都调用 `raid.brief`。`client/operations.js` 负责入口检查、清键、音频、装配预热、暂停和返回。关闭准备页会取消本次部署。
- `client/play.js` 保留同一 WebGPU 设备、场景、青岚实例、镜头和固定时钟。将原城市的位置、视角、持花状态等交给 `goBack` 恢复。外港暂时提供独立碰撞空间与交火规则。行动结束后还原场景、清除临时碰撞体、终止连续输入并释放鼠标。
- `actors/city-hero.js` 向 `assets/character/pilot.js` 注册 `actors/stride.js`。运动意图由 `packages/animation` 与 `packages/physics` 处理，步态、足底接触、关节、持枪、根运动和布料共用角色绑定。驾驶、飞行、取物等情形继续由对应的专用解算器控制。F9 动作训练借用现有角色，退出时还原。
- `tps/` 负责武器、握持、弹道和弹匣。`raid/` 负责泊位、掩体、通信、AI、阶段、敌方部件和首领。`packages/gameplay/src/cover.js` 导出掩体查询。城市和战役复用同一版任务运行时。
- `client/audio.js` 管理城市声音、原声和行动音频。战斗事件在独立 PCM 线程准备，中文录音与城市界面图均内嵌在单文件内。设置英语时显示英语字幕，世界内原有中文招牌和语音保留。

## 进度

主线委托 ID 为 `baixi.commissions`，外港行动为 `baixi.pier071`。二者分别记录实例、积分与检查点。旧行动文件如果不带 `kit`，保留本机武器选择。单独的 `.attempt` 记录已倒地次数，重试不能刷掉无倒地的判定。`archive.js` 先在临时任务实例中校验 JSON 和可选配装，确认后再写入。主线任务面板中的相册与任务数据不交给行动导入器。

## 开发和验证

根目录的 [README](../../README.md) 介绍安装依赖和单 HTML 构建。内置布料内核随源码提供，正常打包不要求安装编译器。修改求解器时，用 Zig C++ 工具链运行 `node qa/raid_cloth_build.mjs`，C++ 源和生成数据位于 `packages/wasm/kernels/cloth`，由 `@arcforge2/wasm/cloth` 按需创建实例。可在环境变量 `ZIG` 中指定可执行文件路径。

下列命令从工程根目录依次执行。浏览器检查需要 Python Playwright、Chrome、WebGPU 和足够的可用内存，录像额外需要 FFmpeg。无头验收在独立离线环境中禁用原生鼠标锁，不读取真实用户存档。`output/wallmotion`、`output/quay` 与 `output/hostile` 中的源文件是测试工具输入，请随工程保留。

```powershell
npm run check:boundaries
npm run check:game
npm test
node --no-maglev qa/raid_cloth_verify.mjs --short
$env:BXSIZE='1440x810'
$env:BXRELEASE='1'
$env:BXTOUCH='0'
$env:BXLIVE='0'
$game=(Get-Content game/game.json -Raw | ConvertFrom-Json).output
node --no-maglev qa/safe.mjs qa/blue194.py main-port port
node --no-maglev qa/safe.mjs qa/blue194.py old-records port-language port-save
node --no-maglev qa/safe.mjs qa/raid_real.py "$game"
node --no-maglev qa/safe.mjs qa/raid_paths.py "$game" approaches --shots
node --no-maglev qa/safe.mjs qa/raid_regression.py "$game"
node --no-maglev qa/safe.mjs qa/raid_checkpoints.py "$game"
node --no-maglev qa/safe.mjs qa/bench195.py "dist/$game" both local
node --no-maglev qa/safe.mjs qa/bench195.py "dist/$game" gen localGen
node --no-maglev qa/safe.mjs qa/blue194.py movie port-film
```

`raid_real.py` 从普通启动入口操作。其余战役测试使用内置的审查入口、确定性输入和固定步进，部分专项验证会直接定位。录像每帧推进两个 60 Hz 逻辑步，按时间轴重放自带枪声、环境特效和语音，所示帧率不能用来估算游戏性能。性能脚本独立运行，按浏览器帧回调计时并单列实际绘制、生成帧与超过 100 毫秒的间隔。正式对照应检查结果中的并行浏览器采样数。
