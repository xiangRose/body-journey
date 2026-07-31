import { getCurrentStop, loadPatrolRoute } from './routeStore'
import { getTodayLog, loadSpiritProfile } from '../spirit/spiritStore'
import { buildHabitSummary } from '../mentor/habitSummary'

export interface MentorDialogue {
  greet: string
  lines: string[]
}

/** 根据巡检进度与今日生活习惯返回导师专属台词 */
export function getMentorDialogue(): MentorDialogue | null {
  const route = loadPatrolRoute()
  const log = getTodayLog(loadSpiritProfile())
  const habits = buildHabitSummary(log)

  if (!route.stops.length) {
    const extra = log
      ? '按左下角「问导师」可继续向我提问，我会结合你的习惯回答。'
      : '先找芽芽记录今日生活，或点「问导师」直接问我防癌知识。'
    return {
      greet: log ? '旅者，芽芽把你的今日生活告诉我了。' : '旅者，欢迎来到骨髓广场。',
      lines: [...habits.slice(0, 2), extra]
    }
  }

  const stop = getCurrentStop(route)
  if (!stop || stop.npcId !== 'mentor') return null

  if (stop.id === 'brief') {
    const middleCount = Math.max(0, route.stops.length - 2)
    return {
      greet: `旅者，欢迎回来。今日体内巡检路线已备好，共 ${route.stops.length} 站。`,
      lines: [
        `其中 ${middleCount} 站需要前往器官区域，与细胞伙伴们对话打卡。`,
        habits[0],
        habits[1] || '先从我这领取巡检手册，然后按左上角路线顺序出发吧。'
      ]
    }
  }

  if (stop.id === 'report') {
    return {
      greet: '辛苦了！今日的体内巡检我都听说了，细胞城市的秩序正在恢复。',
      lines: [
        habits[0],
        habits[1] || '坚持记录生活、完成巡检，就是在帮自己的免疫防线减负。',
        '明天继续找芽芽聊聊，我会根据你的新习惯调整路线。也可以点「问导师」继续问我。'
      ]
    }
  }

  return null
}
