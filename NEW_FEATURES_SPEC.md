# Pixel Office — 新功能规格说明书 (PRD v2.0)

> 版本：v2.0 | 作者：PM Agent | 日期：2026-03-18
> 基于现有代码库分析编写，开发者可直接根据本文档实现

---

## 目录

1. [Feature 1: 💬 角色对话系统增强](#feature-1)
2. [Feature 2: 🎵 Lo-fi 背景音乐 + 像素收音机](#feature-2)
3. [Feature 3: 📊 迷你看板/进度条](#feature-3)
4. [Feature 4: 🌧️ 窗外天气](#feature-4)
5. [Feature 5: 🏆 成就系统](#feature-5)
6. [Feature 6: 📅 Sprint 模拟](#feature-6)
7. [Feature 7: 🎨 主题/皮肤切换](#feature-7)
8. [Feature 8: 🐱 办公室宠物](#feature-8)
9. [实施优先级排序](#priority)
10. [跨功能依赖分析](#dependencies)
11. [总工作量估算](#estimation)

---

<a id="feature-1"></a>
## Feature 1: 💬 角色对话系统增强

### 概述

现有对话系统（`useDialogueSystem` + `dialogues.js`）包含 20 条对话，触发间隔 30-60 秒，冷却 5 分钟。本功能在此基础上增强：新增 30+ 条对话、情绪感知对话、任务上下文对话、时段对话、可配置触发频率、多轮对话支持。

#### 用户故事

1. **作为访客**，我希望角色在不同心情下说不同的话（如精力不足时抱怨加班），让角色更有生命力
2. **作为访客**，我希望当有人在执行我布置的任务时，其他角色会讨论这件事，增加沉浸感
3. **作为访客**，我希望早上访问时看到角色互相打招呼，晚上看到他们说想回家，体现时间感
4. **作为访客**，我希望对话更频繁一些（可调节），办公室氛围更热闹
5. **作为访客**，我希望看到 3-4 句的多轮对话，而不是永远只有 2 句来回

#### 数据结构

```typescript
// 增强后的对话条目结构（向后兼容现有 DIALOGUES 数组）
interface DialogueEntry {
  id: string;                    // 唯一标识，如 'd21'
  trigger: {
    speaker: string;             // 角色 id 或 '*'
    speakerState: string;        // 状态名或 '*'
    target: string;              // 角色 id 或 '*'
    targetState: string;         // 状态名或 '*'
    // ===== 新增触发条件 =====
    speakerMood?: MoodCondition; // 可选：说话者心情条件
    targetMood?: MoodCondition;  // 可选：目标心情条件
    timeOfDay?: TimeOfDay[];     // 可选：时段条件
    taskContext?: TaskContext;   // 可选：任务上下文条件
    priority?: number;           // 可选：优先级 1-10（默认 5，越高越优先匹配）
  };
  lines: DialogueLine[];         // 对话行（支持 2-4 行）
}

type MoodCondition = 'happy' | 'neutral' | 'stressed' | 'exhausted';
type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

interface TaskContext {
  anyExecuting?: boolean;        // 任一角色在执行任务
  specificCharExecuting?: string; // 特定角色在执行任务
}

interface DialogueLine {
  from: string;                  // 角色 id 或 '$speaker' / '$target'
  text: string;
}

// useDialogueSystem 配置参数（新增）
interface DialogueConfig {
  minInterval: number;           // 最小触发间隔（毫秒），默认 20000
  maxInterval: number;           // 最大触发间隔（毫秒），默认 90000
  cooldown: number;              // 单条对话冷却时间（毫秒），默认 300000
}
```

#### 组件设计

**修改的组件/模块：**

1. **`src/data/dialogues.js`** — 新增 30+ 条对话条目
2. **`src/hooks/useDialogueSystem.js`** — 增强 `findMatches` 支持新触发条件；增加可配置频率参数
3. **`src/App.jsx`** — 传入 `energyStates`、`executionStates`、`dayNight.phase` 给 `useDialogueSystem`

**无需新增组件**，现有 `DialogueBubble` 已支持多行顺序播放。

#### 文件变更清单

| 文件 | 变更类型 | 具体改动 |
|------|---------|---------|
| `src/data/dialogues.js` | 修改 | 新增 30+ 条 `DialogueEntry`，含 `speakerMood`/`timeOfDay`/`taskContext` 字段 |
| `src/hooks/useDialogueSystem.js` | 修改 | (1) `useDialogueSystem` 签名改为 `(characterStates, options)` 其中 `options: { energyStates, executionStates, timePhase, config }` (2) `findMatches` 增加 mood/time/task 过滤逻辑 (3) `scheduleNext` 使用 `config.minInterval`/`config.maxInterval` (4) 冷却时间使用 `config.cooldown` |
| `src/App.jsx` | 修改 | 调用 `useDialogueSystem` 时传入 `{ energyStates, executionStates, timePhase: dayNight.phase }` |

#### 新增对话条目（30 条）

**情绪感知对话（10 条）：**

```javascript
// d21: 角色精力不足时的抱怨
{
  id: 'd21',
  trigger: { speaker: 'devon', speakerState: '*', target: '*', targetState: '*',
             speakerMood: 'exhausted' },
  lines: [
    { from: 'devon', text: '我快撑不住了…需要咖啡' },
    { from: '$target', text: '去咖啡机倒一杯吧' },
  ],
},
// d22: 压力对话
{
  id: 'd22',
  trigger: { speaker: 'quinn', speakerState: 'testing', target: 'parker', targetState: '*',
             speakerMood: 'stressed' },
  lines: [
    { from: 'quinn', text: '测不完了…bug 越修越多' },
    { from: 'parker', text: '要不要调整一下排期？' },
  ],
},
// d23: 心情好的合作
{
  id: 'd23',
  trigger: { speaker: '*', speakerState: '*', target: '*', targetState: '*',
             speakerMood: 'happy', targetMood: 'happy' },
  lines: [
    { from: '$speaker', text: '今天感觉效率超高！' },
    { from: '$target', text: '状态好的时候就是不一样 ✨' },
  ],
},
// d24: 一个人疲惫另一个关心
{
  id: 'd24',
  trigger: { speaker: 'orion', speakerState: '*', target: '*', targetState: '*',
             targetMood: 'exhausted' },
  lines: [
    { from: 'orion', text: '你看起来很累，休息一下？' },
    { from: '$target', text: '再坚持一会儿…' },
    { from: 'orion', text: '身体最重要，去喝杯咖啡' },
  ],
},
// d25: 压力下的幽默
{
  id: 'd25',
  trigger: { speaker: 'devon', speakerState: 'debugging', target: 'quinn', targetState: '*',
             speakerMood: 'stressed' },
  lines: [
    { from: 'devon', text: '这个 bug 在折磨我…' },
    { from: 'quinn', text: '我可以帮你找更多 bug 😏' },
    { from: 'devon', text: '…不了谢谢' },
  ],
},
// d26: 疲惫时的自言自语式
{
  id: 'd26',
  trigger: { speaker: 'parker', speakerState: 'planning', target: '*', targetState: '*',
             speakerMood: 'stressed' },
  lines: [
    { from: 'parker', text: '需求又变了…第三次了' },
    { from: '$target', text: '客户永远是对的（假笑）' },
  ],
},
// d27: 心情中性的日常
{
  id: 'd27',
  trigger: { speaker: '*', speakerState: 'idle', target: '*', targetState: 'idle',
             speakerMood: 'neutral', targetMood: 'neutral' },
  lines: [
    { from: '$speaker', text: '今天就这样吧…' },
    { from: '$target', text: '嗯，不好不坏的一天' },
  ],
},
// d28: 精力恢复后的兴奋
{
  id: 'd28',
  trigger: { speaker: '*', speakerState: 'coding', target: '*', targetState: '*',
             speakerMood: 'happy' },
  lines: [
    { from: '$speaker', text: '充完电感觉自己能写一万行！' },
    { from: '$target', text: '先别立 flag…' },
  ],
},
// d29: 双方都累
{
  id: 'd29',
  trigger: { speaker: '*', speakerState: '*', target: '*', targetState: '*',
             speakerMood: 'exhausted', targetMood: 'exhausted' },
  lines: [
    { from: '$speaker', text: '好累啊……' },
    { from: '$target', text: '……嗯' },
    { from: '$speaker', text: '要不一起去买咖啡' },
  ],
},
// d30: Quinn 心情好时的大发现
{
  id: 'd30',
  trigger: { speaker: 'quinn', speakerState: 'found-bug', target: 'devon', targetState: '*',
             speakerMood: 'happy' },
  lines: [
    { from: 'quinn', text: '哈哈又抓到一个！今天手感超好' },
    { from: 'devon', text: '你高兴的时候我最害怕 🥲' },
  ],
},
```

**任务上下文对话（5 条）：**

```javascript
// d31: 有人在执行用户任务
{
  id: 'd31',
  trigger: { speaker: 'orion', speakerState: '*', target: '*', targetState: '*',
             taskContext: { anyExecuting: true } },
  lines: [
    { from: 'orion', text: '有任务在执行中，大家配合' },
    { from: '$target', text: '收到！保持安静' },
  ],
},
// d32: Devon 在执行任务
{
  id: 'd32',
  trigger: { speaker: 'parker', speakerState: '*', target: 'quinn', targetState: '*',
             taskContext: { specificCharExecuting: 'devon' } },
  lines: [
    { from: 'parker', text: 'Devon 正在赶工…先别提新 bug 了' },
    { from: 'quinn', text: '好吧 我攒着一起报 📝' },
  ],
},
// d33: Quinn 在执行测试任务
{
  id: 'd33',
  trigger: { speaker: 'devon', speakerState: '*', target: 'orion', targetState: '*',
             taskContext: { specificCharExecuting: 'quinn' } },
  lines: [
    { from: 'devon', text: 'Quinn 在跑测试，希望这次全绿' },
    { from: 'orion', text: '乐观点 不会全绿的' },
  ],
},
// d34: 任务完成后的对话（与 completing 状态配合）
{
  id: 'd34',
  trigger: { speaker: '*', speakerState: 'completing', target: '*', targetState: '*',
             priority: 8 },
  lines: [
    { from: '$speaker', text: '任务搞定了！🎉' },
    { from: '$target', text: '辛苦了！来杯咖啡庆祝' },
  ],
},
// d35: 接收任务时
{
  id: 'd35',
  trigger: { speaker: '*', speakerState: 'receiving', target: '*', targetState: '*',
             priority: 8 },
  lines: [
    { from: '$speaker', text: '收到新任务了…' },
    { from: '$target', text: '加油！你可以的 💪' },
  ],
},
```

**时段对话（8 条）：**

```javascript
// d36: 早上打招呼
{
  id: 'd36',
  trigger: { speaker: '*', speakerState: '*', target: '*', targetState: '*',
             timeOfDay: ['morning'], priority: 7 },
  lines: [
    { from: '$speaker', text: '早上好！今天也要加油 ☀️' },
    { from: '$target', text: '早！咖啡准备好了吗？' },
  ],
},
// d37: 另一种早安
{
  id: 'd37',
  trigger: { speaker: 'devon', speakerState: 'idle', target: '*', targetState: '*',
             timeOfDay: ['morning'] },
  lines: [
    { from: 'devon', text: '谁先到的…比我还早？' },
    { from: '$target', text: '卷王就是我 😤' },
  ],
},
// d38: 下午犯困
{
  id: 'd38',
  trigger: { speaker: '*', speakerState: 'idle', target: '*', targetState: 'idle',
             timeOfDay: ['afternoon'] },
  lines: [
    { from: '$speaker', text: '下午了…好困 😴' },
    { from: '$target', text: '要不要午休一下？' },
    { from: '$speaker', text: '不行 deadline 在催' },
  ],
},
// d39: 傍晚该走了
{
  id: 'd39',
  trigger: { speaker: '*', speakerState: '*', target: '*', targetState: '*',
             timeOfDay: ['evening'], priority: 6 },
  lines: [
    { from: '$speaker', text: '该回家了…' },
    { from: '$target', text: '再等等 还有一个 PR 要 merge' },
  ],
},
// d40: 深夜加班
{
  id: 'd40',
  trigger: { speaker: 'devon', speakerState: 'coding', target: '*', targetState: '*',
             timeOfDay: ['night'] },
  lines: [
    { from: 'devon', text: '凌晨了…为什么我还在这' },
    { from: '$target', text: '因为你改了"最后一个 bug"' },
    { from: 'devon', text: '确实…还有一个小修改…' },
  ],
},
// d41: 夜晚 Quinn 还在测
{
  id: 'd41',
  trigger: { speaker: 'quinn', speakerState: 'testing', target: '*', targetState: '*',
             timeOfDay: ['night'] },
  lines: [
    { from: 'quinn', text: '深夜测试效率最高' },
    { from: '$target', text: '你确定不是因为没人打扰？' },
  ],
},
// d42: 早上第一个任务
{
  id: 'd42',
  trigger: { speaker: 'parker', speakerState: 'planning', target: 'orion', targetState: '*',
             timeOfDay: ['morning'] },
  lines: [
    { from: 'parker', text: '今日站会准备好了 📋' },
    { from: 'orion', text: '好的 先喝完咖啡开始' },
  ],
},
// d43: 傍晚总结
{
  id: 'd43',
  trigger: { speaker: 'orion', speakerState: 'reviewing', target: '*', targetState: '*',
             timeOfDay: ['evening'] },
  lines: [
    { from: 'orion', text: '今天进度不错 辛苦了' },
    { from: '$target', text: '明天继续 加油！' },
  ],
},
```

**多轮深度对话（4 条，3-4 行）：**

```javascript
// d44: 架构讨论（4 轮）
{
  id: 'd44',
  trigger: { speaker: 'devon', speakerState: 'thinking', target: 'parker', targetState: 'planning' },
  lines: [
    { from: 'devon', text: '这个模块用微服务还是单体？' },
    { from: 'parker', text: 'PRD 上写的是微服务' },
    { from: 'devon', text: '但是目前规模单体就够了…' },
    { from: 'parker', text: '那先单体 以后再拆？' },
  ],
},
// d45: Bug 辩论（4 轮）
{
  id: 'd45',
  trigger: { speaker: 'quinn', speakerState: 'found-bug', target: 'devon', targetState: 'coding' },
  lines: [
    { from: 'quinn', text: '这个空指针异常你看看？' },
    { from: 'devon', text: '不可能 我做了 null check' },
    { from: 'quinn', text: '…你 check 了错误的变量' },
    { from: 'devon', text: '让我看看…啊 确实 🤦' },
  ],
},
// d46: 产品讨论（3 轮）
{
  id: 'd46',
  trigger: { speaker: 'orion', speakerState: 'delegating', target: 'parker', targetState: 'meeting' },
  lines: [
    { from: 'orion', text: '下个版本我想加个 AI 功能' },
    { from: 'parker', text: '工期够吗？需要几个迭代' },
    { from: 'orion', text: '两个迭代 先做 MVP' },
  ],
},
// d47: 全员吐槽（3 轮）
{
  id: 'd47',
  trigger: { speaker: '*', speakerState: 'idle', target: '*', targetState: 'idle',
             timeOfDay: ['afternoon'] },
  lines: [
    { from: '$speaker', text: '今天食堂吃什么？' },
    { from: '$target', text: '又是那几样…不想去' },
    { from: '$speaker', text: '叫外卖？火锅怎么样 🍲' },
  ],
},
```

**其他日常对话（3 条）：**

```javascript
// d48: Devon 对 Quinn 的新测试工具好奇
{
  id: 'd48',
  trigger: { speaker: 'devon', speakerState: 'idle', target: 'quinn', targetState: 'reviewing' },
  lines: [
    { from: 'devon', text: '你新装的那个测试框架好用吗？' },
    { from: 'quinn', text: '比之前快三倍！推荐你也试试' },
  ],
},
// d49: Parker 和 Orion 讨论优先级
{
  id: 'd49',
  trigger: { speaker: 'parker', speakerState: 'reviewing', target: 'orion', targetState: 'thinking' },
  lines: [
    { from: 'parker', text: '这三个 feature 你怎么排？' },
    { from: 'orion', text: 'A 优先 用户反馈最多' },
    { from: 'parker', text: '好的 我更新排期表' },
  ],
},
// d50: 全员
{
  id: 'd50',
  trigger: { speaker: 'orion', speakerState: 'idle', target: '*', targetState: '*' },
  lines: [
    { from: 'orion', text: '大家辛苦了 周五团建？' },
    { from: '$target', text: '去哪？上次的密室逃脱不错' },
  ],
},
```

#### CSS 规格

无新增 CSS。现有 `DialogueBubble.css` 已满足所有渲染需求。

#### 交互流程

1. 系统按 `config.minInterval`（默认 20000ms）到 `config.maxInterval`（默认 90000ms）随机间隔触发对话检查
2. `findMatches` 遍历全部 50 条对话，按以下顺序过滤：
   - 基础条件：`speaker`/`speakerState`/`target`/`targetState`（与现有逻辑相同）
   - 冷却检查：`recentDialoguesRef`（默认 5 分钟）
   - **新增** 情绪检查：若 `trigger.speakerMood` 存在，检查 `energyStates[speakerId].mood === speakerMood`
   - **新增** 时段检查：若 `trigger.timeOfDay` 存在，将 `dayNight.phase` 映射为 `morning`(dawn/day) / `afternoon`(afternoon) / `evening`(sunset/evening) / `night`(night)，检查是否在数组中
   - **新增** 任务检查：若 `trigger.taskContext` 存在，检查 `executionStates` 中对应角色是否有 `phase`
3. 从匹配结果中按 `priority` 排序（高优先），相同优先级随机选一条
4. 播放对话行（与现有逻辑相同：每行 2500ms → 下一行 → 最后一行等 1000ms → 300ms 淡出）

#### `useDialogueSystem` 签名变更

```javascript
// 原签名
export function useDialogueSystem(characterStates)

// 新签名
export function useDialogueSystem(characterStates, options = {}) {
  // options: { energyStates, executionStates, timePhase, config }
  // config: { minInterval: 20000, maxInterval: 90000, cooldown: 300000 }
}
```

#### `App.jsx` 调用变更

```javascript
// 原代码
const { activeDialogue, dialogueLines } = useDialogueSystem(characterStates);

// 新代码
const { activeDialogue, dialogueLines } = useDialogueSystem(characterStates, {
  energyStates,
  executionStates,
  timePhase: dayNight.phase,
  config: { minInterval: 20000, maxInterval: 90000, cooldown: 300000 },
});
```

#### 时段映射逻辑

```javascript
function mapPhaseToTimeOfDay(phase) {
  switch (phase) {
    case 'dawn': case 'day': return 'morning';
    case 'afternoon': return 'afternoon';
    case 'sunset': case 'evening': return 'evening';
    case 'night': return 'night';
    default: return 'afternoon';
  }
}
```

#### 边界情况

1. **所有新字段可选**：未设置 `speakerMood` / `timeOfDay` / `taskContext` 的对话按原逻辑处理，完全向后兼容
2. **无 energyStates 时**：跳过所有 mood 条件对话（不报错）
3. **多条高优先级对话匹配**：同优先级随机选择，不会总选第一条
4. **阻止状态不变**：`BLOCKED_STATES`（need coffee / rubber ducking / please stop poking me）仍然阻止所有对话
5. **多轮对话时间**：4 行对话总时长 = 4 × 2500 + 1000 + 300 = 11300ms，期间不触发新对话（现有 `activeDialogue` 锁机制已保证）

#### 工作量评估

**S（1-2 天）**
- 数据编写：0.5 天（30 条对话内容已在本文档中提供）
- `useDialogueSystem` 增强：0.5 天
- `App.jsx` 连接：0.5 小时
- 测试验证：0.5 天

---

<a id="feature-2"></a>
## Feature 2: 🎵 Lo-fi 背景音乐 + 像素收音机

### 概述

在办公室中新增一个像素收音机家具组件，点击可开启 Web Audio API 程序化生成的 lo-fi 背景音乐。附带 8-bit 交互音效（无外部音频文件依赖）。

#### 用户故事

1. **作为访客**，我希望点击收音机后能听到 lo-fi 背景音乐，让办公室更有氛围
2. **作为访客**，我希望能用像素风滑动条调节音量大小
3. **作为访客**，我希望音量设置和静音状态在刷新后保持
4. **作为访客**，我希望点击角色、完成任务等操作时有 8-bit 音效反馈

#### 数据结构

```typescript
// SoundManager 单例状态
interface SoundManagerState {
  isPlaying: boolean;           // 背景音乐是否播放中
  volume: number;               // 0.0 - 1.0
  isMuted: boolean;             // 是否静音
}

// 音效类型枚举
type SFXType = 'click' | 'bubble-pop' | 'coffee-pour' | 'task-complete' | 'achievement';

// 音效参数（jsfxr 风格）
interface SFXParams {
  type: SFXType;
  waveform: 'square' | 'sawtooth' | 'triangle' | 'sine';
  frequency: number;            // Hz
  duration: number;             // ms
  decay: number;                // 0.0-1.0
  volume: number;               // 0.0-1.0
}

// localStorage 键
// pixelOffice_sound: { volume: number, muted: boolean }
```

#### 组件设计

**新增组件：**

1. **`src/components/Furniture/PixelRadio.jsx`** — 像素收音机家具
2. **`src/components/Furniture/PixelRadio.css`** — 收音机样式与动画
3. **`src/audio/SoundManager.js`** — Web Audio API 单例管理器

**修改的组件：**

1. **`src/components/Office/Office.jsx`** — 添加 `<PixelRadio />` 到家具层
2. **`src/App.jsx`** — 初始化 SoundManager，在交互事件中调用音效

#### 文件变更清单

| 文件 | 变更类型 | 具体改动 |
|------|---------|---------|
| `src/audio/SoundManager.js` | 新增 | Web Audio API 单例：背景音乐生成 + 音效播放 |
| `src/components/Furniture/PixelRadio.jsx` | 新增 | 收音机组件（位置、视觉、交互） |
| `src/components/Furniture/PixelRadio.css` | 新增 | 收音机样式 + LED 动画 |
| `src/hooks/useSound.js` | 新增 | 封装 SoundManager 的 React hook |
| `src/components/Office/Office.jsx` | 修改 | import + 渲染 `<PixelRadio />`，传入 props |
| `src/App.jsx` | 修改 | 初始化 `useSound` hook，在 `handleCharClick`/`handleCoffeeClick` 等处调用 `playEffect()` |
| `src/components/Furniture/Furniture.css` | 修改 | 新增 `.pixel-radio` 相关样式（如需） |

#### PixelRadio 位置与尺寸

```
位置: left: 120 * PX (480px), top: 42 * PX (168px)  — 在公告栏下方、Parker 工位附近
尺寸: 8 × 10 像素块 = 32 × 40 CSS px
z-index: 10（与其他家具一致）
```

#### CSS 规格

```css
/* PixelRadio.css */

.pixel-radio {
  position: absolute;
  left: 480px;          /* 120 * 4 */
  top: 168px;           /* 42 * 4 */
  width: 32px;          /* 8 * 4 */
  height: 40px;         /* 10 * 4 */
  z-index: 10;
  cursor: pointer;
}

/* 机身 */
.radio-body {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 32px;
  height: 32px;         /* 8 * 4 */
  background: #8B4513;  /* 木色外壳 */
  border: 4px solid #5C2E00; /* 深棕描边 */
}

/* 天线 */
.radio-antenna {
  position: absolute;
  top: 0;
  left: 12px;           /* 3 * 4 */
  width: 4px;           /* 1 * 4 */
  height: 12px;         /* 3 * 4 */
  background: #666666;
}

/* 天线尖 */
.radio-antenna-tip {
  position: absolute;
  top: -4px;
  left: 0;
  width: 4px;
  height: 4px;
  background: #FFD700;  /* 金色强调 */
}

/* 扬声器格栅 */
.radio-speaker {
  position: absolute;
  top: 4px;             /* 1 * 4 */
  left: 4px;            /* 1 * 4 */
  width: 16px;          /* 4 * 4 */
  height: 12px;         /* 3 * 4 */
  /* 格栅线用 repeating-linear-gradient */
  background: repeating-linear-gradient(
    0deg,
    #333333 0px, #333333 2px,
    #555555 2px, #555555 4px
  );
}

/* 音量指示 LED（3 个） */
.radio-led {
  width: 4px;
  height: 4px;
  position: absolute;
  bottom: 8px;          /* 2 * 4 */
}
.radio-led:nth-child(1) { left: 4px;  background: #2ECC71; }
.radio-led:nth-child(2) { left: 12px; background: #F1C40F; }
.radio-led:nth-child(3) { left: 20px; background: #E74C3C; }

/* LED 发光效果（播放中） */
.radio-playing .radio-led {
  animation: led-pulse 0.8s ease-in-out infinite alternate;
}
.radio-playing .radio-led:nth-child(2) { animation-delay: 0.2s; }
.radio-playing .radio-led:nth-child(3) { animation-delay: 0.4s; }

@keyframes led-pulse {
  0%   { opacity: 0.3; }
  100% { opacity: 1.0; box-shadow: 0 0 4px currentColor; }
}

/* 音量滑块（点击收音机展开） */
.radio-volume-panel {
  position: absolute;
  top: -36px;           /* 展开在收音机上方 */
  left: -8px;
  width: 48px;          /* 12 * 4 */
  height: 28px;         /* 7 * 4 */
  background: var(--panel-bg);
  border: 4px solid #333333;
  padding: 4px;
  clip-path: polygon(4px 0%, calc(100% - 4px) 0%, 100% 4px, 100% calc(100% - 4px),
                     calc(100% - 4px) 100%, 4px 100%, 0% calc(100% - 4px), 0% 4px);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

/* 像素滑动条 */
.radio-slider {
  width: 32px;
  height: 8px;
  background: #333333;
  position: relative;
  cursor: pointer;
}
.radio-slider-fill {
  height: 100%;
  background: var(--accent);  /* #FFD700 */
  transition: width 0.1s;
}
.radio-slider-knob {
  width: 4px;
  height: 12px;
  background: #FFFFFF;
  position: absolute;
  top: -2px;
  border: 1px solid #333;
}

/* 静音按钮 */
.radio-mute-btn {
  width: 16px;
  height: 12px;
  background: transparent;
  border: 2px solid #FFFFFF;
  color: #FFFFFF;
  font-size: 6px;
  cursor: pointer;
  font-family: 'Press Start 2P', monospace;
}
.radio-mute-btn.muted {
  background: #E74C3C;
}
```

#### SoundManager 实现规格

```javascript
// src/audio/SoundManager.js
class SoundManager {
  constructor() {
    this.ctx = null;                     // AudioContext（惰性初始化）
    this.masterGain = null;
    this.bgNodes = [];                   // 背景音乐 oscillator 节点
    this.isPlaying = false;
    this.volume = 0.3;                   // 默认音量
    this.isMuted = false;

    // 从 localStorage 恢复
    this._loadSettings();
  }

  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
    this.masterGain.connect(this.ctx.destination);
  }

  // Lo-fi 背景音乐：叠加低频 sine 和弦 + 随机节拍
  startBGM() { /* ... */ }
  stopBGM() { /* ... */ }

  // 8-bit 音效（程序化生成）
  playSFX(type) { /* ... */ }

  setVolume(v) { /* ... localStorage 持久化 */ }
  toggleMute() { /* ... localStorage 持久化 */ }

  _loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem('pixelOffice_sound') || '{}');
      if (saved.volume !== undefined) this.volume = saved.volume;
      if (saved.muted !== undefined) this.isMuted = saved.muted;
    } catch {}
  }
  _saveSettings() {
    localStorage.setItem('pixelOffice_sound', JSON.stringify({
      volume: this.volume, muted: this.isMuted
    }));
  }
}

export const soundManager = new SoundManager();
```

#### 音效参数定义

| 音效类型 | 波形 | 频率 (Hz) | 时长 (ms) | 衰减 | 用途 |
|---------|------|----------|----------|------|------|
| `click` | square | 800 → 600 | 50 | 0.9 | 点击角色/家具 |
| `bubble-pop` | triangle | 1200 → 400 | 100 | 0.8 | 状态气泡切换 |
| `coffee-pour` | sawtooth | 200 → 100 | 300 | 0.7 | 咖啡机触发 |
| `task-complete` | square | 523→659→784→1047 | 200 (4 音阶快速) | 0.5 | 任务完成庆祝 |
| `achievement` | sine | 784→1047→1318 | 400 (3 音阶渐强) | 0.3 | 成就解锁 |

#### Lo-fi 背景音乐生成

使用 Web Audio API 程序化生成：
- **和弦基底**：C-Am-F-G 循环（每个和弦 2 秒，8 秒一循环），使用 sine 波 + 低通滤波器（cutoff 800Hz）
- **和弦音符频率**：
  - C: 261.63, 329.63, 392.00
  - Am: 220.00, 261.63, 329.63
  - F: 174.61, 220.00, 261.63
  - G: 196.00, 246.94, 293.66
- **节拍**：8 分音符 hi-hat（noise burst 10ms，每 250ms），低音量
- **整体音量**：`masterGain.value * 0.15`（背景音乐不能盖过交互）

#### 交互流程

1. 页面加载 → SoundManager 从 localStorage 读取设置（不创建 AudioContext）
2. 用户首次点击收音机 → 惰性初始化 AudioContext（浏览器 autoplay 政策要求用户交互）
3. 音乐开始播放 → LED 灯闪烁动画启动
4. 再次点击收音机 → 展开音量面板（上方浮出）
5. 拖动滑块 → 实时调节音量 → 保存到 localStorage
6. 点击静音按钮 → 切换静音状态 → 按钮变红
7. 再次点击收音机机身 → 停止音乐 → LED 灯停止闪烁

#### 边界情况

1. **AudioContext 挂起**：部分浏览器初始状态为 suspended，需在用户交互时调用 `ctx.resume()`
2. **标签页不可见时**：`requestAnimationFrame` 暂停，背景音乐继续（AudioContext 不受影响）
3. **音量为 0 时**：仍然 `isPlaying = true`，只是 gain 为 0
4. **Safari 兼容**：使用 `webkitAudioContext` 前缀
5. **无音频支持**：收音机仍然渲染但点击无效果，控制台 warn
6. **多次快速点击**：防抖 300ms，避免重复创建 oscillator

#### 工作量评估

**M（2-3 天）**
- SoundManager + 音效系统：1 天
- Lo-fi 音乐生成调试：0.5 天
- PixelRadio 组件 + CSS：0.5 天
- App.jsx 集成 + 各处音效触发：0.5 天
- 测试与微调：0.5 天

---

<a id="feature-3"></a>
## Feature 3: 📊 迷你看板/进度条 (Whiteboard Kanban)

### 概述

在办公室场景中的白板家具上，直接渲染一个简化版迷你看板（3 列），实时显示 `useTaskBoard` 的任务数据。点击白板仍打开完整的 TaskBoard 覆盖层。

#### 用户故事

1. **作为访客**，我希望不打开覆盖层也能一眼看到任务进度（有多少 todo/doing/done）
2. **作为访客**，我希望看到白板上的小色块随着任务流转而变化，感觉团队真在工作
3. **作为访客**，我希望白板底部有一个进度条，直观显示完成比例

#### 数据结构

```typescript
// 迷你看板数据（从 useTaskBoard 的 tasks 派生）
interface MiniKanbanData {
  todo: MiniCard[];
  doing: MiniCard[];
  done: MiniCard[];
  progress: number;   // 0-100, done / total * 100
}

interface MiniCard {
  color: string;       // 任务对应角色的颜色
}
```

#### 组件设计

**修改的组件：**

1. **`src/components/Furniture/Whiteboard.jsx`** — 在白板面板内渲染迷你看板

**无需新增独立组件**（迷你看板直接内嵌在 Whiteboard 组件中）。

#### 文件变更清单

| 文件 | 变更类型 | 具体改动 |
|------|---------|---------|
| `src/components/Furniture/Whiteboard.jsx` | 修改 | 新增 `tasks` prop；内部渲染 3 列迷你看板 + 底部进度条 |
| `src/components/Furniture/Furniture.css` | 修改 | 新增 `.mini-kanban`、`.mini-kanban-col`、`.mini-card`、`.mini-progress` 样式 |
| `src/components/Office/Office.jsx` | 修改 | 给 `<Whiteboard>` 传入 `tasks` prop |
| `src/App.jsx` | 修改 | 将 `tasks` 传入 `<Office>` |

#### CSS 规格

```css
/* 迷你看板容器 — 在白板面板内 */
.mini-kanban {
  position: absolute;
  top: 8px;             /* 2 * 4 */
  left: 4px;            /* 1 * 4 */
  width: 32px;          /* 8 * 4 (白板宽 40px，两边各留 4px) */
  height: 20px;         /* 5 * 4 */
  display: flex;
  gap: 2px;
}

/* 每列 */
.mini-kanban-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: center;
  padding-top: 4px;     /* 列标题空间 */
  position: relative;
}

/* 列标题（极小文字标记） */
.mini-kanban-col::before {
  content: attr(data-label);
  position: absolute;
  top: 0;
  font-size: 3px;       /* 极小，仅装饰用 */
  color: #999;
  font-family: 'Press Start 2P', monospace;
}

/* 迷你任务卡（彩色小方块） */
.mini-card {
  width: 8px;           /* 2 * 4 */
  height: 4px;          /* 1 * 4 */
  /* background 由 inline style 根据角色颜色设定 */
}

/* 底部进度条 */
.mini-progress {
  position: absolute;
  bottom: 4px;          /* 1 * 4 */
  left: 4px;
  width: 32px;
  height: 4px;          /* 1 * 4 */
  background: #DDDDDD;
}
.mini-progress-fill {
  height: 100%;
  background: #2ECC71;  /* Devon 绿，代表完成 */
  transition: width 0.5s ease;
}
```

#### 交互流程

1. 页面加载 → `tasks` 数据从 `useTaskBoard` 获取
2. 白板组件接收 `tasks` prop → 派生 `MiniKanbanData`：
   - 按 `task.column` 分组为 `todo` / `doing` / `done`
   - 每个 task 映射为 `{ color: CHARACTER[task.assignee].color }`
   - 计算 `progress = done.length / total * 100`
3. 渲染 3 列 + 彩色小方块 + 底部进度条
4. 当 `useTaskBoard` 中任务状态变化 → `tasks` prop 更新 → 小方块自动流转到对应列
5. 点击白板 → 仍然触发 `onWhiteboardClick` → 打开完整 TaskBoard 覆盖层

#### 边界情况

1. **任务数量超出白板空间**：每列最多显示 4 个小方块（16px / 4px per card），超出部分不渲染（或用 `+N` 指示）
2. **无任务时**：白板显示原始手写内容（保持现有样式）
3. **进度条 0%**：`min-width: 0`，显示为空条
4. **进度条 100%**：全绿 + 微光动画（`box-shadow: 0 0 4px #2ECC71`）

#### 工作量评估

**S（1 天）**
- Whiteboard 组件修改：0.5 天
- CSS 样式：0.25 天
- 数据连接（Office/App 传 props）：0.25 天

---

<a id="feature-4"></a>
## Feature 4: 🌧️ 窗外天气

### 概述

通过 Open-Meteo 免费 API 获取用户真实位置天气，在办公室窗户玻璃上渲染对应的像素天气粒子动画。

#### 用户故事

1. **作为访客**，我希望窗外的天气和我的真实天气一致，增加沉浸感
2. **作为访客**，我希望看到窗户上有雨滴/雪花/阳光等像素动画
3. **作为访客**，我希望即使无法获取位置，也能看到默认的晴天效果

#### 数据结构

```typescript
// 天气数据
interface WeatherData {
  weatherCode: number;          // WMO Weather Code
  temperature: number;          // 摄氏度
  fetchedAt: number;            // 时间戳
  latitude: number;
  longitude: number;
}

// 天气粒子类型
type WeatherType = 'sunny' | 'cloudy' | 'rainy' | 'snowy' | 'stormy';

// 天气粒子
interface WeatherParticle {
  x: number;                    // 窗户内相对 x
  y: number;                    // 窗户内相对 y
  speed: number;                // 下落/移动速度
  size: number;                 // 粒子大小 (px)
  opacity: number;              // 0-1
}

// WMO Code → WeatherType 映射
// 0-1: sunny
// 2-3: cloudy
// 45-48: cloudy (fog)
// 51-67: rainy
// 71-77: snowy
// 80-82: rainy (showers)
// 85-86: snowy (showers)
// 95-99: stormy

// localStorage 键
// pixelOffice_weather: WeatherData
```

#### 组件设计

**新增组件：**

1. **`src/hooks/useWeather.js`** — 天气数据获取 + 缓存 hook
2. **`src/components/Weather/WeatherParticles.jsx`** — 天气粒子渲染组件
3. **`src/components/Weather/WeatherParticles.css`** — 粒子动画样式

**修改的组件：**

1. **`src/components/Furniture/Windows.jsx`** — 在每个窗户玻璃内嵌入 `<WeatherParticles />`
2. **`src/App.jsx`** — 初始化 `useWeather` hook，传入 Office

#### 文件变更清单

| 文件 | 变更类型 | 具体改动 |
|------|---------|---------|
| `src/hooks/useWeather.js` | 新增 | geolocation + Open-Meteo API 调用 + localStorage 缓存 |
| `src/components/Weather/WeatherParticles.jsx` | 新增 | 天气粒子渲染（雨滴/雪花/云/阳光） |
| `src/components/Weather/WeatherParticles.css` | 新增 | 粒子 @keyframes 动画 |
| `src/components/Furniture/Windows.jsx` | 修改 | 接收 `weatherType` prop，每个窗格内渲染 `<WeatherParticles />` |
| `src/components/Office/Office.jsx` | 修改 | 传 `weatherType` 给 `<Windows>` |
| `src/App.jsx` | 修改 | 初始化 `useWeather()`，传入 Office |

#### useWeather Hook 规格

```javascript
export function useWeather() {
  const [weatherType, setWeatherType] = useState('sunny');   // 默认晴天
  const [temperature, setTemperature] = useState(null);

  useEffect(() => {
    // 1. 检查 localStorage 缓存
    const cached = localStorage.getItem('pixelOffice_weather');
    if (cached) {
      const data = JSON.parse(cached);
      if (Date.now() - data.fetchedAt < 30 * 60 * 1000) {
        setWeatherType(mapWMOCode(data.weatherCode));
        setTemperature(data.temperature);
        return;
      }
    }

    // 2. 请求地理位置
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude),
        () => setWeatherType('sunny'),  // 拒绝定位 → 默认晴天
        { timeout: 5000 }
      );
    }

    // 3. 每 30 分钟刷新
    const interval = setInterval(refresh, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  return { weatherType, temperature };
}
```

#### WMO Code 映射

```javascript
function mapWMOCode(code) {
  if (code <= 1) return 'sunny';
  if (code <= 3) return 'cloudy';
  if (code >= 45 && code <= 48) return 'cloudy';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rainy';
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return 'snowy';
  if (code >= 95) return 'stormy';
  return 'sunny';
}
```

#### API 调用

```
GET https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=weathercode,temperature_2m
```

响应：
```json
{
  "current": {
    "weathercode": 3,
    "temperature_2m": 22.5
  }
}
```

#### CSS 规格

```css
/* WeatherParticles.css */

/* 粒子容器（填满窗户玻璃区域） */
.weather-particles {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  pointer-events: none;
}

/* ===== 雨滴 ===== */
.rain-drop {
  position: absolute;
  width: 2px;                   /* 0.5 像素块 */
  height: 8px;                  /* 2 像素块 */
  background: rgba(100, 149, 237, 0.7);  /* 淡蓝 */
  animation: rain-fall linear infinite;
}
@keyframes rain-fall {
  0%   { transform: translateY(-8px); opacity: 0.7; }
  100% { transform: translateY(32px); opacity: 0; }  /* 窗户高度约 32px */
}
/* 每个雨滴不同延迟/速度 */
/* 动画时长：0.4s - 0.8s（随机，通过 inline style 设置） */

/* ===== 雪花 ===== */
.snow-flake {
  position: absolute;
  width: 4px;                   /* 1 像素块 */
  height: 4px;
  background: #FFFFFF;
  opacity: 0.9;
  animation: snow-fall linear infinite;
}
@keyframes snow-fall {
  0%   { transform: translateY(-4px) translateX(0px); }
  50%  { transform: translateY(16px) translateX(4px); }   /* 轻微左右飘 */
  100% { transform: translateY(32px) translateX(-2px); opacity: 0.3; }
}
/* 动画时长：1.5s - 3s */

/* ===== 阳光光线 ===== */
.sun-ray {
  position: absolute;
  top: 0;
  width: 4px;
  height: 100%;
  background: linear-gradient(to bottom, rgba(255, 215, 0, 0.3), transparent);
  animation: sun-shimmer 3s ease-in-out infinite alternate;
}
@keyframes sun-shimmer {
  0%   { opacity: 0.2; }
  100% { opacity: 0.5; }
}

/* ===== 云朵 ===== */
.cloud-shape {
  position: absolute;
  width: 12px;                  /* 3 像素块 */
  height: 8px;                  /* 2 像素块 */
  background: rgba(200, 200, 200, 0.6);
  animation: cloud-drift 6s linear infinite;
}
@keyframes cloud-drift {
  0%   { transform: translateX(-16px); }
  100% { transform: translateX(32px); }
}

/* ===== 暴风雨（雨 + 闪光） ===== */
.storm-flash {
  position: absolute;
  top: 0; left: 0;
  width: 100%; height: 100%;
  background: rgba(255, 255, 255, 0.8);
  animation: lightning 4s ease infinite;
}
@keyframes lightning {
  0%, 95%, 100% { opacity: 0; }
  96%           { opacity: 0.8; }
  97%           { opacity: 0; }
  98%           { opacity: 0.6; }
}
```

#### 各天气类型粒子数量

| 天气类型 | 粒子数/每个窗户 | 粒子元素 |
|---------|----------------|---------|
| sunny | 2 | sun-ray |
| cloudy | 2 | cloud-shape |
| rainy | 6 | rain-drop |
| snowy | 5 | snow-flake |
| stormy | 8 rain-drop + 1 storm-flash | rain-drop + storm-flash |

#### 交互流程

1. 页面加载 → `useWeather` 检查 localStorage 缓存
2. 缓存有效（< 30 分钟）→ 直接使用缓存数据
3. 缓存无效 → 请求 `navigator.geolocation` → 获取经纬度 → 调用 Open-Meteo API
4. API 响应 → `mapWMOCode` 映射为 `weatherType` → 更新状态 → 存入 localStorage
5. `Windows` 组件接收 `weatherType` → 每个窗户玻璃内渲染对应粒子
6. 夜间时段：天气粒子 + 现有星星效果叠加（`useDayNightCycle` 不冲突）
7. 每 30 分钟自动刷新天气数据

#### 边界情况

1. **用户拒绝定位**：使用默认 `'sunny'`，不再重复请求
2. **API 请求失败**：使用缓存数据，若无缓存则 `'sunny'`
3. **浏览器不支持 geolocation**：默认 `'sunny'`
4. **窗户数量**：现有 4 个窗户（`Windows.jsx`），每个独立渲染粒子，数量较少不影响性能
5. **日夜系统配合**：`night` 阶段，天气粒子仍显示但窗户背景色变暗（已由 `--window-sky` CSS 变量控制）
6. **Open-Meteo 限流**：每 30 分钟只请求一次，远低于限流阈值

#### 工作量评估

**M（2 天）**
- useWeather hook + API 集成：0.5 天
- WeatherParticles 组件 + CSS 动画：1 天
- Windows.jsx 集成：0.25 天
- 测试所有天气类型：0.25 天

---

<a id="feature-5"></a>
## Feature 5: 🏆 成就系统

### 概述

追踪用户在 Pixel Office 中的各种互动行为，解锁成就徽章。成就面板可查看所有成就的解锁进度。

#### 用户故事

1. **作为访客**，我希望频繁的互动能被记录并给予成就奖励，让我有动力探索更多功能
2. **作为访客**，我希望解锁成就时看到一个酷炫的 toast 提示
3. **作为访客**，我希望打开成就面板查看所有成就和进度，已解锁的有特殊视觉效果
4. **作为访客**，我希望成就进度在刷新后不会丢失

#### 数据结构

```typescript
// 成就定义
interface AchievementDef {
  id: string;
  name: string;                // 成就名称（中文）
  description: string;         // 解锁条件描述
  icon: string;                // Emoji 图标
  target: number;              // 目标次数
  trackKey: string;            // 追踪计数器键名
  category: 'interaction' | 'discovery' | 'persistence';
}

// 成就进度状态（存储在 localStorage）
interface AchievementProgress {
  [trackKey: string]: number;  // 当前计数
}

// 成就解锁状态
interface AchievementState {
  unlocked: Set<string>;       // 已解锁的成就 id
  progress: AchievementProgress;
  lastToast: string | null;    // 最近解锁的成就 id（用于 toast 动画）
}

// localStorage 键
// pixelOffice_achievements: { progress: AchievementProgress, unlocked: string[] }
```

#### 成就列表（15 个）

```javascript
export const ACHIEVEMENTS = [
  // === 互动类 ===
  {
    id: 'coffee-master',
    name: '☕ 咖啡达人',
    description: '点击咖啡机 10 次',
    icon: '☕',
    target: 10,
    trackKey: 'coffee_clicks',
    category: 'interaction',
  },
  {
    id: 'gossip-king',
    name: '👑 八卦王',
    description: '触发 20 次对话',
    icon: '💬',
    target: 20,
    trackKey: 'dialogues_triggered',
    category: 'interaction',
  },
  {
    id: 'bug-hunter',
    name: '🐛 Bug 猎手',
    description: '看到 Quinn 发现 bug 5 次',
    icon: '🔍',
    target: 5,
    trackKey: 'quinn_found_bug',
    category: 'interaction',
  },
  {
    id: 'hard-worker',
    name: '💪 劳模',
    description: '完成 10 个任务',
    icon: '🏅',
    target: 10,
    trackKey: 'tasks_completed',
    category: 'interaction',
  },
  {
    id: 'click-addict',
    name: '🖱️ 点击狂魔',
    description: '点击角色 50 次',
    icon: '🖱️',
    target: 50,
    trackKey: 'char_clicks',
    category: 'interaction',
  },
  {
    id: 'rubber-duck',
    name: '🦆 鸭子顾问',
    description: '触发橡皮鸭彩蛋 3 次',
    icon: '🦆',
    target: 3,
    trackKey: 'duck_clicks',
    category: 'discovery',
  },
  {
    id: 'angry-orion',
    name: '😤 老板生气了',
    description: '让 Orion 说"别戳了" 3 次',
    icon: '😤',
    target: 3,
    trackKey: 'orion_angry',
    category: 'discovery',
  },
  // === 发现类 ===
  {
    id: 'night-owl',
    name: '🌙 夜猫子',
    description: '在夜间阶段访问办公室',
    icon: '🦉',
    target: 1,
    trackKey: 'night_visits',
    category: 'discovery',
  },
  {
    id: 'early-bird',
    name: '🌅 早起鸟',
    description: '在黎明阶段访问办公室',
    icon: '🐦',
    target: 1,
    trackKey: 'dawn_visits',
    category: 'discovery',
  },
  {
    id: 'cuckoo-witness',
    name: '🐦 布谷目击者',
    description: '看到整点布谷鸟弹出',
    icon: '⏰',
    target: 1,
    trackKey: 'cuckoo_seen',
    category: 'discovery',
  },
  {
    id: 'whiteboard-reader',
    name: '📝 白板考古',
    description: '长按白板查看 TODO 列表',
    icon: '📋',
    target: 1,
    trackKey: 'whiteboard_opened',
    category: 'discovery',
  },
  {
    id: 'task-master',
    name: '📊 任务大师',
    description: '在看板中创建 5 个自定义任务',
    icon: '📊',
    target: 5,
    trackKey: 'tasks_created',
    category: 'interaction',
  },
  // === 坚持类 ===
  {
    id: 'coffee-addict',
    name: '🫠 咖啡因成瘾',
    description: '点击咖啡机 50 次',
    icon: '☕',
    target: 50,
    trackKey: 'coffee_clicks',
    category: 'persistence',
  },
  {
    id: 'social-butterfly',
    name: '🦋 社交达人',
    description: '看到 50 次对话',
    icon: '🦋',
    target: 50,
    trackKey: 'dialogues_triggered',
    category: 'persistence',
  },
  {
    id: 'full-observer',
    name: '👀 全知全能',
    description: '点击过全部 4 个角色查看信息',
    icon: '👁️',
    target: 4,
    trackKey: 'unique_chars_clicked',
    category: 'discovery',
  },
];
```

#### 组件设计

**新增组件：**

1. **`src/hooks/useAchievements.js`** — 成就追踪逻辑 + localStorage 持久化
2. **`src/data/achievements.js`** — 成就定义数据
3. **`src/components/Achievements/AchievementIcon.jsx`** — 右上角图标 + 计数徽章
4. **`src/components/Achievements/AchievementPanel.jsx`** — 成就面板覆盖层
5. **`src/components/Achievements/AchievementToast.jsx`** — 解锁 toast 通知
6. **`src/components/Achievements/Achievements.css`** — 所有成就相关样式

**修改的组件：**

1. **`src/App.jsx`** — 初始化 `useAchievements`，在各事件处理器中调用 `track()`

#### 文件变更清单

| 文件 | 变更类型 | 具体改动 |
|------|---------|---------|
| `src/data/achievements.js` | 新增 | 15 个成就定义 |
| `src/hooks/useAchievements.js` | 新增 | `track(key, amount?)`, `getProgress(key)`, `isUnlocked(id)`, `unlockedCount` |
| `src/components/Achievements/AchievementIcon.jsx` | 新增 | 奖杯图标 + 数字徽章 |
| `src/components/Achievements/AchievementPanel.jsx` | 新增 | 全屏覆盖层，网格展示成就 |
| `src/components/Achievements/AchievementToast.jsx` | 新增 | 底部右侧 toast，3s 自动消失 |
| `src/components/Achievements/Achievements.css` | 新增 | 全部样式 |
| `src/App.jsx` | 修改 | (1) 初始化 hook (2) `handleCharClick` 中调用 `track('char_clicks')` (3) `handleCoffeeClick` 中 `track('coffee_clicks')` (4) 监听 dialogue 触发 `track('dialogues_triggered')` (5) 监听 `characterStates` 中 quinn='found-bug' `track('quinn_found_bug')` (6) 监听 `dayNight.phase` 变化 track 夜/晨 (7) 监听任务完成 `track('tasks_completed')` (8) 渲染 `<AchievementIcon>` + `<AchievementPanel>` + `<AchievementToast>` |

#### CSS 规格

```css
/* Achievements.css */

/* 右上角图标 */
.achievement-icon {
  position: absolute;
  top: 8px;             /* 2 * 4 */
  right: 8px;           /* 2 * 4 */
  width: 32px;          /* 8 * 4 */
  height: 32px;
  background: var(--panel-bg);
  border: 4px solid var(--accent);  /* #FFD700 */
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 50;
  clip-path: polygon(4px 0%, calc(100% - 4px) 0%, 100% 4px, 100% calc(100% - 4px),
                     calc(100% - 4px) 100%, 4px 100%, 0% calc(100% - 4px), 0% 4px);
  font-size: 14px;
  transition: transform 0.2s;
}
.achievement-icon:hover {
  transform: scale(1.1);
}

/* 计数徽章 */
.achievement-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 16px;      /* 4 * 4 */
  height: 16px;
  background: #E74C3C;
  color: #FFFFFF;
  font-size: 7px;
  font-family: 'Press Start 2P', monospace;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 2px;
}

/* 成就面板覆盖层 */
.achievement-panel {
  position: absolute;
  top: 0;
  left: 0;
  width: 640px;
  height: 480px;
  background: rgba(26, 26, 46, 0.95);
  z-index: 100;
  display: flex;
  flex-direction: column;
  padding: 24px;        /* 6 * 4 */
  animation: panel-fade-in 0.3s ease;
}
@keyframes panel-fade-in {
  0% { opacity: 0; transform: scale(0.95); }
  100% { opacity: 1; transform: scale(1); }
}

/* 面板标题 */
.achievement-panel-title {
  font-size: 12px;
  color: var(--accent);
  margin-bottom: 16px;  /* 4 * 4 */
  text-align: center;
}

/* 成就网格 */
.achievement-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;            /* 3 * 4 */
  overflow-y: auto;
  flex: 1;
}

/* 单个成就卡片 */
.achievement-card {
  width: 96px;          /* 24 * 4 */
  height: 96px;
  background: #2A2A4E;
  border: 4px solid #444;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px;
  clip-path: polygon(4px 0%, calc(100% - 4px) 0%, 100% 4px, 100% calc(100% - 4px),
                     calc(100% - 4px) 100%, 4px 100%, 0% calc(100% - 4px), 0% 4px);
}

/* 已解锁 */
.achievement-card.unlocked {
  border-color: var(--accent);
  box-shadow: 0 0 8px rgba(255, 215, 0, 0.3);
}
.achievement-card.unlocked .achievement-card-icon {
  filter: none;
}

/* 未解锁（灰度） */
.achievement-card.locked {
  filter: grayscale(0.8);
  opacity: 0.5;
}
.achievement-card.locked .achievement-card-icon {
  filter: grayscale(1);
}

/* 卡片内图标 */
.achievement-card-icon {
  font-size: 24px;
}

/* 卡片名称 */
.achievement-card-name {
  font-size: 6px;
  color: var(--panel-text);
  text-align: center;
  font-family: 'Press Start 2P', monospace;
}

/* 进度条 */
.achievement-card-progress {
  width: 100%;
  height: 4px;
  background: #333;
  margin-top: 4px;
}
.achievement-card-progress-fill {
  height: 100%;
  background: var(--accent);
}

/* Toast 通知 */
.achievement-toast {
  position: absolute;
  bottom: 16px;         /* 4 * 4 */
  right: 16px;
  width: 200px;         /* 50 * 4 */
  height: 60px;         /* 15 * 4 */
  background: var(--panel-bg);
  border: 4px solid var(--accent);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  z-index: 200;
  clip-path: polygon(4px 0%, calc(100% - 4px) 0%, 100% 4px, 100% calc(100% - 4px),
                     calc(100% - 4px) 100%, 4px 100%, 0% calc(100% - 4px), 0% 4px);
  animation: toast-slide-in 0.3s ease, toast-slide-out 0.3s ease 2.7s;
}
@keyframes toast-slide-in {
  0% { transform: translateX(220px); opacity: 0; }
  100% { transform: translateX(0); opacity: 1; }
}
@keyframes toast-slide-out {
  0% { transform: translateX(0); opacity: 1; }
  100% { transform: translateX(220px); opacity: 0; }
}

.toast-icon {
  font-size: 24px;
}
.toast-text {
  font-size: 7px;
  color: var(--accent);
  font-family: 'Press Start 2P', monospace;
}
.toast-subtext {
  font-size: 5px;
  color: var(--panel-text);
  font-family: 'Press Start 2P', monospace;
  margin-top: 4px;
}
```

#### useAchievements Hook 接口

```javascript
export function useAchievements() {
  // 返回:
  return {
    track,              // (trackKey: string, amount?: number) => void
    getProgress,        // (trackKey: string) => number
    isUnlocked,         // (achievementId: string) => boolean
    unlockedCount,      // number
    totalCount,         // number
    achievements,       // ACHIEVEMENTS with computed .unlocked and .current
    lastUnlocked,       // AchievementDef | null（最近解锁的，用于 toast）
    dismissToast,       // () => void
  };
}
```

#### 交互流程

1. 页面加载 → `useAchievements` 从 localStorage 读取进度
2. 用户操作（如点击咖啡机）→ `track('coffee_clicks')` → 计数 +1
3. 计数达到目标 → 标记为已解锁 → 保存到 localStorage → 设置 `lastUnlocked`
4. `AchievementToast` 渲染 → 3000ms 后自动消失（`setTimeout` + `dismissToast`）
5. 用户点击右上角奖杯图标 → 打开 `AchievementPanel`
6. 面板内显示 15 个成就卡片：已解锁彩色发光 + 未解锁灰度
7. 点击面板关闭按钮或按 ESC → 关闭面板

#### App.jsx 中各事件的 track 调用位置

```javascript
// handleCharClick 内:
track('char_clicks');
if (!uniqueCharsClicked.has(charData.id)) {
  uniqueCharsClicked.add(charData.id);
  track('unique_chars_clicked');
}

// handleCoffeeClick 内:
track('coffee_clicks');

// handleDuckClick 内:
track('duck_clicks');

// Orion 连点 5 次触发时:
track('orion_angry');

// useEffect 监听 dialogueLines 变化时（新对话开始）:
track('dialogues_triggered');

// useEffect 监听 characterStates.quinn === 'found-bug' 变化时:
track('quinn_found_bug');

// useEffect 监听 dayNight.phase:
if (phase === 'night') track('night_visits');
if (phase === 'dawn') track('dawn_visits');

// handleCuckoo 内:
track('cuckoo_seen');

// whiteboardOpen 变为 true 时:
track('whiteboard_opened');

// completeTask 回调中:
track('tasks_completed');

// addTask 回调中:
track('tasks_created');
```

#### 边界情况

1. **同一 trackKey 多个成就**：`coffee_clicks` 对应"咖啡达人"(10次)和"咖啡因成瘾"(50次)，先解锁前者再解锁后者
2. **页面刷新**：进度从 localStorage 恢复，不会重复触发 toast
3. **localStorage 损坏**：try-catch 包裹，损坏时重置为空进度
4. **toast 堆叠**：同时解锁多个成就时，排队显示（每个 3s，间隔 0.5s）
5. **成就面板与任务面板同时打开**：z-index 成就面板 = 100 > 任务面板 = 90，成就在最上层

#### 工作量评估

**M（3 天）**
- 数据定义 + useAchievements hook：1 天
- 3 个 UI 组件（Icon/Panel/Toast）+ CSS：1 天
- App.jsx 各处 track 集成：0.5 天
- 测试所有成就触发：0.5 天

---

<a id="feature-6"></a>
## Feature 6: 📅 Sprint 模拟

### 概述

模拟真实敏捷开发 Sprint 流程。办公室自动运行 5 阶段循环，每个阶段改变角色状态、对话池、任务流转和灯光氛围。

#### 用户故事

1. **作为访客**，我希望看到团队按 Sprint 节奏工作（计划→开发→测试→评审→发布），体验完整的敏捷流程
2. **作为访客**，我希望在 Sprint 阶段切换时看到明显的视觉过渡效果
3. **作为访客**，我希望角色在不同阶段做与阶段匹配的事情（如测试阶段 Quinn 更活跃）

#### 数据结构

```typescript
// Sprint 阶段
type SprintPhase = 'planning' | 'development' | 'testing' | 'review' | 'release';

interface SprintPhaseConfig {
  name: string;                           // 阶段中文名
  duration: number;                       // 阶段时长（ms）
  emoji: string;                          // 显示 emoji
  color: string;                          // 进度条颜色
  characterOverrides: {
    [charId: string]: {
      states: Array<{ state: string; duration: number }>;  // 覆盖 timeline
    };
  };
  lightingMood?: string;                  // 可选：灯光叠加色调
}

interface SprintState {
  currentPhase: SprintPhase;
  phaseIndex: number;                     // 0-4
  elapsed: number;                        // 当前阶段已用时间（ms）
  sprintCount: number;                    // 已完成的 Sprint 数量
  isTransitioning: boolean;               // 阶段切换动画中
}
```

#### Sprint 阶段配置

```javascript
export const SPRINT_PHASES = [
  {
    id: 'planning',
    name: '📋 计划阶段',
    duration: 30000,       // 30s
    emoji: '📋',
    color: '#3498DB',      // Parker 蓝
    characterOverrides: {
      orion:  { states: [
        { state: 'delegating', duration: 12000 },
        { state: 'thinking', duration: 8000 },
        { state: 'delegating', duration: 10000 },
      ]},
      parker: { states: [
        { state: 'planning', duration: 15000 },
        { state: 'meeting', duration: 10000 },
        { state: 'planning', duration: 5000 },
      ]},
      devon:  { states: [
        { state: 'idle', duration: 10000 },
        { state: 'thinking', duration: 15000 },
        { state: 'idle', duration: 5000 },
      ]},
      quinn:  { states: [
        { state: 'reviewing', duration: 10000 },
        { state: 'idle', duration: 10000 },
        { state: 'planning', duration: 10000 },
      ]},
    },
    lightingMood: 'rgba(52, 152, 219, 0.03)',
  },
  {
    id: 'development',
    name: '💻 开发阶段',
    duration: 60000,       // 60s
    emoji: '💻',
    color: '#2ECC71',      // Devon 绿
    characterOverrides: {
      orion:  { states: [
        { state: 'reviewing', duration: 15000 },
        { state: 'thinking', duration: 10000 },
        { state: 'reviewing', duration: 15000 },
        { state: 'delegating', duration: 10000 },
        { state: 'idle', duration: 10000 },
      ]},
      parker: { states: [
        { state: 'reviewing', duration: 20000 },
        { state: 'planning', duration: 20000 },
        { state: 'idle', duration: 10000 },
        { state: 'meeting', duration: 10000 },
      ]},
      devon:  { states: [
        { state: 'coding', duration: 20000 },
        { state: 'thinking', duration: 5000 },
        { state: 'coding', duration: 15000 },
        { state: 'debugging', duration: 10000 },
        { state: 'coding', duration: 10000 },
      ]},
      quinn:  { states: [
        { state: 'idle', duration: 15000 },
        { state: 'reviewing', duration: 15000 },
        { state: 'testing', duration: 15000 },
        { state: 'idle', duration: 15000 },
      ]},
    },
    lightingMood: 'rgba(46, 204, 113, 0.03)',
  },
  {
    id: 'testing',
    name: '🔬 测试阶段',
    duration: 40000,       // 40s
    emoji: '🔬',
    color: '#E67E22',      // Quinn 橙
    characterOverrides: {
      orion:  { states: [
        { state: 'reviewing', duration: 20000 },
        { state: 'idle', duration: 10000 },
        { state: 'thinking', duration: 10000 },
      ]},
      parker: { states: [
        { state: 'reviewing', duration: 15000 },
        { state: 'meeting', duration: 10000 },
        { state: 'reviewing', duration: 15000 },
      ]},
      devon:  { states: [
        { state: 'debugging', duration: 15000 },
        { state: 'coding', duration: 10000 },
        { state: 'idle', duration: 5000 },
        { state: 'debugging', duration: 10000 },
      ]},
      quinn:  { states: [
        { state: 'testing', duration: 15000 },
        { state: 'found-bug', duration: 5000 },
        { state: 'testing', duration: 10000 },
        { state: 'reviewing', duration: 10000 },
      ]},
    },
    lightingMood: 'rgba(230, 126, 34, 0.03)',
  },
  {
    id: 'review',
    name: '👁 评审阶段',
    duration: 20000,       // 20s
    emoji: '👁',
    color: '#9B59B6',      // Orion 紫
    characterOverrides: {
      orion:  { states: [
        { state: 'reviewing', duration: 10000 },
        { state: 'delegating', duration: 10000 },
      ]},
      parker: { states: [
        { state: 'meeting', duration: 10000 },
        { state: 'reviewing', duration: 10000 },
      ]},
      devon:  { states: [
        { state: 'idle', duration: 8000 },
        { state: 'thinking', duration: 12000 },
      ]},
      quinn:  { states: [
        { state: 'reviewing', duration: 10000 },
        { state: 'testing', duration: 10000 },
      ]},
    },
    lightingMood: 'rgba(155, 89, 182, 0.03)',
  },
  {
    id: 'release',
    name: '🚀 发布阶段',
    duration: 10000,       // 10s
    emoji: '🚀',
    color: '#FFD700',      // 强调金
    characterOverrides: {
      orion:  { states: [{ state: 'idle', duration: 10000 }] },
      parker: { states: [{ state: 'idle', duration: 10000 }] },
      devon:  { states: [{ state: 'idle', duration: 10000 }] },
      quinn:  { states: [{ state: 'idle', duration: 10000 }] },
    },
    lightingMood: 'rgba(255, 215, 0, 0.05)',
  },
];
```

#### 组件设计

**新增组件：**

1. **`src/hooks/useSprintCycle.js`** — Sprint 阶段循环逻辑
2. **`src/data/sprintPhases.js`** — 阶段配置数据
3. **`src/components/SprintBar/SprintBar.jsx`** — 底部阶段指示条
4. **`src/components/SprintBar/SprintBar.css`** — 指示条样式
5. **`src/components/SprintBar/SprintTransition.jsx`** — 阶段切换全屏闪烁 + 文字

**修改的组件：**

1. **`src/App.jsx`** — 初始化 `useSprintCycle`，将 `characterOverrides` 传递给各角色的 `useStatusCycle`
2. **`src/hooks/useStatusCycle.js`** — 新增 `setTimeline(newTimeline)` 方法支持外部动态替换 timeline
3. **`src/components/Character/Character.jsx`** — 接收 `sprintTimeline` prop 用于覆盖默认 timeline

#### 文件变更清单

| 文件 | 变更类型 | 具体改动 |
|------|---------|---------|
| `src/data/sprintPhases.js` | 新增 | `SPRINT_PHASES` 配置 |
| `src/hooks/useSprintCycle.js` | 新增 | 阶段循环管理器 |
| `src/components/SprintBar/SprintBar.jsx` | 新增 | 底部进度条 |
| `src/components/SprintBar/SprintBar.css` | 新增 | 进度条样式 |
| `src/components/SprintBar/SprintTransition.jsx` | 新增 | 阶段切换动画 |
| `src/hooks/useStatusCycle.js` | 修改 | 新增 `setTimeline(timeline)` 方法，调用后重置 index 为 0 |
| `src/components/Character/Character.jsx` | 修改 | 接收 `sprintTimeline` prop，传给 `useStatusCycle` |
| `src/App.jsx` | 修改 | 初始化 `useSprintCycle`，计算各角色 sprintTimeline，渲染 `<SprintBar>`/`<SprintTransition>` |

#### useStatusCycle 变更

```javascript
// 新增方法
const setTimeline = useCallback((newTimeline) => {
  // 动态替换 timeline 并重置 index
  timelineRef.current = newTimeline;
  setIndex(0);
}, []);

return { currentState, currentIndex, override, setTemporaryOverride, setTimeline };
```

#### CSS 规格

```css
/* SprintBar.css */

/* 底部 Sprint 进度条 */
.sprint-bar {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 640px;
  height: 20px;          /* 5 * 4 */
  background: rgba(26, 26, 46, 0.9);
  border-top: 4px solid #333;
  display: flex;
  align-items: center;
  z-index: 45;
  padding: 0 8px;
}

/* 阶段指示器（5 段） */
.sprint-phases {
  display: flex;
  width: 100%;
  height: 8px;           /* 2 * 4 */
  gap: 2px;
}

.sprint-phase-segment {
  flex: 1;
  height: 100%;
  background: #333;
  position: relative;
  transition: background 0.3s;
}
.sprint-phase-segment.active {
  /* background 由 inline style 设定为 phaseConfig.color */
}
.sprint-phase-segment.completed {
  background: #555;
}

/* 当前阶段内部进度 */
.sprint-phase-progress {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  /* background 继承 phase color，用 opacity */
  transition: width 0.5s linear;
}

/* 阶段名称（当前激活的显示） */
.sprint-phase-label {
  position: absolute;
  top: -16px;            /* 4 * 4 */
  left: 50%;
  transform: translateX(-50%);
  font-size: 5px;
  color: var(--panel-text);
  font-family: 'Press Start 2P', monospace;
  white-space: nowrap;
  opacity: 0;
  transition: opacity 0.3s;
}
.sprint-phase-segment.active .sprint-phase-label {
  opacity: 1;
}

/* Sprint 计数器 */
.sprint-counter {
  position: absolute;
  right: 8px;
  font-size: 5px;
  color: var(--accent);
  font-family: 'Press Start 2P', monospace;
}

/* === 阶段切换过渡动画 === */
.sprint-transition {
  position: absolute;
  top: 0; left: 0;
  width: 640px;
  height: 480px;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 80;
  pointer-events: none;
  animation: sprint-flash 1.2s ease forwards;
}
@keyframes sprint-flash {
  0%   { background: rgba(255,255,255,0); }
  15%  { background: rgba(255,255,255,0.6); }
  40%  { background: rgba(255,255,255,0.1); }
  100% { background: rgba(255,255,255,0); opacity: 0; }
}

.sprint-transition-text {
  font-size: 14px;
  font-family: 'Press Start 2P', monospace;
  color: var(--accent);
  text-shadow: 0 0 8px rgba(255, 215, 0, 0.8);
  animation: sprint-text-pop 1.2s ease forwards;
}
@keyframes sprint-text-pop {
  0%   { transform: scale(0.5); opacity: 0; }
  20%  { transform: scale(1.2); opacity: 1; }
  50%  { transform: scale(1.0); opacity: 1; }
  100% { transform: scale(1.0); opacity: 0; }
}
```

#### useSprintCycle Hook 接口

```javascript
export function useSprintCycle() {
  return {
    currentPhase,          // SprintPhaseConfig
    phaseIndex,            // 0-4
    elapsed,               // ms
    progress,              // 0-100（当前阶段进度百分比）
    sprintCount,           // 已完成 Sprint 数
    isTransitioning,       // boolean
    getCharacterTimeline,  // (charId: string) => StateTimeline
  };
}
```

#### 交互流程

1. 页面加载 → `useSprintCycle` 从 `planning` 阶段开始
2. 每秒更新 `elapsed` → 计算 `progress`
3. 当 `elapsed >= currentPhase.duration` → 设置 `isTransitioning = true` → 显示 `SprintTransition`
4. 过渡动画 1200ms 后 → 进入下一阶段 → `isTransitioning = false`
5. 阶段变更时 → 通过 `getCharacterTimeline(charId)` 获取新 timeline → 传入 `CharacterWithRef` 的 `useStatusCycle`
6. `release` 阶段结束后 → `sprintCount++` → 重新进入 `planning`

#### 边界情况

1. **阶段切换时正在播放对话**：对话自然播完，不强制中断
2. **角色正在走路**：走路不受阶段影响，走完后状态由新 timeline 接管
3. **任务执行中**：任务执行优先级 > Sprint 阶段，执行完毕后回归 Sprint timeline
4. **Easter egg override**：override 优先级 > Sprint timeline（现有逻辑已处理）
5. **标签页切换回来**：使用 `Date.now()` 计算 elapsed，标签页后台期间自动跳过已结束的阶段

#### 工作量评估

**L（5-7 天）**
- 数据配置 + useSprintCycle：1.5 天
- useStatusCycle 改造（setTimeline）：0.5 天
- SprintBar + SprintTransition 组件：1 天
- Character.jsx 集成：0.5 天
- App.jsx 全流程串联：1 天
- 全流程测试 + 微调节奏：1-2 天

---

<a id="feature-7"></a>
## Feature 7: 🎨 主题/皮肤切换

### 概述

提供 4 套主题皮肤（Default / Dark Mode / Retro Green Screen / Cyberpunk Neon），通过纯 CSS 变量切换实现，localStorage 持久化。

#### 用户故事

1. **作为访客**，我希望能切换不同的视觉主题，体验不同风格的办公室
2. **作为访客**，我希望主题设置在刷新后保持
3. **作为访客**，我希望切换主题时看到所有颜色平滑过渡

#### 数据结构

```typescript
type ThemeId = 'default' | 'dark' | 'retro' | 'cyberpunk';

interface ThemeDef {
  id: ThemeId;
  name: string;
  preview: string[];              // 4 个预览色块 hex
  variables: Record<string, string>;  // CSS 变量名 → 颜色值
}

// localStorage 键
// pixelOffice_theme: ThemeId
```

#### 4 套主题完整 CSS 变量映射

```javascript
export const THEMES = {
  default: {
    id: 'default',
    name: '☀️ 默认',
    preview: ['#E8DCC8', '#9B59B6', '#2ECC71', '#FFD700'],
    variables: {
      // 不需要覆盖，使用 global.css :root 默认值
    },
  },

  dark: {
    id: 'dark',
    name: '🌙 暗黑',
    preview: ['#1A1A2E', '#7B68EE', '#00D2FF', '#FF6B6B'],
    variables: {
      '--wall':           '#2A2A3E',
      '--floor-light':    '#3A3A4E',
      '--floor-dark':     '#2E2E42',
      '--shadow':         '#15152E',
      '--sky':            '#1A1A3E',
      '--window-sky':     '#1A1A3E',
      '--curtain':        '#2A2A3E',
      '--desk-top':       '#4A4A5E',
      '--desk-leg':       '#3A3A4E',
      '--chair':          '#1A1A1A',
      '--screen-bg':      '#0A0A1E',
      '--screen-glow':    '#00FF41',
      '--whiteboard':     '#2A2A3E',
      '--whiteboard-text':'#AAAAAA',
      '--orion':          '#7B68EE',
      '--orion-dark':     '#5B48CE',
      '--parker':         '#00D2FF',
      '--parker-dark':    '#00A2CF',
      '--devon':          '#00FF88',
      '--devon-dark':     '#00CC6A',
      '--quinn':          '#FF6B6B',
      '--quinn-dark':     '#CC4444',
      '--skin':           '#D4A090',
      '--skin-shadow':    '#B08070',
      '--bubble-bg':      '#2A2A4E',
      '--bubble-border':  '#555555',
      '--panel-bg':       '#0A0A1E',
      '--panel-text':     '#CCCCCC',
      '--accent':         '#FF6B6B',
      '--dialogue-bg':    '#2A2A3E',
      '--dialogue-border':'#555555',
    },
  },

  retro: {
    id: 'retro',
    name: '💚 复古绿屏',
    preview: ['#0A2A0A', '#00FF41', '#008F11', '#33FF33'],
    variables: {
      '--wall':           '#0A2A0A',
      '--floor-light':    '#0D3D0D',
      '--floor-dark':     '#082808',
      '--shadow':         '#041404',
      '--sky':            '#001A00',
      '--window-sky':     '#001A00',
      '--curtain':        '#0D3D0D',
      '--desk-top':       '#1A4A1A',
      '--desk-leg':       '#0D3D0D',
      '--chair':          '#082808',
      '--screen-bg':      '#001A00',
      '--screen-glow':    '#00FF41',
      '--whiteboard':     '#0D3D0D',
      '--whiteboard-text':'#00FF41',
      '--orion':          '#00CC33',
      '--orion-dark':     '#009922',
      '--parker':         '#33FF66',
      '--parker-dark':    '#00CC44',
      '--devon':          '#00FF41',
      '--devon-dark':     '#00CC33',
      '--quinn':          '#66FF66',
      '--quinn-dark':     '#33CC33',
      '--skin':           '#33AA33',
      '--skin-shadow':    '#228822',
      '--bubble-bg':      '#0D3D0D',
      '--bubble-border':  '#00FF41',
      '--panel-bg':       '#001A00',
      '--panel-text':     '#00FF41',
      '--accent':         '#33FF33',
      '--dialogue-bg':    '#0A2A0A',
      '--dialogue-border':'#00FF41',
    },
  },

  cyberpunk: {
    id: 'cyberpunk',
    name: '🌆 赛博朋克',
    preview: ['#0D0221', '#FF00FF', '#00FFFF', '#FFD700'],
    variables: {
      '--wall':           '#0D0221',
      '--floor-light':    '#1A0A3E',
      '--floor-dark':     '#0D0525',
      '--shadow':         '#050110',
      '--sky':            '#1A0040',
      '--window-sky':     '#1A0040',
      '--curtain':        '#1A0A3E',
      '--desk-top':       '#2A1A4E',
      '--desk-leg':       '#1A0A3E',
      '--chair':          '#0D0221',
      '--screen-bg':      '#050110',
      '--screen-glow':    '#00FFFF',
      '--whiteboard':     '#1A0A3E',
      '--whiteboard-text':'#FF00FF',
      '--orion':          '#FF00FF',
      '--orion-dark':     '#CC00CC',
      '--parker':         '#00FFFF',
      '--parker-dark':    '#00CCCC',
      '--devon':          '#39FF14',
      '--devon-dark':     '#2ACC10',
      '--quinn':          '#FF6600',
      '--quinn-dark':     '#CC5200',
      '--skin':           '#FFB8D0',
      '--skin-shadow':    '#CC90A8',
      '--bubble-bg':      '#1A0A3E',
      '--bubble-border':  '#FF00FF',
      '--panel-bg':       '#050110',
      '--panel-text':     '#00FFFF',
      '--accent':         '#FFD700',
      '--dialogue-bg':    '#0D0221',
      '--dialogue-border':'#FF00FF',
    },
  },
};
```

#### 组件设计

**新增组件：**

1. **`src/data/themes.js`** — 主题定义数据
2. **`src/hooks/useTheme.js`** — 主题切换逻辑 + localStorage
3. **`src/components/ThemePicker/ThemePicker.jsx`** — 主题选择器下拉面板
4. **`src/components/ThemePicker/ThemePicker.css`** — 选择器样式

**修改的组件：**

1. **`src/App.jsx`** — 初始化 `useTheme`，渲染 `<ThemePicker />`

#### 文件变更清单

| 文件 | 变更类型 | 具体改动 |
|------|---------|---------|
| `src/data/themes.js` | 新增 | `THEMES` 对象定义 |
| `src/hooks/useTheme.js` | 新增 | `useTheme()` → `{ currentTheme, setTheme, themes }` |
| `src/components/ThemePicker/ThemePicker.jsx` | 新增 | 齿轮图标 + 下拉面板 |
| `src/components/ThemePicker/ThemePicker.css` | 新增 | 样式 |
| `src/App.jsx` | 修改 | 初始化 `useTheme`，渲染 `<ThemePicker />` |
| `src/styles/global.css` | 修改 | `:root` 中所有颜色变量添加 `transition: 0.3s`（给 `*` 添加 `transition: color 0.3s, background 0.3s, border-color 0.3s;`） |

#### useTheme Hook 实现

```javascript
export function useTheme() {
  const [themeId, setThemeId] = useState(() => {
    return localStorage.getItem('pixelOffice_theme') || 'default';
  });

  useEffect(() => {
    const theme = THEMES[themeId];
    if (!theme) return;

    const root = document.documentElement;

    if (themeId === 'default') {
      // 清除所有覆盖
      Object.keys(THEMES.dark.variables).forEach(key => {
        root.style.removeProperty(key);
      });
    } else {
      // 应用覆盖
      Object.entries(theme.variables).forEach(([key, value]) => {
        root.style.setProperty(key, value);
      });
    }

    localStorage.setItem('pixelOffice_theme', themeId);
  }, [themeId]);

  return {
    currentTheme: themeId,
    setTheme: setThemeId,
    themes: Object.values(THEMES),
  };
}
```

#### CSS 规格

```css
/* ThemePicker.css */

/* 齿轮按钮（位于成就图标左侧） */
.theme-toggle {
  position: absolute;
  top: 8px;             /* 2 * 4 */
  right: 48px;          /* 12 * 4（成就图标右边 8px + 宽 32px + 间距 8px） */
  width: 28px;          /* 7 * 4 */
  height: 28px;
  background: var(--panel-bg);
  border: 4px solid #555;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 50;
  font-size: 12px;
  clip-path: polygon(4px 0%, calc(100% - 4px) 0%, 100% 4px, 100% calc(100% - 4px),
                     calc(100% - 4px) 100%, 4px 100%, 0% calc(100% - 4px), 0% 4px);
  transition: transform 0.3s;
}
.theme-toggle:hover {
  transform: rotate(45deg);
}

/* 下拉面板 */
.theme-dropdown {
  position: absolute;
  top: 40px;            /* 10 * 4 */
  right: 48px;
  width: 160px;         /* 40 * 4 */
  background: var(--panel-bg);
  border: 4px solid #555;
  z-index: 55;
  clip-path: polygon(4px 0%, calc(100% - 4px) 0%, 100% 4px, 100% calc(100% - 4px),
                     calc(100% - 4px) 100%, 4px 100%, 0% calc(100% - 4px), 0% 4px);
  animation: dropdown-open 0.2s ease;
}
@keyframes dropdown-open {
  0% { opacity: 0; transform: translateY(-8px); }
  100% { opacity: 1; transform: translateY(0); }
}

/* 主题选项 */
.theme-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  cursor: pointer;
  font-size: 6px;
  color: var(--panel-text);
  font-family: 'Press Start 2P', monospace;
  border-bottom: 2px solid #333;
  transition: background 0.2s;
}
.theme-option:hover {
  background: rgba(255, 255, 255, 0.05);
}
.theme-option.active {
  background: rgba(255, 215, 0, 0.1);
  color: var(--accent);
}
.theme-option:last-child {
  border-bottom: none;
}

/* 预览色块 */
.theme-preview-swatches {
  display: flex;
  gap: 2px;
}
.theme-swatch {
  width: 8px;           /* 2 * 4 */
  height: 8px;
  border: 1px solid #555;
}
```

#### 交互流程

1. 页面加载 → `useTheme` 从 localStorage 读取 `pixelOffice_theme` → 应用 CSS 变量
2. 用户点击齿轮图标 → 展开主题下拉面板
3. 每个选项显示主题名称 + 4 色预览条
4. 点击主题 → `document.documentElement.style.setProperty` 批量设置变量 → 所有颜色 0.3s 过渡
5. 保存到 localStorage
6. 点击面板外 → 关闭下拉面板

#### 边界情况

1. **日夜系统叠加**：`LightingOverlay` 使用 `rgba` 覆盖层，与主题颜色叠加正常
2. **主题切换 + 对话气泡**：`--dialogue-bg` 和 `--dialogue-border` 已在变量中定义，气泡颜色自动跟随
3. **CelebrationParticles**：粒子颜色使用 inline style（角色颜色），通过 CSS 变量（`--orion` 等）自动跟随主题
4. **localStorage 值非法**：fallback 到 `'default'`
5. **颜色过渡性能**：仅 CSS 变量变化，浏览器原生 repaint，不影响 60fps

#### 工作量评估

**M（2-3 天）**
- 主题数据定义：0.5 天
- useTheme hook：0.25 天
- ThemePicker UI：0.5 天
- global.css 过渡设置：0.25 天
- 4 主题视觉微调：1 天
- 测试各主题下所有组件效果：0.5 天

---

<a id="feature-8"></a>
## Feature 8: 🐱 办公室宠物

### 概述

在办公室中添加一只像素猫，具有独立的行为循环（睡觉→走路→坐下→走路→梳洗），使用现有路径系统移动，偶尔跳上桌子打断角色工作。

#### 用户故事

1. **作为访客**，我希望看到一只可爱的像素猫在办公室里随意走动，增加生活气息
2. **作为访客**，我希望点击猫能看到它发出呼噜声和爱心粒子
3. **作为访客**，我希望猫偶尔跳上桌子打扰角色工作，看到角色的反应
4. **作为访客**，我希望每次刷新能看到不同颜色的猫（或者自己选择颜色）

#### 数据结构

```typescript
type CatColor = 'orange' | 'black' | 'calico' | 'gray';
type CatBehavior = 'sleeping' | 'sitting' | 'grooming' | 'walking' | 'desk-jump' | 'purring';

interface CatColorPalette {
  primary: string;
  secondary: string;
  belly: string;
}

interface CatState {
  behavior: CatBehavior;
  x: number;
  y: number;
  facing: 'left' | 'right';
  colorVariant: CatColor;
  isOnDesk: boolean;
  deskOwnerId: string | null;  // 跳上了谁的桌子
}

// 猫颜色变体
const CAT_COLORS: Record<CatColor, CatColorPalette> = {
  orange:  { primary: '#E67E22', secondary: '#D35400', belly: '#FDEBD0' },
  black:   { primary: '#2C3E50', secondary: '#1A252F', belly: '#34495E' },
  calico:  { primary: '#E67E22', secondary: '#FFFFFF', belly: '#FDEBD0' },
  gray:    { primary: '#95A5A6', secondary: '#7F8C8D', belly: '#BDC3C7' },
};

// 行为循环定时（ms）
interface BehaviorTiming {
  sleeping: [15000, 30000];   // 15-30s
  sitting:  [10000, 20000];   // 10-20s
  grooming: [5000, 10000];    // 5-10s
  walking:  number;            // 取决于路径距离
}
```

#### 组件设计

**新增组件：**

1. **`src/components/OfficeCat/OfficeCat.jsx`** — 猫主组件（行为管理 + 渲染）
2. **`src/components/OfficeCat/CatSprite.jsx`** — 像素猫精灵（12x12 像素网格 = 48x48 CSS px）
3. **`src/components/OfficeCat/OfficeCat.css`** — 猫动画样式
4. **`src/hooks/useCatBehavior.js`** — 猫行为循环逻辑

**修改的组件：**

1. **`src/components/Office/Office.jsx`** — 渲染 `<OfficeCat />`
2. **`src/App.jsx`** — 初始化猫状态，处理桌面跳跃事件
3. **`src/data/walkPaths.js`** — 新增猫的路径节点（可选，或直接复用现有节点）

#### 文件变更清单

| 文件 | 变更类型 | 具体改动 |
|------|---------|---------|
| `src/components/OfficeCat/OfficeCat.jsx` | 新增 | 猫主组件 |
| `src/components/OfficeCat/CatSprite.jsx` | 新增 | 像素猫精灵渲染 |
| `src/components/OfficeCat/OfficeCat.css` | 新增 | 猫动画 keyframes |
| `src/hooks/useCatBehavior.js` | 新增 | 行为循环 + 走路动画 |
| `src/components/Office/Office.jsx` | 修改 | 渲染 `<OfficeCat />` |
| `src/App.jsx` | 修改 | 管理猫状态，处理 desk-jump 事件 |

#### CatSprite 像素设计（12x12 网格 = 48x48 CSS px）

```
像素猫精灵结构（坐姿）：

Row 0:  . . . . ▓ ▓ . . ▓ ▓ . .   ← 耳朵（三角形）
Row 1:  . . . ▓ ▓ ▓ ▓ ▓ ▓ ▓ . .   ← 头顶
Row 2:  . . ▓ ● ▓ ▓ ▓ ● ▓ ▓ . .   ← 眼睛（●=黑色）
Row 3:  . . ▓ ▓ ▓ ▽ ▓ ▓ ▓ ▓ . .   ← 鼻子（▽=粉色 #FFB6C1）
Row 4:  . . . ▓ ▓ ▓ ▓ ▓ ▓ . . .   ← 下巴
Row 5:  . . ▓ ▓ ▓ ▓ ▓ ▓ ▓ ▓ . .   ← 身体上部
Row 6:  . ▓ ▓ ▓ ░ ░ ░ ░ ▓ ▓ ▓ .   ← 肚子（░=belly 色）
Row 7:  . ▓ ▓ ▓ ░ ░ ░ ░ ▓ ▓ ▓ .   ← 肚子
Row 8:  . ▓ ▓ ▓ ▓ ▓ ▓ ▓ ▓ ▓ ▓ .   ← 身体下部
Row 9:  . ▓ ▓ . . . . . . ▓ ▓ .   ← 前爪
Row 10: . ▓ ▓ . . . . . . ▓ ▓ .   ← 后爪
Row 11: . . . . . . . . . . . ▓   ← 尾巴尖

▓ = primary 色, ░ = belly 色, ● = #333333, ▽ = #FFB6C1
```

**各姿态精灵变化：**

| 姿态 | 变化 | 动画 |
|------|------|------|
| sitting | 上方描述的默认坐姿 | 尾巴微摆（Row 11 左右 4px） |
| sleeping | 身体卷缩为 8x6 像素块（32x24 CSS px），闭眼（眼睛变为横线） | 微微上下呼吸 2px，1.5s 周期 |
| grooming | 坐姿 + 前爪抬到面部（Row 2-3 处） | 爪子上下 4px，0.5s 周期 |
| walking | 与角色 walking-sprite 类似的腿部交替动画 | 腿部交替 + 尾巴上翘 |
| purring | 坐姿 + 闭眼 + 身体微微振动 | 左右 1px 振动，0.15s 周期 |
| desk-jump | 坐姿（缩放到桌面上） | 跳跃弧线动画 0.4s |

#### CSS 规格

```css
/* OfficeCat.css */

/* 猫容器 */
.office-cat {
  position: absolute;
  width: 48px;          /* 12 * 4 */
  height: 48px;
  cursor: pointer;
  transition: left 0s, top 0s; /* 走路由 JS 控制 */
  /* z-index 动态设置：20 + Math.floor(y / PX) */
}

/* 猫影子 */
.cat-shadow {
  position: absolute;
  bottom: 0;
  left: 8px;            /* 2 * 4 */
  width: 32px;          /* 8 * 4 */
  height: 4px;          /* 1 * 4 */
  background: rgba(0, 0, 0, 0.15);
  clip-path: polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%);
}

/* === 动画 === */

/* 坐姿尾巴摆动 */
@keyframes cat-tail-wag {
  0%, 100% { transform: translateX(0); }
  50%      { transform: translateX(4px); }
}
.cat-sitting .cat-tail {
  animation: cat-tail-wag 2s ease-in-out infinite;
}

/* 睡觉呼吸 */
@keyframes cat-sleep-breathe {
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(-2px); }
}
.cat-sleeping {
  animation: cat-sleep-breathe 1.5s ease-in-out infinite;
}

/* 睡觉 ZZZ 文字 */
.cat-zzz {
  position: absolute;
  top: -12px;
  right: -8px;
  font-size: 6px;
  color: var(--panel-text);
  font-family: 'Press Start 2P', monospace;
  animation: zzz-float 2s ease-in-out infinite;
}
@keyframes zzz-float {
  0%, 100% { transform: translateY(0); opacity: 0.5; }
  50%      { transform: translateY(-4px); opacity: 1; }
}

/* 梳洗爪子动画 */
@keyframes cat-groom {
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(-4px); }
}
.cat-grooming .cat-paw-left {
  animation: cat-groom 0.5s ease-in-out infinite;
}

/* 走路腿部交替 */
@keyframes cat-walk-legs {
  0%, 100% { transform: translateY(0); }
  25%      { transform: translateY(-2px); }
  75%      { transform: translateY(2px); }
}
.cat-walking .cat-leg-left {
  animation: cat-walk-legs 0.3s linear infinite;
}
.cat-walking .cat-leg-right {
  animation: cat-walk-legs 0.3s linear infinite 0.15s;
}

/* 呼噜振动 */
@keyframes cat-purr {
  0%, 100% { transform: translateX(0); }
  50%      { transform: translateX(1px); }
}
.cat-purring {
  animation: cat-purr 0.15s linear infinite;
}

/* 跳桌动画 */
@keyframes cat-jump {
  0%   { transform: translateY(0); }
  40%  { transform: translateY(-40px); }  /* 跳跃高度 40px */
  60%  { transform: translateY(-40px); }
  100% { transform: translateY(-32px); }  /* 着陆在桌面上（约 -32px） */
}
.cat-desk-jump {
  animation: cat-jump 0.4s ease-out forwards;
}

/* 爱心粒子（点击猫时） */
.cat-heart {
  position: absolute;
  top: -8px;
  left: 50%;
  font-size: 10px;
  animation: heart-float 1s ease-out forwards;
  pointer-events: none;
}
@keyframes heart-float {
  0%   { transform: translateY(0) scale(0.5); opacity: 1; }
  100% { transform: translateY(-20px) scale(1.2); opacity: 0; }
}
```

#### useCatBehavior Hook 接口

```javascript
export function useCatBehavior({ charRefs }) {
  return {
    catState,              // CatState
    handleCatClick,        // () => void — 触发呼噜 + 爱心
    deskJumpEvent,         // { charId, active } | null
  };
}
```

#### 行为循环逻辑

```javascript
// 行为状态机循环
const BEHAVIOR_SEQUENCE = ['sleeping', 'walking', 'sitting', 'walking', 'grooming'];

function useCatBehavior({ charRefs }) {
  // 初始位置：咖啡机附近 (240, 220)
  const [catState, setCatState] = useState({
    behavior: 'sleeping',
    x: 240,
    y: 220,
    facing: 'right',
    colorVariant: RANDOM_COLOR, // 页面加载时随机选择
    isOnDesk: false,
    deskOwnerId: null,
  });

  // 行为循环计时器
  useEffect(() => {
    let seqIndex = 0;
    const nextBehavior = () => {
      const behavior = BEHAVIOR_SEQUENCE[seqIndex % BEHAVIOR_SEQUENCE.length];
      seqIndex++;

      if (behavior === 'walking') {
        // 随机选择目标节点
        const targets = Object.keys(PATH_NODES);
        const target = targets[Math.floor(Math.random() * targets.length)];
        walkTo(target, () => {
          // 走到后检查是否触发 desk-jump（5% 概率，仅当附近有桌子时）
          if (isNearDesk(catState) && Math.random() < 0.05) {
            triggerDeskJump();
          } else {
            nextBehavior();
          }
        });
      } else {
        setCatState(prev => ({ ...prev, behavior }));
        const [min, max] = BEHAVIOR_TIMING[behavior];
        const dur = min + Math.random() * (max - min);
        setTimeout(nextBehavior, dur);
      }
    };

    // 初始 sleeping 15-30s
    const initialWait = 15000 + Math.random() * 15000;
    const timer = setTimeout(nextBehavior, initialWait);
    return () => clearTimeout(timer);
  }, []);
}
```

#### 桌面跳跃事件

```javascript
function isNearDesk(catState) {
  // 检查猫的位置是否在某个角色桌子附近（±40px）
  for (const c of CHARACTERS) {
    const dx = Math.abs(catState.x - c.position.x);
    const dy = Math.abs(catState.y - c.position.y);
    if (dx < 40 && dy < 40) return c.id;
  }
  return null;
}

function triggerDeskJump() {
  const nearCharId = isNearDesk(catState);
  if (!nearCharId) return;

  setCatState(prev => ({
    ...prev,
    behavior: 'desk-jump',
    isOnDesk: true,
    deskOwnerId: nearCharId,
  }));

  // 角色反应
  const charRef = charRefs.current[nearCharId]?.current;
  if (charRef?.setTemporaryOverride) {
    charRef.setTemporaryOverride('idle', 5000); // 停下工作
  }

  // 5 秒后猫跳下来
  setTimeout(() => {
    setCatState(prev => ({
      ...prev,
      behavior: 'sitting',
      isOnDesk: false,
      deskOwnerId: null,
      y: prev.y + 32, // 回到地面
    }));
  }, 5000);
}
```

#### 桌面跳跃对话

在 `dialogues.js` 中新增（与 Feature 1 配合）：

```javascript
{
  id: 'd_cat_01',
  trigger: { speaker: '*', speakerState: 'idle', target: '*', targetState: '*',
             taskContext: { /* 无特殊条件，由 App 直接触发 */ } },
  lines: [
    { from: '$speaker', text: '猫你下来！我要工作！' },
  ],
},
```

**实现方式**：desk-jump 事件发生时，直接在 App.jsx 中调用 `charRef.setTemporaryOverride('idle', 5000)`，并手动触发一条对话。

#### 交互流程

1. 页面加载 → 随机选择猫颜色 → 初始位置咖啡机旁 → `sleeping` 状态
2. 15-30 秒后 → 进入行为循环：sleep → walk → sit → walk → groom → repeat
3. 猫走路使用 `findPath` + `requestAnimationFrame`（速度 = 1.0 px/frame，比角色略慢）
4. 到达目的地 → 5% 概率触发 desk-jump（如果在桌子附近）
5. desk-jump → 猫跳上桌（0.4s 弧线动画）→ 角色停下反应 → 5s 后猫跳下
6. 用户点击猫 → `purring` 状态 2s → 爱心粒子飘出 → 恢复之前状态
7. z-index = `20 + Math.floor(y / PX)`（与角色相同规则，确保正确的前后遮挡）

#### 边界情况

1. **猫和角色同时走路**：猫不受 `MAX_WALKERS` 限制，独立于角色走路系统
2. **猫在 desk-jump 时角色也在走路**：跳过 desk-jump 触发
3. **猫的走路路径**：复用现有 `PATH_NODES` 和 `findPath`，猫可以去任何节点
4. **点击猫时猫在走路**：暂停走路 → purring 2s → 恢复走路
5. **页面不可见时**：`requestAnimationFrame` 暂停，回来后猫位置保持离开时状态
6. **走路速度**：1.0 px/frame（比角色 1.5 慢，体现猫的悠闲）
7. **猫和角色碰撞**：不做碰撞检测，允许重叠（像素游戏常见行为）

#### 工作量评估

**L（5-7 天）**
- CatSprite 像素绘制（4 姿态 × 4 色）：1.5 天
- useCatBehavior 行为状态机：1 天
- 走路动画（复用 pathfinding）：0.5 天
- desk-jump 事件 + 角色反应：1 天
- 点击交互（purring + 爱心）：0.5 天
- CSS 动画调试：0.5 天
- 全流程集成测试：1 天

---

<a id="priority"></a>
## 实施优先级排序

### 推荐实施顺序

| 顺序 | Feature | 理由 |
|------|---------|------|
| **1** | F1: 💬 对话系统增强 | **基础增强，无依赖**。纯数据新增 + 小量逻辑改动，风险最低，立即可见效果。后续多个 Feature 依赖对话系统（Sprint/成就/宠物） |
| **2** | F7: 🎨 主题切换 | **纯 CSS 变量切换，不影响其他功能**。早期实施可确保后续 Feature 的 UI 组件颜色都走 CSS 变量通道 |
| **3** | F3: 📊 迷你看板 | **小改动，高可见度**。仅修改 Whiteboard 组件，利用现有 tasks 数据，1 天完成 |
| **4** | F4: 🌧️ 窗外天气 | **独立功能，不影响核心系统**。API 集成 + CSS 粒子动画，可并行开发 |
| **5** | F2: 🎵 音频系统 | **需要 Web Audio API 调试**。独立但耗调试时间，建议在核心功能稳定后添加 |
| **6** | F5: 🏆 成就系统 | **依赖 F1 完成后**才能追踪对话触发数。需要在全部现有事件处理器中埋点 |
| **7** | F6: 📅 Sprint 模拟 | **最复杂，影响面最大**。需要改造 useStatusCycle、覆盖角色 timeline、整合对话。依赖 F1（阶段专属对话） |
| **8** | F8: 🐱 办公室宠物 | **独立但工作量大**。像素精灵绘制 + 行为状态机 + desk-jump 交互。放最后是因为不影响核心体验，属于锦上添花 |

### 并行开发建议

```
Week 1: F1（对话增强）+ F7（主题切换）← 两人并行
Week 2: F3（迷你看板）+ F4（窗外天气）← 两人并行
Week 3: F2（音频系统）+ F5（成就系统）← 两人并行
Week 4-5: F6（Sprint 模拟）← 核心开发者
Week 5-6: F8（办公室宠物）← 可独立分配
```

---

<a id="dependencies"></a>
## 跨功能依赖分析

### 依赖图

```
F1 对话增强 ──────────┬──→ F6 Sprint（阶段专属对话池）
                      ├──→ F5 成就（对话触发计数）
                      └──→ F8 宠物（desk-jump 对话）

F2 音频系统 ──────────┬──→ F5 成就（解锁音效 'achievement'）
                      └──→ F8 宠物（呼噜音效）

F3 迷你看板 ──────────→ F6 Sprint（阶段改变任务列流转）

F4 窗外天气 ──────────→（无下游依赖）

F5 成就系统 ──────────→（追踪所有其他 Feature 的交互）
                         需要: F1 对话计数, F2 音效播放,
                               F6 Sprint 完成计数（可选）,
                               F8 宠物交互计数（可选）

F6 Sprint 模拟 ──────→（修改核心 useStatusCycle）
                         需要: F1 对话增强（阶段对话）
                         影响: F3 看板（阶段任务流转）

F7 主题切换 ──────────→（影响所有可视组件颜色）
                         建议: 在 F2/F4/F5/F8 之前完成，
                               确保新组件使用 CSS 变量而非硬编码颜色

F8 办公室宠物 ────────→ F1 对话（desk-jump 对话）
                         F2 音效（可选：喵叫声、呼噜声）
                         F5 成就（可选：猫交互成就）
```

### 共享资源冲突

| 资源 | 涉及 Feature | 冲突风险 | 解决方案 |
|------|-------------|---------|---------|
| `useStatusCycle` | F6 | 高 | `setTimeline` 新方法不影响现有 `setTemporaryOverride` |
| `App.jsx` | 全部 | 高 | 按顺序合并，每个 Feature 的改动独立标注 |
| `dialogues.js` | F1, F6, F8 | 中 | F1 先完成基础扩展，F6/F8 在其基础上追加 |
| `walkPaths.js` | F8 | 低 | 猫直接复用现有节点，不新增节点 |
| `global.css` | F7 | 中 | F7 仅添加 `transition` 属性，不改变默认值 |
| `Office.jsx` | F2, F3, F4, F8 | 中 | 每个 Feature 添加一个子组件，props 从 App 传入 |
| `localStorage` | F2, F5, F7 | 低 | 各用不同键名，无冲突 |

### 关键整合点

1. **F1 + F6**：Sprint 阶段变化时，对话系统的 `timeOfDay` 和新增的 `sprintPhase` 条件应能共存。建议在 F1 的 trigger 结构中预留 `sprintPhase?: SprintPhase` 字段
2. **F5 + 全部**：成就系统需要在所有交互事件中埋 `track()` 调用。建议最后集成成就 track 逻辑
3. **F7 + 所有新 UI**：新增的 PixelRadio、AchievementPanel、SprintBar、CatSprite 都必须使用 CSS 变量定义颜色，不能硬编码 hex

---

<a id="estimation"></a>
## 总工作量估算

| # | Feature | 规模 | 预估天数 | 依赖 | 风险 |
|---|---------|------|---------|------|------|
| F1 | 💬 对话系统增强 | S | 1-2 天 | 无 | 低 |
| F2 | 🎵 音频系统 | M | 2-3 天 | 无 | 中（Web Audio 兼容性） |
| F3 | 📊 迷你看板 | S | 1 天 | 无 | 低 |
| F4 | 🌧️ 窗外天气 | M | 2 天 | 无 | 低 |
| F5 | 🏆 成就系统 | M | 3 天 | F1 | 低 |
| F6 | 📅 Sprint 模拟 | L | 5-7 天 | F1 | 高（改造核心系统） |
| F7 | 🎨 主题切换 | M | 2-3 天 | 无 | 低 |
| F8 | 🐱 办公室宠物 | L | 5-7 天 | 无 | 中（精灵绘制 + 行为调试） |

### 汇总

| 指标 | 数值 |
|------|------|
| **总 Feature 数** | 8 |
| **新增文件数** | ~20 |
| **修改文件数** | ~10 |
| **总预估工作量** | 21-30 人天 |
| **单人全栈预估** | 4-6 周 |
| **双人并行预估** | 3-4 周 |
| **新增代码行估算** | ~3000-4000 行 |
| **新增 CSS 行估算** | ~800-1000 行 |
| **新增对话数据行** | ~300 行 |

---

*本规格说明书由 PM Agent 精心编写。每个像素、每个毫秒、每个交互都经过深思熟虑。*
*开发者可直接根据本文档实现，无需额外询问。*

🎮 **让像素办公室更有灵魂！** ✨