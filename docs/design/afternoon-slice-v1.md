# 把下午带回家 · 三镜试玩

运行 `npm run dev:afternoon` 后打开 `/?play=afternoon-slice`。正式版 `/?play=afternoon` 和旧排练参数仍走原入口。

翻开地图后等约 12 秒。按住空格或画面开闸，松开回落。让闸底保持在两边的红色刻度之间，累计稳住 12 秒后小满放船。偏离时会损失进度。过第二座桥时播放 Scott Buckley 的《Childhood》从 124.5 秒到自然结束的选段。每轮只触发一次。顺利通关约一分钟，试水时间由玩家决定。结尾可重新翻开地图。

本版用 React Three Fiber 搭建窗边书桌、折痕地图、溪水和船闸。水口控制水纹、偏航和过桥进度。镜头跟船靠近桥洞，再抬起推向小满。回到书桌后，歪星旁会多一只棕色纸船。独立试玩只提供重玩，原播放器保留拖动进度功能。

三张人物立绘和地图来自项目提供的原图。用 `python scripts/key-afternoon.py 原图目录` 处理（需要 Pillow 和 NumPy）。石桥可用 Blender 5.2.5 在仓库根目录运行 `blender -b --factory-startup -P scripts/slice-bridge.py` 重建。改动后运行 `npm run assets:build`。美术来源与使用范围见 [素材记录](../../assets/licenses/afternoon-art.md)。

Phase A 从地图下落到弧形溪岸。左岸石渠的闸板、水花和汇流纹共用开度，纸船先转向再穿过中间的桥洞。减少动态效果时跳过下落。小满先俯身放船，稳流后松手目送，过桥后抬头。镜头拉回到能同时看见桥洞和纸船的中近景。上游水位固定，闸下水片和白沫随开度变化。

用 `python scripts/key-environment.py 原图目录` 从同批原图重建三张透明秋叶卡，并导入石砖和木板。运行 `npm run assets:build` 后检查树叶轮廓、石桥砖缝、闸底红线和书桌木纹。水闸和纸船保留原材质名，供分阶着色使用。减少动态效果时树叶与草丛保持静止。

用 Blender 5.2.5 运行 `blender -b --factory-startup -P scripts/slice-props.py` 可重建水闸和折纸船。资产构建须保留水闸的 Channel 和 Lift 节点，红色刻度与开度 0.36、0.72 对齐。

运行 `node scripts/check-afternoon-slice-browser.mjs` 做生产版 Edge 验收。脚本会在 `output/playwright/` 保存远景、开闸、松手和结尾构图等截帧。验收时用空格控闸，核对窗边歪星、闸底红线、放船、抬头台词和结尾新增的船记号。重玩时应回到空白星旁。声音响度和画面最终观感仍需试听与审片。
