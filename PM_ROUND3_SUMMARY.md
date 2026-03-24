# PM Round 3 综合摘要

> PM Agent · 2026-03-17
>
> 汇总来源：BUG_ACCEPTANCE_CRITERIA.md + PM_PRIORITY_MATRIX.md

---

## 一、本轮输入

Energy System QA Agent 对能量系统进行了全面审查（评分 ⭐⭐⭐⭐ 4/5），发现：
- **3 个 Bug**（B1 中等 / B2 低 / B3 低）
- **4 个改进建议**（I1-I4，均为低优先级优化）
- **核心结论**：数值逻辑正确、内存安全、性能优化到位；问题集中在集成层面

---

## 二、PM 产出物

### 产出 1：Bug 验收标准（BUG_ACCEPTANCE_CRITERIA.md）

为 3 个 Bug 编写了 **19 条验收标准（AC）**：

| Bug | 严重度 | AC 数量 | 核心验收点 |
|-----|--------|---------|-----------|
| **B1** 咖啡硬编码 Devon | 🔴 中等 | 6 条 | 最低能量角色获咖啡 / 冷却独立计算 / 满能量时向下兼容彩蛋 / 无硬编码字符串 |
| **B2** 颜色阈值不对齐 | 🟡 低 | 6 条 | 4 档颜色对应 4 档情绪 / 新增橙色中间档 / 边界值全覆盖 / CSS transition 平滑 |
| **B3** needsCoffee 未使用 | 🟡 低 | 7 条 | ☕ 图标显示 / 脉冲动画 / 恢复后消失 / 多角色同时提示 / 代码审查 prop 链路 |

**验证顺序**：B1 → B2 → B3（B3 依赖 B1 修复后 needsCoffee 才有意义覆盖全部角色）

### 产出 2：优先级矩阵（PM_PRIORITY_MATRIX.md）

使用 MoSCoW 方法对 **24 个待办项**进行分类：

| 分类 | 数量 | 工时 | 内容 |
|------|------|------|------|
| 🔴 **Must Have** | 7 项 | 2.35d | B1+B2 修复 + happy/stressed/exhausted 精灵视觉 + mood prop 传递 + App.jsx 数据流 |
| 🟠 **Should Have** | 5 项 | 1.60d | B3 修复 + InfoPanel 能量展示 + 死代码删除 + 行走重叠修复 + QA 测试用例 |
| 🟢 **Could Have** | 4 项 | 0.85d | speedModifier 文档 + needsCoffee 性能优化 + EnergyBar 数值提示 + MoodEffects 拆分 |
| ⚪ **Won't Have** | 8 项 | — | Context 迁移(R9) / 行为层(R4) / 技能树(R5+) / 协作系统(R8+) / 各技术债按路线图推迟 |

---

## 三、Round 3 执行计划

### 关键决策

1. **核心目标**：让能量系统从"有数据"变成"看得见"——精灵动画是本轮唯一的 Must Have 新功能
2. **Bug 修复优先**：B1 是阻塞性 bug（3/4 角色无恢复手段），Day 1 必须修复
3. **视觉层完整交付**：happy / stressed / exhausted 三套精灵动画 + InfoPanel 数值展示
4. **Won't 推迟 8 项**：严格按路线图，不提前引入行为层/技能树/协作系统

### 任务分配

```
Day 1    Dev: Bug 修复批量处理 (B1+B2+B3+B-04+B-08)     0.95d
         Dev: 开始精灵视觉 (happy+stressed+exhausted)     ↓
Day 2    Dev: 精灵视觉 + InfoPanel 能量展示               2.0d
Day 2-3  Dev: 集成 (mood prop + App.jsx 数据流)           0.5d
Day 3-4  QA:  测试用例 RG-46~50 + 全量验证               0.5d
```

**总工时**：Must + Should = **3.95d**（双人并行 ~2.5-3 个工作日）

### 风险

| 风险 | 缓解 |
|------|------|
| 精灵动画在夜间 overlay 下不可见 | 粒子 z-index 110，overlay 透明度 0.3 |
| B1 修复可能影响咖啡机彩蛋 | QA 重点回归 RG-37 + RG-44 |
| CharacterSprite 行数增长（+40 行） | Could Have C-04 可抽取 MoodEffects 子组件 |

---

## 四、Round 3 完成定义（12 项 checklist）

- [ ] happy 状态角色冒 ♪ 音符
- [ ] stressed 状态角色出现汗珠 + 倒八字眉
- [ ] exhausted 状态角色打瞌睡 + 💤 气泡
- [ ] InfoPanel 显示 ⚡能量 / 😊情绪 / 🏃速度
- [ ] 咖啡机可给任意低能量角色恢复能量（B1 ✅）
- [ ] EnergyBar 颜色与情绪阈值对齐（B2 ✅）
- [ ] 低能量角色显示 ☕ 指示（B3 ✅）
- [ ] 行走目的地不重叠（B-04 ✅）
- [ ] `overrideSetter` 死代码已删除（B-08 ✅）
- [ ] 19 条 Bug AC 全部通过
- [ ] RG-46~RG-50 新测试用例通过
- [ ] RG-01~RG-45 抽样回归无退化

---

*三份文档就位，Round 3 可以启动。* 🚀
