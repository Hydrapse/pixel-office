# Pixel Office — 架构改进项目计划

> 版本 v1.0 · PM Agent · 2026-03-16
>
> 输入：ARCHITECTURE.md 第 7 节（P1-P11 改进建议）
>
> 范围：将架构改进建议转化为可执行任务，排入 3 个迭代 Sprint

---

## 一、改进项 → 任务映射总览

ARCHITECTURE.md 共识别 11 项改进建议（P1-P11），按原始优先级分为红/黄/绿三档。
以下将每项拆解为 1-3 个具体可执行任务，共计 **20 个任务**。

| 原编号 | 原优先级 | 改进主题 | 拆解任务数 | 最高任务工作量 |
|--------|----------|----------|-----------|---------------|
| P1 | 🔴 高 | App.jsx 上帝组件拆分 | 3 | L |
| P2 | 🔴 高 | 状态收集从轮询改为响应式 | 2 | M |
| P3 | 🔴 高 | useDialogueSystem effect 重建 | 1 | S |
| P4 | 🟡 中 | TypeScript 渐进引入 | 3 | L |
| P5 | 🟡 中 | 内联样式优化 | 2 | M |
| P6 | 🟡 中 | CSS 命名空间隔离 | 1 | M |
| P7 | 🟡 中 | 测试覆盖 | 3 | L |
| P8 | 🟢 低 | Floor 组件 400 div 优化 | 1 | S |
| P9 | 🟢 低 | ScreensaverBounce 渲染优化 | 1 | S |
| P10 | 🟢 低 | CSS 变量写入方式改进 | 1 | S |
| P11 | 🟢 低 | CharacterSprite 数据驱动化 | 2 | L |

---

## 二、任务详细定义

### 🔴 P1 — App.jsx 上帝组件拆分

> **问题**：App.jsx (267 行) 同时管理 6 个 UI 状态、3 个 hooks、8 个事件处理器、
> 2 秒轮询、对话分发和全部渲染。职责过重，修改任何功能都要碰 App.jsx。

---

#### T-01: 抽取 useCharacterManager Hook

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为开发者，我希望角色 ref 管理、状态收集、事件处理封装在独立 Hook 中，使 App.jsx 只关注顶层编排 |
| **工作量** | **M** |
| **具体产出** | 新建 `src/hooks/useCharacterManager.js` |
| **改动范围** | App.jsx（移出 ~80 行） |
| **验收标准** | 1) `charRefs` 初始化 + `characterStates` 收集逻辑迁入新 Hook<br>2) `handleCharClick` + `handleClosePanel` 迁入<br>3) App.jsx 行数 ≤ 200<br>4) 所有交互功能不变（点击角色弹面板、状态收集给对话/看板） |

**实现要点**：
```javascript
// src/hooks/useCharacterManager.js
export function useCharacterManager(characters) {
  const charRefs = useRef({});
  const [characterStates, setCharacterStates] = useState({});
  const [selectedChar, setSelectedChar] = useState(null);
  const [selectedState, setSelectedState] = useState(null);

  // ... charRefs 初始化
  // ... 状态收集（当前 2s 轮询，T-04 会改为响应式）
  // ... handleCharClick / handleClosePanel

  return {
    charRefs, characterStates,
    selectedChar, selectedState,
    handleCharClick, handleClosePanel,
  };
}
```

---

#### T-02: 抽取 useInteractions Hook

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为开发者，我希望彩蛋/交互相关逻辑（咖啡机、白板、橡皮鸭、旗帜、空闲哈欠、全局点击监听）独立于主应用组件 |
| **工作量** | **M** |
| **具体产出** | 新建 `src/hooks/useInteractions.js` |
| **改动范围** | App.jsx（移出 ~80 行） |
| **验收标准** | 1) 5 个彩蛋相关处理器迁入<br>2) 白板/咖啡机状态管理迁入<br>3) 全局 click listener 迁入<br>4) 所有 5 个彩蛋功能不变 |

**实现要点**：
```javascript
// src/hooks/useInteractions.js
export function useInteractions(charRefs) {
  const [coffeeActive, setCoffeeActive] = useState(false);
  const [whiteboardOpen, setWhiteboardOpen] = useState(false);
  const [duckBounce, setDuckBounce] = useState(false);
  const { trackClick, getIdleTime, resetIdle } = useEasterEggs();

  // ... handleCoffeeClick / handleWhiteboardClick / handleDuckClick
  // ... handleCuckoo / idle yawn effect / global click effect

  return {
    coffeeActive, whiteboardOpen, duckBounce,
    handleCoffeeClick, handleWhiteboardClick, handleCuckoo,
    setWhiteboardOpen, resetIdle,
  };
}
```

---

#### T-03: App.jsx 精简为纯编排层

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为开发者，我打开 App.jsx 只看到 Hook 调用和 JSX 编排，无业务逻辑 |
| **工作量** | **S** |
| **前置依赖** | T-01, T-02 |
| **具体产出** | App.jsx 瘦身至 ~100 行 |
| **验收标准** | 1) App.jsx 仅包含 Hook 调用 + JSX return<br>2) 无事件处理器函数体<br>3) 无 useEffect<br>4) npm run build 通过<br>5) 全功能回归无变化 |

---

### 🔴 P2 — 状态收集从轮询改为响应式

> **问题**：App 每 2s 轮询 charRefs 收集状态，最差有 2s 延迟；
> useTaskBoard 的自动移列可能错过短暂状态。

---

#### T-04: 引入 CharacterStateContext

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为开发者，我希望角色状态变化时立即通知对话系统和任务看板，无 2 秒延迟 |
| **工作量** | **M** |
| **具体产出** | 新建 `src/context/CharacterStateContext.jsx` |
| **改动范围** | App.jsx, Character.jsx, useDialogueSystem.js, useTaskBoard.js |
| **验收标准** | 1) 删除 2s 轮询 setInterval<br>2) useStatusCycle 变更时即时通知 Context<br>3) useDialogueSystem + useTaskBoard 从 Context 读取<br>4) 对话和看板对短暂状态（如 3s 的 found-bug）能正确响应 |

**实现要点**：
```javascript
// src/context/CharacterStateContext.jsx
const CharacterStateContext = createContext({});

export function CharacterStateProvider({ children }) {
  const [states, setStates] = useState({});
  const reportState = useCallback((charId, state) => {
    setStates(prev => prev[charId] === state ? prev : { ...prev, [charId]: state });
  }, []);
  return (
    <CharacterStateContext.Provider value={{ states, reportState }}>
      {children}
    </CharacterStateContext.Provider>
  );
}

export const useCharacterStates = () => useContext(CharacterStateContext);
```

```javascript
// Character.jsx — 在 useStatusCycle 回调中上报
const { reportState } = useCharacterStates();
useEffect(() => { reportState(data.id, currentState); }, [currentState]);
```

---

#### T-05: useStatusCycle 添加 onChange 回调

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为 useStatusCycle 的调用者，我需要在状态变化时得到即时通知，而非手动轮询 |
| **工作量** | **S** |
| **具体产出** | 修改 `src/hooks/useStatusCycle.js` |
| **验收标准** | 1) useStatusCycle 接受可选 `onChange(state)` 回调<br>2) 正常切换和 override 切换都触发回调<br>3) 向下兼容——不传 onChange 行为不变 |

---

### 🔴 P3 — useDialogueSystem effect 重建修复

> **问题**：`findMatches` 的 useCallback 依赖 `characterStates` 对象引用，
> 导致 `scheduleNext` 的 useEffect 反复清除/重建定时器。

---

#### T-06: 将 characterStates 改为 ref 读取

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为系统，对话触发定时器不应因状态收集的引用变化而重建，避免不必要的性能消耗和时序紊乱 |
| **工作量** | **S** |
| **具体产出** | 修改 `src/hooks/useDialogueSystem.js` |
| **验收标准** | 1) `characterStates` 存入 `useRef`，`findMatches` 不再依赖 state<br>2) `scheduleNext` 的 useEffect 依赖数组中不包含 `findMatches`<br>3) 对话触发频率稳定在 30-60s，不出现连续重建<br>4) Chrome DevTools 确认 effect 不频繁重执行 |

**实现要点**：
```javascript
const statesRef = useRef(characterStates);
useEffect(() => { statesRef.current = characterStates; }, [characterStates]);

const findMatches = useCallback(() => {
  const cs = statesRef.current; // 从 ref 读取，不触发重建
  // ... 匹配逻辑
}, []); // 空依赖
```

---

### 🟡 P4 — TypeScript 渐进引入

> **问题**：纯 JS 无类型安全，状态枚举/数据结构拼写错误不会在编译时被发现。

---

#### T-07: Vite + TypeScript 基础配置

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为开发者，我希望项目支持 TypeScript，新文件可以用 .tsx/.ts 编写，旧文件暂不强制迁移 |
| **工作量** | **S** |
| **具体产出** | `tsconfig.json`, `vite.config.ts` (可选), `src/vite-env.d.ts` |
| **验收标准** | 1) `.ts`/`.tsx` 文件可正常编译<br>2) 现有 `.js`/`.jsx` 不报错（`allowJs: true`）<br>3) `npm run build` 通过 |

---

#### T-08: 核心数据类型定义

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为开发者，我希望 `Character`、`StatusState`、`Dialogue`、`Task` 等核心数据结构有明确类型定义，防止拼写错误 |
| **工作量** | **M** |
| **前置依赖** | T-07 |
| **具体产出** | `src/types/index.ts`（或 `src/types/` 目录多文件） |
| **验收标准** | 1) 定义 `Character`, `StatusState`, `StatusIcon`, `Dialogue`, `Task` 类型<br>2) `characters.ts`, `dialogues.ts`, `tasks.ts` 迁移并通过类型检查<br>3) 状态字符串改为联合类型（`type StatusState = 'coding' \| 'debugging' \| ...`） |

**类型示例**：
```typescript
export type StatusState =
  | 'coding' | 'debugging' | 'thinking' | 'idle'
  | 'testing' | 'reviewing' | 'planning' | 'meeting'
  | 'delegating' | 'found-bug'
  | 'need coffee' | 'rubber ducking' | 'please stop poking me';

export interface Character {
  id: 'orion' | 'parker' | 'devon' | 'quinn';
  name: string;
  role: string;
  color: string;
  colorDark: string;
  position: { x: number; y: number };
  states: { state: StatusState; duration: number }[];
  tasks: Partial<Record<StatusState, string>>;
  mood: string;
  efficiency: number;
}
```

---

#### T-09: 核心 Hooks 迁移到 TypeScript

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为开发者，我希望 Hooks 的输入输出有类型标注，IDE 能自动补全返回值 |
| **工作量** | **L** |
| **前置依赖** | T-07, T-08 |
| **具体产出** | 5 个 Hook 文件 `.js` → `.ts` |
| **验收标准** | 1) useStatusCycle, useEasterEggs, useDayNightCycle, useDialogueSystem, useTaskBoard 全部迁移<br>2) 所有参数和返回值有完整类型<br>3) 编译通过，无 `any` 逃生口 |

---

### 🟡 P5 — 内联样式优化

> **问题**：CharacterSprite (251 行) 和 Desk (228 行) 大量内联 style 对象，
> 每次渲染创建新对象，可读性差。

---

#### T-10: 提取静态样式为模块级常量

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为开发者，我希望不依赖 props/state 的固定样式不在每次渲染时重建 |
| **工作量** | **M** |
| **具体产出** | 修改 CharacterSprite.jsx, Desk.jsx |
| **验收标准** | 1) 所有不依赖 props 的 style 对象提取为文件顶部的 `const STYLES = {...}`<br>2) 依赖 props 的样式使用 `useMemo`<br>3) 视觉呈现无变化（像素级一致） |

**示例**：
```javascript
// 提取前（每次渲染新建对象）
<div style={{ position: 'absolute', top: 4 * PX, left: 7 * PX, width: 10 * PX, height: 8 * PX, background: 'var(--skin)' }} />

// 提取后（模块级常量）
const HEAD_STYLE = { position: 'absolute', top: 4 * PX, left: 7 * PX, width: 10 * PX, height: 8 * PX, background: 'var(--skin)' };
<div style={HEAD_STYLE} />
```

---

#### T-11: Furniture 组件样式迁移到 CSS 文件

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为开发者，我希望 Furniture 组件的固定定位和尺寸用 CSS class 表达，JSX 更简洁 |
| **工作量** | **M** |
| **具体产出** | 扩展 Furniture.css，修改 Wall/Floor/Door/Plant 等 |
| **验收标准** | 1) 至少 5 个 Furniture 组件的静态样式迁入 CSS<br>2) JSX 中仅保留依赖 props 的动态样式<br>3) 视觉无变化 |

---

### 🟡 P6 — CSS 命名空间隔离

> **问题**：全局 CSS 类名无隔离，`.code-line`, `.task-card` 等可能未来冲突。

---

#### T-12: 启用 CSS Modules

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为开发者，我希望组件样式自动隔离，无需手动维护全局唯一的类名 |
| **工作量** | **M** |
| **具体产出** | 将 `.css` → `.module.css`，更新所有 `import` 和 `className` 引用 |
| **验收标准** | 1) 至少 Sprint 1 新增的 3 个组件（CodeRain, DialogueBubble, LightingOverlay）迁移到 CSS Modules<br>2) TaskBoard 系列迁移<br>3) 生成的类名含哈希后缀<br>4) 视觉无变化 |

**改动示例**：
```javascript
// 迁移前
import './CodeRain.css';
<div className="code-rain-container">

// 迁移后
import styles from './CodeRain.module.css';
<div className={styles.container}>
```

---

### 🟡 P7 — 测试覆盖

> **问题**：零测试。核心 Hooks 逻辑（状态循环、对话匹配、任务移列）完全依赖手动验证。

---

#### T-13: 测试框架配置

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为开发者，我希望运行 `npm test` 能执行单元测试 |
| **工作量** | **S** |
| **具体产出** | 安装 Vitest + @testing-library/react，配置 `vitest.config.js` |
| **验收标准** | 1) `npm test` 可运行<br>2) 示例测试通过 |

---

#### T-14: 核心 Hooks 单元测试

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为开发者，我希望修改状态循环/对话匹配/任务移列逻辑时，自动化测试能捕捉回归 |
| **工作量** | **L** |
| **前置依赖** | T-13 |
| **具体产出** | `src/hooks/__tests__/` 目录，3 个测试文件 |
| **测试用例覆盖** | |

**useStatusCycle**（~8 用例）：
- 按 timeline 顺序切换状态
- 循环到末尾后回到第 0 项
- setTemporaryOverride 生效
- override 到期后恢复正常状态
- override 期间暂停正常计时
- 组件卸载清理定时器

**useDialogueSystem**（~10 用例）：
- 精确匹配 speaker+target+state 触发
- 通配符 `*` 匹配任意角色/状态
- `$speaker`/`$target` 变量替换
- 5 分钟去重冷却
- BLOCKED_STATES 屏蔽
- 同一时刻最多 1 组对话
- 空 characterStates 不崩溃

**useTaskBoard**（~6 用例）：
- 初始化深拷贝不修改原数据
- triggerState 匹配时 todo → doing
- 离开 triggerState 不回退
- completeTask 移到 done
- stats 正确计算

---

#### T-15: CI 集成（可选）

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为团队，我希望每次 push 自动运行测试 + 构建检查 |
| **工作量** | **S** |
| **具体产出** | `.github/workflows/ci.yml` |
| **验收标准** | 1) PR 自动触发 `npm test` + `npm run build`<br>2) 失败时阻止合并 |

---

### 🟢 P8 — Floor 组件优化

> **问题**：400 个绝对定位 `<div>` 实现棋盘格地板。

---

#### T-16: Floor 改用 CSS 渐变

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为系统，地板渲染应该用 1 个 DOM 节点而非 400 个，减少初始 DOM 复杂度 |
| **工作量** | **S** |
| **具体产出** | 修改 `src/components/Furniture/Floor.jsx` |
| **验收标准** | 1) 地板 DOM 节点从 400+ 减少到 1<br>2) 视觉效果与原版一致（双色棋盘格）<br>3) `image-rendering: pixelated` 仍生效 |

**实现**：
```css
.floor {
  background:
    repeating-conic-gradient(
      var(--floor-light) 0% 25%,
      var(--floor-dark) 25% 50%
    ) 0 0 / 40px 40px;  /* 10*PX × 10*PX 每格 */
}
```

---

### 🟢 P9 — ScreensaverBounce 渲染优化

---

#### T-17: 弹跳方块改用 ref 直接操作 DOM

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为系统，idle 屏保的弹跳方块不应每 125ms 触发 React 重渲染 |
| **工作量** | **S** |
| **具体产出** | 修改 `src/components/CodeRain/CodeRain.jsx` 的 `ScreensaverBounce` |
| **验收标准** | 1) 使用 `useRef` + `element.style.left/top` 直接更新位置<br>2) React DevTools 确认组件不频繁重渲染<br>3) 弹跳效果不变 |

---

### 🟢 P10 — CSS 变量写入改进

---

#### T-18: `--window-sky` 改为 React style prop

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为开发者，我希望所有 DOM 操作都通过 React 声明式模型，不直接操作 `document.documentElement` |
| **工作量** | **S** |
| **具体产出** | 修改 useDayNightCycle.js + Office.jsx |
| **验收标准** | 1) 删除 `document.documentElement.style.setProperty` 调用<br>2) `--window-sky` 通过 Office 容器的 `style` 属性传入<br>3) 窗户颜色变化仍然正确 |

---

### 🟢 P11 — CharacterSprite 数据驱动化

> **问题**：4 组 `switch(characterId)` 散布在 Hair/Eyes/Accessories/Hands 子组件中，
> 新增角色需修改 4 个函数。

---

#### T-19: 设计精灵配置数据结构

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为开发者，我希望通过配置文件新增角色，而不是修改 4 个 switch-case |
| **工作量** | **M** |
| **具体产出** | `src/data/spriteConfig.js` |
| **验收标准** | 1) 4 个角色的头发/眼睛/饰品/手部配置完整定义<br>2) 每个配件为 `{ type, position, size, color }` 结构<br>3) 数据与现有渲染结果一致 |

---

#### T-20: CharacterSprite 重构为配置驱动

| 字段 | 内容 |
|------|------|
| **用户故事** | 作为开发者，我希望 CharacterSprite 根据配置数据渲染，新增第 5 个角色只需加配置 |
| **工作量** | **L** |
| **前置依赖** | T-19 |
| **具体产出** | 重写 CharacterSprite.jsx |
| **验收标准** | 1) 消除所有 `switch(characterId)` 分支<br>2) Hair/Accessories 改为通用 `renderParts(config)` 循环<br>3) 4 个角色视觉完全一致（像素级比对）<br>4) 代码行数 ≤ 原始 251 行 |

---

## 三、Sprint 规划

### 依赖关系图

```
                   ┌── T-01 ──┐
                   │  T-02 ──├──→ T-03 (App 精简)
Sprint A           │          │
(基础重构)         ├── T-04 ──┤
                   │  T-05 ──┤
                   │  T-06    │
                   │  T-07    │
                   └── T-13   ┘

                   ┌── T-08
Sprint B           │  T-09
(质量加固)         │  T-10
                   │  T-11
                   ├── T-12
                   ├── T-14 ─── (依赖 T-13)
                   └── T-18

Sprint C           ┌── T-08 ─── (依赖 T-07)
(进阶优化)         │  T-09
                   ├── T-15 ─── (依赖 T-13, T-14)
                   ├── T-19
                   └── T-20 ─── (依赖 T-19)
```

---

### Sprint A — 基础重构（~2 周）

> **目标**：解决 3 个高优先级架构问题 + 搭建 TS/测试基础设施。
> 完成后 App.jsx 瘦身到 ~100 行，状态收集改为响应式，对话定时器稳定。

| # | 任务 | 原编号 | 工作量 | 依赖 | 可并行 |
|---|------|--------|--------|------|--------|
| T-05 | useStatusCycle 添加 onChange | P2 | **S** | — | ✅ |
| T-06 | useDialogueSystem ref 修复 | P3 | **S** | — | ✅ |
| T-07 | TypeScript 基础配置 | P4 | **S** | — | ✅ |
| T-13 | Vitest 测试框架配置 | P7 | **S** | — | ✅ |
| T-01 | 抽取 useCharacterManager | P1 | **M** | — | ✅ |
| T-02 | 抽取 useInteractions | P1 | **M** | — | ✅ |
| T-04 | CharacterStateContext | P2 | **M** | T-05 | ⚠️ |
| T-03 | App.jsx 精简 | P1 | **S** | T-01, T-02 | ⚠️ |

**并行策略**：
- **Track 1**（架构）：T-01 → T-02 → T-03（串行，前者是后者输入）
- **Track 2**（响应式）：T-05 → T-04（串行）
- **Track 3**（快速修复 + 基建）：T-06, T-07, T-13（可并行，独立无依赖）

**Sprint A 验收**：
- [ ] App.jsx ≤ 100 行
- [ ] 删除 2s 轮询 setInterval
- [ ] useDialogueSystem effect 不频繁重建（DevTools 验证）
- [ ] `tsconfig.json` 存在且 `.ts` 文件可编译
- [ ] `npm test` 可运行（至少 1 个示例测试通过）
- [ ] `npm run build` 通过
- [ ] 全功能回归无变化

---

### Sprint B — 质量加固（~2 周）

> **目标**：核心类型定义 + Hook 测试覆盖 + 样式优化。
> 完成后项目有类型安全基础、核心逻辑有自动化测试、样式更可维护。

| # | 任务 | 原编号 | 工作量 | 依赖 | 可并行 |
|---|------|--------|--------|------|--------|
| T-08 | 核心数据类型定义 | P4 | **M** | T-07 | ✅ |
| T-10 | 静态样式提取为常量 | P5 | **M** | — | ✅ |
| T-11 | Furniture CSS 迁移 | P5 | **M** | — | ✅ |
| T-12 | CSS Modules 启用 | P6 | **M** | — | ✅ |
| T-14 | 核心 Hooks 单元测试 | P7 | **L** | T-13 | ✅ |
| T-16 | Floor CSS 渐变优化 | P8 | **S** | — | ✅ |
| T-17 | ScreensaverBounce ref 优化 | P9 | **S** | — | ✅ |
| T-18 | CSS 变量写入改进 | P10 | **S** | — | ✅ |

**并行策略**：
- **Track 1**（类型）：T-08（依赖 Sprint A 的 T-07）
- **Track 2**（样式）：T-10 + T-11 + T-12（互不依赖，可并行）
- **Track 3**（测试）：T-14（最大任务，独立推进）
- **Track 4**（快速优化）：T-16, T-17, T-18（各 S 号，独立）

**Sprint B 验收**：
- [ ] `src/types/index.ts` 定义 ≥5 个核心类型
- [ ] `characters.ts`, `dialogues.ts`, `tasks.ts` 通过 TS 编译
- [ ] CharacterSprite / Desk 无渲染内新建 style 对象
- [ ] ≥4 个组件使用 CSS Modules
- [ ] `npm test` 通过 ≥24 个用例（3 Hook × ~8 用例）
- [ ] Floor DOM 节点 ≤ 5 个
- [ ] ScreensaverBounce 渲染次数 ≤ 1/min（DevTools 验证）

---

### Sprint C — 进阶优化（~1.5 周）

> **目标**：Hooks 迁移到 TS + CharacterSprite 数据驱动 + CI。
> 完成后项目具备可持续演进的架构基础。

| # | 任务 | 原编号 | 工作量 | 依赖 | 可并行 |
|---|------|--------|--------|------|--------|
| T-09 | Hooks 迁移到 TypeScript | P4 | **L** | T-08 | ✅ |
| T-19 | 精灵配置数据结构 | P11 | **M** | — | ✅ |
| T-20 | CharacterSprite 数据驱动重构 | P11 | **L** | T-19 | ⚠️ |
| T-15 | CI 集成 | P7 | **S** | T-13, T-14 | ✅ |

**并行策略**：
- **Track 1**（TS 收尾）：T-09
- **Track 2**（精灵重构）：T-19 → T-20（串行）
- **Track 3**（CI）：T-15

**Sprint C 验收**：
- [ ] 5 个 Hook 文件全部为 `.ts`，无 `any`
- [ ] `spriteConfig.js` 数据完整
- [ ] CharacterSprite 无 `switch(characterId)` 分支
- [ ] 新增第 5 个角色仅需修改配置文件（验证方式：添加测试角色数据）
- [ ] GitHub Actions CI 绿灯

---

## 四、风险与缓解

| # | 风险 | 概率 | 影响 | 缓解措施 |
|---|------|------|------|----------|
| R1 | App.jsx 拆分导致 props drilling 增多 | 中 | 中 | T-04 引入 Context 解决；拆分粒度控制在 2 个新 Hook |
| R2 | CSS Modules 迁移遗漏样式导致视觉异常 | 中 | 高 | 逐组件迁移 + 每个组件迁移后截图对比 |
| R3 | TypeScript 迁移破坏现有构建 | 低 | 高 | `allowJs: true` + `strict: false` 起步，渐进收紧 |
| R4 | CharacterSprite 数据驱动后视觉不一致 | 中 | 高 | T-20 必须像素级对比截图，四角色逐一验证 |
| R5 | 测试用例编写耗时超预期 | 高 | 低 | T-14 先覆盖核心路径（~60%），后续迭代补充边界用例 |
| R6 | Context 引入导致不必要的重渲染 | 低 | 中 | CharacterStateContext 的 states 对象用 shallow compare + 按 ID 拆分更新 |

---

## 五、度量指标

| 指标 | Sprint A 前（当前） | Sprint C 后（目标） |
|------|---------------------|---------------------|
| App.jsx 行数 | 267 | ≤ 100 |
| TypeScript 覆盖率 | 0% | ≥ 60%（数据文件 + Hooks） |
| 自动化测试用例数 | 0 | ≥ 24 |
| 核心 Hook 测试覆盖 | 0/5 | 3/5（useStatusCycle + useDialogueSystem + useTaskBoard） |
| CSS Modules 组件比例 | 0% | ≥ 40%（新增组件全部 + TaskBoard） |
| Floor DOM 节点数 | 400 | 1 |
| `npm run build` 时间 | ~500ms | ≤ 600ms（TS 增量可忽略） |

---

## 六、时间线总览

```
Week 1          Week 2          Week 3          Week 4          Week 5
├──── Sprint A ────────────┤├──── Sprint B ────────────┤├─ Sprint C ──┤
  T-05,T-06,T-07,T-13        T-08,T-10,T-11,T-12        T-09
  T-01,T-02                   T-14 (L)                    T-19,T-20
  T-04                        T-16,T-17,T-18              T-15
  T-03
```

**总工时估算**：

| 尺寸 | 任务数 | 单任务估算 | 小计 |
|------|--------|-----------|------|
| S | 9 | 0.5-1d | ~6d |
| M | 8 | 2-3d | ~18d |
| L | 3 | 4-5d | ~13d |
| **合计** | **20** | — | **~37 人天 ≈ 5-6 周单人 / 2-3 周双人** |

---

*好的架构不是一次性设计出来的，是一步步重构出来的。* 🧱
