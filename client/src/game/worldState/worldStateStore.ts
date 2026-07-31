import type { ZoneContent } from '../types'
import * as THREE from 'three'
import { loadPatrolRoute } from '../route/routeStore'
import { getTodayLog, hasReportedToday, loadSpiritProfile } from '../spirit/spiritStore'
import { bumpWorldState } from './worldStateBus'
import { computeWorldModifiers } from './worldStateEngine'
import { applyPatrolRecovery } from './worldStateRecovery'
import type { WorldModifiers } from './worldStateTypes'

let cached = computeWorldModifiers(null)

function buildWorldState(): WorldModifiers {
  const profile = loadSpiritProfile()
  const log = hasReportedToday(profile) ? getTodayLog(profile) : null
  const base = computeWorldModifiers(log)
  return applyPatrolRecovery(base, loadPatrolRoute())
}

export function getWorldModifiers(): WorldModifiers {
  return cached
}

export function refreshWorldStateFromSpirit(): WorldModifiers {
  cached = buildWorldState()
  bumpWorldState()
  return cached
}

/** 完成巡检站后刷新世界状态回升 */
export function onPatrolStopCompleted(): WorldModifiers {
  cached = buildWorldState()
  bumpWorldState()
  return cached
}

/** 刷新区域粒子颜色/透明度等静态视觉 */
export function applyWorldStateVisuals(zone: ZoneContent, mods = getWorldModifiers()): void {
  zone.root.traverse((obj) => {
    if (!(obj instanceof THREE.Points)) return
    const mat = obj.material as THREE.PointsMaterial

    if (obj.userData.flowParticles) {
      mat.opacity = 0.45 + mods.vessel.flowSpeed * 0.45
      mat.size = 0.14 + mods.vessel.flowSpeed * 0.08
    }

    if (obj.userData.sporeParticles) {
      if (mods.gut.sporeWarn) {
        mat.color.setHex(0xfbbf24)
        mat.opacity = 0.82
      } else {
        mat.color.setHex(0xbbf7d0)
        mat.opacity = 0.5 + mods.gut.health * 0.35
      }
    }

    if (obj.userData.smokeParticles) {
      mat.opacity = mods.lung.smokeOpacity
      mat.color.setHex(mods.lung.smokeOpacity > 0.5 ? 0x94a3b8 : 0xcbd5e1)
    }

    if (obj.userData.melatoninParticles) {
      mat.opacity = 0.35 + mods.clock.beaconMul * 0.45
    }
  })
}
