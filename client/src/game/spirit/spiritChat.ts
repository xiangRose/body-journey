import type { DailyLifeLog } from './spiritTypes'
import {
  buildLocalChatReply,
  type ChatHistoryItem,
  type SpiritChatResponse
} from './spiritChatLocal'

export type { ChatHistoryItem, SpiritChatResponse }

export async function fetchSpiritChat(
  message: string,
  history: ChatHistoryItem[],
  todayLog: DailyLifeLog | null
): Promise<SpiritChatResponse> {
  const res = await fetch('/api/spirit-chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      history,
      todayLog: todayLog
        ? {
            dietNotes: todayLog.dietNotes,
            dietTags: todayLog.dietTags,
            exerciseMinutes: todayLog.exerciseMinutes,
            sedentaryHours: todayLog.sedentaryHours,
            sleepHours: todayLog.sleepHours,
            freeText: todayLog.freeText
          }
        : null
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
  return { reply: data.reply, source: 'hy3' }
}

export async function sendSpiritMessage(
  message: string,
  history: ChatHistoryItem[],
  todayLog: DailyLifeLog | null
): Promise<SpiritChatResponse> {
  try {
    return await fetchSpiritChat(message, history, todayLog)
  } catch (e) {
    const reason = e instanceof Error ? e.message : '连接失败'
    return {
      reply: buildLocalChatReply(message),
      source: 'local',
      fallbackReason: reason
    }
  }
}
