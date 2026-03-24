# App.jsx 复杂度分析报告

> 分析时间：2026-03-17  
> 文件路径：`src/App.jsx`

---

## 一、量化指标统计

| 指标 | 数量 |
|------|------|
| **总行数** | 304 |
| **useState 调用** | 10 |
| **useEffect 调用** | 3 |
| **useCallback 调用** | 8 |
| **useRef 调用** | 4 |
| **自定义 Hook 调用** | 7 |

### 1. useState（10 个）

| # | 状态变量 | 用途 |
|---|---------|------|
| 1 | `selectedChar` | 选中的角色数据 |
| 2 | `selectedState` | 选中角色的状态 |
| 3 | `overrideSetter` | 角色状态覆盖函数 |
| 4 | `whiteboardOpen` | 白板覆盖层开关 |
| 5 | `taskBoardOpen` | 任务面板开关 |
| 6 | `taskBoardOrigin` | 任务面板动画原点 |
| 7 | `coffeeActive` | 咖啡机激活状态 |
| 8 | `duckBounce` | 鸭子弹跳彩蛋 |
| 9 | `yawnActive` | 打哈欠彩蛋 |
| 10 | `characterStates` | 角色状态集合 |

### 2. useEffect（3 个）

| # | 用途 | 依赖项 |
|---|------|--------|
| 1 | 空闲打哈欠检测（30s 无操作） | `[getIdleTime, yawnActive]` |
| 2 | 定时收集角色状态（2s 轮询） | `[]` |
| 3 | 全局点击事件监听（鸭子/旗帜彩蛋） | `[handleDuckClick, resetIdle]` |

### 3. useCallback（8 个）

| # | 函数名 | 用途 |
|---|--------|------|
| 1 | `handleCharClick` | 角色点击处理（含 Orion 连击彩蛋） |
| 2 | `handleClosePanel` | 关闭信息面板 |
| 3 | `handleCoffeeClick` | 咖啡机点击（全员补能量） |
| 4 | `handleWhiteboardClick` | 白板点击（打开任务面板） |
| 5 | `handleWhiteboardMouseDown` | 白板长按开始 |
| 6 | `handleWhiteboardMouseUp` | 白板长按结束 |
| 7 | `handleDuckClick` | 鸭子彩蛋点击 |
| 8 | `handleCuckoo` | 布谷鸟钟彩蛋 |

### 4. useRef（4 个）

| # | 引用名 | 用途 |
|---|--------|------|
| 1 | `charRefs` | 角色组件引用集合 |
| 2 | `idleTimerRef` | 空闲检测定时器 |
| 3 | `wbTimerRef` | 白板长按定时器 |
| 4 | `wbLongRef` | 白板长按标记 |

### 5. 自定义 Hook（7 个）

| # | Hook 名称 | 来源 |
|---|-----------|------|
| 1 | `useEasterEggs` | `./hooks/useEasterEggs` |
| 2 | `useDayNightCycle` | `./hooks/useDayNightCycle` |
| 3 | `useDialogueSystem` | `./hooks/useDialogueSystem` |
| 4 | `useTaskBoard` | `./hooks/useTaskBoard` |
| 5 | `useEnergySystem` | `./hooks/useEnergySystem` |
| 6 | `useCharacterWalk` | `./hooks/useCharacterWalk` |
| 7 | `useTaskExecution` | `./hooks/useTaskExecution` |

### 6. JSX 最大嵌套深度：**4 层**

```
div.app                          (1)
  └─ Office                      (2)
       └─ CHARACTERS.map(...)    (3)
            └─ CharacterWithRef  (4)
```

---

## 二、复杂度评估

### 综合评分

| 维度 | 评级 | 说明 |
|------|------|------|
| 状态数量 | ⚠️ 偏高 | 10 个 useState，部分可合并 |
| 回调数量 | ⚠️ 偏高 | 8 个 useCallback，职责分散 |
| 自定义 Hook | ✅ 良好 | 核心逻辑已抽离到 7 个 Hook |
| JSX 结构 | ✅ 良好 | 嵌套仅 4 层，结构清晰 |
| 总行数 | ✅ 可接受 | 304 行，尚未爆炸但已接近上限 |
| 职责单一性 | ⚠️ 需改进 | 同时管理 UI 面板、彩蛋、交互事件 |

### 核心问题

1. **状态过于集中**：10 个 useState + 4 个 useRef 全部堆积在一个组件中
2. **彩蛋逻辑与核心 UI 混杂**：鸭子、布谷鸟、空闲哈欠等彩蛋逻辑占据约 60 行
3. **白板交互逻辑较复杂**：click + mouseDown/mouseUp 长按检测应封装

---

## 三、拆分建议

### 建议 1：提取 `useInteractionHandlers` Hook

将 `handleCharClick`、`handleClosePanel` 和相关的 `selectedChar` / `selectedState` / `overrideSetter` 状态封装为一个自定义 Hook。

```js
// hooks/useCharacterSelection.js
export function useCharacterSelection(trackClick, resetIdle, charRefs) {
  const [selectedChar, setSelectedChar] = useState(null);
  const [selectedState, setSelectedState] = useState(null);
  const [overrideSetter, setOverrideSetter] = useState(null);
  // handleCharClick, handleClosePanel ...
  return { selectedChar, selectedState, overrideSetter, handleCharClick, handleClosePanel };
}
```

**效果**：减少 3 个 useState + 2 个 useCallback

### 建议 2：提取 `useWhiteboardInteraction` Hook

将白板的 click / mouseDown / mouseUp 长按逻辑和 `whiteboardOpen` / `taskBoardOpen` / `taskBoardOrigin` 状态封装。

```js
// hooks/useWhiteboardInteraction.js
export function useWhiteboardInteraction(resetIdle) {
  const [whiteboardOpen, setWhiteboardOpen] = useState(false);
  const [taskBoardOpen, setTaskBoardOpen] = useState(false);
  const [taskBoardOrigin, setTaskBoardOrigin] = useState(null);
  // wbTimerRef, wbLongRef, handlers ...
  return { whiteboardOpen, taskBoardOpen, taskBoardOrigin, setWhiteboardOpen, setTaskBoardOpen, handlers };
}
```

**效果**：减少 3 个 useState + 2 个 useRef + 3 个 useCallback

### 建议 3：提取 `useOfficeEasterEggs` Hook

将鸭子弹跳、布谷鸟、空闲打哈欠、全局点击监听等彩蛋逻辑统一封装。

```js
// hooks/useOfficeEasterEggs.js
export function useOfficeEasterEggs(charRefs, resetIdle, getIdleTime) {
  const [coffeeActive, setCoffeeActive] = useState(false);
  const [duckBounce, setDuckBounce] = useState(false);
  const [yawnActive, setYawnActive] = useState(false);
  // handleCoffeeClick, handleDuckClick, handleCuckoo, idle useEffect ...
  return { coffeeActive, duckBounce, yawnActive, handleCoffeeClick, handleDuckClick, handleCuckoo };
}
```

**效果**：减少 3 个 useState + 3 个 useCallback + 2 个 useEffect

### 建议 4：提取 `<OfficeOverlays>` 组件

将 TaskBoard、WhiteboardOverlay、鸭子气泡等条件渲染逻辑提取为独立组件，简化 App 的 JSX。

---

## 四、拆分后预期效果

| 指标 | 当前 | 拆分后 |
|------|------|--------|
| App.jsx useState | 10 | **1**（characterStates） |
| App.jsx useCallback | 8 | **0** |
| App.jsx useEffect | 3 | **1**（收集角色状态） |
| App.jsx useRef | 4 | **1**（charRefs） |
| App.jsx 行数 | 304 | **~100** |
| 自定义 Hook 总数 | 7 | **10**（+3 新 Hook） |

### 总结

App.jsx 当前处于「可维护但即将失控」的临界点。核心游戏逻辑已通过 7 个自定义 Hook 良好拆分，但 **UI 交互层**（面板选择、白板交互、彩蛋触发）仍全部堆积在 App 中。建议优先执行**建议 1-3**，将 App 精简为纯粹的「组合层」，仅负责组装 Hook 和渲染组件树。
