# Energy System QA Report

**审查日期**: 2026-03-17  
**审查范围**: `useEnergySystem` hook, `EnergyBar` 组件, Character/App 集成  
**状态**: ✅ 整体质量良好，发现 3 个 Bug + 4 个改进建议

---

## 1. 数值正确性

### 1.1 ENERGY_RATES 覆盖度 — ✅ 完整

共定义 **16 种状态**，覆盖了所有角色状态和特殊事件：

| 状态 | 速率 | 来源 |
|------|------|------|
| coding | -0.25 | Devon 常规 |
| debugging | -0.35 | Devon 高消耗 |
| testing | -0.20 | Quinn 常规 |
| thinking | -0.15 | Orion/Devon |
| planning | -0.10 | Parker |
| reviewing | -0.10 | 多角色共用 |
| meeting | -0.05 | Parker |
| delegating | -0.08 | Orion |
| idle | +0.08 | 所有角色休息 |
| found-bug | -0.10 | Quinn 发现 bug |
| walking | +0.03 | 走路系统 |
| receiving | -0.05 | 任务接收 |
| completing | +0.20 | 任务完成（奖励恢复） |
| need coffee | 0 | Devon 彩蛋 |
| rubber ducking | +0.05 | Devon 彩蛋 |
| please stop poking me | -0.15 | Orion 彩蛋 |

**对照 `characters.js` 的 `STATUS_ICONS`（16 种）与角色 `states` 数组中的所有状态**：全部匹配。未知状态会 fallback 到 `?? 0`，安全。

### 1.2 情绪阈值边界 — ✅ 正确

```javascript
{ min: 70, mood: 'happy' }     // energy >= 70 → happy
{ min: 40, mood: 'neutral' }   // energy >= 40 → neutral  
{ min: 20, mood: 'stressed' }  // energy >= 20 → stressed
{ min: 0,  mood: 'exhausted' } // energy >= 0  → exhausted
```

- **energy = 70** → `happy` ✅（`>=` 包含边界）
- **energy = 40** → `neutral` ✅
- **energy = 20** → `stressed` ✅
- **energy = 0** → `exhausted` ✅（最后一个 fallback 保底）

### 1.3 speedModifier — ✅ 合理

| 心情 | 倍率 | 评价 |
|------|------|------|
| happy | 1.15 | +15% 加速，合理 |
| neutral | 1.0 | 基准，合理 |
| stressed | 0.85 | -15% 减速，合理 |
| exhausted | 0.65 | -35% 大幅减速，合理 |

⚠️ **注意**: `speedModifier` 当前未在任何地方被实际消费。`useTaskExecution` 未引用它。这是一个**预留接口**，不是 bug，但文档应标注。

### 1.4 咖啡恢复溢出 — ✅ 安全

```javascript
const newEnergy = Math.min(100, es.energy + COFFEE_BOOST); // COFFEE_BOOST = 30
```

即使 energy=90 时喝咖啡，也会被 `Math.min(100, 120)` 限制为 100。

---

## 2. 内存安全

### 2.1 setInterval 清理 — ✅ 正确

```javascript
useEffect(() => {
  const interval = setInterval(() => { ... }, 1000);
  return () => clearInterval(interval);  // ✅ cleanup
}, []);
```

空依赖数组 `[]`，interval 只创建一次，卸载时正确清理。

### 2.2 statesRef 同步 — ✅ 正确

```javascript
const statesRef = useRef(characterStates);
useEffect(() => { statesRef.current = characterStates; }, [characterStates]);
```

Ref 在每次 `characterStates` 变化时同步。interval 回调通过 ref 读取最新值，避免闭包陷阱。

### 2.3 drinkCoffee 依赖 — ✅ 正确

```javascript
const drinkCoffee = useCallback((charId) => {
  setEnergyStates(prev => { ... }); // 函数式更新
}, []);
```

使用函数式 `setState`（`prev =>`），不依赖任何外部状态，空依赖数组是正确的。

### 2.4 needsCoffee 依赖 — ⚠️ 轻微问题

```javascript
const needsCoffee = useCallback((charId) => {
  const es = energyStates[charId];
  ...
}, [energyStates]);
```

`energyStates` 基本每秒更新一次，导致 `needsCoffee` 每秒重建。虽然功能正确，但如果作为 prop 传递会导致子组件不必要的重渲染。

**当前影响**: 无（`needsCoffee` 未被传递给子组件）。

---

## 3. 性能

### 3.1 每秒 Tick 更新 — ✅ 优化有效

```javascript
setEnergyStates(prev => {
  let changed = false;
  for (const [charId, es] of Object.entries(prev)) {
    ...
    if (Math.abs(newEnergy - es.energy) < 0.001) {
      next[charId] = es;  // 复用旧引用
      continue;
    }
    changed = true;
    ...
  }
  return changed ? next : prev;  // 无变化时返回旧引用，跳过渲染
});
```

**优化分析**:
- ✅ 当所有角色能量不变时（例如全部 idle 且 energy=100），返回 `prev`，不触发重渲染
- ✅ 单个角色不变时复用旧对象引用 `next[charId] = es`
- ⚠️ **轻微问题**: 当至少一个角色有变化时，会创建新的顶层对象 `next`，即使只有 1/4 角色变化也会导致所有 `EnergyBar` 重新检查 props。但由于 `energyState` 是按角色传递的（`energyStates[charData.id]`），未变化的角色引用相同，React 的浅比较会跳过它们。**实际影响极小**。

### 3.2 Tick 频率 — ✅ 合理

1000ms 间隔 × 4 角色 = 每秒 4 次数值计算 + 可能的 1 次 setState。对现代浏览器完全无压力。

---

## 4. UI 组件

### 4.1 像素风格一致性 — ✅ 良好

```css
clip-path: polygon(
  2px 0%, calc(100% - 2px) 0%,
  100% 2px, 100% calc(100% - 2px),
  calc(100% - 2px) 100%, 2px 100%,
  0% calc(100% - 2px), 0% 2px
);
```

八角形 clip-path 模拟像素风格圆角，与项目整体风格一致。

### 4.2 低能量脉冲动画 — ✅ 流畅

```css
@keyframes energyPulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
```

使用 `opacity` 动画（GPU 加速），`ease-in-out` 缓动，1s 周期。流畅且不会引起 layout thrashing。

### 4.3 颜色阈值 — ⚠️ 与情绪阈值不完全对齐

```javascript
// EnergyBar.jsx
const color = energy > 60 ? '#27AE60' : energy > 30 ? '#F1C40F' : '#E74C3C';
```

```javascript
// useEnergySystem.js
{ min: 70, mood: 'happy' }    // 但 UI 绿色阈值是 > 60
{ min: 40, mood: 'neutral' }  // 但 UI 黄色阈值是 > 30
{ min: 20, mood: 'stressed' } // 但 UI 红色阈值是 energy <= 30
```

**问题**: 能量在 60-70 之间时，心情是 `neutral` 但颜色是绿色；能量在 30-40 之间时，心情是 `stressed` 但颜色是黄色。颜色和心情不同步，可能给玩家造成困惑。

**建议**: 统一阈值：
```javascript
const color = energy >= 70 ? '#27AE60' : energy >= 40 ? '#F1C40F' : '#E74C3C';
```

### 4.4 z-index 102 — ✅ 合理

`energy-bar-wrapper` z-index: 102，配合 `pointer-events: none`，不会拦截交互。位于角色层级（z-index ~20+）之上，但通过 `position: absolute` 限定在角色容器内，不会覆盖全局 UI。

### 4.5 能量条最小宽度 — ✅ 安全

```javascript
style={{ width: `${Math.max(2, energy)}%` }}
```

当 energy=0 时，仍有 2% 最小宽度可见，避免完全消失。

---

## 5. 集成完整性

### 5.1 Character.jsx 集成 — ✅ 正确

```jsx
// 接收
export function CharacterWithRef({ ..., energyState }) {

// 渲染
{energyState && (
  <EnergyBar energy={energyState.energy} mood={energyState.mood} moodEmoji={energyState.moodEmoji} />
)}
```

条件渲染安全处理了 `energyState` 为 `null` 的情况。

### 5.2 App.jsx 集成 — 🐛 Bug: drinkCoffee 硬编码 Devon

```javascript
// handleCoffeeClick 中:
drinkCoffee('devon');  // 只有 Devon 能喝咖啡！
```

**问题**: 咖啡机交互只给 Devon 加能量。当其他角色（Orion、Parker、Quinn）能量低时，没有任何恢复手段。角色可以一路降到 0 并永远保持 `exhausted` 状态（因为 idle 恢复 +0.08/s 太慢，从 0 到 70 需要 875 秒 ≈ 14.5 分钟）。

**建议修复**:
```javascript
// 方案 A: 咖啡机给所有低能量角色加能量
const handleCoffeeClick = useCallback((e) => {
  e.stopPropagation();
  resetIdle();
  setCoffeeActive(true);
  
  // Give coffee to the character who needs it most
  const neediest = Object.entries(energyStates)
    .sort((a, b) => a[1].energy - b[1].energy)[0];
  if (neediest) drinkCoffee(neediest[0]);
  
  setTimeout(() => setCoffeeActive(false), 4000);
}, [resetIdle, energyStates, drinkCoffee]);

// 方案 B: 点击角色时如果需要咖啡则触发
// 在 handleCharClick 中添加:
if (needsCoffee(charData.id)) {
  drinkCoffee(charData.id);
}
```

### 5.3 needsCoffee 未被使用 — ⚠️ 死代码

```javascript
const { energyStates, drinkCoffee } = useEnergySystem(characterStates);
// needsCoffee 被 hook 返回但未被 App.jsx 解构使用
```

`needsCoffee` 函数虽然在 hook 中实现，但从未在 UI 中使用。没有视觉提示告诉玩家某个角色需要咖啡。

**建议**: 在角色上方显示咖啡需求指示器，或将其传递给 `Character` 组件触发动画。

### 5.4 characterStates 收集延迟 — ⚠️ 轻微

`App.jsx` 中 `characterStates` 通过 2 秒间隔收集：

```javascript
const id = setInterval(collectStates, 2000);
```

而能量系统每 1 秒 tick 一次。这意味着状态变化最多有 2 秒延迟反映到能量计算中。对游戏体验影响不大，但如果角色快速切换状态（如从 coding 到 idle），能量计算可能滞后。

---

## 6. 发现的问题汇总

### 🐛 Bug（需修复）

| # | 严重度 | 位置 | 描述 |
|---|--------|------|------|
| B1 | 🔴 中等 | App.jsx L60 | `drinkCoffee` 硬编码 `'devon'`，其他角色无法恢复能量 |
| B2 | 🟡 低 | EnergyBar.jsx L9 | 颜色阈值（60/30）与心情阈值（70/40/20）不对齐 |
| B3 | 🟡 低 | App.jsx | `needsCoffee` 返回值未使用，玩家无从知晓角色需要咖啡 |

### ⚠️ 改进建议

| # | 位置 | 描述 |
|---|------|------|
| I1 | useEnergySystem.js | `speedModifier` 未被消费，建议在 `useTaskExecution` 中集成或在文档中标注为预留 |
| I2 | useEnergySystem.js | `needsCoffee` 的 `useCallback` 依赖 `[energyStates]` 导致每秒重建，可改用普通函数或 ref |
| I3 | App.jsx | `characterStates` 收集间隔 2s，与 energy tick 1s 不同步，可考虑统一为 1s |
| I4 | EnergyBar.jsx | 未显示能量数值或百分比文字提示，玩家只能通过颜色和长度判断 |

---

## 7. 修复建议代码

### Fix B1: 多角色咖啡支持

**文件**: `src/App.jsx`

```javascript
// 替换 handleCoffeeClick 中的 drinkCoffee('devon')
// 改为：给能量最低的角色加咖啡
const lowestChar = Object.entries(energyStates)
  .filter(([_, es]) => Date.now() - es.lastCoffeeTime >= 30000)
  .sort((a, b) => a[1].energy - b[1].energy)[0];
if (lowestChar) {
  drinkCoffee(lowestChar[0]);
  const ref = charRefs.current[lowestChar[0]]?.current;
  if (ref?.setTemporaryOverride) {
    ref.setTemporaryOverride('need coffee', 4000);
  }
}
```

### Fix B2: 统一颜色阈值

**文件**: `src/components/EnergyBar/EnergyBar.jsx`

```javascript
// 改为与 MOOD_THRESHOLDS 一致
const color = energy >= 70 ? '#27AE60' : energy >= 40 ? '#F1C40F' : energy >= 20 ? '#E67E22' : '#E74C3C';
```

### Fix B3: 使用 needsCoffee 指示器

**文件**: `src/components/EnergyBar/EnergyBar.jsx`

```jsx
export function EnergyBar({ energy = 80, mood = 'neutral', moodEmoji = '😐', needsCoffee = false }) {
  ...
  return (
    <div className={`energy-bar-wrapper ${isLow ? 'energy-bar--low' : ''}`}>
      <span className="energy-mood-emoji">{needsCoffee ? '☕' : moodEmoji}</span>
      ...
    </div>
  );
}
```

---

## 8. 结论

能量系统整体设计清晰、实现稳健。核心数值逻辑正确，内存管理安全，性能优化到位。主要问题集中在**集成层面**：咖啡机只服务 Devon、颜色与心情阈值不同步、`needsCoffee` 未被实际使用。这些都是容易修复的问题，不影响系统稳定性。

**评分**: ⭐⭐⭐⭐ (4/5) — 核心优秀，集成需要打磨。
