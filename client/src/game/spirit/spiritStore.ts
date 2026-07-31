import type { DailyLifeLog, SpiritProfile } from './spiritTypes'
import { todayKey } from '../dateKey'
import { bumpSpirit } from './spiritBus'

const STORAGE_KEY = 'body-journey-spirit-v1'

function defaultProfile(): SpiritProfile {
  return {
    nickname: '',
    logs: [],
    lastGreetingDate: ''
  }
}

export function loadSpiritProfile(): SpiritProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultProfile()
    return { ...defaultProfile(), ...JSON.parse(raw) }
  } catch {
    return defaultProfile()
  }
}

export function saveSpiritProfile(profile: SpiritProfile): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
  bumpSpirit()
}

export function getTodayLog(profile: SpiritProfile): DailyLifeLog | null {
  const key = todayKey()
  return profile.logs.find((l) => l.date === key) ?? null
}

export function hasReportedToday(profile: SpiritProfile): boolean {
  return getTodayLog(profile) !== null
}

export function upsertTodayLog(profile: SpiritProfile, log: Omit<DailyLifeLog, 'date' | 'reportedAt'>): SpiritProfile {
  const date = todayKey()
  const entry: DailyLifeLog = {
    ...log,
    date,
    reportedAt: new Date().toISOString()
  }
  const logs = profile.logs.filter((l) => l.date !== date)
  logs.unshift(entry)
  return { ...profile, logs: logs.slice(0, 30) }
}

export function markGreetedToday(profile: SpiritProfile): SpiritProfile {
  return { ...profile, lastGreetingDate: todayKey() }
}
