/**
 * Tipos de la base de datos de Supabase.
 *
 * Escritos a mano a partir de supabase/schema.sql. Si cambias el esquema,
 * actualiza este archivo (o genera uno nuevo con
 * `supabase gen types typescript --project-id <id> > src/lib/database.types.ts`).
 */

import type { AllergenCode } from '@/config/weddingConfig'

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type DayBOverride = 'auto' | 'on' | 'off'
export type TableShape = 'round' | 'rectangular'
export type BusDirectionDb = 'outbound' | 'return'

// Se usan alias de tipo (no interfaces) para que sean asignables a
// Record<string, unknown>, requisito de GenericSchema en supabase-js.
type WeddingConfigRow = {
  id: number
  wedding_date: string
  rsvp_deadline: string | null
  day_b_override: DayBOverride
  day_b_days_before: number
  table_finder_enabled: boolean
  gallery_enabled: boolean
  appearance: Json
  created_at: string
  updated_at: string
}

type TableRow = {
  id: string
  name: string
  shape: TableShape
  capacity: number
  position: number
  created_at: string
  updated_at: string
}

type BusRow = {
  id: string
  direction: BusDirectionDb
  name: string
  origin: string
  origin_lat: number | null
  origin_lng: number | null
  destination: string
  destination_lat: number | null
  destination_lng: number | null
  stops: BusStopDb[]
  departure_time: string
  capacity: number
  position: number
  created_at: string
  updated_at: string
}

type BusStopDb = {
  name: string
  address?: string | null
  lat?: number | null
  lng?: number | null
}

type MenuRow = {
  id: string
  name: string
  description: string | null
  position: number
  created_at: string
  updated_at: string
}

type DishRow = {
  id: string
  menu_id: string
  name: string
  description: string | null
  category: string | null
  position: number
  allergens: AllergenCode[]
  created_at: string
  updated_at: string
}

type GuestRow = {
  id: string
  full_name: string
  phone: string
  email: string | null
  attending: boolean | null
  companions: number
  menu_id: string | null
  allergies: string | null
  allergen_codes: AllergenCode[]
  bus_outbound_id: string | null
  bus_return_id: string | null
  table_id: string | null
  pin_hash: string | null
  pin_set_at: string | null
  pin_failed_attempts: number
  pin_locked_until: string | null
  reminder_sent_at: string | null
  created_at: string
  updated_at: string
}

type SongSuggestionRow = {
  id: string
  spotify_track_id: string
  track_name: string
  artist_names: string
  album_name: string | null
  album_image_url: string | null
  external_url: string | null
  duration_ms: number | null
  votes_count: number
  created_at: string
}

type SongVoteRow = {
  id: string
  song_id: string
  voter_token: string
  created_at: string
}

type TimeCapsuleMessageRow = {
  id: string
  name: string
  message: string
  created_at: string
}

type EventPhotoRow = {
  id: string
  storage_path: string
  width: number
  height: number
  mime_type: string
  size_bytes: number
  created_at: string
}

type SpotifyAuthRow = {
  id: number
  refresh_token: string
  access_token: string | null
  access_token_expires_at: string | null
  playlist_id: string | null
  playlist_url: string | null
  updated_at: string
}

export interface Database {
  public: {
    Tables: {
      wedding_config: {
        Row: WeddingConfigRow
        Insert: Partial<Omit<WeddingConfigRow, 'wedding_date'>> & { wedding_date: string }
        Update: Partial<WeddingConfigRow>
        Relationships: []
      }
      tables: {
        Row: TableRow
        Insert: Partial<Omit<TableRow, 'name'>> & { name: string }
        Update: Partial<TableRow>
        Relationships: []
      }
      buses: {
        Row: BusRow
        Insert: Partial<Omit<BusRow, 'direction' | 'name' | 'origin' | 'destination' | 'departure_time'>> & {
          direction: BusDirectionDb
          name: string
          origin: string
          destination: string
          departure_time: string
        }
        Update: Partial<BusRow>
        Relationships: []
      }
      menus: {
        Row: MenuRow
        Insert: Partial<Omit<MenuRow, 'name'>> & { name: string }
        Update: Partial<MenuRow>
        Relationships: []
      }
      dishes: {
        Row: DishRow
        Insert: Partial<Omit<DishRow, 'menu_id' | 'name'>> & {
          menu_id: string
          name: string
        }
        Update: Partial<DishRow>
        Relationships: []
      }
      guests: {
        Row: GuestRow
        Insert: Partial<Omit<GuestRow, 'full_name' | 'phone'>> & {
          full_name: string
          phone: string
        }
        Update: Partial<GuestRow>
        Relationships: []
      }
      song_suggestions: {
        Row: SongSuggestionRow
        Insert: Partial<Omit<SongSuggestionRow, 'spotify_track_id' | 'track_name' | 'artist_names'>> & {
          spotify_track_id: string
          track_name: string
          artist_names: string
        }
        Update: Partial<SongSuggestionRow>
        Relationships: []
      }
      song_votes: {
        Row: SongVoteRow
        Insert: Partial<Omit<SongVoteRow, 'song_id' | 'voter_token'>> & {
          song_id: string
          voter_token: string
        }
        Update: Partial<SongVoteRow>
        Relationships: []
      }
      time_capsule_messages: {
        Row: TimeCapsuleMessageRow
        Insert: Partial<Omit<TimeCapsuleMessageRow, 'name' | 'message'>> & {
          name: string
          message: string
        }
        Update: Partial<TimeCapsuleMessageRow>
        Relationships: []
      }
      event_photos: {
        Row: EventPhotoRow
        Insert: Partial<Omit<EventPhotoRow, 'storage_path' | 'width' | 'height' | 'mime_type' | 'size_bytes'>> & {
          storage_path: string
          width: number
          height: number
          mime_type: string
          size_bytes: number
        }
        Update: Partial<EventPhotoRow>
        Relationships: []
      }
      spotify_auth: {
        Row: SpotifyAuthRow
        Insert: Partial<Omit<SpotifyAuthRow, 'refresh_token'>> & { refresh_token: string }
        Update: Partial<SpotifyAuthRow>
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      is_admin: {
        Args: Record<string, never>
        Returns: boolean
      }
      wedding_date: {
        Args: Record<string, never>
        Returns: string
      }
      wedding_has_passed: {
        Args: Record<string, never>
        Returns: boolean
      }
      gallery_is_enabled: {
        Args: Record<string, never>
        Returns: boolean
      }
      table_finder_is_enabled: {
        Args: Record<string, never>
        Returns: boolean
      }
      day_b_is_active: {
        Args: Record<string, never>
        Returns: boolean
      }
      find_guest_table: {
        Args: { p_query: string }
        Returns: { guest_name: string; table_name: string; table_shape: TableShape }[]
      }
      add_song_suggestion: {
        Args: {
          p_spotify_track_id: string
          p_track_name: string
          p_artist_names: string
          p_album_name?: string | null
          p_album_image_url?: string | null
          p_external_url?: string | null
          p_duration_ms?: number | null
        }
        Returns: { song_id: string; already_exists: boolean }[]
      }
      vote_for_song: {
        Args: { p_song_id: string; p_voter_token: string }
        Returns: { votes_count: number; already_voted: boolean }[]
      }
      list_public_buses: {
        Args: Record<string, never>
        Returns: {
          bus_id: string
          direction: BusDirectionDb
          bus_name: string
          origin: string
          origin_lat: number | null
          origin_lng: number | null
          destination: string
          destination_lat: number | null
          destination_lng: number | null
          stops: BusStopDb[]
          departure_time: string
          capacity: number
          seats_used: number
          seats_left: number
          bus_position: number
        }[]
      }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

export type WeddingConfigRowDb = WeddingConfigRow
export type TableRowDb = TableRow
export type BusRowDb = BusRow
export type BusStopRowDb = BusStopDb
export type MenuRowDb = MenuRow
export type DishRowDb = DishRow
export type GuestRowDb = GuestRow
export type SongSuggestionRowDb = SongSuggestionRow
export type TimeCapsuleMessageRowDb = TimeCapsuleMessageRow
export type EventPhotoRowDb = EventPhotoRow
