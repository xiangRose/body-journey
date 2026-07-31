import type { ZoneContent, ZoneId } from '../types'
import { createClockZone } from './clock'
import { createGutZone } from './gut'
import { createHubZone } from './hub'
import { createImmuneZone } from './immune'
import { createLungZone } from './lung'
import { createVesselZone } from './vessel'

const cache = new Map<ZoneId, ZoneContent>()

export function getZone(id: ZoneId): ZoneContent {
  let zone = cache.get(id)
  if (!zone) {
    zone = buildZone(id)
    cache.set(id, zone)
  }
  return zone
}

function buildZone(id: ZoneId): ZoneContent {
  switch (id) {
    case 'hub':
      return createHubZone()
    case 'lung':
      return createLungZone()
    case 'immune':
      return createImmuneZone()
    case 'vessel':
      return createVesselZone()
    case 'gut':
      return createGutZone()
    case 'clock':
      return createClockZone()
    default:
      return createHubZone()
  }
}

export const ZONE_LABELS: Record<ZoneId, string> = {
  hub: '骨髓广场',
  immune: '免疫中枢',
  vessel: '血管高速',
  gut: '肠道花园',
  lung: '肺部哨塔',
  clock: '作息灯塔'
}
