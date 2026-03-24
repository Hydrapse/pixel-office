/**
 * Dialogue library for character interactions.
 *
 * trigger:
 *   speaker / speakerState — who initiates (* = any character)
 *   target / targetState   — who responds (* = any state)
 *   '$speaker' / '$target' in lines.from will be replaced at runtime
 *
 * lines[]: sequential dialogue lines
 *   from: character id (or $speaker/$target)
 *   text: dialogue content
 */
export const DIALOGUES = [
  // ===== Orion (delegating) → Devon/Quinn/Parker =====
  {
    id: 'd01',
    trigger: { speaker: 'orion', speakerState: 'delegating', target: 'devon', targetState: 'coding' },
    lines: [
      { from: 'orion', text: '这个模块下午能 ship 吗？' },
      { from: 'devon', text: '再给我两杯咖啡的时间 ☕' },
    ],
  },
  {
    id: 'd02',
    trigger: { speaker: 'orion', speakerState: 'delegating', target: 'quinn', targetState: 'testing' },
    lines: [
      { from: 'orion', text: '回归测试跑完了吗？' },
      { from: 'quinn', text: '还在跑…目前 3 个红灯 🚨' },
    ],
  },
  {
    id: 'd03',
    trigger: { speaker: 'orion', speakerState: 'delegating', target: 'parker', targetState: 'planning' },
    lines: [
      { from: 'orion', text: 'Sprint 3 的范围定了吗？' },
      { from: 'parker', text: '正在跟客户确认优先级 📋' },
    ],
  },

  // ===== Devon ↔ Quinn (classic conflict) =====
  {
    id: 'd04',
    trigger: { speaker: 'quinn', speakerState: 'found-bug', target: 'devon', targetState: '*' },
    lines: [
      { from: 'quinn', text: '又找到一个 bug 🐛' },
      { from: 'devon', text: '那是 feature，不是 bug' },
      { from: 'quinn', text: '…我写进报告了' },
    ],
  },
  {
    id: 'd05',
    trigger: { speaker: 'devon', speakerState: 'debugging', target: 'quinn', targetState: '*' },
    lines: [
      { from: 'devon', text: '这个 bug 谁报的？' },
      { from: 'quinn', text: '我 😊 附了复现步骤' },
    ],
  },
  {
    id: 'd06',
    trigger: { speaker: 'devon', speakerState: 'coding', target: 'quinn', targetState: 'testing' },
    lines: [
      { from: 'devon', text: '别测了 我还没写完…' },
      { from: 'quinn', text: '没关系 我先测旧版本' },
    ],
  },

  // ===== Parker coordination =====
  {
    id: 'd07',
    trigger: { speaker: 'parker', speakerState: 'meeting', target: 'orion', targetState: '*' },
    lines: [
      { from: 'parker', text: '下午的需求评审准备好了' },
      { from: 'orion', text: '好的，把文档发群里' },
    ],
  },
  {
    id: 'd08',
    trigger: { speaker: 'parker', speakerState: 'planning', target: 'devon', targetState: 'idle' },
    lines: [
      { from: 'parker', text: '新的 spec 出来了 📋' },
      { from: 'devon', text: '收到，先喝完这杯' },
    ],
  },
  {
    id: 'd09',
    trigger: { speaker: 'parker', speakerState: 'reviewing', target: 'quinn', targetState: 'reviewing' },
    lines: [
      { from: 'parker', text: '测试报告写得不错' },
      { from: 'quinn', text: '谢谢！截图都附上了' },
    ],
  },

  // ===== Orion reviewing =====
  {
    id: 'd10',
    trigger: { speaker: 'orion', speakerState: 'reviewing', target: 'devon', targetState: 'coding' },
    lines: [
      { from: 'orion', text: 'Code review 过了 ✅' },
      { from: 'devon', text: '太好了！准备合并' },
    ],
  },

  // ===== Devon thinking =====
  {
    id: 'd11',
    trigger: { speaker: 'devon', speakerState: 'thinking', target: 'orion', targetState: '*' },
    lines: [
      { from: 'devon', text: '这个架构怎么选？' },
      { from: 'orion', text: '先画个图我们讨论' },
    ],
  },

  // ===== Quinn testing discovery =====
  {
    id: 'd12',
    trigger: { speaker: 'quinn', speakerState: 'testing', target: 'parker', targetState: '*' },
    lines: [
      { from: 'quinn', text: '边界条件好多漏洞…' },
      { from: 'parker', text: '记下来，下次排进迭代' },
    ],
  },

  // ===== Daily chitchat (idle ↔ idle) =====
  {
    id: 'd13',
    trigger: { speaker: '*', speakerState: 'idle', target: '*', targetState: 'idle' },
    lines: [
      { from: '$speaker', text: '要不要一起叫外卖？' },
      { from: '$target', text: '我刚吃过…你点吧' },
    ],
  },
  {
    id: 'd14',
    trigger: { speaker: '*', speakerState: 'idle', target: '*', targetState: 'idle' },
    lines: [
      { from: '$speaker', text: '周末有什么安排？' },
      { from: '$target', text: '打算宅家写 side project' },
    ],
  },
  {
    id: 'd15',
    trigger: { speaker: '*', speakerState: 'idle', target: '*', targetState: 'idle' },
    lines: [
      { from: '$speaker', text: '咖啡还是茶？' },
      { from: '$target', text: '给我来杯美式 ☕' },
    ],
  },
  {
    id: 'd16',
    trigger: { speaker: '*', speakerState: 'idle', target: '*', targetState: 'idle' },
    lines: [
      { from: '$speaker', text: '今天效率怎么样？' },
      { from: '$target', text: '还行，就一个小 bug' },
    ],
  },

  // ===== Cross-role fun =====
  {
    id: 'd17',
    trigger: { speaker: 'devon', speakerState: 'coding', target: 'parker', targetState: 'meeting' },
    lines: [
      { from: 'devon', text: '能别开会了吗…好吵' },
      { from: 'parker', text: '这是最后一个！大概…' },
    ],
  },
  {
    id: 'd18',
    trigger: { speaker: 'quinn', speakerState: 'found-bug', target: 'orion', targetState: 'reviewing' },
    lines: [
      { from: 'quinn', text: '这个 P0 bug 要紧急修' },
      { from: 'orion', text: '让 Devon 放下手头的活' },
    ],
  },
  {
    id: 'd19',
    trigger: { speaker: 'orion', speakerState: 'thinking', target: 'parker', targetState: 'planning' },
    lines: [
      { from: 'orion', text: '我在想下季度方向…' },
      { from: 'parker', text: '我准备了三个方案供参考' },
    ],
  },
  {
    id: 'd20',
    trigger: { speaker: 'devon', speakerState: 'idle', target: 'quinn', targetState: 'idle' },
    lines: [
      { from: 'devon', text: '我的代码零 bug ✌️' },
      { from: 'quinn', text: '信你才怪 😏' },
      { from: 'devon', text: '…好吧 你去测测' },
    ],
  },

  // ===== 情绪感知对话 (d21-d30) =====
  {
    id: 'd21',
    trigger: { speaker: 'devon', speakerState: '*', target: '*', targetState: '*', speakerMood: 'exhausted' },
    lines: [
      { from: 'devon', text: '我快撑不住了…需要咖啡' },
      { from: '$target', text: '去咖啡机倒一杯吧' },
    ],
  },
  {
    id: 'd22',
    trigger: { speaker: 'quinn', speakerState: 'testing', target: 'parker', targetState: '*', speakerMood: 'stressed' },
    lines: [
      { from: 'quinn', text: '测不完了…bug 越修越多' },
      { from: 'parker', text: '要不要调整一下排期？' },
    ],
  },
  {
    id: 'd23',
    trigger: { speaker: '*', speakerState: '*', target: '*', targetState: '*', speakerMood: 'happy', targetMood: 'happy' },
    lines: [
      { from: '$speaker', text: '今天感觉效率超高！' },
      { from: '$target', text: '状态好的时候就是不一样 ✨' },
    ],
  },
  {
    id: 'd24',
    trigger: { speaker: 'orion', speakerState: '*', target: '*', targetState: '*', targetMood: 'exhausted' },
    lines: [
      { from: 'orion', text: '你看起来很累，休息一下？' },
      { from: '$target', text: '再坚持一会儿…' },
      { from: 'orion', text: '身体最重要，去喝杯咖啡' },
    ],
  },
  {
    id: 'd25',
    trigger: { speaker: 'devon', speakerState: 'debugging', target: 'quinn', targetState: '*', speakerMood: 'stressed' },
    lines: [
      { from: 'devon', text: '这个 bug 在折磨我…' },
      { from: 'quinn', text: '我可以帮你找更多 bug 😏' },
      { from: 'devon', text: '…不了谢谢' },
    ],
  },
  {
    id: 'd26',
    trigger: { speaker: 'parker', speakerState: 'planning', target: '*', targetState: '*', speakerMood: 'stressed' },
    lines: [
      { from: 'parker', text: '需求又变了…第三次了' },
      { from: '$target', text: '客户永远是对的（假笑）' },
    ],
  },
  {
    id: 'd27',
    trigger: { speaker: '*', speakerState: 'idle', target: '*', targetState: 'idle', speakerMood: 'neutral', targetMood: 'neutral' },
    lines: [
      { from: '$speaker', text: '今天就这样吧…' },
      { from: '$target', text: '嗯，不好不坏的一天' },
    ],
  },
  {
    id: 'd28',
    trigger: { speaker: '*', speakerState: 'coding', target: '*', targetState: '*', speakerMood: 'happy' },
    lines: [
      { from: '$speaker', text: '充完电感觉自己能写一万行！' },
      { from: '$target', text: '先别立 flag…' },
    ],
  },
  {
    id: 'd29',
    trigger: { speaker: '*', speakerState: '*', target: '*', targetState: '*', speakerMood: 'exhausted', targetMood: 'exhausted' },
    lines: [
      { from: '$speaker', text: '好累啊……' },
      { from: '$target', text: '……嗯' },
      { from: '$speaker', text: '要不一起去买咖啡' },
    ],
  },
  {
    id: 'd30',
    trigger: { speaker: 'quinn', speakerState: 'found-bug', target: 'devon', targetState: '*', speakerMood: 'happy' },
    lines: [
      { from: 'quinn', text: '哈哈又抓到一个！今天手感超好' },
      { from: 'devon', text: '你高兴的时候我最害怕 🥲' },
    ],
  },

  // ===== 任务上下文对话 (d31-d35) =====
  {
    id: 'd31',
    trigger: { speaker: 'orion', speakerState: '*', target: '*', targetState: '*', taskContext: { anyExecuting: true } },
    lines: [
      { from: 'orion', text: '有任务在执行中，大家配合' },
      { from: '$target', text: '收到！保持安静' },
    ],
  },
  {
    id: 'd32',
    trigger: { speaker: 'parker', speakerState: '*', target: 'quinn', targetState: '*', taskContext: { specificCharExecuting: 'devon' } },
    lines: [
      { from: 'parker', text: 'Devon 正在赶工…先别提新 bug 了' },
      { from: 'quinn', text: '好吧 我攒着一起报 📝' },
    ],
  },
  {
    id: 'd33',
    trigger: { speaker: 'devon', speakerState: '*', target: 'orion', targetState: '*', taskContext: { specificCharExecuting: 'quinn' } },
    lines: [
      { from: 'devon', text: 'Quinn 在跑测试，希望这次全绿' },
      { from: 'orion', text: '乐观点 不会全绿的' },
    ],
  },
  {
    id: 'd34',
    trigger: { speaker: '*', speakerState: 'completing', target: '*', targetState: '*', priority: 8 },
    lines: [
      { from: '$speaker', text: '任务搞定了！🎉' },
      { from: '$target', text: '辛苦了！来杯咖啡庆祝' },
    ],
  },
  {
    id: 'd35',
    trigger: { speaker: '*', speakerState: 'receiving', target: '*', targetState: '*', priority: 8 },
    lines: [
      { from: '$speaker', text: '收到新任务了…' },
      { from: '$target', text: '加油！你可以的 💪' },
    ],
  },

  // ===== 时段对话 (d36-d43) =====
  {
    id: 'd36',
    trigger: { speaker: '*', speakerState: '*', target: '*', targetState: '*', timeOfDay: ['morning'], priority: 7 },
    lines: [
      { from: '$speaker', text: '早上好！今天也要加油 ☀️' },
      { from: '$target', text: '早！咖啡准备好了吗？' },
    ],
  },
  {
    id: 'd37',
    trigger: { speaker: 'devon', speakerState: 'idle', target: '*', targetState: '*', timeOfDay: ['morning'] },
    lines: [
      { from: 'devon', text: '谁先到的…比我还早？' },
      { from: '$target', text: '卷王就是我 😤' },
    ],
  },
  {
    id: 'd38',
    trigger: { speaker: '*', speakerState: 'idle', target: '*', targetState: 'idle', timeOfDay: ['afternoon'] },
    lines: [
      { from: '$speaker', text: '下午了…好困 😴' },
      { from: '$target', text: '要不要午休一下？' },
      { from: '$speaker', text: '不行 deadline 在催' },
    ],
  },
  {
    id: 'd39',
    trigger: { speaker: '*', speakerState: '*', target: '*', targetState: '*', timeOfDay: ['evening'], priority: 6 },
    lines: [
      { from: '$speaker', text: '该回家了…' },
      { from: '$target', text: '再等等 还有一个 PR 要 merge' },
    ],
  },
  {
    id: 'd40',
    trigger: { speaker: 'devon', speakerState: 'coding', target: '*', targetState: '*', timeOfDay: ['night'] },
    lines: [
      { from: 'devon', text: '凌晨了…为什么我还在这' },
      { from: '$target', text: '因为你改了"最后一个 bug"' },
      { from: 'devon', text: '确实…还有一个小修改…' },
    ],
  },
  {
    id: 'd41',
    trigger: { speaker: 'quinn', speakerState: 'testing', target: '*', targetState: '*', timeOfDay: ['night'] },
    lines: [
      { from: 'quinn', text: '深夜测试效率最高' },
      { from: '$target', text: '你确定不是因为没人打扰？' },
    ],
  },
  {
    id: 'd42',
    trigger: { speaker: 'parker', speakerState: 'planning', target: 'orion', targetState: '*', timeOfDay: ['morning'] },
    lines: [
      { from: 'parker', text: '今日站会准备好了 📋' },
      { from: 'orion', text: '好的 先喝完咖啡开始' },
    ],
  },
  {
    id: 'd43',
    trigger: { speaker: 'orion', speakerState: 'reviewing', target: '*', targetState: '*', timeOfDay: ['evening'] },
    lines: [
      { from: 'orion', text: '今天进度不错 辛苦了' },
      { from: '$target', text: '明天继续 加油！' },
    ],
  },

  // ===== 多轮深度对话 (d44-d47) =====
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
  {
    id: 'd46',
    trigger: { speaker: 'orion', speakerState: 'delegating', target: 'parker', targetState: 'meeting' },
    lines: [
      { from: 'orion', text: '下个版本我想加个 AI 功能' },
      { from: 'parker', text: '工期够吗？需要几个迭代' },
      { from: 'orion', text: '两个迭代 先做 MVP' },
    ],
  },
  {
    id: 'd47',
    trigger: { speaker: '*', speakerState: 'idle', target: '*', targetState: 'idle', timeOfDay: ['afternoon'] },
    lines: [
      { from: '$speaker', text: '今天食堂吃什么？' },
      { from: '$target', text: '又是那几样…不想去' },
      { from: '$speaker', text: '叫外卖？火锅怎么样 🍲' },
    ],
  },

  // ===== 其他日常对话 (d48-d50) =====
  {
    id: 'd48',
    trigger: { speaker: 'devon', speakerState: 'idle', target: 'quinn', targetState: 'reviewing' },
    lines: [
      { from: 'devon', text: '你新装的那个测试框架好用吗？' },
      { from: 'quinn', text: '比之前快三倍！推荐你也试试' },
    ],
  },
  {
    id: 'd49',
    trigger: { speaker: 'parker', speakerState: 'reviewing', target: 'orion', targetState: 'thinking' },
    lines: [
      { from: 'parker', text: '这三个 feature 你怎么排？' },
      { from: 'orion', text: 'A 优先 用户反馈最多' },
      { from: 'parker', text: '好的 我更新排期表' },
    ],
  },
  {
    id: 'd50',
    trigger: { speaker: 'orion', speakerState: 'idle', target: '*', targetState: '*' },
    lines: [
      { from: 'orion', text: '大家辛苦了 周五团建？' },
      { from: '$target', text: '去哪？上次的密室逃脱不错' },
    ],
  },
];
