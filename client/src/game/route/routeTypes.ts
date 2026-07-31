import type { ZoneId } from '../types'

export type RouteStopStatus = 'pending' | 'current' | 'done'

export interface RouteStop {
  id: string
  zoneId: ZoneId
  zoneLabel: string
  npcId: string
  npcName: string
  title: string
  brief: string
}

export interface PatrolRoute {
  date: string
  title: string
  summary: string
  stops: RouteStop[]
  currentStopIndex: number
  completed: boolean
}

export interface RouteStopView extends RouteStop {
  order: number
  status: RouteStopStatus
}
