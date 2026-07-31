import type { ZoneId } from '../types'

export interface WorldModifiers {
  hasReport: boolean
  overall: number
  statusLabel: string
  summary: string
  /** 今日巡检恢复进度 0–1 */
  patrolRecovery: number
  patrolStopsDone: number
  patrolStopsTotal: number
  vessel: { flowSpeed: number; heartRate: number; fogMul: number }
  immune: { particleSpeed: number; fogMul: number; lightMul: number }
  clock: { beaconMul: number; handSpeed: number; dropRate: number }
  gut: { health: number; sporeRate: number; sporeWarn: boolean; villiSway: number }
  lung: { smokeRate: number; smokeOpacity: number; ciliaSpeed: number }
  hub: { particleSpeed: number; portalPulse: number; lightMul: number }
}

export type ZoneAtmosphereBlend = {
  fogMul: number
  lightMul: number
  rimMul: number
}

export function getAtmosphereBlend(zoneId: ZoneId, mods: WorldModifiers): ZoneAtmosphereBlend {
  switch (zoneId) {
    case 'vessel':
      return { fogMul: mods.vessel.fogMul, lightMul: 0.75 + mods.vessel.flowSpeed * 0.35, rimMul: mods.vessel.flowSpeed }
    case 'immune':
      return { fogMul: mods.immune.fogMul, lightMul: mods.immune.lightMul, rimMul: mods.immune.lightMul }
    case 'clock':
      return { fogMul: 1.5 - mods.clock.beaconMul * 0.4, lightMul: mods.clock.beaconMul, rimMul: mods.clock.beaconMul }
    case 'gut':
      return { fogMul: 1.4 - mods.gut.health * 0.5, lightMul: 0.7 + mods.gut.health * 0.45, rimMul: mods.gut.health }
    case 'lung':
      return { fogMul: 1.6 - mods.lung.ciliaSpeed * 0.5, lightMul: mods.lung.ciliaSpeed, rimMul: mods.lung.ciliaSpeed }
    case 'hub':
      return { fogMul: 1.3 - mods.hub.lightMul * 0.35, lightMul: mods.hub.lightMul, rimMul: mods.hub.lightMul }
    default:
      return { fogMul: 1, lightMul: 1, rimMul: 1 }
  }
}

export function getZoneParticleSpeed(zoneId: ZoneId, mods: WorldModifiers): number {
  switch (zoneId) {
    case 'hub':
      return mods.hub.particleSpeed
    case 'immune':
      return mods.immune.particleSpeed
    default:
      return 1
  }
}
