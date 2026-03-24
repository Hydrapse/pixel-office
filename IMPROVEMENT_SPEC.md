# Pixel Office — 三项改进详细规格

> 版本 v1.0 · PM Agent · 2026-03-16
>
> 基于源码审查：TaskBoard.jsx / Character.jsx / CharacterSprite.jsx /
> useTaskExecution.js / useStatusCycle.js / App.jsx / characters.js / Office.jsx

---

## 目录

1. [改进 1：任务输入表单优化](#改进-1任务输入表单优化)
2. [改进 2：多 Agent 委派说明](#改进-2多-agent-委派说明)
3. [改进 3：角色走动动画](#改进-3角色走动动画)

---

## 改进 1：任务输入表单优化

### 1.1 问题分析

当前 `NewTaskForm` 是内联在 **todo 列底部**的微型表单，存在以下 UI 问题：

| 问题 | 当前值 | 影响 |
|------|--------|------|
| **表单宽度极窄** | 继承 todo 列宽度，约 **140px**（480px 总宽 ÷ 3 列 - 间距 - padding） | 输入框只能显示约 12 个中文字符，标题截断严重 |
| **字体过小** | `font-size: 6px`（ntf-input）/ `5px`（ntf-label） | Press Start 2P 在 5-6px 时几乎不可辨读 |
| **输入框高度不足** | `padding: 4px 6px`，总高约 **18px** | 触控设备上极难点击；桌面端也感觉拥挤 |
| **标签和输入挤在一起** | `gap: 4px` 全局间距 | 标签、输入框、下拉框视觉层级不清 |
| **描述框仅 2 行** | `rows={2}`，约 **28px** 高 | 打字时几乎看不到内容 |
| **按钮太小** | `padding: 4px 6px`, `font-size: 5px` | 点击目标仅约 18×40px，不符合 44px 最小触控建议 |
| **没有视觉分隔** | 4 个表单字段连续排列 | 用户分不清"标题"和"指派给"的界限 |
| **表单在列内滚动** | todo 列内 overflow 时表单可能被推出视口 | 任务多时用户需滚动到底部才能添加 |

**关键度量**（当前 vs 理想）：
```
当前表单总高度:   ~180px（4 字段 + 按钮，全部压缩在 140px 宽的列内）
当前输入触控面积: ~18×130px（远低于 44px 最小标准）
当前可读性:       5-6px Press Start 2P ≈ 几乎不可读
```

### 1.2 方案设计：弹出式模态表单

**核心变更**：将 `NewTaskForm` 从内联组件改为 **模态弹出层**，覆盖在看板之上，
与现有 `TaskDetail` 弹窗使用相同的遮罩层模式（`task-detail-backdrop`）。

**为什么选模态而非就地放大**：
- todo 列宽度仅 ~140px，即使撑满也不够
- 模态可居中显示，给予足够的输入空间
- 与 `TaskDetail` 弹窗体验一致（用户已习惯看板内弹窗）
- ESC 关闭的快捷键逻辑已在 `TaskBoard` 中实现

### 1.3 具体参数

#### 布局结构

```
┌────────────────────────────────────┐
│  ✚ 新建任务                    ✕  │  ← 表单标题栏
├────────────────────────────────────┤
│                                    │
│  标题 *                            │
│  ┌────────────────────────────┐    │
│  │ 任务名称…                   │    │  ← 输入框 width: 100%, height: 32px
│  └────────────────────────────┘    │
│                                    │
│  指派给              优先级        │  ← 两列并排
│  ┌──────────┐       ┌────────┐    │
│  │ 🟣 Orion ▼│       │ 🟡 中 ▼│    │  ← 下拉框 height: 32px
│  └──────────┘       └────────┘    │
│                                    │
│  描述                              │
│  ┌────────────────────────────┐    │
│  │ 可选…                       │    │  ← textarea rows=3, height: 60px
│  │                             │    │
│  └────────────────────────────┘    │
│                                    │
│  ┌────────────┐  ┌──────────┐     │
│  │  ✚ 提交    │  │  ✕ 取消  │     │  ← 按钮 height: 36px
│  └────────────┘  └──────────┘     │
│                                    │
└────────────────────────────────────┘
```

#### CSS 数值规格

| 元素 | 当前 | 改进后 | 说明 |
|------|------|--------|------|
| **表单容器** | `padding: 6px`, 宽 ~140px | `width: 280px`, `padding: 16px` | 两倍宽度 + 充裕内边距 |
| **表单最大宽度** | 无 | `max-width: 90%`（移动端安全） | |
| **标题栏** | 无 | `font-size: 8px`, `padding-bottom: 8px`, `border-bottom: 2px solid #555` | 与 TaskDetail 一致 |
| **标签 `.ntf-label`** | `font-size: 5px` | `font-size: 7px`, `margin-bottom: 4px`, `margin-top: 10px` | 可读性大幅提升 |
| **输入框 `.ntf-input`** | `padding: 4px 6px`, `font-size: 6px` | `padding: 8px 10px`, `font-size: 7px`, `height: 32px` | 触控友好 |
| **下拉框 `.ntf-select`** | `padding: 4px 6px`, `font-size: 6px` | `padding: 6px 10px`, `font-size: 7px`, `height: 32px` | |
| **描述框 `.ntf-textarea`** | `rows={2}`, `font-size: 6px` | `rows={3}`, `font-size: 7px`, `min-height: 60px` | |
| **按钮 `.ntf-btn`** | `padding: 4px 6px`, `font-size: 5px` | `padding: 8px 12px`, `font-size: 7px`, `min-height: 36px` | 满足 44px 触控建议 |
| **字段间距** | `gap: 4px` | 标签上方 `margin-top: 10px` | 视觉分组更清晰 |
| **指派+优先级** | 垂直堆叠 | `display: flex; gap: 12px;` 水平并排 | 节省纵向空间 |

#### 颜色和视觉

| 元素 | 值 |
|------|-----|
| 模态背景 | `rgba(0, 0, 0, 0.5)`（复用 task-detail-backdrop） |
| 表单背景 | `#1E1E3A`（复用 task-detail） |
| 表单边框 | `2px solid #555` |
| 标题文字色 | `#FFD700`（var(--accent)） |
| 输入框 focus | `border-color: #FFD700` + `box-shadow: 0 0 0 1px rgba(255,215,0,0.15)` |
| 提交按钮 hover | `background: rgba(255, 215, 0, 0.15)` |
| clip-path | 复用全局 4px 像素角 |
| 动画 | `animation: tbPop 0.2s ease-out`（复用看板弹出动画） |

#### JSX 结构变更

```jsx
// TaskBoard.jsx — NewTaskForm 改为模态渲染
{isTodo && (
  <button className="new-task-btn" onClick={() => setShowNewForm(true)}>
    + 新任务
  </button>
)}

// ...在 taskboard-popup 的末尾（与 TaskDetail 同级）
{showNewForm && (
  <NewTaskForm
    onSubmit={handleAddTask}
    onCancel={() => setShowNewForm(false)}
  />
)}
```

```jsx
// NewTaskForm — 改为模态
function NewTaskForm({ onSubmit, onCancel }) {
  // ... state 不变
  return (
    <div className="ntf-backdrop" onClick={onCancel}>
      <form className="ntf-modal" onClick={e => e.stopPropagation()} onSubmit={handleSubmit}>
        {/* 标题栏 */}
        <div className="ntf-header">
          <span className="ntf-title">✚ 新建任务</span>
          <button type="button" className="ntf-close" onClick={onCancel}>✕</button>
        </div>
        {/* 字段 ... */}
        {/* 指派 + 优先级并排 */}
        <div className="ntf-row-2col">
          <div className="ntf-field">
            <label>指派给</label>
            <select ...>{/* 不变 */}</select>
          </div>
          <div className="ntf-field">
            <label>优先级</label>
            <select ...>{/* 不变 */}</select>
          </div>
        </div>
        {/* ... */}
      </form>
    </div>
  );
}
```

### 1.4 附加改进：角色头像选择器

当前指派下拉框只显示 emoji + 名字，看不出角色专长。
改为**角色卡片选择器**，4 个角色并排显示：

```
指派给
┌───────┐ ┌───────┐ ┌───────┐ ┌───────┐
│  🟣   │ │  🔵   │ │  🟢   │ │  🟠   │
│ Orion │ │Parker │ │ Devon │ │ Quinn │
│ 统筹  │ │ 规划  │ │ 开发  │ │ 测试  │
└───────┘ └───────┘ └───────┘ └───────┘
   ↑ 选中态: border: 2px solid 角色色, background: rgba(角色色, 0.12)
```

每张卡片 56×52px，`font-size: 5px`（角色名）/ `5px`（角色职能）。
选中态使用角色主色边框 + 微淡背景。

### 1.5 实现优先级

| 子项 | 优先级 | 工作量 |
|------|--------|--------|
| NewTaskForm 改为模态 + 尺寸放大 | **P0** | **S** 1d |
| 指派+优先级并排布局 | **P0** | 含在上条 |
| 角色卡片选择器替换下拉框 | **P1** | **S** 0.5d |
| 输入框 focus 发光效果 | **P2** | 含在 P0 |

---

## 改进 2：多 Agent 委派说明

### 2.1 问题分析

当前看板 UI **完全没有告知用户**以下关键信息：
- 可以给不同角色分配不同任务（用户可能以为只能分配给一个人）
- 多个角色会**同时执行**（`useTaskExecution` 是按角色独立的状态机）
- 每个角色有不同专长（Devon 写代码、Quinn 测试…）

用户新建任务时，指派下拉框只有 4 个名字，没有任何提示告诉用户"你可以同时给 Devon 和 Quinn 各派一个任务"。

### 2.2 方案设计：三层引导

#### 第一层：看板头部常驻提示条

在 `taskboard-header` 下方添加一行半透明提示文字，始终可见。

**文案**：

```
💡 给不同角色分配任务，他们会同时开工哦！
```

备选（更短）：

```
💡 4 位 Agent 可以同时接活，试试一起派任务！
```

**CSS 规格**：

```css
.taskboard-tip {
  font-family: 'Press Start 2P', monospace;
  font-size: 5px;
  color: #888;
  text-align: center;
  padding: 4px 8px 6px;
  line-height: 1.6;
  border-bottom: 1px solid #333;
  background: rgba(255, 215, 0, 0.03);
}
```

**首次提示闪烁**：看板首次打开时提示文字闪烁 3 次吸引注意：

```css
.taskboard-tip-highlight {
  animation: tipPulse 0.6s ease-in-out 3;
}

@keyframes tipPulse {
  0%, 100% { color: #888; }
  50% { color: #FFD700; }
}
```

通过 `localStorage` 记录是否首次打开，只闪烁一次（`pixelOffice_tipShown`）。

#### 第二层：新建任务表单内的指派提示

在角色选择器旁显示选中角色的专长说明和当前状态。

**文案设计**（4 角色各一条）：

| 角色 | 提示文案 |
|------|----------|
| Orion | 🟣 **Orion — 统筹官** · 擅长审批、部署、协调全局 |
| Parker | 🔵 **Parker — 规划师** · 擅长文档、需求、计划排期 |
| Devon | 🟢 **Devon — 码农** · 擅长写代码、修 bug、重构 |
| Quinn | 🟠 **Quinn — 测试员** · 擅长测试、审查、捉虫 |

**附加提示**（在角色选择器下方）：

```
⚡ 你已经给 Devon 派了 1 个任务。可以同时给 Quinn 也派一个！
```

此提示仅在已有其他角色正在执行任务时显示。需要 `executionStates` 传入 TaskBoard。

**CSS**：
```css
.ntf-char-hint {
  font-size: 5px;
  color: #aaa;
  line-height: 1.6;
  margin-top: 2px;
}

.ntf-parallel-hint {
  font-size: 5px;
  color: #FFD700;
  margin-top: 6px;
  padding: 4px 6px;
  background: rgba(255, 215, 0, 0.06);
  border: 1px dashed rgba(255, 215, 0, 0.3);
}
```

#### 第三层：角色状态空闲指示器

在看板的三列上方（或进度条旁边）显示 4 个角色的迷你状态头像：

```
                Agent 状态
    🟣 空闲  🔵 规划中  🟢 编码中  🟠 空闲
                         ↑ 正在执行任务时显示角色色 + 当前任务名
                                    ↑ 空闲的角色用灰色调 + "可派任务"暗示
```

**CSS 规格**：

```css
.taskboard-agents {
  display: flex;
  justify-content: center;
  gap: 8px;
  padding: 6px 0;
  margin-bottom: 6px;
}

.agent-status-chip {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  font-size: 5px;
  border: 1px solid #444;
  background: rgba(255, 255, 255, 0.03);
  clip-path: polygon(2px 0%, calc(100%-2px) 0%, 100% 2px, 100% calc(100%-2px), calc(100%-2px) 100%, 2px 100%, 0% calc(100%-2px), 0% 2px);
}

.agent-status-chip.idle {
  color: #888;
  border-style: dashed;
}

.agent-status-chip.busy {
  color: var(--agent-color);
  border-color: var(--agent-color);
}
```

空闲角色的卡片点击后直接打开新建任务表单并预选该角色。

### 2.3 完整文案汇总

| 位置 | 文案 | 触发条件 |
|------|------|----------|
| 看板头部提示 | `💡 给不同角色分配任务，他们会同时开工哦！` | 始终显示（首次闪烁） |
| 新建表单 - Orion | `🟣 统筹官 · 擅长审批、部署、协调全局` | 选中 Orion 时 |
| 新建表单 - Parker | `🔵 规划师 · 擅长文档、需求、计划排期` | 选中 Parker 时 |
| 新建表单 - Devon | `🟢 码农 · 擅长写代码、修 bug、重构` | 选中 Devon 时 |
| 新建表单 - Quinn | `🟠 测试员 · 擅长测试、审查、捉虫` | 选中 Quinn 时 |
| 新建表单 - 并行提示 | `⚡ 你已给 {忙碌角色} 派了任务。试试同时给 {空闲角色} 也派一个！` | 存在忙碌角色 + 存在空闲角色 |
| Agent 状态 - 空闲 | `空闲 · 等待任务` | 角色无活跃执行 |
| Agent 状态 - 忙碌 | `{任务名}...` | 角色正在执行 |

### 2.4 实现优先级

| 子项 | 优先级 | 工作量 |
|------|--------|--------|
| 看板头部常驻提示条 | **P0** | **S** 0.5d |
| 新建表单角色专长说明 | **P0** | **S** 0.5d（含在改进 1 的表单重构中） |
| 并行提示（"试试同时给 X 也派任务"） | **P1** | **S** 0.5d（需 `executionStates` 传入看板） |
| Agent 状态头像条 | **P1** | **M** 1-2d |
| 首次闪烁 + localStorage | **P2** | 含在 P0 |

---

## 改进 3：角色走动动画

### 3.1 问题分析

当前 4 个角色**永远固定在各自桌前**，位置是静态 `position: absolute`：

| 角色 | 位置（CSS px） | 位置含义 |
|------|----------------|----------|
| Orion | `(24, 88)` | 左上桌 |
| Parker | `(344, 88)` | 右上桌（86×4=344） |
| Devon | `(24, 248)` | 左下桌（62×4=248） |
| Quinn | `(344, 248)` | 右下桌 |

角色精灵尺寸 24×24 像素块（96×96 CSS px），桌面+角色整体约 52×30 像素块（208×120 CSS px）。

办公室场景 640×480px。角色之间有大片空地（中间走廊约 112px 宽），但从未被利用。

**视觉单调性**：用户看到的永远是 4 个人坐在桌前，即使角色状态在变，视觉上位置完全不变。

### 3.2 方案设计

#### 3.2.1 什么时候走动？

| 触发条件 | 行为 | 频率 |
|----------|------|------|
| **idle 状态 + 随机概率** | 角色离开桌子闲逛（去咖啡机或窗前） | 每次进入 idle 有 **25%** 概率触发 |
| **need coffee 彩蛋** | Devon 走向咖啡机，制作咖啡，走回 | 用户点击咖啡机时 |
| **meeting 状态** | Parker 或 Orion 走向白板前 | 每次进入 meeting 有 **40%** 概率 |
| **对话触发** | 说话角色走向对方桌前（或中间走廊汇合） | 对话系统触发时 **30%** 概率 |
| **任务完成庆祝** | 完成者走向 Orion 桌前"汇报" | useTaskExecution completing 阶段 **50%** 概率 |

**频率控制**：
- 全局冷却：同一时刻最多 **2 个角色**在走动（避免场景混乱）
- 个人冷却：单个角色连续两次走动间隔至少 **30 秒**
- 走动总时长：单次走动 **3-6 秒**（含来回）

#### 3.2.2 目的地坐标

办公室关键位置（CSS px）：

```
640×480 场景布局

     ┌──────────────────────────────────────────┐
     │  白板(24,20)       公告板         时钟    │ ← 墙壁 y:0-40*PX
     │  128×96px                                 │
     ├──────────────────────────────────────────┤
     │                                           │
  88 │  Orion(24,88)        Parker(344,88)       │ ← 上排工位
     │  [桌208×120]          [桌208×120]          │
     │                                           │
 168 │       咖啡机(240,168)                     │ ← 中间走廊
     │       48×64px                             │
     │                                           │
 248 │  Devon(24,248)        Quinn(344,248)      │ ← 下排工位
     │  [桌208×120]          [桌208×120]          │
     │                                           │
     │            门(288,底部)                    │
     └──────────────────────────────────────────┘
```

**目的地定义**：

```javascript
// src/data/walkTargets.js
const PX = 4;

export const WALK_TARGETS = {
  coffeeMachine: {
    label: '咖啡机',
    x: 55 * PX,    // 220px — 咖啡机左侧（60*PX 是咖啡机本体 left，站在旁边）
    y: 44 * PX,    // 176px — 咖啡机的 top 位置附近
    facing: 'right',
    waitMs: 3000,   // 在目的地停留时间
  },
  whiteboard: {
    label: '白板',
    x: 10 * PX,    // 40px — 白板下方
    y: 10 * PX,    // 40px — 靠近白板
    facing: 'up',
    waitMs: 4000,
  },
  centerHall: {
    label: '走廊中央',
    x: 38 * PX,    // 152px — 场景水平中点偏左
    y: 35 * PX,    // 140px — 上下排之间
    facing: 'down',
    waitMs: 1500,
  },
  doorArea: {
    label: '门口',
    x: 72 * PX,    // 288px — 门的位置
    y: 55 * PX,    // 220px — 门前
    facing: 'down',
    waitMs: 2000,
  },
  // 角色桌前位置 — 用于"走向某角色"
  orionDesk:   { x: 24 + 52*PX, y: 88 + 15*PX, facing: 'left', waitMs: 2000 },
  parkerDesk:  { x: 344 - 20,   y: 88 + 15*PX, facing: 'right', waitMs: 2000 },
  devonDesk:   { x: 24 + 52*PX, y: 248 + 15*PX, facing: 'left', waitMs: 2000 },
  quinnDesk:   { x: 344 - 20,   y: 248 + 15*PX, facing: 'right', waitMs: 2000 },
};
```

**角色走向哪里的决策表**：

| 触发场景 | Orion | Parker | Devon | Quinn |
|----------|-------|--------|-------|-------|
| idle 闲逛 | 白板 / 咖啡机 | 白板 / 走廊中央 | 咖啡机 / 走廊中央 | 走廊中央 / 门口 |
| meeting | 白板 | 白板 | — | — |
| need coffee | — | — | 咖啡机 | — |
| 对话交流 | 对方桌前 | 走廊中央 | 走廊中央 | 对方桌前 |
| 任务完成 | — | Orion 桌前 | Orion 桌前 | Orion 桌前 |

#### 3.2.3 走动路径系统

**路径点方式**（非自由移动）：角色沿预定义的路径点序列移动，避免穿过桌子/家具。

**路径图**：

```
                白板(W)
                  │
                  │
   Orion桌(O)───中走廊上(M1)───Parker桌(P)
                  │
                  │
               咖啡机(C)
                  │
                  │
   Devon桌(D)───中走廊下(M2)───Quinn桌(Q)
                  │
                  │
                门口(G)
```

**路径点坐标**：

```javascript
export const PATH_NODES = {
  O:  { x: 24 + 208,  y: 88 + 60  },   // Orion 桌右边缘  (232, 148)
  P:  { x: 344 - 20,  y: 88 + 60  },   // Parker 桌左边缘 (324, 148)
  D:  { x: 24 + 208,  y: 248 + 60 },   // Devon 桌右边缘  (232, 308)
  Q:  { x: 344 - 20,  y: 248 + 60 },   // Quinn 桌左边缘  (324, 308)
  M1: { x: 280,       y: 148      },    // 上排中间走廊
  M2: { x: 280,       y: 308      },    // 下排中间走廊
  C:  { x: 240,       y: 200      },    // 咖啡机前
  W:  { x: 60,        y: 60       },    // 白板前
  G:  { x: 300,       y: 420      },    // 门口
};

// 连接关系（双向）
export const PATH_EDGES = [
  ['O', 'M1'], ['M1', 'P'],   // 上排走廊
  ['D', 'M2'], ['M2', 'Q'],   // 下排走廊
  ['M1', 'C'], ['C', 'M2'],   // 纵向走廊
  ['M1', 'W'],                  // 上走廊到白板
  ['M2', 'G'],                  // 下走廊到门口
];
```

**路径搜索**：BFS 找最短路径（节点少，无需 A*）。

```javascript
// 示例: Devon(D) → 咖啡机(C)
// 路径: D → M2 → C
// 示例: Quinn(Q) → 白板(W)
// 路径: Q → M2 → C → M1 → W
```

#### 3.2.4 走动动画的视觉效果

**A) 腿部动画**

当前角色的腿部不可见（被桌子遮挡）。走动时角色离开桌子，需要添加腿部。

```
静止状态（坐姿）:           走动状态（站姿 + 腿部）:
                              
  ┌──┐ 头                    ┌──┐ 头
  ├──┤ 身体                  ├──┤ 身体
  └──┘                       ├──┤ 裤子（colorDark）
                              │ │ 腿1    │ │ 腿2
                              └─┘        └─┘
```

新增 CSS 类 `.walking-sprite`，在 CharacterSprite 底部渲染腿部像素块：

```css
/* 走动时显示腿部 */
.walking-sprite .char-legs {
  display: flex;
  justify-content: space-between;
  position: absolute;
  bottom: 0;
  left: 8px;    /* 2*PX */
  width: 32px;  /* 8*PX */
}

.char-leg {
  width: 8px;   /* 2*PX */
  height: 12px; /* 3*PX */
  background: var(--leg-color, #333);
}

/* 走路交替抬腿 */
.walking-sprite .char-leg-left {
  animation: walkLegLeft 0.4s steps(2) infinite;
}

.walking-sprite .char-leg-right {
  animation: walkLegRight 0.4s steps(2) infinite;
}

@keyframes walkLegLeft {
  0%   { transform: translateY(0); }
  50%  { transform: translateY(-4px); }
  100% { transform: translateY(0); }
}

@keyframes walkLegRight {
  0%   { transform: translateY(-4px); }
  50%  { transform: translateY(0); }
  100% { transform: translateY(-4px); }
}
```

**B) 方向朝向**

角色面朝移动方向。通过 CSS `transform: scaleX(-1)` 实现左右翻转：

| 移动方向 | scaleX | 说明 |
|----------|--------|------|
| 向右 (+x) | `1`（默认） | 角色面朝右 |
| 向左 (-x) | `-1` | 角色水平镜像 |

向上/向下移动时保持上一个水平方向的朝向。

**C) 移动速度**

```javascript
const WALK_SPEED = 1.5; // CSS px per frame (60fps)
// 等价于 90px/s，走过一个路径段（~100px）约 1.1 秒
```

**D) 位置动画**

使用 `requestAnimationFrame` 逐帧更新 `left`/`top`：

```javascript
// 不用 CSS transition（路径可能是折线，需要逐段移动）
function animateWalk(element, waypoints, speed, onComplete) {
  let currentWP = 0;
  let x = waypoints[0].x;
  let y = waypoints[0].y;

  function frame() {
    const target = waypoints[currentWP + 1];
    if (!target) { onComplete(); return; }

    const dx = target.x - x;
    const dy = target.y - y;
    const dist = Math.sqrt(dx*dx + dy*dy);

    if (dist < speed) {
      x = target.x;
      y = target.y;
      currentWP++;
    } else {
      x += (dx / dist) * speed;
      y += (dy / dist) * speed;
    }

    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
```

#### 3.2.5 走动与其他系统的交互

| 系统 | 走动时行为 | 实现 |
|------|-----------|------|
| **StatusBubble** | 跟随角色移动（自然，因为 StatusBubble 是 Character 内的 absolute 子元素） | **零改动** — 父容器移动时子元素自动跟随 |
| **DialogueBubble** | 同上，跟随移动 | **零改动** |
| **z-index** | 动态计算：`z-index = 20 + Math.floor(currentY / PX)`（越靠下越前面） | 当前已实现此逻辑（Character.jsx L38），走动时 `top` 变化会自动更新 z-index — **但需要改为响应式**，目前 z-index 只在初始渲染时计算 |
| **点击事件** | 走动中 **不响应点击**（避免打开 InfoPanel 时角色还在移动） | `pointer-events: none` 在 `.walking` 类上 |
| **桌子渲染** | 走动中 **隐藏桌子** — 角色站起来离开桌子 | `Desk` 组件始终渲染（不跟着走），角色精灵从桌面位置移出 |
| **useStatusCycle** | 走动期间**冻结状态切换**（override 为 'walking'） | `setTemporaryOverride('walking', walkDuration)` |
| **useTaskExecution** | 执行任务中**不触发走动**（优先级：任务执行 > 走动） | 走动触发时检查 `executionStates[charId]` 是否存在 |
| **useDialogueSystem** | 对话触发走动时，走完再开始对话气泡（不然气泡在移动中很怪） | 走动 `onComplete` 回调后触发对话 |

#### 3.2.6 z-index 动态更新

当前 Character.jsx 的 z-index 是基于初始 `data.position.y` 静态计算的：

```jsx
// 当前代码 (Character.jsx L38)
zIndex: 20 + Math.floor(data.position.y / PX),
```

走动时需要改为基于当前位置：

```jsx
const [walkPos, setWalkPos] = useState(null);
const currentX = walkPos?.x ?? data.position.x;
const currentY = walkPos?.y ?? data.position.y;

// ...
style={{
  position: 'absolute',
  left: currentX,
  top: currentY,
  zIndex: 20 + Math.floor(currentY / PX),
}}
```

### 3.3 核心 Hook：useCharacterWalk

```javascript
// src/hooks/useCharacterWalk.js

export function useCharacterWalk({ characters, executionStates, characterStates }) {
  // { [charId]: { target, waypoints, progress, facing } | null }
  const [walkStates, setWalkStates] = useState({});
  const cooldownRef = useRef({});    // { [charId]: lastWalkEndTime }
  const activeCountRef = useRef(0);  // 当前走动中的角色数

  // 触发走动
  const triggerWalk = useCallback((charId, targetKey) => {
    // 检查: 全局上限 2 人
    if (activeCountRef.current >= 2) return false;
    // 检查: 个人冷却 30s
    if (Date.now() - (cooldownRef.current[charId] || 0) < 30000) return false;
    // 检查: 不在任务执行中
    if (executionStates[charId]) return false;
    // 检查: 不在走动中
    if (walkStates[charId]) return false;

    const waypoints = findPath(charId, targetKey);
    // ... 启动走动动画
  }, [executionStates, walkStates]);

  // 状态变化监听 → 自动触发走动
  useEffect(() => {
    for (const [charId, state] of Object.entries(characterStates)) {
      if (state === 'idle' && Math.random() < 0.25) {
        const target = pickIdleTarget(charId);
        triggerWalk(charId, target);
      }
      if (state === 'meeting' && Math.random() < 0.4) {
        triggerWalk(charId, 'whiteboard');
      }
    }
  }, [characterStates]);

  return {
    walkStates,   // 传给 Character 组件用于更新位置
    triggerWalk,  // 暴露给外部（如咖啡机彩蛋）
  };
}
```

### 3.4 CharacterSprite 变更

新增 `isWalking` prop，控制精灵从"坐姿"切换到"站姿+腿部"：

```jsx
export function CharacterSprite({ characterId, color, colorDark, state, isWalking }) {
  // ... 现有 bodyClass 逻辑

  const bodyClass = isWalking
    ? 'walking-sprite'
    : isTyping ? 'typing'
    : isThinking ? 'thinking-anim'
    : isFoundBug ? 'found-bug-anim'
    : 'breathing';

  return (
    <div className={bodyClass} style={/* ... */}>
      {/* ... 现有头部、身体、手臂 ... */}

      {/* 走动时显示腿部 */}
      {isWalking && (
        <div className="char-legs">
          <div className="char-leg char-leg-left" style={{ background: colorDark }} />
          <div className="char-leg char-leg-right" style={{ background: colorDark }} />
        </div>
      )}
    </div>
  );
}
```

### 3.5 Character.jsx 变更

```jsx
export function CharacterWithRef({ data, onClick, easterEggRef, dialogueLine,
                                     dialogueTargetId, executionState, walkState }) {
  // walkState: { x, y, facing, isWalking } | null
  const isWalking = !!walkState?.isWalking;
  const currentX = walkState?.x ?? data.position.x;
  const currentY = walkState?.y ?? data.position.y;
  const facing = walkState?.facing ?? 'right';

  return (
    <div
      className={`character-wrapper ${isHovered ? 'character-hovered' : ''} ${isWalking ? 'walking' : ''}`}
      style={{
        position: 'absolute',
        left: currentX,
        top: currentY,
        zIndex: 20 + Math.floor(currentY / PX),
        transform: facing === 'left' ? 'scaleX(-1)' : 'none',
        pointerEvents: isWalking ? 'none' : 'auto',
      }}
      // ...
    >
      {/* 走动时不渲染桌子 */}
      {!isWalking && <Desk ... />}

      <div className="character-sprite-container">
        <CharacterSprite ... isWalking={isWalking} />
      </div>
      {/* StatusBubble + DialogueBubble 自动跟随 */}
    </div>
  );
}
```

**注意**：当 `facing === 'left'` 使用 `scaleX(-1)` 时，StatusBubble 和 DialogueBubble
中的文字也会被镜像。需要在气泡内反向：

```css
.walking .status-bubble,
.walking .dialogue-bubble {
  transform: scaleX(-1); /* 反转回来，保持文字可读 */
}
```

但这只在角色朝左时需要。更好的方式：只对精灵容器做镜像，不对整个 wrapper：

```jsx
<div
  className="character-sprite-container"
  style={{ transform: isWalking && facing === 'left' ? 'scaleX(-1)' : 'none' }}
>
  <CharacterSprite ... />
</div>
```

这样 StatusBubble 和 DialogueBubble 不受影响。

### 3.6 桌子的处理

走动时角色离开桌子，但桌子和显示器应该**留在原地**（桌子不会跟着人走）。

**方案**：将桌子从 Character 组件中拆出来，改为由 Office 组件直接渲染。

但这改动太大。**更小的方案**：走动时隐藏 Character 内的 Desk 渲染（`{!isWalking && <Desk />}`），
桌子视觉消失 → 角色回来后重新显示。

**视觉优化**：角色离开时桌面不能空着（显示器/椅子/物品应该还在）。
解决方案：在 Office 组件中为 4 个角色位置预渲染静态桌子组件（无角色精灵），
角色走动时自己的 Desk 隐藏，底层的静态桌子露出：

```jsx
// Office.jsx — 预渲染静态桌子
{CHARACTERS.map(c => (
  <div key={`desk-${c.id}`} style={{
    position: 'absolute', left: c.position.x, top: c.position.y,
    zIndex: 15, // 低于角色的 z-index
  }}>
    <Desk characterId={c.id} color={c.color} state="idle" />
  </div>
))}
```

这样角色走动时，桌子/显示器/物品始终可见，只是角色精灵不在桌前。

### 3.7 走动演示流程

以 "Devon 去咖啡机" 为例：

```
时间轴:
0ms     Devon 进入 idle 状态 → 25% 概率触发走动
        triggerWalk('devon', 'coffeeMachine')
        override 状态为 'walking'
        隐藏 Devon 的 Desk 组件 → 底层静态桌子露出
        角色精灵切换到 walking-sprite（显示腿部 + 交替动画）

0-1.2s  Devon 从 D(232,308) 移动到 M2(280,308)
        面朝右 (scaleX: 1)
        z-index 随 y 不变（同行移动）

1.2-2.4s Devon 从 M2(280,308) 移动到 C(240,200)
         面朝左 (scaleX: -1, 但只镜像精灵容器)
         z-index 从 ~97 降到 ~70（向上走，z 变小，在其他角色后面）

2.4-5.4s Devon 到达咖啡机前
         停止腿部动画，切换到 'idle' 姿态
         StatusBubble 显示 "☕ 补充能量"
         等待 3s

5.4-6.6s Devon 沿原路返回 C→M2
6.6-7.8s Devon 从 M2 返回 D
         到达后恢复坐姿 + Desk 重新渲染
         解除 'walking' override
         恢复 useStatusCycle 正常轮转
```

### 3.8 实现优先级

| 子项 | 优先级 | 工作量 | 依赖 |
|------|--------|--------|------|
| PATH_NODES + PATH_EDGES + BFS 寻路 | **P0** | **S** 1d | — |
| useCharacterWalk Hook（触发/冷却/全局上限） | **P0** | **M** 3d | 寻路 |
| 走动腿部像素 + CSS 动画 | **P0** | **S** 1d | — |
| Character.jsx 走动位置 + 方向 + z-index | **P0** | **M** 2d | useCharacterWalk |
| 桌子静态预渲染（Office.jsx） | **P1** | **S** 0.5d | — |
| idle 随机走动 + meeting→白板 | **P1** | **S** 0.5d | useCharacterWalk |
| 咖啡机彩蛋走动 + 任务完成走向 Orion | **P1** | **S** 1d | useCharacterWalk |
| 对话触发走动 + 走完再说话 | **P2** | **M** 2d | useCharacterWalk + useDialogueSystem |

**总工作量**：~**11 人天**（P0: ~7d / P1: ~2d / P2: ~2d）

---

## 总工作量与实施建议

| 改进 | P0 工作量 | P1 工作量 | P2 工作量 | 总计 |
|------|-----------|-----------|-----------|------|
| 改进 1 — 表单优化 | 1d | 0.5d | — | **1.5d** |
| 改进 2 — 委派说明 | 1d | 1.5d | — | **2.5d** |
| 改进 3 — 角色走动 | 7d | 2d | 2d | **11d** |
| **合计** | **9d** | **4d** | **2d** | **~15d** |

### 建议实施顺序

```
Week 1:  改进 1 (P0) + 改进 2 (P0)     → 2 天，快速见效
Week 1:  改进 3 基础设施 (P0 寻路+Hook)  → 4 天
Week 2:  改进 3 视觉+集成 (P0)          → 3 天
Week 2:  改进 1+2 (P1) + 改进 3 (P1)    → 2 天
Week 3:  改进 3 (P2 对话联动)            → 2 天（可选）
```

改进 1 和 2 可以在同一个 PR 中完成（都涉及 TaskBoard），改进 3 是独立的大工作量项。

---

*桌子困不住有趣的灵魂。* 🚶‍♂️✨
