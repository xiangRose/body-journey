import type { DailyLifeLog } from '../spirit/spiritTypes'
import type { WorldModifiers } from './worldStateTypes'

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function defaultModifiers(): WorldModifiers {
  return {
    hasReport: false,
    overall: 0.75,
    statusLabel: '待记录',
    summary: '告诉芽芽今日生活，体内各区域景象会随之变化。',
    patrolRecovery: 0,
    patrolStopsDone: 0,
    patrolStopsTotal: 0,
    vessel: { flowSpeed: 0.85, heartRate: 1, fogMul: 1 },
    immune: { particleSpeed: 0.85, fogMul: 1, lightMul: 0.9 },
    clock: { beaconMul: 0.85, handSpeed: 1, dropRate: 1 },
    gut: { health: 0.8, sporeRate: 1, sporeWarn: false, villiSway: 1 },
    lung: { smokeRate: 0.9, smokeOpacity: 0.45, ciliaSpeed: 0.9 },
    hub: { particleSpeed: 0.9, portalPulse: 1, lightMul: 0.92 }
  }
}

function buildSummary(log: DailyLifeLog, overall: number): string {
  const notes: string[] = []
  if (log.exerciseMinutes < 20) notes.push('血流偏缓')
  if (log.sedentaryHours >= 5) notes.push('免疫监视偏弱')
  if (log.sleepHours < 7) notes.push('节律略乱')
  if (log.dietTags.includes('加工肉')) notes.push('肠道菌群紧张')
  if (log.dietTags.includes('含糖饮料')) notes.push('血管内皮负担')
  if (notes.length === 0) {
    return overall >= 0.8 ? '今日习惯不错，体内城市运转顺畅。' : '整体平稳，继续保持记录。'
  }
  return `今日关注：${notes.join('、')}。`
}

function statusFromOverall(overall: number): string {
  if (overall < 0.45) return '多区域需要巡检关注'
  if (overall < 0.65) return '部分区域略显疲惫'
  if (overall < 0.8) return '整体运转平稳'
  return '体内秩序良好'
}

/** 根据生活记录计算各区域视觉参数（0.2–1 为健康区间） */
export function computeWorldModifiers(log: DailyLifeLog | null): WorldModifiers {
  if (!log) return defaultModifiers()

  const vesselScore = clamp(0.3 + log.exerciseMinutes / 45 - log.sedentaryHours * 0.04, 0.2, 1)
  const immuneScore = clamp(0.45 - log.sedentaryHours * 0.035 + (log.sleepHours - 6) * 0.09, 0.2, 1)
  const rhythmScore = clamp((log.sleepHours - 5) / 3.5, 0.2, 1)

  let gutScore = 0.72
  if (log.dietTags.includes('加工肉')) gutScore -= 0.32
  if (log.dietTags.includes('含糖饮料')) gutScore -= 0.14
  if (log.dietTags.includes('外卖/重油')) gutScore -= 0.1
  if (log.dietTags.includes('蔬菜/全谷充足')) gutScore += 0.16
  if (log.dietTags.includes('发酵食物')) gutScore += 0.1
  if (log.dietTags.includes('清淡饮食')) gutScore += 0.08
  gutScore = clamp(gutScore, 0.2, 1)

  const airScore = clamp(0.65 + (log.exerciseMinutes >= 20 ? 0.2 : 0) + (gutScore > 0.7 ? 0.1 : 0), 0.45, 1)
  const overall = (vesselScore + immuneScore + rhythmScore + gutScore + airScore) / 5

  return {
    hasReport: true,
    overall,
    statusLabel: statusFromOverall(overall),
    summary: buildSummary(log, overall),
    patrolRecovery: 0,
    patrolStopsDone: 0,
    patrolStopsTotal: 0,
    vessel: {
      flowSpeed: 0.45 + vesselScore * 0.75,
      heartRate: 0.65 + vesselScore * 0.5,
      fogMul: 1.35 - vesselScore * 0.45
    },
    immune: {
      particleSpeed: 0.5 + immuneScore * 0.65,
      fogMul: 1.4 - immuneScore * 0.5,
      lightMul: 0.65 + immuneScore * 0.5
    },
    clock: {
      beaconMul: 0.45 + rhythmScore * 0.7,
      handSpeed: rhythmScore < 0.55 ? 1.35 : 0.85 + rhythmScore * 0.2,
      dropRate: 0.5 + rhythmScore * 0.7
    },
    gut: {
      health: gutScore,
      sporeRate: gutScore < 0.55 ? 1.4 : 0.7 + gutScore * 0.5,
      sporeWarn: log.dietTags.includes('加工肉') || gutScore < 0.5,
      villiSway: 0.6 + gutScore * 0.5
    },
    lung: {
      smokeRate: 1.5 - airScore * 0.8,
      smokeOpacity: 0.25 + (1 - airScore) * 0.45,
      ciliaSpeed: 0.55 + airScore * 0.55
    },
    hub: {
      particleSpeed: 0.55 + overall * 0.55,
      portalPulse: 0.75 + overall * 0.35,
      lightMul: 0.7 + overall * 0.45
    }
  }
}
