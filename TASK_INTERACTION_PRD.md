# 角色任务执行可视化交互 — 功能需求文档

> 版本 v1.0 · PM Agent · 2026-03-16
>
> 依据：现有代码审查（useTaskBoard / useStatusCycle / useDialogueSystem /
> Character.jsx / StatusBubble / DialogueBubble / characters.js / tasks.js / dialogues.js）

---

## 一、用户场景分析

### 1.1 当前体验断层

用户通过任务看板（TaskBoard）向角色分配任务后，**办公室场景内没有任何可见反馈**。
任务在看板上从 todo 移到 doing，但角色精灵继续按原有 `useStatusCycle` 时间线
自动轮转，与被分配的任务毫无关联。用户无法感知到"这个角色正在做我给他的任务"。

### 1.2 用户期望

| 场景 | 用户心理 | 当前体验 | 期望体验 |
|------|----------|----------|----------|
| 在看板给 Devon 添加"写排序函数" | "Devon 会开始写代码吧？" | ❌ Devon 继续按原时间线轮转，毫无反应 | ✅ Devon 抬头看一下→点头→状态切换成 coding→气泡显示任务名 |
| 任务自动从 todo 移到 doing | "Devon 接上了这个任务吗？" | ⚠️ 看板卡片滑动，但角色无反应 | ✅ Devon 出现"收到"对话气泡 |
| 等待任务完成 | "他做到哪了？进度多少？" | ❌ 完全不知道，只能打开看板看列位 | ✅ 角色头顶有像素进度条，慢慢填满 |
| 任务标记完成 | "完成了！想看到开心的反馈" | ❌ 卡片静默移到 done 列 | ✅ 角色弹跳+撒花+对话"搞定！"→进度条变绿消失 |
| 给不匹配的角色派任务 | "Quinn 能写代码吗？" | ❌ 直接接受，无提示 | ✅ Quinn 摇头+"这活找 Devon 吧"→任务弹回 |

### 1.3 核心设计原则

1. **所见即所做**：角色的视觉状态必须反映当前正在执行的任务
2. **渐进叙事**：任务生命周期（接收→执行→完成）是一个有开头、过程、结局的微型故事
3. **不破坏自动循环**：无用户任务时，角色继续按原 `useStatusCycle` 时间线运转——用户任务是覆盖层，不是替代品
4. **像素风一致**：所有新增视觉元素（进度条/气泡/动画）遵循 4px 网格 + pixelated 渲染

---

## 二、交互流程设计

### 2.1 完整生命周期

```
                                         用户操作
                                            │
                                            ▼
┌─────────┐     ┌──────────┐     ┌──────────────────┐     ┌───────────┐
│ 任务创建 │ ──→ │ 任务分配  │ ──→ │    角色执行中     │ ──→ │  任务完成  │
│  (看板)  │     │ (角色反应)│     │ (状态+进度+对话) │     │ (庆祝反馈)│
└─────────┘     └──────────┘     └──────────────────┘     └───────────┘
     │               │                    │                      │
     ▼               ▼                    ▼                      ▼
 看板 UI 变化     角色动画序列         持续视觉反馈           完成动画序列
```

### 2.2 阶段详解

#### 阶段 0：任务创建（现有流程）

用户在 TaskBoard 中点击"添加任务"，填写标题、选择负责人。
`useTaskBoard.addTask()` 在 tasks 数组中追加新条目，column = `'todo'`。

**此阶段无需改动。**

#### 阶段 1：任务分配（0-2s）

当任务从 `todo` 移到 `doing`（无论自动 triggerState 还是手动拖拽/点击），
触发角色的**接收反应序列**：

```
时间轴:
0ms     角色暂停当前动画
        useStatusCycle override → 'receiving-task'
100ms   角色身体向上弹跳 4px（注意力唤起）
300ms   对话气泡："收到！👍" / "好的 📋" / "交给我 ✌️"（随机选一条）
500ms   StatusBubble 切换显示任务名（而非状态枚举）
1500ms  对话气泡淡出
2000ms  进入阶段 2
```

**关键数据流**：
```
useTaskBoard 检测 column 变化
  → 回调 onTaskAssigned(taskId, assigneeId)
    → Character 的 setTemporaryOverride('receiving-task', 2000)
    → 触发 TaskBubble 显示
    → 触发 TaskDialogue 播放
```

#### 阶段 2：执行中（变长，5-30s）

角色状态 override 为任务对应的执行状态（见角色-任务映射表），
头顶出现像素进度条，从 0% 到 100% 匀速填充。

**角色-任务状态映射**：

| 任务关键词 | Devon 状态 | Quinn 状态 | Parker 状态 | Orion 状态 |
|------------|-----------|-----------|------------|-----------|
| 写/实现/开发/函数 | `coding` | — | — | — |
| 修复/debug/bug | `debugging` | — | — | — |
| 测试/验证/回归 | — | `testing` | — | — |
| 审查/review | — | `reviewing` | — | `reviewing` |
| 文档/需求/计划 | — | — | `planning` | — |
| 会议/安排/协调 | — | — | `meeting` | `delegating` |
| 部署/上线/发布 | — | — | — | `reviewing` |

当匹配不到关键词时，使用角色默认执行状态（Devon→coding / Quinn→testing / Parker→planning / Orion→thinking）。

**执行期间视觉层级（从上到下）**：
```
[进度条]       ← 新增，top: -52px，在 StatusBubble 之上
[StatusBubble] ← 现有，top: -36px，内容改为显示任务名
[角色精灵]     ← 现有，播放对应状态动画（coding → typing 手部动画）
[对话气泡]     ← 现有机制，执行中途偶尔触发（见阶段 2.5）
```

**执行时长计算**：
```javascript
// 基于任务 estimate 字段；用户自定义任务无 estimate 时，默认 15s
function getExecutionDuration(task) {
  if (!task.estimate) return 15000;
  const hours = parseFloat(task.estimate);
  // 映射: 1h→5s, 2h→8s, 4h→12s, 8h→20s, 不超过 30s
  return Math.min(30000, Math.max(5000, hours * 3000));
}
```

#### 阶段 2.5：执行中的随机事件（可选触发）

执行期间（进度 30%-70% 之间）有概率触发角色的"自言自语"或"求助对话"，
让执行过程不是一个静默的进度条填充。

| 事件 | 概率 | 触发角色 | 内容示例 |
|------|------|----------|----------|
| 自言自语 | 30% | 执行者 | Devon: "这段逻辑有点绕…" / Quinn: "边界条件好多…" |
| 向 Orion 求助 | 15% | 执行者→Orion | Devon: "这块架构你看看？" Orion: "我来 review 一下" |
| Orion 巡查 | 10% | Orion→执行者 | Orion: "进度怎么样？" Devon: "快了 差个收尾" |
| 喝咖啡 | 10% | 执行者 | 短暂切换到 idle 2s → 对话"补充能量 ☕" → 恢复执行 |

#### 阶段 3：任务完成（2s）

任务进度到 100% 或用户在看板点击"完成"时触发。

```
时间轴:
0ms     进度条变绿 (#2ECC71)
200ms   角色身体弹跳 8px（比接收时更大，庆祝感）
300ms   头顶冒出 3 颗星星粒子（4px 方块，金色 #FFD700，上飘消散）
400ms   对话气泡："搞定！✅" / "完成！🎉" / "终于写完了 😮‍💨"
500ms   进度条向上飘移 + 淡出（200ms）
1000ms  StatusBubble 恢复为状态枚举显示
1500ms  对话气泡淡出
2000ms  解除 override，角色恢复正常 useStatusCycle 轮转
        useTaskBoard.completeTask(taskId)
        看板卡片滑到 done 列
```

#### 阶段 X：任务拒绝（角色不适配时）

当用户把编码任务分配给 Quinn，或把测试任务分配给 Parker 时触发。

```
时间轴:
0ms     角色暂停当前动画
100ms   摇头动画（translateX ±4px，3 次，0.6s）
300ms   对话气泡："这活不太对口…找 {推荐角色} 吧？"
1000ms  对话淡出
1200ms  任务在看板中弹回 todo 列 + 推荐角色头像闪烁
1500ms  角色恢复正常轮转
```

---

## 三、具体交互形式清单

### 交互 1：任务名 StatusBubble（替换状态气泡内容）

> 角色头顶状态气泡从显示 `coding` 变为显示任务名。

**详细规格**：

| 属性 | 正常状态气泡 | 任务模式气泡 |
|------|-------------|-------------|
| 内容 | 状态枚举（如 `coding`） | 任务标题（如 `写排序函数`） |
| 图标 | STATUS_ICONS 映射 emoji | 🔨（统一执行中图标） |
| 文字颜色 | 按状态对应色 | 角色主色（`character.color`） |
| 背景 | 白色 `var(--bubble-bg)` | 微淡色 `rgba(角色色, 0.1)` |
| 边框 | `2px solid #333` | `2px solid {角色色}` |
| 最大宽度 | 无限制（状态枚举短） | **120px**（任务名可能较长，需截断 + `...`） |

**实现接入点**：修改 `StatusBubble.jsx`，新增 `taskName` prop。当 `taskName` 非空时，
气泡渲染任务名而非状态枚举。

```jsx
// StatusBubble.jsx — 新增 prop
export function StatusBubble({ state, taskName }) {
  const isTaskMode = !!taskName;
  // isTaskMode 时: 图标=🔨, 文字=taskName, 样式切换
}
```

**工作量**：**S** — 1-2 天

---

### 交互 2：角色头顶像素进度条

> 执行中任务在角色头顶显示一个 48×6px 的像素进度条。

**详细规格**：

```
              ██████████░░░░░░░░  67%
              ← 48px (12 像素块) →
                                        ← 位于 StatusBubble 上方
```

| 属性 | 值 |
|------|-----|
| 位置 | `position: absolute; top: -52px`（StatusBubble 在 -36px） |
| 尺寸 | 48×6px（12×1.5 像素块） |
| 背景 | `#2A2A4E`（深蓝灰） |
| 填充色 | 角色主色（`character.color`），从左向右增长 |
| 完成色 | `#2ECC71`（绿色），进度 100% 时切换 |
| 边框 | `1px solid #444` |
| 动画 | `transition: width 1s linear`（匀速填充） |
| 完成后 | 向上飘移 12px + opacity 淡出（300ms），然后移除 DOM |
| z-index | 120（高于 StatusBubble 100，低于 DialogueBubble 110） |

**新增组件**：`src/components/TaskProgress/TaskProgress.jsx + .css`

```jsx
export function TaskProgress({ percent, color, isComplete }) {
  return (
    <div className={`task-progress ${isComplete ? 'task-progress-done' : ''}`}>
      <div
        className="task-progress-fill"
        style={{ width: `${percent}%`, background: isComplete ? '#2ECC71' : color }}
      />
    </div>
  );
}
```

**接入点**：在 `Character.jsx` 的 `character-wrapper` 内，`StatusBubble` 之上渲染。

**工作量**：**S** — 1 天

---

### 交互 3：接收/完成任务的动画序列

> 角色在接收任务时抬头点头，完成时弹跳+撒星星。

**接收动画（receiving-task）**：

```css
/* Character.css — 新增 */
.receiving-task-anim {
  animation: taskReceive 0.6s ease-out;
}

@keyframes taskReceive {
  0%   { transform: translateY(0); }
  30%  { transform: translateY(-4px); }        /* 抬头注意 */
  50%  { transform: translateY(-4px) scale(1.02); } /* 微微放大（点头感） */
  70%  { transform: translateY(0); }
  100% { transform: translateY(0); }
}
```

**完成动画（task-complete）**：

```css
.task-complete-anim {
  animation: taskComplete 0.8s ease-out;
}

@keyframes taskComplete {
  0%   { transform: translateY(0); }
  25%  { transform: translateY(-8px); }        /* 大弹跳 */
  50%  { transform: translateY(-4px) scale(1.05); }
  75%  { transform: translateY(-2px); }
  100% { transform: translateY(0); }
}
```

**星星粒子（完成时）**：

```jsx
// src/components/TaskProgress/CelebrationStars.jsx
// 3 颗 4×4px 金色方块，从角色头顶向上+左右散开，1s 后消失
// 使用 CSS @keyframes + 3 个 animation-delay 错开
```

```css
.celebration-star {
  position: absolute;
  width: 4px;
  height: 4px;
  background: #FFD700;
  pointer-events: none;
  animation: starBurst 0.8s ease-out forwards;
}

.celebration-star:nth-child(1) { animation-delay: 0ms; }
.celebration-star:nth-child(2) { animation-delay: 100ms; }
.celebration-star:nth-child(3) { animation-delay: 200ms; }

@keyframes starBurst {
  0%   { transform: translate(0, 0); opacity: 1; }
  100% { transform: translate(var(--dx), -20px); opacity: 0; }
  /* --dx: 第1颗 -12px, 第2颗 0, 第3颗 12px */
}
```

**实现**：在 `CharacterSprite.jsx` 中，将 `receiving-task` 和 `task-complete` 加入
`bodyClass` 的条件判断。通过 `state` prop 传入（由 `useStatusCycle` override 驱动）。

**工作量**：**M** — 2-3 天（含接收、完成、摇头拒绝三套动画 + 星星粒子）

---

### 交互 4：任务相关的对话气泡

> 任务生命周期各阶段触发特定对话，使用现有 DialogueBubble 系统。

**对话类型**：

| 阶段 | 说话者 | 内容池（随机选一） |
|------|--------|-------------------|
| 接收时 | 被分配角色 | "收到！👍" / "好的 📋" / "交给我 ✌️" / "马上开始" |
| 执行中自言自语 | 执行角色 | Devon: "这段逻辑有点绕…" / "让我想想…" / Quinn: "跑一下边界条件" / Parker: "先列个大纲" |
| 执行中被询问 | Orion→执行者 | Orion: "进度怎么样？" / 执行者: "快了，差个收尾" / "遇到点问题，想一下" |
| 完成时 | 完成角色 | "搞定！✅" / "终于写完了 😮‍💨" / "完成！🎉" / "交付！请验收" |
| 拒绝时 | 被分配角色 | "这活不太对口…找 {推荐角色} 吧？" / "我不太擅长这个 😅" |

**实现方式**：在 `dialogues.js` 中新增 `TASK_DIALOGUES` 数据集，独立于现有的
状态触发对话。`useTaskBoard` 在状态变化时通过回调触发对话播放。

```javascript
// src/data/taskDialogues.js
export const TASK_DIALOGUES = {
  receive: [
    { text: '收到！👍' },
    { text: '好的 📋' },
    { text: '交给我 ✌️' },
    { text: '马上开始' },
  ],
  midProgress: {
    devon:  [{ text: '这段逻辑有点绕…' }, { text: '让我想想…' }, { text: '差不多了' }],
    quinn:  [{ text: '跑一下边界条件' }, { text: '还有几个 case…' }, { text: '日志有点奇怪' }],
    parker: [{ text: '先列个大纲' }, { text: '跟需求对一下' }, { text: '文档快成型了' }],
    orion:  [{ text: '梳理一下思路' }, { text: '需要协调一下' }, { text: '快搞定了' }],
  },
  complete: [
    { text: '搞定！✅' },
    { text: '终于写完了 😮‍💨' },
    { text: '完成！🎉' },
    { text: '交付！请验收' },
  ],
  reject: {
    devon:  '这活不太对口…找 Devon 吧？',
    quinn:  '这活不太对口…找 Quinn 吧？',
    parker: '这活不太对口…找 Parker 吧？',
    orion:  '这活不太对口…找 Orion 吧？',
  },
};
```

**与现有对话系统的关系**：任务对话**优先级高于**状态对话。当任务对话正在播放时，
`useDialogueSystem` 的定时触发跳过（通过检查 `activeTaskDialogue !== null`）。

**工作量**：**M** — 2-3 天

---

### 交互 5：任务拒绝的摇头动画 + 推荐

> 不适配的任务分配触发角色摇头 + 对话推荐正确角色。

**角色-任务适配规则**：

```javascript
// src/data/taskRoles.js
export const ROLE_CAPABILITIES = {
  devon:  ['写', '实现', '开发', '函数', '修复', 'debug', 'bug', '组件', '重构', '代码'],
  quinn:  ['测试', '验证', '回归', 'review', '审查', 'QA', '检查', '验收'],
  parker: ['文档', '需求', '计划', 'PRD', '设计', '规划', '安排', '会议', '协调'],
  orion:  ['部署', '上线', '发布', '审批', '分配', '协调', '决策', '战略'],
};

export function findBestAssignee(taskTitle) {
  for (const [charId, keywords] of Object.entries(ROLE_CAPABILITIES)) {
    if (keywords.some(kw => taskTitle.includes(kw))) return charId;
  }
  return 'orion'; // 默认 Orion（统筹者）
}

export function isTaskCompatible(taskTitle, assigneeId) {
  const best = findBestAssignee(taskTitle);
  // 宽松匹配：Orion 可以接受任何任务
  if (assigneeId === 'orion') return true;
  return best === assigneeId;
}
```

**摇头动画**：

```css
.rejecting-task-anim {
  animation: taskReject 0.6s ease-in-out;
}

@keyframes taskReject {
  0%, 100% { transform: translateX(0); }
  20%      { transform: translateX(-4px); }
  40%      { transform: translateX(4px); }
  60%      { transform: translateX(-4px); }
  80%      { transform: translateX(4px); }
}
```

**推荐角色高亮**：拒绝后，推荐角色的 `character-wrapper` 添加 3s 的脉冲发光效果：

```css
.character-recommended {
  animation: recommendPulse 0.8s ease-in-out 3;
}

@keyframes recommendPulse {
  0%, 100% { filter: brightness(1); }
  50%      { filter: brightness(1.3) drop-shadow(0 0 8px rgba(255, 215, 0, 0.6)); }
}
```

**工作量**：**S** — 1-2 天

---

### 交互 6：看板卡片的联动状态指示

> 看板中正在执行的任务卡片显示实时进度和角色微缩状态。

**详细规格**：

当任务处于 `doing` 列且角色正在执行时：
- 卡片左侧色条脉冲闪烁（`animation: pulse 2s infinite`）
- 卡片右下角显示微型进度百分比（`67%`，6px 字体）
- 卡片 hover 时 tooltip 显示"Devon 正在执行…"

当任务完成移到 `done` 列时：
- 卡片滑入时有绿色闪光效果（`box-shadow: 0 0 8px #2ECC71` 1s 后消退）

**工作量**：**S** — 1 天

---

### 交互 7：多任务队列可视化

> 角色同时被分配多个任务时，按队列依次执行，第 2+ 任务在"等待"状态。

**规则**：
- 每个角色最多排队 3 个任务
- 当前任务头顶显示进度条，排队任务在 StatusBubble 旁显示小圆点计数（`+2`）
- 用户可在看板中调整队列顺序（拖拽卡片上下排序）
- 超过 3 个时，提示"太忙了！请等当前任务完成"

```
              ████████░░░░ 67%
              🔨 写排序函数        +2 ← 还有 2 个任务排队
                                  ^
                          小圆点角标，角色主色背景
```

**工作量**：**M** — 2-3 天

---

## 四、优先级排序与实现阶段

### 优先级总览

| 优先级 | 交互 | 理由 |
|--------|------|------|
| **P0** | 交互 2 — 头顶进度条 | 最核心的可视化反馈，无此则"执行中"状态不可见 |
| **P0** | 交互 1 — 任务名 StatusBubble | 将"角色在做什么"从抽象状态枚举变为具体任务名 |
| **P0** | 交互 3 — 接收/完成动画 | 任务生命周期的"开头"和"结局"——完整故事的最低要求 |
| **P1** | 交互 4 — 任务对话 | 增加叙事层次，但即使没有对话，进度条+动画已能完成基本故事 |
| **P1** | 交互 5 — 拒绝摇头 + 推荐 | 重要的边界体验，但仅在不适配分配时触发 |
| **P1** | 交互 6 — 看板联动 | 看板内的进度反馈是锦上添花（用户已经可以看角色头顶进度） |
| **P2** | 交互 7 — 多任务队列 | 高级功能，需要队列管理 UI，复杂度高 |

### 实现阶段

#### Phase 1 — 最小可视化闭环（~5 天）

> 交互 1 + 2 + 3：用户分配任务后能看到"角色接收→头顶显示任务名+进度条→完成弹跳"的完整流程。

| 任务 | 工作量 | 产出 |
|------|--------|------|
| `TaskProgress` 组件（进度条 + 星星粒子） | S 1d | TaskProgress.jsx / .css / CelebrationStars.jsx |
| `StatusBubble` 任务名模式 | S 1d | StatusBubble.jsx 修改 |
| 接收/完成/拒绝 3 套 CSS 动画 | S 1d | Character.css 新增 keyframes |
| `useTaskExecution` Hook（任务执行调度器） | M 2d | useTaskExecution.js — 管理执行生命周期 |

**useTaskExecution** 是本功能的核心 Hook：

```javascript
// src/hooks/useTaskExecution.js
export function useTaskExecution({ tasks, characterStates, onComplete }) {
  // 追踪每个角色的活跃任务
  const [activeExecutions, setActiveExecutions] = useState({});
  // activeExecutions = { devon: { taskId, percent, phase, startedAt } }

  // 当 task 移到 doing 且角色无活跃任务时，启动执行
  // 返回: { getExecution(charId), startExecution(taskId), cancelExecution(taskId) }
}
```

**Phase 1 验收标准**：
- [ ] 任务从 todo→doing 时角色播放接收动画 + 气泡"收到！👍"
- [ ] 执行中角色 StatusBubble 显示任务名（截断 + ...）
- [ ] 角色头顶进度条从 0→100% 匀速填充
- [ ] 进度到 100% 时角色弹跳 + 星星 + 进度条变绿消失
- [ ] 完成后看板卡片自动移到 done 列
- [ ] 执行期间角色精灵播放对应状态动画（coding→typing 等）
- [ ] 无任务时角色正常按 useStatusCycle 轮转（不受影响）

---

#### Phase 2 — 叙事丰富化（~5 天）

> 交互 4 + 5 + 6：添加对话层、拒绝体验和看板联动。

| 任务 | 工作量 | 产出 |
|------|--------|------|
| 任务对话数据库 + 播放逻辑 | M 2d | taskDialogues.js / 修改 useTaskExecution |
| 拒绝动画 + 推荐角色高亮 + 适配规则 | S 1-2d | taskRoles.js / Character.css 新增 |
| 看板卡片进度联动 | S 1d | TaskCard.jsx 修改 |
| 联调 + 对话与状态对话互斥测试 | — 1d | |

**Phase 2 验收标准**：
- [ ] 执行进度 30-70% 时偶尔出现角色自言自语对话
- [ ] 完成时出现"搞定！"类对话
- [ ] 给 Quinn 派"写代码"任务时 Quinn 摇头 + 推荐 Devon + Devon 脉冲发光
- [ ] 看板 doing 列卡片显示实时进度百分比
- [ ] 任务对话播放期间不触发常规状态对话

---

#### Phase 3 — 高级交互（~4 天）

> 交互 7 + 后续增强

| 任务 | 工作量 | 产出 |
|------|--------|------|
| 多任务队列管理 | M 2d | useTaskExecution 扩展 |
| 队列 UI（排队圆点 + 上限提示） | S 1d | Character.jsx / StatusBubble 修改 |
| 执行中随机事件系统（喝咖啡/求助） | S 1d | useTaskExecution 扩展 |

**Phase 3 验收标准**：
- [ ] 同一角色可排队 3 个任务，依次执行
- [ ] 排队数量显示在 StatusBubble 旁（`+2` 角标）
- [ ] 超出 3 个时弹出提示
- [ ] 执行中偶尔触发喝咖啡/求助事件

---

## 五、新增数据流总览

```
                    用户在看板添加/分配任务
                              │
                              ▼
                    useTaskBoard.addTask / moveTask
                              │
                    ┌─────────┴──────────┐
                    ▼                    ▼
          isTaskCompatible?         tasks 状态更新
              │                         │
       ┌──────┴──────┐                  │
       ▼             ▼                  ▼
    不适配          适配          useTaskExecution
  (拒绝流程)     (接收流程)      检测 doing 列新增
       │             │                  │
       ▼             ▼                  ▼
  摇头动画        接收动画       启动执行计时
  推荐对话        接收对话       override 角色状态
  任务弹回        StatusBubble   进度条 0→100%
                  显示任务名     中途随机事件
                                        │
                                        ▼
                                   进度 100%
                                        │
                                        ▼
                                   完成动画序列
                                   completeTask()
                                   恢复正常轮转
```

---

## 六、对现有系统的影响评估

| 现有模块 | 影响 | 改动量 |
|----------|------|--------|
| `useStatusCycle` | 无修改，通过 `setTemporaryOverride` 接入 | 零 |
| `useTaskBoard` | 新增 `onTaskAssigned` / `onTaskCompleted` 回调 | 小 |
| `useDialogueSystem` | 新增"任务对话优先"互斥检查 | 小 |
| `Character.jsx` | 新增 `TaskProgress` 渲染 + 执行相关 props | 中 |
| `CharacterSprite.jsx` | 新增 `receiving-task` / `task-complete` / `rejecting-task` bodyClass 分支 | 小 |
| `StatusBubble.jsx` | 新增 `taskName` prop + 任务模式渲染逻辑 | 中 |
| `DialogueBubble.jsx` | 无修改，复用现有组件 | 零 |
| `Character.css` | 新增 3 套 keyframes 动画 | 小 |
| `characters.js` | `STATUS_ICONS` 新增 `receiving-task` / `task-complete` / `rejecting-task` | 小 |
| `App.jsx` | 调用 `useTaskExecution`，传递执行数据给角色 | 中 |

**不受影响的系统**：Clock / LightingOverlay / CodeRain / Floor / 全部 Furniture / WhiteboardOverlay / useEasterEggs / useDayNightCycle

---

## 七、新增文件清单

```
src/hooks/useTaskExecution.js          ← 核心：任务执行生命周期调度
src/data/taskDialogues.js              ← 任务各阶段对话内容池
src/data/taskRoles.js                  ← 角色-任务适配规则 + 推荐逻辑
src/components/TaskProgress/
  TaskProgress.jsx                     ← 头顶进度条
  TaskProgress.css
  CelebrationStars.jsx                 ← 完成时星星粒子
```

**总新增估算**：~400-500 行新代码 + ~100 行现有文件修改

---

## 八、总工作量与排期

| Phase | 内容 | 工作量 | 累计 |
|-------|------|--------|------|
| Phase 1 | 进度条 + 任务名气泡 + 动画 + 执行 Hook | ~5d | 1 周 |
| Phase 2 | 对话 + 拒绝 + 看板联动 | ~5d | 2 周 |
| Phase 3 | 多任务队列 + 随机事件 | ~4d | 2.5 周 |
| **合计** | | **~14d** | **约 3 周单人** |

---

*让每一个任务分配都有开头，每一次完成都有掌声。* 🎬✨
