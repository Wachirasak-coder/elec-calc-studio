import type { SupabaseClient, Session } from '@supabase/supabase-js'
import type { HistoryEntry } from './storage'

let clientPromise: Promise<SupabaseClient | null> | null = null

export function cloudEnabled(): boolean {
  return Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
}

export async function getSupabase(): Promise<SupabaseClient | null> {
  if (!cloudEnabled()) return null
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(import.meta.env.VITE_SUPABASE_URL as string, import.meta.env.VITE_SUPABASE_ANON_KEY as string, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      }),
    )
  }
  return clientPromise
}

export async function sendMagicLink(email: string): Promise<void> {
  const client = await getSupabase()
  if (!client) return
  const { error } = await client.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin },
  })
  if (error) throw error
}

export async function signOutCloud(): Promise<void> {
  const client = await getSupabase()
  if (!client) return
  await client.auth.signOut()
}

export async function pullCloud(session: Session): Promise<{ favorites: string[]; history: HistoryEntry[] }> {
  const client = await getSupabase()
  if (!client) return { favorites: [], history: [] }
  const [favorites, history] = await Promise.all([
    client.from('favorites').select('calculator_id').eq('user_id', session.user.id),
    client.from('history_entries').select('client_id, calculator_id, inputs, results, created_at').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(100),
  ])
  if (favorites.error) throw favorites.error
  if (history.error) throw history.error
  return {
    favorites: (favorites.data ?? []).map((row) => String(row.calculator_id)),
    history: (history.data ?? []).map((row) => ({
      id: String(row.client_id),
      calculatorId: String(row.calculator_id),
      createdAt: String(row.created_at),
      state: row.inputs as HistoryEntry['state'],
      rows: row.results as HistoryEntry['rows'],
    })),
  }
}

export async function pushFavorite(session: Session, calculatorId: string): Promise<void> {
  const client = await getSupabase()
  if (!client) return
  const { error } = await client.from('favorites').upsert(
    { user_id: session.user.id, calculator_id: calculatorId },
    { onConflict: 'user_id,calculator_id' },
  )
  if (error) throw error
}

export async function deleteFavorite(session: Session, calculatorId: string): Promise<void> {
  const client = await getSupabase()
  if (!client) return
  const { error } = await client.from('favorites').delete().eq('user_id', session.user.id).eq('calculator_id', calculatorId)
  if (error) throw error
}

export async function pushHistory(session: Session, entry: HistoryEntry): Promise<void> {
  const client = await getSupabase()
  if (!client) return
  const { error } = await client.from('history_entries').upsert(
    {
      user_id: session.user.id,
      client_id: entry.id,
      calculator_id: entry.calculatorId,
      inputs: entry.state,
      results: entry.rows,
      created_at: entry.createdAt,
    },
    { onConflict: 'user_id,client_id' },
  )
  if (error) throw error
}

export async function clearCloud(session: Session, table: 'favorites' | 'history_entries'): Promise<void> {
  const client = await getSupabase()
  if (!client) return
  const { error } = await client.from(table).delete().eq('user_id', session.user.id)
  if (error) throw error
}

export async function deleteHistory(session: Session, clientId: string): Promise<void> {
  const client = await getSupabase()
  if (!client) return
  const { error } = await client.from('history_entries').delete().eq('user_id', session.user.id).eq('client_id', clientId)
  if (error) throw error
}
