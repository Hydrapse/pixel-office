# Pixel Office — PM 优先级矩阵 (Round 3)

> 版本 v1.0 · PM Agent · 2026-03-17
>
> 基于：COMPLEX_FEATURES_SPEC.md / ENERGY_SYSTEM_QA.md / ITERATION_PLAN.md
>
> 方法论：MoSCoW 优先级分类

---

## 一、MoSCoW 优先级矩阵

### 🔴 Must Have — 本轮必须完成

| 编号 | 描述 | 来源文档 | 工作量 | 分类理由 |
|------|------|----------|--------|----------|
| M-01 | **修复 B1：`drinkCoffee` 硬编码 `'devon'`**，其他角色无法恢复能量，会永久卡在 exhausted 状态 | ENERGY_SYSTEM_QA.md B1 | S (0.25d) | 🔴 阻塞性 bug：其他角色能量耗尽后无恢复手段，idle 恢复需 14.5 分钟，严重影响游戏体验 |
| M-02 | **修复 B2：EnergyBar 颜色阈值与情绪阈值不对齐**（颜色 60/30 vs 情绪 70/40/20） | ENERGY_SYSTEM_QA.md B2 | S (0.1d) | 🔴 UI 与逻辑不一致会误导玩家，且修复成本极低，无理由推迟 |
| M-03 | **精灵情绪视觉反馈 — happy 状态**：嘴角上扬 + ♪ 音符粒子 | COMPLEX_FEATURES_SPEC.md A.5.2 / ITERATION_PLAN.md 3-1 | S (0.5d) | 🔴 Round 3 核心交付：情绪"看得见"的基础，是视觉层最小可交付单元 |
| M-04 | **精灵情绪视觉反馈 — stressed 状态**：倒八字眉 + 汗珠粒子 | COMPLEX_FEATURES_SPEC.md A.5.2 / ITERATION_PLAN.md 3-2 | S (0.5d) | 🔴 Round 3 核心交付：stressed 是最常见的负面情绪，必须有视觉区分 |
| M-05 | **精灵情绪视觉反馈 — exhausted 状态**：闭眼 + 打瞌睡动画 + 💤 气泡 | COMPLEX_FEATURES_SPEC.md A.5.2 / ITERATION_PLAN.md 3-3 | S (0.5d) | 🔴 Round 3 核心交付：exhausted 是能量系统的关键状态，无视觉反馈等于功能缺失 |
| M-06 | **`Character.jsx` 传递 `mood` prop 给 `CharacterSprite`** | ITERATION_PLAN.md 3-4 | S (0.25d) | 🔴 M-03~M-05 的集成依赖，不完成则精灵动画无法生效 |
| M-07 | **`App.jsx` 将 `energyStates` 传递给 Character + InfoPanel** | ITERATION_PLAN.md 3-6 | S (0.25d) | 🔴 数据流通路：不完成则所有视觉功能都断开 |

**Must Have 小计：7 项，约 2.35d**

---

### 🟠 Should Have — 本轮应该完成

| 编号 | 描述 | 来源文档 | 工作量 | 分类理由 |
|------|------|----------|--------|----------|
| S-01 | **修复 B3：`needsCoffee` 返回值未使用**，玩家无从知晓角色需要咖啡（显示 ☕ 图标） | ENERGY_SYSTEM_QA.md B3 | S (0.25d) | 🟠 用户体验缺失：能量系统的核心反馈链断裂，玩家无法做出"给谁喝咖啡"的决策 |
| S-02 | **InfoPanel 新增能量/情绪/速度三行展示**（⚡ 能量 XX% / 😊 情绪 / 🏃 速度） | COMPLEX_FEATURES_SPEC.md A.5.3 / ITERATION_PLAN.md 3-5 | S (0.5d) | 🟠 Round 3 视觉层的重要组成：让玩家在面板中看到精确数值，与精灵动画互补 |
| S-03 | **修复 B-08：删除 `overrideSetter` 死代码** | ITERATION_PLAN.md 3-7 / 技术债务表 | S (0.1d) | 🟠 一行删除，消除维护困惑；Round 4 的 Override 优先级重构前应先清理 |
| S-04 | **修复 B-04：行走目的地重叠时添加 ±16px x 偏移** | ITERATION_PLAN.md 3-8 / 技术债务表 | S (0.25d) | 🟠 视觉 bug：两角色走到同一位置时完全重叠，影响观感；与精灵视觉工作同轮完成效率最高 |
| S-05 | **QA：新增 RG-46~RG-50 测试用例**（情绪视觉 + InfoPanel 能量 + B1/B2/B3 修复验证） | ITERATION_PLAN.md 3-9 | S (0.5d) | 🟠 质量保障：新增功能必须有测试覆盖，且需验证 Bug 修复 |

**Should Have 小计：5 项，约 1.6d**

---

### 🟢 Could Have — 有余力可以做

| 编号 | 描述 | 来源文档 | 工作量 | 分类理由 |
|------|------|----------|--------|----------|
| C-01 | **I1：在 `useTaskExecution` 中集成 `speedModifier`**，或文档中标注为预留接口 | ENERGY_SYSTEM_QA.md I1 | S (0.25d) | 🟢 预留接口，功能正确但未消费；按 ITERATION_PLAN Round 4 (4-3) 正式集成，本轮可提前标注文档 |
| C-02 | **I2：优化 `needsCoffee` 的 `useCallback` 依赖**，改用普通函数或 ref 避免每秒重建 | ENERGY_SYSTEM_QA.md I2 | S (0.1d) | 🟢 性能微优化，当前无实际影响（未传递给子组件），但代码更规范 |
| C-03 | **I4：EnergyBar 增加能量数值/百分比文字提示**（hover 或常驻） | ENERGY_SYSTEM_QA.md I4 | S (0.25d) | 🟢 锦上添花：InfoPanel 已有数值展示（S-02），EnergyBar 本身 24×4px 空间有限，优先级不高 |
| C-04 | **将情绪渲染逻辑抽取为 `MoodEffects` 子组件**（降低 CharacterSprite 复杂度） | ITERATION_PLAN.md Round 3 风险缓解 | S (0.25d) | 🟢 代码可维护性改进：CharacterSprite 已有 276 行，新增 ~40 行后可考虑拆分，但非阻塞 |

**Could Have 小计：4 项，约 0.85d**

---

### ⚪ Won't Have (this round) — 本轮不做

| 编号 | 描述 | 来源文档 | 工作量 | 推迟理由 |
|------|------|----------|--------|----------|
| W-01 | **I3：`characterStates` 收集间隔从 2s 改为 1s 或改 Context** | ENERGY_SYSTEM_QA.md I3 / ITERATION_PLAN.md TD-07 | L (1.25d) | ⚪ 按路线图安排在 Round 9 (TD-07) 统一迁移 Context 架构；单独改间隔是治标不治本 |
| W-02 | **功能 A 行为层：自动咖啡触发 + 速度影响 + 情绪对话** | COMPLEX_FEATURES_SPEC.md A.4 / ITERATION_PLAN.md Round 4 | L (2.5d) | ⚪ 按迭代计划属于 Round 4，且依赖 Round 3 视觉层完成；Override 优先级重构 (TD-09) 也在 Round 4 |
| W-03 | **修复 B-06：RAF 清理完善** | ITERATION_PLAN.md 技术债务表 | S (0.25d) | ⚪ 按路线图安排在 Round 10 性能优化阶段统一处理；当前影响极低 |
| W-04 | **修复 B-07：2s 轮询延迟改 Context** | ITERATION_PLAN.md 技术债务表 | L (1.25d) | ⚪ 与 W-01 相同，属于 Round 9 架构级变更 |
| W-05 | **功能 B：技能树与任务匹配系统** | COMPLEX_FEATURES_SPEC.md 功能 B | L (11d) | ⚪ 按路线图从 Round 5 开始；依赖功能 A 完整完成 |
| W-06 | **功能 C：协作依赖系统** | COMPLEX_FEATURES_SPEC.md 功能 C | L (17d) | ⚪ 按路线图从 Round 8 开始；依赖功能 A + B 完成 |
| W-07 | **TD-01：App.jsx 拆分为 3 个 sub-hooks** | ITERATION_PLAN.md 技术债务表 | M (1d) | ⚪ 按路线图在 Round 6 执行，当前 App.jsx ~290 行尚可维护 |
| W-08 | **TD-09：Override 优先级队列重构** | ITERATION_PLAN.md 技术债务表 | M (1d) | ⚪ 按路线图在 Round 4 执行，是行为层的前置依赖 |

**Won't Have 小计：8 项（全部按路线图推迟到后续轮次）**

---

## 二、优先级分布总览

```
Must Have (7 项)    ████████████████████  2.35d   ← 必须完成
Should Have (5 项)  ████████████         1.60d   ← 应该完成
Could Have (4 项)   ██████               0.85d   ← 有余力再做
Won't Have (8 项)   ─ ─ ─ ─ ─ ─ ─ ─     推迟    ← 本轮不做
                                        ──────
                    Must + Should 合计:  3.95d
                    全部可做项合计:       4.80d
```

---

## 三、Round 3 任务分配建议

### 3.1 角色分工

#### 🛠️ Dev Agent 任务

| 优先级 | 编号 | 任务 | 工时 | 并行组 |
|--------|------|------|------|--------|
| 🔴 Must | M-01 | 修复 B1：drinkCoffee 硬编码 devon | 0.25d | A（独立） |
| 🔴 Must | M-02 | 修复 B2：颜色阈值对齐 | 0.1d | A（独立） |
| 🔴 Must | M-03 | 精灵 happy 视觉 | 0.5d | B（可与 M-04/M-05 并行开发） |
| 🔴 Must | M-04 | 精灵 stressed 视觉 | 0.5d | B |
| 🔴 Must | M-05 | 精灵 exhausted 视觉 | 0.5d | B |
| 🔴 Must | M-06 | Character.jsx mood prop 传递 | 0.25d | C（依赖 B 完成） |
| 🔴 Must | M-07 | App.jsx energyStates 传递 | 0.25d | C（依赖 B 完成） |
| 🟠 Should | S-01 | 修复 B3：needsCoffee 指示器 | 0.25d | A（独立） |
| 🟠 Should | S-02 | InfoPanel 能量/情绪/速度展示 | 0.5d | B（可与精灵视觉并行） |
| 🟠 Should | S-03 | 修复 B-08：删除死代码 | 0.1d | A（独立） |
| 🟠 Should | S-04 | 修复 B-04：行走重叠偏移 | 0.25d | A（独立） |

**Dev Agent 总工时：约 3.45d**

#### 🧪 QA Agent 任务

| 优先级 | 编号 | 任务 | 工时 | 依赖 |
|--------|------|------|------|------|
| 🟠 Should | S-05 | 新增 RG-46~RG-50 测试用例 + 全部修复验证 | 0.5d | 依赖 Dev Agent 完成全部 Must + Should 项 |

**QA Agent 总工时：约 0.5d**

### 3.2 执行顺序与依赖关系

```
Day 1 (并行启动)
├── Dev: 组 A — 修复 Bug (M-01, M-02, S-01, S-03, S-04)  ≈ 0.95d
│         独立项，无前置依赖，可一次性批量修复
│
└── Dev: 组 B — 精灵视觉 (M-03, M-04, M-05) + InfoPanel (S-02)  ≈ 2.0d
          三个情绪状态可并行开发（互不干扰的 CSS + JSX）
          InfoPanel 可与精灵视觉同时进行（不同文件）

Day 2-3
└── Dev: 组 C — 集成 (M-06, M-07)  ≈ 0.5d
          ⚠️ 依赖组 B 完成后才能传递 mood prop
          完成后整个视觉链路打通

Day 3-4
└── QA: 测试 (S-05)  ≈ 0.5d
          ⚠️ 依赖 Dev Agent 全部交付
          编写 RG-46~RG-50 + 验证 B1/B2/B3/B-04/B-08 修复
          回归 RG-01~RG-45（抽样）
```

### 3.3 依赖关系图

```
M-01 (B1 fix) ─────────────────────┐
M-02 (B2 fix) ─────────────────────┤
S-01 (B3 fix) ─────────────────────┤
S-03 (B-08 fix) ───────────────────┤
S-04 (B-04 fix) ───────────────────┤  (全部独立)
                                    │
M-03 (happy 视觉) ────┐            │
M-04 (stressed 视觉) ─┼─→ M-06 ─→ M-07 ─→ S-05 (QA)
M-05 (exhausted 视觉) ┘            │
                                    │
S-02 (InfoPanel) ──────────────────→┘
```

### 3.4 工时估算总结

| 角色 | Must Have | Should Have | Could Have | 总计 |
|------|-----------|-------------|------------|------|
| Dev Agent | 2.35d | 1.10d | 0.85d | **3.45d ~ 4.30d** |
| QA Agent | — | 0.50d | — | **0.50d** |
| **合计** | **2.35d** | **1.60d** | **0.85d** | **3.95d ~ 4.80d** |

> **Round 3 预计总工时：3.95d（Must + Should）**
>
> 如包含 Could Have 项：4.80d
>
> 按双人并行估算：**约 2.5~3 个工作日** 可完成 Round 3

### 3.5 风险提示

| 风险 | 影响 | 缓解 |
|------|------|------|
| 精灵动画在夜间 overlay (z:200) 下不可见 | 低 | 粒子 z-index 设为 110，overlay 透明度 0.3 |
| CharacterSprite 新增 ~40 行后维护难度上升 | 中 | Could Have C-04 中可抽取 MoodEffects 子组件 |
| B1 修复后咖啡机交互逻辑变更，可能影响现有彩蛋 | 中 | QA 重点回归 RG-37（咖啡彩蛋）和 RG-44（咖啡 override） |

---

## 四、验收清单 (Round 3 Done Definition)

- [ ] happy 状态角色偶尔冒 ♪ 音符
- [ ] stressed 状态角色出现汗珠 + 倒八字眉
- [ ] exhausted 状态角色打瞌睡 + 💤 气泡
- [ ] neutral 状态无附加视觉效果
- [ ] InfoPanel 正确显示：⚡ 能量 XX% / 😊 情绪 / 🏃 速度
- [ ] 咖啡机可给任意低能量角色恢复能量（B1 修复）
- [ ] EnergyBar 颜色与情绪阈值对齐（B2 修复）
- [ ] 低能量角色显示 ☕ 指示（B3 修复）
- [ ] 两角色走到同一位置不重叠（B-04 修复）
- [ ] `overrideSetter` 死代码已删除（B-08 修复）
- [ ] RG-46~RG-50 测试用例编写完成并通过
- [ ] RG-01~RG-45 抽样回归无退化

---

*Round 3 的核心是让能量系统从"有数据"变成"看得见"——Bug 修复保底，视觉反馈达标，InfoPanel 锦上添花。为 Round 4 的行为层打好视觉基础。* 🎯
