# Pixel Office — 回归测试基线与质量评估

> **版本** v2.x · QA Agent · 2025-07-15
>
> **审计方法**：全量源码逐行阅读 + 代码逻辑推演 + 现有测试标准交叉引用
>
> **基线目的**：为后续功能迭代提供完整的功能基线和已知风险目录

---

## 一、现有功能清单

### 1.1 基础场景渲染
- 墙壁 + 踢脚线、棋盘格地板 (20×20)
- 4 面窗户 (含窗帘 + windowShimmer 光线动画)
- 门 (微开效果)
- 白板 / 公告栏 / 咖啡机 / 大小盆栽 / 垃圾桶 / 快递箱
- 布谷鸟挂钟 (实时时间 + 钟摆 + 整点弹出)
- 640×480 画布 + 大屏 2× 缩放
- 日夜光照 overlay (`useDayNightCycle`，6 时段 + 手动切换 + localStorage)

### 1.2 角色系统
- 4 角色 (Orion/Parker/Devon/Quinn)，各有独特外观/配饰/桌面物品
- `useStatusCycle` 驱动的自动状态轮转 (6-7 段时间线)
- 13 种状态 + 对应动画 (breathing / typing / thinkTilt / bugShake)
- StatusBubble 头顶状态气泡 (含切换过渡动画)
- Hover 高亮 + cursor:pointer
- 点击弹出 InfoPanel (智能定位 + 3 种关闭方式)

### 1.3 任务看板
- 白板单击 → 打开 TaskBoard (三栏看板)
- 9 个预设任务 (T-01~T-09) + 用户新建任务 (U- 前缀)
- `useTaskBoard`: triggerState 自动 todo→doing + 手动 completeTask
- 新任务模态表单 (标题/角色/优先级/描述 + 角色特长提示)
- TaskCard 角色色条 + TaskDetail 详情弹窗
- 进度条 (百分比) + 并行工作 badge

### 1.4 任务执行可视化
- `useTaskExecution`: U- 前缀任务自动触发三阶段状态机
  - receiving (1s) → executing (12s) → completing (1.5s)
- 角色动画同步: receiving → 抬头 / executing → 角色对应工作状态 / completing → 庆祝
- StatusBubble 任务模式: "📨 收到！" → "截断任务名" → "🎉 搞定！"
- ProgressBar: 48×6px 进度条 (rAF 驱动) + 满进度闪烁
- CelebrationParticles: 3 颗 ⭐ 星星粒子爆散 (0.8s)

### 1.5 角色走动系统
- `useCharacterWalk`: 基于路径节点 (O/P/D/Q/M1/M2/C/W) 的 BFS 寻路
- 触发条件: idle 20% 概率 / meeting 35% 概率
- 约束: 最多同时 2 人行走 / 每角色 30s 冷却 / 任务执行中不行走
- 到达目的地等待 2.5s → 自动返回
- 行走时隐藏桌子 + 朝向翻转 (scaleX) + 禁用点击

### 1.6 对话系统
- `useDialogueSystem`: 30-60s 随机间隔触发匹配对话
- 40+ 组对话库 (状态匹配 + 通配符)
- DialogueBubble: 淡黄底 + 金棕边 + 侧向箭头 + 打字机 80ms/字
- 5 分钟去重 / 同时最多 1 组 / 彩蛋态屏蔽

### 1.7 彩蛋
- 🥚1 咖啡机: 增强蒸汽 + Devon "need coffee"
- 🥚2 白板长按: 原版 TODO 列表
- 🥚3 橡皮鸭: Devon "rubber ducking" + "🦆 嘎？"
- 🥚4 BUG 旗: Quinn "found-bug" + bugShake
- 🥚5 连点 Orion: 2s 内 5 次 → "please stop poking me"
- 🥚6 30s 闲置: 随机角色哈欠
- 🥚7 整点布谷鸟: Parker 看钟

---

## 二、测试用例 (45 个)

### 2.1 基础场景渲染 (5 个)

#### RG-01 · 画布尺寸与居中
| 字段 | 内容 |
|------|------|
| ID | RG-01 |
| 优先级 | P0 |
| 前置 | 页面加载 |
| 步骤 | DevTools 检查 `.office-scene` 的 width/height |
| 预期 | 640×480px，flexbox 居中于视口 |

#### RG-02 · 14 种道具全部渲染
| 字段 | 内容 |
|------|------|
| ID | RG-02 |
| 优先级 | P0 |
| 步骤 | 逐一确认：墙/地板/桌×4/椅×4/显示器×5/白板/咖啡机/盆栽×3/窗×4/门/垃圾桶/公告栏/快递箱/挂钟 |
| 预期 | 全部可见，无缺失 |

#### RG-03 · 环境动画正常运行
| 字段 | 内容 |
|------|------|
| ID | RG-03 |
| 优先级 | P1 |
| 步骤 | 观察: plantSway / screenFlicker / steamRise / windowShimmer |
| 预期 | 4 种动画持续运行 |

#### RG-04 · 日夜 overlay 自动时段
| 字段 | 内容 |
|------|------|
| ID | RG-04 |
| 优先级 | P0 |
| 步骤 | 页面加载 → 检查 overlay 色调是否匹配当前小时 |
| 预期 | 时段正确，窗户天空色联动 |

#### RG-05 · 大屏 2× 缩放
| 字段 | 内容 |
|------|------|
| ID | RG-05 |
| 优先级 | P2 |
| 步骤 | 在 ≥1400×1000 视口加载页面 |
| 预期 | `transform: scale(2)` 生效，像素清晰 |

---

### 2.2 角色状态循环 (5 个)

#### RG-06 · 4 角色独立轮转
| 字段 | 内容 |
|------|------|
| ID | RG-06 |
| 优先级 | P0 |
| 步骤 | 等待 60s，观察各角色 StatusBubble 是否各自切换 |
| 预期 | 4 角色按各自时间线独立切换，周期不同步 |

#### RG-07 · 状态气泡过渡动画
| 字段 | 内容 |
|------|------|
| ID | RG-07 |
| 优先级 | P1 |
| 步骤 | 等待状态切换时刻，观察气泡是否淡出→弹入 |
| 预期 | `bubbleFadeOut` 300ms → `bubblePop` 300ms，无硬切 |

#### RG-08 · Hover 高亮
| 字段 | 内容 |
|------|------|
| ID | RG-08 |
| 优先级 | P1 |
| 步骤 | 鼠标悬停每个角色 |
| 预期 | brightness(1.15) + drop-shadow 白光 |

#### RG-09 · InfoPanel 弹出与关闭
| 字段 | 内容 |
|------|------|
| ID | RG-09 |
| 优先级 | P0 |
| 步骤 | 点击角色 → 检查面板内容 → 分别用 ESC / ✕ / 外部点击关闭 |
| 预期 | 面板显示正确信息 (名字/角色/状态/任务/心情/效率)，3 种方式均可关闭 |

#### RG-10 · InfoPanel 智能定位
| 字段 | 内容 |
|------|------|
| ID | RG-10 |
| 优先级 | P1 |
| 步骤 | 分别点击左侧 (Orion/Devon) 和右侧 (Parker/Quinn) 角色 |
| 预期 | 左侧角色面板出现在右方，右侧角色面板出现在左方 |

---

### 2.3 任务看板 (8 个)

#### RG-11 · 白板单击打开看板
| 字段 | 内容 |
|------|------|
| ID | RG-11 |
| 优先级 | P0 |
| 步骤 | 单击白板 |
| 预期 | TaskBoard overlay 弹出，从白板位置缩放展开 |

#### RG-12 · 看板三栏内容正确
| 字段 | 内容 |
|------|------|
| ID | RG-12 |
| 优先级 | P0 |
| 步骤 | 检查 todo / doing / done 三列卡片 |
| 预期 | 预设任务 T-01~T-04 在 done，T-05~T-09 在 todo 或 doing (取决于 triggerState) |

#### RG-13 · 新任务表单 — 正常提交
| 字段 | 内容 |
|------|------|
| ID | RG-13 |
| 优先级 | P0 |
| 步骤 | 点 "+ 新任务" → 填写标题 "测试任务" → 选 Devon → 高优先级 → 提交 |
| 预期 | 新卡片出现在 todo 列 (id 以 U- 开头)，角色立即开始执行 |

#### RG-14 · 新任务表单 — 空标题拦截
| 字段 | 内容 |
|------|------|
| ID | RG-14 |
| 优先级 | P0 |
| 步骤 | 打开新任务表单 → 不填标题 → 点击提交 |
| 预期 | 按钮 disabled，无空卡片创建 |

#### RG-15 · 手动标记任务完成
| 字段 | 内容 |
|------|------|
| ID | RG-15 |
| 优先级 | P0 |
| 步骤 | 点击 doing 列卡片 → TaskDetail → "标记完成" |
| 预期 | 卡片滑入 done 列，进度条更新 |

#### RG-16 · triggerState 自动移列
| 字段 | 内容 |
|------|------|
| ID | RG-16 |
| 优先级 | P1 |
| 步骤 | 等待 Devon 进入 coding 状态 |
| 预期 | T-05 从 todo 自动移到 doing (如未已经移过) |

#### RG-17 · 看板 ESC 关闭层级
| 字段 | 内容 |
|------|------|
| ID | RG-17 |
| 优先级 | P1 |
| 步骤 | 打开看板 → 打开卡片详情 → 按 ESC → 再按 ESC |
| 预期 | 第 1 次 ESC 关闭详情，第 2 次 ESC 关闭看板 |

#### RG-18 · 并行工作 badge
| 字段 | 内容 |
|------|------|
| ID | RG-18 |
| 优先级 | P2 |
| 步骤 | 给 2 个角色分别指派任务 → 打开看板 |
| 预期 | 底部显示 "🚀 2 位成员正在并行工作！" |

---

### 2.4 任务执行可视化 (8 个)

#### RG-19 · 三阶段状态机完整流程
| 字段 | 内容 |
|------|------|
| ID | RG-19 |
| 优先级 | P0 |
| 步骤 | 提交新任务给 Devon → 计时观察 |
| 预期 | receiving (1s: 气泡 "📨 收到！") → executing (12s: 气泡显示任务名 + 进度条填充) → completing (1.5s: 气泡 "🎉 搞定！" + 星星粒子) → 恢复正常轮转 |

#### RG-20 · ProgressBar rAF 驱动填充
| 字段 | 内容 |
|------|------|
| ID | RG-20 |
| 优先级 | P0 |
| 步骤 | 任务进入 executing 后观察进度条 |
| 预期 | 0% → 100%，约 12s 匀速填充；100% 时闪烁 |

#### RG-21 · CelebrationParticles 3 颗星星
| 字段 | 内容 |
|------|------|
| ID | RG-21 |
| 优先级 | P0 |
| 步骤 | 任务进入 completing 时观察 |
| 预期 | 3 颗 ⭐ 粒子从角色头顶向不同方向爆散 (0.8s)，完成后 DOM 清理 |

#### RG-22 · StatusBubble 任务名截断
| 字段 | 内容 |
|------|------|
| ID | RG-22 |
| 优先级 | P1 |
| 步骤 | 提交标题 >6 字的任务 (如 "这是一个很长的任务名称") |
| 预期 | 气泡显示前 6 字 + "…" (当前代码 `slice(0,6)`) |

#### RG-23 · 执行中角色动画匹配工作状态
| 字段 | 内容 |
|------|------|
| ID | RG-23 |
| 优先级 | P1 |
| 步骤 | 给 Devon/Quinn/Parker/Orion 各指派任务 |
| 预期 | Devon→coding(typing) / Quinn→testing(typing) / Parker→planning(typing) / Orion→reviewing(breathing) |

#### RG-24 · completing 后恢复正常轮转
| 字段 | 内容 |
|------|------|
| ID | RG-24 |
| 优先级 | P0 |
| 步骤 | 任务完成后等 2-3 个状态周期 |
| 预期 | 角色回到 useStatusCycle 的正常轮转，无残留 override |

#### RG-25 · 同一角色重复提交
| 字段 | 内容 |
|------|------|
| ID | RG-25 |
| 优先级 | P0 |
| 步骤 | Devon 正在执行任务时再提交一个新任务 |
| 预期 | 见第三章代码问题 B-02 — 第二个任务可能被忽略 |

#### RG-26 · 看板与执行状态同步
| 字段 | 内容 |
|------|------|
| ID | RG-26 |
| 优先级 | P1 |
| 步骤 | 提交任务 → 在 receiving/executing/completing 各阶段打开看板 |
| 预期 | receiving 时卡片已在 doing；completing 后卡片在 done |

---

### 2.5 角色走动系统 (6 个)

#### RG-27 · idle 触发行走
| 字段 | 内容 |
|------|------|
| ID | RG-27 |
| 优先级 | P0 |
| 步骤 | 等待角色进入 idle，观察 ~5 个 idle 周期 (预期 20% 触发) |
| 预期 | 至少 1 次行走触发，角色离开工位沿路径移动 |

#### RG-28 · 最多 2 人同时行走
| 字段 | 内容 |
|------|------|
| ID | RG-28 |
| 优先级 | P0 |
| 步骤 | 长时间观察 (5+ 分钟) |
| 预期 | 任何时刻行走角色 ≤ 2 |

#### RG-29 · 行走到达等待后返回
| 字段 | 内容 |
|------|------|
| ID | RG-29 |
| 优先级 | P1 |
| 步骤 | 观察完整行走周期 |
| 预期 | 到达目的地 → 等待 2.5s → 沿原路返回 → 回到工位恢复桌子 |

#### RG-30 · 行走中禁用点击
| 字段 | 内容 |
|------|------|
| ID | RG-30 |
| 优先级 | P1 |
| 步骤 | 在角色行走时点击角色 |
| 预期 | `pointerEvents: 'none'`，无 InfoPanel 弹出 |

#### RG-31 · 行走中桌子隐藏
| 字段 | 内容 |
|------|------|
| ID | RG-31 |
| 优先级 | P1 |
| 步骤 | 角色行走时观察工位 |
| 预期 | `{!isWalking && <Desk />}` — 角色行走时桌子仍在原位但角色不渲染桌子组件 |

#### RG-32 · 任务执行中不行走
| 字段 | 内容 |
|------|------|
| ID | RG-32 |
| 优先级 | P0 |
| 步骤 | 给角色指派任务 → 任务执行期间观察是否行走 |
| 预期 | `executionStates?.[charId]?.phase` 检查阻止行走 |

---

### 2.6 对话系统 (4 个)

#### RG-33 · 30-60s 内首次对话
| 字段 | 内容 |
|------|------|
| ID | RG-33 |
| 优先级 | P0 |
| 步骤 | 新开页面，等待 30-60s |
| 预期 | 至少 1 组对话出现 |

#### RG-34 · 同时最多 1 组对话
| 字段 | 内容 |
|------|------|
| ID | RG-34 |
| 优先级 | P0 |
| 步骤 | 持续运行 5 分钟 |
| 预期 | 任何时刻最多 1 组对话 |

#### RG-35 · 彩蛋态屏蔽对话
| 字段 | 内容 |
|------|------|
| ID | RG-35 |
| 优先级 | P1 |
| 步骤 | 点击咖啡机 → 在 "need coffee" 4s 期间观察 |
| 预期 | 不触发新对话 |

#### RG-36 · 打字机 80ms/字
| 字段 | 内容 |
|------|------|
| ID | RG-36 |
| 优先级 | P1 |
| 步骤 | 等待对话出现，计时 10 个字 |
| 预期 | ~0.8s (80ms × 10) |

---

### 2.7 彩蛋 (5 个)

#### RG-37 · 咖啡机彩蛋
| 字段 | 内容 |
|------|------|
| ID | RG-37 |
| 优先级 | P0 |
| 步骤 | 点击咖啡机 |
| 预期 | 蒸汽增强 + Devon "need coffee" 4s |

#### RG-38 · 白板长按彩蛋
| 字段 | 内容 |
|------|------|
| ID | RG-38 |
| 优先级 | P1 |
| 步骤 | 长按白板 ≥600ms |
| 预期 | 弹出 WhiteboardOverlay 原版 TODO (不打开看板) |

#### RG-39 · 橡皮鸭 + BUG 旗
| 字段 | 内容 |
|------|------|
| ID | RG-39 |
| 优先级 | P1 |
| 步骤 | 点击 Devon 桌上鸭子；点击 Quinn 桌上旗子 |
| 预期 | 鸭: "🦆 嘎？" + Devon "rubber ducking"；旗: Quinn "found-bug" + bugShake |

#### RG-40 · 连点 Orion + 闲置哈欠
| 字段 | 内容 |
|------|------|
| ID | RG-40 |
| 优先级 | P1 |
| 步骤 | 2s 内连点 Orion 5 次；然后 30s 不操作 |
| 预期 | 连点: "please stop poking me" 5s + 窄缝眼；闲置: 随机角色哈欠 |

#### RG-41 · 整点布谷鸟
| 字段 | 内容 |
|------|------|
| ID | RG-41 |
| 优先级 | P1 |
| 步骤 | 将系统时间调至整点前，等待触发 |
| 预期 | 布谷鸟弹出 3s + Parker "idle" 3s |

---

### 2.8 交叉功能测试 (4 个)

#### RG-42 · 行走中触发对话
| 字段 | 内容 |
|------|------|
| ID | RG-42 |
| 优先级 | P1 |
| 步骤 | 角色行走时等待对话触发周期 |
| 预期 | 行走角色的 `characterStates` 仍在正常轮转 (`useStatusCycle` 未被行走暂停)，可能触发对话。行走中 DialogueBubble 应仍能渲染但跟随移动位置 |

#### RG-43 · 任务执行中点击角色
| 字段 | 内容 |
|------|------|
| ID | RG-43 |
| 优先级 | P1 |
| 步骤 | 角色执行任务时点击角色 |
| 预期 | 非行走状态下 pointerEvents 为 auto → InfoPanel 弹出，面板显示 override 后的状态 (如 "coding") |

#### RG-44 · 咖啡机彩蛋 + 任务执行冲突
| 字段 | 内容 |
|------|------|
| ID | RG-44 |
| 优先级 | P1 |
| 步骤 | Devon 执行任务中 → 点击咖啡机 |
| 预期 | 彩蛋 `setTemporaryOverride('need coffee', 4000)` 覆盖任务的 override → 4s 后任务的 override 可能已超时 → 见代码问题 B-03 |

#### RG-45 · 日夜 overlay + 庆祝粒子可见性
| 字段 | 内容 |
|------|------|
| ID | RG-45 |
| 优先级 | P2 |
| 步骤 | 切换到 night 模式 → 完成任务 |
| 预期 | 星星粒子 z:150 低于 overlay z:200 — **⚠️ 粒子可能被遮挡**，但 overlay 有 `pointer-events:none` + 低透明度 (0.30)，视觉上仍应可见 |

---

## 三、代码级别问题发现

### B-01 ⚠️ 行走路径可能穿过家具

**位置**：`walkPaths.js` → `PATH_EDGES` + `findPath()`

**分析**：路径系统使用 8 个离散节点和 7 条边进行 BFS 寻路，角色在节点之间**直线移动** (`dx/dist * WALK_SPEED`)。路径设计是：

```
O ← → M1 ← → P        (上层走廊，y≈148)
        ↕
D ← → M2 ← → Q        (下层走廊，y≈308)
        ↕
       C               (咖啡机，y=200)
      M1 → W           (白板，y=60)
```

**风险**：
- O→M1 是 `(232,148) → (280,148)` 水平线 — ✅ 安全（走廊区）
- M1→C 是 `(280,148) → (240,200)` 对角线 — **⚠️ 可能经过桌子区域**。Orion 的桌子右边缘约在 x=232，Parker 桌子左边缘约在 x=324。M1→C 的路线从 (280,148) 到 (240,200)，经过 ~(260,174) 附近——这里是两个上排桌子之间的间隙区，**勉强安全但很紧**
- M1→W 是 `(280,148) → (60,60)` 长对角线 — **⚠️ 高风险**，会穿过公告栏 (x=320,y=20) 和白板 (x=24,y=20) 之间区域，可能穿过 Orion 桌面区域上方

**结论**：无碰撞检测系统。路径设计通过节点位置尽量避开家具，但长对角线段（尤其 M1→W）存在视觉穿越风险。

**建议**：在 M1 和 W 之间增加中间节点（如 `W1: {x:60, y:148}`），让角色先水平走到 x=60 再垂直上升到白板。

---

### B-02 ⚠️ 同一角色连续收到两个任务时第二个被静默忽略

**位置**：`useTaskExecution.js` → `startExecution()` 第 42-45 行

```javascript
setExecutionStates(prev => {
  if (prev[charId]?.phase) return prev; // ← 如果已有 phase，直接跳过
  return prev;
});
```

**分析**：这个守卫检查在 `setExecutionStates` 内但**随后的所有逻辑（override、moveTask、setTimeout）仍然会执行**。守卫仅阻止了 state 更新，但：
1. `moveTask(task.id, 'doing')` 仍被调用 → 卡片被移到 doing
2. `charRefs.current[charId]?.current.setTemporaryOverride` 仍被调用 → **覆盖第一个任务的 override**
3. 新的 `setTimeout` 仍被注册 → **两组 timer 竞争**

**影响**：严重。第二个任务的 timer 会覆盖第一个任务的完成流程，导致状态混乱。

**修复建议**：将守卫提升到 `startExecution()` 函数入口处：
```javascript
const startExecution = useCallback((task) => {
  const charId = task.assignee;
  // 真正的守卫：放在所有副作用之前
  if (executionStates[charId]?.phase) return;
  // ... 后续逻辑
}, [executionStates, ...]);
```

或实现任务队列让后续任务排队等待。

---

### B-03 ⚠️ 彩蛋 override 与任务执行 override 互相覆盖

**位置**：`App.jsx` 彩蛋处理 vs `useTaskExecution.js` 执行流

**分析**：两个系统都调用同一个 `setTemporaryOverride(state, duration)`：
- 任务执行：`setTemporaryOverride('coding', 12000)` (12s)
- 咖啡彩蛋：`setTemporaryOverride('need coffee', 4000)` (4s)

`useStatusCycle.js` 中 `setTemporaryOverride` 的实现：
```javascript
const setTemporaryOverride = useCallback((state, duration = 4000) => {
  if (overrideTimerRef.current) clearTimeout(overrideTimerRef.current);
  setOverride(state);
  overrideTimerRef.current = setTimeout(() => setOverride(null), duration);
}, []);
```

**问题**：彩蛋的 4s override 会**清除**任务执行的 12s override timer。4s 后 override 变回 null，但 `useTaskExecution` 仍认为角色在 executing 阶段 → **角色回到正常轮转但进度条仍在显示**，造成视觉不一致。

**影响**：中等。用户在任务执行中触发彩蛋会导致 ~8s 的异常状态。

**修复建议**：`setTemporaryOverride` 增加优先级参数，或 `useTaskExecution` 使用独立的 override 通道而非共享 `setTemporaryOverride`。

---

### B-04 ⚠️ 两个角色走到同一位置时互相重叠

**位置**：`useCharacterWalk.js`

**分析**：路径节点是共享的（如咖啡机 C 点），两个角色可以同时目标为 C。系统没有占位检测，两个角色的 `(x, y)` 会完全重合，导致 DOM 元素叠在一起。

**影响**：低（纯视觉）。z-index 按 y 坐标排列 (`20 + y/PX`)，同 y 时 z-index 相同，渲染顺序取决于 DOM 顺序。

**建议**：在目的地等待时给第二个到达的角色添加 ±16px x 偏移。

---

### B-05 ⚠️ 行走中触发任务执行时行走不会中断

**位置**：`useCharacterWalk.js` 的 `startWalk()` 有 `executionStates` 守卫，但 `useTaskExecution` 的 `startExecution()` **不检查 walkStates**

**分析**：如果角色正在行走，用户提交新任务：
1. `useTaskExecution.startExecution` 被调用 → override 为 'receiving'
2. 但角色的 `walkState` 仍在 animate() 循环中 → 角色继续移动
3. 角色在行走途中播放 receiving 动画 → 视觉上异常

**影响**：中等。行走 rAF 循环不感知任务系统。

**修复建议**：`startExecution` 中检查 `walkStates`，如正在行走则先中止行走（或排队等行走结束）。

---

### B-06 ⚠️ 组件卸载时 `useTaskExecution` 的清理不完整

**位置**：`useTaskExecution.js` 卸载 cleanup

```javascript
useEffect(() => {
  return () => {
    Object.values(timersRef.current).forEach(t => {
      clearTimeout(t.phaseTimer);
      cancelAnimationFrame(t.progressRAF);
    });
  };
}, []);
```

**分析**：cleanup 在空依赖 `[]` 的 effect 中 — 只在组件完全卸载时运行。但 `progressRef.current[charId]` 中的 rAF 可能不在 `timersRef` 中（`beginExecuting` 中 `progressRef` 和 `timersRef` 分别存储 rAF ID）。具体看代码：
```javascript
// 在 beginExecuting 中：
progressRef.current[charId] = requestAnimationFrame(animateProgress);
// ...
timersRef.current[charId] = { phaseTimer, progressRAF: progressRef.current[charId] };
```
这里 `timersRef` 存的是 `requestAnimationFrame` 的**初始**返回值，但 `animateProgress` 内部递归调用 `progressRef.current[charId] = requestAnimationFrame(animateProgress)`，后续的 rAF ID 并未更新到 `timersRef` 中。

**影响**：低。组件卸载时（页面关闭）有少量 rAF 泄漏，但不影响运行时行为。正常完成流程中 `cancelAnimationFrame(progressRef.current[charId])` 在 `beginCompleting` 中正确调用。

---

### B-07 · characterStates 轮询延迟

**位置**：`App.jsx` → `setInterval(collectStates, 2000)`

**分析**：角色状态每 2s 采集一次传给 `useDialogueSystem` 和 `useTaskBoard`。这意味着：
- triggerState 自动移列最多延迟 2s
- 对话系统状态匹配最多延迟 2s

**影响**：低。用户不可感知。但如果角色状态在 2s 内经历了一个短状态 (如 `idle` 4s)，可能恰好被采集器错过。

---

## 四、质量评分

| 模块 | 评分 | 理由 |
|------|------|------|
| **基础场景渲染** | ⭐⭐⭐⭐⭐ | 14 种道具完整，纯 CSS 像素艺术，零图片依赖，环境动画丰富 |
| **角色状态循环** | ⭐⭐⭐⭐⭐ | `useStatusCycle` 设计优雅，override 机制强大，清理完备 |
| **任务看板** | ⭐⭐⭐⭐ | 三栏布局+表单完整，triggerState 联动巧妙。-1: 用户新建任务无队列机制 |
| **任务执行可视化** | ⭐⭐⭐½ | 三阶段状态机清晰，ProgressBar/CelebrationParticles 精致。-1.5: 不支持任务排队 (B-02)；override 冲突 (B-03) |
| **角色走动系统** | ⭐⭐⭐½ | BFS 寻路优雅，约束合理 (2人/30s冷却/任务屏蔽)。-1.5: M1→W 对角线穿越风险 (B-01)；无碰撞/占位检测 (B-04)；与任务执行无双向互锁 (B-05) |
| **对话系统** | ⭐⭐⭐⭐½ | 触发逻辑严谨 (去重/屏蔽/通配)，打字机效果好。-0.5: `$speaker/$target` 替换和方向箭头逻辑正确，但代码较复杂 |
| **彩蛋系统** | ⭐⭐⭐⭐⭐ | 7 个彩蛋全部实现，与 override 系统集成巧妙，白板长按+短按分流设计优秀 |
| **日夜循环** | ⭐⭐⭐⭐½ | 6 时段+手动切换+localStorage 完整。-0.5: 未验证 overlay 与新增粒子的 z-index 交互 |
| **InfoPanel** | ⭐⭐⭐⭐⭐ | 信息丰富，3 种关闭方式，智能定位，弹出动画精致 |
| **整体架构** | ⭐⭐⭐⭐ | 组件化清晰，Hook 分离得当，CSS 变量统一。-1: override 通道共享是全局隐患 |

---

## 五、即将到来功能的风险评估

### 5.1 角色能量系统

**概念**：每个角色有能量值，执行任务消耗能量，喝咖啡/休息恢复。

| 风险等级 | 受影响模块 | 破坏场景 |
|----------|-----------|----------|
| 🔴 高 | `useStatusCycle` | 能量耗尽需强制 override 为 "exhausted" — 但 override 通道已被彩蛋/任务/行走共享，新增一个来源进一步加剧 B-03 问题 |
| 🔴 高 | `useTaskExecution` | 能量不足时拒绝任务需要新的状态机分支 — 当前 `startExecution` 无拒绝路径 |
| 🟡 中 | `useCharacterWalk` | 走到咖啡机恢复能量需要行走系统与能量系统双向通信 |
| 🟢 低 | StatusBubble / InfoPanel | 新增能量显示仅为 UI 扩展 |

**建议**：先重构 override 系统为多优先级通道 (`priority: easter < task < energy`)，再引入能量系统。

### 5.2 任务依赖

**概念**：任务 B 依赖任务 A 完成后才可执行。

| 风险等级 | 受影响模块 | 分析 |
|----------|-----------|------|
| 🟡 中 | `useTaskBoard` | 需要在 addTask 时声明依赖关系，`completeTask` 后需检查解锁下游任务 — 逻辑可行但 state 结构需扩展 |
| 🟡 中 | TaskBoard UI | 当前三栏布局无法显示依赖关系。需要：卡片间连线 / 依赖标记 / 锁定态卡片灰显。480px 宽度下 3 栏已较拥挤 — **可承受但需精心设计** |
| 🔴 高 | `useTaskExecution` | 已有 B-02 问题（不支持排队），任务依赖要求排队+条件触发，是对当前状态机的重大重构 |
| 🟢 低 | 角色/行走/对话 | 不受影响 |

**建议**：先解决 B-02（实现任务队列），再考虑依赖系统。

### 5.3 性能风险：更多动画 + 状态 + 计算

| 当前负载 | 基线 |
|----------|------|
| CSS 动画 | ~15 个并发 (4×breathing + 4×screenFlicker + 3×plant + 3×steam + windowShimmer) |
| JS timers | ~10 个 (4×statusCycle + clock + dialogueCheck + idleCheck + stateCollector + dayNight + 任务执行中的 rAF) |
| React 重渲染 | 每 2s 全量 state 采集 → App 重渲染 → 所有子组件 |

| 新增后预估 | 增量 |
|------------|------|
| 能量系统 | +4 个 interval (每角色能量 tick) + 能量条 UI (4 个新 DOM) |
| 任务依赖 | +N 个条件检查 (每次 completeTask 后) |
| 更多动画 | +4-8 个 CSS 动画 (能量条闪烁/耗尽抖动等) |

**风险评估**：
- **中等**。当前架构下最大瓶颈是 `App.jsx` 每 2s 全量重渲染 — 所有子组件都会 re-render。新增更多 state source 会加剧这个问题。
- `useCharacterWalk` 使用 `requestAnimationFrame` 驱动位置更新，每帧调用 `setWalkStates` → React re-render → **60fps 级别的 state 更新**。当 2 个角色同时行走时，实际上是每帧 2 次 `setState`。
- CelebrationParticles 使用 CSS animation，性能好。但如果未来增加更多粒子类型（能量粒子等），需确保都用 CSS 而非 JS 驱动。

**建议**：
1. `useCharacterWalk` 的位置更新改用 `useRef` + 直接 DOM 操作 (`element.style.left = ...`)，避免每帧 React re-render
2. `App.jsx` 的 `characterStates` 采集考虑使用 `React.memo` 优化子组件
3. 引入 `React.useMemo` / `React.useCallback` 防止不必要的子组件重渲染（部分已有，但 Character 列表的 map render 每次都重建 props）
