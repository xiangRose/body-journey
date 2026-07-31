import { bumpRoute } from './routeBus'
import type { PatrolRoute, RouteStop, RouteStopView } from './routeTypes'

const STORAGE_KEY = 'body-journey-route-v1'

function todayKey(): string {
  return new Date().toISOString().slice(0, 10)
}

function emptyRoute(): PatrolRoute {
  return {
    date: todayKey(),
    title: '今日体内巡检',
    summary: '',
    stops: [],
    currentStopIndex: 0,
    completed: false
  }
}

export function loadPatrolRoute(): PatrolRoute {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyRoute()
    const route = JSON.parse(raw) as PatrolRoute
    if (route.date !== todayKey()) return emptyRoute()
    return route
  } catch {
    return emptyRoute()
  }
}

export function savePatrolRoute(route: PatrolRoute): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(route))
  bumpRoute()
}

export function setTodayRoute(route: PatrolRoute): void {
  savePatrolRoute({ ...route, date: todayKey() })
}

export function getRouteStopViews(route: PatrolRoute): RouteStopView[] {
  return route.stops.map((stop, i) => ({
    ...stop,
    order: i + 1,
    status: route.completed || i < route.currentStopIndex
      ? 'done'
      : i === route.currentStopIndex
        ? 'current'
        : 'pending'
  }))
}

export function getCurrentStop(route = loadPatrolRoute()): RouteStop | null {
  if (route.completed || route.stops.length === 0) return null
  return route.stops[route.currentStopIndex] ?? null
}

export function tryCompleteCurrentStop(zoneId: string, npcId: string): RouteStop | null {
  const route = loadPatrolRoute()
  if (route.completed) return null

  const stop = route.stops[route.currentStopIndex]
  if (!stop || stop.zoneId !== zoneId || stop.npcId !== npcId) return null

  route.currentStopIndex += 1
  if (route.currentStopIndex >= route.stops.length) {
    route.completed = true
  }
  savePatrolRoute(route)
  return stop
}

export function countDoneStops(route = loadPatrolRoute()): number {
  if (route.completed) return route.stops.length
  return route.currentStopIndex
}
