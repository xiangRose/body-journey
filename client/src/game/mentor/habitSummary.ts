import type { DailyLifeLog } from '../spirit/spiritTypes'

/** 根据今日生活记录生成简短习惯摘要，供本地台词与回退回复使用 */
export function buildHabitSummary(log: DailyLifeLog | null): string[] {
  if (!log) {
    return ['今天还没向芽芽记录生活细节，我会先按通用防癌知识来聊。']
  }

  const lines: string[] = []
  if (log.sleepHours < 6.5) {
    lines.push(`睡眠约 ${log.sleepHours} 小时偏少，作息灯塔的节律需要多关照。`)
  } else if (log.sleepHours >= 7.5) {
    lines.push(`睡眠 ${log.sleepHours} 小时不错，DNA 修复窗口比较充足。`)
  }

  if (log.exerciseMinutes < 20) {
    lines.push(`今日运动 ${log.exerciseMinutes} 分钟偏少，血管高速容易变得拥堵。`)
  } else if (log.exerciseMinutes >= 45) {
    lines.push(`运动 ${log.exerciseMinutes} 分钟，免疫细胞巡逻会更精神。`)
  }

  if (log.sedentaryHours >= 8) {
    lines.push(`久坐/久站 ${log.sedentaryHours} 小时，全身炎症水平容易升高。`)
  }

  if (log.dietTags.includes('加工肉')) {
    lines.push('饮食里有加工肉，肠道花园要格外留意结直肠风险。')
  }
  if (log.dietTags.includes('外卖/重油') || log.dietTags.includes('含糖饮料')) {
    lines.push('外卖重油或含糖饮料偏多，血管与代谢负担会加大。')
  }
  if (log.dietTags.includes('蔬菜/全谷充足')) {
    lines.push('蔬菜全谷吃得不错，肠道菌群会感谢你。')
  }

  if (log.dietNotes.trim()) {
    lines.push(`饮食备注：${log.dietNotes.trim()}`)
  }
  if (log.freeText.trim()) {
    lines.push(`补充：${log.freeText.trim()}`)
  }

  if (!lines.length) {
    lines.push('今日记录整体平稳，继续保持对细胞城市的守护。')
  }
  return lines
}
