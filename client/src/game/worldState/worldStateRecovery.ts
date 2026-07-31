import type { PatrolRoute, RouteStop } from '../route/routeTypes'
import type { ZoneId } from '../types'
import type { WorldModifiers } from './worldStateTypes'

const STOP_BOOST = 0.07
const REPORT_ZONE_BOOST = 0.045
const FULL_ROUTE_BONUS = 0.035

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function boostZone(mods: WorldModifiers, zoneId: ZoneId, amount: number): void {
  switch (zoneId) {
    case 'vessel':
      mods.vessel.flowSpeed = clamp(mods.vessel.flowSpeed + amount, 0.3, 1.2)
      mods.vessel.heartRate = clamp(mods.vessel.heartRate + amount * 0.7, 0.5, 1.2)
      mods.vessel.fogMul = clamp(mods.vessel.fogMul - amount * 0.5, 0.7, 1.4)
      break
    case 'immune':
      mods.immune.particleSpeed = clamp(mods.immune.particleSpeed + amount, 0.4, 1.2)
      mods.immune.fogMul = clamp(mods.immune.fogMul - amount * 0.45, 0.75, 1.4)
      mods.immune.lightMul = clamp(mods.immune.lightMul + amount * 0.6, 0.5, 1.2)
      break
    case 'clock':
      mods.clock.beaconMul = clamp(mods.clock.beaconMul + amount, 0.35, 1.1)
      mods.clock.dropRate = clamp(mods.clock.dropRate + amount * 0.8, 0.4, 1.2)
      mods.clock.handSpeed = clamp(mods.clock.handSpeed - amount * 0.35, 0.85, 1.4)
      break
    case 'gut':
      mods.gut.health = clamp(mods.gut.health + amount, 0.2, 1)
      mods.gut.sporeRate = clamp(mods.gut.sporeRate - amount * 0.5, 0.6, 1.5)
      mods.gut.villiSway = clamp(mods.gut.villiSway + amount * 0.4, 0.5, 1.2)
      if (mods.gut.health > 0.5) mods.gut.sporeWarn = false
      break
    case 'lung':
      mods.lung.ciliaSpeed = clamp(mods.lung.ciliaSpeed + amount, 0.4, 1.15)
      mods.lung.smokeRate = clamp(mods.lung.smokeRate - amount * 0.6, 0.5, 1.5)
      mods.lung.smokeOpacity = clamp(mods.lung.smokeOpacity - amount * 0.5, 0.15, 0.7)
      break
    case 'hub':
      mods.hub.particleSpeed = clamp(mods.hub.particleSpeed + amount, 0.4, 1.2)
      mods.hub.portalPulse = clamp(mods.hub.portalPulse + amount * 0.6, 0.6, 1.2)
      mods.hub.lightMul = clamp(mods.hub.lightMul + amount * 0.5, 0.5, 1.2)
      break
  }
}

function applyStopBoost(mods: WorldModifiers, stop: RouteStop): void {
  if (stop.id === 'brief') {
    boostZone(mods, 'hub', STOP_BOOST * 0.75)
    return
  }
  if (stop.id === 'report') {
    boostZone(mods, 'hub', STOP_BOOST * 1.1)
    ;(['vessel', 'immune', 'clock', 'gut', 'lung'] as ZoneId[]).forEach((z) => {
      boostZone(mods, z, REPORT_ZONE_BOOST)
    })
    return
  }
  boostZone(mods, stop.zoneId, STOP_BOOST)
  boostZone(mods, 'hub', STOP_BOOST * 0.25)
}

function recalcOverall(mods: WorldModifiers): void {
  const scores = [
    mods.vessel.flowSpeed / 1.2,
    mods.immune.lightMul / 1.2,
    mods.clock.beaconMul / 1.1,
    mods.gut.health,
    mods.lung.ciliaSpeed / 1.15
  ]
  mods.overall = clamp(scores.reduce((a, b) => a + b, 0) / scores.length, 0.2, 1)
}

function recoveryStatus(overall: number, route: PatrolRoute): string {
  if (route.completed) return '体内秩序显著回升'
  if (overall < 0.45) return '多区域需要巡检关注'
  if (overall < 0.65) return '部分区域略显疲惫'
  if (overall < 0.8) return '整体运转平稳'
  return '体内秩序良好'
}

function recoverySummary(baseSummary: string, route: PatrolRoute): string {
  const done = route.currentStopIndex
  if (route.completed) {
    return '今日巡检全部完成，体内秩序显著回升！'
  }
  if (done > 0) {
    return `${baseSummary} 巡检已协助恢复 ${done}/${route.stops.length} 站。`
  }
  return baseSummary
}

/** 根据已完成巡检站叠加世界状态回升 */
export function applyPatrolRecovery(base: WorldModifiers, route: PatrolRoute): WorldModifiers {
  const mods: WorldModifiers = structuredClone(base)
  const doneStops = route.stops.slice(0, route.currentStopIndex)

  doneStops.forEach((stop) => applyStopBoost(mods, stop))

  if (route.completed) {
    ;(['vessel', 'immune', 'clock', 'gut', 'lung', 'hub'] as ZoneId[]).forEach((z) => {
      boostZone(mods, z, FULL_ROUTE_BONUS)
    })
  }

  recalcOverall(mods)
  mods.patrolStopsDone = route.currentStopIndex
  mods.patrolStopsTotal = route.stops.length
  mods.patrolRecovery = route.stops.length > 0 ? route.currentStopIndex / route.stops.length : 0
  mods.summary = recoverySummary(base.summary, route)
  mods.statusLabel = recoveryStatus(mods.overall, route)

  return mods
}
