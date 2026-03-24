# Pixel Office — 复杂功能需求规格文档

> 版本 v1.0 · PM Agent · 2026-03-16
>
> 基于完整源码审查（55 文件 / 5,873 行），涵盖所有现有 Hooks、组件和数据文件。
>
> 包含三个复杂功能：A 情绪能量系统 / B 技能树匹配系统 / C 协作依赖系统

---

## 目录

- [功能 A：角色情绪与能量系统](#功能-a角色情绪与能量系统)
- [功能 B：角色技能树与任务匹配系统](#功能-b角色技能树与任务匹配系统)
- [功能 C：实时协作与任务依赖系统](#功能-c实时协作与任务依赖系统)
- [三功能交叉依赖分析](#三功能交叉依赖分析)
- [总工作量与路线图](#总工作量与路线图)

---

# 功能 A：角色情绪与能量系统

## A.1 用户场景

### 场景 A-1：Devon 深夜加班耗尽能量

Devon 连续编码 3 轮循环（约 45s 场景时间），能量从初始 85 降到 18。
精灵开始打瞌睡（头缓慢下沉 + 上浮循环），头顶能量条变红。StatusBubble 显示"😴 需要休息"。
5 秒后 Devon 自动站起来走向咖啡机（useCharacterWalk 集成），到达后能量快速回复到 70。
回到桌前后恢复正常 coding 动画，能量条变回绿色。

### 场景 A-2：Quinn 发现 Bug 后情绪波动

Quinn 处于 `found-bug` 状态时获得 +5 情绪值（成就感）。但如果连续 3 次进入
`found-bug`（说明项目质量差），情绪转为 `stressed`，脸上出现像素汗珠。
此时 Quinn 的任务执行速度降低 20%（进度条填充变慢）。Orion 的对话系统会触发
安慰对话："别急，一个一个修 🛠️"。

### 场景 A-3：用户连续派 3 个任务给 Parker

用户通过看板快速给 Parker 派了 3 个任务。Parker 的能量因连续工作从 80 降到 35，
情绪从 `happy` → `neutral` → `stressed`。精灵眉毛变为倒八字 + 嘴角下沉。
头顶出现小闹钟图标（"超负荷"提示）。用户需要等待 Parker 自然恢复或去咖啡机。

### 场景 A-4：团队集体低能量

当 3 个或更多角色能量 < 30，看板底部出现全局警告条：
"⚠️ 团队能量告急！考虑让大家休息一下？" 用户可点击全局"休息"按钮，
所有角色同时进入 idle 状态 10 秒，能量快速回升。

## A.2 数据结构

```typescript
/** 情绪枚举 */
type Mood = 'happy' | 'neutral' | 'stressed' | 'exhausted';

/** 单个角色的能量/情绪状态 */
interface EnergyState {
  energy: number;             // 0-100，当前能量值
  mood: Mood;                 // 当前情绪
  lastWorkStart: number;      // 最近一次进入工作状态的时间戳
  consecutiveWorkMs: number;  // 连续工作毫秒数（idle 归零）
  tasksCompletedStreak: number; // 连续完成任务数（失败归零）
  lastCoffeeTime: number;     // 上次喝咖啡时间戳（冷却用）
  moodChangedAt: number;      // 情绪上次变化时间戳（防止频繁切换）
}

/** 全体角色能量状态 */
type AllEnergyStates = Record<CharacterId, EnergyState>;

/** 能量系统常量 */
interface EnergyConstants {
  INITIAL_ENERGY: Record<CharacterId, number>;  // 初始能量
  DRAIN_RATES: Record<WorkState, number>;       // 每秒消耗（能量/秒）
  RECOVERY_RATES: {
    idle: number;       // idle 状态恢复速率
    coffee: number;     // 咖啡恢复速率
    globalRest: number; // 全局休息恢复速率
  };
  MOOD_THRESHOLDS: {
    happy: number;      // energy > 此值 → happy
    neutral: number;    // energy > 此值 → neutral
    stressed: number;   // energy > 此值 → stressed
    exhausted: number;  // energy ≤ 此值 → exhausted
  };
  COFFEE_COOLDOWN_MS: number; // 咖啡冷却时间
  AUTO_COFFEE_THRESHOLD: number; // 自动去咖啡机的能量阈值
  SPEED_MODIFIERS: Record<Mood, number>; // 情绪对执行速度的乘数
}
```

## A.3 数值公式

### 能量消耗

```javascript
// src/data/energyConfig.js

export const INITIAL_ENERGY = {
  orion:  80,  // 统筹者精力充沛
  parker: 75,  // PM 久坐耗能
  devon:  85,  // 码农靠咖啡活着
  quinn:  78,  // 测试员注意力消耗大
};

/**
 * 能量消耗率（每秒，基于真实时间）
 * 映射：场景时间 1s = 真实时间 1s
 * 设计原则：coding 最耗能，idle 缓慢恢复
 */
export const DRAIN_RATES = {
  coding:     0.25,   // 100→0 需要 400s ≈ 6.7min
  debugging:  0.35,   // 最消耗，100→0 需 286s ≈ 4.8min
  testing:    0.22,
  planning:   0.18,
  reviewing:  0.15,
  meeting:    0.20,
  delegating: 0.12,
  thinking:   0.10,
  idle:      -0.08,   // 负值 = 恢复，0→100 需 1250s ≈ 20.8min
  'found-bug': 0.30,  // 高度紧张
};

/**
 * 特殊恢复速率
 */
export const RECOVERY = {
  coffee:      2.0,    // 喝咖啡时 2/s，3s 恢复 → +6 能量
  coffeeBurst: 15,     // 到达咖啡机瞬间恢复
  globalRest:  0.5,    // 全局休息按钮
};

export const COFFEE_COOLDOWN_MS = 60000; // 60s 喝咖啡冷却
export const AUTO_COFFEE_THRESHOLD = 20; // <20 自动去咖啡机
```

### 情绪计算

```javascript
/**
 * 情绪由三个因子综合决定：
 *   1. 当前能量值（权重 50%）
 *   2. 连续工作时间（权重 30%）
 *   3. 近期任务结果（权重 20%）
 */
export function calculateMood(energyState) {
  const { energy, consecutiveWorkMs, tasksCompletedStreak } = energyState;

  // Factor 1: 能量分 (0-100)
  const energyScore = energy;

  // Factor 2: 连续工作惩罚 (0-100, 越高越疲劳)
  // 连续工作 0s → 100, 60s → 50, 120s → 0
  const workFatigue = Math.max(0, 100 - (consecutiveWorkMs / 1200));

  // Factor 3: 任务成就加成 (0-100)
  // 连续完成 0 个 → 50, 1 个 → 65, 2 个 → 80, 3+ → 100
  const achievementBonus = Math.min(100, 50 + tasksCompletedStreak * 15);

  // 加权平均
  const composite = energyScore * 0.5 + workFatigue * 0.3 + achievementBonus * 0.2;

  if (composite > 70) return 'happy';
  if (composite > 45) return 'neutral';
  if (composite > 20) return 'stressed';
  return 'exhausted';
}
```

### 情绪对执行速度的影响

```javascript
export const SPEED_MODIFIERS = {
  happy:     1.15,  // +15% 速度（进度条填充加快）
  neutral:   1.00,  // 基准
  stressed:  0.80,  // -20% 速度
  exhausted: 0.65,  // -35% 速度 + 可能"罢工"
};

// 应用于 useTaskExecution 的 execDuration:
// adjustedDuration = DEFAULT_EXEC_MS / SPEED_MODIFIERS[mood]
// happy:     12000 / 1.15 ≈ 10,435ms （更快完成）
// exhausted: 12000 / 0.65 ≈ 18,462ms （慢了 54%）
```

## A.4 状态机

```
                    ┌──────────────────────────────────────────────┐
                    │                                              │
                    ▼                                              │
              ┌──────────┐    composite > 70    ┌──────────┐      │
              │  happy   │ ◄─────────────────── │ neutral  │      │
              │  😊      │                      │  😐      │      │
              └────┬─────┘                      └────┬─────┘      │
                   │ composite ≤ 70                  │             │
                   │ (持续 5s 才切换)                 │ composite ≤ 45
                   ▼                                 ▼             │
              ┌──────────┐                      ┌──────────┐      │
              │ neutral  │ ◄─── composite > 45 ─│ stressed │      │
              │  😐      │                      │  😓      │      │
              └──────────┘                      └────┬─────┘      │
                                                     │             │
                                              composite ≤ 20      │
                                                     ▼             │
                                                ┌──────────┐      │
                                                │exhausted │ ─────┘
                                                │  😴      │ coffee/rest
                                                └──────────┘ 触发恢复

防抖规则: 情绪切换最小间隔 5 秒（moodChangedAt + 5000 < Date.now()）
```

### 自动咖啡触发流程

```
energy < 20 且 不在走动中 且 不在执行任务 且 咖啡冷却结束
  → useCharacterWalk.triggerWalk(charId, 'C')
  → 到达咖啡机: energy += coffeeBurst (15)
  → 等待 3s: energy += coffee * 3 (6)
  → 返回桌前
  → 总计恢复约 +21 能量
```

## A.5 UI 组件规格

### A.5.1 迷你能量条（EnergyBar）

```
位置: 角色头顶，StatusBubble 左侧旁边
尺寸: 24×4px (6×1 像素块)
层级: z-index: 105 (StatusBubble=100, ProgressBar=120)

颜色映射:
  energy > 60  → #2ECC71 (绿)
  energy > 30  → #F39C12 (橙)
  energy ≤ 30  → #E74C3C (红) + 闪烁动画

结构:
┌────────────────────────┐
│ ████████████░░░░░░░░░░ │  ← 填充宽度 = (energy/100) × 22px
└────────────────────────┘
  背景: #2A2A4E
  边框: 1px solid #444
  填充: 角色主色 → 上述颜色映射

低能量闪烁:
@keyframes energyBlink {
  0%, 100% { opacity: 1; }
  50%      { opacity: 0.4; }
}
.energy-bar-low { animation: energyBlink 0.8s ease-in-out infinite; }
```

**新增组件**：`src/components/EnergyBar/EnergyBar.jsx + .css`

```jsx
export function EnergyBar({ energy, visible = true }) {
  if (!visible) return null;
  const color = energy > 60 ? '#2ECC71' : energy > 30 ? '#F39C12' : '#E74C3C';
  const isLow = energy <= 30;
  return (
    <div className={`energy-bar ${isLow ? 'energy-bar-low' : ''}`}>
      <div className="energy-bar-fill" style={{ width: `${energy}%`, background: color }} />
    </div>
  );
}
```

```css
.energy-bar {
  position: absolute;
  top: -44px;       /* StatusBubble 在 -36px，再往上 */
  left: 50%;
  transform: translateX(-50%);
  width: 24px;
  height: 4px;
  background: #2A2A4E;
  border: 1px solid #444;
  z-index: 105;
  pointer-events: none;
  overflow: hidden;
}

.energy-bar-fill {
  height: 100%;
  transition: width 1s linear, background 0.5s;
}
```

### A.5.2 精灵情绪视觉反馈

| 情绪 | 眼睛变化 | 嘴巴变化 | 附加效果 |
|------|----------|----------|----------|
| `happy` | 正常 | 嘴角上扬 2px 弧线（clip-path 微笑） | 偶尔冒 ♪ 音符粒子（1/30s） |
| `neutral` | 正常 | 正常直线 | — |
| `stressed` | 眉毛倒八字（两个 2×1px 对角线） | 波浪嘴（~） | 头右上方冒汗珠（4×4px 蓝色方块，1s 淡出循环） |
| `exhausted` | 闭眼（横线 3×1px） | 张嘴打哈欠（2×2px） | 打瞌睡动画（整个精灵 Y 轴 ±4px 缓慢循环 3s） + 💤 气泡 |

**打瞌睡动画**：

```css
.dozing-anim {
  animation: doze 3s ease-in-out infinite;
}

@keyframes doze {
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(4px); }
}
```

**汗珠粒子**：

```jsx
// 在 CharacterSprite 内条件渲染
{mood === 'stressed' && (
  <div className="sweat-drop" style={{
    position: 'absolute', top: 3 * PX, right: 4 * PX,
    width: PX, height: 2 * PX, background: '#74B9FF',
  }} />
)}
```

```css
.sweat-drop {
  animation: sweatDrip 1.5s ease-in infinite;
}

@keyframes sweatDrip {
  0%   { opacity: 1; transform: translateY(0); }
  80%  { opacity: 1; transform: translateY(8px); }
  100% { opacity: 0; transform: translateY(12px); }
}
```

### A.5.3 InfoPanel 能量/情绪展示

在现有 InfoPanel 中新增一行：

```
┌─────────────────────────────┐
│  🟢 Devon — Dev Agent       │
│  状态: coding               │
│  ────────────────────────── │
│  ⚡ 能量  ████████░░░  72%  │  ← 新增行
│  😊 情绪  happy             │  ← 新增行
│  🏃 速度  +15%              │  ← 新增行（情绪加成）
│  ────────────────────────── │
│  当前任务: 写排序函数        │
│  ...                        │
└─────────────────────────────┘
```

## A.6 核心 Hook

```javascript
// src/hooks/useEnergySystem.js

export function useEnergySystem({ characterStates, executionStates, walkStates }) {
  const [energyStates, setEnergyStates] = useState(() => initializeEnergy());
  const prevTickRef = useRef(Date.now());

  // Tick every 1 second — update energy drain/recovery
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const dt = (now - prevTickRef.current) / 1000; // seconds elapsed
      prevTickRef.current = now;

      setEnergyStates(prev => {
        const next = { ...prev };
        for (const charId of CHAR_IDS) {
          const state = characterStates[charId] || 'idle';
          const isWalking = walkStates[charId]?.isWalking;
          const isExecuting = executionStates[charId]?.phase === 'executing';

          const rate = isWalking ? -0.05 // 走动时微恢复
            : DRAIN_RATES[state] ?? 0;

          let newEnergy = Math.max(0, Math.min(100, prev[charId].energy + rate * dt * -1));
          // 注意: DRAIN_RATES 正值=消耗, idle 负值=恢复

          // 更新连续工作时间
          const isWorking = rate > 0;
          const consecutiveWorkMs = isWorking
            ? prev[charId].consecutiveWorkMs + dt * 1000
            : 0; // idle/walking 归零

          // 计算情绪
          const moodInput = { energy: newEnergy, consecutiveWorkMs, tasksCompletedStreak: prev[charId].tasksCompletedStreak };
          const newMood = calculateMood(moodInput);

          // 防抖: 5s 内不切换
          const moodLocked = now - prev[charId].moodChangedAt < 5000;
          const finalMood = moodLocked ? prev[charId].mood : newMood;

          next[charId] = {
            ...prev[charId],
            energy: newEnergy,
            mood: finalMood,
            consecutiveWorkMs,
            moodChangedAt: finalMood !== prev[charId].mood ? now : prev[charId].moodChangedAt,
          };
        }
        return next;
      });
    };

    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [characterStates, executionStates, walkStates]);

  // Boost energy when task completes
  const onTaskCompleted = useCallback((charId) => {
    setEnergyStates(prev => ({
      ...prev,
      [charId]: {
        ...prev[charId],
        energy: Math.min(100, prev[charId].energy + 5),
        tasksCompletedStreak: prev[charId].tasksCompletedStreak + 1,
      },
    }));
  }, []);

  // Coffee boost
  const onCoffee = useCallback((charId) => {
    const now = Date.now();
    setEnergyStates(prev => {
      if (now - prev[charId].lastCoffeeTime < COFFEE_COOLDOWN_MS) return prev;
      return {
        ...prev,
        [charId]: {
          ...prev[charId],
          energy: Math.min(100, prev[charId].energy + RECOVERY.coffeeBurst),
          lastCoffeeTime: now,
        },
      };
    });
  }, []);

  // Get speed modifier for task execution
  const getSpeedModifier = useCallback((charId) => {
    return SPEED_MODIFIERS[energyStates[charId]?.mood || 'neutral'];
  }, [energyStates]);

  return {
    energyStates,
    onTaskCompleted,
    onCoffee,
    getSpeedModifier,
  };
}
```

## A.7 与现有系统的集成点

| 现有模块 | 集成方式 | 改动量 |
|----------|----------|--------|
| `useStatusCycle` | **无改动**。能量系统读取 `characterStates`，不修改状态循环 | 零 |
| `useTaskExecution` | 读取 `getSpeedModifier(charId)` 调整 `execDuration` | 小（3 行） |
| `useCharacterWalk` | 能量系统调用 `triggerWalk(charId, 'C')` 触发自动咖啡走动 | 小（5 行） |
| `useDialogueSystem` | 新增情绪触发对话（如 exhausted 时安慰对话） | 中（新增 ~8 条对话到 dialogues.js） |
| `CharacterSprite.jsx` | 新增 `mood` prop → 眼睛/嘴巴/汗珠/打瞌睡条件渲染 | 中（~40 行） |
| `Character.jsx` | 新增 `<EnergyBar>` 渲染 + 传递 mood prop | 小（5 行） |
| `InfoPanel.jsx` | 新增能量/情绪/速度行 | 小（15 行） |
| `App.jsx` | 调用 `useEnergySystem`，传递 `energyStates` 给角色 | 小（10 行） |

## A.8 边界情况

| 场景 | 处理 |
|------|------|
| 能量恰好为 0 时收到新任务 | 角色进入 `exhausted` 拒绝态：摇头 + 对话"让我先休息一下…"，任务弹回 todo |
| 两个角色同时 < 20 要去咖啡机 | useCharacterWalk 的 MAX_WALKERS=2 允许两人同时走动，但同一目的地需排队（先到者占位，后者在旁边等 1s） |
| 用户手动点击咖啡机时角色自动走过去 | 现有 `handleCoffeeClick` 触发 Devon 的 override；能量系统额外触发 `onCoffee('devon')` 恢复能量 |
| 全局休息按钮和任务执行冲突 | 正在执行任务的角色不受全局休息影响（任务优先），但任务完成后立即进入休息恢复 |
| 页面刷新后能量重置 | 使用 `localStorage` 持久化 `energyStates`（key: `pixelOffice_energy`），加载时恢复 |
| 情绪在 happy/neutral 边界来回震荡 | 5s 防抖 + composite 分数需要持续超过阈值 5s 才切换 |

## A.9 文件清单与工作量

| 操作 | 文件 | 工作量 |
|------|------|--------|
| 新增 | `src/data/energyConfig.js` — 常量、公式 | S 0.5d |
| 新增 | `src/hooks/useEnergySystem.js` — 核心 Hook | L 3d |
| 新增 | `src/components/EnergyBar/EnergyBar.jsx + .css` | S 0.5d |
| 修改 | `src/components/Character/CharacterSprite.jsx` — mood 视觉 | M 2d |
| 修改 | `src/components/Character/Character.jsx` — EnergyBar + mood | S 0.5d |
| 修改 | `src/hooks/useTaskExecution.js` — speedModifier | S 0.5d |
| 修改 | `src/components/InfoPanel/InfoPanel.jsx` — 能量行 | S 0.5d |
| 修改 | `src/data/dialogues.js` — 8 条情绪对话 | S 0.5d |
| 修改 | `src/App.jsx` — useEnergySystem 调用 | S 0.5d |
| **总计** | | **~8.5d** |

---

# 功能 B：角色技能树与任务匹配系统

## B.1 用户场景

### 场景 B-1：用户给 Quinn 分配编码任务

用户在看板新建任务"实现搜索功能"，选择指派给 Quinn。系统检测到任务标题包含"实现"
关键词，推断需要 `coding ≥ 6`。Quinn 的 coding 技能只有 3 分。

看板显示适配度 **38%**（红色）。Quinn 摇头动画 + 对话"写代码…不太擅长，找 Devon 吧？"
系统高亮 Devon（coding=9，适配度 92%），用户可一键重新指派。

### 场景 B-2：任务需要跨领域技能

用户创建任务"设计并实现数据可视化组件"，手动配置技能需求：
`coding ≥ 7, design ≥ 5`。系统计算所有角色适配度：
- Devon: coding=9, design=4 → 适配度 78%（coding 满足，design 差 1 分扣分）
- Parker: coding=4, design=7 → 适配度 65%（design 满足，coding 差 3 分扣分多）
- 最佳组合提示："Devon + Parker 协作适配度 95%"（→ 引导到功能 C）

### 场景 B-3：技能成长反馈

Devon 完成一个 coding 类任务后，技能面板闪烁：`coding: 9.0 → 9.2 (+0.2)`。
InfoPanel 的雷达图对应轴微微外扩 + 金色光晕。角色对话："又精进了 ✨"。

经过多轮任务后 Devon 的 `communication` 从 3 升到 5（因为完成了几个需要写文档的任务），
InfoPanel 显示"🏆 Devon 解锁新成就：沟通达人！"。

### 场景 B-4：看板智能推荐

用户打开新任务表单，输入标题"修复登录页 CSS bug"。
系统实时分析关键词（修复 → debugging, CSS → design），
在角色选择器旁显示推荐排序：

```
推荐: 🟢 Devon 87% ≫ 🟠 Quinn 62% ≫ 🔵 Parker 41% ≫ 🟣 Orion 35%
```

## B.2 数据结构

```typescript
/** 技能维度 */
type SkillDimension = 'coding' | 'testing' | 'design' | 'communication' | 'speed' | 'quality';

/** 角色技能配置 */
interface CharacterSkills {
  coding: number;          // 1-10, 编码能力
  testing: number;         // 1-10, 测试能力
  design: number;          // 1-10, 设计/UI 感
  communication: number;   // 1-10, 沟通协调
  speed: number;           // 1-10, 执行速度
  quality: number;         // 1-10, 产出质量
}

/** 任务技能需求 */
interface TaskSkillRequirement {
  dimension: SkillDimension;
  minLevel: number;  // 1-10
  weight: number;    // 0-1, 该维度在适配度计算中的权重（默认 1）
}

/** 扩展后的任务数据 */
interface TaskWithSkills extends Task {
  skillRequirements?: TaskSkillRequirement[];  // 手动或自动推断
  autoDetectedSkills?: TaskSkillRequirement[]; // 关键词自动推断结果
}

/** 匹配结果 */
interface MatchResult {
  characterId: CharacterId;
  fitness: number;          // 0-100 适配百分比
  details: {
    dimension: SkillDimension;
    required: number;
    actual: number;
    gap: number;            // positive = 超出, negative = 不足
    contribution: number;   // 该维度对总分的贡献
  }[];
  recommendation: string;   // 人类可读推荐文案
}

/** 技能成长记录 */
interface SkillGrowth {
  characterId: CharacterId;
  dimension: SkillDimension;
  oldValue: number;
  newValue: number;
  taskId: string;
  timestamp: number;
}
```

## B.3 初始技能数据

```javascript
// src/data/skillConfig.js

export const CHARACTER_SKILLS = {
  orion: {
    coding: 5, testing: 4, design: 5,
    communication: 9, speed: 6, quality: 8,
  },
  parker: {
    coding: 4, testing: 5, design: 7,
    communication: 8, speed: 7, quality: 7,
  },
  devon: {
    coding: 9, testing: 5, design: 4,
    communication: 3, speed: 9, quality: 8,
  },
  quinn: {
    coding: 3, testing: 9, design: 3,
    communication: 5, speed: 6, quality: 9,
  },
};

export const SKILL_LABELS = {
  coding: '💻 编码',
  testing: '🔬 测试',
  design: '🎨 设计',
  communication: '💬 沟通',
  speed: '⚡ 速度',
  quality: '✨ 质量',
};

export const SKILL_COLORS = {
  coding: '#2ECC71',
  testing: '#E67E22',
  design: '#9B59B6',
  communication: '#3498DB',
  speed: '#F1C40F',
  quality: '#E74C3C',
};
```

### 关键词 → 技能自动推断

```javascript
// src/data/skillConfig.js

export const SKILL_KEYWORDS = {
  coding: ['写', '实现', '开发', '编码', '函数', '组件', '重构', '代码', 'API', '接口', '功能'],
  testing: ['测试', '验证', '回归', 'QA', '检查', '验收', 'bug', '修复', '排查'],
  design: ['设计', 'UI', 'UX', '布局', '样式', 'CSS', '动画', '视觉', '界面', '像素'],
  communication: ['文档', '需求', '规划', '协调', '沟通', '会议', 'PRD', '评审', '汇报'],
  speed: ['紧急', '加急', '快速', '热修复', 'hotfix', '赶工'],
  quality: ['优化', '性能', '重构', '架构', '规范', '代码审查', 'review'],
};

/**
 * 从任务标题自动推断技能需求
 */
export function inferSkillRequirements(title) {
  const requirements = [];
  for (const [dimension, keywords] of Object.entries(SKILL_KEYWORDS)) {
    const matches = keywords.filter(kw => title.toLowerCase().includes(kw.toLowerCase()));
    if (matches.length > 0) {
      // 匹配到的关键词越多，要求越高
      const minLevel = Math.min(10, 5 + matches.length);
      const weight = Math.min(1, 0.5 + matches.length * 0.2);
      requirements.push({ dimension, minLevel, weight });
    }
  }
  // 如果没匹配到任何关键词，默认要求 coding ≥ 5
  if (requirements.length === 0) {
    requirements.push({ dimension: 'coding', minLevel: 5, weight: 0.5 });
  }
  return requirements;
}
```

## B.4 匹配算法

```javascript
/**
 * 计算角色对任务的适配度 (0-100%)
 *
 * 算法:
 *   对每个技能需求维度:
 *     gap = actual - required
 *     if gap >= 0:  dimScore = 100 （满足需求）
 *     if gap < 0:   dimScore = max(0, 100 + gap * 20)  （每差 1 分扣 20%）
 *     contribution = dimScore * weight
 *   fitness = sum(contribution) / sum(weights)
 */
export function calculateFitness(characterSkills, requirements) {
  if (!requirements || requirements.length === 0) return 100;

  let totalWeightedScore = 0;
  let totalWeight = 0;
  const details = [];

  for (const req of requirements) {
    const actual = characterSkills[req.dimension] || 0;
    const gap = actual - req.minLevel;
    const dimScore = gap >= 0 ? 100 : Math.max(0, 100 + gap * 20);
    const contribution = dimScore * req.weight;

    totalWeightedScore += contribution;
    totalWeight += req.weight;

    details.push({
      dimension: req.dimension,
      required: req.minLevel,
      actual,
      gap,
      contribution: Math.round(contribution),
    });
  }

  const fitness = totalWeight > 0 ? Math.round(totalWeightedScore / totalWeight) : 100;

  return { fitness, details };
}

/**
 * 对所有角色排名，返回推荐列表
 */
export function rankCharacters(requirements) {
  return CHAR_IDS.map(charId => {
    const skills = CHARACTER_SKILLS[charId];
    const { fitness, details } = calculateFitness(skills, requirements);
    const recommendation = generateRecommendation(charId, fitness, details);
    return { characterId: charId, fitness, details, recommendation };
  }).sort((a, b) => b.fitness - a.fitness);
}

function generateRecommendation(charId, fitness, details) {
  const name = CHARACTERS.find(c => c.id === charId).name;
  if (fitness >= 80) return `${name} 非常适合这个任务 ✅`;
  if (fitness >= 60) return `${name} 基本胜任，部分维度稍弱`;
  if (fitness >= 40) return `${name} 勉强可以，建议找更合适的人`;
  return `${name} 不太适合，建议更换指派`;
}
```

### 技能成长公式

```javascript
/**
 * 任务完成后的技能成长
 *
 * 成长量 = BASE_GROWTH × difficulty_factor × diminishing_returns
 *
 * BASE_GROWTH: 0.15
 * difficulty_factor: 任务需求的 minLevel / 10 (需求越高成长越多)
 * diminishing_returns: max(0.2, 1 - (currentSkill - 5) × 0.15)
 *   技能 ≤5 时收益接近 100%，技能 9 时收益降到 40%，10 封顶不涨
 */
export function calculateGrowth(currentSkill, requiredLevel) {
  if (currentSkill >= 10) return 0;

  const BASE = 0.15;
  const diffFactor = Math.max(0.5, requiredLevel / 10);
  const dimReturns = Math.max(0.2, 1 - (currentSkill - 5) * 0.15);
  const growth = BASE * diffFactor * dimReturns;

  return Math.round(growth * 100) / 100; // 精确到 0.01
}
```

## B.5 UI 组件规格

### B.5.1 雷达图（SkillRadar）

在 InfoPanel 中展示角色 6 维技能的雷达图。

```
位置: InfoPanel 内，角色描述下方
尺寸: 120×120px
技术: 纯 CSS + inline SVG (不引入图表库)

         quality
           ╱╲
    speed ╱    ╲ coding
         │      │
  commun  ╲    ╱ testing
           ╲╱
          design

SVG 实现:
- 6 条轴线 (灰色 #444, 1px)
- 3 层同心六边形网格 (opacity 0.1/0.15/0.2)
- 填充多边形 (角色主色, opacity 0.3)
- 边框多边形 (角色主色, 2px)
- 6 个顶点圆点 (4×4px 角色主色方块)
- 6 个标签 (font-size: 5px, Press Start 2P)

技能成长动画:
- 新旧多边形之间 CSS transition 0.8s ease-out
- 变化的顶点闪烁金色 (#FFD700) 0.5s
```

**新增组件**：`src/components/SkillRadar/SkillRadar.jsx + .css`

```jsx
export function SkillRadar({ skills, color, growth }) {
  // skills: { coding: 9, testing: 5, ... }
  // growth: { coding: 0.2, ... } | null (有成长时高亮)
  const dimensions = ['coding', 'testing', 'design', 'communication', 'speed', 'quality'];
  const center = 60; // 中心点
  const radius = 50; // 最大半径

  // 将技能值(1-10)映射到半径(0-50)
  const points = dimensions.map((dim, i) => {
    const angle = (Math.PI * 2 * i) / 6 - Math.PI / 2;
    const r = (skills[dim] / 10) * radius;
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
      dim,
      value: skills[dim],
    };
  });

  const polygonPoints = points.map(p => `${p.x},${p.y}`).join(' ');

  return (
    <svg className="skill-radar" width="120" height="120" viewBox="0 0 120 120">
      {/* Grid rings at 33%, 66%, 100% */}
      {[0.33, 0.66, 1].map(scale => (
        <polygon key={scale}
          points={dimensions.map((_, i) => {
            const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
            return `${center + radius * scale * Math.cos(a)},${center + radius * scale * Math.sin(a)}`;
          }).join(' ')}
          fill="none" stroke="#444" strokeWidth="0.5" opacity={0.3}
        />
      ))}
      {/* Axis lines */}
      {dimensions.map((_, i) => {
        const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
        return <line key={i} x1={center} y1={center}
          x2={center + radius * Math.cos(a)} y2={center + radius * Math.sin(a)}
          stroke="#444" strokeWidth="0.5" />;
      })}
      {/* Filled area */}
      <polygon points={polygonPoints} fill={color} fillOpacity={0.3}
        stroke={color} strokeWidth="2" className="skill-polygon" />
      {/* Vertex dots + labels */}
      {points.map((p, i) => (
        <g key={i}>
          <rect x={p.x - 2} y={p.y - 2} width="4" height="4" fill={color} />
          <text x={p.x + (p.x > center ? 6 : -6)} y={p.y + 2}
            textAnchor={p.x > center ? 'start' : 'end'}
            className="skill-label">{SKILL_LABELS[p.dim]?.slice(2)} {p.value}</text>
        </g>
      ))}
    </svg>
  );
}
```

### B.5.2 任务表单 — 技能需求配置

在 `NewTaskFormModal` 中新增"技能需求"区域（默认折叠，可展开）：

```
技能需求 (自动推断: coding≥6, design≥5)     [展开编辑 ▼]

展开后:
┌──────────────────────────────────┐
│ 💻 编码  ████████░░  8  [- / +] │
│ 🔬 测试  ░░░░░░░░░░  0  [- / +] │
│ 🎨 设计  ██████░░░░  5  [- / +] │
│ 💬 沟通  ░░░░░░░░░░  0  [- / +] │
│ ⚡ 速度  ░░░░░░░░░░  0  [- / +] │
│ ✨ 质量  ░░░░░░░░░░  0  [- / +] │
│                                  │
│ 推荐: 🟢Devon 87% > 🔵Parker 65%│
└──────────────────────────────────┘
```

每个维度是一个 0-10 的滑块（像素风格：10 个小方块，点击切换填充/空）。
值为 0 表示不要求。

### B.5.3 看板卡片适配度标识

`TaskCard` 右上角显示适配度小标签：

```css
.task-card-fitness {
  position: absolute;
  top: 2px;
  right: 2px;
  font-size: 5px;
  padding: 1px 3px;
  border: 1px solid;
}

.fitness-high  { color: #2ECC71; border-color: #2ECC71; } /* ≥ 80% */
.fitness-mid   { color: #F39C12; border-color: #F39C12; } /* 50-79% */
.fitness-low   { color: #E74C3C; border-color: #E74C3C; } /* < 50% */
```

## B.6 与现有系统的集成点

| 现有模块 | 集成方式 | 改动量 |
|----------|----------|--------|
| `characters.js` | 新增 `skills` 字段（或引用 skillConfig.js） | 小 |
| `useTaskBoard.addTask` | 扩展参数，增加 `skillRequirements` | 小 |
| `useTaskExecution` | 开始执行前检查适配度，< 40% 触发拒绝流程 | 中 |
| `TaskBoard.jsx / NewTaskFormModal` | 新增技能需求配置 UI + 推荐排序 | 中 |
| `TaskCard.jsx` | 显示适配度标签 | 小 |
| `InfoPanel.jsx` | 新增 SkillRadar 雷达图 | 中 |
| `dialogues.js` | 新增技能不足/成长对话 | 小 |
| `App.jsx` | 实例化 useSkillSystem，传递技能数据 | 小 |

## B.7 边界情况

| 场景 | 处理 |
|------|------|
| 任务标题不含任何关键词 | 使用默认推断 `coding ≥ 5`，适配度按此计算 |
| 用户手动设置全维度为 0 | 等同于无技能需求，所有角色适配度 100% |
| 技能达到 10 后继续完成任务 | 不再增长（10 是天花板），对话："已经是专家了 🏅" |
| 角色技能被多个维度拉低 | 适配度公式按权重加权，单维度不足不会直接归零 |
| 用户从推荐列表中选择低适配度角色 | 允许（显示警告但不阻止），只是执行时会触发"勉强接受"动画 |
| 技能成长与 localStorage 持久化 | 使用 `pixelOffice_skills` 持久化当前技能值 |

## B.8 文件清单与工作量

| 操作 | 文件 | 工作量 |
|------|------|--------|
| 新增 | `src/data/skillConfig.js` — 技能数据/关键词/公式 | M 1.5d |
| 新增 | `src/hooks/useSkillSystem.js` — 匹配/成长/推荐 | M 2d |
| 新增 | `src/components/SkillRadar/SkillRadar.jsx + .css` — 雷达图 | M 2d |
| 修改 | `src/components/TaskBoard/TaskBoard.jsx` — 技能配置 UI + 推荐 | M 2d |
| 修改 | `src/components/TaskBoard/TaskCard.jsx` — 适配度标签 | S 0.5d |
| 修改 | `src/components/InfoPanel/InfoPanel.jsx` — 雷达图 | S 1d |
| 修改 | `src/hooks/useTaskExecution.js` — 适配度检查 + 拒绝 | S 1d |
| 修改 | `src/data/dialogues.js` — 技能相关对话 | S 0.5d |
| 修改 | `src/App.jsx` — useSkillSystem 调用 | S 0.5d |
| **总计** | | **~11d** |

---

# 功能 C：实时协作与任务依赖系统

## C.1 用户场景

### 场景 C-1：简单前置依赖

用户创建两个任务：
- 任务 A："实现搜索 API"（指派 Devon）
- 任务 B："测试搜索功能"（指派 Quinn，前置依赖 = 任务 A）

任务 B 在看板中显示 🔒 图标 + 灰色半透明遮罩。
Devon 开始执行任务 A 后，看板中 A→B 之间有 SVG 虚线箭头连接。
任务 A 完成后，箭头变为实线绿色 + ✅ 闪烁，任务 B 的 🔒 解除。
Quinn 随后自动接收任务 B。

### 场景 C-2：多角色协作任务

用户创建协作任务："代码评审 — Devon 写代码 + Quinn 测试 + Orion 审批"。
系统将任务拆为 3 个子任务，每个角色各一个 contribution 段。

执行时：
1. Devon 和 Quinn 同时从各自桌前走到中间走廊（PATH_NODES M1 附近）
2. 两人面对面站立，中间出现紫色协作气泡："🤝 协作中"
3. 联合进度条显示三段（绿/橙/紫色），各段按各自角色速度独立增长
4. Devon 完成自己的部分后回桌，Quinn 继续
5. 全部完成后 Orion 审批 → 任务移到 done

### 场景 C-3：链式依赖与关键路径

```
任务链:
  设计方案(Parker) ──→ 开发实现(Devon) ──→ 测试验收(Quinn)
                                            ──→ 上线部署(Orion)
```

看板中 4 个卡片用 SVG 箭头连成 DAG。当 Parker 的设计方案还在 doing 时，
后面 3 个任务全部显示 🔒。Parker 完成后，Devon 的解锁（直接依赖），
Quinn 和 Orion 仍然 🔒（间接依赖，Devon 还没做完）。

用户可以看到关键路径高亮（红色虚线连接关键路径上的任务卡片）。

### 场景 C-4：依赖死锁检测

用户试图创建循环依赖：A 依赖 B，B 依赖 A。
系统在创建时检测到环路，弹出提示："⚠️ 检测到循环依赖！无法创建此依赖关系。"
并用红色高亮环路中的任务卡片。

## C.2 数据结构

```typescript
/** 依赖关系 */
interface TaskDependency {
  fromTaskId: string;   // 前置任务
  toTaskId: string;     // 后续任务
  type: 'finish-to-start'; // 目前仅支持 FS（前置完成后才能开始后续）
}

/** 协作任务 */
interface CollaborativeTask extends Task {
  isCollaborative: true;
  collaborators: CollaboratorEntry[];
  collabPhase: 'waiting' | 'active' | 'done';
}

interface CollaboratorEntry {
  characterId: CharacterId;
  role: string;                    // 如 '编码', '测试', '审批'
  contribution: number;            // 0-100, 该角色的贡献进度
  weight: number;                  // 该角色在总进度中的权重 (0-1, sum=1)
  status: 'pending' | 'active' | 'done';
  requiredOrder?: number;          // 可选执行顺序 (1=先, 2=后, undefined=并行)
}

/** 扩展后的任务 */
interface TaskWithDeps extends Task {
  dependencies?: string[];         // 前置任务 ID 列表
  isBlocked?: boolean;             // 运行时计算：是否被阻塞
  blockReason?: string;            // 运行时计算：阻塞原因
  isCollaborative?: boolean;
  collaborators?: CollaboratorEntry[];
}

/** 协作状态（角色在走廊面对面时） */
interface CollabWalkState {
  taskId: string;
  participants: CharacterId[];     // 参与者列表
  meetPoint: { x: number; y: number }; // 走廊汇合点
  phase: 'walking-to' | 'collaborating' | 'walking-back';
}

/** 依赖关系可视化数据 */
interface DepArrow {
  from: { taskId: string; cardRect: DOMRect };
  to: { taskId: string; cardRect: DOMRect };
  status: 'blocked' | 'satisfied' | 'active';
}
```

## C.3 依赖检查算法

```javascript
// src/hooks/useTaskDependencies.js

/**
 * 检查任务是否被阻塞
 */
export function isTaskBlocked(taskId, tasks) {
  const task = tasks.find(t => t.id === taskId);
  if (!task?.dependencies || task.dependencies.length === 0) return { blocked: false };

  for (const depId of task.dependencies) {
    const depTask = tasks.find(t => t.id === depId);
    if (!depTask) continue; // 依赖任务不存在（容错）
    if (depTask.column !== 'done') {
      return {
        blocked: true,
        reason: `等待 "${depTask.title}" 完成`,
        blockingTaskId: depId,
      };
    }
  }

  return { blocked: false };
}

/**
 * 检测循环依赖（DFS）
 * 在添加新依赖前调用
 */
export function detectCycle(tasks, newFrom, newTo) {
  // 构建邻接表
  const adj = {};
  for (const task of tasks) {
    adj[task.id] = task.dependencies || [];
  }
  // 添加待检测的新边
  if (!adj[newTo]) adj[newTo] = [];
  adj[newTo] = [...adj[newTo], newFrom]; // newTo 依赖 newFrom
  // 不对 — 依赖方向：newTo 依赖 newFrom，即 newFrom → newTo
  // 检查从 newFrom 出发能否到达 newTo（即 newTo 是否已经是 newFrom 的祖先）

  // 修正：检查从 newTo 的依赖链能否回到 newFrom
  const visited = new Set();
  const stack = [newFrom]; // 从 newFrom 开始，沿依赖方向走

  // 实际上我们需要检查：newTo 的 deps 链中是否能到达 newFrom
  // 即 newFrom → ... → newTo 形成环
  // 做法：从 newTo 沿 deps 回溯，看能否到达 newFrom
  const visited2 = new Set();
  const stack2 = [...(adj[newTo] || [])]; // newTo 的所有依赖

  while (stack2.length > 0) {
    const current = stack2.pop();
    if (current === newFrom) return true; // 环！
    if (visited2.has(current)) continue;
    visited2.add(current);
    for (const dep of (adj[current] || [])) {
      stack2.push(dep);
    }
  }

  return false;
}

/**
 * 拓扑排序 — 计算关键路径
 * 返回关键路径上的任务 ID 列表
 */
export function findCriticalPath(tasks) {
  // 仅对 todo 和 doing 中有依赖关系的任务计算
  const pending = tasks.filter(t => t.column !== 'done');
  if (pending.length === 0) return [];

  // 构建 DAG，计算最长路径（关键路径 = 最长依赖链）
  const inDegree = {};
  const adj = {};

  for (const t of pending) {
    inDegree[t.id] = 0;
    adj[t.id] = [];
  }

  for (const t of pending) {
    for (const depId of (t.dependencies || [])) {
      if (adj[depId]) {
        adj[depId].push(t.id);
        inDegree[t.id] = (inDegree[t.id] || 0) + 1;
      }
    }
  }

  // 拓扑排序 + 最长路径 DP
  const dist = {};
  const prev = {};
  const queue = Object.keys(inDegree).filter(id => inDegree[id] === 0);

  for (const id of queue) {
    dist[id] = 1;
    prev[id] = null;
  }

  while (queue.length > 0) {
    const current = queue.shift();
    for (const next of (adj[current] || [])) {
      if ((dist[current] || 0) + 1 > (dist[next] || 0)) {
        dist[next] = (dist[current] || 0) + 1;
        prev[next] = current;
      }
      inDegree[next]--;
      if (inDegree[next] === 0) queue.push(next);
    }
  }

  // 找到最长路径的终点
  let maxDist = 0;
  let endNode = null;
  for (const [id, d] of Object.entries(dist)) {
    if (d > maxDist) { maxDist = d; endNode = id; }
  }

  // 回溯关键路径
  const path = [];
  let cur = endNode;
  while (cur) {
    path.unshift(cur);
    cur = prev[cur];
  }

  return path;
}
```

## C.4 协作状态机

```
           ┌──────────────────────────────────────────────┐
           │              CollaborativeTask                │
           └──────────────────────────────────────────────┘

     任务创建 (isCollaborative: true)
           │
           ▼
     ┌──────────┐
     │ waiting   │  所有 collaborators.status = 'pending'
     └────┬─────┘
          │ 任务未被阻塞 (dependencies 全部 done) 且 所有角色可用
          ▼
     ┌──────────┐
     │ walking   │  有 requiredOrder=1 的角色走向汇合点
     │ to-meet   │  或所有并行角色同时走
     └────┬─────┘
          │ 所有需走动的角色到达汇合点
          ▼
     ┌──────────┐
     │  active   │  协作气泡显示
     │           │  各角色独立推进 contribution (0→100)
     │           │  联合进度条可视化
     └────┬─────┘
          │ 所有 collaborators.contribution = 100
          ▼
     ┌──────────┐
     │ walking   │  角色走回各自桌前
     │  back     │
     └────┬─────┘
          │ 所有角色回到桌前
          ▼
     ┌──────────┐
     │   done    │  任务移到 done 列
     └──────────┘
```

### 协作汇合点

```javascript
// 两人协作: 走到 M1(280,148) 或 M2(280,308)，取距离更近的
// 三人协作: 走到 C(240,200) — 中间走廊最宽处
// 面对面: 两人间距 40px (10*PX)，角色 A 在 x-20, 角色 B 在 x+20

export function getCollabMeetPoint(collaboratorIds) {
  const positions = collaboratorIds.map(id =>
    CHARACTERS.find(c => c.id === id).position
  );

  // 取所有参与者 Y 坐标的平均值，选择最近的走廊节点
  const avgY = positions.reduce((sum, p) => sum + p.y, 0) / positions.length;

  if (collaboratorIds.length >= 3) return PATH_NODES.C; // 3+ 人去咖啡机旁
  return avgY < 200 ? PATH_NODES.M1 : PATH_NODES.M2;   // 2 人去近的走廊
}
```

## C.5 UI 组件规格

### C.5.1 依赖箭头（DepArrowOverlay）

在 TaskBoard 的 `taskboard-columns` 上方覆盖一层 SVG，绘制任务间的依赖箭头。

```
位置: position: absolute, inset: 0, pointer-events: none
层级: z-index: 5 (在卡片之上，表单之下)

箭头类型:
  blocked:   虚线 (#E74C3C, stroke-dasharray: 4,4), 箭头头部 ▷
  satisfied: 实线 (#2ECC71), 箭头头部 ▶ + ✅ 标记在中点
  active:    实线 (#3498DB, 脉冲动画), 箭头头部 ▶

关键路径: 虚线改为 2px + 红色发光 (filter: drop-shadow(0 0 4px #E74C3C))
```

**SVG 箭头实现**：

```jsx
// src/components/TaskBoard/DepArrowOverlay.jsx

export function DepArrowOverlay({ tasks, cardRefs }) {
  const arrows = useMemo(() => {
    const result = [];
    for (const task of tasks) {
      for (const depId of (task.dependencies || [])) {
        const fromCard = cardRefs.current[depId];
        const toCard = cardRefs.current[task.id];
        if (!fromCard || !toCard) continue;

        const depTask = tasks.find(t => t.id === depId);
        const status = depTask?.column === 'done' ? 'satisfied'
          : task.column === 'doing' ? 'active'
          : 'blocked';

        result.push({ from: depId, to: task.id, status });
      }
    }
    return result;
  }, [tasks, cardRefs]);

  return (
    <svg className="dep-arrow-svg">
      <defs>
        <marker id="arrowhead-blocked" markerWidth="6" markerHeight="4"
          refX="6" refY="2" orient="auto">
          <polygon points="0 0, 6 2, 0 4" fill="#E74C3C" />
        </marker>
        <marker id="arrowhead-satisfied" markerWidth="6" markerHeight="4"
          refX="6" refY="2" orient="auto">
          <polygon points="0 0, 6 2, 0 4" fill="#2ECC71" />
        </marker>
        {/* ... active marker */}
      </defs>
      {arrows.map((arrow, i) => (
        <DepArrowPath key={i} arrow={arrow} cardRefs={cardRefs} />
      ))}
    </svg>
  );
}
```

**箭头路径计算**：
从前置任务卡片右侧中点出发 → 贝塞尔曲线 → 后续任务卡片左侧中点。
跨列时曲线弯曲更大（controlPoint 在两卡片中间 X 位置偏上/偏下）。

```javascript
function calcArrowPath(fromRect, toRect) {
  const x1 = fromRect.right;
  const y1 = fromRect.top + fromRect.height / 2;
  const x2 = toRect.left;
  const y2 = toRect.top + toRect.height / 2;
  const cx = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`;
}
```

### C.5.2 阻塞状态卡片

```css
/* 被阻塞的任务卡片 */
.task-card-blocked {
  opacity: 0.5;
  filter: grayscale(0.5);
  pointer-events: none; /* 不可点击移动 */
}

.task-card-blocked::before {
  content: '🔒';
  position: absolute;
  top: -4px;
  right: -4px;
  font-size: 10px;
  z-index: 2;
}

/* 阻塞原因 tooltip */
.task-card-block-reason {
  position: absolute;
  bottom: -16px;
  left: 0;
  font-size: 4px;
  color: #E74C3C;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
```

### C.5.3 协作气泡（CollabBubble）

当两个角色在走廊面对面协作时，两人之间显示一个共享气泡：

```
位置: 两个角色之间的中点，top: -24px
尺寸: 自适应内容宽度, height: 20px
背景: rgba(155, 89, 182, 0.15) — 紫色（协作色）
边框: 2px solid #9B59B6
内容: 🤝 + 任务名(截断)

结构:
       ╭──────────────────╮
       │ 🤝 代码评审 …    │
       ╰──────────────────╯
     👤(Devon)       👤(Quinn)
```

```jsx
export function CollabBubble({ taskTitle, position }) {
  return (
    <div className="collab-bubble" style={{ left: position.x, top: position.y - 24 }}>
      <span>🤝 {taskTitle.slice(0, 10)}{taskTitle.length > 10 ? '…' : ''}</span>
    </div>
  );
}
```

### C.5.4 联合进度条（CollabProgressBar）

显示多角色各自的贡献段：

```
 ┌────────────────────────────────────────────┐
 │ ██████████ ████████░░░ ░░░░░░░░░░░░░░░░░░ │
 │  Devon 40%  Quinn 30%      Orion 0%       │
 │   🟢          🟠              🟣           │
 └────────────────────────────────────────────┘

尺寸: 与普通 ProgressBar 相同 (48×6px)
每段宽度: (weight × 48px) × (contribution / 100)
每段颜色: 角色主色
未完成段: #2A2A4E (背景色)
```

### C.5.5 新建任务表单 — 依赖配置

在 `NewTaskFormModal` 中新增折叠区域：

```
前置依赖 (可选)                      [添加依赖 ▼]

展开后:
┌──────────────────────────────┐
│ 选择前置任务:                │
│ ☐ T-05 实现精灵动画 (Devon) │
│ ☐ T-07 撰写需求文档 (Parker)│
│ ☑ U-xxx 设计方案 (Parker) ✅ │ ← 已选中
│                              │
│ 协作模式: ☐ 是              │
│ 参与者: [Devon ▼] [Quinn ▼] │
└──────────────────────────────┘
```

## C.6 与现有系统的集成点

| 现有模块 | 集成方式 | 改动量 |
|----------|----------|--------|
| `useTaskBoard` | 扩展 `addTask` 支持 `dependencies` 和 `collaborators` 字段；新增 `isTaskBlocked()` 检查 | 中 |
| `useTaskExecution` | 执行前检查 `isTaskBlocked`；协作任务驱动多角色同时执行 | 大 |
| `useCharacterWalk` | 协作任务触发多角色走向汇合点（新增 `triggerCollabWalk`） | 中 |
| `tasks.js` | 预设任务新增 `dependencies` 示例 | 小 |
| `TaskBoard.jsx` | 新增 `DepArrowOverlay` SVG 层 | 中 |
| `TaskCard.jsx` | 新增 `blocked` 状态渲染 + 🔒 图标 | 小 |
| `NewTaskFormModal` | 新增依赖选择 + 协作模式配置 | 大 |
| `Character.jsx` | 传递 `collabState` 给角色，协作时渲染 `CollabBubble` | 中 |
| `App.jsx` | 实例化 `useTaskDependencies`，传递依赖数据 | 小 |

## C.7 边界情况

| 场景 | 处理 |
|------|------|
| 循环依赖 | `detectCycle()` 在添加依赖前检测，弹出错误提示阻止创建 |
| 依赖的前置任务被手动删除 | 自动移除悬空依赖引用（`dependencies.filter(id => tasks.has(id))`） |
| 协作任务中一个角色能量耗尽 | 该角色的 contribution 暂停，其他角色继续。exhausted 角色去咖啡机恢复后自动归队 |
| 协作走动时 MAX_WALKERS 限制 | 协作走动享有更高优先级，临时将 MAX_WALKERS 提升到 3（协作专用） |
| 3 人协作但走廊只够 2 人面对面 | 第 3 人站在稍后位置（y + 20px），气泡扩展覆盖三人 |
| 用户在协作执行中关闭看板 | 协作状态由 Hook 管理，不受看板 UI 开关影响 |
| 被阻塞任务的 triggerState 自动触发 | 阻塞优先：即使角色进入 triggerState，被阻塞任务不会自动移到 doing |
| 依赖链超过 5 层 | SVG 箭头层最多渲染 20 条连线（性能保护），超过时折叠为"查看全部依赖" |

## C.8 文件清单与工作量

| 操作 | 文件 | 工作量 |
|------|------|--------|
| 新增 | `src/hooks/useTaskDependencies.js` — 依赖检查/环检测/关键路径 | M 2d |
| 新增 | `src/hooks/useCollabExecution.js` — 协作状态机 | L 3d |
| 新增 | `src/components/TaskBoard/DepArrowOverlay.jsx + .css` | M 2d |
| 新增 | `src/components/CollabBubble/CollabBubble.jsx + .css` | S 1d |
| 新增 | `src/components/CollabProgressBar/CollabProgressBar.jsx + .css` | S 1d |
| 修改 | `src/hooks/useTaskBoard.js` — 依赖字段 + blocked 检查 | M 1.5d |
| 修改 | `src/hooks/useTaskExecution.js` — 协作任务执行流程 | M 2d |
| 修改 | `src/hooks/useCharacterWalk.js` — 协作走动 | S 1d |
| 修改 | `src/components/TaskBoard/TaskBoard.jsx` — 依赖配置 UI | M 2d |
| 修改 | `src/components/TaskBoard/TaskCard.jsx` — blocked 状态 | S 0.5d |
| 修改 | `src/components/Character/Character.jsx` — collabState | S 0.5d |
| 修改 | `src/App.jsx` — 新 Hook 调用 | S 0.5d |
| **总计** | | **~17d** |

---

# 三功能交叉依赖分析

```
          功能 A (能量情绪)
             │
     ┌───────┴────────┐
     ▼                ▼
  功能 B (技能)    功能 C (协作)
     │                │
     └───────┬────────┘
             ▼
         交叉集成

A → B: 能量低时技能成长减半（exhausted 时 growth × 0.5）
A → C: 协作任务的能量消耗 = 单人的 0.7 倍（协作效率加成）
B → C: 协作任务的适配度 = 参与者适配度加权平均
       协作完成后所有参与者获得技能成长
C → A: 协作中角色走到走廊后能量恢复暂停（既不消耗也不恢复）
```

### 共享修改文件矩阵

| 文件 | A | B | C |
|------|---|---|---|
| `App.jsx` | ✅ | ✅ | ✅ |
| `useTaskExecution.js` | ✅ | ✅ | ✅ |
| `Character.jsx` | ✅ | | ✅ |
| `CharacterSprite.jsx` | ✅ | | |
| `InfoPanel.jsx` | ✅ | ✅ | |
| `TaskBoard.jsx` | | ✅ | ✅ |
| `TaskCard.jsx` | | ✅ | ✅ |
| `useCharacterWalk.js` | ✅ | | ✅ |
| `dialogues.js` | ✅ | ✅ | |

**建议实施顺序**：A → B → C（A 是基础层，B 和 C 都依赖 A 的情绪/能量数据）

---

# 总工作量与路线图

| 功能 | 新增文件 | 修改文件 | 新增代码(估) | 修改代码(估) | 总工时 |
|------|----------|----------|-------------|-------------|--------|
| A 情绪能量 | 3 | 6 | ~350 行 | ~100 行 | **8.5d** |
| B 技能树 | 3 | 6 | ~500 行 | ~150 行 | **11d** |
| C 协作依赖 | 5 | 7 | ~600 行 | ~200 行 | **17d** |
| **合计** | **11** | **~12(去重)** | **~1,450 行** | **~450 行** | **~36.5d** |

### 推荐迭代计划

```
Phase 1 (Week 1-2):  功能 A 核心 — 能量系统 + 精灵视觉 + 自动咖啡
Phase 2 (Week 3):    功能 A 打磨 + 功能 B 数据层（技能数据 + 匹配算法）
Phase 3 (Week 4-5):  功能 B UI（雷达图 + 表单 + 推荐）+ 功能 C 依赖系统
Phase 4 (Week 6-7):  功能 C 协作（状态机 + 走动 + 联合进度条）
Phase 5 (Week 8):    三功能交叉集成 + 回归测试 + 边界修复
```

**总计约 8 周单人 / 4 周双人开发。**

---

*好的系统不是功能的简单堆叠——当能量影响情绪，情绪影响速度，速度影响任务，任务影响技能，技能影响协作，每一层都在为下一层创造故事。* 🎭⚙️
