# Edge 溪边：远处风筝绳线引起的程序重编译

日期：2026-10-24，范围见 [性能修复切片](../design/afternoon-creek-performance.md)。

## 已定位原因

同机生产版 Edge headless 156，RTX 4050 Laptop，1280×800 / DPR 1，单个测试世界。通过真实 WASD 到溪边、真实 Space/A/D 开水口，使用 CDP Profiler（1 ms 采样）、WebGL 程序调用计数、RAF 和 Long Tasks API 观察完整 `boat-second`。

首轮采样最大自耗时是 `getProgramInfoLog`，约 5.64 秒；第二次确认约 5.60 秒。约 13.94 秒操作里创建 890 个 WebGL program、销毁 889 个，编译 shader 1780 次。重复采样的溪边中位 71.94 FPS、1% low 47.62 FPS；本次采样没有重现此前 Edge 正常路线的局部 16 FPS，不能假称每次都复现同样低点。

源码核对发现链路：

1. 每帧 `creekInput` 产生新故事对象；世界父组件和远处 `AfternoonKite` 都订阅完整故事。
2. 风筝每次渲染都新建 `points` 数组，即使其位置没有变化。
3. 当前依赖版本的 Drei `Line` 按 `points` 身份重建几何；其几何清理 effect 同时调用 `lineMaterial.dispose()`。
4. 材质唯一的 shader program 反复被释放、下帧又编译。远处绳线虽不在玩家关注处，仍给整个渲染循环带来同步程序检查等待。

基线 `creek-profile-before.json`、`creek-profile-before-repeat.json` 和汇总保存在 `output/playwright/`。基线 CPU 采样的帧率包含采样开销，不与未采样整程混称。

## 修复

- `AfternoonKite` 按实际三个点的坐标和分支参数缓存点数组；溪边进度不再使静止绳线失效，实际理线/放飞/收筝时坐标依然更新。
- `AfternoonWhitebox` 只订阅自身 JSX 用到的 node/kiteFate；远处建筑、资产和固定物件不会跟随 creek 对象每帧重渲染。子组件继续各自订阅必要状态。
- `AfternoonCreek` 只通过 mode 订阅键盘清理/暂停生命周期，逐帧船、水口和机关继续从 store 读取实际状态。没有对真实输入/音乐时钟降采样，没有删除声音或场景物件。
- 专项浏览器脚本新增可选 `expect-stable` 断言，实际完整水口操作中程序创建必须少于 20 次；同时保存 CPU/GL/帧率/长任务，防止只凭帧率波动判断修复。

## 检查与限制

- `npm test`：187 项通过。
- `npm run lint`：通过。
- `npm run build`：40 项资产验证/处理及生产打包通过，生成资产仍为 12.40 MB。PhysicsWorld gzip 41.66 kB（较前版 41.63 kB 增约 0.03 kB），ExperienceRoot 70.66 kB。没有新资源或质量档位变化。

## 同条件生产 Edge 采样对照

| 约 14 秒完整水口操作 | 修复前重复采样 | 修复后 |
|---|---:|---:|
| WebGL program 创建 / 删除 | 890 / 889 | 0 / 0 |
| compileShader 调用 | 1780 | 0 |
| getProgramInfoLog 自耗时 | 5604.59 ms | 无样本 / 0 次调用 |
| RAF 中位 FPS | 71.94 | 144.93 |
| RAF 1% low FPS | 47.62 | 116.28 |
| Long Tasks API >50 ms 条目 | 0 | 0 |
| 场景绘制峰值 | 142 | 142 |

修复后专项 47 项通过、无页面异常，含真实开水口/两个桥洞和少于 20 次新 program 的防退化断言。两次均启用同一 CDP CPU 采样及 WebGL 计数、同一设备/浏览器/视口，不能把其 FPS 当成未采样最低设备指标。RAF 区间还包含采样器启动附近的一个 >100 ms 样本，Long Tasks 观察区间内没有对应长任务；保留原始数据，不将 RAF 记时等同主线程归因。

修复后 `creek-profile-after.json` 及汇总已保存。玩家掌舵对照也通过 47 项专项检查、无页面异常：约 13.47 秒，中位 144.93 FPS、1% low 105.26 FPS，GL 创建/编译/删除均 0 次，无 Long Tasks 条目。记录为 `creek-profile-player-after.json` 及同名汇总。

检查 `creek-performance-finish.png`：两桥、水轮、配重、落桥和同伴仍在场，未删除几何/声音。

## 未开启 CPU 采样的生产 Edge 正常路线

仍为同一台 RTX 4050 Laptop / Edge 156 headless / 1280×800 / DPR 1，单个测试世界；5 字/秒、每次选择额外 1 秒，实际 WASD / Space / E，tethered/cityMap。没有 CPU profiler、GL 包装计数；保留既有只读 E2E 场景/性能记录。

- 131 项通过，零页面异常，203.595 秒（约 3 分 24 秒）。地图、风筝、铃架、三项决定、动作音次数和重走检查均通过。
- 全程中位 144.93 FPS、1% low 71.94 FPS；最初 5 秒之后没有超过 50 ms 的 RAF 样本。
- `boat-second` 13.53 秒：1936 帧，中位 144.93 FPS、1% low 102.04 FPS，零 >50 ms / >100 ms 帧，达到当前 55/40 目标。
- 前一轮相同正常阅读协议曾观测 `boat-second` 36.10 / 16.00 FPS；本轮结果为 144.93 / 102.04。它们不是连续同一次采样、设备功耗/调度状态未知，因此用它们描述观测改善；更直接的因果证据是同条件采样中 890→0 的程序创建和消失的编译等待。
- 绘制峰值仍为 142，三角形峰值仍为 232,990。没有以减少资产、关闭声音或降低质量达成此结果。

原始数据：`output/playwright/afternoon-creek-performance-normal.json` 及同名 `-summary.json`。

## 恢复与场景复核

最终源码的 Edge 开发版专项回归 23 项通过、零页面异常（不用于生产帧率指标）：两种分工均可通过两个桥洞；错误水口不推进；松手停止船/水轮；Escape 保留船位且停流；失焦暂停；辅助只放宽容差不代做；轻量模式保留机械因果；出水口压浮板/落桥/抬配重；两种分工的同伴绕槽离场；M1 真播放与 M2 切换；重走恢复抬桥/水轮/浮板/配重和音频状态。记录 `output/playwright/afternoon-creek-browser.json`，日志 `output/creek-perf-recovery.log`。

已查看生产 `game-ui-creek.png`、`creek-performance-finish.png`，核对操控中与成功后的画面；恢复脚本另留轻量/窄屏/落桥截图。未更改 UI 布局、焦点语义和效果音量。

没有更改源资产、添加依赖或外部内容；保留已有修改，未发布/提交/推送。当前测试设备的电源状态未记录，不是最低支持设备或全部浏览器的最终验收。动态风筝动作以及其他新路/铃架性能问题不因本轮溪边修复自动关闭。
