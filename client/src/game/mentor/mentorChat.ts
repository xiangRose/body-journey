import type { DailyLifeLog } from '../spirit/spiritTypes'
import type { ZoneId } from '../types'
import { buildHabitSummary } from './habitSummary'

export interface ChatHistoryItem {
  role: 'user' | 'assistant'
  content: string
}

export interface MentorChatResult {
  source: 'hy3' | 'local'
  fallbackReason?: string
}

function zoneToScene(zoneId: ZoneId): string | undefined {
  if (zoneId === 'hub') return undefined
  return zoneId
}

function buildTodayLogPayload(log: DailyLifeLog | null) {
  if (!log) return null
  return {
    dietNotes: log.dietNotes,
    dietTags: log.dietTags,
    exerciseMinutes: log.exerciseMinutes,
    sedentaryHours: log.sedentaryHours,
    sleepHours: log.sleepHours,
    freeText: log.freeText
  }
}

export async function* streamMentorChat(
  message: string,
  history: ChatHistoryItem[],
  todayLog: DailyLifeLog | null,
  sceneZoneId: ZoneId
): AsyncGenerator<string, MentorChatResult> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: 'chat',
      message,
      history,
      scene: zoneToScene(sceneZoneId),
      todayLog: buildTodayLogPayload(todayLog)
    })
  })

  if (res.status === 503) {
    throw new Error('hy3_not_configured')
  }
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `请求失败 ${res.status}`)
  }

  const reader = res.body?.getReader()
  if (!reader) throw new Error('无法读取回复流')

  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''
    for (const line of lines) {
      const s = line.trim()
      if (!s.startsWith('data:')) continue
      const data = s.slice(5).trim()
      if (data === '[DONE]') continue
      try {
        const json = JSON.parse(data) as { delta?: string; error?: string }
        if (json.error) throw new Error(json.error)
        if (json.delta) yield json.delta
      } catch (e) {
        if (e instanceof SyntaxError) continue
        throw e
      }
    }
  }

  return { source: 'hy3' }
}

export async function* streamLocalMentorReply(
  message: string,
  todayLog: DailyLifeLog | null
): AsyncGenerator<string, MentorChatResult> {
  const text = buildLocalMentorReply(message, todayLog)
  for (const ch of text) {
    await new Promise((r) => setTimeout(r, 14))
    yield ch
  }
  return { source: 'local' }
}

export function buildLocalMentorReply(message: string, todayLog: DailyLifeLog | null): string {
  const input = message.trim()
  const habits = buildHabitSummary(todayLog)
  const habitLine = habits[0] || ''

  if (/你好|嗨|hello|hi/i.test(input)) {
    return `旅者你好，我是巨噬细胞导师。${habitLine} 有什么防癌或生活习惯的问题，尽管问我。`
  }
  if (/睡|熬夜|失眠/.test(input)) {
    const sleep = todayLog ? `你记录睡眠约 ${todayLog.sleepHours} 小时。` : ''
    return `${sleep}规律睡眠帮 DNA 修复与激素稳定，长期熬夜会扰乱生物钟、升高多种癌风险（国家癌症中心/WHO）。今晚试着固定入睡时间，哪怕只早半小时也是守护。`
  }
  if (/运动|锻炼|跑步|走路/.test(input)) {
    const ex = todayLog ? `你今天运动 ${todayLog.exerciseMinutes} 分钟。` : ''
    return `${ex}规律运动能降低全身慢性炎症，帮免疫监视更高效。快走、游泳、骑车都可以，量力而行并坚持。`
  }
  if (/吃|饮食|外卖|肉|菜|加工/.test(input)) {
    return `${habitLine} 防癌饮食要点：多蔬果全谷、少加工肉与红肉、限酒控糖。WHO/IARC 将加工肉列为一类致癌物。饮食是一环，还要配合运动与作息。`
  }
  if (/筛查|体检|检查/.test(input)) {
    return '常见筛查包括肠镜、低剂量 CT（肺癌高危）、乳腺钼靶、HPV 检测等。具体查什么、几岁开始，请结合年龄与危险因素，参考国家癌症中心指南并咨询医生。'
  }
  if (/抽烟|戒烟|烟|二手/.test(input)) {
    return '烟草是肺癌头号可控危险因素，二手烟同样有害。任何年龄戒烟都能降风险，肺功能会逐步恢复（WHO/中国吸烟危害健康报告）。有具体症状请就医评估。'
  }
  if (/癌|肿瘤|预防/.test(input)) {
    return `${habitLine} 防癌重在日常：均衡饮食、规律运动、充足睡眠、戒烟限酒，并按指南筛查。我不能替代医生诊断，有症状务必咨询正规医疗机构。`
  }
  return `${habitLine} 这是个好问题。我可以结合权威指南（国家癌症中心、WHO/IARC、NCCN 等）通俗解答；涉及个人症状或治疗，请务必咨询正规医生。`
}
