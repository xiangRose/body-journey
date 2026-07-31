export interface DailyLifeLog {
  date: string
  dietNotes: string
  dietTags: string[]
  exerciseMinutes: number
  sedentaryHours: number
  sleepHours: number
  freeText: string
  reportedAt: string
}

export interface SpiritProfile {
  nickname: string
  logs: DailyLifeLog[]
  lastGreetingDate: string
}

export interface SpiritReply {
  summary: string
  hints: string[]
}

export const DIET_TAG_OPTIONS = [
  '蔬菜/全谷充足',
  '水果适量',
  '外卖/重油',
  '加工肉',
  '含糖饮料',
  '发酵食物',
  '清淡饮食'
] as const

export type DietTag = (typeof DIET_TAG_OPTIONS)[number]
