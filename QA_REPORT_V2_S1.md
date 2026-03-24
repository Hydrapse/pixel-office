# QA 验收报告 — Sprint 1 (v2 新功能)

> **版本** v1.0 · QA Agent · 2026-03-16
>
> 审查范围：F-V2-01 日夜光照循环 · F-V2-02 实时代码雨 · F-V2-03 角色间对话系统
>
> 审查方式：静态代码审查（逐文件、逐行对照 FEATURES_V2_SPEC.md 验收标准）

---

## 测试概要

| 指标 | 值 |
|------|-----|
| 审查文件数 | 13（新增 10 + 修改 3） |
| 验收标准总数 | 24（AC 共 8+8+8） |
| ✅ 通过 | 16 |
| ⚠️ 部分通过/小问题 | 6 |
| ❌ 未通过/缺失 | 2 |
| Bug 数量 | 10（Critical 1 · Major 3 · Minor 4 · Cosmetic 2） |

**总体评价**：三个功能的核心架构和主线逻辑实现完整，组件化和 hooks 封装质量良好。存在若干偏离规格的问题，其中 1 个 Critical bug（对话箭头被 clip-path 裁剪不可见）和 1 个 Major 逻辑 bug（`found-bug` 状态被误加入阻止列表导致 d04 对话永远无法触发）需要优先修复。

---

## F-V2-01 日夜光照循环

### 文件清单

| 文件 | 类型 | 行数 |
|------|------|------|
| `src/hooks/useDayNightCycle.js` | 新增 | ~70 |
| `src/components/LightingOverlay/LightingOverlay.jsx` | 新增 | ~70 |
| `src/components/LightingOverlay/LightingOverlay.css` | 新增 | ~90 |
| `src/components/Furniture/Windows.jsx` | 修改 | ~90 |
| `src/components/Office/Office.jsx` | 修改 | ~40 |
| `src/App.jsx` | 修改（集成） | ~160 |
| `src/styles/global.css` | 修改（CSS 变量） | ~70 |

### 验收标准逐条审查

| AC | 标准 | 结果 | 说明 |
|----|------|------|------|
| AC-1 | 6 个时段切换正确，overlay 色调与规格一致 | ✅ | `PHASE_CONFIG` 中 6 个时段的 overlay 颜色和 windowSky 色值与规格**完全一致**。`calcPhase()` 时段边界正确：dawn 5-8, day 9-13, afternoon 14-16, sunset 17-19, evening 20-23, night 0-4。 |
| AC-2 | 时段之间过渡 ≥60s 渐变，无突变闪烁 | ✅ | `.lighting-overlay` CSS `transition: background 120s linear`（2 分钟渐变），满足 ≥60s 要求。Window 背景同样有 `transition: background 120s linear`。 |
| AC-3 | 手动切换按钮可选择任意时段或恢复自动 | ✅ | `LightingOverlay.jsx` 渲染 6 个时段选项 + "🔄 自动"选项，点击调用 `setManualOverride`。按钮位于左上角 `top: 8px; left: 8px`，尺寸 24×24px，图标为当前时段 emoji。z-index 300 > overlay 200。 |
| AC-4 | 手动选择持久化到 localStorage，刷新后保留 | ✅ | `useDayNightCycle.js` 使用 `localStorage.getItem/setItem('pixelOffice_lighting')`，初始化时读取，切换时写入，选"自动"时 `removeItem`。有 `try/catch` 保护。 |
| AC-5 | evening/night 窗户内出现闪烁星星 | ✅ | `Windows.jsx` 在 `phase === 'evening' || 'night'` 时渲染 `.star` 元素。evening 3 颗，night 5 颗，与规格"2-3 颗"和"4-5 颗"一致。4px×4px 白色，`starTwinkle` 2s 周期动画。 |
| AC-6 | overlay 不拦截鼠标事件 | ✅ | `.lighting-overlay` 设置 `pointer-events: none`。切换按钮容器 `.time-phase-toggle` 单独设置 `pointer-events: auto`。 |
| AC-7 | 性能：无额外重绘，overlay 使用 GPU 合成层 | ⚠️ | overlay 通过 `background` transition 实现（触发 Paint），未使用 `will-change` 或 `opacity`/`transform` 等 GPU 合成属性。**建议**：使用 `background-color` + `will-change: background-color` 或改用 `opacity` 方案以促进 GPU 合成。影响不大，P2 级优化。 |
| AC-8 | 不影响已有挂钟功能 | ✅ | `Clock` 组件渲染在 overlay 之前（z-index 低于 200），但 overlay `pointer-events: none` 不影响交互。时段切换不触及 Clock 组件逻辑。 |

### 规格偏差

| 偏差 | 严重程度 | 说明 |
|------|----------|------|
| 夜间屏幕发光增强 | ⚠️ Minor | 规格要求 evening/night 时 `box-shadow: 0 0 8px var(--screen-glow)` 增强电脑屏幕光晕。**未实现**。 |
| 深夜打瞌睡动画 | ⚠️ Minor | 规格要求 night 时段部分角色"头前倾 4px"的打瞌睡动画。**未实现**。这是 P2 增强特效。 |
| 黄昏阴影拉长 | ⚠️ Minor | 规格要求 sunset 时"地面阴影从 4px 增至 ~8px"。**未实现**。P2 特效。 |
| 晨光窗户光线加速 | ⚠️ Minor | 规格要求 dawn 时"窗户光线动画加速至 3s"。**未实现**。P2 特效。 |

---

## F-V2-02 实时代码雨

### 文件清单

| 文件 | 类型 | 行数 |
|------|------|------|
| `src/components/CodeRain/CodeRain.jsx` | 新增 | ~130 |
| `src/components/CodeRain/CodeRain.css` | 新增 | ~70 |
| `src/components/CodeRain/codeLines.js` | 新增 | ~40 |
| `src/components/Character/Desk.jsx` | 修改 | ~200 |
| `src/components/Character/Character.jsx` | 修改（状态透传） | ~60 |

### 验收标准逐条审查

| AC | 标准 | 结果 | 说明 |
|----|------|------|------|
| AC-1 | Devon coding 时双屏可见多彩代码行持续向上滚动 | ✅ | `CodeRain` 组件在 `coding` 模式下渲染 `ScrollingLines`，主屏使用 `generateScreenLines('coding')` 生成 `#00FF41/#3498DB/#FFFFFF/#F1C40F` 四色代码行，4s 周期滚动。 |
| AC-2 | Devon debugging 时屏幕变为红色/黄色日志，滚动加速 | ⚠️ | **主屏**正确：`generateScreenLines('debugging')` 使用 `#E74C3C/#FF6B6B/#F39C12` 红黄色系，`.code-rain-track.debugging` 加速至 2s。**副屏有 Bug**：副屏始终调用 `generateTerminalLines()` 返回绿色 `#00FF41`，debugging 时未切换为红色日志。见 Bug #3。 |
| AC-3 | Devon thinking 时屏幕暂停 + 光标闪烁 | ✅ | `thinking` 模式渲染 `CursorOnly` 组件，4×4px 白色方块，`cursorBlink` 1s step-end 动画。双屏统一显示光标。 |
| AC-4 | Devon idle 时主屏显示弹跳方块屏保，副屏暗淡 | ✅ | `ScreensaverBounce` 在 48×32px 区域内弹跳，`DimScreen` opacity 0.3。弹跳方块 4×4px，每步 4px，8fps 节流（125ms 间隔）。 |
| AC-5 | 状态切换时屏幕内容平滑过渡（200ms opacity 渐变） | ⚠️ | `.code-rain-container` 有 `transition: opacity 0.2s ease`，但模式切换时组件通过 `if/else` 条件渲染不同分支（`ScrollingLines` vs `CursorOnly` vs `ScreensaverBounce`），React 会 unmount/remount，**CSS transition 不生效**。见 Bug #4。 |
| AC-6 | 所有色条宽度为 4px 倍数，对齐像素网格 | ⚠️ | 色条宽度 `(3-11) * 4 = 12-44px` ✅。缩进 `0/4/8px` ✅。但 `.code-line` 的 `margin-bottom: 2px` **不是 4px 倍数**，破坏像素网格对齐。见 Bug #5。 |
| AC-7 | 60fps 无卡顿，使用 `will-change: transform` | ✅ | `.code-rain-track` 设置 `will-change: transform`，使用 CSS `transform: translateY` 动画，8fps 节流屏保。 |
| AC-8 | 不影响 Devon 以外的角色屏幕 | ✅ | `Desk.jsx` 的 `Monitors` 函数仅在 `characterId === 'devon'` 时渲染 `CodeRain`，其他角色保持原有静态屏幕内容。Quinn 特有红绿测试结果色块保留。 |

### 代码质量亮点

- `codeLines.js` 作为纯函数模块独立于组件，易于测试
- `ScreensaverBounce` 正确使用 `useRef` 存储 velocity 避免不必要的重渲染
- `useMemo` 缓存代码行数据，模式未变时不重新生成

---

## F-V2-03 角色间对话系统

### 文件清单

| 文件 | 类型 | 行数 |
|------|------|------|
| `src/data/dialogues.js` | 新增 | ~170 |
| `src/hooks/useDialogueSystem.js` | 新增 | ~140 |
| `src/components/DialogueBubble/DialogueBubble.jsx` | 新增 | ~60 |
| `src/components/DialogueBubble/DialogueBubble.css` | 新增 | ~80 |
| `src/components/Character/Character.jsx` | 修改（对话气泡渲染） | ~60 |
| `src/App.jsx` | 修改（对话分发） | ~160 |

### 验收标准逐条审查

| AC | 标准 | 结果 | 说明 |
|----|------|------|------|
| AC-1 | 页面加载后 30-60s 内出现第一组对话 | ✅ | `useDialogueSystem` 使用 `setTimeout` 随机 30-60s（`30000 + Math.random() * 30000`）调度。首次调度即生效。 |
| AC-2 | 对话气泡箭头正确指向对话对象方向 | ❌ | **Critical Bug**：箭头元素（`.dialogue-arrow-right`/`.dialogue-arrow-left`）是 `.dialogue-content` 的子元素，而 `.dialogue-content` 有 `clip-path` 多边形裁剪。箭头定位在 `right: -6px` / `left: -6px`（超出内容区域），**会被 clip-path 裁剪，不可见**。见 Bug #1。 |
| AC-3 | 对话文字以打字机效果逐字出现（~80ms/字） | ✅ | `TypewriterText` 组件使用 `setInterval(80ms)` 逐字 `slice`，text 变更时重置。 |
| AC-4 | 对话气泡（淡黄）与状态气泡（白色）视觉上清晰区分 | ✅ | 对话：`#FFF9E6` 淡黄 + `#B8860B` 金棕边框。状态：`#FFFFFF` 白 + `#333333` 黑边框。位置不同：对话 `top: -20px` 侧方 vs 状态 `top: -36px` 正上方。 |
| AC-5 | 同一时刻最多显示 1 组对话 | ✅ | `scheduleNext` 中检查 `if (!activeDialogue)` 才触发新对话。 |
| AC-6 | 同一对话 5 分钟内不重复 | ✅ | `recentDialoguesRef` Map 记录 `dialogueId → timestamp`，匹配时跳过 5min 内已用的对话。定期清理过期记录。 |
| AC-7 | 对话在播完后自动淡出（300ms fadeOut） | ⚠️ | 最后一句后等 1s 然后直接清空 `setDialogueLines([])`，**未应用 `dialogueFadeOut` CSS class**。CSS 中定义了 `.dialogue-fadeout` 动画但代码中从未使用。见 Bug #6。 |
| AC-8 | 彩蛋状态期间不触发对话 | ⚠️ | `BLOCKED_STATES` 包含 `'found-bug'`，但 `found-bug` 不是彩蛋状态，而是 Quinn 的正常 timeline 状态。这导致对话 d04（Quinn found-bug → Devon 的经典"bug vs feature"对话）**永远无法触发**。见 Bug #2。 |

### 对话内容库审查

| 项目 | 结果 | 说明 |
|------|------|------|
| 对话总数 | ✅ 20 组 | d01-d20，规格要求"20 组"，满足 |
| 状态覆盖 | ✅ | 覆盖 delegating, coding, debugging, thinking, testing, found-bug, planning, meeting, reviewing, idle |
| 角色覆盖 | ✅ | 四角色均有作为 speaker 和 target 的对话 |
| 通配符 | ✅ | d13-d16 使用 `*` 通配 + `$speaker/$target` 运行时替换 |
| 中文内容 | ✅ | 所有对话为中文 + emoji，符合项目风格 |

---

## 回归测试（v1 功能是否正常）

| 功能 | 结果 | 说明 |
|------|------|------|
| 角色状态轮转 | ✅ | `useStatusCycle` 未修改，Character.jsx 改动仅增加 dialogue props，不影响状态逻辑 |
| 角色点击 → InfoPanel | ✅ | `handleCharClick` 逻辑保持不变，新增 dialogue 渲染不影响 click handler |
| 咖啡机彩蛋 | ✅ | `handleCoffeeClick` 逻辑完整保留 |
| 橡皮鸭彩蛋 | ✅ | duck click + `rubber ducking` override 逻辑不变 |
| Orion 连点彩蛋 | ✅ | 5 次 click 触发 `please stop poking me` 逻辑保留 |
| Quinn bug flag 彩蛋 | ✅ | `data-easter="flag"` 点击触发 `found-bug` override 保留 |
| 白板 TODO overlay | ✅ | `WhiteboardOverlay` 保持不变 |
| 挂钟/布谷鸟 | ✅ | `Clock` + `onCuckoo` 回调完整保留 |
| 30s 空闲打哈欠 | ✅ | `useEasterEggs` + idle timer 逻辑不变 |
| 窗户/家具渲染 | ✅ | `Windows` 新增 `phase` prop 但默认 `--window-sky` CSS 变量在 `global.css` 中初始化为 `#87CEEB`（day 值），day 模式下与 v1 完全一致 |
| 状态气泡 | ✅ | `StatusBubble` 未修改 |

**结论**：v1 全部功能无回归问题。

---

## Bug 列表

| # | 严重程度 | 描述 | 位置 | 建议修复 |
|---|----------|------|------|----------|
| 1 | 🔴 Critical | **对话箭头被 clip-path 裁剪不可见**：`.dialogue-arrow-right/left` 定位在 `right: -6px` / `left: -6px` 超出 `.dialogue-content` 区域，而 `.dialogue-content` 设置了 `clip-path: polygon(...)` 会裁剪所有超出范围的子元素，箭头完全不可见。 | `DialogueBubble.css` L18-41 | 将箭头移到 `.dialogue-content` **外部**（作为 `.dialogue-bubble` 的直接子元素），或删除 `.dialogue-content` 的 `clip-path`，改用像素风 `border` 模拟切角。 |
| 2 | 🟠 Major | **`found-bug` 误入阻止列表，d04 对话永远无法触发**：`BLOCKED_STATES` 包含 `'found-bug'`，但这是 Quinn timeline 的正常状态（非彩蛋），且 d04 对话 `trigger.speakerState === 'found-bug'`。阻止逻辑检查"任意角色处于 blocked state"则返回空，导致 Quinn found-bug 对话永远不触发。 | `useDialogueSystem.js` L8-11 | 从 `BLOCKED_STATES` 中移除 `'found-bug'`。如需避免 found-bug 彩蛋（flag 点击触发）期间的冲突，可在匹配时检查角色是否处于 override 而非 timeline 自然状态。 |
| 3 | 🟠 Major | **debugging 模式副屏仍显示绿色终端**：`ScrollingLines` 中 `screen === 'secondary'` 分支无条件调用 `generateTerminalLines()`（固定 `#00FF41` 绿色），debugging 时副屏应切换为红色日志快速滚动。 | `CodeRain.jsx` L66-69 | 修改副屏逻辑：当 `mode === 'debugging'` 时也使用 `generateScreenLines('debugging')` 或新增 `generateDebugTerminalLines()` 生成红色终端行。 |
| 4 | 🟠 Major | **代码雨模式切换无过渡动画**：`CodeRain` 组件通过 `if/else` 条件渲染不同子组件（`ScrollingLines` / `CursorOnly` / `ScreensaverBounce`），状态切换时 React unmount 旧组件 + mount 新组件，CSS `transition: opacity 0.2s` 无法跨组件生效，造成硬切。 | `CodeRain.jsx` L16-30 | 使用双层叠加方案：同时渲染新旧内容，通过 `opacity` 交叉淡入淡出。或使用 CSS `animation-fill-mode` + `key` 触发入场动画。 |
| 5 | 🟡 Minor | **代码行间距不符合 4px 像素网格**：`.code-line` 的 `margin-bottom: 2px` 不是 4px 的倍数，导致代码行间距破坏像素对齐（4px 行高 + 2px 间距 = 6px，不是 4 的倍数）。 | `CodeRain.css` L28 | 将 `margin-bottom` 改为 `0`（紧密排列）或 `4px`（一个像素块间距），保持 4px 网格对齐。 |
| 6 | 🟡 Minor | **对话淡出动画未实现**：CSS 中定义了 `.dialogue-fadeout` + `dialogueFadeOut` keyframes，但 `useDialogueSystem.js` 播放结束后直接 `setDialogueLines([])`，未先添加 fadeout class 再延迟移除。 | `useDialogueSystem.js` L88-91 | 在清除前先设置 `fading: true` 标志传给 `DialogueBubble`，让其添加 `.dialogue-fadeout` class，300ms 动画完成后再 `setDialogueLines([])`。 |
| 7 | 🟡 Minor | **对话气泡 `white-space: nowrap` 导致长文本溢出**：`.dialogue-content` 设置 `white-space: nowrap`，但部分对话如"正在跟客户确认优先级 📋"（d03）较长，加上 `max-width: 160px` 和 7px 像素字体，可能超出容器。 | `DialogueBubble.css` L22 | 改为 `white-space: normal` + `word-break: break-all`，或根据文本长度自适应。 |
| 8 | 🟡 Minor | **代码雨 `CODE_COLORS` 缺少规格中的 `#E74C3C` 红色**：规格中 coding 色板为 `['#00FF41', '#3498DB', '#FFFFFF', '#F1C40F', '#E74C3C']` 五色，实际 `CODE_COLORS` 仅四色，缺少红色。 | `codeLines.js` L3 | 添加 `'#E74C3C'` 到 `CODE_COLORS` 数组。 |
| 9 | 🔵 Cosmetic | **夜间屏幕无额外发光效果**：规格要求 evening/night 时电脑屏幕 `box-shadow: 0 0 8px var(--screen-glow)` 增强光晕效果。未实现。 | `Desk.jsx` / 需新增 CSS | 在 evening/night phase 时给 `.screen-flicker` 添加 `box-shadow` 或通过 CSS 变量 `--screen-glow-intensity` 控制。 |
| 10 | 🔵 Cosmetic | **时段选择菜单无当前时段高亮（auto 模式下）**：auto 模式时，菜单中当前自动检测的时段没有 active 高亮。`active` class 仅在 `!isAuto && phase === p` 时添加。 | `LightingOverlay.jsx` L67 | 改为 `phase === p ? 'active' : ''`，auto 模式下也高亮当前时段以提供视觉反馈。 |

---

## 改进建议

### 架构 & 代码质量

1. **`useDialogueSystem` 的 `useEffect` 依赖问题**：`scheduleNext` 在 effect 内部递归调用自身，但 effect 的 deps 包含 `activeDialogue`、`findMatches`、`playDialogue`。`findMatches` 和 `playDialogue` 虽然用了 `useCallback`，但 `findMatches` 依赖 `characterStates` 对象引用（每次 `setCharacterStates` 都可能创建新引用），会导致 effect 频繁重建定时器。**建议**：将 `characterStates` 和 `activeDialogue` 存入 `useRef`，减少 effect 重执行。

2. **状态收集轮询可优化**：`App.jsx` 中每 2s 轮询 `charRefs` 收集角色状态传给对话系统。可考虑让 `useStatusCycle` 通过 callback 通知状态变更，改为事件驱动。

3. **CodeRain `useMemo` 的 `mode` 依赖**：副屏 `screen === 'secondary'` 时忽略 `mode` 但 `mode` 仍在 deps 中，导致 debugging 切换时不必要地重新生成绿色终端行。

### 视觉体验

4. **对话气泡定位微调**：当 `point-left` 时 `right: 100%` 可能在窗口左边缘的角色（Orion/Devon x=24px）上溢出画布。建议加 `min-left: 0` 约束或改为绝对坐标定位。

5. **星星位置硬编码**：`EVENING_STARS` / `NIGHT_STARS` 的 `x/y` 值为绝对 px（非 PX 倍数），如 `{ x: 12, y: 8 }` 是 3/2 个像素块，建议统一使用 PX 倍数确保像素对齐：`{ x: 3*PX, y: 2*PX }`。

6. **LightingOverlay 按钮可增加 tooltip**：当前仅有 `title` 属性，可增加像素风 tooltip 标注"点击切换日夜"以提升发现性。

### 性能

7. **`ScreensaverBounce` 可改用 CSS animation**：当前用 JS `requestAnimationFrame` + state 更新驱动弹跳，每 125ms 触发一次 React 重渲染。可改用纯 CSS `@keyframes` 实现弹跳路径，减少 JS 开销。

---

## 结论

### Sprint 1 交付状态：⚠️ **有条件通过**

三个核心功能的主干逻辑实现正确，组件化设计清晰，hooks 封装合理，与 v1 功能无回归冲突。**可在修复以下阻塞项后发布**：

#### 发布前必须修复（Blockers）

| Bug # | 说明 | 预估工时 |
|-------|------|----------|
| #1 | 对话箭头被 clip-path 裁剪不可见（Critical） | 0.5h |
| #2 | `found-bug` 误入 BLOCKED_STATES（Major） | 0.25h |
| #3 | debugging 副屏仍为绿色（Major） | 0.5h |

#### 建议本轮修复（Should Fix）

| Bug # | 说明 | 预估工时 |
|-------|------|----------|
| #4 | 代码雨模式切换无过渡 | 1h |
| #5 | 代码行间距 2px 不对齐 | 5min |
| #6 | 对话淡出动画未生效 | 0.5h |
| #7 | 对话气泡长文本溢出 | 10min |
| #8 | coding 色板缺少红色 | 2min |

#### 后续迭代优化（Won't Block）

| Bug # / 建议 | 说明 |
|--------------|------|
| #9, #10 | 夜间屏幕发光、菜单高亮 |
| 规格偏差 | 打瞌睡动画、黄昏阴影拉长、晨光光线加速 |
| 改进建议 1-7 | 架构优化、性能优化、视觉微调 |

**修复 3 个 Blocker 后，Sprint 1 可达到发布标准。** 🎮
