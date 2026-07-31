import { generateRouteFromLog } from '../route/routeGenerator'
import type { PatrolRoute } from '../route/routeTypes'
import { buildRouteFromReport, fetchDailyReport, type DailyReportResponse } from './spiritApi'
import { buildLocalSpiritReply } from './spiritResponses'
import type { DailyLifeLog } from './spiritTypes'

export interface SubmitDailyResult {
  report: DailyReportResponse
  route: PatrolRoute
}

/** 提交今日生活：优先 Hy3，失败回退本地规则 */
export async function submitDailyLife(log: DailyLifeLog): Promise<SubmitDailyResult> {
  try {
    const hy3 = await fetchDailyReport(log)
    return {
      report: hy3,
      route: buildRouteFromReport(log, hy3)
    }
  } catch (e) {
    const local = buildLocalSpiritReply(log)
    const reason = e instanceof Error ? e.message : '连接失败'
    const fallback: DailyReportResponse = {
      source: 'local',
      summary: local.summary,
      hints: local.hints,
      routeSummary: '',
      middleStops: [],
      fallbackReason: reason
    }
    return {
      report: fallback,
      route: generateRouteFromLog(log)
    }
  }
}
