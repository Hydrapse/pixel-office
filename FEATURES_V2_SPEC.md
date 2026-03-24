# Pixel Office — v2 功能规格文档

> 版本 v1.0 · PM Agent · 2026-03-15
>
> 本文档为 ROADMAP.md 中规划的 6 项新功能提供**可直接进入开发**的详细规格。
> 每项功能均基于对现有代码（33 文件 / 2,633 行）的逐行审查编写，所有坐标、
> 类名、Hook 签名、CSS 变量均引用实际代码库。

---

## 目录

| # | 功能 | 优先级 | 工作量 | 可并行 |
|---|------|--------|--------|--------|
| [F-V2-01](#f-v2-01--日夜光照循环) | 日夜光照循环 | 🥇 P0 | **M** 3-4d | ✅ 独立 |
| [F-V2-02](#f-v2-02--实时代码雨) | 实时代码雨 | 🥈 P0 | **S** 2-3d | ✅ 独立 |
| [F-V2-03](#f-v2-03--角色间对话系统) | 角色间对话系统 | 🥉 P1 | **M** 4-5d | ✅ 独立 |
| [F-V2-04](#f-v2-04--任务看板) | 任务看板 | P1 | **M** 4-5d | ⚠️ 与 F-V2-03 共享状态读取 |
| [F-V2-05](#f-v2-05--角色行走系统) | 角色行走系统 | P2 | **L** 6-8d | ⚠️ 需 F-V2-01 完成（z-index 联动） |
| [F-V2-06](#f-v2-06--访客互动系统) | 访客互动系统 | P2 | **L** 8-10d | ⚠️ 需 F-V2-05 完成（行走复用） |

### 依赖关系图

```
F-V2-01 日夜光照 ─────────┐
F-V2-02 代码雨 (独立)      │
F-V2-03 对话系统 (独立)    ├──→ F-V2-05 角色行走 ──→ F-V2-06 访客互动
F-V2-04 任务看板 (独立)    │
                           │
         前三项可完全并行 ──┘
```

### 并行开发建议

- **Sprint 1**（Week 1-2）：F-V2-01 + F-V2-02 + F-V2-03 三项并行，无交叉依赖
- **Sprint 2**（Week 2-3）：F-V2-04（可与 Sprint 1 尾部重叠）
- **Sprint 3**（Week 3-5）：F-V2-05（依赖 F-V2-01 的 z-index 动态系统）
- **Sprint 4**（Week 5-7）：F-V2-06（依赖 F-V2-05 的行走引擎 + 动画序列）

---

## F-V2-01 · 日夜光照循环

### 功能描述

办公室光照根据用户浏览器本地时间实时变化，划分 6 个时段，每个时段有独立的
色调滤镜、窗户色彩和环境特效。与已有的实时挂钟（`Clock.jsx`）形成完整的
时间感知体验。

### 用户故事

| # | 角色 | 故事 |
|---|------|------|
| US-D1 | 访客 | 我在早晨打开页面，办公室透着暖黄晨光；晚上再看，灯光变暗窗外有星星 |
| US-D2 | 访客 | 我能手动切换时段（白天 / 黑夜），不受真实时间限制 |
| US-D3 | 访客 | 光照切换是渐变的，不会突然闪变 |

### 详细设计规格

#### 时段定义

| 时段 | 小时范围 | overlay 颜色 | 窗户色 | 环境特效 |
|------|----------|-------------|--------|----------|
| 🌅 晨光 dawn | 05:00-08:59 | `rgba(255,200,100,0.07)` | `#FFD4A0` 暖橙 | 窗户光线动画加速至 3s |
| ☀️ 日间 day | 09:00-13:59 | `transparent` | `#87CEEB` 天空蓝（现有值） | 无额外效果（基准） |
| 🌤️ 午后 afternoon | 14:00-16:59 | `rgba(255,180,60,0.04)` | `#7EC8E3` 浅蓝 | 窗户光线轻微偏暖 |
| 🌇 黄昏 sunset | 17:00-19:59 | `rgba(255,100,30,0.12)` | `#FF8C42` 橙红 | 地面阴影拉长（伪影 4px→8px） |
| 🌙 夜幕 evening | 20:00-23:59 | `rgba(20,20,80,0.22)` | `#2C3E6B` 深蓝 | 窗户绘制 2-3 颗星星（4px 白块闪烁）；电脑屏幕 `box-shadow: 0 0 8px var(--screen-glow)` |
| 🌑 深夜 night | 00:00-04:59 | `rgba(10,10,50,0.30)` | `#1A1A3E` 极深蓝 | 星星增至 4-5 颗；部分角色偶尔"打瞌睡"（头前倾 4px） |

#### 新增文件

```
src/hooks/useDayNightCycle.js      ← Hook：时段计算 + CSS 变量写入
src/components/LightingOverlay/
  LightingOverlay.jsx              ← overlay 层 + 手动切换按钮
  LightingOverlay.css              ← 过渡动画 + 星星 keyframes
```

#### 关键实现

```javascript
// useDayNightCycle.js
export function useDayNightCycle() {
  const [phase, setPhase] = useState(() => calcPhase(new Date()));
  const [manualOverride, setManualOverride] = useState(null); // localStorage

  useEffect(() => {
    const id = setInterval(() => {
      if (!manualOverride) setPhase(calcPhase(new Date()));
    }, 60_000); // 每分钟检查一次即可
    return () => clearInterval(id);
  }, [manualOverride]);

  return { phase: manualOverride || phase, setManualOverride, isAuto: !manualOverride };
}

function calcPhase(date) {
  const h = date.getHours();
  if (h >= 5  && h < 9)  return 'dawn';
  if (h >= 9  && h < 14) return 'day';
  if (h >= 14 && h < 17) return 'afternoon';
  if (h >= 17 && h < 20) return 'sunset';
  if (h >= 20)           return 'evening';
  return 'night';
}
```

#### LightingOverlay 定位

```jsx
// 在 Office.jsx 的 </div> 关闭标签前、children 之后插入
<LightingOverlay phase={phase} />
```

```css
.lighting-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 200;                     /* 高于所有角色/家具 (现有最高 z-index: 100 状态气泡) */
  transition: background 120s linear; /* 2 分钟渐变过渡 */
}
```

#### 手动切换按钮

- 位置：画布**左上角** `top: 8px; left: 8px`
- 尺寸：24×24px（6×6 像素块）
- 图标：当前时段对应 emoji（☀️/🌅/🌙 等），像素方块背景
- 点击行为：弹出 6 项时段选择 + "自动" 选项，选中后写入 `localStorage('pixelOffice_lighting')`
- z-index: 300（在 overlay 之上）

#### 窗户联动

现有 `Windows.jsx` 中窗户使用硬编码 `#87CEEB`，需改为读取 CSS 变量：

```css
:root {
  --window-sky: #87CEEB;           /* 默认 day */
}
```

各时段通过 `useDayNightCycle` 写入对应值。

#### 星星效果（evening / night）

```css
.star {
  position: absolute;
  width: 4px;
  height: 4px;
  background: #FFFFFF;
  animation: starTwinkle 2s ease-in-out infinite;
}

@keyframes starTwinkle {
  0%, 100% { opacity: 0.3; }
  50% { opacity: 1; }
}
```

星星渲染在窗户内部（`Windows.jsx` 子元素），仅当 `phase === 'evening' || phase === 'night'` 时显示。

### 验收标准

| # | 标准 | 验证方式 |
|---|------|----------|
| AC-1 | 6 个时段切换正确，overlay 色调与规格一致 | 手动修改系统时间遍历 6 个时段 |
| AC-2 | 时段之间过渡 ≥60s 渐变，无突变闪烁 | 在临界时刻观察 |
| AC-3 | 手动切换按钮可选择任意时段或恢复自动 | 点击测试全部选项 |
| AC-4 | 手动选择持久化到 localStorage，刷新后保留 | 刷新页面验证 |
| AC-5 | evening/night 窗户内出现闪烁星星 | 切换到对应时段观察 |
| AC-6 | overlay 不拦截鼠标事件（pointer-events:none） | 在夜间模式下点击角色/咖啡机 |
| AC-7 | 性能：无额外重绘，overlay 使用 GPU 合成层 | Chrome DevTools Performance |
| AC-8 | 不影响已有挂钟功能 | 整点布谷鸟正常触发 |

### 工作量

**M** — 3-4 天

| 子任务 | 时间 |
|--------|------|
| useDayNightCycle Hook + 时段逻辑 | 0.5d |
| LightingOverlay 组件 + CSS 过渡 | 0.5d |
| Windows.jsx 改造（CSS 变量 + 星星） | 0.5d |
| 手动切换按钮 UI + localStorage | 0.5d |
| 夜间电脑屏幕发光增强 + 深夜打瞌睡 | 0.5d |
| 联调 + 边界时段测试 | 0.5d |

### 依赖关系

- **前置**：无
- **被依赖**：F-V2-05（角色行走需要动态 z-index 体系，与 overlay z-index 协调）

---

## F-V2-02 · 实时代码雨

### 功能描述

Devon 的双显示器屏幕上显示持续滚动的像素风代码/终端输出。内容和风格随
Devon 的当前状态动态切换（coding → 彩色代码行；debugging → 红色错误日志；
idle → 屏保/光标闪烁）。

### 用户故事

| # | 角色 | 故事 |
|---|------|------|
| US-C1 | 访客 | 我看到 Devon 的屏幕上有代码在滚动，感觉他真的在写代码 |
| US-C2 | 访客 | Devon 切换到 debugging 状态时，屏幕变成红色错误日志 |
| US-C3 | 访客 | Devon idle 时，屏幕显示一个闪烁光标——他在发呆 |

### 详细设计规格

#### 目标元素

Devon 的双显示器在 `Desk.jsx` 的 `Monitors` 函数中渲染。现有屏幕内容为
3 条静态 `<div>` 色条 + `screen-flicker` 动画。本功能将其替换为动态滚动内容。

#### 显示器定位（现有）

| 显示器 | CSS 位置 | 屏幕可用区域 |
|--------|----------|-------------|
| 主屏（左）| `top: 2*PX, left: 2*PX` | 14×10 PX = 56×40 CSS px（减去 4px border → **48×32px 可用**） |
| 副屏（右）| `top: 2*PX, left: 18*PX` | 同上 **48×32px 可用** |

#### 状态→内容映射

| Devon 状态 | 主屏内容 | 副屏内容 | 色调 |
|------------|----------|----------|------|
| `coding` | 彩色代码行向上滚动（绿/蓝/白混合） | 终端输出（绿色字 + `$` 提示符） | 主：多彩；副：终端绿 |
| `debugging` | 红色错误堆栈 + 黄色警告交替 | 日志快速滚动（红色主调） | 全红/黄警告色 |
| `thinking` | 屏幕暂停，光标闪烁（白色块 4px 闪烁） | 同主屏 | 暗色 + 白光标 |
| `idle` | 像素屏保：单个 4px 方块在屏幕内弹跳 | 屏幕暗淡 (opacity: 0.3) | 暗灰 |

#### 代码行生成规则

每行代码为一个 `<div>`，宽度随机在 3-11 像素块（12-44px）之间，高度 1 像素块（4px）：

```javascript
// src/components/CodeRain/codeLines.js
function generateCodeLine() {
  const colors = ['#00FF41', '#3498DB', '#FFFFFF', '#F1C40F', '#E74C3C'];
  const width = (Math.floor(Math.random() * 9) + 3) * PX; // 12-44px
  const color = colors[Math.floor(Math.random() * colors.length)];
  const indent = Math.floor(Math.random() * 3) * PX;       // 0, 4, 8px 缩进
  return { width, color, indent };
}
```

#### 滚动动画

```css
.code-rain-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.code-rain-track {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  animation: codeScroll 4s linear infinite;    /* coding 状态 */
}

.code-rain-track.debugging {
  animation-duration: 2s;                       /* debugging 滚动加快 */
}

.code-rain-track.idle {
  animation: none;                              /* idle 暂停滚动 */
}

@keyframes codeScroll {
  from { transform: translateY(0); }
  to   { transform: translateY(-50%); }         /* 循环滚动：内容重复两份 */
}
```

#### 闪烁光标（thinking/idle）

```css
.cursor-blink {
  width: 4px;
  height: 4px;
  background: #FFFFFF;
  animation: cursorBlink 1s step-end infinite;
}

@keyframes cursorBlink {
  0%, 100% { opacity: 1; }
  50%     { opacity: 0; }
}
```

#### 屏保弹跳方块（idle）

```javascript
// 4×4px 方块在 48×32px 区域内弹跳，每帧移动 4px（对齐像素网格）
// 使用 requestAnimationFrame + 8fps 节流
```

#### 新增文件

```
src/components/CodeRain/
  CodeRain.jsx               ← 代码滚动容器 + 状态感知
  CodeRain.css               ← 滚动/闪烁动画
  codeLines.js               ← 代码行数据生成器
```

#### 接入点

修改 `Desk.jsx` 的 `Monitors` 函数，当 `characterId === 'devon'` 时，
将静态屏幕内容替换为 `<CodeRain state={state} screen="primary|secondary" />`。
需要从 `Character.jsx` 向下透传 `currentState` 到 `Desk`。

### 验收标准

| # | 标准 |
|---|------|
| AC-1 | Devon coding 时双屏可见多彩代码行持续向上滚动 |
| AC-2 | Devon debugging 时屏幕变为红色/黄色日志，滚动加速 |
| AC-3 | Devon thinking 时屏幕暂停 + 光标闪烁 |
| AC-4 | Devon idle 时主屏显示弹跳方块屏保，副屏暗淡 |
| AC-5 | 状态切换时屏幕内容平滑过渡（200ms opacity 渐变） |
| AC-6 | 所有色条宽度为 4px 倍数，对齐像素网格 |
| AC-7 | 60fps 无卡顿（Chrome Performance 验证），使用 `will-change: transform` |
| AC-8 | 不影响 Devon 以外的角色屏幕（Orion/Parker/Quinn 保持现有静态 screen-flicker） |

### 工作量

**S** — 2-3 天

| 子任务 | 时间 |
|--------|------|
| CodeRain 组件 + 代码行生成器 | 1d |
| 4 种状态视觉效果 + CSS 动画 | 0.5d |
| Desk.jsx 改造 + 状态透传 | 0.5d |
| 弹跳屏保逻辑 + 联调 | 0.5d |

### 依赖关系

- **前置**：无
- **被依赖**：无（纯视觉增强，与其他功能正交）

---

## F-V2-03 · 角色间对话系统

### 功能描述

角色之间基于状态关联触发对话气泡。对话采用像素风漫画气泡样式（区别于头顶
的状态气泡），以打字机效果逐字显示，模拟角色之间的日常交流。

### 用户故事

| # | 角色 | 故事 |
|---|------|------|
| US-DG1 | 访客 | 我看到 Orion 对 Devon 说"这个模块下午能 ship 吗？"，Devon 回"再给我两杯咖啡 ☕" |
| US-DG2 | 访客 | 对话气泡的箭头指向对话对象方向，让我清楚谁在跟谁说话 |
| US-DG3 | 访客 | 对话和状态气泡不冲突，我能同时看到两者 |

### 详细设计规格

#### 对话气泡 vs 状态气泡对比

| 属性 | 状态气泡（现有） | 对话气泡（新增） |
|------|-----------------|-----------------|
| 位置 | 角色头顶正上方 `top: -36px` | 角色侧方（左或右），`top: -20px` |
| 箭头方向 | 向下指向角色 | 侧向指向对话对象 |
| 背景 | 白色 `var(--bubble-bg)` | 淡黄 `#FFF9E6`（区分） |
| 边框 | `2px solid #333` | `2px solid #B8860B`（金棕色） |
| 字体 | 8px, 状态枚举值 | 7px, 自由文本（中/英） |
| 持续时间 | 跟随状态周期 | 固定 5s 后淡出 |
| 浮动 | `bubbleFloat` 2s | 无浮动（静止更像漫画） |
| z-index | 100（现有） | 110（略高于状态气泡） |

#### 气泡样式

```
    ╭───────────────────╮
    │ 再给我两杯咖啡 ☕  │
    ╰───────────────┬───╯
                    ◁ ← 侧向箭头（指向对话发起者方向）
```

```css
.dialogue-bubble {
  position: absolute;
  top: -20px;
  z-index: 110;
  pointer-events: none;
  max-width: 160px;
}

/* 箭头方向 */
.dialogue-bubble.point-left {
  right: 100%;
  margin-right: 4px;
}
.dialogue-bubble.point-right {
  left: 100%;
  margin-left: 4px;
}

.dialogue-content {
  padding: 4px 8px;
  background: #FFF9E6;
  border: 2px solid #B8860B;
  font-family: 'Press Start 2P', monospace;
  font-size: 7px;
  line-height: 1.4;
  color: #333;
  clip-path: polygon(
    4px 0%, calc(100% - 4px) 0%,
    100% 4px, 100% calc(100% - 4px),
    calc(100% - 4px) 100%, 4px 100%,
    0% calc(100% - 4px), 0% 4px
  );
}

/* 侧向三角箭头 */
.dialogue-arrow-right {
  position: absolute;
  top: 50%;
  right: -6px;
  transform: translateY(-50%);
  border-top: 4px solid transparent;
  border-bottom: 4px solid transparent;
  border-left: 6px solid #B8860B;
}
.dialogue-arrow-left {
  position: absolute;
  top: 50%;
  left: -6px;
  transform: translateY(-50%);
  border-top: 4px solid transparent;
  border-bottom: 4px solid transparent;
  border-right: 6px solid #B8860B;
}
```

#### 打字机效果

```jsx
// 逐字显示，每字符间隔 80ms
function TypewriterText({ text, onComplete }) {
  const [displayed, setDisplayed] = useState('');
  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) { clearInterval(id); onComplete?.(); }
    }, 80);
    return () => clearInterval(id);
  }, [text]);
  return <span>{displayed}</span>;
}
```

#### 对话内容库

```javascript
// src/data/dialogues.js — 共 40+ 条，按触发条件分组
export const DIALOGUES = [
  // ===== Orion (delegating) → Devon/Quinn/Parker =====
  {
    trigger: { speaker: 'orion', speakerState: 'delegating', target: 'devon', targetState: 'coding' },
    lines: [
      { from: 'orion', text: '这个模块下午能 ship 吗？' },
      { from: 'devon', text: '再给我两杯咖啡的时间 ☕' },
    ],
  },
  {
    trigger: { speaker: 'orion', speakerState: 'delegating', target: 'quinn', targetState: 'testing' },
    lines: [
      { from: 'orion', text: '回归测试跑完了吗？' },
      { from: 'quinn', text: '还在跑…目前 3 个红灯 🚨' },
    ],
  },

  // ===== Devon ↔ Quinn (经典矛盾) =====
  {
    trigger: { speaker: 'quinn', speakerState: 'found-bug', target: 'devon', targetState: '*' },
    lines: [
      { from: 'quinn', text: '又找到一个 bug 🐛' },
      { from: 'devon', text: '那是 feature，不是 bug' },
      { from: 'quinn', text: '…我写进报告了' },
    ],
  },
  {
    trigger: { speaker: 'devon', speakerState: 'debugging', target: 'quinn', targetState: '*' },
    lines: [
      { from: 'devon', text: '这个 bug 谁报的？' },
      { from: 'quinn', text: '我 😊 附了复现步骤' },
    ],
  },

  // ===== Parker 协调 =====
  {
    trigger: { speaker: 'parker', speakerState: 'meeting', target: 'orion', targetState: '*' },
    lines: [
      { from: 'parker', text: '下午的需求评审准备好了' },
      { from: 'orion', text: '好的，把文档发群里' },
    ],
  },
  {
    trigger: { speaker: 'parker', speakerState: 'planning', target: 'devon', targetState: 'idle' },
    lines: [
      { from: 'parker', text: '新的 spec 出来了 📋' },
      { from: 'devon', text: '收到，先喝完这杯' },
    ],
  },

  // ===== 日常闲聊（任意 idle 时触发） =====
  {
    trigger: { speaker: '*', speakerState: 'idle', target: '*', targetState: 'idle' },
    lines: [
      { from: '$speaker', text: '要不要一起叫外卖？' },
      { from: '$target', text: '我刚吃过…你点吧' },
    ],
  },
  // ... 共 40+ 组
];
```

> `'*'` 表示匹配任意角色/状态；`'$speaker'`/`'$target'` 在运行时替换为实际角色名。

#### 触发逻辑

```javascript
// src/hooks/useDialogueSystem.js
// 每 30-60s（随机间隔）检查一次：
// 1. 遍历 DIALOGUES，找出所有匹配当前状态组合的对话
// 2. 从匹配集中随机选一组
// 3. 避免同一组对话在 5 分钟内重复
// 4. 同一时刻最多 1 组对话在进行

// 对话播放序列：
// line[0] 显示 → 等 2.5s → line[1] 显示 → 等 2.5s → (可选 line[2]) → 等 1s → 全部淡出
```

#### 新增文件

```
src/data/dialogues.js                    ← 对话内容库（40+ 组）
src/hooks/useDialogueSystem.js           ← 触发逻辑 + 播放状态机
src/components/DialogueBubble/
  DialogueBubble.jsx                     ← 气泡渲染 + 打字机
  DialogueBubble.css                     ← 样式 + 动画
```

#### 接入点

在 `App.jsx` 中调用 `useDialogueSystem`，传入当前所有角色状态。活跃对话
渲染为 `<DialogueBubble>` 组件，挂载在对应 `character-wrapper` 内。

### 验收标准

| # | 标准 |
|---|------|
| AC-1 | 页面加载后 30-60s 内出现第一组对话 |
| AC-2 | 对话气泡箭头正确指向对话对象方向（左侧角色→右指，右侧角色→左指） |
| AC-3 | 对话文字以打字机效果逐字出现（~80ms/字） |
| AC-4 | 对话气泡（淡黄）与状态气泡（白色）视觉上清晰区分，不遮挡 |
| AC-5 | 同一时刻最多显示 1 组对话；上组未结束时不触发下组 |
| AC-6 | 同一对话 5 分钟内不重复 |
| AC-7 | 对话在 5s 后自动淡出（300ms fadeOut） |
| AC-8 | 彩蛋状态（"need coffee"/"rubber ducking" 等）期间不触发对话 |

### 工作量

**M** — 4-5 天

| 子任务 | 时间 |
|--------|------|
| 对话内容库编写（40+ 组中英文） | 1d |
| useDialogueSystem Hook（触发逻辑 + 去重 + 播放状态机） | 1d |
| DialogueBubble 组件 + 打字机效果 + CSS | 1d |
| App.jsx 接入 + 方向计算 + 气泡定位 | 0.5d |
| 联调 + 边界测试（彩蛋冲突、多对话抢占等） | 0.5d |

### 依赖关系

- **前置**：无
- **被依赖**：F-V2-06（访客互动系统复用对话气泡组件）

---

## F-V2-04 · 任务看板

### 功能描述

将现有白板从静态 TODO 列表升级为动态三栏任务看板。任务卡片带角色色标，
随角色状态变化自动在列间流转。支持点击卡片查看任务详情。

### 用户故事

| # | 角色 | 故事 |
|---|------|------|
| US-K1 | 访客 | 我点击白板，看到一个三栏看板（待办 / 进行中 / 完成） |
| US-K2 | 访客 | Devon 进入 coding 状态时，"实现精灵动画"卡片自动从待办滑到进行中 |
| US-K3 | 访客 | 我点击一张卡片，能看到详情（描述 / 负责人 / 预估时间） |
| US-K4 | 访客 | 底部有进度条，显示整体完成百分比 |

### 详细设计规格

#### 看板 Overlay

- **尺寸**：480×340px（居中于 640×480 画布）
- **位置**：`position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%)`
- **背景**：`#1A1A2E` 深蓝，opacity 0.95
- **边框**：`2px solid #444`（与 InfoPanel 一致）
- **clip-path**：像素风圆角（同 StatusBubble 的 polygon）
- **z-index**：500（高于 lighting overlay）
- **打开动画**：从白板位置 `scale(0)` → `scale(1)`，300ms ease-out
- **关闭**：ESC / 点击外部 / ✕ 按钮

#### 三栏布局

```
┌────────────────────────────────────────────────────────┐
│  📋 任务看板                                    [✕]  │
│────────────────────────────────────────────────────────│
│  📥 待办 (3)    │  🔨 进行中 (2)   │  ✅ 完成 (4)    │
│  ┌──────────┐   │  ┌──────────┐    │  ┌──────────┐   │
│  │🟠 回归测试│   │  │🟢 精灵动画│    │  │🟢 项目搭建│   │
│  └──────────┘   │  │          │    │  └──────────┘   │
│  ┌──────────┐   │  └──────────┘    │  ┌──────────┐   │
│  │🔵 需求文档│   │  ┌──────────┐    │  │🟣 任务分配│   │
│  └──────────┘   │  │🟠 Bug验证 │    │  └──────────┘   │
│                 │  └──────────┘    │                  │
│────────────────────────────────────────────────────────│
│  完成率 44%  ████████░░░░░░░░░░                       │
└────────────────────────────────────────────────────────┘
```

#### 任务卡片

- **尺寸**：每张卡片 `width: 130px; height: 28px`
- **背景**：`#2A2A4E`（深蓝灰）
- **左侧色条**：4px 宽，使用角色主色（`character.color`）
- **文字**：Press Start 2P 6px 白色
- **hover**：`brightness(1.2)`
- **卡片移列动画**：`transition: all 0.5s ease-in-out`（位置 + opacity 渐变）

#### 任务数据

```javascript
// src/data/tasks.js
export const TASKS = [
  // ===== Done =====
  { id: 'T-01', title: '搭建项目脚手架',    assignee: 'devon',  column: 'done',
    detail: 'Vite + React 18 初始化，ESLint 配置完成', estimate: '2h' },
  { id: 'T-02', title: '设计像素调色板',    assignee: 'parker', column: 'done',
    detail: '完成 DESIGN.md 全部色值定义', estimate: '3h' },
  { id: 'T-03', title: '分配 Sprint 任务',  assignee: 'orion',  column: 'done',
    detail: '4 人任务分配 + timeline 确认', estimate: '1h' },
  { id: 'T-04', title: '编写测试计划',      assignee: 'quinn',  column: 'done',
    detail: 'R1 测试用例全覆盖', estimate: '4h' },

  // ===== In Progress — 状态联动 =====
  { id: 'T-05', title: '实现精灵动画组件',  assignee: 'devon',  column: 'todo',
    triggerState: 'coding', detail: 'CharacterSprite 4 状态帧动画', estimate: '8h' },
  { id: 'T-06', title: 'Bug 回归验证',      assignee: 'quinn',  column: 'todo',
    triggerState: 'testing', detail: 'R2 全量回归测试', estimate: '4h' },

  // ===== Todo =====
  { id: 'T-07', title: '撰写需求文档 v2',   assignee: 'parker', column: 'todo',
    triggerState: 'planning', detail: 'v2 功能 PRD 编写', estimate: '6h' },
  { id: 'T-08', title: '部署上线',          assignee: 'orion',  column: 'todo',
    triggerState: 'reviewing', detail: 'Vercel / GitHub Pages 部署', estimate: '2h' },
  { id: 'T-09', title: '响应式布局',        assignee: 'devon',  column: 'todo',
    detail: '移动端适配', estimate: '8h' },
];
```

#### 状态联动逻辑

```javascript
// src/hooks/useTaskBoard.js
// 监听所有角色当前状态，当 assignee 进入 task.triggerState 时：
// - 如果 task.column === 'todo' → 移到 'doing'
// - 当 assignee 离开 triggerState → 保持 'doing'（不自动回退）
// - 手动完成：点击卡片详情中的"标记完成"按钮 → 移到 'done'
```

#### 卡片详情弹窗

点击卡片后在看板内部弹出详情卡（不离开看板 overlay）：

- 尺寸：200×120px
- 内容：标题 / 负责人（头像色块 + 名字）/ 详细描述 / 预估时间 / 状态
- 底部按钮："标记完成" / "关闭"

#### 进度条

```css
.progress-bar {
  width: 100%;
  height: 12px;
  background: #2A2A4E;
  border: 2px solid #444;
}
.progress-fill {
  height: 100%;
  background: #2ECC71;
  transition: width 0.5s ease;
}
```

#### 新增文件

```
src/data/tasks.js                      ← 任务数据 + 联动配置
src/hooks/useTaskBoard.js              ← 状态联动 + 列管理
src/components/TaskBoard/
  TaskBoard.jsx                        ← 看板 overlay 主容器
  TaskBoard.css
  TaskCard.jsx                         ← 单张卡片
  TaskDetail.jsx                       ← 卡片详情弹窗
```

#### 接入点

修改 `App.jsx`：白板点击事件从打开 `WhiteboardOverlay` 改为打开 `TaskBoard`。
保留 `WhiteboardOverlay` 作为备选（可通过长按白板触发原版 TODO）。

### 验收标准

| # | 标准 |
|---|------|
| AC-1 | 点击白板弹出三栏看板，从白板位置缩放展开 |
| AC-2 | 至少 9 张任务卡片，分布在三列中 |
| AC-3 | Devon coding 时 T-05 自动从待办滑到进行中（0.5s 动画） |
| AC-4 | 点击卡片弹出详情面板，显示完整信息 |
| AC-5 | 底部进度条百分比 = done 数 / 总数，实时更新 |
| AC-6 | ESC / ✕ / 外部点击关闭看板 |
| AC-7 | 长按白板仍可触发原版 TODO 彩蛋 |

### 工作量

**M** — 4-5 天

| 子任务 | 时间 |
|--------|------|
| 任务数据定义 + useTaskBoard Hook | 1d |
| TaskBoard 三栏布局 + 动画 | 1d |
| TaskCard + TaskDetail 组件 | 1d |
| 状态联动逻辑 + 卡片移列动画 | 0.5d |
| App.jsx 改造 + 联调 | 0.5d |

### 依赖关系

- **前置**：无（读取角色状态使用现有 `useStatusCycle` 输出）
- **被依赖**：无

---

## F-V2-05 · 角色行走系统

### 功能描述

角色可以离开工位，沿预定义路径走到咖啡机、白板或其他角色工位进行交互，
然后返回。需要完整的路径点系统、行走精灵帧、行为触发逻辑和 z-index 动态管理。

### 用户故事

| # | 角色 | 故事 |
|---|------|------|
| US-W1 | 访客 | 我看到 Devon 站起来，走到咖啡机倒了杯咖啡，又走回去了 |
| US-W2 | 访客 | Parker 走到白板前看了一会儿，点了点头，然后回到座位 |
| US-W3 | 访客 | 行走时角色有左右交替的步行动画，不是"滑行" |
| US-W4 | 访客 | 角色走动时会从家具后面经过，前后层级关系正确 |

### 详细设计规格

#### 行走状态机

```
                  15% 概率
  ┌─────────────────────────────────────────────────┐
  │                                                 │
  ▼                                                 │
[sitting] ──idle触发──→ [standing_up] ──0.5s──→ [walking]
                                                    │
                          ┌───── 到达目的地 ─────────┘
                          ▼
                      [interacting] ──2-3s──→ [walking_back]
                                                    │
                          ┌───── 到达工位 ──────────┘
                          ▼
                      [sitting_down] ──0.5s──→ [sitting]
```

#### 路径点系统

所有坐标为**像素块单位**（×PX=4 得到 CSS 像素）。

```javascript
// src/data/walkPaths.js
export const WALK_TARGETS = {
  coffee:     { x: 50, y: 48 },  // 咖啡机前方
  whiteboard: { x: 12, y: 20 },  // 白板前方
};

// 每个角色的行走路径（拐点序列），避开家具
export const CHARACTER_PATHS = {
  orion: {
    desk: { x: 6, y: 22 },     // 现有 position
    toCoffee:     [[6,30], [50,30], [50,48]],
    toWhiteboard: [[6,20], [12,20]],
    toParker:     [[6,22], [50,22], [86,22]],
  },
  parker: {
    desk: { x: 86, y: 22 },
    toCoffee:     [[86,30], [50,30], [50,48]],
    toWhiteboard: [[86,20], [12,20]],
    toDevon:      [[86,50], [6,50], [6,62]],
  },
  devon: {
    desk: { x: 6, y: 62 },
    toCoffee:     [[6,52], [50,52], [50,48]],
    toWhiteboard: [[6,52], [6,30], [12,20]],
    toQuinn:      [[6,62], [50,62], [86,62]],
  },
  quinn: {
    desk: { x: 86, y: 62 },
    toCoffee:     [[86,52], [50,52], [50,48]],
    toWhiteboard: [[86,52], [86,30], [12,20]],
    toOrion:      [[86,30], [6,30], [6,22]],
  },
};
```

#### 行走精灵帧

每个角色需要新增行走动画帧，基于现有 `CharacterSprite.jsx` 的 CSS div 结构：

| 方向 | 帧数 | 动画描述 |
|------|------|----------|
| 向下（朝屏幕） | 2 帧交替 | 左脚前 → 右脚前（腿部 div 交替偏移 ±4px） |
| 向上（背对屏幕） | 2 帧交替 | 同上 + 头发可见、面部不可见 |
| 向左 | 2 帧交替 | 身体侧面视角，步伐交替 |
| 向右 | 与向左水平翻转 | `transform: scaleX(-1)` |

```css
/* 行走帧 — 腿部交替 */
.walking-sprite {
  animation: walkCycle 0.5s step-end infinite;  /* 2帧 @ 4fps */
}

@keyframes walkCycle {
  0%   { --leg-offset: -4px; }
  50%  { --leg-offset: 4px; }
}

/* 起身动画 */
.standing-up {
  animation: standUp 0.5s ease-out forwards;
}

@keyframes standUp {
  0%   { transform: translateY(0); }
  100% { transform: translateY(-8px); }  /* 从椅子高度起身 */
}
```

#### 行走速度与移动

- **速度**：每 tick 移动 1 像素块（4px），tick 频率 8fps → **32px/s**
- **移动方式**：`requestAnimationFrame` + 8fps 节流，每 tick 更新 `position: absolute` 的 `left`/`top`
- **路径跟随**：逐拐点移动，到达拐点后转向下一个拐点
- **方向判定**：根据下一拐点相对当前位置的 dx/dy，选择对应方向精灵

#### z-index 动态管理

现有 `Character.jsx` 中：
```javascript
zIndex: 20 + Math.floor(data.position.y / PX),
```

行走时 y 坐标变化，z-index 需实时更新：
```javascript
// 行走中持续更新
zIndex: 20 + Math.floor(currentY / PX)
```

需确保与 F-V2-01 的 `lighting-overlay`（z-index: 200）不冲突：角色行走 z-index 范围为 20-140，远低于 overlay。

#### 目的地交互动画

| 目的地 | 交互动画 | 持续时间 |
|--------|----------|----------|
| 咖啡机 | 面朝咖啡机站立 → 手举起（拿杯子）→ 放下 | 2.5s |
| 白板 | 面朝白板站立 → 头左右看 → 点头 | 2s |
| 其他角色工位 | 面朝对方 → 对话气泡"你忙吗？" → 等回应 | 3s（可联动 F-V2-03） |

#### 触发逻辑

```javascript
// src/hooks/useWalkSystem.js
// 触发条件：角色进入 'idle' 状态时
// - 15% 概率触发行走事件
// - 随机选择目的地（权重：咖啡机 50%、白板 30%、其他角色 20%）
// - 同一时刻最多 1 个角色在行走
// - 同一角色 3 分钟内不重复行走
// - 行走中暂停 useStatusCycle（override 为 'walking'）
```

#### 新增文件

```
src/data/walkPaths.js                   ← 路径点 + 目的地定义
src/hooks/useWalkSystem.js              ← 行走状态机 + 触发逻辑
src/components/Character/WalkSprite.jsx ← 行走方向精灵
src/components/Character/WalkSprite.css ← 行走帧动画
```

#### 接入点

- `Character.jsx`：position 从 `data.position` 改为 `walkSystem.currentPosition ?? data.position`
- `CharacterSprite.jsx`：新增 `walking` 分支，渲染 `WalkSprite` 替代坐姿精灵
- `useStatusCycle`：行走期间传入 override `'walking'`（走路时气泡显示 "🚶 walking"）
- `STATUS_ICONS`：新增 `walking: { icon: '🚶', color: '#95A5A6' }`

### 验收标准

| # | 标准 |
|---|------|
| AC-1 | idle 状态时 15% 概率触发行走，目的地随机 |
| AC-2 | 行走有 2 帧交替步行动画（非滑行） |
| AC-3 | 角色从家具后面经过时 z-index 层级正确 |
| AC-4 | 到达目的地播放 2-3s 交互动画后自动返回 |
| AC-5 | 返回工位后恢复正常状态轮转 |
| AC-6 | 同一时刻最多 1 个角色行走 |
| AC-7 | 行走路径不穿越桌子/椅子（沿拐点走廊行进） |
| AC-8 | 行走中状态气泡显示 "🚶 walking" |
| AC-9 | 行走中点击角色仍可弹出 InfoPanel |

### 工作量

**L** — 6-8 天

| 子任务 | 时间 |
|--------|------|
| walkPaths.js 路径数据 + 碰撞校验 | 0.5d |
| useWalkSystem Hook（状态机 + 触发逻辑） | 1.5d |
| WalkSprite 组件（4 方向 × 2 帧 CSS 精灵） | 2d |
| 目的地交互动画（咖啡机/白板/角色） | 1d |
| Character.jsx 改造 + z-index 动态系统 | 1d |
| 联调 + 路径微调 + 边界测试 | 1d |

### 依赖关系

- **前置**：F-V2-01（需要确定 z-index 分层体系，避免与 lighting-overlay 冲突）
- **被依赖**：F-V2-06（访客互动复用行走引擎 + 动画序列框架）

---

## F-V2-06 · 访客互动系统

### 功能描述

用户通过 UI 面板向像素员工委派简单任务（如"写一个函数"/"测试登录页"/"安排会议"），
角色收到任务后播放完整的接收→执行→完成动画序列，任务进度通过像素进度条可视化。

### 用户故事

| # | 角色 | 故事 |
|---|------|------|
| US-V1 | 访客 | 我点击一个按钮，打开任务委派面板 |
| US-V2 | 访客 | 我选择给 Devon "写一个排序函数"，他点了点头开始疯狂打字 |
| US-V3 | 访客 | 角色头顶出现像素进度条，从 0% 慢慢填满 |
| US-V4 | 访客 | 任务完成后角色做出胜利/完成手势，进度条变绿消失 |
| US-V5 | 访客 | 我可以同时给不同角色派任务，他们各自独立执行 |

### 详细设计规格

#### 任务委派面板

- **入口**：画布右下角新增 📋 按钮（24×24px 像素图标），点击打开委派面板
- **面板尺寸**：280×360px
- **面板位置**：画布右侧弹出（`right: 0; top: 50%; transform: translateY(-50%)`）
- **z-index**：500

```
┌──────────────────────────────┐
│  📋 委派任务             [✕] │
│──────────────────────────────│
│                              │
│  选择员工:                    │
│  [🟣 Orion] [🔵 Parker]     │
│  [🟢 Devon] [🟠 Quinn]      │
│                              │
│  选择任务:                    │
│  ┌──────────────────────┐    │
│  │ 💻 写一个排序函数     │    │
│  │ 🔍 测试登录页面       │    │
│  │ 📋 安排冲刺会议       │    │
│  │ 🐛 修复 #42 号 Bug   │    │
│  │ 📊 更新甘特图         │    │
│  │ 🎨 设计新图标         │    │
│  └──────────────────────┘    │
│                              │
│  或自定义:                    │
│  ┌──────────────────────┐    │
│  │                      │    │
│  └──────────────────────┘    │
│                              │
│       [ 🚀 派发任务 ]        │
│──────────────────────────────│
│  当前任务:                    │
│  🟢 Devon — 写排序函数 ██░░  │
│  🟠 Quinn — 测试登录   ████░ │
└──────────────────────────────┘
```

#### 角色←→任务适配

| 角色 | 可接受的任务类型 | 示例 |
|------|-----------------|------|
| Orion | 协调/规划/审批 | "安排冲刺会议"、"审批部署"、"分配任务" |
| Parker | 文档/计划/沟通 | "更新甘特图"、"撰写需求文档"、"准备评审" |
| Devon | 编码/修复/实现 | "写排序函数"、"修复 #42"、"实现动画组件" |
| Quinn | 测试/验证/审查 | "测试登录页"、"回归验证"、"代码 review" |

当用户选择了不适配角色的任务时（如给 Quinn 派"写代码"），角色先摇头 → 对话气泡"这不是我的活儿…找 Devon？" → 任务弹回。

#### 预设任务库

```javascript
// src/data/visitorTasks.js
export const TASK_TEMPLATES = [
  {
    id: 'vt-01',
    icon: '💻',
    title: '写一个排序函数',
    forRoles: ['devon'],
    durationMs: 15000,       // 任务持续 15s
    phases: [
      { name: 'thinking', duration: 3000, state: 'thinking' },
      { name: 'coding',   duration: 9000, state: 'coding' },
      { name: 'done',     duration: 3000, state: 'idle' },
    ],
  },
  {
    id: 'vt-02',
    icon: '🔍',
    title: '测试登录页面',
    forRoles: ['quinn'],
    durationMs: 12000,
    phases: [
      { name: 'preparing', duration: 2000, state: 'reviewing' },
      { name: 'testing',   duration: 8000, state: 'testing' },
      { name: 'reporting', duration: 2000, state: 'idle' },
    ],
  },
  {
    id: 'vt-03',
    icon: '📋',
    title: '安排冲刺会议',
    forRoles: ['orion', 'parker'],
    durationMs: 10000,
    phases: [
      { name: 'planning',  duration: 4000, state: 'planning' },
      { name: 'meeting',   duration: 4000, state: 'meeting' },
      { name: 'done',      duration: 2000, state: 'idle' },
    ],
  },
  // ... 共 10-15 个预设任务
];
```

#### 自定义任务输入

- 文本输入框，最多 20 字
- 输入后系统根据关键词自动匹配最佳角色（"代码/函数/bug" → Devon，"测试/验证" → Quinn 等）
- 如无法匹配，默认指派给 Orion（统筹者）
- 自定义任务使用通用动画序列：thinking 3s → coding/testing/planning 10s → idle 2s

#### 动画序列

##### Phase 1 — 接收任务（1s）

```
角色收到任务 → 停止当前动画 →
  头部抬起（translateY -4px）→
  对话气泡"收到！👍" →
  0.5s 后气泡消失
```

##### Phase 2 — 执行任务（变长，参见 phases 配置）

```
按 phases 数组依次播放对应状态动画
（复用现有 coding / testing / thinking / planning 等动画）
状态气泡同步切换
```

##### Phase 3 — 完成任务（2s）

```
最后一个 phase 结束 →
  身体向上弹跳 8px →
  对话气泡"搞定！✅" + 星星特效 →
  1s 后恢复正常状态轮转
```

#### 头顶进度条

```
                ██████░░░░░░
                  60%
              (角色头顶，状态气泡上方)
```

- **位置**：`top: -48px`（在状态气泡 `top: -36px` 之上）
- **尺寸**：48×6px（12×1.5 像素块）
- **背景**：`#2A2A4E`（深色底）
- **填充**：角色主色，从左到右按百分比增长
- **边框**：`1px solid #444`
- **完成时**：填充色变为 `#2ECC71` 绿色 → 0.5s 后向上淡出消失

```css
.task-progress-bar {
  position: absolute;
  top: -48px;
  left: 50%;
  transform: translateX(-50%);
  width: 48px;
  height: 6px;
  background: #2A2A4E;
  border: 1px solid #444;
  z-index: 120;
  overflow: hidden;
}

.task-progress-fill {
  height: 100%;
  transition: width 1s linear;
}

.task-progress-complete {
  animation: progressDone 0.5s ease-out forwards;
}

@keyframes progressDone {
  0%   { opacity: 1; transform: translateX(-50%) translateY(0); }
  100% { opacity: 0; transform: translateX(-50%) translateY(-12px); }
}
```

#### 任务队列

- 每个角色独立的任务队列，最大深度 3
- 当前任务执行中时，后续任务排队等待
- 面板底部"当前任务"区域显示所有角色的活跃 + 排队任务
- 任务可取消（点击面板中任务旁的 ✕）

#### 任务不适配拒绝动画

```
角色收到不适配任务 →
  摇头动画（translateX ±4px, 3 次, 0.6s）→
  对话气泡"这不是我的活儿…找 {推荐角色}？" →
  任务自动弹回面板 + 推荐角色头像闪烁
```

#### 新增文件

```
src/data/visitorTasks.js                  ← 任务模板 + 角色适配
src/hooks/useVisitorTasks.js              ← 任务队列 + 执行调度 + 进度计算
src/components/VisitorPanel/
  VisitorPanel.jsx                        ← 任务委派面板
  VisitorPanel.css
  TaskInput.jsx                           ← 自定义任务输入
  ActiveTaskList.jsx                      ← 当前任务列表
src/components/TaskProgress/
  TaskProgress.jsx                        ← 角色头顶进度条
  TaskProgress.css
```

#### 接入点

- `App.jsx`：新增 `useVisitorTasks` Hook，管理全局任务队列
- `Character.jsx`：当角色有活跃任务时，`useStatusCycle` override 为任务 phase 的 state
- `Character.jsx`：角色有活跃任务时渲染 `<TaskProgress>`（在 `<StatusBubble>` 上方）
- 新增 📋 入口按钮在 Office 画布右下角

#### 与 F-V2-05 联动

当任务需要角色"去拿资料"/"去咖啡机"时，调用 F-V2-05 行走系统的 API：

```javascript
// 特殊任务 phase 可触发行走
{ name: 'get-coffee', duration: 8000, walkTo: 'coffee' }
// useWalkSystem.triggerWalk(characterId, 'coffee') → 走过去 → 交互 → 走回来
```

### 验收标准

| # | 标准 |
|---|------|
| AC-1 | 点击 📋 按钮打开委派面板，显示角色选择 + 任务列表 |
| AC-2 | 选择角色 + 任务后点击"派发"，角色播放接收动画 + "收到！👍" |
| AC-3 | 执行期间角色状态气泡跟随 phase 切换 |
| AC-4 | 头顶进度条从 0% 到 100% 匀速填充 |
| AC-5 | 任务完成后进度条变绿 + 角色弹跳 + "搞定！✅" + 星星特效 |
| AC-6 | 给不适配角色派任务时，角色摇头 + 拒绝对话 + 推荐其他角色 |
| AC-7 | 自定义任务输入可正常执行，自动匹配角色 |
| AC-8 | 同时给 2+ 个角色派任务，各自独立执行不干扰 |
| AC-9 | 任务可取消，取消后角色恢复正常轮转 |
| AC-10 | 面板底部实时显示所有活跃任务及进度 |

### 工作量

**L** — 8-10 天

| 子任务 | 时间 |
|--------|------|
| 任务数据模型 + visitorTasks.js | 0.5d |
| useVisitorTasks Hook（队列 + 调度 + 进度） | 2d |
| VisitorPanel 委派面板 UI | 1.5d |
| TaskInput 自定义输入 + 关键词匹配 | 0.5d |
| TaskProgress 头顶进度条组件 | 0.5d |
| 接收/完成/拒绝动画序列 | 1.5d |
| Character.jsx 改造 + 状态 override 接入 | 0.5d |
| F-V2-05 行走联动（特殊 phase） | 0.5d |
| 联调 + 多任务并发测试 + 边界场景 | 1d |

### 依赖关系

- **前置**：
  - F-V2-05（行走系统 — 特殊任务 phase 需触发行走）
  - F-V2-03（对话气泡组件 — 复用 DialogueBubble 显示"收到！"/"搞定！"/"拒绝"对话）
- **被依赖**：无（终端功能）

---

## 附录 A：全局影响变更清单

以下现有文件需要在多个功能中修改，需协调合并：

| 文件 | 涉及功能 | 修改内容 |
|------|----------|----------|
| `App.jsx` | 全部 6 个 | 新增 Hooks 调用 + 组件渲染 |
| `Character.jsx` | F-V2-03, 05, 06 | 对话气泡挂载 + 行走 position + 任务 override |
| `Desk.jsx` | F-V2-02 | Devon 屏幕内容替换 |
| `Office.jsx` | F-V2-01, 04 | lighting overlay + 看板入口 |
| `characters.js` | F-V2-03, 05, 06 | 新增 STATUS_ICONS（walking 等） |
| `Office.css` | F-V2-01 | CSS 变量定义 |
| `StatusBubble.css` | F-V2-06 | 进度条定位调整 |

## 附录 B：新增 CSS 变量汇总

```css
:root {
  /* F-V2-01 日夜光照 */
  --window-sky: #87CEEB;
  --lighting-overlay: transparent;
  --screen-glow-intensity: 0;

  /* F-V2-02 代码雨 */
  --code-scroll-speed: 4s;
  --code-primary-color: #00FF41;

  /* F-V2-03 对话气泡 */
  --dialogue-bg: #FFF9E6;
  --dialogue-border: #B8860B;

  /* F-V2-06 访客任务 */
  --progress-bg: #2A2A4E;
  --progress-complete: #2ECC71;
}
```

## 附录 C：新增 STATUS_ICONS

```javascript
// 追加到 characters.js 的 STATUS_ICONS
walking:         { icon: '🚶', color: '#95A5A6' },
'getting coffee': { icon: '☕', color: '#8B4513' },
'checking board': { icon: '📋', color: '#3498DB' },
'on it':         { icon: '👍', color: '#2ECC71' },
```

---

*每一帧动画、每一个拐点、每一条对话——都是让 AI 团队更真实的一块像素。*
