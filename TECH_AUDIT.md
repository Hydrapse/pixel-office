# Pixel Office — 技术审计报告

> 审计日期：2026-03-15  
> 审计范围：55 源文件 / 5,873 行代码  
> 构建工具：Vite 6.4.1 + React 18.3.1

---

## 目录

1. [当前代码统计](#1-当前代码统计)
2. [技术债务清单](#2-技术债务清单)
3. [性能基准测试](#3-性能基准测试)
4. [新功能准备的重构建议](#4-新功能准备的重构建议)
5. [Bug 扫描](#5-bug-扫描)

---

## 1. 当前代码统计

### 1.1 文件行数

| 分类 | 文件 | 行数 |
|------|------|------|
| **入口** | `main.jsx` | 10 |
| **应用层** | `App.jsx` | 283 |
| | `App.css` | 41 |
| **Hooks (7)** | `useStatusCycle.js` | 54 |
| | `useTaskBoard.js` | 99 |
| | `useTaskExecution.js` | 167 |
| | `useDialogueSystem.js` | 182 |
| | `useDayNightCycle.js` | 74 |
| | `useEasterEggs.js` | 37 |
| | `useCharacterWalk.js` | 165 |
| **数据 (5)** | `characters.js` | 138 |
| | `dialogues.js` | 191 |
| | `tasks.js` | 103 |
| | `office.js` | 19 |
| | `walkPaths.js` | 78 |
| **角色系统** | `Character.jsx` | 96 |
| | `CharacterSprite.jsx` | 276 |
| | `Desk.jsx` | 228 |
| | `Character.css` | 126 |
| **CodeRain** | `CodeRain.jsx` | 187 |
| | `CodeRain.css` | 97 |
| | `codeLines.js` | 40 |
| **StatusBubble** | `StatusBubble.jsx` | 68 |
| | `StatusBubble.css` | 85 |
| **DialogueBubble** | `DialogueBubble.jsx` | 57 |
| | `DialogueBubble.css` | 92 |
| **ProgressBar** | `ProgressBar.jsx` | 23 |
| | `ProgressBar.css` | 35 |
| **Celebration** | `CelebrationParticles.jsx` | 47 |
| | `CelebrationParticles.css` | 35 |
| **TaskBoard** | `TaskBoard.jsx` | 239 |
| | `TaskCard.jsx` | 27 |
| | `TaskDetail.jsx` | 62 |
| | `TaskBoard.css` | 715 |
| **InfoPanel** | `InfoPanel.jsx` | 102 |
| | `InfoPanel.css` | 112 |
| **LightingOverlay** | `LightingOverlay.jsx` | 92 |
| | `LightingOverlay.css` | 103 |
| **Office** | `Office.jsx` | 77 |
| | `Office.css` | 27 |
| **Clock** | `Clock.jsx` | 105 |
| | `Clock.css` | 242 |
| **Whiteboard** | `WhiteboardOverlay.jsx` | 25 |
| | `WhiteboardOverlay.css` | 98 |
| **Furniture (8)** | `Wall.jsx` | 31 |
| | `Floor.jsx` | 32 |
| | `Door.jsx` | 44 |
| | `Windows.jsx` | 102 |
| | `Whiteboard.jsx` | 56 |
| | `BulletinBoard.jsx` | 53 |
| | `CoffeeMachine.jsx` | 71 |
| | `Plant.jsx` | 75 |
| | `TrashCan.jsx` | 49 |
| | `PackageBox.jsx` | 33 |
| | `Furniture.css` | 96 |
| **Global** | `global.css` | 72 |
| **合计** | **55 文件** | **5,873** |

### 1.2 资产概览

| 类别 | 数量 |
|------|------|
| React 组件（`.jsx`） | 30 |
| 自定义 Hooks | 7 |
| 数据文件（`.js`） | 6（含 `codeLines.js`） |
| CSS 文件 | 12 |
| **总文件数** | 55 |

### 1.3 依赖关系图

```
useEasterEggs (独立)        useDayNightCycle (独立)
     │                            │
     ▼                            ▼
  App.jsx ◄────────────────► LightingOverlay
     │
     ├─ useDialogueSystem ◄── characterStates (2s 轮询)
     │     └── DIALOGUES[], CHARACTERS[]
     │
     ├─ useTaskBoard ◄── characterStates
     │     └── TASKS[]
     │
     ├─ useTaskExecution ◄── tasks, charRefs, completeTask, moveTask
     │
     ├─ useCharacterWalk ◄── characterStates, executionStates
     │     └── walkPaths.js (findPath, PATH_NODES)
     │
     └─ charRefs ──────► CharacterWithRef (×4)
                              │
                              ├── useStatusCycle ◄── data.states[]
                              ├── CharacterSprite
                              ├── Desk ◄── CodeRain (Devon only)
                              ├── StatusBubble ◄── STATUS_ICONS
                              ├── ProgressBar
                              ├── CelebrationParticles
                              └── DialogueBubble
```

**消费关系矩阵**：

| 数据文件 | 消费方 Hooks | 消费方组件 |
|----------|-------------|-----------|
| `characters.js` CHARACTERS | useDialogueSystem, useCharacterWalk | App, Character, CharacterSprite, InfoPanel, TaskCard, TaskDetail, TaskBoard(NewTaskForm), Office |
| `characters.js` STATUS_ICONS | — | StatusBubble, InfoPanel |
| `tasks.js` TASKS/COLUMNS | useTaskBoard | TaskBoard |
| `dialogues.js` DIALOGUES | useDialogueSystem | — |
| `office.js` | — | WhiteboardOverlay |
| `walkPaths.js` | useCharacterWalk | — |

---

## 2. 技术债务清单

### 2.1 🔴 TD-01: App.jsx 仍然是"上帝组件"（283 行）

**上次审计**已标记此问题（当时 267 行），现在增长到 283 行，职责进一步膨胀。

**当前职责清单**：
- 10 个 `useState` 声明（L17-28）
- 7 个 hook 调用（L30-42）
- 8 个事件处理函数（L49-159）
- 3 个 `useEffect`（状态收集 L161-175、空闲检测 L139-157、全局点击 L177-195）
- `charRefs` 初始化循环（L45-48）
- 全部 JSX 渲染逻辑（L197-250）

**影响**：
- 任何新功能（如属性系统、任务队列）必须穿过 App.jsx 做中介
- 10 个 `useState` 使得每次任何状态变化都可能引起大面积重渲染
- hook 返回值之间存在交叉传递（`tasks` → `useTaskExecution` → `executionStates` → 传给组件）

**建议**：抽取 3 个 sub-hooks：
```
useInteractions()      → 彩蛋/咖啡/鸭子/白板/空闲相关
useCharacterBridge()   → charRefs 管理 + characterStates 收集
useTaskOrchestrator()  → useTaskBoard + useTaskExecution 封装
```

### 2.2 🔴 TD-02: useDialogueSystem 定时器反复重建

**文件**：`useDialogueSystem.js:99-116`

```javascript
useEffect(() => {
  const scheduleNext = () => {
    const delay = 30000 + Math.random() * 30000;
    timerRef.current = setTimeout(() => {
      if (!activeDialogue) {        // ← 闭包捕获的值
        const matches = findMatches();  // ← useCallback 依赖 characterStates
        ...
      }
      scheduleNext();
    }, delay);
  };
  scheduleNext();
  return () => { ... };
}, [activeDialogue, findMatches, playDialogue]);  // ← 3 个依赖
```

**问题**：
1. `findMatches` 依赖 `characterStates`（L38）→ 每次状态收集更新（2s）都会重建 `findMatches` → 触发 effect 清除+重建 → 打断正在进行的随机延时
2. `activeDialogue` 在对话播放期间从 null → 对象 → null 变化 3 次 → effect 重建 3 次
3. `playDialogue` 是 `useCallback([], [])` 无依赖所以稳定，但放在依赖数组中增加认知负担

**实际影响**：定时器频繁被清除重建，导致对话触发间隔不稳定。最坏情况下，2s 一次 characterStates 更新 → `findMatches` 重建 → effect 重启 → 30-60s 倒计时永远走不到底。

**修复方案**：
```javascript
// 将 characterStates 存入 ref，findMatches 不依赖 state
const characterStatesRef = useRef(characterStates);
useEffect(() => { characterStatesRef.current = characterStates; }, [characterStates]);

const findMatches = useCallback(() => {
  const charIds = Object.keys(characterStatesRef.current);
  // ... 使用 ref 而非闭包
}, []); // ← 稳定引用

// effect 只依赖 [] → 只在挂载时创建，永不重建
```

### 2.3 🔴 TD-03: useTaskExecution 中 startExecution 存在逻辑空操作

**文件**：`useTaskExecution.js:56-63`

```javascript
const startExecution = useCallback((task) => {
  const charId = task.assignee;

  // Don't double-start if character is already executing
  setExecutionStates(prev => {
    if (prev[charId]?.phase) return prev;
    return prev; // ← BUG: 两个分支都 return prev
  });

  // Phase 1: RECEIVING (下面的代码无条件执行！)
  setExecutionStates(prev => ({
    ...prev,
    [charId]: { phase: 'receiving', ... },
  }));
```

**问题**：第一个 `setExecutionStates` 调用没有实际作用（两个分支都返回 `prev`），且后续代码无条件执行。如果角色已在执行任务，新任务会**强行覆盖**当前执行状态，导致：
- 旧任务的 `phaseTimer` 和 `progressRAF` 不被清理（内存泄漏）
- `completeTask` 可能被调用两次
- 看板中出现任务状态不一致

**修复方案**：
```javascript
const startExecution = useCallback((task) => {
  const charId = task.assignee;

  // Truly guard against double-start
  if (timersRef.current[charId]) return; // ← 用 ref 做同步检查

  // Phase 1: RECEIVING
  ...
```

### 2.4 🟡 TD-04: useTaskExecution 的 RAF 进度动画导致高频率 state 更新

**文件**：`useTaskExecution.js:87-97`

```javascript
const animateProgress = () => {
  const elapsed = Date.now() - startTime;
  const progress = Math.min(100, Math.round((elapsed / execDuration) * 100));
  setExecutionStates(prev => { ... });  // ← 每帧调用 setState！
  if (progress < 100) {
    progressRef.current[charId] = requestAnimationFrame(animateProgress);
  }
};
```

**问题**：`requestAnimationFrame` 每秒调用 ~60 次 → 每秒 60 次 `setExecutionStates` → 每次都创建新对象 → 触发 App.jsx 重渲染 → 传导到所有子组件。12 秒的执行期间约触发 **720 次 state 更新**。

**实际影响**：在多角色并行执行任务时（2-4 个同时），帧率可能下降。

**修复方案**：每秒只更新一次：
```javascript
const animateProgress = () => {
  const elapsed = Date.now() - startTime;
  const progress = Math.min(100, Math.round((elapsed / execDuration) * 100));
  
  // 只在百分比变化时更新 state（最多 100 次而非 720 次）
  if (progress !== lastProgressRef.current) {
    lastProgressRef.current = progress;
    setExecutionStates(prev => { ... });
  }

  if (progress < 100) {
    progressRef.current[charId] = requestAnimationFrame(animateProgress);
  }
};
```
或者更彻底：用 CSS `transition: width 12s linear` 替代 JS 逐帧更新，只设初始和目标值。

### 2.5 🟡 TD-05: useCharacterWalk 中 RAF 回调的 setWalkStates 高频更新

**文件**：`useCharacterWalk.js:77-105`

与 TD-04 相同的模式。`animate()` 用 `requestAnimationFrame` 驱动，每帧调用 `setWalkStates(prev => ...)` 更新走路坐标。

**影响**：每个走路角色 ~60 FPS 的 state 更新。最多 2 个同时走路 = 120 次/秒 state 更新。

**修复方案**：用 ref + DOM 直接操作 `style.left/top`，绕过 React 渲染：
```javascript
// 在 Character.jsx 中持有 ref
const wrapperRef = useRef(null);
// 由 useCharacterWalk 直接操作 DOM
wrapperRef.current.style.left = `${x}px`;
wrapperRef.current.style.top = `${y}px`;
```

### 2.6 🟡 TD-06: Office.jsx 静态桌子 + Character.jsx 动态桌子导致双重渲染

**文件**：`Office.jsx:50-60`

```javascript
{CHARACTERS.map(c => (
  <div key={`static-desk-${c.id}`} style={{ ... }}>
    <Desk characterId={c.id} color={c.color} state="idle" />
  </div>
))}
```

同时在 `Character.jsx:50`：
```javascript
{!isWalking && <Desk characterId={data.id} color={data.color} state={currentState} />}
```

**问题**：角色不走路时，同一位置渲染了**两张桌子**（一张静态 `state="idle"`，一张动态跟随真实 state）。虽然动态桌子的 z-index 更高遮住了静态桌子，但仍然有：
- 双倍 DOM 节点（每张桌子含 ~15-20 个 div，包括 Devon 的 CodeRain）
- Devon 的静态桌子有一个 `state="idle"` 的 CodeRain 实例始终在运行屏保动画

**修复方案**：静态桌子只在角色走路时渲染：
```javascript
// Office.jsx — 接收 walkStates prop
{CHARACTERS.map(c => {
  const isWalking = walkStates?.[c.id]?.isWalking;
  return isWalking ? (
    <div key={`static-desk-${c.id}`} style={{ ... }}>
      <Desk characterId={c.id} color={c.color} state="idle" />
    </div>
  ) : null;
})}
```

### 2.7 🟡 TD-07: 2 秒轮询收集角色状态仍然存在

**文件**：`App.jsx:161-175`

上次审计已标记此问题。`setInterval(collectStates, 2000)` 仍然是 `useDialogueSystem` 和 `useTaskBoard` 获取角色状态的唯一通道。

### 2.8 🟢 TD-08: TaskBoard.css 膨胀至 715 行

`TaskBoard.css` 是项目中最大的单文件，包含：看板布局、卡片样式、详情弹窗、进度条、提示条、模态表单——6 种不相关的 UI 组件样式混在一个文件中。

**建议**：拆分为 `TaskBoard.css` + `TaskCard.css` + `TaskDetail.css` + `NewTaskForm.css`。

### 2.9 🟢 TD-09: `overrideSetter` state 存储函数引用

**文件**：`App.jsx:25, 60`

```javascript
const [overrideSetter, setOverrideSetter] = useState(null);
// ...
setOverrideSetter(() => setOverride);
```

用 `useState` 存储函数引用是反模式（React 会尝试调用函数参数作为 lazy initializer）。虽然 `() => setOverride` 的包装避免了直接调用，但 `overrideSetter` 从未被使用（未出现在 JSX 或任何其他逻辑中）。

**修复**：删除 `overrideSetter` 和 `setOverrideSetter`，这是死代码。

---

## 3. 性能基准测试

### 3.1 构建指标

```
Build time:      427ms
Output:
  index.html     0.54 KB  (gzip 0.36 KB)
  CSS bundle    27.39 KB  (gzip 5.67 KB)
  JS bundle    203.52 KB  (gzip 63.72 KB)
  Total         231.45 KB (gzip 69.75 KB)
Modules:         80 transformed
```

**评估**：对于零第三方依赖的项目，63.72 KB gzip JS 偏大。React 18 + ReactDOM 贡献约 42 KB gzip，应用代码约 22 KB gzip——合理范围。

### 3.2 Bundle 分析

| 模块 | 估算大小（source） | 说明 |
|------|-------------------|------|
| React + ReactDOM | ~42 KB gzip | 不可压缩，占 65% |
| TaskBoard.css | 715 行 → ~4 KB gzip | 最大 CSS 模块 |
| CharacterSprite.jsx | 276 行 | 大量内联 style 对象 |
| useCharacterWalk.js | 165 行 | 最复杂的 hook |
| useDialogueSystem.js | 182 行 | 第二复杂的 hook |

### 3.3 重渲染风险分析

| 触发源 | 频率 | 影响范围 | 严重度 |
|--------|------|----------|--------|
| `useTaskExecution` RAF 进度更新 | 60 FPS | App → 所有子组件 | 🔴 高 |
| `useCharacterWalk` RAF 坐标更新 | 60 FPS × 最多 2 | App → 走路角色 | 🔴 高 |
| `characterStates` 2s 轮询 | 0.5 FPS | App → useDialogueSystem/useTaskBoard | 🟢 低 |
| `useDayNightCycle` 1min 更新 | 0.017 FPS | App → Office → Windows | 🟢 极低 |
| `useDialogueSystem` 对话播放 | 每 2.5s 一行 | App → 说话角色 | 🟢 低 |
| `useStatusCycle` 状态切换 | 每 3-15s | 单个 Character | 🟢 低 |

**关键结论**：RAF 驱动的进度条和走路动画是最大的重渲染来源，需要脱离 React state 管理。

### 3.4 DOM 节点估算

| 组件 | 节点数 | 实例数 | 小计 |
|------|--------|--------|------|
| Floor 棋盘格 | 400 | 1 | 400 |
| CharacterSprite | ~25 | 4 | 100 |
| Desk + Monitors | ~20 | 8（4 静态 + 4 动态） | 160 |
| CodeRain 行 | ~16 | 2（Devon 双屏） + 2（静态） | 64 |
| Windows + Stars | ~30 | 1 | 30 |
| 其他家具 | ~50 | 1 | 50 |
| **总计** | | | **~804** |

Floor 的 400 个 div 占总 DOM 的 ~50%。用 CSS 棋盘格替代可以减半。

---

## 4. 新功能准备的重构建议

### 4.1 添加角色属性系统（energy / mood / skills）

#### 数据结构变更

```javascript
// characters.js — 扩展
{
  id: 'devon',
  // ... 现有字段保留

  // ★ 新增动态属性
  attributes: {
    energy:  { base: 100, decay: 0.5,   regenState: 'idle',    regenRate: 2.0 },
    mood:    { base: 80,  decay: 0.1,   regenState: 'idle',    regenRate: 1.0 },
    focus:   { base: 90,  decay: 0.2,   regenState: 'thinking', regenRate: 1.5 },
  },

  // ★ 新增技能系统
  skills: {
    coding:   1.0,   // 效率乘数
    testing:  0.3,
    planning: 0.2,
    reviewing: 0.5,
  },
}
```

#### 新增 Hook：`useCharacterAttributes`

```javascript
function useCharacterAttributes(characterStates) {
  // 每秒根据当前状态 decay/regen 属性
  // 返回 { [charId]: { energy, mood, focus } }
  // energy < 20 时强制进入 idle 状态（通过 setTemporaryOverride）
}
```

#### 对现有代码的影响

| 文件 | 改动 |
|------|------|
| `characters.js` | 新增 `attributes` 和 `skills` 字段 |
| `App.jsx` | 调用 `useCharacterAttributes`，传给 InfoPanel |
| `InfoPanel.jsx` | 显示属性条（energy/mood/focus 三个 ProgressBar） |
| `useTaskExecution.js` | 读取 `skills[taskType]` 影响执行时长 |
| `StatusBubble.jsx` | energy < 20 时图标变 😴 |

**风险**：属性每秒更新 → 4 个角色 × 3 个属性 = 12 次/秒 state 更新。必须用 `useRef` + 被动渲染（只在值变化超过阈值时触发重渲染）。

### 4.2 添加任务依赖关系

#### 数据结构变更

```javascript
// tasks.js — 扩展
{
  id: 'T-05',
  title: '实现精灵动画组件',
  // ... 现有字段

  // ★ 新增依赖
  dependsOn: ['T-01'],        // 前置任务 ID
  blockedBy: [],               // 运行时计算
}
```

#### useTaskBoard 扩展

```javascript
// 新增方法
const canStart = useCallback((taskId) => {
  const task = tasks.find(t => t.id === taskId);
  if (!task?.dependsOn?.length) return true;
  return task.dependsOn.every(depId => {
    const dep = tasks.find(t => t.id === depId);
    return dep?.column === 'done';
  });
}, [tasks]);

// 修改 auto-move 逻辑
if (charState === task.triggerState && prevState !== task.triggerState) {
  if (!canStart(task.id)) continue;  // ★ 新增：检查依赖
  ...
}
```

#### 视觉反馈

| 状态 | 卡片样式 |
|------|----------|
| 依赖未满足 | 灰色 + 🔒 锁图标 + `opacity: 0.5` |
| 依赖已满足 | 正常显示 |
| 依赖链完成 | 连锁动画（卡片解锁闪光） |

### 4.3 建议的状态管理架构

当前架构的核心问题是 **App.jsx 作为唯一的状态枢纽**，所有 hook 的输入输出都必须穿过它。推荐渐进式引入 Context：

```
┌───────────────────────────────────────┐
│            CharacterContext           │
│  ┌─ characterStates                  │
│  ├─ charRefs                         │
│  ├─ setTemporaryOverride(charId, ..) │
│  └─ executionStates                  │
├───────────────────────────────────────┤
│            TaskContext                │
│  ┌─ tasks                            │
│  ├─ addTask / moveTask / completeTask│
│  ├─ stats                            │
│  └─ executionStates                  │
├───────────────────────────────────────┤
│            OfficeContext              │
│  ┌─ dayNight (phase, config)         │
│  ├─ walkStates                       │
│  └─ dialogueSystem (lines, active)   │
└───────────────────────────────────────┘
```

**好处**：
- 组件可以直接从 Context 获取数据，不需要层层 props 传递
- Hook 更新只触发消费该 Context 的组件重渲染，而非整棵树
- 新功能可以独立添加新 Context（如 `AttributeContext`）

**实施步骤**（可渐进）：
1. 先抽取 `CharacterContext`（影响最大的数据流）
2. 再抽取 `TaskContext`
3. 最后 `OfficeContext`

每一步都是向后兼容的——组件可以同时从 props 和 Context 读取。

---

## 5. Bug 扫描

### 5.1 useEffect 依赖数组审查

| 文件 | 行号 | 当前依赖 | 问题 | 严重度 |
|------|------|----------|------|--------|
| `useDialogueSystem.js` | L99-116 | `[activeDialogue, findMatches, playDialogue]` | `findMatches` 依赖 `characterStates` → 每 2s 重建 → effect 反复重启，定时器不稳定 | 🔴 |
| `useTaskExecution.js` | L40-51 | `[tasks]` + eslint-disable | `startExecution` 在依赖中被忽略（eslint-disable），但 `startExecution` 依赖 `charRefs, moveTask`，如果这些变化，闭包捕获的是旧值 | 🟡 |
| `App.jsx` | L139-157 | `[getIdleTime, yawnActive]` | `yawnActive` 变化时 effect 重建 → 清除旧 interval → 新 interval 从 0 开始计时。`getIdleTime` 是稳定的 `useCallback([], [])`，但 `yawnActive` 不应在依赖中——应该用 ref | 🟡 |
| `App.jsx` | L161-175 | `[]` | ✅ 正确：空依赖，只在挂载时创建 interval |
| `App.jsx` | L177-195 | `[handleDuckClick, resetIdle]` | `handleDuckClick` 依赖 `resetIdle` → `resetIdle` 稳定 → `handleDuckClick` 稳定。✅ 正确 |
| `useCharacterWalk.js` | L111-132 | `[characterStates, executionStates, startWalk]` | `startWalk` 依赖 `executionStates` → 如果 `executionStates` 变化频繁（RAF 驱动），effect 会频繁重建。但 `startWalk` 读取的是 `executionStates?.[charId]?.phase`，细粒度检查合理 | 🟢 |
| `useDayNightCycle.js` | L44-49 | `[manualOverride]` | ✅ 正确 |
| `useDayNightCycle.js` | L52-57 | `[phase]` | ✅ 正确 |
| `useStatusCycle.js` | L17-23 | `[index, override, timeline, currentEntry.duration]` | ✅ 正确 |
| `useStatusCycle.js` | L25-31 | `[]` | ✅ 正确（卸载清理） |
| `StatusBubble.jsx` | L12-20 | `[state, displayState]` | ✅ 正确 |
| `StatusBubble.jsx` | L22-24 | `[]` | ✅ 正确 |
| `InfoPanel.jsx` | L8-23 | `[onClose]` | ✅ 正确 |
| `CelebrationParticles.jsx` | L17-23 | `[active, onComplete]` | `onComplete` 没有被 `useCallback` 包装（Character.jsx 中未传此 prop），所以不存在问题。但如果传入非稳定引用会导致 effect 重建。✅ 当前安全 |
| `Character.jsx` | L18-21 | `[easterEggRef, setTemporaryOverride, currentState]` | `currentState` 每次状态切换都变化 → effect 每 3-15s 执行一次。性能影响小，✅ 可接受 |

### 5.2 useCallback/useMemo 依赖审查

| 文件 | 行号 | 函数 | 当前依赖 | 问题 | 严重度 |
|------|------|------|----------|------|--------|
| `useDialogueSystem.js` | L38 | `findMatches` | `[characterStates]` | 见 TD-02。应改用 ref 读取 characterStates 使 findMatches 稳定 | 🔴 |
| `useDialogueSystem.js` | L80 | `playDialogue` | `[]` | ✅ 稳定 |
| `useTaskExecution.js` | L54 | `startExecution` | `[charRefs, moveTask]` | `charRefs` 是 ref（稳定），`moveTask` 是 `useCallback([], [])`（稳定）。✅ 正确 |
| `useTaskExecution.js` | L74 | `beginExecuting` | `[charRefs]` | **缺少 `beginCompleting` 依赖**！`beginExecuting` 在 setTimeout 中调用 `beginCompleting`，但 `beginCompleting` 不在依赖数组中。如果 `completeTask` 引用变化，`beginCompleting` 更新但 `beginExecuting` 仍持有旧引用 | 🟡 |
| `useTaskExecution.js` | L105 | `beginCompleting` | `[charRefs, completeTask]` | ✅ 正确 |
| `useCharacterWalk.js` | L43 | `startWalk` | `[executionStates]` | `executionStates` 变化频繁（RAF） → `startWalk` 频繁重建 → 影响下游 effect 稳定性。应改用 ref | 🟡 |
| `App.jsx` | L49 | `handleCharClick` | `[trackClick, resetIdle]` | ✅ 稳定 |
| `App.jsx` | L68 | `handleClosePanel` | `[]` | ✅ 稳定 |
| `App.jsx` | L73 | `handleCoffeeClick` | `[resetIdle]` | ✅ 正确。但内部 `setTimeout` 没有存入 ref → 组件卸载后可能调用 `setCoffeeActive(false)` 导致 "setState on unmounted" 警告（不会导致实际 bug，React 18 已移除此警告） | 🟢 |

### 5.3 事件监听器清理审查

| 文件 | 行号 | 事件 | 清理 | 状态 |
|------|------|------|------|------|
| `App.jsx` | L177-195 | `document 'click'` | ✅ `removeEventListener` in cleanup | 正确 |
| `TaskBoard.jsx` | L27-38 | `window 'keydown'` | ✅ `removeEventListener` in cleanup | 正确 |
| `InfoPanel.jsx` | L8-23 | `document 'keydown'` + `'click'` | ✅ 两个都在 cleanup 中移除 + `clearTimeout` | 正确 |
| `LightingOverlay.jsx` | L23-29 | `document 'mousedown'` | ✅ 在 cleanup 中移除 | 正确 |

### 5.4 requestAnimationFrame 清理审查

| 文件 | 行号 | RAF | 取消 | 状态 |
|------|------|-----|------|------|
| `CodeRain.jsx` | L100-111 | `ScreensaverBounce` | ✅ `cancelAnimationFrame` in cleanup effect | 正确 |
| `useTaskExecution.js` | L46-50 | unmount cleanup | ✅ 遍历 `timersRef.current` 调用 `cancelAnimationFrame` | 正确 |
| `useTaskExecution.js` | L97 | `phaseTimer` 到期时 | ✅ `cancelAnimationFrame(progressRef.current[charId])` | 正确 |
| `useTaskExecution.js` | — | 角色双重启动时 | ❌ 旧任务的 RAF 未取消（TD-03 bug） | 🔴 |
| `useCharacterWalk.js` | L30-32 | unmount cleanup | ✅ 遍历 `rafRef.current` 调用 `cancelAnimationFrame` | 正确 |
| `useCharacterWalk.js` | L74-109 | walk 完成时 | ✅ `delete rafRef.current[charId]`，但未 `cancelAnimationFrame`——因为最后一帧的 `return` 不再排队新 RAF，所以自然停止 | 正确（隐式） |

### 5.5 定时器清理审查

| 文件 | 行号 | 定时器类型 | 清理 | 状态 |
|------|------|-----------|------|------|
| `useStatusCycle.js` | L18-23 | `setTimeout` (cycle) | ✅ effect cleanup | 正确 |
| `useStatusCycle.js` | L26-30 | `setTimeout` (override) | ✅ unmount effect cleanup | 正确 |
| `useDialogueSystem.js` | L99-116 | `setTimeout` (schedule + playback) | ✅ effect cleanup 清除 `timerRef` 和 `playbackRef` | 正确 |
| `useDialogueSystem.js` | L118-126 | `setInterval` (cleanup old entries) | ✅ cleanup | 正确 |
| `useDayNightCycle.js` | L44-49 | `setInterval` (1min) | ✅ cleanup | 正确 |
| `App.jsx` | L139-157 | `setInterval` (idle check) | ✅ cleanup | 正确 |
| `App.jsx` | L161-175 | `setInterval` (state collect) | ✅ cleanup | 正确 |
| `App.jsx` | L81 | `setTimeout` (coffee) | ❌ **未存 ref**。组件卸载后 `setCoffeeActive(false)` 仍会被调用。React 18 不会 warn，但属于不良实践 | 🟢 |
| `App.jsx` | L121 | `setTimeout` (duck bounce) | ❌ 同上 | 🟢 |
| `useTaskExecution.js` | L68-72, L87-100, L115-123 | `setTimeout` (phase transitions) | ✅ 通过 `timersRef.current[charId]` 管理 + unmount cleanup | 正确 |
| `CelebrationParticles.jsx` | L17-23 | `setTimeout` | ✅ effect cleanup | 正确 |

### 5.6 综合 Bug 严重度总结

| ID | 严重度 | 位置 | 问题 | 影响 |
|----|--------|------|------|------|
| B-01 | 🔴 关键 | `useDialogueSystem.js:99` | `findMatches` 依赖 `characterStates` → effect 每 2s 重建 → 定时器永远走不到底 | 对话可能极少触发或完全不触发（取决于 characterStates 更新频率） |
| B-02 | 🔴 关键 | `useTaskExecution.js:56-63` | 双重启动保护无效 → 可覆盖正在执行的任务 → 旧 RAF/timer 泄漏 | 快速连续创建任务时导致状态混乱 |
| B-03 | 🟡 中等 | `useTaskExecution.js:87` | RAF 驱动 60 FPS state 更新 → 性能开销 | 多角色并行时帧率下降 |
| B-04 | 🟡 中等 | `useTaskExecution.js:74` | `beginExecuting` 缺少 `beginCompleting` 依赖 | 如果 completeTask 引用变化，可能调用过期的 beginCompleting |
| B-05 | 🟡 中等 | `App.jsx:139` | `yawnActive` 在 useEffect 依赖中 → interval 不稳定 | 空闲检测可能在 yawnActive 变化时重置计时 |
| B-06 | 🟡 中等 | `useCharacterWalk.js:43` | `startWalk` 依赖 `executionStates`（高频变化） → 函数频繁重建 | 影响 auto-trigger effect 的稳定性 |
| B-07 | 🟢 低 | `App.jsx:81,121` | coffee/duck setTimeout 未存 ref → 卸载后仍执行 | 实际无害（App 不会被卸载） |
| B-08 | 🟢 低 | `App.jsx:25` | `overrideSetter` 是死代码 | 可删除 |

### 5.7 推荐修复优先级

```
第一轮（立即修复，~2h）：
  ├─ B-01: findMatches 改用 ref → 消除对话系统的定时器抖动
  ├─ B-02: startExecution 加同步 guard → 防止双重启动
  └─ B-08: 删除 overrideSetter 死代码

第二轮（性能优化，~4h）：
  ├─ B-03: RAF 进度改为节流更新（每百分比变化才 setState）
  ├─ B-05: yawnActive 改用 ref
  └─ B-06: executionStates 用 ref 供 startWalk 读取

第三轮（架构改进，~8h）：
  ├─ TD-01: App.jsx 拆分为 3 个 sub-hooks
  ├─ TD-05: walk 动画用 DOM 操作替代 setState
  └─ TD-06: 静态桌子只在走路时渲染
```
