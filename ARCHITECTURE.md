# Pixel Office — 架构分析报告

> 分析时间：2026-03-15 · 代码规模：49 文件 / 4,667 行

---

## 目录

1. [技术栈总览](#1-技术栈总览)
2. [组件树结构与层级关系](#2-组件树结构与层级关系)
3. [数据流分析](#3-数据流分析)
4. [自定义 Hooks 职责与依赖](#4-自定义-hooks-职责与依赖)
5. [样式组织方式](#5-样式组织方式)
6. [组件分类总结](#6-组件分类总结)
7. [潜在架构问题与改进建议](#7-潜在架构问题与改进建议)

---

## 1. 技术栈总览

| 层面 | 技术 | 版本 | 说明 |
|------|------|------|------|
| **框架** | React | 18.3.1 | 函数组件 + Hooks，无 class component |
| **构建** | Vite | 6.2.0 | ESM 原生，dev 端口 3000 |
| **编译** | @vitejs/plugin-react | 4.3.4 | Babel 模式（非 SWC） |
| **语言** | JavaScript (JSX) | ES2022+ | 无 TypeScript |
| **字体** | Press Start 2P | CDN | Google Fonts，像素风专用字体 |
| **状态管理** | React 内置 | — | `useState` + `useRef` + 自定义 Hooks，**无 Redux/Zustand** |
| **路由** | 无 | — | 单页面，无路由需求 |
| **CSS** | 纯 CSS | — | 非 CSS Modules，无预处理器，无 Tailwind |
| **测试** | 无 | — | 未配置任何测试框架 |
| **包管理** | npm | — | `package.json` 中仅 2 个 dependencies + 2 个 devDependencies |

**技术栈特征**：极度精简的 React SPA。零第三方运行时依赖（仅 React + ReactDOM），所有像素动画和布局均用纯 CSS + inline style 实现。所有数值基于全局像素单位 `PX = 4`。

---

## 2. 组件树结构与层级关系

### 2.1 完整渲染树

```
main.jsx
└── <React.StrictMode>
    └── <App>                                        ← 全局状态中枢 (267 行)
        ├── <Office>                                 ← 场景容器 640×480px
        │   ├── <Wall />                             ← 背景层：墙面
        │   ├── <Floor />                            ← 背景层：棋盘格地板 (20×20 tiles)
        │   ├── <Windows phase={phase} />            ← 背景层：4 扇窗户 + 星星
        │   ├── <Door />                             ← 背景层：门
        │   ├── <Whiteboard />                       ← 家具：白板 (可点击)
        │   ├── <Clock onCuckoo={...} />             ← 家具：布谷鸟时钟 (实时)
        │   ├── <BulletinBoard />                    ← 家具：公告板
        │   ├── <CoffeeMachine />                    ← 家具：咖啡机 (可点击)
        │   ├── <Plant /> ×3                         ← 家具：盆栽
        │   ├── <TrashCan />                         ← 家具：垃圾桶
        │   ├── <PackageBox />                       ← 家具：快递盒
        │   │
        │   ├── <CharacterWithRef /> ×4              ← ★ 角色 (orion/parker/devon/quinn)
        │   │   ├── <Desk characterId state>         ← 桌椅 + 显示器 + 独特桌面物品
        │   │   │   ├── <Monitors>                   ← 显示器 (devon 双屏)
        │   │   │   │   └── <CodeRain />             ← ★ devon 专属：代码雨动画
        │   │   │   └── <UniqueItems />              ← 橡皮鸭/便签/茶杯/放大镜等
        │   │   ├── <CharacterSprite>                ← 像素人物精灵
        │   │   │   ├── <Hair />
        │   │   │   ├── <Eyes />
        │   │   │   ├── <Accessories />              ← 耳机/眼镜/大耳机
        │   │   │   ├── <Hands />
        │   │   │   └── <DeskItems />                ← (空，桌面物品在 Desk 中)
        │   │   ├── <StatusBubble state />           ← 状态气泡 (白色，头顶)
        │   │   └── <DialogueBubble />               ← ★ 对话气泡 (淡黄，侧方)
        │   │
        │   ├── <InfoPanel />                        ← 角色详情面板 (点击角色弹出)
        │   └── <LightingOverlay />                  ← ★ 日夜光照叠加层 + 时段切换按钮
        │
        ├── <WhiteboardOverlay />                    ← 白板 TODO 弹窗 (fixed 定位)
        ├── <TaskBoard />                            ← ★ 任务看板弹窗 (fixed 定位)
        ├── <duck-speech />                          ← 橡皮鸭彩蛋浮层
        └── <title-watermark />                      ← 右下角水印
```

> ★ 标记为 Sprint 1/2 新增组件

### 2.2 z-index 分层体系

```
z-index 层级（从低到高）：

  1-2    Wall, Floor, Door（背景基础层）
  5-6    Whiteboard, BulletinBoard, Clock, TrashCan, PackageBox, Plant
  8-10   CoffeeMachine, Plant (large)
  12     Chair
  15-17  Desk surface, Monitor, Desk items
  20-140 Character wrappers（动态值：20 + floor(y/PX)）
  100    StatusBubble
  110    DialogueBubble
  200    InfoPanel / LightingOverlay（pointer-events: none）
  300    LightingOverlay 时段切换按钮
  500    WhiteboardOverlay / TaskBoard（模态弹窗层）
  1000   title-watermark / duck-speech（最高浮层）
```

**关键设计**：角色 z-index 随 y 坐标动态计算 `20 + floor(position.y / 4)`，确保纵向"前后遮挡"的正确性。LightingOverlay 设为 `pointer-events: none` 避免拦截交互。

---

## 3. 数据流分析

### 3.1 数据文件概览

| 文件 | 行数 | 导出 | 类型 | 消费方 |
|------|------|------|------|--------|
| `characters.js` | 136 | `CHARACTERS[]`, `STATUS_ICONS{}` | 只读配置 | App, Character, CharacterSprite, InfoPanel, TaskCard, TaskDetail, DialogueBubble, useDialogueSystem |
| `dialogues.js` | 191 | `DIALOGUES[]` | 只读配置 | useDialogueSystem |
| `office.js` | 19 | `OFFICE{}`, `WHITEBOARD_TODO[]` | 只读配置 | WhiteboardOverlay |
| `tasks.js` | 103 | `TASKS[]`, `COLUMNS[]` | 只读初始值（被 hook 拷贝为状态） | useTaskBoard, TaskBoard |

### 3.2 数据结构详解

#### `CHARACTERS[]` — 角色配置（核心数据源）

```
角色数据结构 (per character):
{
  id: string            ← 唯一标识 ('orion'|'parker'|'devon'|'quinn')
  name: string          ← 显示名
  role: string          ← 角色职位
  emoji: string         ← 代表 emoji
  color: string         ← 主色 (hex)
  colorDark: string     ← 深色变体
  position: {x, y}      ← 像素坐标 (CSS px，已乘 PX)
  description: string   ← 角色描述
  personality: string   ← 性格特征
  mood: string          ← 心情文本
  efficiency: number    ← 效率百分比
  states: [{state, duration}]  ← 状态时间线（循环播放）
  tasks: {state: desc}  ← 各状态对应的任务描述
}
```

#### `STATUS_ICONS{}` — 状态视觉映射

```
{
  [stateName]: { icon: emoji, color: hexColor }
}
```

共 13 个状态，包含正常工作状态（coding/testing/thinking 等）和彩蛋状态（need coffee/rubber ducking/please stop poking me）。

#### `DIALOGUES[]` — 对话库

```
{
  id: string
  trigger: {
    speaker: charId | '*'       ← 说话者 (* 匹配任意角色)
    speakerState: state | '*'
    target: charId | '*'        ← 对话对象
    targetState: state | '*'
  }
  lines: [{ from: charId | '$speaker' | '$target', text: string }]
}
```

共 20 组对话。`$speaker`/`$target` 为运行时替换变量，支持通配对话。

#### `TASKS[]` — 任务看板数据

```
{
  id: string
  title: string
  assignee: charId
  column: 'todo' | 'doing' | 'done'  ← 初始列
  priority: 'high' | 'medium' | 'low'
  triggerState?: string               ← 角色进入此状态时自动移到 doing
  detail: string
  estimate: string
}
```

共 9 条任务。初始状态被 `useTaskBoard` 深拷贝为 React state，支持运行时变更。

### 3.3 数据流图

```
                    ┌─────────────────────┐
                    │   characters.js     │
                    │  CHARACTERS[]       │
                    │  STATUS_ICONS{}     │
                    └──────┬──────────────┘
                           │
              ┌────────────┼─────────────────────────────┐
              ▼            ▼                             ▼
     useStatusCycle   CharacterSprite              InfoPanel
     (读取 states     (读取 color/                (读取 全部字段)
      时间线)          colorDark)
              │                                    TaskCard/Detail
              ▼                                   (读取 id/emoji/color)
        currentState ──→ App (charRefs 收集) ──→ characterStates{}
                                │                      │
                    ┌───────────┤                      │
                    ▼           ▼                      ▼
           DialogueBubble  useDialogueSystem    useTaskBoard
           (渲染气泡)     (匹配 DIALOGUES)     (匹配 triggerState)
                    ▲                                  │
                    │                                  ▼
              dialogues.js                        TaskBoard
              DIALOGUES[]                         (渲染 tasks)
                                                       ▲
                                                       │
                                                  tasks.js
                                                  TASKS[]
```

**核心数据流模式**：`characters.js` 是唯一的角色 truth source，通过 `useStatusCycle` 产生动态状态，App 汇集后分发给对话系统和任务看板。数据流是**单向的**，符合 React 约定。

---

## 4. 自定义 Hooks 职责与依赖

### 4.1 Hook 一览

| Hook | 行数 | 职责 | 输入 | 输出 | 定时器 |
|------|------|------|------|------|--------|
| `useStatusCycle` | 54 | 角色状态循环 + 彩蛋 override | `timeline[]` | `{ currentState, setTemporaryOverride }` | `setTimeout` (状态周期) |
| `useEasterEggs` | 37 | 连击计数 + 空闲检测 | 无 | `{ trackClick, getIdleTime, resetIdle }` | 无（被 App 的 `setInterval` 消费） |
| `useDayNightCycle` | 74 | 时段计算 + CSS 变量 + localStorage | 无 | `{ phase, phaseConfig, isAuto, setManualOverride, PHASES, PHASE_CONFIG }` | `setInterval` (60s) |
| `useDialogueSystem` | 182 | 对话匹配 + 去重 + 播放 | `characterStates{}` | `{ activeDialogue, dialogueLines[] }` | `setTimeout` (30-60s 随机) |
| `useTaskBoard` | 83 | 任务状态管理 + 自动移列 | `characterStates{}` | `{ tasks, moveTask, completeTask, stats }` | 无（基于 `useEffect` 响应式） |

### 4.2 依赖关系图

```
useEasterEggs (独立)              useDayNightCycle (独立)
      │                                  │
      ▼                                  ▼
   App.jsx ◄── 汇聚层 ──►          LightingOverlay
      │                                  │
      │  charRefs → characterStates      │
      ├─────────────┬───────────────┐    │
      ▼             ▼               ▼    ▼
useStatusCycle  useDialogueSystem  useTaskBoard
 (×4 实例)      (读取 states)      (读取 states)
```

**关键观察**：
- `useStatusCycle` 在每个 `CharacterWithRef` 内部实例化（4 个独立实例），产生的 `currentState` 通过 ref 暴露给 App。
- `useDialogueSystem` 和 `useTaskBoard` 都依赖 `characterStates{}`，但 App 通过 2 秒轮询 `setInterval` 收集——这是一个**间接/延迟**依赖，而非直接的状态订阅。
- `useDayNightCycle` 完全独立，通过 CSS 变量 (`--window-sky`) 侧信道影响 `Windows.jsx`。

### 4.3 各 Hook 设计分析

#### `useStatusCycle` — 状态循环引擎
- **机制**：`setTimeout` 链式调度，按 `timeline[].duration` 切换到下一状态
- **override 机制**：`setTemporaryOverride(state, duration)` 覆盖当前状态，到期自动恢复
- **暂停逻辑**：override 期间暂停正常循环
- **问题**：override 定时器清理依赖 `useEffect` cleanup，StrictMode 下可能出现竞态

#### `useEasterEggs` — 彩蛋追踪器
- **机制**：纯 ref 存储（`clickCounts`, `lastActivity`），无 state 无重渲染
- **连击检测**：2 秒间隔内的点击累加，超时重置
- **空闲检测**：被 App 中 5 秒间隔的 `setInterval` 驱动

#### `useDayNightCycle` — 日夜循环
- **时段计算**：纯函数 `calcPhase(date)` 基于小时段映射
- **持久化**：`localStorage('pixelOffice_lighting')` 存取手动选择
- **CSS 侧信道**：通过 `document.documentElement.style.setProperty` 写入 `--window-sky`
- **自动/手动切换**：手动选择覆盖自动计算，选 null 恢复自动

#### `useDialogueSystem` — 对话系统
- **匹配算法**：双循环遍历所有对话 × 所有角色对，支持通配 `*` 和角色变量 `$speaker/$target`
- **去重**：`Map<dialogueId, timestamp>` 5 分钟冷却
- **播放状态机**：`setTimeout` 链式调度，逐行显示 → 2.5s 间隔 → 1s 后淡出
- **并发控制**：`activeDialogue !== null` 时跳过新触发

#### `useTaskBoard` — 任务看板
- **初始化**：深拷贝 `TASKS[]` 为独立 state
- **自动移列**：检测 `characterStates[assignee] === triggerState` 且上一次不是该状态 → todo 移到 doing
- **不可逆**：从 doing 不会自动退回 todo（设计合理——状态离开不代表任务未做）
- **手动完成**：`completeTask(id)` 移到 done

---

## 5. 样式组织方式

### 5.1 样式架构

```
src/
├── styles/
│   └── global.css              ← 全局 reset + CSS 变量定义 (72 行)
├── App.css                     ← App 级别样式 (41 行)
└── components/
    ├── Character/Character.css  ← 角色动画 (breathe/type/think/bug)
    ├── Clock/Clock.css          ← 时钟全部样式 (最大单文件 242 行)
    ├── CodeRain/CodeRain.css    ← 代码雨滚动/闪烁动画
    ├── DialogueBubble/DialogueBubble.css ← 对话气泡样式
    ├── Furniture/Furniture.css  ← 窗户/咖啡机/植物/屏幕共享动画
    ├── InfoPanel/InfoPanel.css  ← 角色信息面板
    ├── LightingOverlay/LightingOverlay.css ← 光照覆层 + 星星
    ├── Office/Office.css        ← 场景容器尺寸/居中
    ├── StatusBubble/StatusBubble.css ← 状态气泡浮动/弹出/淡出
    ├── TaskBoard/TaskBoard.css  ← 看板全部样式 (最大 394 行)
    └── WhiteboardOverlay/WhiteboardOverlay.css
```

### 5.2 CSS 策略分析

| 策略 | 使用情况 |
|------|----------|
| **CSS 变量 (Custom Properties)** | ✅ 重度使用。`global.css` 定义了 26 个 CSS 变量（颜色/像素单位等），组件通过 `var(--xxx)` 引用 |
| **CSS Modules** | ❌ 未使用。所有 CSS 为普通文件，类名全局可见 |
| **内联样式** | ✅ 大量使用。CharacterSprite、Desk、所有 Furniture 组件的布局和尺寸都用 inline style（依赖 PX 常量计算） |
| **CSS-in-JS** | ❌ 未使用 |
| **动画** | ✅ 纯 CSS `@keyframes`。共 20+ 个动画（bubbleFloat/breathe/typeHands/codeScroll/starTwinkle/pendulumSwing 等） |
| **响应式** | ⚠️ 极简。仅 1 条 `@media (min-width: 1400px)` 规则将场景 `scale(2)` |
| **像素风约束** | ✅ 全局 `image-rendering: pixelated`，无 `border-radius`（用 `clip-path: polygon()` 模拟像素圆角） |

### 5.3 CSS 变量清单

```css
/* 场景 */  --wall, --floor-light, --floor-dark, --shadow, --sky, --window-sky, --curtain
/* 家具 */  --desk-top, --desk-leg, --chair, --screen-bg, --screen-glow, --whiteboard, --whiteboard-text
/* 角色 */  --orion, --orion-dark, --parker, --parker-dark, --devon, --devon-dark, --quinn, --quinn-dark
/* 皮肤 */  --skin, --skin-shadow
/* UI */    --bubble-bg, --bubble-border, --panel-bg, --panel-text, --accent
/* 新增 */  --dialogue-bg, --dialogue-border
```

### 5.4 内联样式 vs CSS 文件的使用边界

- **定位/尺寸/颜色**（动态值）→ inline style（因为依赖 `PX` 常量和 props）
- **动画/交互/过渡**（声明式）→ CSS 文件 + `className`
- **布局容器**（静态结构）→ CSS 文件

这种混合模式在像素艺术项目中是合理的：几乎所有坐标和尺寸都是 `n * PX` 的计算值，CSS 文件无法表达这种逻辑。

---

## 6. 组件分类总结

### 6.1 按功能域分类

#### 🏗️ 场景基础层 (7 组件)
| 组件 | 文件 | 行数 | 职责 | 交互 |
|------|------|------|------|------|
| `Office` | Office.jsx | 60 | 640×480 场景容器，编排所有子组件 | 无 |
| `Wall` | Wall.jsx | 31 | 墙面 + 踢脚线 | 无 |
| `Floor` | Floor.jsx | 32 | 20×20 棋盘格地板 | 无 |
| `Windows` | Windows.jsx | 102 | 4 扇窗户 + 窗帘 + 光效 + 星星 | 无 |
| `Door` | Door.jsx | 44 | 门 + 门把手 | 无 |
| `Plant` | Plant.jsx | 75 | 盆栽（大/小），摇摆动画 | 无 |
| `LightingOverlay` | LightingOverlay.jsx | 92 | 日夜覆层 + 时段选择器 | 时段切换按钮 |

#### 🪑 家具层 (6 组件)
| 组件 | 文件 | 行数 | 职责 | 交互 |
|------|------|------|------|------|
| `Whiteboard` | Whiteboard.jsx | 56 | 白板 + TODO 涂鸦线 | 点击打开 Overlay |
| `BulletinBoard` | BulletinBoard.jsx | 53 | 公告板 + 5 张便利贴 | 无 |
| `CoffeeMachine` | CoffeeMachine.jsx | 71 | 咖啡机 + 蒸汽粒子 | 点击触发彩蛋 |
| `Clock` | Clock.jsx | 105 | 布谷鸟时钟（实时秒针 + 整点布谷鸟） | 自动触发 cuckoo |
| `TrashCan` | TrashCan.jsx | 49 | 垃圾桶 + 纸团 | 无 |
| `PackageBox` | PackageBox.jsx | 33 | 快递盒 + 胶带 | 无 |

#### 👤 角色系统 (5 组件)
| 组件 | 文件 | 行数 | 职责 |
|------|------|------|------|
| `CharacterWithRef` | Character.jsx | 60 | 角色包装器：桌椅+精灵+状态气泡+对话气泡 |
| `CharacterSprite` | CharacterSprite.jsx | 251 | 24×24 像素人物精灵（头发/眼睛/饰品/手） |
| `Desk` | Desk.jsx | 228 | 桌椅 + 显示器 + 角色专属桌面物品 |
| `StatusBubble` | StatusBubble.jsx | 43 | 状态气泡（白色，头顶，浮动） |
| `DialogueBubble` | DialogueBubble.jsx | 57 | 对话气泡（淡黄，侧方，打字机效果） |

#### 🎬 屏幕特效 (1 组件)
| 组件 | 文件 | 行数 | 职责 |
|------|------|------|------|
| `CodeRain` | CodeRain.jsx + codeLines.js | 227 | Devon 双屏动态内容（代码滚动/错误日志/光标/屏保） |

#### 📋 UI 覆盖层 (4 组件)
| 组件 | 文件 | 行数 | 职责 |
|------|------|------|------|
| `InfoPanel` | InfoPanel.jsx | 102 | 角色详情面板（点击角色弹出） |
| `WhiteboardOverlay` | WhiteboardOverlay.jsx | 25 | 白板 TODO 弹窗 |
| `TaskBoard` | TaskBoard.jsx + TaskCard + TaskDetail | 195 | 三栏任务看板 + 卡片详情 |

### 6.2 按复杂度排名

| 排名 | 组件 | 代码行 (JSX+CSS) | 复杂度来源 |
|------|------|-----------------|-----------|
| 1 | TaskBoard 系列 | 589 (195+394) | 三栏布局 + 卡片动画 + 详情弹窗 + 进度条 |
| 2 | CharacterSprite | 251 | 4 角色 × 多部件 × 多状态条件渲染 |
| 3 | Clock | 347 (105+242) | 实时时钟 + 布谷鸟动画 + 钟摆 |
| 4 | CodeRain | 324 (187+97+40) | 4 种显示模式 + 弹跳物理 + 行生成器 |
| 5 | Desk | 228 | 4 角色差异化渲染 (Monitors + UniqueItems) |
| 6 | App | 267 | 全局状态中枢 + 8 个事件处理器 + 彩蛋逻辑 |

---

## 7. 潜在架构问题与改进建议

### 7.1 🔴 高优先级问题

#### P1：App.jsx 承担过重的「上帝组件」职责

**现状**：App.jsx (267 行) 同时管理：
- 6 个 UI 状态 (`selectedChar`, `whiteboardOpen`, `coffeeActive`, `duckBounce`, `yawnActive`, `characterStates`)
- 3 个 hooks 调用 (`useEasterEggs`, `useDayNightCycle`, `useDialogueSystem`)
- 8 个事件处理器（角色点击、咖啡机、白板、鸭子、布谷鸟、旗帜、空闲、全局点击）
- 2 秒轮询收集角色状态
- 对话数据分发逻辑
- 全部 JSX 渲染

**建议**：
1. 抽取 `useCharacterManager` hook 封装 `charRefs` + `characterStates` + 事件处理器
2. 抽取 `useInteractions` hook 封装彩蛋相关的点击/空闲逻辑
3. 考虑用 React Context 替代 ref 轮询来收集角色状态

#### P2：角色状态收集依赖 2 秒轮询（非响应式）

**现状**：App 每 2 秒遍历 `charRefs` 收集状态 → 供 `useDialogueSystem` 和 `useTaskBoard` 使用。
```javascript
const id = setInterval(collectStates, 2000);
```

**问题**：
- 最差情况下对话/看板对状态变化有 2 秒延迟
- 即使无状态变化也持续执行（虽然有浅比较优化）
- `useTaskBoard` 的 "进入 triggerState 时自动移列" 逻辑可能因轮询间隔错过短暂状态

**建议**：让 `useStatusCycle` 在状态变化时通过回调或 Context 通知，而非轮询。例如：
```javascript
// useStatusCycle 接受 onChange 回调
const { currentState } = useStatusCycle(data.states, {
  onChange: (state) => reportState(data.id, state)
});
```

#### P3：`characterStates` 间接依赖导致 useDialogueSystem 的 `findMatches` 不断重建

**现状**：`useDialogueSystem` 的 `findMatches` 通过 `useCallback` 依赖 `characterStates`。由于 `characterStates` 是 `useState` 对象，即使浅比较优化后不变，引用仍可能在 `setCharacterStates` 调用时变化。这导致 `scheduleNext` 的 `useEffect` 依赖 `[activeDialogue, findMatches, playDialogue]`  反复清除/重建定时器。

**建议**：将 `characterStates` 存入 `useRef` 供 `findMatches` 读取，避免触发 effect 重建。

### 7.2 🟡 中优先级问题

#### P4：缺乏 TypeScript 类型安全

**现状**：纯 JavaScript，数据结构仅通过注释描述。`CHARACTERS[]` 的 `states` 数组、`DIALOGUES[]` 的 trigger 对象、`TASKS[]` 的 triggerState 字段等均无类型检查。

**影响**：
- 拼写错误（如 `'codding'` vs `'coding'`）不会在编译时报错
- 新增状态时无法自动检查所有消费方是否已处理
- Hook 返回值形状对调用方不透明

**建议**：渐进式引入 TypeScript（Vite + TS 配置成本极低），至少先为数据文件加类型。

#### P5：内联样式过度使用

**现状**：`CharacterSprite.jsx` (251 行)、`Desk.jsx` (228 行) 中几乎所有 DOM 元素都使用内联 style 对象。每次渲染都创建新的 style 对象（虽然 React 会 diff）。

**影响**：
- 代码可读性降低（JSX 中嵌入大量 `style={{...}}`）
- 不可复用，无法用 CSS 选择器统一修改
- 无法利用 CSS 缓存，每次渲染创建新对象

**建议**：
1. 将 `PX` 计算结果提取为 CSS 变量或静态常量
2. 对不依赖 props 的固定样式，使用 `useMemo` 或模块级常量
3. 考虑对 Furniture 组件用 CSS Modules 替代内联

#### P6：CSS 全局命名空间无隔离

**现状**：所有 CSS 文件的类名是全局的（`.status-bubble`, `.code-rain-track`, `.task-card` 等）。目前因命名规范好，无冲突，但随功能增长风险上升。

**建议**：
- 方案 A：启用 Vite 的 CSS Modules（`.module.css` 后缀，零配置）
- 方案 B：使用 BEM 命名规范系统化（已部分采用，如 `clock-hand-hour`）
- 方案 C：保持现状，但在 CONTRIBUTING.md 中约定命名规则

#### P7：无测试覆盖

**现状**：零测试。hooks 中的状态逻辑（状态循环、对话匹配、任务自动移列）完全依赖手动验证。

**建议**：至少为核心 hooks 添加单元测试：
- `useStatusCycle`：状态按时间线循环、override 生效/恢复
- `useDialogueSystem`：对话匹配（通配、去重、冷却）
- `useTaskBoard`：状态触发移列、completeTask

### 7.3 🟢 低优先级 / 增强建议

#### P8：Floor 组件渲染 400 个 tile div

**现状**：`Floor.jsx` 用循环生成 20×20 = 400 个绝对定位 `<div>`，每个都有独立的 inline style。

**影响**：DOM 节点数量大，初始渲染成本高（虽然静态不重渲染）。

**建议**：改用 `background: repeating-conic-gradient()` 或 `background-image` 实现棋盘格，减少 400 个 DOM 节点到 1 个。

#### P9：`CodeRain` 的 `ScreensaverBounce` 使用 `requestAnimationFrame` 但 state 驱动

**现状**：弹跳方块每 125ms 调用 `setPos()`，导致组件每 8 帧重渲染一次。

**建议**：改用 `ref` + DOM 操作直接更新 `style.left/top`，避免 React 渲染循环。

#### P10：LightingOverlay 的 `--window-sky` 通过 `document.documentElement.style` 写入

**现状**：`useDayNightCycle` 在 effect 中直接操作 DOM `style` 属性。

**影响**：绕过了 React 的声明式模型，在 SSR 场景下可能出问题（虽然本项目不需要 SSR）。

**替代方案**：将 `--window-sky` 作为 style prop 传入 Office 容器的 `style` 属性中。

#### P11：`CharacterSprite` 的条件渲染策略

**现状**：通过 4 个 switch-case 子组件 (`Hair`, `Eyes`, `Accessories`, `Hands`) 区分角色外观。每个子组件内部都有角色 ID 的 `switch(characterId)`。

**建议**：考虑数据驱动的精灵配置：
```javascript
const SPRITE_CONFIG = {
  orion: { hair: {...}, accessories: [{type: 'headset', ...}, {type: 'tie', ...}] },
  ...
};
```
减少重复的 switch-case，使新增角色更方便。

---

## 附录：文件行数统计

```
                                          JSX   CSS   JS    Total
App 层       App.jsx + App.css            267   41    —     308
Office       Office.jsx + Office.css       60   27    —      87
Character    Character+Sprite+Desk        539   70    —     609
CodeRain     CodeRain+codeLines           187   97   40     324
DialogBubble DialogueBubble                57   92    —     149
StatusBubble StatusBubble                  43   76    —     119
InfoPanel    InfoPanel                    102  112    —     214
LightOverlay LightingOverlay               92  103    —     195
Clock        Clock                        105  242    —     347
TaskBoard    Board+Card+Detail            195  394    —     589
Whiteboard   WhiteboardOverlay             25   98    —     123
Furniture    Wall+Floor+Door+Window+...   464   96    —     560
Data         characters+dialogues+...       —    —   449    449
Hooks        all 5 hooks                    —    —   430    430
Styles       global.css                     —   72    —      72
Entry        main.jsx                      10    —    —      10
                                        ─────────────────────────
                                        2146  1520  919   4585
                                        (+ index.html = 4,667 total)
```
