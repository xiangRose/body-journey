import type { InteractTarget, InteriorZone, LandmarkDef, NpcDef, PortalDef } from './types'
import type * as THREE from 'three'

const NPC_RANGE = 4.5
const PORTAL_RANGE = 5.5
const LANDMARK_RANGE = 5

export function findInteriorZone(pos: THREE.Vector3, zones: InteriorZone[]): InteriorZone | null {
  for (const zone of zones) {
    if (zone.bounds.containsPoint(pos)) return zone
  }
  return null
}

export function findInteractTarget(
  playerPos: THREE.Vector3,
  npcs: NpcDef[],
  portals: PortalDef[],
  landmarks: LandmarkDef[] = [],
  interiorZones: InteriorZone[] = []
): InteractTarget | null {
  let best: InteractTarget | null = null

  for (const portal of portals) {
    const distance = horizontalDist(playerPos, portal.position)
    if (distance <= PORTAL_RANGE && (!best || distance < best.distance)) {
      best = { kind: 'portal', distance, portal }
    }
  }

  for (const npc of npcs) {
    const distance = horizontalDist(playerPos, npc.position)
    if (distance <= NPC_RANGE && (!best || distance < best.distance)) {
      best = { kind: 'npc', distance, npc }
    }
  }

  for (const landmark of landmarks) {
    const distance = horizontalDist(playerPos, landmark.position)
    if (distance <= LANDMARK_RANGE && (!best || distance < best.distance)) {
      best = { kind: 'landmark', distance, landmark }
    }
  }

  const inside = findInteriorZone(playerPos, interiorZones)
  if (inside?.landmarkId) {
    const linked = landmarks.find((lm) => lm.id === inside.landmarkId)
    if (linked) {
      const distance = horizontalDist(playerPos, linked.position)
      if (distance <= LANDMARK_RANGE + 2 && (!best || distance < best.distance)) {
        best = { kind: 'landmark', distance, landmark: linked }
      }
    }
  }

  return best
}

function horizontalDist(a: THREE.Vector3, b: THREE.Vector3): number {
  const dx = a.x - b.x
  const dz = a.z - b.z
  return Math.hypot(dx, dz)
}
