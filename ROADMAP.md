# Pixel Office — 功能拓展路线图

> 版本 v1.0 · PM Agent · 2026-03-15
>
> 依据 PRD v1.0 / DESIGN v1.0 / QA 验收报告 R1 & R2

---

## 一、已实现功能总结（v1.1 — 当前版本）

两轮 QA 验收完成，11/11 Bug 全部修复，项目已达到发布标准。

### 1.1 P0 核心功能 ✅

| ID | 功能 | 交付情况 |
|----|------|----------|
| F-01 | 像素办公室场景 | 640×480 画布；Wall / Floor / Windows / Door + 咖啡机 / 白板 / 公告栏 / 盆栽 / 垃圾桶 / 快递箱共 9 类家具，全部对齐 4px 网格 |
| F-02 | 4 个 AI 角色 | Orion 🟣 Orchestrator · Parker 🔵 PM · Devon 🟢 Dev · Quinn 🟠 QA；各自独立精灵、专属配件（双屏 / 放大镜 / 地球仪 / 眼镜等） |
| F-03 | 状态气泡 | 10 种状态（coding / reviewing / thinking / idle / testing / debugging / planning / meeting / delegating / found-bug）对应图标与色值；clip-path 像素气泡 + 8px Press Start 2P 字体 + 2s 浮动动画 |
| F-04 | 角色信息面板 | 点击弹出 240×180 深蓝面板，含角色名 / 职责 / 当前任务 / 心情 / 效率；支持 ESC / 外部点击 / ✕ 三种关闭方式 |
| F-05 | 基础动画 | idle 呼吸 ±4px 2s；打字手部 step-end 0.5s；thinking 平移 4px 步进 |

### 1.2 P1 增强功能 ✅

| ID | 功能 | 交付情况 |
|----|------|----------|
| F-06 | 状态自动轮转 | `useStatusCycle` Hook：每角色独立 timeline 循环（5-15s 周期）；`setTemporaryOverride` 支持彩蛋临时覆盖 |
| F-07 | 环境动画 | plantSway 3s / screenFlicker 0.8s / coffeeSteam 6 帧 2s / windowLight 5s |
| F-08 | 状态切换过渡 | bubblePop 弹入 200ms + bubbleFadeOut 淡出 300ms |
| F-09 | Hover 交互 | brightness(1.1) + drop-shadow 高亮 + cursor:pointer |
| F-16 | 像素风实时挂钟 | 布谷鸟钟造型 28×40px；秒 / 分 / 时针实时旋转；钟摆 ±4px ease-in-out；整点布谷鸟弹出彩蛋 |

### 1.3 彩蛋系统（5/7 完成）

| # | 触发 | 效果 | 状态 |
|---|------|------|------|
| 🥚1 | 点击咖啡机 | 疯狂冒烟 4s + Devon override → "need coffee" | ✅ |
| 🥚2 | 点击白板 | WhiteboardOverlay fixed 全屏展示 TODO | ✅ |
| 🥚3 | 点击橡皮鸭 | 弹跳 2s + Devon → "rubber ducking" + "🦆 嘎？" | ✅ |
| 🥚4 | 点击 Quinn 旗帜 | 旗变红 + Quinn → "found-bug" | ✅ |
| 🥚5 | 快速点击 Orion ×5 | → "please stop poking me" | ✅ |
| 🥚6 | 30s 无操作 | 应触发传染性哈欠 | ⚠️ 简化版（单人 idle），传染逻辑未完成 |
| 🥚7 | 整点 | 布谷鸟弹出 + Parker → idle（抬头看钟） | ✅ |

### 1.4 遗留问题

| 编号 | 级别 | 描述 |
|------|------|------|
| N-1 | Minor | `@keyframes bugShake` 使用 ±2px 步进，未对齐 4px 网格 |
| N-2 | Minor | Floor 组件 20 行 tile 超出 480px 画布，依赖 overflow:hidden 裁切 |

### 1.5 项目规模

| 指标 | 数值 |
|------|------|
| 源文件 | 33 个（.jsx / .js / .css） |
| 总代码行 | 2,633 行 |
| 组件目录 | 7 个（Office / Character / Clock / Furniture / InfoPanel / StatusBubble / WhiteboardOverlay） |
| 自定义 Hooks | 2 个（useStatusCycle / useEasterEggs） |
| 运行时依赖 | 仅 react + react-dom |
| 技术栈 | React 18 + Vite + CSS Animations + requestAnimationFrame |
| 媒体查询 | 仅 1 条（≥1400px 大屏 scale(2)）；无小屏适配、无 Audio、无 WebSocket |

---

## 二、PRD 中尚未实现功能 — 优先级与实现建议

以下 5 项功能定义在 PRD P1（可选）/ P2（锦上添花），当前均未实现。按 **用户感知价值 × 可行性 ÷ 实现成本** 排序。

| 排名 | ID | 功能 | 价值 | 工作量 | 建议版本 |
|------|----|------|------|--------|----------|
| 🥇 | F-10 | 8-bit 音效 | ⭐⭐⭐⭐ | **S** 2-3d | v1.2 |
| 🥈 | F-13 | 响应式布局 | ⭐⭐⭐⭐ | **M** 3-5d | v1.3 |
| 🥉 | F-12 | 日夜光照循环 | ⭐⭐⭐⭐ | **M** 3-4d | v1.3 |
| 4 | F-14 | 角色行走动画 | ⭐⭐⭐⭐⭐ | **L** 5-7d | v2.0 |
| 5 | F-15 | WebSocket 实时接入 | ⭐⭐⭐⭐⭐ | **L** 6-10d | v2.0 |

---

### 🥇 F-10 — 8-bit 交互音效

> 排首位理由：投入产出比最高。2-3 天即可让整个场景从"看"升级为"看+听"。

**新增文件**：

```
src/audio/
  SoundManager.js            ← 单例；AudioContext + AudioBuffer 预加载
  sounds/
    click.wav                ← UI 点击 (~3KB)
    bubble-pop.wav           ← 气泡弹出
    panel-open.wav           ← 面板展开
    state-change.wav         ← 状态切换
    easter-egg.wav           ← 彩蛋通用
    cuckoo.wav               ← 整点布谷鸟
    typing-loop.wav          ← 打字循环
src/components/SoundToggle/
  SoundToggle.jsx            ← 右下角像素喇叭 🔊/🔇
  SoundToggle.css
```

**要点**：
- 素材用 [jsfxr](https://sfxr.me/) 在线合成 → 零成本零版权
- 默认**静音**（符合浏览器 autoplay 策略），点击喇叭后启用
- 三档音量（0% / 50% / 100%），`localStorage` 持久化
- 接入方式：在 App.jsx 现有回调（`handleCharClick` / `handleCoffeeClick` 等）中加一行 `SoundManager.play('click')` → **零架构改动**

---

### 🥈 F-13 — 响应式布局

> 当前仅 1 条 `@media (min-width:1400px)` 大屏规则；手机打开 640px 画布无法正常浏览。

**策略 — 渐进式缩放 + 底部抽屉**：

```css
/* ≥1400px — 已有 scale(2) */

/* 平板 768-1399px */
@media (max-width: 1399px) and (min-width: 768px) {
  .office-scene { transform: scale(1); }       /* 原始尺寸 */
}

/* 大手机 480-767px */
@media (max-width: 767px) {
  .office-scene { transform: scale(0.7); }
  .info-panel {                                 /* 改为底部抽屉 */
    position: fixed; bottom: 0; left: 0; width: 100%;
  }
}

/* 小手机 <480px */
@media (max-width: 479px) {
  .office-scene { transform: scale(0.5); }
  /* 允许横向滚动 + pinch-to-zoom */
}
```

**额外适配**：
- 气泡在 ≤767px 下 `scale(1.4)` 补偿缩放导致的文字过小
- touch 事件：tap = 点击弹面板，long-press = hover 高亮
- `<meta name="viewport" content="width=device-width, initial-scale=1">` 确认已设置

---

### 🥉 F-12 — 日夜光照循环

> 与已有的实时挂钟（F-16）形成"时间感知"组合拳。

**方案**：

```javascript
// src/hooks/useDayNightCycle.js
function getPhase(hour) {
  if (hour >= 6  && hour < 9)  return 'dawn';    // 暖黄滤镜
  if (hour >= 9  && hour < 17) return 'day';     // 无滤镜
  if (hour >= 17 && hour < 20) return 'sunset';  // 暖橙滤镜
  return 'night';                                  // 深蓝滤镜
}
```

**实现**：
- Office 最顶层加 `<div class="lighting-overlay" />` — `pointer-events:none`，通过 CSS 变量切换 `background` 半透明色调
- 夜间：窗户变深蓝 + 2-3 颗 4px 星星闪烁；电脑屏幕 `box-shadow` 发光增强
- 阶段之间 `transition: background 300s` 平滑 5 分钟渐变
- 左上角手动切换按钮（☀️ / 🌅 / 🌙 / 自动），`localStorage` 记忆

---

### F-14 — 角色行走动画

> 视觉冲击最强——角色"活了"。但精灵量大，排入 v2.0。

**方案**：

```
行走状态机：
  sitting → stand_up(2帧) → walking(4方向×4帧) → arrive → interact(2s) → return → sit_down

预定义路径（固定布局，不需 A*）：
  orion_to_coffee:  [6,22] → [6,38] → [44,38] → [44,48]
  devon_to_coffee:  [6,62] → [6,48] → [44,48]
  parker_to_board:  [86,22] → [40,22] → [10,22]
```

**精灵需求**：每角色 4 方向 × 4 帧 + 2 帧起身 = 18 帧新增。

**触发**：`idle` 状态时 15% 概率。速度 4px/帧 @8fps = 32px/s。z-index 随 y 坐标动态调整。

---

### F-15 — WebSocket 实时数据接入

> 把项目从"展示"变成"平台"。依赖外部系统，工作量最大，排入 v2.0。

**分三期**：

| 期 | 内容 | 工作量 |
|----|------|--------|
| Phase 1 | 协议定义 + `WebSocketClient.js` + `MockServer.js` + `LiveDataContext` | 3-4d |
| Phase 2 | `useStatusCycle` 数据源替换为 Context（保留 fallback） | 1-2d |
| Phase 3 | 对接真实 Agent（OpenClaw / LangGraph / CrewAI 等） | 2-4d |

**消息格式**：

```jsonc
{
  "type": "agent.status",
  "agentId": "devon",
  "status": "coding",           // 映射 STATUS_ICONS 枚举
  "task": "实现 WebSocket 模块",
  "mood": "🔥 专注",
  "efficiency": 95
}
```

**关键设计**：WS 断开 → 3s 内自动回退本地轮转，用户无感知；右下角像素灯（🟢 在线 / 🟡 重连 / 🔴 离线）。

---

## 三、全新创意功能方向

以下 5 个方向超出原始 PRD 范围，围绕核心愿景 **"让 AI 协作变得可见、有趣、有灵魂"** 展开。

---

### 🎵 创意 1 — 8-bit 背景音乐与氛围音层

> 与 F-10（交互音效）互补：F-10 管"按了会响"，本功能管"一直在响的世界"。

**描述**：一首 90-120 秒循环的 lo-fi chiptune 背景曲，叠加 3-4 层随机环境音（远处键盘声、偶尔的咖啡机蒸汽声、窗外鸟鸣），营造"我真的坐在这间办公室里"的沉浸感。

**实现要点**：
- BGM 素材用 [Beepbox](https://www.beepbox.co/) 或 AI 生成（OGG <400KB）
- 环境音效层独立于 BGM，随机间隔 8-15s 播放，音量 = BGM × 0.3
- 右下角迷你像素卡带播放器：▶ ⏸ + BGM 音量条 + 🔔 环境音开关
- 复用 F-10 的 `SoundManager` / `AudioContext` 架构，新增 `GainNode` 分通道
- 与 F-12 联动：夜间自动切换为更舒缓的变奏版本

**工作量**：**S** — 3-4 天（复用 F-10 基础设施 + 素材制作）

---

### 💬 创意 2 — 角色间实时 AI 对话气泡

> 办公室不是 4 个人各忙各的——他们会聊天。

**描述**：当两个角色状态产生关联时（Orion `delegating` ↔ Devon `coding`），角色之间浮现像素漫画风对话气泡。A 先说 → 2s 后 B 回应 → 4s 后淡出。打字机效果逐字显示。

**两级方案**：

| 级别 | 数据源 | 示例 |
|------|--------|------|
| **基础版** | `dialogues.js` 预设 40+ 条脚本，按状态对匹配 | Orion→Devon:"下午能 ship 吗？"  Devon:"再来两杯咖啡 ☕" |
| **进阶版** | 接入 LLM（Claude Haiku / GPT-4o-mini），限流 ≤1 次/30s | 根据角色性格 + 当前任务动态生成 |

**实现要点**：
- 对话气泡 ≠ 状态气泡：矩形带侧向尖角，位于角色旁侧，不遮挡状态气泡
- 触发频率 30-60s 一组对话，可在设置中关闭
- 新增 `src/data/dialogues.js` + `src/components/DialogueBubble/`

**工作量**：**M** — 基础版 3-4 天 / 进阶版 +3 天

---

### 📋 创意 3 — 像素风任务看板（白板升级）

> 白板不再是静态 TODO——它是活的任务流。

**描述**：点击白板展开 480×320 像素看板 overlay，三栏布局（📥 待办 → 🔨 进行中 → ✅ 已完成）。任务卡片带角色色标头像，跟随角色状态自动滑动列间（Devon 进入 `coding` → "实现精灵动画"从待办滑到进行中）。底部像素进度条 `████████░░░░ 67%`。

**实现要点**：

```javascript
// src/data/tasks.js
const TASKS = [
  { id: 'T-01', title: '搭建脚手架',   assignee: 'devon', column: 'done' },
  { id: 'T-02', title: '精灵动画组件', assignee: 'devon', column: 'in_progress',
    triggerState: 'coding' },   // Devon coding 时自动移入
  { id: 'T-03', title: '回归测试',     assignee: 'quinn', column: 'todo',
    triggerState: 'testing' },
];
```

- 卡片移列时播放 4px 步进滑动动画
- 与 F-15 联动后可反映真实 Agent 任务流

**工作量**：**M** — 4-5 天

---

### 📝 创意 4 — 访客互动留言墙（公告栏升级）

> 每位访客都能在公告栏留下一张像素便签。

**描述**：点击公告栏弹出留言界面。用户选择昵称（≤6 字）、便签颜色（黄 / 粉 / 蓝 / 绿），写一条留言（≤30 字）。提交后便签以微随机旋转"贴"上公告栏，最多展示 6 张；超出后旧便签"掉落"淡出。

**实现要点**：
- 新增 `src/components/GuestBoard/`（overlay + 输入表单 + 便签渲染）
- 每张便签 40×32px，Press Start 2P 6px 字体
- **存储两级**：
  - 单机版：`localStorage`，本机可见，≤20 条
  - 联网版（进阶）：Firebase Realtime DB / Supabase，多用户实时共享
- 防滥用：同设备 5 分钟限 1 条

**工作量**：**M** — 本地版 4-5 天 / 联网版 +2 天升至 **L**

---

### 🎨 创意 5 — 角色自定义换装系统

> 双击角色打开像素衣柜——你的办公室，你来装扮。

**描述**：双击角色进入换装模式：侧边滑出像素衣柜面板（240×320），左列实时预览，右列按类目浏览可选装扮。部分稀有套装通过全彩蛋收集解锁。

**可选装扮**：

| 类目 | 选项数 | 示例 |
|------|--------|------|
| 上衣 | 4-5 | 默认工装 / 卫衣 / 西装 / 夏威夷衬衫 / 节日毛衣 🎄 |
| 帽子 | 3-4 | 无 / 棒球帽 / 圣诞帽 🎅 / 猫耳 |
| 配饰 | 3-4 | 默认 / 墨镜 🕶 / 蝴蝶结 / 面具 |
| 表情 | 3 | 默认 / 开心 / 困倦 |

**实现要点**：
- `CharacterSprite.jsx` 重构为**分层渲染**：身体层 → 服装层 → 配饰层，各层独立 `<div>` 叠加
- 配置存 `localStorage`，下次打开保留换装
- 🏆 彩蛋联动：集齐 7/7 彩蛋解锁"传奇套装"（赛博朋克 / 中世纪铠甲）

**工作量**：**L** — 6-8 天（含像素精灵资源制作）

---

### 创意功能对比

| # | 功能 | 工作量 | 风险 | 依赖 | 建议版本 |
|---|------|--------|------|------|----------|
| 🎵 | 背景音乐 + 氛围音 | **S** | 低 | 复用 F-10 | v1.2 |
| 💬 | AI 对话气泡 | **M** | 中（LLM 版有 API 成本） | 读取状态 | v1.3 |
| 📋 | 任务看板 | **M** | 低 | 读取状态 | v1.3 |
| 📝 | 访客留言墙 | **M** | 低（联网版中） | 独立组件 | v2.0 |
| 🎨 | 角色换装 | **L** | 中（精灵重构） | 改 CharacterSprite | v2.0 |

---

## 四、迭代计划

```
 v1.1 当前        v1.2                v1.3                 v2.0
 ──────── → ───────────── → ────────────────── → ──────────────────
 已发布 ✅    感官补全 🔊       场景进化 🌗            平台跃迁 🚀
               ~2 周              ~3 周                 ~5-6 周
```

---

### v1.2 — 感官补全（~2 周）

> 目标：让办公室"有声音"。

| # | 功能 | 来源 | 工作量 |
|---|------|------|--------|
| 1 | 8-bit 交互音效系统 | F-10 | 2-3d |
| 2 | lo-fi 背景音乐 + 氛围音 | 创意 1 | 3-4d |
| 3 | 传染性哈欠彩蛋补全 + 发现计数器 🥚 | 彩蛋补全 | 1-2d |
| 4 | 遗留修复（bugShake ±4px / Floor 裁切优化） | N-1, N-2 | 0.5d |

**验收标准**：
- 点击 🔊 图标后，交互音效 + BGM + 环境音完整播放
- 7/7 彩蛋全部可触发，右下角计数器正确显示进度
- Lighthouse Performance ≥ 90

---

### v1.3 — 场景进化（~3 周）

> 目标：办公室感知时间、适配设备、产生故事。

| # | 功能 | 来源 | 工作量 |
|---|------|------|--------|
| 1 | 响应式布局 | F-13 | 3-5d |
| 2 | 日夜光照循环 | F-12 | 3-4d |
| 3 | 角色间对话气泡（基础版） | 创意 2 | 3-4d |
| 4 | 像素任务看板 | 创意 3 | 4-5d |

**验收标准**：
- iPhone SE（375px）场景完整可见，InfoPanel 底部抽屉正常弹出
- 22:00 打开页面看到夜间光照 + 窗外星星
- 每 30-60s 至少出现一组角色对话
- 看板中卡片随角色状态变化自动移列

---

### v2.0 — 平台跃迁（~5-6 周）

> 目标：从展示型动画升级为可对接真实 AI 系统的可视化平台。

| # | 功能 | 来源 | 工作量 |
|---|------|------|--------|
| 1 | 角色行走动画 | F-14 | 5-7d |
| 2 | WebSocket 实时数据接入 | F-15 | 6-10d |
| 3 | 访客互动留言墙 | 创意 4 | 4-5d |
| 4 | 角色自定义换装 | 创意 5 | 6-8d |
| 5 | AI 对话进阶（LLM 接入） | 创意 2+ | 3d |

**验收标准**：
- 角色能离开工位走到咖啡机再返回座位
- Mock WS 启动后角色状态实时跟随；断开后 3s 内回退本地轮转
- 访客提交留言后便签出现在公告栏
- 双击角色打开衣柜面板，换装实时预览

---

### 远期探索（v2.x+）

| 方向 | 描述 |
|------|------|
| 🌐 多人实时在线 | WebSocket 广播，多访客同屏可见 |
| 🏢 多房间扩展 | 会议室 / 休息室 / 服务器机房 |
| 🤖 Agent 框架原生对接 | OpenClaw · LangGraph · CrewAI 一键接入 |
| 🎮 像素小游戏 | 角色午休时可玩打砖块 / 贪吃蛇 |
| 📱 PWA + 推送 | 离线可用 + "Devon 发现了一个 Bug！" 推送 |
| 🌍 多语言 (i18n) | 中 / 英 / 日切换，文案抽取到 locale 文件 |

---

*每一个新像素，都是向愿景再近一步。* 🚀
