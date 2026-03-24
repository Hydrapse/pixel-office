/**
 * Task board data — predefined tasks for the AI team kanban.
 * Each task has: id, title, assignee, column, priority, detail, estimate.
 * triggerState: when the assignee enters this state, task auto-moves to 'doing'.
 */

export const TASKS = [
  // ===== Done =====
  {
    id: 'T-01',
    title: '搭建项目脚手架',
    assignee: 'devon',
    column: 'done',
    priority: 'high',
    detail: 'Vite + React 18 初始化，ESLint 配置完成',
    estimate: '2h',
  },
  {
    id: 'T-02',
    title: '设计像素调色板',
    assignee: 'parker',
    column: 'done',
    priority: 'high',
    detail: '完成 DESIGN.md 全部色值定义',
    estimate: '3h',
  },
  {
    id: 'T-03',
    title: '分配 Sprint 任务',
    assignee: 'orion',
    column: 'done',
    priority: 'high',
    detail: '4 人任务分配 + timeline 确认',
    estimate: '1h',
  },
  {
    id: 'T-04',
    title: '编写测试计划',
    assignee: 'quinn',
    column: 'done',
    priority: 'medium',
    detail: 'R1 测试用例全覆盖',
    estimate: '4h',
  },

  // ===== Todo (with triggerState for auto-move to doing) =====
  {
    id: 'T-05',
    title: '实现精灵动画组件',
    assignee: 'devon',
    column: 'todo',
    priority: 'high',
    triggerState: 'coding',
    detail: 'CharacterSprite 4 状态帧动画',
    estimate: '8h',
  },
  {
    id: 'T-06',
    title: 'Bug 回归验证',
    assignee: 'quinn',
    column: 'todo',
    priority: 'high',
    triggerState: 'testing',
    detail: 'R2 全量回归测试',
    estimate: '4h',
  },
  {
    id: 'T-07',
    title: '撰写需求文档 v2',
    assignee: 'parker',
    column: 'todo',
    priority: 'medium',
    triggerState: 'planning',
    detail: 'v2 功能 PRD 编写',
    estimate: '6h',
  },
  {
    id: 'T-08',
    title: '部署上线',
    assignee: 'orion',
    column: 'todo',
    priority: 'medium',
    triggerState: 'reviewing',
    detail: 'Vercel / GitHub Pages 部署',
    estimate: '2h',
  },
  {
    id: 'T-09',
    title: '响应式布局适配',
    assignee: 'devon',
    column: 'todo',
    priority: 'low',
    detail: '移动端适配优化',
    estimate: '8h',
  },
];

/** Column metadata */
export const COLUMNS = [
  { id: 'todo',  label: '📥 待办',   icon: '📥' },
  { id: 'doing', label: '🔨 进行中', icon: '🔨' },
  { id: 'done',  label: '✅ 完成',   icon: '✅' },
];
