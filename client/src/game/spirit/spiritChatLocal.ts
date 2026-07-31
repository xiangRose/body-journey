export interface ChatHistoryItem {
  role: 'user' | 'assistant'
  content: string
}

export interface SpiritChatResponse {
  reply: string
  source: 'hy3' | 'local'
  fallbackReason?: string
}

/** 本地简单回复，Hy3 不可用时使用 */
export function buildLocalChatReply(message: string): string {
  const text = message.trim()
  if (/你好|嗨|hello|hi/i.test(text)) {
    return '嗨～我是芽芽！今天过得怎么样？有什么想聊的都可以跟我说～'
  }
  if (/记录|今日生活|打卡|填写/.test(text)) {
    return '想记录今天的生活的话，点上方「今日生活」标签填写就好啦，填完我会帮你分析并规划巡检路线～'
  }
  if (/巡检|路线|任务/.test(text)) {
    return '完成「今日生活」记录后，左上角会出现巡检路线。按顺序去各区域找细胞伙伴对话就能打卡～'
  }
  if (/睡|熬夜|失眠/.test(text)) {
    return '睡眠不足会让作息灯塔的节律乱掉哦。今晚尽量固定时间休息，松果体守夜人会感谢你的～'
  }
  if (/运动|锻炼|跑步|走路/.test(text)) {
    return '动起来很好！哪怕散步 20 分钟，血管高速里的红细胞也会更有精神。记得量力而行～'
  }
  if (/吃|饮食|外卖|肉|菜|奶茶|饮料/.test(text)) {
    return '饮食对身体影响很大的！多吃蔬菜全谷、少加工肉和含糖饮料，肠道花园的菌群会更开心。详细记录可以去「今日生活」填哦～'
  }
  if (/癌|肿瘤|预防/.test(text)) {
    return '防癌重在日常：均衡饮食、规律运动、充足睡眠、戒烟限酒，并按指南做筛查。有具体症状一定要咨询正规医生哦～'
  }
  return '嗯嗯，芽芽听到啦～如果想让我更了解你的情况，可以去「今日生活」做个记录；随便聊聊我也陪你！'
}
