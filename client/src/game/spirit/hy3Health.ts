export interface Hy3Health {
  ok: boolean
  configured: boolean
  model: string
}

export async function fetchHy3Health(): Promise<Hy3Health | null> {
  try {
    const res = await fetch('/api/health', { signal: AbortSignal.timeout(3000) })
    if (!res.ok) return null
    return (await res.json()) as Hy3Health
  } catch {
    return null
  }
}
