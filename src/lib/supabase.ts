import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database.types'
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from '@/lib/env'

/**
 * Cliente publico de Supabase (clave anon, protegido por RLS).
 * Es null si faltan las variables de entorno para que la web pueda seguir
 * renderizando y las acciones que dependen de red muestren su error.
 */
export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl, supabaseAnonKey)
  : null
