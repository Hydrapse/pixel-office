# Dev Fixes — Round 3

> 日期：2026-03-17 · 构建验证：✅ 通过 (443ms, 83 modules)

---

## Fix 1: drinkCoffee('devon') 硬编码 → 全角色受益

**文件**：`src/App.jsx` — `handleCoffeeClick`

**问题**：咖啡机点击只对 Devon 调用 `drinkCoffee('devon')`，其他 3 个角色即使能量低也无法通过咖啡恢复。

**修复**：
- 点击咖啡机时，**遍历所有 4 个角色**调用 `drinkCoffee(c.id)`
- 最低能量的角色触发 `'need coffee'` 动画反应（而非固定 Devon）
- `useCallback` 依赖数组正确添加了 `drinkCoffee` 和 `energyStates`

**改动**：
```diff
- drinkCoffee('devon');
- const devonRef = charRefs.current.devon?.current;
+ // Find lowest-energy character → they react visually
+ let lowestId = 'devon';
+ for (const c of CHARACTERS) { ... }
+ const reactRef = charRefs.current[lowestId]?.current;
+ // All characters get the boost
+ for (const c of CHARACTERS) { drinkCoffee(c.id); }
```

---

## Fix 2: EnergyBar 颜色阈值与 mood 对齐（subagent 完成）

**文件**：`src/components/EnergyBar/EnergyBar.jsx`

**问题**：颜色阈值 (60/30) 与 `useEnergySystem.js` 中 mood 阈值 (70/40/20) 不一致，导致能量条在 40-60 区间显示绿色但 mood 已经是 neutral。

**修复**：
| 区间 | 旧颜色 | 新颜色 | 对应 mood |
|------|--------|--------|-----------|
| >70 | >60 绿色 | >70 绿色 `#27AE60` | happy 😊 |
| 40-70 | 30-60 黄色 | 40-70 黄绿 `#8BC34A` | neutral 😐 |
| 20-40 | — | 橙色 `#F39C12` | stressed 😰 |
| <20 | <30 红色 | <20 红色 `#E74C3C` | exhausted 😴 |

CSS 已有 `transition: background 0.5s` 确保颜色切换平滑。

---

## 构建验证

```
✓ 83 modules transformed
✓ built in 443ms
  CSS: 28.04 KB (gzip 5.78 KB)
  JS:  206.45 KB (gzip 64.74 KB)
```
