# 挂铃和画新路性能

日期：2026-10-24；范围：[当前制作切片](../design/afternoon-home-performance.md)。

## 基线与定位

同台 RTX 4050 Laptop，Edge headless 156，1280×800 / DPR 1，单测试世界，生产版本真实 WASD 绕回家，再用 E/Space 做完整挂铃/新路动作。仅动作阶段开启同一 CDP CPU 采样与 WebGL 程序计数，分别记录帧时间；绘制 telemetry 是本次世界载入后的累计峰值。

| 基线分支 | 挂铃 1% low | 新路 1% low | 挂铃 / 新路 program 创建 | 绘制峰值 |
|---|---:|---:|---:|---:|
| 风筝留在背坡 | 48.54 FPS | 71.43 FPS | 0 / 0 | 142 / 149 |
| 风筝带回家 | 35.84 FPS | 18.02 FPS | 152 / 72 | 142 / 159 |

第一条分支未复现持续编译，因为场内仍有风筝绳线材质持有相同 program；带回家后这条绳线卸载，挂铃/新路每次替换点数组会让 Drei Line 几何清理同时 dispose 材质，释放 program、下帧重编译。即使 program 仍有别处持有，更新也会造成不必要的几何/缓冲分配。

159 次绘制在 packed/newTrail 分支复现；“固定折叠风筝”的十个小网格和多个独立笔画共同提高家门视野开销。保留基线 `home-performance-before-tethered.json`、`home-performance-before-packed.json` 及汇总于 `output/playwright/`，不以某一分支偶尔超过 40 FPS 宣称缺口不存在。

## 实装

- `AfternoonStrokeLines` 为固定数量的实体线段保留一个 LineSegments 几何/材质。只写入已有 interleaved 坐标缓冲，按可见笔画数设置实例数量，不再 dispose / 新建；颜色、屏幕线宽、逐笔进度保留。挂铃四段、岔路三笔、地图六笔各自一次绘制；不可见的后续笔画不绘制。
- 同色铃架立柱/底脚合为一份静态几何，保留尺寸/材质和掌心目标。
- 仅家门边已经安置好的折叠风筝，按原来的折痕/短尾姿态和同材质合批。源资产、携带/展开/收折的关节层级继续保留。合并的几何独立拥有并在卸载时释放，不 dispose 原模型的共享材质/几何。
- 原地图/岔路/风铃的持有者和确认规则、轻铃与纸声音量、暂停/静音/seek/重走、键盘/轻量/窄屏操作保持不变；没有新增下载、依赖、外部资产或付费调用。

## 检查

- `npm test`：190 项通过。增加笔画缓冲复用/可见实例/前进回退重建/非法几何拒绝；折叠合批后实际顶点边界、三角形数、颜色/阴影和源资源保留检查。
- `npm run lint`：通过。
- `npm run build`：完整 40 项验证/资产处理及生产打包通过，生成资产仍为 12.40 MB。PhysicsWorld gzip 42.54 kB（此前约 41.66 kB）；Three runtime 190.75 kB（此前约 189.78 kB），来自复用 Three 自带合并工具，没有新依赖或下载资产。

## 修复后同条件生产采样

带风筝回家＋画新路，仍为同一 Edge/RTX 4050/1280×800/DPR 1、真实走路和动作，仅动作期间 CDP 采样：123 项检查通过、无页面异常，包括两个动作 program 创建少于 10 次、累计峰值绘制不超过 150 次。

| 指标 | 挂铃前 → 后 | 新路前 → 后 |
|---|---:|---:|
| 1% low | 35.84 → 74.07 FPS | 18.02 → 66.23 FPS |
| 中位 FPS（后） | 144.93 | 144.93 |
| program 创建 | 152 → 1 | 72 → 1 |
| shader 编译 | 304 → 2 | 144 → 2 |
| 累计绘制峰值 | 142 → 142 | 159 → 148 |

一次性首次材质创建仍正常发生，不将其冒称为“绝对零编译”。新路绘制已低于 150 目标。原始/汇总：`home-performance-after-packed.json` 及同名 `-summary.json`。这条表格包含 CPU 采样开销，未采样整程另外记录。

已查看生产 `home-performance-bell.png` / `home-performance-trail.png`，核对家门道具、持图和完成状态。

## 未开启 CPU 采样的正常路线

同机生产 Edge 156，packed/newTrail，5 字/秒、每次选择额外 1 秒：131 项通过、无页面异常，198.890 秒（3 分 19 秒）。

- 全程中位 144.93 FPS、1% low 71.94 FPS；绘制峰值 148。
- 挂铃 4.52 秒：中位 144.93、1% low 131.58 FPS，零 >50 ms / >100 ms 帧。
- 新路 3.51 秒：中位 144.93、1% low 113.64 FPS，零 >50 ms / >100 ms 帧。
- 音乐剧情触发、轻铃/纸张次数、三项选择、结束与重走均通过原路线断言。

原始/汇总：`output/playwright/afternoon-home-performance-normal.json` 及同名 `-summary.json`。这条路线使用生产主实现；随后仅补充同一模型就绪回调被开发 StrictMode 重复执行的幂等处理，重跑 190 tests/lint 并重新生产打包、资产验证，见 `home-perf-final-package.log` / `home-perf-final-assets.log`。源模型/音频没有改变，未重复处理相同源资产。

最终源码的开发 Edge 回归：44 项共同动作检查、8 项结尾检查均通过、无页面异常。包含四掌心挂铃、地图抬纸/递手/同尺寸、递粉笔/蹲下落笔/唯一粉笔、暂停与失焦恢复、轻量/窄屏确认、两种风筝去向、两种结尾和重走。记录 `afternoon-hands-browser.json` / `afternoon-ending-browser.json`，日志 `home-perf-hands-final.log` / `home-perf-ending-final.log`。

已查看 `hands-bell.png`、`hands-trail-drawing.png`、`ending-packed-world.png`，笔画、实际接触和家门分支道具保留。开发 StrictMode 重复就绪回调的合批路径通过本次实际载入/结尾检查；结尾脚本支持接续已开始的体验，避免再次等待不存在的入口按钮。

首次开发验证在 Vite 重新优化依赖时混用了两个缓存版本（Three/Rapier），导致启动失败；待缓存完成后重启开发服务器并用新页面重跑，最终上述回归通过。首次失败不计作通过，也不与生产性能混称。

不将短动作 CPU 采样等同未采样完整路线，不宣称所有支持设备/冷启动/最终演出已验收。前后比较保留同设备/浏览器/分辨率，功耗模式未记录。其他尚未定位的工程问题不在本次“已清零”声明中。
