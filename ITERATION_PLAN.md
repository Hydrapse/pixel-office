# Pixel Office — 迭代计划

> 版本 v1.0 · Iteration Plan Agent · 2026-03-17
>
> 基于：COMPLEX_FEATURES_SPEC.md (PM) / TECH_AUDIT.md (Dev) / QA_BASELINE.md (QA)
>
> 覆盖 Round 3 → Round 10，共 8 轮迭代

---

## 背景摘要

| 轮次 | 完成内容 |
|------|----------|
| Round 1 | PM 设计 3 个复杂功能规格（A: 能量 8.5d, B: 技能树 11d, C: 协作依赖 17d）；Dev 发现 8 个 bug（B-01~B-08）；QA 建立 45 个测试基线（RG-01~RG-45） |
| Round 2 | 修复 B-01（对话定时器）、B-02（双重启动）、B-03（RAF 节流）、B-05（yawnActive ref）；实现功能 A 核心：`useEnergySystem` hook + `EnergyBar` 组件 |

### 当前代码状态

- 55 文件 / ~6,100 行（Round 2 新增约 200 行）
- `useEnergySystem` 已实现：能量消耗/恢复 tick、情绪计算（`calculateMood`）、`onTaskCompleted`/`onCoffee` 回调、`getSpeedModifier` 接口
- `EnergyBar` 已实现：24×4px 迷你能量条、颜色映射（绿/橙/红）、低能量闪烁动画
- 未修复：B-04（角色重叠）、B-06（RAF 清理不完整）、B-07（2s 轮询延迟）、B-08（overrideSetter 死代码）

---

## 总体路线图

```
Round 3  ──► 功能 A 完善 - 视觉层        (情绪精灵 + InfoPanel 能量展示)
Round 4  ──► 功能 A 完善 - 行为层        (自动咖啡 + 速度影响 + 情绪对话) + 技术债 #1
Round 5  ──► 功能 B 启动 - 数据层        (技能配置 + 匹配算法 + 推断引擎)
Round 6  ──► 功能 B 推进 - UI 层         (雷达图 + 表单 + 适配度标签) + 技术债 #2
Round 7  ──► 功能 B 收尾 - 成长 & 集成   (技能成长 + A×B 交叉 + 回归)
Round 8  ──► 功能 C 启动 - 依赖系统      (DAG + 阻塞检查 + SVG 箭头)
Round 9  ──► 功能 C 推进 - 协作系统      (协作状态机 + 多角色走动 + 联合进度) + 技术债 #3
Round 10 ──► 三功能交叉集成 + 全量回归    (A×B×C 交叉 + 边界修复 + 性能优化)
```

---

## Round 3：功能 A 完善 — 视觉层

> **主题**：让情绪"看得见"——精灵动画 + InfoPanel 能量/情绪展示
>
> **估算工时**：3.5d

### 任务列表

| # | 任务 | 文件 | 工时 | 依赖 |
|---|------|------|------|------|
| 3-1 | 精灵情绪视觉反馈：happy 嘴角上扬 + ♪ 音符粒子 | `CharacterSprite.jsx` + `.css` | 0.5d | — |
| 3-2 | 精灵情绪视觉反馈：stressed 倒八字眉 + 汗珠粒子 (`sweatDrip` 动画) | `CharacterSprite.jsx` + `.css` | 0.5d | — |
| 3-3 | 精灵情绪视觉反馈：exhausted 闭眼 + 打瞌睡 (`doze` 动画) + 💤 气泡 | `CharacterSprite.jsx` + `.css` | 0.5d | — |
| 3-4 | `Character.jsx` 传递 `mood` prop 给 `CharacterSprite` | `Character.jsx` | 0.25d | 3-1~3-3 |
| 3-5 | InfoPanel 新增能量/情绪/速度三行展示 | `InfoPanel.jsx` + `.css` | 0.5d | — |
| 3-6 | `App.jsx` 将 `energyStates` 传递给 Character + InfoPanel | `App.jsx` | 0.25d | 3-4, 3-5 |
| 3-7 | 修复 B-08：删除 `overrideSetter` 死代码 | `App.jsx` | 0.1d | — |
| 3-8 | 修复 B-04：行走目的地重叠时添加 ±16px x 偏移 | `useCharacterWalk.js` | 0.25d | — |
| 3-9 | QA：新增 RG-46~RG-50 测试用例（情绪视觉 + InfoPanel 能量） | 测试文档 | 0.5d | 3-6 |

### 验收标准

- [ ] happy 状态角色偶尔冒 ♪ 音符（约 1/30s 频率）
- [ ] stressed 状态角色头部右上方出现 4×4px 蓝色汗珠，1.5s 循环滴落动画
- [ ] exhausted 状态角色整体 Y 轴 ±4px 缓慢循环（3s 周期）+ 💤 气泡
- [ ] neutral 状态无附加视觉效果
- [ ] InfoPanel 正确显示：⚡ 能量 XX% / 😊 情绪 happy / 🏃 速度 +15%
- [ ] 情绪切换遵循 5s 防抖规则
- [ ] B-04 / B-08 修复验证通过

### 风险

| 风险 | 概率 | 影响 | 缓解 |
|------|------|------|------|
| 粒子动画在夜间 overlay (z:200) 下不可见 | 中 | 低 | 粒子 z-index 设为 110，overlay 透明度仅 0.3，视觉上可见 |
| CharacterSprite 已有 276 行，新增 ~40 行后维护难度上升 | 中 | 中 | 将情绪渲染抽取为 `MoodEffects` 子组件 |

---

## Round 4：功能 A 完善 — 行为层 + 技术债 #1

> **主题**：让情绪"有影响"——自动咖啡走动 + 速度调节 + 情绪对话；同时偿还 override 优先级债务
>
> **估算工时**：4.5d

### 任务列表

| # | 任务 | 文件 | 工时 | 依赖 |
|---|------|------|------|------|
| 4-1 | 自动咖啡触发：能量 <20 + 非走动 + 非执行 + 冷却结束 → `triggerWalk(charId, 'C')` | `useEnergySystem.js` + `useCharacterWalk.js` | 1d | Round 3 完成 |
| 4-2 | 咖啡到达回调：`onCoffee(charId)` → coffeeBurst(+15) + 3s 持续恢复(+6) | `useEnergySystem.js` + `useCharacterWalk.js` | 0.5d | 4-1 |
| 4-3 | 情绪影响任务执行速度：`useTaskExecution` 读取 `getSpeedModifier(charId)` 调整 `execDuration` | `useTaskExecution.js` | 0.5d | — |
| 4-4 | 新增 8 条情绪相关对话到 `dialogues.js` | `dialogues.js` | 0.5d | — |
| 4-5 | `useDialogueSystem` 支持情绪触发对话（exhausted 时安慰对话等） | `useDialogueSystem.js` | 0.5d | 4-4 |
| 4-6 | **技术债 TD-09 + B-03(QA)**：Override 优先级队列重构 — `setTemporaryOverride` 增加 priority 参数（`easter=1 < task=5 < energy=8 < system=10`），高优先级不被低优先级覆盖 | `useStatusCycle.js` + 所有调用方 | 1d | — |
| 4-7 | 全局团队低能量警告条（3+ 角色能量 <30 时看板底部提示 + 全局休息按钮） | `TaskBoard.jsx` + `useEnergySystem.js` | 0.5d | 4-6 |
| 4-8 | QA：新增 RG-51~RG-58 测试用例（自动咖啡 + 速度影响 + 情绪对话 + override 优先级） | 测试文档 | 0.5d | 全部 |

### 验收标准

- [ ] 角色能量 <20 时 5s 内自动走向咖啡机（C 点），到达后能量回复约 +21
- [ ] 咖啡冷却 60s 内不会重复触发自动咖啡
- [ ] happy 状态执行任务 ~10.4s 完成（12000/1.15），exhausted ~18.5s（12000/0.65）
- [ ] exhausted 角色收到新任务时显示摇头 + 对话"让我先休息一下…"，任务弹回 todo
- [ ] Override 优先级正确：任务执行中触发咖啡彩蛋不会覆盖任务 override
- [ ] 全局休息按钮使所有非执行中角色进入 idle 10s，能量快速回升

### 风险

| 风险 | 概率 | 影响 | 缓解 |
|------|------|------|------|
| 自动咖啡走动与手动咖啡彩蛋冲突 | 高 | 中 | 自动咖啡通过 `triggerWalk` 触发，与彩蛋的 `setTemporaryOverride` 走不同路径；override 优先级保证互不干扰 |
| Override 优先级重构涉及 `useStatusCycle` 核心，回归风险大 | 中 | 高 | RG-06/07/24/37/39/44 全部回归；先写单元测试再改 |
| 速度调节后任务时长不固定，影响 QA 时序测试 | 中 | 低 | 测试用例中标注"时长范围"而非精确值 |

---

## Round 5：功能 B 启动 — 数据层

> **主题**：技能系统基础——数据结构 + 匹配算法 + 关键词推断
>
> **估算工时**：3.5d

### 任务列表

| # | 任务 | 文件 | 工时 | 依赖 |
|---|------|------|------|------|
| 5-1 | 新建 `skillConfig.js`：4 角色 6 维技能初始值 + 技能标签/颜色 + `SKILL_KEYWORDS` 关键词映射 | `src/data/skillConfig.js` (新增) | 0.5d | — |
| 5-2 | 实现 `inferSkillRequirements(title)`：从任务标题自动推断技能需求 | `src/data/skillConfig.js` | 0.5d | 5-1 |
| 5-3 | 实现 `calculateFitness(characterSkills, requirements)`：加权适配度算法 | `src/hooks/useSkillSystem.js` (新增) | 0.5d | 5-1 |
| 5-4 | 实现 `rankCharacters(requirements)`：全角色排名 + 推荐文案生成 | `src/hooks/useSkillSystem.js` | 0.5d | 5-3 |
| 5-5 | 实现 `calculateGrowth(currentSkill, requiredLevel)`：技能成长公式（含递减收益） | `src/hooks/useSkillSystem.js` | 0.5d | 5-1 |
| 5-6 | `useSkillSystem` hook 主体：技能状态管理 + localStorage 持久化（key: `pixelOffice_skills`） | `src/hooks/useSkillSystem.js` | 0.5d | 5-1~5-5 |
| 5-7 | 单元测试：匹配算法边界（全 0 需求 → 100%、技能不足 → 正确扣分、关键词推断覆盖） | 测试文件 | 0.5d | 5-2~5-5 |

### 验收标准

- [ ] `inferSkillRequirements("修复登录页 CSS bug")` 返回 `[{dim:'testing', minLevel:6, weight:0.7}, {dim:'design', minLevel:6, weight:0.7}]`
- [ ] `calculateFitness(devon.skills, [{dim:'coding', minLevel:8}])` 返回 `{fitness: 100, ...}`
- [ ] `calculateFitness(quinn.skills, [{dim:'coding', minLevel:8}])` 返回 `{fitness: 0, ...}`（差 5 分，5×20=100，100-100=0）
- [ ] `rankCharacters` 返回按 fitness 降序排列的数组
- [ ] `calculateGrowth(9, 8)` 返回约 0.05（高技能递减），`calculateGrowth(3, 8)` 返回约 0.12（低技能高增长）
- [ ] 刷新页面后技能数据从 localStorage 正确恢复

### 风险

| 风险 | 概率 | 影响 | 缓解 |
|------|------|------|------|
| 中文关键词匹配不精确（"编码"匹配到"编码规范"） | 中 | 低 | 关键词匹配使用 `includes`，可接受的模糊度；后续可用更精确的分词 |
| 技能数据 + 能量数据同时 localStorage 持久化可能冲突 | 低 | 低 | 使用不同 key（`pixelOffice_skills` vs `pixelOffice_energy`） |

---

## Round 6：功能 B 推进 — UI 层 + 技术债 #2

> **主题**：技能可视化——雷达图 + 表单技能配置 + 适配度标签；同时拆分 App.jsx
>
> **估算工时**：5d

### 任务列表

| # | 任务 | 文件 | 工时 | 依赖 |
|---|------|------|------|------|
| 6-1 | `SkillRadar` 雷达图组件：120×120px 内联 SVG、6 轴 + 3 层网格 + 填充多边形 + 顶点标签 | `src/components/SkillRadar/SkillRadar.jsx + .css` (新增) | 1.5d | Round 5 完成 |
| 6-2 | InfoPanel 集成雷达图：角色描述下方嵌入 `<SkillRadar>` | `InfoPanel.jsx` | 0.5d | 6-1 |
| 6-3 | `NewTaskFormModal` 新增"技能需求"折叠区：6 维 0-10 像素滑块 + 自动推断提示 + 推荐排序 | `TaskBoard.jsx` (NewTaskForm 部分) | 1d | 5-2, 5-4 |
| 6-4 | `TaskCard` 右上角适配度标签（🟢≥80% / 🟠50-79% / 🔴<50%） | `TaskCard.jsx` + `.css` | 0.5d | 5-3 |
| 6-5 | **技术债 TD-01**：App.jsx 拆分为 3 个 sub-hooks | `App.jsx` → `useInteractions.js` + `useCharacterBridge.js` + `useTaskOrchestrator.js` | 1d | — |
| 6-6 | QA：回归 RG-01~RG-45 + 新增 RG-59~RG-64（雷达图 + 表单 + 适配度） | 测试文档 | 0.5d | 全部 |

### 验收标准

- [ ] 雷达图正确展示 6 维技能，多边形颜色使用角色主色
- [ ] 点击任意角色 → InfoPanel → 雷达图可见，技能值正确
- [ ] 新建任务表单输入标题后自动推断技能并显示推荐排序
- [ ] 手动调整技能滑块后推荐排序实时更新
- [ ] TaskCard 右上角适配度标签颜色正确
- [ ] App.jsx 拆分后行数从 ~290 行降至 <120 行
- [ ] 全量 RG-01~RG-45 回归通过（拆分不引入功能变化）

### 风险

| 风险 | 概率 | 影响 | 缓解 |
|------|------|------|------|
| App.jsx 拆分影响面大，所有 hook 的 wiring 可能断裂 | 中 | 高 | 采用渐进式：先抽 `useInteractions`（彩蛋/空闲/咖啡，最独立）→ 验证 → 再抽其余两个 |
| 雷达图 SVG 在 Press Start 2P 字体下标签溢出 | 中 | 低 | `font-size: 5px` + 标签位置动态偏移 |
| 480px 看板宽度下技能配置区过挤 | 中 | 中 | 默认折叠，展开时占满整个表单宽度 |

---

## Round 7：功能 B 收尾 — 成长 & 交叉集成

> **主题**：技能成长系统 + A×B 交叉逻辑 + 功能 B 全量回归
>
> **估算工时**：4d

### 任务列表

| # | 任务 | 文件 | 工时 | 依赖 |
|---|------|------|------|------|
| 7-1 | 任务完成后技能成长：调用 `calculateGrowth`，更新技能值，触发 `SkillRadar` 成长动画（顶点金色闪烁 0.5s） | `useSkillSystem.js` + `SkillRadar.jsx` | 1d | Round 6 完成 |
| 7-2 | 成长通知 UI：InfoPanel 闪烁 `coding: 9.0 → 9.2 (+0.2)` + 对话"又精进了 ✨" | `InfoPanel.jsx` + `dialogues.js` | 0.5d | 7-1 |
| 7-3 | `useTaskExecution` 集成适配度检查：<40% 触发拒绝流程（摇头动画 + 对话提示换人） | `useTaskExecution.js` + `dialogues.js` | 0.5d | 5-3 |
| 7-4 | A×B 交叉：能量低时技能成长减半（exhausted 时 `growth × 0.5`） | `useSkillSystem.js` | 0.25d | — |
| 7-5 | 新增技能相关对话 8 条（不足提示 / 成长反馈 / 达到 10 封顶） | `dialogues.js` | 0.25d | — |
| 7-6 | 技能达到 10 封顶处理：不再增长 + 对话"已经是专家了 🏅" | `useSkillSystem.js` + `dialogues.js` | 0.25d | 7-1 |
| 7-7 | QA：功能 B 全量验收 + A×B 交叉测试 + 回归 RG-01~RG-58 | 测试文档 | 1.25d | 全部 |

### 验收标准

- [ ] 任务完成后对应技能值增长，雷达图对应轴可见外扩 + 金色闪烁
- [ ] 技能从 9.8 增长到 10.0 后不再增长，显示封顶对话
- [ ] 适配度 <40% 时角色摇头 + 系统高亮推荐角色
- [ ] exhausted 状态完成任务时成长量为正常的 50%
- [ ] 功能 A + B 完整端到端流程通过

### 风险

| 风险 | 概率 | 影响 | 缓解 |
|------|------|------|------|
| 技能成长通知过于频繁打扰用户 | 中 | 低 | 成长通知只在 InfoPanel 打开时显示，不自动弹出 |
| 拒绝流程与现有任务自动移列逻辑冲突 | 中 | 中 | 拒绝时 `moveTask(task.id, 'todo')` 弹回，并设 3s 冷却防止再次自动触发 |

---

## Round 8：功能 C 启动 — 依赖系统

> **主题**：任务依赖 DAG + 阻塞检查 + SVG 箭头可视化
>
> **估算工时**：5d

### 任务列表

| # | 任务 | 文件 | 工时 | 依赖 |
|---|------|------|------|------|
| 8-1 | `useTaskDependencies` hook：`isTaskBlocked()` + `detectCycle()` (DFS) + `findCriticalPath()` (拓扑排序+最长路径) | `src/hooks/useTaskDependencies.js` (新增) | 1.5d | — |
| 8-2 | `useTaskBoard` 扩展：`addTask` 支持 `dependencies` 字段；`completeTask` 后解锁下游任务 | `useTaskBoard.js` | 0.5d | 8-1 |
| 8-3 | `DepArrowOverlay` SVG 组件：贝塞尔曲线箭头、3 种状态（blocked 红虚线 / satisfied 绿实线 / active 蓝脉冲）、关键路径红色发光 | `src/components/TaskBoard/DepArrowOverlay.jsx + .css` (新增) | 1.5d | 8-1 |
| 8-4 | `TaskCard` 阻塞状态渲染：`opacity:0.5` + `grayscale` + 🔒 图标 + 阻塞原因 tooltip | `TaskCard.jsx` + `.css` | 0.5d | 8-1 |
| 8-5 | `NewTaskFormModal` 新增依赖选择区（折叠式，勾选前置任务 + 循环依赖检测提示） | `TaskBoard.jsx` | 0.5d | 8-1 |
| 8-6 | QA：新增 RG-65~RG-72（依赖创建 / 阻塞渲染 / 环检测 / 链式解锁 / 关键路径） | 测试文档 | 0.5d | 全部 |

### 验收标准

- [ ] 创建任务 B 并设置依赖任务 A → 任务 B 在看板中显示 🔒 + 灰色
- [ ] 完成任务 A 后 → B 的 🔒 解除，箭头变绿 + ✅ 闪烁
- [ ] 尝试创建循环依赖（A→B→A）→ 弹出"⚠️ 检测到循环依赖！"
- [ ] 依赖链 >5 层时箭头层最多渲染 20 条（性能保护）
- [ ] 被阻塞任务不可被拖拽或自动移列
- [ ] SVG 箭头跨列正确弯曲（贝塞尔曲线）

### 风险

| 风险 | 概率 | 影响 | 缓解 |
|------|------|------|------|
| SVG 箭头位置计算依赖 `cardRefs` DOM Rect，看板滚动/resize 时失准 | 高 | 中 | 使用 `ResizeObserver` + 看板 `onScroll` 重算箭头位置 |
| 依赖系统与 `triggerState` 自动移列冲突 | 高 | 高 | 在自动移列逻辑中增加 `isTaskBlocked` 检查，阻塞优先 |
| 关键路径计算在大量任务时性能瓶颈 | 低 | 中 | 限制 DAG 计算只在任务变化时触发（`useMemo` 缓存） |

---

## Round 9：功能 C 推进 — 协作系统 + 技术债 #3

> **主题**：多角色协作状态机 + 走廊汇合 + 联合进度条；同时将 2s 轮询改为 Context
>
> **估算工时**：6d

### 任务列表

| # | 任务 | 文件 | 工时 | 依赖 |
|---|------|------|------|------|
| 9-1 | `useCollabExecution` hook：协作状态机（waiting → walking-to → active → walking-back → done） | `src/hooks/useCollabExecution.js` (新增) | 2d | Round 8 完成 |
| 9-2 | `useCharacterWalk` 扩展：`triggerCollabWalk` 支持多角色同时走向汇合点（`getCollabMeetPoint`），临时提升 `MAX_WALKERS` 到 3 | `useCharacterWalk.js` | 0.75d | 9-1 |
| 9-3 | `CollabBubble` 组件：两人之间紫色气泡 🤝 + 任务名截断 | `src/components/CollabBubble/CollabBubble.jsx + .css` (新增) | 0.5d | 9-1 |
| 9-4 | `CollabProgressBar` 组件：多段联合进度条（每角色独立贡献段，颜色为角色主色） | `src/components/CollabProgressBar/CollabProgressBar.jsx + .css` (新增) | 0.5d | 9-1 |
| 9-5 | `NewTaskFormModal` 新增协作模式配置（参与者选择 + 角色分工 + 执行顺序） | `TaskBoard.jsx` | 0.5d | 9-1 |
| 9-6 | **技术债 TD-07 / TD-02 根因**：2s 轮询改 `CharacterContext`。引入 `CharacterContext` + `TaskContext`，组件直接从 Context 获取数据，移除 `setInterval(collectStates, 2000)` | `App.jsx` + 新建 `CharacterContext.js` + `TaskContext.js` + 消费方组件 | 1.25d | TD-01 已在 Round 6 完成 |
| 9-7 | QA：新增 RG-73~RG-82（协作触发 / 汇合走动 / 联合进度 / 协作完成 / Context 迁移回归） | 测试文档 | 0.5d | 全部 |

### 验收标准

- [ ] 创建协作任务（Devon 编码 + Quinn 测试）→ 两人同时走向汇合点 M1/M2
- [ ] 到达汇合点后显示 🤝 协作气泡，联合进度条显示两段
- [ ] 各角色贡献独立推进，Devon 完成后回桌，Quinn 继续
- [ ] 全部完成后任务移到 done
- [ ] 协作中一人 exhausted → 该人贡献暂停，去咖啡机后自动归队
- [ ] 移除 2s 轮询后，对话系统和任务看板通过 Context 实时获取状态
- [ ] Context 迁移后全量 RG-01~RG-72 回归通过

### 风险

| 风险 | 概率 | 影响 | 缓解 |
|------|------|------|------|
| 协作状态机复杂度高，边界多 | 高 | 高 | 只实现 2 人协作 + 并行模式作为 MVP，3 人和顺序模式延到后续 |
| Context 迁移是架构级变更，回归风险极大 | 高 | 高 | 渐进式：先迁移 `CharacterContext`（影响最大的数据流），验证后再迁移 `TaskContext` |
| 走廊空间不足 3 人并排 | 中 | 低 | 第 3 人站在 y+20px，气泡扩展覆盖 |

---

## Round 10：三功能交叉集成 + 全量回归

> **主题**：A×B×C 完整交叉集成 + 边界修复 + 性能优化 + 最终回归
>
> **估算工时**：4.5d

### 任务列表

| # | 任务 | 文件 | 工时 | 依赖 |
|---|------|------|------|------|
| 10-1 | A×C 交叉：协作任务能量消耗 = 单人 ×0.7（协作效率加成） | `useEnergySystem.js` + `useCollabExecution.js` | 0.25d | — |
| 10-2 | B×C 交叉：协作任务适配度 = 参与者加权平均；协作完成后所有参与者获得技能成长 | `useSkillSystem.js` + `useCollabExecution.js` | 0.5d | — |
| 10-3 | C×A 交叉：协作中角色走到走廊后能量恢复暂停（不消耗也不恢复） | `useEnergySystem.js` | 0.25d | — |
| 10-4 | 修复 B-06：`useTaskExecution` RAF 清理完善（递归 rAF ID 更新到 `timersRef`） | `useTaskExecution.js` | 0.25d | — |
| 10-5 | 性能优化：`useCharacterWalk` 走路动画改用 ref + DOM 操作替代 setState (TD-05) | `useCharacterWalk.js` + `Character.jsx` | 0.75d | — |
| 10-6 | 性能优化：Floor 400 div 改为 CSS 棋盘格 `background` (减半 DOM) | `Floor.jsx` | 0.25d | — |
| 10-7 | 预设任务新增依赖示例（T-05→T-06→T-07 链式依赖展示） | `tasks.js` | 0.25d | — |
| 10-8 | 全量回归测试 RG-01~RG-82 + 交叉场景测试 | 测试文档 | 1.5d | 全部 |
| 10-9 | 文档更新：README + CHANGELOG + 架构图 | 文档 | 0.5d | 全部 |

### 验收标准

- [ ] 协作任务中角色能量消耗速率 = 正常 ×0.7
- [ ] 协作完成后参与者技能均成长，成长量按各自公式独立计算
- [ ] 走廊中角色能量值冻结
- [ ] 2 角色同时走路时帧率 ≥ 55 FPS（DOM 操作优化后）
- [ ] Floor 组件 DOM 节点从 400 降至 1
- [ ] 全量 RG-01~RG-82 回归通过
- [ ] 无 console error/warning

### 风险

| 风险 | 概率 | 影响 | 缓解 |
|------|------|------|------|
| 三功能交叉引入未预见的状态竞争 | 中 | 高 | 交叉逻辑全部走单向数据流（A→B, A→C, C→A），避免双向依赖 |
| DOM 操作优化与 React 渲染模型冲突 | 中 | 中 | 只在走路坐标上用 DOM 操作，其他状态仍走 React state |

---

## 技术债务偿还窗口汇总

| 技术债 | 窗口 | 理由 |
|--------|------|------|
| **TD-09 + B-03(QA)：Override 优先级队列重构** | **Round 4** | 功能 A 行为层需要能量系统 override（priority=8），必须在此前完成优先级机制；否则自动咖啡/exhausted 拒绝与彩蛋/任务执行冲突 |
| **TD-01：App.jsx 拆分（3 sub-hooks）** | **Round 6** | 功能 B UI 层新增大量 App.jsx wiring（useSkillSystem + 传递），若不先拆分将使 App.jsx 超过 350 行不可维护；且 Round 9 的 Context 迁移需要清晰的 App 结构作为基础 |
| **TD-07 / TD-02 根因：2s 轮询改 Context** | **Round 9** | 功能 C 协作系统需要实时状态通信（角色是否在走动/执行），2s 延迟不可接受；Context 架构也为后续扩展提供基础 |
| **TD-04 / TD-05：RAF 高频 setState 优化** | **Round 10** | 作为最终性能优化，在所有功能完成后统一处理；减少对开发中功能的干扰 |
| **TD-06：静态桌子双重渲染** | **Round 10** | 随 Floor 优化一起处理，减半 DOM 节点 |
| **TD-08：TaskBoard.css 拆分** | **Round 6** | 随 App.jsx 拆分一起进行，清理 CSS 架构 |
| **B-04：角色重叠偏移** | **Round 3** | 小修复，随精灵视觉工作一起完成 |
| **B-06：RAF 清理完善** | **Round 10** | 在性能优化阶段统一处理 |
| **B-08：overrideSetter 死代码** | **Round 3** | 一行删除，最早清理 |

---

## 风险登记册

### 技术风险

| ID | 风险 | 概率 | 影响 | 缓解措施 | 关联 Round |
|----|------|------|------|----------|-----------|
| R-01 | Override 通道共享导致彩蛋/任务/能量/协作互相覆盖 | **高** | **高** | Round 4 实施优先级队列重构（TD-09）；所有 override 调用方标注 priority | 4, 9 |
| R-02 | App.jsx 拆分引入回归 bug | **中** | **高** | 渐进式拆分 + 全量 RG 回归；每抽一个 sub-hook 立即验证 | 6 |
| R-03 | Context 迁移破坏现有数据流 | **中** | **高** | 保留 props 传递作为降级路径；Context 和 props 可并存过渡 | 9 |
| R-04 | RAF 60FPS setState 在多功能并行时帧率崩溃 | **中** | **中** | Round 10 统一 DOM 操作优化；开发期间监控 Performance tab | 3-9, 10 |
| R-05 | `useTaskExecution` 不支持任务队列，多任务竞争 | **中** | **高** | Round 2 已修复 B-02（双重启动守卫）；Round 8 依赖系统天然引入排队概念 | 8 |
| R-06 | 协作状态机边界爆炸（N 人 × M 状态 × 能量/技能交叉） | **高** | **中** | Round 9 只实现 2 人并行协作 MVP，3 人/顺序模式延后 | 9 |
| R-07 | 走路路径 M1→W 对角线穿越家具（QA B-01） | **低** | **低** | 在 M1 和 W 之间增加中间节点 W1(60,148) | 可选 |

### 产品风险

| ID | 风险 | 概率 | 影响 | 缓解措施 | 关联 Round |
|----|------|------|------|----------|-----------|
| R-08 | 能量系统过于惩罚性，用户感觉角色"不干活" | **中** | **中** | 调优消耗率：初始版本降低 20%；idle 恢复率提高 50%；提供"无限能量"开关 | 4 |
| R-09 | 技能匹配系统让用户觉得"只能用固定角色"，降低自由度 | **中** | **中** | 适配度 <40% 仅显示警告但不阻止；拒绝流程可关闭 | 7 |
| R-10 | 依赖箭头在看板中视觉混乱（10+ 任务时线条交叉） | **中** | **低** | 限制箭头渲染上限 20 条；关键路径高亮帮助聚焦 | 8 |
| R-11 | 协作任务 UI 过于复杂，新用户不理解 | **中** | **中** | 协作模式默认关闭，标记为"高级"；提供预设协作任务作为教程 | 9 |
| R-12 | 功能过多导致首次加载体验下降 | **低** | **中** | 功能按需加载（lazy import）；技能/协作 UI 仅在看板打开时渲染 | 10 |

### 性能风险

| ID | 风险 | 概率 | 影响 | 缓解措施 | 关联 Round |
|----|------|------|------|----------|-----------|
| R-13 | 新增 3 个 Hook + 2 个 Context 后内存占用显著增加 | **低** | **低** | 监控 DevTools Memory tab；所有 Hook 使用 ref 代替高频 state | 全部 |
| R-14 | localStorage 数据损坏/版本不兼容导致崩溃 | **低** | **高** | 所有 localStorage 读取包裹 try-catch + 版本号校验；损坏时 fallback 到默认值 | 5, 全部 |
| R-15 | SVG 箭头重绘在每次任务状态变化时触发，看板卡顿 | **中** | **中** | `useMemo` 缓存箭头计算；只在 `tasks` 数组引用变化时重算 | 8 |
| R-16 | CSS 动画过多（情绪粒子 + 能量闪烁 + 箭头脉冲 + 协作气泡）导致 GPU 占用高 | **低** | **低** | 全部使用 `transform` / `opacity` 动画（GPU 加速）；避免 `box-shadow` / `filter` 动画 | 3, 8, 9 |

---

## 工时汇总

| Round | 功能 | 技术债 | Bug 修复 | QA | 总计 |
|-------|------|--------|----------|-----|------|
| 3 | 2.5d | — | 0.35d | 0.5d | **3.35d** |
| 4 | 2.5d | 1d (Override) | — | 0.5d | **4d** |
| 5 | 3d | — | — | 0.5d | **3.5d** |
| 6 | 3.5d | 1d (App.jsx) | — | 0.5d | **5d** |
| 7 | 2.75d | — | — | 1.25d | **4d** |
| 8 | 4.5d | — | — | 0.5d | **5d** |
| 9 | 4.25d | 1.25d (Context) | — | 0.5d | **6d** |
| 10 | 1d | 1.25d (Perf) | 0.25d | 2d | **4.5d** |
| **合计** | **24d** | **4.5d** | **0.6d** | **6.25d** | **~35.35d** |

> 按单人每周 5 个工作日计算：**约 7 周** · 双人并行可压缩至 **约 4 周**

---

*每一轮迭代都在为下一轮奠基——Round 4 的 override 重构保障了 Round 9 的协作状态机，Round 6 的 App.jsx 拆分使 Round 9 的 Context 迁移成为可能。技术债不是"之后再说"，而是"现在就为未来腾出空间"。* ⚙️🏗️
