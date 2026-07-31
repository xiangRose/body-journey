import type { DailyLifeLog, SpiritReply } from './spiritTypes'

/** 本地 mock 反馈，Hy3 不可用时回退 */
export function buildLocalSpiritReply(log: DailyLifeLog): SpiritReply {
  const hints: string[] = []
  const parts: string[] = []

  if (log.exerciseMinutes >= 30) {
    parts.push('今天运动不错，血管高速里的红细胞快递员会更有精神')
    hints.push('可以去「血管高速」看看血流粒子是不是更欢快了')
  } else if (log.exerciseMinutes < 15) {
    parts.push('活动量偏少，血流可能会慢一点')
    hints.push('明天试试散步 20 分钟，帮红细胞「清堵」')
  }

  if (log.sedentaryHours >= 6) {
    parts.push('久坐有点久，淋巴和血液循环容易打盹')
    hints.push('每坐 1 小时起来活动 3 分钟，免疫巡逻兵会感谢你')
  }

  if (log.sleepHours < 7) {
    parts.push('睡眠偏短，作息灯塔的节律可能有点乱')
    hints.push('去「作息灯塔」找松果体守夜人聊聊睡眠')
  } else if (log.sleepHours >= 7.5) {
    parts.push('睡眠时长很棒，DNA 修复队今晚能好好上班')
  }

  if (log.dietTags.includes('加工肉')) {
    parts.push('加工肉会让肠道花园里的菌群有点紧张')
    hints.push('去「肠道花园」了解加工肉与结直肠癌风险')
  }
  if (log.dietTags.includes('蔬菜/全谷充足') || log.dietTags.includes('发酵食物')) {
    parts.push('饮食方向很好，益生菌小精灵们会很开心')
  }
  if (log.dietTags.includes('含糖饮料')) {
    parts.push('糖分饮料多了，血管内壁守卫会更辛苦')
  }

  if (parts.length === 0) {
    parts.push('收到啦！保持记录的习惯本身就很棒')
    hints.push('去探索五座器官城市，按 E 和细胞伙伴们聊聊')
  }

  const summary = `嗯嗯，芽芽记下了～${parts.join('；')}。`
  return { summary, hints }
}
