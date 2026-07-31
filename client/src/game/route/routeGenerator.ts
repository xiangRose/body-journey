import type { DailyLifeLog } from '../spirit/spiritTypes'
import type { ZoneId } from '../types'
import { ZONE_LABELS } from '../zones'
import type { PatrolRoute, RouteStop } from './routeTypes'

interface StopTemplate {
  id: string
  zoneId: ZoneId
  npcId: string
  npcName: string
  title: string
  brief: string
  weight: number
}

const BRIEF_STOP: StopTemplate = {
  id: 'brief',
  zoneId: 'hub',
  npcId: 'mentor',
  npcName: '巨噬细胞导师',
  title: '领取巡检手册',
  brief: '在骨髓广场向导师领取今日体内巡检路线。',
  weight: 0
}

const REPORT_STOP: StopTemplate = {
  id: 'report',
  zoneId: 'hub',
  npcId: 'mentor',
  npcName: '巨噬细胞导师',
  title: '巡检汇报',
  brief: '完成各站巡检后，回骨髓广场向导师汇报。',
  weight: 0
}

function toStop(t: StopTemplate): RouteStop {
  return {
    id: t.id,
    zoneId: t.zoneId,
    zoneLabel: ZONE_LABELS[t.zoneId],
    npcId: t.npcId,
    npcName: t.npcName,
    title: t.title,
    brief: t.brief
  }
}

function pickMiddleStops(log: DailyLifeLog): StopTemplate[] {
  const candidates: StopTemplate[] = []

  if (log.exerciseMinutes < 20) {
    candidates.push({
      id: 'vessel_flow',
      zoneId: 'vessel',
      npcId: 'rbc_courier',
      npcName: '红细胞快递员',
      title: '血流巡检站',
      brief: '活动偏少，检查血管高速的血流是否通畅。',
      weight: 90 - log.exerciseMinutes
    })
  }

  if (log.sedentaryHours >= 5) {
    candidates.push({
      id: 'immune_patrol',
      zoneId: 'immune',
      npcId: 'tcell_patrol',
      npcName: 'T 细胞巡逻兵',
      title: '免疫巡逻站',
      brief: '久坐较久，向免疫中枢的巡逻兵报到。',
      weight: 70 + log.sedentaryHours * 4
    })
  }

  if (log.sleepHours < 7) {
    candidates.push({
      id: 'clock_rhythm',
      zoneId: 'clock',
      npcId: 'pineal_keeper',
      npcName: '松果体守夜人',
      title: '节律巡检站',
      brief: '睡眠不足，检查作息灯塔的生物钟是否稳定。',
      weight: 85 + (7 - log.sleepHours) * 10
    })
  }

  if (log.dietTags.includes('加工肉')) {
    candidates.push({
      id: 'gut_warn',
      zoneId: 'gut',
      npcId: 'epithelial_gardener',
      npcName: '肠上皮园丁',
      title: '肠道花园站',
      brief: '加工肉摄入偏多，了解肠道屏障与饮食风险。',
      weight: 80
    })
  }

  if (log.dietTags.includes('含糖饮料')) {
    candidates.push({
      id: 'vessel_sugar',
      zoneId: 'vessel',
      npcId: 'endothelial_guard',
      npcName: '内皮细胞守卫',
      title: '内皮屏障站',
      brief: '含糖饮料增加血管负担，巡检内皮屏障状态。',
      weight: 75
    })
  }

  if (log.dietTags.includes('蔬菜/全谷充足') || log.dietTags.includes('发酵食物')) {
    candidates.push({
      id: 'gut_good',
      zoneId: 'gut',
      npcId: 'probiotic_sprite',
      npcName: '益生菌小精灵',
      title: '菌群慰问站',
      brief: '饮食不错，去肠道花园慰问菌群伙伴。',
      weight: 55
    })
  }

  if (candidates.length === 0) {
    candidates.push({
      id: 'lung_air',
      zoneId: 'lung',
      npcId: 'cilia_captain',
      npcName: '纤毛清扫队长',
      title: '气道清洁站',
      brief: '协助肺部哨塔的纤毛清扫队，保持气道通畅。',
      weight: 50
    })
    candidates.push({
      id: 'immune_routine',
      zoneId: 'immune',
      npcId: 'dendritic_guide',
      npcName: '树突状向导',
      title: '免疫瞭望站',
      brief: '例行巡检免疫中枢，了解身体防御网络。',
      weight: 45
    })
  }

  const seen = new Set<string>()
  return candidates
    .sort((a, b) => b.weight - a.weight)
    .filter((c) => {
      if (seen.has(c.zoneId)) return false
      seen.add(c.zoneId)
      return true
    })
    .slice(0, 3)
}

function buildSummary(log: DailyLifeLog, middleCount: number): string {
  const parts: string[] = []
  if (log.exerciseMinutes < 20) parts.push('血流')
  if (log.sedentaryHours >= 5) parts.push('免疫')
  if (log.sleepHours < 7) parts.push('节律')
  if (log.dietTags.includes('加工肉') || log.dietTags.includes('含糖饮料')) parts.push('代谢')
  if (parts.length === 0) {
    return `芽芽为你规划了 ${middleCount} 站例行体内巡检，从骨髓广场出发吧。`
  }
  return `根据今日记录，优先巡检：${parts.join('、')}。共 ${middleCount + 2} 站。`
}

/** 根据生活记录生成有序巡检路线 */
export function generateRouteFromLog(log: DailyLifeLog): PatrolRoute {
  const middle = pickMiddleStops(log)
  return assembleRoute(log, middle.map(toStop), buildSummary(log, middle.length))
}

/** 使用 Hy3 返回的中间站点生成路线 */
export function generateRouteFromHy3Stops(
  log: DailyLifeLog,
  middleStops: RouteStop[],
  routeSummary: string
): PatrolRoute {
  const summary = routeSummary || buildSummary(log, middleStops.length)
  return assembleRoute(log, middleStops, summary)
}

function assembleRoute(log: DailyLifeLog, middle: RouteStop[], summary: string): PatrolRoute {
  const stops = [toStop(BRIEF_STOP), ...middle, toStop(REPORT_STOP)]
  return {
    date: log.date,
    title: '今日体内巡检',
    summary,
    stops,
    currentStopIndex: 0,
    completed: false
  }
}
