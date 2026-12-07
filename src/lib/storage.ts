import type { FormState } from '../data/types'

export type HistoryEntry = {
  id: string
  calculatorId: string
  createdAt: string
  state: FormState
  rows: { id: string; value: number; unit: string }[]
}

export type Backup = {
  favorites: string[]
  history: HistoryEntry[]
}

export function mergeFavorites(local: readonly string[], remote: readonly string[]): string[] {
  return [...new Set([...remote, ...local])]
}

export function mergeHistory(local: readonly HistoryEntry[], remote: readonly HistoryEntry[]): HistoryEntry[] {
  const map = new Map<string, HistoryEntry>()
  for (const entry of [...remote, ...local]) map.set(entry.id, entry)
  return [...map.values()]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))
    .slice(0, 100)
}

export function resultSummary(rows: { id: string; value: number; unit: string }[], format: (n: number) => string): string {
  const primary = rows.filter((row) => row).slice(0, 2)
  return primary.map((row) => `${format(row.value)}${row.unit ? ' ' + row.unit : ''}`).join(' · ')
}
