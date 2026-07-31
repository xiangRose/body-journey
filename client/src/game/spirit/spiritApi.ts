import type { PatrolRoute, RouteStop } from '../route/routeTypes'
import { generateRouteFromHy3Stops, generateRouteFromLog } from '../route/routeGenerator'
import type { DailyLifeLog } from './spiritTypes'

export interface DailyReportResponse {
  source: 'hy3' | 'local'
  summary: string
  hints: string[]
  routeSummary: string
  middleStops: RouteStop[]
  fallbackReason?: string
}

export async function fetchDailyReport(log: DailyLifeLog): Promise<DailyReportResponse> {
  const res = await fetch('/api/daily-report', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      dietNotes: log.dietNotes,
      dietTags: log.dietTags,
      exerciseMinutes: log.exerciseMinutes,
      sedentaryHours: log.sedentaryHours,
      sleepHours: log.sleepHours,
      freeText: log.freeText
    })
  })

  if (res.status === 503) {
    throw new Error('hy3_not_configured')
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `请求失败 ${res.status}`)
  }

  const data = await res.json()
  return {
    source: 'hy3',
    summary: data.summary,
    hints: data.hints || [],
    routeSummary: data.routeSummary || '',
    middleStops: data.middleStops || []
  }
}

export function buildRouteFromReport(log: DailyLifeLog, report: DailyReportResponse): PatrolRoute {
  if (report.middleStops.length > 0) {
    return generateRouteFromHy3Stops(log, report.middleStops, report.routeSummary)
  }
  return generateRouteFromLog(log)
}
