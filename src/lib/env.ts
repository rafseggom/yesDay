const readEnv = (value: string | undefined): string => value?.trim() ?? ''

export const supabaseUrl = readEnv(import.meta.env.VITE_SUPABASE_URL)
export const supabaseAnonKey = readEnv(import.meta.env.VITE_SUPABASE_ANON_KEY)
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

/** URL publica de una Edge Function (necesita VITE_SUPABASE_URL). */
export function getFunctionUrl(name: string): string | null {
  return supabaseUrl ? `${supabaseUrl.replace(/\/+$/, '')}/functions/v1/${name}` : null
}
