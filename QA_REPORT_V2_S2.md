# QA 验收报告 — Sprint 2 (F-V2-04 任务看板)

> **版本** v1.0 · QA Agent · 2026-03-16
>
> 审查范围：F-V2-04 任务看板
>
> 审查方式：静态代码审查（逐文件、逐行对照 FEATURES_V2_SPEC.md 验收标准）+ 构建验证

---

## 测试概要

| 指标 | 值 |
|------|-----|
| 审查文件数 | 9（新增 6 + 修改 3） |
| 验收标准总数 | 7（AC-1 ~ AC-7） |
| ✅ 通过 | 5 |
| ⚠️ 部分通过/小问题 | 2 |
| ❌ 未通过/缺失 | 0 |
| Bug 数量 | 6（Critical 0 · Major 1 · Minor 3 · Cosmetic 2） |
| 构建状态 | ✅ `vite build` 通过（73 模块，398ms） |

**总体评价**：F-V2-04 任务看板核心功能完整实现，三栏布局、卡片样式、状态联动、详情弹窗、进度条、关闭交互、长按彩蛋全部到位。代码结构清晰，hooks 封装合理，与 Sprint 1 功能（日夜光照 / 代码雨 / 对话系统）兼容良好。存在 1 个 Major 偏差（打开动画未从白板位置展开）和若干 Minor/Cosmetic 问题，无 Critical bug，**建议通过验收后安排一轮 Minor 修复**。

---

## 文件清单

| 文件 | 类型 | 行数（约） | 说明 |
|------|------|-----------|------|
| `src/data/tasks.js` | 新增 | 75 | 9 张任务卡 + 列元数据 |
| `src/hooks/useTaskBoard.js` | 新增 | 65 | 状态联动 + 列管理 |
| `src/components/TaskBoard/TaskBoard.jsx` | 新增 | 85 | 看板 overlay 主容器 |
| `src/components/TaskBoard/TaskCard.jsx` | 新增 | 30 | 单张卡片组件 |
| `src/components/TaskBoard/TaskDetail.jsx` | 新增 | 60 | 卡片详情弹窗 |
| `src/components/TaskBoard/TaskBoard.css` | 新增 | 260 | 全部样式 + 动画 |
| `src/App.jsx` | 修改 | 190 | 集成 hook + overlay + 长按检测 |
| `src/components/Office/Office.jsx` | 修改 | 55 | 事件透传 |
| `src/components/Furniture/Whiteboard.jsx` | 修改 | 50 | mouseDown/Up/Leave 事件 |

---

## 验收标准逐条审查

### AC-1：点击白板弹出三栏看板，从白板位置缩放展开

**结果：⚠️ 部分通过**

| 子项 | 状态 | 说明 |
|------|------|------|
| 点击白板弹出看板 | ✅ | `App.jsx` 中 `handleWhiteboardClick` 正确设置 `setTaskBoardOpen(true)` |
| 三栏布局 | ✅ | `COLUMNS` 定义 todo/doing/done，`TaskBoard.jsx` 通过 `flex` 渲染三列 |
| 从白板位置缩放展开 | ⚠️ | 动画为 `scale(0.7)→scale(1)` 居中弹出（`@keyframes tbPop`），并非规格要求的"从白板位置 `scale(0)→scale(1)`"。缺少从白板坐标起始的 transform-origin 定位 → **见 B01** |

**代码路径**：
- `Whiteboard.jsx` → `onClick` → `App.jsx handleWhiteboardClick` → `setTaskBoardOpen(true)`
- `TaskBoard.jsx` 渲染 `taskboard-overlay` (fixed 全屏遮罩) + `taskboard-popup` (居中弹窗)

---

### AC-2：至少 9 张任务卡片，分布在三列中

**结果：✅ 通过**

| 子项 | 状态 | 说明 |
|------|------|------|
| 9 张任务卡 | ✅ | `tasks.js` 定义 T-01 ~ T-09，共 9 张 |
| Done 列 4 张 | ✅ | T-01(devon) T-02(parker) T-03(orion) T-04(quinn) |
| Todo 列 5 张 | ✅ | T-05~T-09，其中 4 张有 `triggerState` 联动 |
| Doing 列初始 0 张 | ✅ | 无任务初始在 doing 列，通过状态联动自动流入 |
| 卡片角色色条 | ✅ | `TaskCard` 读取 `CHARACTERS` 的 `color` 字段，渲染 4px 宽色条 |
| 优先级标记 | ✅ | `priority === 'high'` 时显示红色 `!` 标记 |
| 任务数据完整 | ✅ | 每张卡含 id/title/assignee/column/priority/detail/estimate |

**数据验证**：

| 任务 ID | 标题 | 负责人 | 初始列 | 优先级 | triggerState |
|---------|------|--------|--------|--------|-------------|
| T-01 | 搭建项目脚手架 | devon | done | high | — |
| T-02 | 设计像素调色板 | parker | done | high | — |
| T-03 | 分配 Sprint 任务 | orion | done | high | — |
| T-04 | 编写测试计划 | quinn | done | medium | — |
| T-05 | 实现精灵动画组件 | devon | todo | high | coding |
| T-06 | Bug 回归验证 | quinn | todo | high | testing |
| T-07 | 撰写需求文档 v2 | parker | todo | medium | planning |
| T-08 | 部署上线 | orion | todo | medium | reviewing |
| T-09 | 响应式布局适配 | devon | todo | low | — |

与规格完全一致 ✅

---

### AC-3：Devon coding 时 T-05 自动从待办滑到进行中（0.5s 动画）

**结果：✅ 通过**

| 子项 | 状态 | 说明 |
|------|------|------|
| 状态监听 | ✅ | `App.jsx` 每 2s 轮询收集 `characterStates`，传入 `useTaskBoard` |
| 联动触发 | ✅ | `useTaskBoard` 的 `useEffect` 比较 `prevStatesRef` 与当前状态，当 assignee 进入 `triggerState` 时移列 |
| 单向流转 | ✅ | 仅 `todo→doing`，离开 triggerState 不回退（符合规格） |
| 动画标记 | ✅ | 移列时设 `_animating: true`，600ms 后清除 |
| 卡片动画 | ✅ | `.task-card` 的 `transition: all 0.5s ease-in-out` + `.task-card-animating` 的 `@keyframes taskMove` |
| 4 组联动 | ✅ | T-05(devon/coding), T-06(quinn/testing), T-07(parker/planning), T-08(orion/reviewing) |

**逻辑审查**：`useTaskBoard` 的 `prevStatesRef` 初始为 `{}`，首次状态收集时 `prev[assignee]` 为 `undefined`。若角色在页面加载时已处于 triggerState，第一次比较 `undefined !== triggerState` 为 true，任务会正确移入 doing 列。边界场景处理正确。

---

### AC-4：点击卡片弹出详情面板，显示完整信息

**结果：✅ 通过**

| 子项 | 状态 | 说明 |
|------|------|------|
| 点击触发 | ✅ | `TaskCard onClick` → `TaskBoard handleCardClick` → `setSelectedTask(task)` |
| 详情内容 | ✅ | TaskDetail 显示：task ID、标题、负责人（emoji + name + role）、详情、预估时间、状态 |
| 标记完成按钮 | ✅ | `task.column !== 'done'` 时显示，点击调用 `onComplete(task.id)` → 移到 done 列 |
| 关闭按钮 | ✅ | "✕ 关闭" 按钮调用 `onClose` |
| 内嵌弹窗 | ✅ | `task-detail-backdrop` 使用 `position: absolute` 在看板内部定位（不离开看板） |
| 角色色标 | ✅ | header borderColor 使用角色主色 |

**尺寸偏差**：规格要求 200×120px，实现为 220px 宽度无固定高度 → **见 B02**

---

### AC-5：底部进度条百分比 = done 数 / 总数，实时更新

**结果：✅ 通过**

| 子项 | 状态 | 说明 |
|------|------|------|
| 百分比计算 | ✅ | `useTaskBoard` 中 `percent = Math.round((doneCount / total) * 100)` |
| 初始值 | ✅ | 4 done / 9 total = 44%（与规格示意图一致） |
| 实时更新 | ✅ | `completeTask` 或状态联动后 stats 重新计算 |
| CSS 动画 | ✅ | `.taskboard-progress-fill` 有 `transition: width 0.5s ease` |
| 样式 | ✅ | 12px 高度，`#2A2A4E` 背景，`#2ECC71` 填充，2px solid #444 边框 |
| 像素风圆角 | ✅ | clip-path polygon 裁剪 |

---

### AC-6：ESC / ✕ / 外部点击关闭看板

**结果：✅ 通过**

| 子项 | 状态 | 说明 |
|------|------|------|
| ESC 键 | ✅ | `TaskBoard useEffect` 监听 `keydown`，ESC 时优先关闭详情弹窗，再关闭看板 |
| ✕ 按钮 | ✅ | `taskboard-close` 按钮 `onClick={onClose}` |
| 外部点击 | ✅ | `taskboard-overlay` 的 `onClick={onClose}` + `taskboard-popup` 的 `e.stopPropagation()` |
| 详情弹窗独立关闭 | ✅ | ESC 优先关闭 `selectedTask`；backdrop 点击也关闭详情 |

**层级正确**：ESC 的优先级设计合理——先关详情，再关看板，不会一次全关。

---

### AC-7：长按白板仍可触发原版 TODO 彩蛋

**结果：⚠️ 部分通过**

| 子项 | 状态 | 说明 |
|------|------|------|
| 长按检测 | ✅ | `handleWhiteboardMouseDown` 设 600ms 定时器，到期设 `wbLongRef=true` + 打开 WhiteboardOverlay |
| 正常点击不受影响 | ✅ | mouseUp 清除定时器，click 检查 `!wbLongRef.current` → 打开 TaskBoard |
| mouseLeave 清理 | ✅ | `Whiteboard.jsx` 的 `onMouseLeave={onMouseUp}` 正确取消未完成长按 |
| 长按阈值 | ⚠️ | 实现为 600ms，规格未明确定义阈值，但 600ms 是合理的交互阈值 |
| 触摸设备兼容 | ⚠️ | 仅监听 mouseDown/mouseUp，未处理 touchStart/touchEnd → **见 B03** |

**时序分析**：
```
正常点击：mouseDown → (< 600ms) → mouseUp (清除 timer) → click → TaskBoard 打开 ✅
长按：mouseDown → (600ms timer fires) → longRef=true + WhiteboardOverlay → mouseUp → click → longRef 阻止 TaskBoard ✅
拖离：mouseDown → (< 600ms) → mouseLeave → onMouseUp 清除 timer → 无事发生 ✅
```

---

## Bug 列表

### B01 · Major — 看板打开动画未从白板位置展开

| 属性 | 值 |
|------|-----|
| 严重度 | Major |
| 文件 | `TaskBoard.css` |
| 规格要求 | "从白板位置 `scale(0)` → `scale(1)`，300ms ease-out" |
| 实际行为 | 从屏幕中心 `scale(0.7)` → `scale(1)`，300ms ease-out |
| 影响 | 视觉上不是从白板"展开"，而是居中弹出，失去空间关联感 |
| 修复建议 | 1) 将 `@keyframes tbPop` 起始值改为 `scale(0)` 2) 将白板的屏幕坐标传入 TaskBoard，设置 `transform-origin` 为白板中心位置 3) 可通过 CSS 自定义属性 `--wb-x` / `--wb-y` 动态注入 |

### B02 · Cosmetic — TaskDetail 尺寸偏离规格

| 属性 | 值 |
|------|-----|
| 严重度 | Cosmetic |
| 文件 | `TaskBoard.css` `.task-detail` |
| 规格要求 | 200×120px |
| 实际行为 | 220px 宽度，高度自适应内容（实际约 ~180px） |
| 影响 | 纯视觉偏差，不影响功能。高度自适应实际上更合理 |
| 修复建议 | 将 width 调整为 200px，或保持 220px 并更新规格 |

### B03 · Minor — 长按彩蛋缺少触摸设备支持

| 属性 | 值 |
|------|-----|
| 严重度 | Minor |
| 文件 | `Whiteboard.jsx`、`App.jsx` |
| 规格要求 | 未明确，但项目有移动端适配计划（T-09） |
| 实际行为 | 仅监听 `mouseDown/mouseUp`，触摸设备无法触发长按 |
| 影响 | 移动端用户无法访问原版 TODO 彩蛋（但可正常打开 TaskBoard） |
| 修复建议 | 在 `Whiteboard.jsx` 补充 `onTouchStart`/`onTouchEnd` 事件 |

### B04 · Minor — TaskCard 尺寸未按规格固定

| 属性 | 值 |
|------|-----|
| 严重度 | Minor |
| 文件 | `TaskBoard.css` `.task-card` |
| 规格要求 | 每张卡片 `width: 130px; height: 28px` |
| 实际行为 | 宽度由列宽 `flex: 1` 撑开（约 140px），高度由内容撑开（约 32px） |
| 影响 | 自适应布局实际上提供了更好的可读性，但偏离规格 |
| 修复建议 | 可保持当前自适应方案，更新规格说明即可 |

### B05 · Minor — characterStates 轮询间隔可能延迟联动

| 属性 | 值 |
|------|-----|
| 严重度 | Minor |
| 文件 | `App.jsx` |
| 说明 | 角色状态通过 `setInterval(collectStates, 2000)` 每 2 秒收集一次 |
| 影响 | 角色进入 triggerState 后，卡片移列最多延迟 2 秒。对于 UI 动画而言，这个延迟可被感知 |
| 修复建议 | 可接受——2 秒延迟在看板场景下不明显。若需更灵敏，可改为事件驱动（通过 ref callback 或 context） |

### B06 · Cosmetic — 看板 overlay 背景透明度偏差

| 属性 | 值 |
|------|-----|
| 严重度 | Cosmetic |
| 文件 | `TaskBoard.css` `.taskboard-popup` |
| 规格要求 | 背景 `#1A1A2E` opacity 0.95 |
| 实际行为 | 使用 `var(--panel-bg, #1A1A2E)` 但无 opacity 设置（默认 1.0） |
| 影响 | 背景完全不透明，看不到底层办公室场景的微弱透出 |
| 修复建议 | 添加 `opacity: 0.95` 或改用 `rgba(26, 26, 46, 0.95)` 作为 background |

---

## 代码质量审查

### 架构设计 ✅

| 项目 | 评价 |
|------|------|
| 职责分离 | ✅ 数据（tasks.js）、逻辑（useTaskBoard.js）、展示（TaskBoard/TaskCard/TaskDetail）三层清晰 |
| Hook 封装 | ✅ `useTaskBoard` 接受 `characterStates` 输入，返回 tasks/stats/actions，无副作用泄漏 |
| 组件拆分 | ✅ 主容器 / 卡片 / 详情三组件，各司其职 |
| 事件冒泡 | ✅ 正确使用 `e.stopPropagation()` 防止 overlay 误关闭 |

### 像素风一致性审查

| 项目 | 状态 | 说明 |
|------|------|------|
| 4px 像素网格 | ✅ | 色条 4px，间距 4/8/12px，clip-path 拐点 2/4px，进度条 12px 高 |
| clip-path 像素圆角 | ✅ | popup/column/card/detail 均使用 polygon 裁剪实现像素风圆角 |
| Press Start 2P 字体 | ✅ | 全部文字使用 `'Press Start 2P', monospace`，字号 5-10px 分级 |
| 调色板 | ✅ | 使用项目统一的 `#1A1A2E`/`#2A2A4E`/`#444`/`#FFD700`/`#2ECC71` 等色值 |
| 角色色系 | ✅ | 通过 `CHARACTERS` 的 `color` 字段，色条/角色名/详情 header 颜色统一 |
| 动画风格 | ✅ | `taskSlideIn`/`taskMove`/`tbPop` 动画时长适当，像素位移使用整数 px |

### 性能考量

| 项目 | 状态 | 说明 |
|------|------|------|
| 渲染优化 | ✅ | `useTaskBoard` 返回相同引用避免无变更 re-render（`changed ? updated : currentTasks`） |
| useCallback | ✅ | `handleCardClick`/`handleComplete` 使用 `useCallback` 包裹 |
| _animating 清理 | ✅ | 600ms 定时器清除动画标记，避免持续重渲染 |
| 事件监听清理 | ✅ | ESC 键监听在 useEffect cleanup 中正确移除 |

---

## 回归测试

### Sprint 1 功能兼容性

| 功能 | 状态 | 说明 |
|------|------|------|
| F-V2-01 日夜光照 | ✅ | `LightingOverlay` z-index: 200，TaskBoard z-index: 500，层级不冲突 |
| F-V2-02 代码雨 | ✅ | CodeRain 组件独立于 TaskBoard，Devon 状态正常读取 |
| F-V2-03 对话系统 | ✅ | `useDialogueSystem` 与 `useTaskBoard` 共享同一 `characterStates`，互不干扰 |
| InfoPanel | ✅ | TaskBoard 为 `position: fixed` overlay，不影响 Office 内的 InfoPanel |
| 彩蛋系统 | ✅ | 咖啡机点击、鸭子彩蛋、Orion 连点、idle 打哈欠均保持正常 |
| WhiteboardOverlay | ✅ | 长按仍可触发原版 TODO，正常点击改为打开 TaskBoard |

### 构建验证

| 项目 | 状态 |
|------|------|
| `vite build` | ✅ 73 模块，398ms，无 warning |
| 新增模块 | ✅ tasks.js, useTaskBoard.js, TaskBoard.jsx, TaskCard.jsx, TaskDetail.jsx, TaskBoard.css 均被正确打包 |
| import 依赖 | ✅ 所有 import 路径正确，`CHARACTERS` 从 `../../data/characters` 引用 |

---

## 总结

### 按严重度分布

| 严重度 | 数量 | 编号 |
|--------|------|------|
| Critical | 0 | — |
| Major | 1 | B01 |
| Minor | 3 | B03, B04, B05 |
| Cosmetic | 2 | B02, B06 |

### 修复优先级建议

| 优先级 | Bug | 建议 |
|--------|-----|------|
| P1 — 本轮修复 | B01 | 修改动画起点为 scale(0) + 白板 transform-origin |
| P1 — 本轮修复 | B06 | 添加 opacity: 0.95 |
| P2 — 下轮修复 | B03 | 添加触摸事件支持（与 T-09 移动端适配一起做） |
| P3 — 可选 | B02, B04 | 尺寸微调或更新规格说明 |
| P3 — 可选 | B05 | 2s 轮询延迟可接受，后续可优化为事件驱动 |

### 验收结论

> **✅ 有条件通过** — F-V2-04 任务看板核心功能完整，代码质量良好，与 Sprint 1 兼容。
> 
> 建议修复 B01（动画起点）和 B06（透明度）后合入主线。
> 其余 Minor/Cosmetic 问题不阻塞发布，可在后续迭代中处理。

---

*每张卡片的流转，都是像素世界里一次真实的交付。* 📋✨
