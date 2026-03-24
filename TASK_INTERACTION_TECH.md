# 技术方案：角色执行任务可视化反馈

> 版本 1.0 · 2026-03-15
>
> 基于对 12 个源码文件的逐行审查，本文档详细说明如何让角色在接收、执行、
> 完成看板任务时产生完整的可视化反馈链路。

---

## 目录

1. [现有系统能力盘点](#1-现有系统能力盘点)
2. [技术方案设计](#2-技术方案设计)
3. [需要新增/修改的文件清单](#3-文件变更清单与工作量估算)
4. [数据结构变更建议](#4-数据结构变更建议)
5. [风险与边界场景](#5-风险与边界场景)

---

## 1. 现有系统能力盘点

### 1.1 可直接复用的机制

| 机制 | 所在位置 | 能力 | 复用方式 |
|------|----------|------|----------|
| **setTemporaryOverride** | `useStatusCycle.js:38-48` | 将角色强制切换到任意状态字符串，指定毫秒后自动恢复 | 任务分配时调用，设 override 为任务关联状态 |
| **STATUS_ICONS 查找表** | `characters.js:106-118` | 状态 → emoji + 颜色的映射 | 新增任务态 icon（如 `'on-task'`），StatusBubble 自动适配 |
| **CharacterSprite 动画分发** | `CharacterSprite.jsx:12-16` | 通过 `isTyping`/`isThinking` 等布尔值选择 CSS 类 | 扩展判断条件，让任务关联状态命中正确的动画类 |
| **Character.css @keyframes** | `Character.css` 4 种动画 | `breathe`(idle), `typeHands`(coding/testing等), `thinkTilt`(thinking), `bugShake`(found-bug) | 任务执行期直接复用对应动画，无需新增 |
| **DialogueBubble + 打字机** | `DialogueBubble.jsx` | 侧方淡黄气泡 + 80ms/字打字效果 | 任务接收时 "收到！👍"、完成时 "搞定！✅" 直接用此组件 |
| **useDialogueSystem 匹配引擎** | `useDialogueSystem.js:35-78` | 基于双角色状态组合匹配对话，支持 `*` 通配 + `$speaker/$target` 变量 | 新增「任务态」触发条件的对话，引擎无需修改即可匹配 |
| **StatusBubble 过渡动画** | `StatusBubble.jsx:16-23` | 状态切换时 fade-out 300ms → fade-in | 任务态→正常态的切换自动有过渡，无需额外处理 |
| **useTaskBoard._animating** | `useTaskBoard.js:48-55` | 卡片移列时设 `_animating=true`，600ms 后清除 | 可扩展为同时触发角色侧的视觉反馈 |
| **charRefs 回调桥** | `Character.jsx:18-21`, `App.jsx` | App 通过 `charRefs.current[id].current.setTemporaryOverride` 远程操控角色状态 | 任务分配/完成时通过此桥触发角色动画 |

### 1.2 需要扩展的机制

| 机制 | 当前限制 | 需要扩展的内容 |
|------|----------|---------------|
| **setTemporaryOverride** | 只接受 `(state, duration)` 两个参数；override 是纯字符串 | 需要能携带**元数据**（任务标题、任务 ID），以便 StatusBubble 显示任务名而非纯状态名 |
| **useStatusCycle 返回值** | 只暴露 `currentState` + `setTemporaryOverride` | 需要新增 `taskOverride` 字段区分"彩蛋覆盖"和"任务覆盖"（优先级不同） |
| **StatusBubble** | 只读 `STATUS_ICONS[state]` 显示 emoji + 状态名 | 需要能在"任务态"时显示任务标题替代状态名，且气泡背景变色表示"正在执行任务" |
| **useTaskBoard** | 任务 `column` 从 todo→doing 是被动的（靠轮询 characterStates），**没有主动驱动角色的能力** | 需要新增 `assignTask(taskId)` 主动推模式：分配时立即驱动角色 override |
| **useDialogueSystem** | 触发条件是固定的状态组合，没有"事件"概念 | 需要支持**事件驱动对话**（任务分配事件、任务完成事件），不只依赖状态轮询 |
| **Character.css 动画** | 仅 4 种，缺少"庆祝"和"接收"动作 | 需要新增 `celebrateAnim`（弹跳+星星）和 `nodAnim`（点头接受） |

### 1.3 完全缺失、需新建的机制

| 缺失机制 | 说明 |
|----------|------|
| **任务→角色绑定的运行时状态** | 当前 `useTaskBoard` 只管卡片 column，不知道哪个角色"正在执行哪个任务" |
| **任务执行状态机** | 任务缺少 phase 概念（接收 → 执行 → 完成），需要一个计时状态机 |
| **头顶进度条** | FEATURES_V2_SPEC 中定义但未实现的 `TaskProgress` 组件 |
| **庆祝特效** | 任务完成时的星星粒子 + 角色弹跳动画 |

---

## 2. 技术方案设计

### 2.1 整体架构

```
用户点击"派发任务"
       │
       ▼
  useTaskBoard.assignTask(taskId, characterId)
       │
       ├─① 修改 task.column = 'doing', task._active = true
       │
       ├─② 通过 onTaskEvent 回调通知 App.jsx
       │
       ▼
  App.jsx 收到事件
       │
       ├─③ 调用 charRefs[characterId].setTaskOverride(taskState, taskMeta)
       │       → useStatusCycle 进入任务覆盖模式
       │       → CharacterSprite 动画切换到对应任务类型
       │       → StatusBubble 显示任务标题
       │
       ├─④ 注入事件对话到 useDialogueSystem
       │       → "收到！👍" 对话气泡
       │
       └─⑤ 渲染 TaskProgress 进度条到角色头顶
               │
               ├── 执行中：进度条按 durationMs 匀速填充
               ├── StatusBubble 显示任务标题 + phase emoji
               └── CharacterSprite 播放对应动画
               │
               ▼ (durationMs 结束)
               │
       ├─⑥ useTaskBoard 自动 task.column = 'done'
       ├─⑦ CharacterSprite 播放庆祝动画 (1.5s)
       ├─⑧ 注入完成对话 → "搞定！✅"
       └─⑨ 清除 taskOverride → 恢复正常状态循环
```

### 2.2 (a) 任务分配：扩展 useStatusCycle 的 override 机制

#### 当前 override 的局限

```javascript
// 现状：override 是纯字符串
setTemporaryOverride('coding', 15000);
// → currentState = 'coding'
// → StatusBubble 显示 "</> coding"
// → 无法携带任务标题、任务 ID 等元数据
```

#### 方案：新增 `taskOverride` 独立通道

不修改现有 `setTemporaryOverride`（保持彩蛋兼容），新增平行的 `taskOverride` 层：

```javascript
// useStatusCycle.js — 扩展后
export function useStatusCycle(timeline) {
  const [index, setIndex] = useState(0);
  const [override, setOverride] = useState(null);         // 彩蛋 override（保留）
  const [taskOverride, setTaskOverrideRaw] = useState(null); // ★ 新增：任务 override

  // ★ taskOverride 结构：
  // {
  //   state: 'coding',          ← 驱动 CharacterSprite 动画
  //   taskId: 'U-1710000000',   ← 关联的任务 ID
  //   taskTitle: '写排序函数',   ← StatusBubble 显示的标题
  //   phase: 'executing',       ← 'receiving' | 'executing' | 'completing'
  //   startTime: Date.now(),
  //   durationMs: 15000,
  // }

  // 优先级：taskOverride > override > timeline
  const effectiveState = taskOverride?.state || override || currentEntry.state;

  // ★ 暂停正常循环（任务期间 + 彩蛋期间都暂停）
  useEffect(() => {
    if (override || taskOverride) return;
    timerRef.current = setTimeout(() => {
      setIndex(i => (i + 1) % timeline.length);
    }, currentEntry.duration);
    return () => clearTimeout(timerRef.current);
  }, [index, override, taskOverride, timeline, currentEntry.duration]);

  // ★ 设置任务覆盖（不自动过期——由外部控制生命周期）
  const setTaskOverride = useCallback((meta) => {
    setTaskOverrideRaw(meta); // meta = null 清除
  }, []);

  return {
    currentState: effectiveState,
    taskOverride,               // ★ 新增：暴露给 StatusBubble 读取
    setTemporaryOverride,       // 保留
    setTaskOverride,            // ★ 新增
    // ...
  };
}
```

**关键设计决策**：
- `taskOverride` 不设自动过期定时器。生命周期由 `useTaskExecution`（新 hook）管理。
- 优先级：`taskOverride` > `override`（彩蛋）> `timeline`。任务执行期间彩蛋不应中断。
- `taskOverride.state` 是标准的状态字符串（如 `'coding'`），确保 `CharacterSprite` 和 `STATUS_ICONS` 无缝适配。

#### charRefs 桥扩展

```javascript
// Character.jsx — useEffect 中暴露新方法
easterEggRef.current = {
  setTemporaryOverride,
  setTaskOverride,      // ★ 新增
  currentState,
  taskOverride,         // ★ 新增
};
```

### 2.3 (b) 任务执行中：StatusBubble + CharacterSprite 适配

#### StatusBubble 感知任务

```javascript
// StatusBubble.jsx — 扩展 props
export function StatusBubble({ state, taskOverride }) {
  // ...
  const isOnTask = !!taskOverride;
  const info = STATUS_ICONS[displayState] || { icon: '❓', color: '#999' };

  // 任务模式下替换显示内容
  const displayIcon = isOnTask ? PHASE_ICONS[taskOverride.phase] : info.icon;
  const displayText = isOnTask ? taskOverride.taskTitle : displayState;
  const bubbleClass = isOnTask ? 'status-bubble task-mode' : 'status-bubble';

  return (
    <div className={`${bubbleClass} ${animClass}`}>
      <div className="bubble-content" style={isOnTask ? { background: '#E8F5E9', borderColor: '#4CAF50' } : undefined}>
        <span className="bubble-icon">{displayIcon}</span>
        <span className="bubble-text" style={{ color: isOnTask ? '#2E7D32' : info.color }}>
          {displayText}
        </span>
      </div>
      <div className="bubble-arrow" style={isOnTask ? { borderTopColor: '#4CAF50' } : undefined} />
    </div>
  );
}

const PHASE_ICONS = {
  receiving:  '📥',
  executing:  '⚡',
  completing: '✅',
};
```

**视觉差异化**（任务态 vs 正常态）：

| 属性 | 正常态 | 任务态 |
|------|--------|--------|
| 背景色 | `var(--bubble-bg)` 白色 | `#E8F5E9` 浅绿 |
| 边框色 | `var(--bubble-border)` #333 | `#4CAF50` 绿色 |
| 文本内容 | 状态名 (e.g. "coding") | 任务标题 (e.g. "写排序函数") |
| 图标 | 状态 emoji | Phase emoji (📥/⚡/✅) |
| 浮动动画 | `bubbleFloat` 2s | 保持不变 |

#### CharacterSprite 动画匹配

**现有映射**已经覆盖了任务所需的全部工作动画：

```javascript
// CharacterSprite.jsx 当前逻辑
const isTyping = state === 'coding' || state === 'debugging' || state === 'testing' || state === 'planning';
const isThinking = state === 'thinking';
```

**无需修改**。只要 `taskOverride.state` 使用标准状态名（`coding`/`testing`/`planning`/`reviewing`/`thinking`），CharacterSprite 就会自动选择正确的动画类（`typing` → 手部交替动画，`thinking-anim` → 头部倾斜）。

| 任务类型 | taskOverride.state | CharacterSprite 动画 | Devon CodeRain |
|----------|-------------------|---------------------|----------------|
| 写代码 | `'coding'` | `typing` (手部交替) | 绿色代码滚动 |
| 修 Bug | `'debugging'` | `typing` (手部交替) | 红色错误日志 |
| 写文档 | `'planning'` | `typing` (手部交替) | — |
| 测试 | `'testing'` | `typing` (手部交替) | — |
| 审查 | `'reviewing'` | `breathing` (default) | — |
| 思考 | `'thinking'` | `thinking-anim` (头部倾斜) | 光标闪烁 |

### 2.4 (c) 任务完成：庆祝动画 + 自动对话

#### 新增 CSS 动画：`celebrateAnim`

```css
/* Character.css — 新增 */
.celebrate-anim {
  animation: celebrateBounce 1.5s ease-out forwards;
}

@keyframes celebrateBounce {
  0%   { transform: translateY(0); }
  15%  { transform: translateY(-12px); }     /* 弹跳高度 12px = 3个像素块 */
  30%  { transform: translateY(0); }
  45%  { transform: translateY(-8px); }      /* 第二次弹跳 */
  60%  { transform: translateY(0); }
  75%  { transform: translateY(-4px); }      /* 第三次弹跳（衰减） */
  90%  { transform: translateY(0); }
  100% { transform: translateY(0); }
}
```

#### 新增 CSS 动画：`nodAnim`（接收任务）

```css
.nod-anim {
  animation: nodAccept 0.8s ease-out forwards;
}

@keyframes nodAccept {
  0%, 100% { transform: translateY(0); }
  25%      { transform: translateY(4px); }    /* 头前倾 — 点头 */
  50%      { transform: translateY(0); }
  75%      { transform: translateY(4px); }    /* 再点头 */
}
```

#### CharacterSprite 扩展

```javascript
// CharacterSprite.jsx — 在动画选择逻辑中新增
const isCelebrating = state === '_celebrate';
const isNodding = state === '_nod';

const bodyClass = isCelebrating
  ? 'celebrate-anim'
  : isNodding
  ? 'nod-anim'
  : isTyping
  ? 'typing'
  : isThinking
  ? 'thinking-anim'
  : isFoundBug
  ? 'found-bug-anim'
  : 'breathing';
```

`_celebrate` 和 `_nod` 使用下划线前缀表示这是内部临时态，不出现在 `STATUS_ICONS` 中（StatusBubble 在任务模式下读取 `taskOverride` 而非 `state`）。

#### 完成时的星星粒子特效

在 `Character.jsx` 中条件渲染一个轻量粒子层：

```jsx
{taskOverride?.phase === 'completing' && <CelebrationParticles color={data.color} />}
```

```jsx
// 新组件：CelebrationParticles.jsx
function CelebrationParticles({ color }) {
  // 6 个 4px 星星方块，从角色中心向外飞散
  const particles = [
    { x: -12, y: -20, delay: '0s' },
    { x: 8,   y: -24, delay: '0.1s' },
    { x: 16,  y: -16, delay: '0.05s' },
    { x: -8,  y: -28, delay: '0.15s' },
    { x: 20,  y: -20, delay: '0.08s' },
    { x: -16, y: -12, delay: '0.12s' },
  ];

  return (
    <div className="celebration-particles">
      {particles.map((p, i) => (
        <div
          key={i}
          className="celebration-star"
          style={{
            '--end-x': `${p.x}px`,
            '--end-y': `${p.y}px`,
            animationDelay: p.delay,
            background: i % 2 === 0 ? color : '#FFD700',
          }}
        />
      ))}
    </div>
  );
}
```

```css
.celebration-particles {
  position: absolute;
  top: 0;
  left: 50%;
  pointer-events: none;
  z-index: 115;
}

.celebration-star {
  position: absolute;
  width: 4px;
  height: 4px;
  animation: starBurst 0.8s ease-out forwards;
}

@keyframes starBurst {
  0%   { transform: translate(0, 0) scale(1); opacity: 1; }
  100% { transform: translate(var(--end-x), var(--end-y)) scale(0); opacity: 0; }
}
```

#### 自动对话触发

任务完成时不依赖状态轮询，而是**事件驱动**。在 `useDialogueSystem` 中新增一个 imperative API：

```javascript
// useDialogueSystem.js — 新增
const triggerEventDialogue = useCallback((eventType, speakerId, targetId) => {
  if (activeDialogue) return; // 不打断正在进行的对话

  const eventDialogues = DIALOGUES.filter(d => d.trigger.event === eventType);
  if (eventDialogues.length === 0) return;

  const chosen = eventDialogues[Math.floor(Math.random() * eventDialogues.length)];
  playDialogue({ dialogue: chosen, speakerId, targetId });
}, [activeDialogue, playDialogue]);

return { activeDialogue, dialogueLines, triggerEventDialogue };
```

对应新增对话数据：

```javascript
// dialogues.js — 新增事件驱动对话
{
  id: 'ev-01',
  trigger: { event: 'task-received' },
  lines: [
    { from: '$speaker', text: '收到！马上开始 👍' },
  ],
},
{
  id: 'ev-02',
  trigger: { event: 'task-received' },
  lines: [
    { from: '$speaker', text: '没问题，看我的 💪' },
  ],
},
{
  id: 'ev-03',
  trigger: { event: 'task-completed' },
  lines: [
    { from: '$speaker', text: '搞定！✅' },
  ],
},
{
  id: 'ev-04',
  trigger: { event: 'task-completed' },
  lines: [
    { from: '$speaker', text: '完成啦！可以验收了 🎉' },
  ],
},
```

### 2.5 (d) 多角色协作对话

#### 场景识别

当两个角色同时在执行 `column === 'doing'` 的任务时，存在协作机会：

| 组合 | 场景 | 对话示例 |
|------|------|----------|
| Devon(coding) + Quinn(testing) | 开发-测试同步 | Devon: "写完了，可以测了" / Quinn: "收到，开始跑用例" |
| Devon(coding) + Parker(planning) | 需求-开发对齐 | Parker: "这个需求有变更" / Devon: "什么？我都写一半了…" |
| Orion(reviewing) + Devon(coding) | 审查-开发 | Orion: "这段逻辑能简化一下吗？" / Devon: "好的，重构一下" |
| Quinn(testing) + Parker(reviewing) | 测试-审查 | Quinn: "报告写好了" / Parker: "我来看看" |

#### 实现方案

新增一个**协作对话检测**逻辑，注入 `useDialogueSystem` 的 `findMatches` 中：

```javascript
// useDialogueSystem.js — findMatches 中新增
// 检测是否有两个角色同时在执行任务（taskOverride !== null）
const busyChars = charIds.filter(id => {
  const ref = characterTaskRefs?.current?.[id];
  return ref?.taskOverride?.phase === 'executing';
});

if (busyChars.length >= 2) {
  // 匹配带 trigger.context === 'collaboration' 的对话
  for (const dialogue of DIALOGUES) {
    if (dialogue.trigger.context !== 'collaboration') continue;
    // 匹配逻辑...
  }
}
```

新增对话数据：

```javascript
// dialogues.js — 协作对话
{
  id: 'collab-01',
  trigger: {
    context: 'collaboration',
    speaker: 'devon', speakerState: 'coding',
    target: 'quinn', targetState: 'testing',
  },
  lines: [
    { from: 'devon', text: '新版本推了，你那边同步测' },
    { from: 'quinn', text: '好的 正在拉代码' },
  ],
},
{
  id: 'collab-02',
  trigger: {
    context: 'collaboration',
    speaker: 'parker', speakerState: 'planning',
    target: 'devon', targetState: 'coding',
  },
  lines: [
    { from: 'parker', text: '这个需求有更新 注意看' },
    { from: 'devon', text: '收到 先提交当前的' },
  ],
},
// ... 8-10 组协作对话
```

#### 触发时机

不依赖定时轮询。在 `useTaskExecution` 检测到**第二个角色进入 executing phase** 时，调用 `triggerEventDialogue('collaboration', speakerCharId, targetCharId)`。冷却时间 3 分钟，避免反复触发。

---

## 3. 文件变更清单与工作量估算

### 3.1 修改现有文件

| 文件 | 改动内容 | 行数估算 | 复杂度 |
|------|----------|---------|--------|
| `src/hooks/useStatusCycle.js` | 新增 `taskOverride` state + `setTaskOverride` 回调 + 优先级逻辑 | +30 行 | 中 |
| `src/hooks/useTaskBoard.js` | 新增 `assignTask(taskId)` 函数 + `onTaskEvent` 回调通知 | +25 行 | 低 |
| `src/hooks/useDialogueSystem.js` | 新增 `triggerEventDialogue(eventType, speaker, target)` API + 事件对话匹配分支 | +35 行 | 中 |
| `src/components/Character/Character.jsx` | 暴露 `setTaskOverride`/`taskOverride` 到 ref；传 `taskOverride` 给 StatusBubble；条件渲染 CelebrationParticles | +20 行 | 低 |
| `src/components/Character/CharacterSprite.jsx` | 新增 `_celebrate`/`_nod` 动画分支 | +6 行 | 低 |
| `src/components/Character/Character.css` | 新增 `celebrateBounce` + `nodAccept` + `starBurst` keyframes | +45 行 | 低 |
| `src/components/StatusBubble/StatusBubble.jsx` | 接收 `taskOverride` prop，任务态切换显示内容和颜色 | +20 行 | 低 |
| `src/components/StatusBubble/StatusBubble.css` | `.task-mode .bubble-content` 任务态样式 | +12 行 | 低 |
| `src/data/dialogues.js` | 新增事件对话 (4-6 组) + 协作对话 (8-10 组) | +80 行 | 低 |
| `src/data/characters.js` | `STATUS_ICONS` 新增 `'on-task'` 条目 | +2 行 | 低 |
| `src/App.jsx` | 从 `useTaskBoard` 接收事件 → 调用 charRef.setTaskOverride → 调用 triggerEventDialogue | +40 行 | 中 |

### 3.2 新增文件

| 文件 | 职责 | 行数估算 |
|------|------|---------|
| `src/hooks/useTaskExecution.js` | 任务执行状态机：receiving(1s) → executing(durationMs) → completing(1.5s) → done。管理进度百分比。驱动角色 override 生命周期。检测协作并触发对话。 | ~120 行 |
| `src/components/TaskProgress/TaskProgress.jsx` | 角色头顶进度条（48×6px，位于 StatusBubble 上方 `top: -48px`） | ~45 行 |
| `src/components/TaskProgress/TaskProgress.css` | 进度条样式 + 完成时向上淡出动画 | ~35 行 |
| `src/components/CelebrationParticles/CelebrationParticles.jsx` | 6 个星星方块飞散粒子效果 | ~40 行 |
| `src/components/CelebrationParticles/CelebrationParticles.css` | 粒子飞散 keyframes | ~20 行 |

### 3.3 工作量估算

| 阶段 | 内容 | 时间 |
|------|------|------|
| 1. useStatusCycle 扩展 | taskOverride 通道 + 优先级逻辑 | 0.5d |
| 2. useTaskExecution 状态机 | receiving → executing → completing 生命周期 + 进度计算 | 1d |
| 3. StatusBubble 任务态 | 条件渲染任务标题 + 样式差异化 | 0.5d |
| 4. 庆祝动画 + 粒子 | CSS keyframes + CelebrationParticles 组件 | 0.5d |
| 5. 事件对话系统 | triggerEventDialogue + 对话数据 | 0.5d |
| 6. 协作检测 + 对话 | 双角色任务检测 + 协作对话数据 | 0.5d |
| 7. TaskProgress 进度条 | 组件 + CSS + 集成 | 0.5d |
| 8. App.jsx 集成 + 联调 | 事件桥接 + 边界测试 | 1d |
| **合计** | | **5d** |

---

## 4. 数据结构变更建议

### 4.1 `tasks.js` 扩展

```javascript
// 现有字段保留，新增：
{
  id: 'T-05',
  title: '实现精灵动画组件',
  assignee: 'devon',
  column: 'todo',
  priority: 'high',
  triggerState: 'coding',
  detail: 'CharacterSprite 4 状态帧动画',
  estimate: '8h',

  // ★ 新增字段
  taskState: 'coding',              // 执行期间角色应表现的状态（驱动 CharacterSprite 动画）
                                    // 区别于 triggerState（触发自动移列的条件）
  durationMs: 15000,                // 任务视觉执行时长（默认 15s）
  phases: [                         // 可选：多阶段任务
    { name: 'thinking',  state: 'thinking', durationMs: 3000 },
    { name: 'coding',    state: 'coding',   durationMs: 9000 },
    { name: 'reviewing', state: 'reviewing', durationMs: 3000 },
  ],
}
```

**字段说明**：

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `taskState` | `string` | 与 `triggerState` 相同 | 角色执行任务时的视觉状态。例如 T-09 "响应式布局" 的 triggerState 可能为空，但 taskState 为 `'coding'` |
| `durationMs` | `number` | `15000` | 任务执行动画的总时长（决定进度条速度） |
| `phases` | `array \| undefined` | `undefined` | 可选的多阶段序列。如果提供，覆盖单一 `taskState`，角色依次经历多个动画阶段 |

### 4.2 `characters.js` 扩展

```javascript
// STATUS_ICONS 新增
'on-task':    { icon: '⚡', color: '#4CAF50' },   // 通用任务执行态
'_celebrate': { icon: '🎉', color: '#FFD700' },   // 内部态：庆祝
'_nod':       { icon: '👍', color: '#4CAF50' },   // 内部态：点头接受
```

### 4.3 `dialogues.js` 扩展

新增 trigger 字段：

```javascript
// 现有 trigger 结构保留，新增可选字段：
trigger: {
  // 现有（状态驱动）
  speaker: 'devon',
  speakerState: 'coding',
  target: 'quinn',
  targetState: 'testing',

  // ★ 新增（事件驱动，与状态驱动互斥）
  event: 'task-received' | 'task-completed' | 'collaboration',

  // ★ 新增（协作场景限定）
  context: 'collaboration',
}
```

### 4.4 运行时状态结构（useTaskExecution 内部）

```javascript
// 每个角色的任务执行状态
{
  characterId: 'devon',
  taskId: 'U-1710000000',
  taskTitle: '写排序函数',
  phase: 'receiving' | 'executing' | 'completing' | null,
  phaseIndex: 0,              // 多阶段任务的当前阶段索引
  currentState: 'coding',     // 当前阶段对应的角色状态
  progress: 0.0 ~ 1.0,        // 总进度
  startTime: 1710000000000,
  durationMs: 15000,
}
```

---

## 5. 风险与边界场景

### 5.1 冲突处理矩阵

| 场景 | 处理策略 |
|------|----------|
| 任务执行期间用户触发彩蛋（连击 Orion / 点击鸭子） | `taskOverride` 优先级高于 `override`。彩蛋被静默忽略，角色继续执行任务。理由：用户预期任务不会被意外中断。 |
| 任务执行期间 useDialogueSystem 尝试触发闲聊 | 在 `BLOCKED_STATES` 中新增检测：`if (charRef.taskOverride) return []`。任务执行期间不触发随机闲聊（但事件驱动的任务对话仍可触发）。 |
| 多个任务快速分配给同一角色 | `useTaskExecution` 维护 per-character 队列（最大深度 3）。当前任务未完成时，新任务进入等待队列。显示 "排队中…" 状态。 |
| 任务分配给正在执行另一任务的角色 | 不中断当前任务。新任务入队，角色完成当前任务后自动开始下一个。 |
| 用户在看板中手动完成正在执行的任务 | `useTaskExecution` 检测到 `task.column === 'done'` → 立即跳到 completing phase → 播放庆祝 → 清除 override。 |
| 角色正在执行任务时被点击 | InfoPanel 正常弹出，显示任务信息（当前任务标题 + 进度），而非普通的 `tasks[currentState]` 描述。 |

### 5.2 性能注意事项

| 关注点 | 措施 |
|--------|------|
| TaskProgress 进度条每秒更新 | 使用 CSS `transition: width 1s linear` 而非 JS 逐帧更新。只在每秒设置目标宽度百分比，GPU 合成层处理过渡。 |
| CelebrationParticles 6 个 DOM 节点 | 动画结束后（0.8s）移除 DOM。使用 `will-change: transform` 提升到 GPU 层。 |
| useTaskExecution 状态机轮询 | 不使用 setInterval。使用 `setTimeout` 链式调度，仅在有活跃任务时运行。无任务时完全静默。 |
| 角色状态收集轮询（现有 2s） | 不变。任务系统使用 push 模式（事件回调），不依赖此轮询。 |

### 5.3 向后兼容

| 约束 | 保证方式 |
|------|----------|
| 现有彩蛋不受影响 | `setTemporaryOverride` API 签名不变，仅新增平行的 `setTaskOverride` |
| 现有对话系统不受影响 | `findMatches` 中状态驱动匹配逻辑不变，仅新增 `event` 分支 |
| 无任务时角色行为不变 | `taskOverride === null` 时所有逻辑回退到原路径 |
| 现有 StatusBubble 渲染不变 | `taskOverride` prop 为可选，未传时（现有调用方式）行为完全一致 |
| 现有 CharacterSprite 动画不变 | `_celebrate`/`_nod` 是新增分支，不影响已有 state 的判断顺序 |

---

## 附录 A：useTaskExecution 状态机详细流程

```
assignTask(taskId, characterId)
       │
       ▼
  Phase: RECEIVING (1000ms)
  ├─ setTaskOverride({ state: '_nod', phase: 'receiving', taskTitle, ... })
  ├─ CharacterSprite → nodAnim (点头 0.8s)
  ├─ triggerEventDialogue('task-received', characterId, null)
  │   → DialogueBubble: "收到！马上开始 👍"
  ├─ StatusBubble: 📥 + 任务标题（浅绿背景）
  └─ TaskProgress: 渲染但 width=0%
       │
       ▼ (1000ms 后)
  Phase: EXECUTING (task.durationMs, 默认 15000ms)
  ├─ setTaskOverride({ state: taskState, phase: 'executing', ... })
  │   └─ 如有 phases[]，按子阶段序列切换 state
  ├─ CharacterSprite → 对应动画（typing/thinking-anim/breathing）
  ├─ StatusBubble: ⚡ + 任务标题
  ├─ TaskProgress: width 从 0% → 100% (CSS transition)
  └─ 每秒更新 progress = elapsed / durationMs
       │
       ▼ (durationMs 后)
  Phase: COMPLETING (1500ms)
  ├─ setTaskOverride({ state: '_celebrate', phase: 'completing', ... })
  ├─ CharacterSprite → celebrateAnim (弹跳 1.5s)
  ├─ CelebrationParticles 渲染 (6 颗星星飞散 0.8s)
  ├─ triggerEventDialogue('task-completed', characterId, null)
  │   → DialogueBubble: "搞定！✅"
  ├─ StatusBubble: ✅ + 任务标题
  ├─ TaskProgress: 填充色变 #2ECC71 绿 → 向上淡出消失
  └─ useTaskBoard.completeTask(taskId) → 看板卡片移到 done 列
       │
       ▼ (1500ms 后)
  Phase: null
  ├─ setTaskOverride(null)
  ├─ useStatusCycle 恢复正常时间线循环
  ├─ CelebrationParticles 移除
  └─ 如有排队任务 → 自动开始下一个
```

## 附录 B：z-index 影响分析

新增组件对现有 z-index 体系的影响：

```
z-index 体系（新增标 ★）：

  20-140  Character wrappers
  100     StatusBubble
  110     DialogueBubble
  ★ 115   CelebrationParticles（星星飞散，略高于对话气泡）
  ★ 120   TaskProgress（进度条，在 StatusBubble 上方视觉区域）
  200     LightingOverlay (pointer-events: none) / InfoPanel
  300     LightingOverlay 切换按钮
  500     TaskBoard / WhiteboardOverlay
```

TaskProgress 的 `z-index: 120` 和 CelebrationParticles 的 `z-index: 115` 都在 overlay(200) 之下，不影响全局交互层。
