-- =============================================================================
-- Brindis · Esquema de base de datos para Supabase (PostgreSQL 15+)
-- =============================================================================
-- Cómo aplicar:
--   1. Crea un proyecto en https://supabase.com.
--   2. Abre SQL Editor > New query, pega este archivo completo y ejecútalo.
--   3. Es idempotente: puedes volver a ejecutarlo tras actualizarlo.
--
-- Modelo de seguridad:
--   - RLS activado en todas las tablas.
--   - anon (invitados sin sesión): solo lee datos públicos y escribe a través
--     de funciones RPC controladas (o columnas muy limitadas).
--   - authenticated = administradores. El registro público debe estar
--     deshabilitado en Supabase Auth y las cuentas se crean a mano.
--   - service_role (Edge Functions): acceso total, se usa solo en servidor.
--
-- Las fechas semilla (04/09/2027 y 31/07/2027) son PLACEHOLDER: ajústalas aquí
-- y en src/config/weddingConfig.ts antes de publicar. Si la fila ya existe,
-- actualízala con:
--   update public.wedding_config
--   set wedding_date = '2027-09-04T18:00:00+02:00',
--       rsvp_deadline = '2027-07-31T23:59:59+02:00'
--   where id = 1;
-- =============================================================================

begin;

-- =============================================================================
-- 1. Funciones de utilidad general
-- =============================================================================

-- Mantiene actualizada la columna updated_at en cada UPDATE.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =============================================================================
-- 2. Tablas
-- =============================================================================

-- 2.1 Configuración única de la boda (fila id = 1). Controla los modos que
-- activa o desactiva el panel de administración y las fechas que usan las
-- políticas RLS y las Edge Functions.
create table if not exists public.wedding_config (
  id smallint primary key default 1 check (id = 1),
  wedding_date timestamptz not null,
  rsvp_deadline timestamptz,
  day_b_override text not null default 'auto'
    check (day_b_override in ('auto', 'on', 'off')),
  day_b_days_before smallint not null default 7
    check (day_b_days_before between 0 and 60),
  table_finder_enabled boolean not null default false,
  gallery_enabled boolean not null default false,
  appearance jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.wedding_config add column if not exists appearance jsonb
  not null default '{}'::jsonb;

comment on table public.wedding_config is
  'Configuración única de la boda (id = 1): fecha, límites de fecha, modos y aspecto editables desde /admin.';
comment on column public.wedding_config.day_b_override is
  'auto = 7 días antes de la boda; on / off = forzado desde el panel.';
comment on column public.wedding_config.appearance is
  'Aspecto público: paleta de colores, tipografías y URL de la foto de portada (JSON normalizado en src/lib/appearance.ts).';

-- 2.2 Mesas del banquete.
create table if not exists public.tables (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
    check (char_length(btrim(name)) between 1 and 60),
  shape text not null default 'round'
    check (shape in ('round', 'rectangular')),
  capacity smallint not null default 8
    check (capacity between 1 and 40),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.3 Autobuses de ida y vuelta. Se gestionan desde la pestaña Autobuses
-- del panel. Las plazas ocupadas se calculan sumando 1 + acompañantes de
-- cada invitado confirmado que tenga asignado el autobús.
create table if not exists public.buses (
  id uuid primary key default gen_random_uuid(),
  direction text not null
    check (direction in ('outbound', 'return')),
  name text not null
    check (char_length(btrim(name)) between 1 and 80),
  origin text not null
    check (char_length(btrim(origin)) between 1 and 300),
  origin_lat double precision
    check (origin_lat is null or origin_lat between -90 and 90),
  origin_lng double precision
    check (origin_lng is null or origin_lng between -180 and 180),
  destination text not null
    check (char_length(btrim(destination)) between 1 and 300),
  destination_lat double precision
    check (destination_lat is null or destination_lat between -90 and 90),
  destination_lng double precision
    check (destination_lng is null or destination_lng between -180 and 180),
  -- Paradas intermedias: array JSON de { name, address, lat, lng }.
  stops jsonb not null default '[]'::jsonb
    constraint buses_stops_array_check check (jsonb_typeof(stops) = 'array'),
  departure_time text not null
    check (departure_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  capacity smallint not null default 50
    check (capacity between 1 and 300),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Bases creadas con el esquema anterior de autobuses: añadir coordenadas y
-- convertir stops de text[] a JSONB con objetos de ubicación.
alter table public.buses add column if not exists origin_lat double precision
  check (origin_lat is null or origin_lat between -90 and 90);
alter table public.buses add column if not exists origin_lng double precision
  check (origin_lng is null or origin_lng between -180 and 180);
alter table public.buses add column if not exists destination_lat double precision
  check (destination_lat is null or destination_lat between -90 and 90);
alter table public.buses add column if not exists destination_lng double precision
  check (destination_lng is null or destination_lng between -180 and 180);

-- Bases anteriores: permitir hasta 300 caracteres en origen/destino (el
-- nombre combinado con la dirección puede superar los 160 antiguos).
alter table public.buses drop constraint if exists buses_origin_check;
alter table public.buses add constraint buses_origin_check
  check (char_length(btrim(origin)) between 1 and 300);
alter table public.buses drop constraint if exists buses_destination_check;
alter table public.buses add constraint buses_destination_check
  check (char_length(btrim(destination)) between 1 and 300);

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'buses'
      and column_name = 'stops'
      and data_type = 'ARRAY'
  ) then
    alter table public.buses add column if not exists stops_json jsonb
      not null default '[]'::jsonb;
    update public.buses b
      set stops_json = coalesce(
        (
          select jsonb_agg(
            jsonb_build_object('name', s, 'address', null, 'lat', null, 'lng', null)
          )
          from unnest(b.stops) as s
        ),
        '[]'::jsonb
      );
    alter table public.buses drop column stops;
    alter table public.buses rename column stops_json to stops;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'buses_stops_array_check'
      and conrelid = 'public.buses'::regclass
  ) then
    alter table public.buses add constraint buses_stops_array_check
      check (jsonb_typeof(stops) = 'array');
  end if;
end;
$$;

create unique index if not exists buses_direction_name_unique_idx
  on public.buses (direction, lower(btrim(name)));
create index if not exists buses_direction_position_idx
  on public.buses (direction, position, departure_time);

-- 2.4 Menús del banquete. Se gestionan desde la pestaña Menús del panel.
create table if not exists public.menus (
  id uuid primary key default gen_random_uuid(),
  name text not null
    check (char_length(btrim(name)) between 1 and 80),
  description text
    check (description is null or char_length(description) <= 400),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists menus_name_unique_idx
  on public.menus (lower(btrim(name)));

-- 2.5 Platos de cada menú. Los alérgenos se guardan como códigos del
-- catálogo común (EU-14); la lista debe coincidir con
-- weddingConfig.menu.allergens y con src/lib/allergens.ts.
create table if not exists public.dishes (
  id uuid primary key default gen_random_uuid(),
  menu_id uuid not null references public.menus(id) on delete cascade,
  name text not null
    check (char_length(btrim(name)) between 1 and 120),
  description text
    check (description is null or char_length(description) <= 400),
  category text
    check (category is null or char_length(btrim(category)) between 1 and 60),
  position integer not null default 0,
  allergens text[] not null default '{}'::text[]
    check (
      (cardinality(allergens) = 0 or array_ndims(allergens) = 1)
      and array_position(allergens, null) is null
      and allergens <@ array[
        'gluten',
        'crustaceans',
        'egg',
        'fish',
        'peanuts',
        'soy',
        'milk',
        'nuts',
        'celery',
        'mustard',
        'sesame',
        'sulphites',
        'lupin',
        'molluscs'
      ]::text[]
    ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists dishes_menu_id_idx on public.dishes (menu_id, position);

-- 2.6 Invitados. El teléfono se guarda normalizado a dígitos (9 a 15).
-- El PIN nunca se guarda en claro: pin_hash lo calcula la Edge Function
-- rsvp-auth (PBKDF2). Un invitado sin pin_hash aún no ha elegido PIN.
create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null
    check (char_length(btrim(full_name)) between 2 and 120),
  phone text not null unique
    check (phone ~ '^[0-9]{9,15}$'),
  email text
    check (
      email is null
      or (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
    ),
  attending boolean,
  companions smallint not null default 0
    check (companions between 0 and 10),
  menu_id uuid references public.menus(id) on delete set null,
  allergies text
    check (allergies is null or char_length(allergies) <= 500),
  allergen_codes text[] not null default '{}'::text[]
    check (
      (cardinality(allergen_codes) = 0 or array_ndims(allergen_codes) = 1)
      and array_position(allergen_codes, null) is null
      and allergen_codes <@ array[
        'gluten',
        'crustaceans',
        'egg',
        'fish',
        'peanuts',
        'soy',
        'milk',
        'nuts',
        'celery',
        'mustard',
        'sesame',
        'sulphites',
        'lupin',
        'molluscs'
      ]::text[]
    ),
  bus_outbound_id uuid references public.buses(id) on delete set null,
  bus_return_id uuid references public.buses(id) on delete set null,
  table_id uuid references public.tables(id) on delete set null,
  pin_hash text,
  pin_set_at timestamptz,
  pin_failed_attempts smallint not null default 0
    check (pin_failed_attempts >= 0),
  pin_locked_until timestamptz,
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Bases ya creadas con el esquema anterior: añadir menu_id y las FK de
-- autobús antes de migrar los antiguos valores (ver sección 8).
alter table public.guests add column if not exists menu_id uuid
  references public.menus(id) on delete set null;
alter table public.guests add column if not exists allergen_codes text[]
  not null default '{}'::text[];
alter table public.guests add column if not exists bus_outbound_id uuid
  references public.buses(id) on delete set null;
alter table public.guests add column if not exists bus_return_id uuid
  references public.buses(id) on delete set null;

comment on table public.guests is
  'Invitados. Sin acceso para anon: el invitado solo lee y edita su fila mediante la Edge Function rsvp con su token de sesión.';
comment on column public.guests.menu_id is
  'Menú elegido por el invitado (FK a public.menus). NULL = sin menú o no asiste.';
comment on column public.guests.allergen_codes is
  'Alérgenos marcados por el invitado (códigos EU-14). Se combinan con el texto libre de allergies.';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'guests_allergen_codes_check'
      and conrelid = 'public.guests'::regclass
  ) then
    alter table public.guests add constraint guests_allergen_codes_check
      check (
        (cardinality(allergen_codes) = 0 or array_ndims(allergen_codes) = 1)
        and array_position(allergen_codes, null) is null
        and allergen_codes <@ array[
          'gluten',
          'crustaceans',
          'egg',
          'fish',
          'peanuts',
          'soy',
          'milk',
          'nuts',
          'celery',
          'mustard',
          'sesame',
          'sulphites',
          'lupin',
          'molluscs'
        ]::text[]
      );
  end if;
end;
$$;
comment on column public.guests.bus_outbound_id is
  'Autobús de ida elegido (FK a public.buses, direction = outbound). NULL = sin bus de ida.';
comment on column public.guests.bus_return_id is
  'Autobús de vuelta elegido (FK a public.buses, direction = return). NULL = sin bus de vuelta.';
comment on column public.guests.attending is
  'NULL = pendiente de confirmar; true = asistirá; false = no asistirá.';

create index if not exists guests_table_id_idx on public.guests (table_id);
create index if not exists guests_menu_id_idx on public.guests (menu_id);
create index if not exists guests_bus_outbound_id_idx on public.guests (bus_outbound_id);
create index if not exists guests_bus_return_id_idx on public.guests (bus_return_id);
create index if not exists guests_attending_idx on public.guests (attending);
create index if not exists guests_pin_locked_until_idx on public.guests (pin_locked_until)
  where pin_locked_until is not null;

-- 2.4 Canciones propuestas para la playlist. votes_count es una caché
-- denormalizada que mantiene el trigger de song_votes.
create table if not exists public.song_suggestions (
  id uuid primary key default gen_random_uuid(),
  spotify_track_id text not null unique
    check (spotify_track_id ~ '^[A-Za-z0-9]{22}$'),
  track_name text not null
    check (char_length(btrim(track_name)) between 1 and 300),
  artist_names text not null
    check (char_length(btrim(artist_names)) between 1 and 300),
  album_name text
    check (album_name is null or char_length(album_name) <= 300),
  album_image_url text
    check (album_image_url is null or album_image_url ~ '^https://'),
  external_url text
    check (external_url is null or external_url ~ '^https://'),
  duration_ms integer
    check (duration_ms is null or duration_ms between 0 and 3600000),
  votes_count integer not null default 0
    check (votes_count >= 0),
  created_at timestamptz not null default now()
);

create index if not exists song_suggestions_votes_idx
  on public.song_suggestions (votes_count desc, created_at asc);

-- 2.5 Votos por canción. voter_token es un identificador aleatorio que genera
-- el navegador del invitado y guarda en localStorage. Nunca es legible por anon.
create table if not exists public.song_votes (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.song_suggestions(id) on delete cascade,
  voter_token text not null
    check (voter_token ~ '^[A-Za-z0-9_-]{8,64}$'),
  created_at timestamptz not null default now(),
  unique (song_id, voter_token)
);

create index if not exists song_votes_song_id_idx on public.song_votes (song_id);

-- 2.6 Cápsula del tiempo. Solo INSERT público; la lectura se desbloquea
-- para administradores cuando la fecha actual supera wedding_date.
create table if not exists public.time_capsule_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null
    check (char_length(btrim(name)) between 1 and 80),
  message text not null
    check (char_length(btrim(message)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists time_capsule_messages_created_at_idx
  on public.time_capsule_messages (created_at desc);

-- 2.7 Metadatos de las fotos del álbum colaborativo. El archivo vive en el
-- bucket público event-photos de Supabase Storage; storage_path es la ruta
-- del objeto dentro del bucket (por ejemplo: 2027-09-04/uuid.jpg).
create table if not exists public.event_photos (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique
    check (
      char_length(storage_path) between 5 and 200
      and storage_path ~ '^[A-Za-z0-9][A-Za-z0-9/_-]*\.(jpg|jpeg|png|webp|heic|heif)$'
    ),
  width integer not null check (width between 1 and 20000),
  height integer not null check (height between 1 and 20000),
  mime_type text not null
    check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif')),
  size_bytes integer not null check (size_bytes between 1 and 15728640),
  created_at timestamptz not null default now()
);

create index if not exists event_photos_created_at_idx
  on public.event_photos (created_at desc);

-- 2.8 Tokens OAuth de Spotify del panel (Authorization Code + PKCE).
-- Sin políticas RLS: solo service_role (Edge Functions) puede leerlos.
create table if not exists public.spotify_auth (
  id smallint primary key default 1 check (id = 1),
  refresh_token text not null,
  access_token text,
  access_token_expires_at timestamptz,
  playlist_id text,
  playlist_url text,
  updated_at timestamptz not null default now()
);

comment on table public.spotify_auth is
  'Tokens OAuth de Spotify. RLS sin políticas: solo accesible con service_role desde Edge Functions.';

-- =============================================================================
-- 3. Funciones auxiliares para RLS y lógica de negocio
-- =============================================================================

-- Cualquier usuario autenticado es administrador (el registro público está
-- deshabilitado en Supabase Auth).
create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select auth.uid() is not null;
$$;

create or replace function public.wedding_date()
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select c.wedding_date from public.wedding_config c where c.id = 1;
$$;

create or replace function public.wedding_has_passed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(now() >= public.wedding_date(), false);
$$;

create or replace function public.gallery_is_enabled()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select c.gallery_enabled from public.wedding_config c where c.id = 1),
    false
  );
$$;

create or replace function public.table_finder_is_enabled()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select c.table_finder_enabled from public.wedding_config c where c.id = 1),
    false
  );
$$;

-- Modo Día B: forzado con day_b_override o automático cuando faltan
-- day_b_days_before días (7 por defecto) o menos para la boda.
create or replace function public.day_b_is_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select case c.day_b_override
        when 'on' then true
        when 'off' then false
        else now() >= c.wedding_date - make_interval(days => c.day_b_days_before)
      end
      from public.wedding_config c
      where c.id = 1
    ),
    false
  );
$$;

-- =============================================================================
-- 4. Triggers
-- =============================================================================

drop trigger if exists wedding_config_set_updated_at on public.wedding_config;
create trigger wedding_config_set_updated_at
  before update on public.wedding_config
  for each row execute function public.set_updated_at();

drop trigger if exists tables_set_updated_at on public.tables;
create trigger tables_set_updated_at
  before update on public.tables
  for each row execute function public.set_updated_at();

drop trigger if exists buses_set_updated_at on public.buses;
create trigger buses_set_updated_at
  before update on public.buses
  for each row execute function public.set_updated_at();

drop trigger if exists menus_set_updated_at on public.menus;
create trigger menus_set_updated_at
  before update on public.menus
  for each row execute function public.set_updated_at();

drop trigger if exists dishes_set_updated_at on public.dishes;
create trigger dishes_set_updated_at
  before update on public.dishes
  for each row execute function public.set_updated_at();

drop trigger if exists guests_set_updated_at on public.guests;
create trigger guests_set_updated_at
  before update on public.guests
  for each row execute function public.set_updated_at();

-- Control de aforo de autobuses: bloquea la fila del autobús y comprueba
-- que quepan el invitado y sus acompañantes antes de guardar. El bloqueo
-- evita sobreventa si dos invitados reservan a la vez.
create or replace function public.enforce_bus_capacity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_capacity integer;
  v_direction text;
  v_used integer;
  v_seats integer := 1 + greatest(coalesce(new.companions, 0), 0);
begin
  if new.attending is not true then
    return new;
  end if;

  if new.bus_outbound_id is not null then
    select b.capacity, b.direction into v_capacity, v_direction
      from public.buses b
      where b.id = new.bus_outbound_id
      for update;
    if v_capacity is null or v_direction <> 'outbound' then
      raise exception 'invalid_bus' using errcode = 'P0001';
    end if;
    select coalesce(sum(1 + g.companions), 0)::integer into v_used
      from public.guests g
      where g.id <> new.id
        and g.attending is true
        and g.bus_outbound_id = new.bus_outbound_id;
    if v_used + v_seats > v_capacity then
      raise exception 'bus_full' using errcode = 'P0001';
    end if;
  end if;

  if new.bus_return_id is not null then
    select b.capacity, b.direction into v_capacity, v_direction
      from public.buses b
      where b.id = new.bus_return_id
      for update;
    if v_capacity is null or v_direction <> 'return' then
      raise exception 'invalid_bus' using errcode = 'P0001';
    end if;
    select coalesce(sum(1 + g.companions), 0)::integer into v_used
      from public.guests g
      where g.id <> new.id
        and g.attending is true
        and g.bus_return_id = new.bus_return_id;
    if v_used + v_seats > v_capacity then
      raise exception 'bus_full' using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guests_enforce_bus_capacity on public.guests;
create trigger guests_enforce_bus_capacity
  before insert or update of attending, companions, bus_outbound_id, bus_return_id on public.guests
  for each row execute function public.enforce_bus_capacity();

-- Protege la edición de autobuses: no permite bajar la capacidad por debajo
-- de las plazas ya ocupadas ni cambiar de trayecto si tiene invitados.
create or replace function public.enforce_bus_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_used integer;
  v_in_use boolean;
begin
  select exists (
    select 1 from public.guests g
    where g.bus_outbound_id = old.id or g.bus_return_id = old.id
  ) into v_in_use;

  if new.direction <> old.direction and v_in_use then
    raise exception 'bus_in_use' using errcode = 'P0001';
  end if;

  if new.capacity < old.capacity or new.direction <> old.direction then
    select coalesce(sum(1 + g.companions), 0)::integer into v_used
      from public.guests g
      where g.attending is true
        and (g.bus_outbound_id = old.id or g.bus_return_id = old.id);
    if new.capacity < v_used then
      raise exception 'capacity_below_used' using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists buses_enforce_limits on public.buses;
create trigger buses_enforce_limits
  before update of direction, capacity on public.buses
  for each row execute function public.enforce_bus_limits();

drop trigger if exists spotify_auth_set_updated_at on public.spotify_auth;
create trigger spotify_auth_set_updated_at
  before update on public.spotify_auth
  for each row execute function public.set_updated_at();

-- Incrementa votes_count cuando entra un voto nuevo. No se decrementa al
-- borrar votos sueltos porque los votos solo se eliminan en cascada al
-- borrar la canción completa (y entonces la fila ya no existe).
create or replace function public.sync_song_votes_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.song_suggestions
    set votes_count = votes_count + 1
    where id = new.song_id;
  return new;
end;
$$;

drop trigger if exists song_votes_sync_count on public.song_votes;
create trigger song_votes_sync_count
  after insert on public.song_votes
  for each row execute function public.sync_song_votes_count();

-- =============================================================================
-- 5. Funciones RPC públicas (SECURITY DEFINER)
-- =============================================================================

-- 5.1 Buscador de mesa. Devuelve como máximo 5 coincidencias y solo cuando
-- el buscador está activado. Escapa los comodines de ILIKE para que una
-- búsqueda con % o _ no liste a todos los invitados.
create or replace function public.find_guest_table(p_query text)
returns table (guest_name text, table_name text, table_shape text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_query text := btrim(coalesce(p_query, ''));
  v_digits text := regexp_replace(coalesce(p_query, ''), '[^0-9]', '', 'g');
  v_pattern text;
begin
  if not public.table_finder_is_enabled() then
    return;
  end if;

  if char_length(v_query) < 3 and char_length(v_digits) < 6 then
    return;
  end if;

  v_pattern := '%' || replace(replace(replace(v_query, '\', '\\'), '%', '\%'), '_', '\_') || '%';

  return query
    select g.full_name, t.name, t.shape
    from public.guests g
    join public.tables t on t.id = g.table_id
    where g.attending is true
      and (
        (char_length(v_query) >= 3 and g.full_name ilike v_pattern escape '\')
        or (char_length(v_digits) >= 6 and g.phone like '%' || right(v_digits, 9) || '%')
      )
    order by g.full_name
    limit 5;
end;
$$;

comment on function public.find_guest_table(text) is
  'Buscador público de mesa: nombre (mínimo 3 caracteres) o teléfono (mínimo 6 dígitos).';

-- 5.2 Añadir una canción. Evita duplicados por spotify_track_id: si ya
-- existe devuelve su id con already_exists = true.
create or replace function public.add_song_suggestion(
  p_spotify_track_id text,
  p_track_name text,
  p_artist_names text,
  p_album_name text default null,
  p_album_image_url text default null,
  p_external_url text default null,
  p_duration_ms integer default null
)
returns table (song_id uuid, already_exists boolean)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_spotify_track_id is null or p_spotify_track_id !~ '^[A-Za-z0-9]{22}$' then
    raise exception 'invalid_spotify_track_id' using errcode = '22023';
  end if;

  if p_track_name is null or char_length(btrim(p_track_name)) not between 1 and 300 then
    raise exception 'invalid_track_name' using errcode = '22023';
  end if;

  if p_artist_names is null or char_length(btrim(p_artist_names)) not between 1 and 300 then
    raise exception 'invalid_artist_names' using errcode = '22023';
  end if;

  if p_album_image_url is not null and p_album_image_url !~ '^https://' then
    raise exception 'invalid_album_image_url' using errcode = '22023';
  end if;

  if p_external_url is not null and p_external_url !~ '^https://' then
    raise exception 'invalid_external_url' using errcode = '22023';
  end if;

  if p_duration_ms is not null and (p_duration_ms < 0 or p_duration_ms > 3600000) then
    raise exception 'invalid_duration' using errcode = '22023';
  end if;

  insert into public.song_suggestions (
    spotify_track_id,
    track_name,
    artist_names,
    album_name,
    album_image_url,
    external_url,
    duration_ms
  )
  values (
    p_spotify_track_id,
    left(btrim(p_track_name), 300),
    left(btrim(p_artist_names), 300),
    nullif(left(btrim(coalesce(p_album_name, '')), 300), ''),
    p_album_image_url,
    p_external_url,
    p_duration_ms
  )
  on conflict (spotify_track_id) do nothing
  returning id into v_id;

  if v_id is not null then
    return query select v_id, false;
    return;
  end if;

  select s.id into v_id
    from public.song_suggestions s
    where s.spotify_track_id = p_spotify_track_id;

  return query select v_id, true;
end;
$$;

comment on function public.add_song_suggestion(text, text, text, text, text, text, integer) is
  'Añade una canción a la lista. Devuelve already_exists = true si ya estaba (sin duplicar).';

-- 5.3 Votar una canción. Un voto por canción y voter_token (idempotente).
create or replace function public.vote_for_song(p_song_id uuid, p_voter_token text)
returns table (votes_count integer, already_voted boolean)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_vote_id uuid;
  v_count integer;
begin
  if p_song_id is null then
    raise exception 'invalid_song_id' using errcode = '22023';
  end if;

  if p_voter_token is null or p_voter_token !~ '^[A-Za-z0-9_-]{8,64}$' then
    raise exception 'invalid_voter_token' using errcode = '22023';
  end if;

  if not exists (select 1 from public.song_suggestions s where s.id = p_song_id) then
    raise exception 'song_not_found' using errcode = 'P0002';
  end if;

  insert into public.song_votes (song_id, voter_token)
  values (p_song_id, p_voter_token)
  on conflict (song_id, voter_token) do nothing
  returning id into v_vote_id;

  select s.votes_count into v_count
    from public.song_suggestions s
    where s.id = p_song_id;

  return query select v_count, (v_vote_id is null);
end;
$$;

comment on function public.vote_for_song(uuid, text) is
  'Registra un voto por voter_token. Devuelve el total actualizado y si el voto ya existía.';

-- 5.4 Autobuses públicos con plazas ocupadas y libres. No expone datos de
-- invitados: solo el agregado de plazas (1 + acompañantes por reserva).
drop function if exists public.list_public_buses();
create function public.list_public_buses()
returns table (
  bus_id uuid,
  direction text,
  bus_name text,
  origin text,
  origin_lat double precision,
  origin_lng double precision,
  destination text,
  destination_lat double precision,
  destination_lng double precision,
  stops jsonb,
  departure_time text,
  capacity smallint,
  seats_used integer,
  seats_left integer,
  bus_position integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    b.id as bus_id,
    b.direction,
    b.name as bus_name,
    b.origin,
    b.origin_lat,
    b.origin_lng,
    b.destination,
    b.destination_lat,
    b.destination_lng,
    b.stops,
    b.departure_time,
    b.capacity,
    coalesce(u.seats_used, 0)::integer as seats_used,
    greatest(b.capacity - coalesce(u.seats_used, 0), 0)::integer as seats_left,
    b.position as bus_position
  from public.buses b
  left join (
    select usage.bus_id, sum(1 + g.companions)::integer as seats_used
    from public.guests g
    cross join lateral (
      values (g.bus_outbound_id), (g.bus_return_id)
    ) as usage(bus_id)
    where g.attending is true
      and usage.bus_id is not null
    group by usage.bus_id
  ) u on u.bus_id = b.id
  order by
    case b.direction when 'outbound' then 0 else 1 end,
    b.position,
    b.departure_time,
    b.name;
$$;

comment on function public.list_public_buses() is
  'Autobuses de ida y vuelta con plazas ocupadas y libres para la web pública.';

-- =============================================================================
-- 6. Row Level Security
-- =============================================================================

alter table public.wedding_config enable row level security;
alter table public.tables enable row level security;
alter table public.buses enable row level security;
alter table public.menus enable row level security;
alter table public.dishes enable row level security;
alter table public.guests enable row level security;
alter table public.song_suggestions enable row level security;
alter table public.song_votes enable row level security;
alter table public.time_capsule_messages enable row level security;
alter table public.event_photos enable row level security;
alter table public.spotify_auth enable row level security;

-- 6.1 wedding_config: lectura pública; solo administradores pueden editar.
drop policy if exists wedding_config_public_read on public.wedding_config;
create policy wedding_config_public_read
  on public.wedding_config for select
  to anon, authenticated
  using (true);

drop policy if exists wedding_config_admin_update on public.wedding_config;
create policy wedding_config_admin_update
  on public.wedding_config for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin() and id = 1);

-- 6.2 tables y guests: acceso exclusivo de administradores.
drop policy if exists tables_admin_all on public.tables;
create policy tables_admin_all
  on public.tables for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 6.2b buses, menus y dishes: lectura pública para la web; solo
-- administradores pueden crear, editar, reordenar o eliminar.
drop policy if exists buses_public_read on public.buses;
create policy buses_public_read
  on public.buses for select
  to anon, authenticated
  using (true);

drop policy if exists buses_admin_all on public.buses;
create policy buses_admin_all
  on public.buses for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists menus_public_read on public.menus;
create policy menus_public_read
  on public.menus for select
  to anon, authenticated
  using (true);

drop policy if exists menus_admin_all on public.menus;
create policy menus_admin_all
  on public.menus for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists dishes_public_read on public.dishes;
create policy dishes_public_read
  on public.dishes for select
  to anon, authenticated
  using (true);

drop policy if exists dishes_admin_all on public.dishes;
create policy dishes_admin_all
  on public.dishes for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists guests_admin_all on public.guests;
create policy guests_admin_all
  on public.guests for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 6.3 song_suggestions: lectura pública; los administradores pueden
-- moderar (editar metadatos o eliminar canciones).
drop policy if exists song_suggestions_public_read on public.song_suggestions;
create policy song_suggestions_public_read
  on public.song_suggestions for select
  to anon, authenticated
  using (true);

drop policy if exists song_suggestions_admin_update on public.song_suggestions;
create policy song_suggestions_admin_update
  on public.song_suggestions for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists song_suggestions_admin_delete on public.song_suggestions;
create policy song_suggestions_admin_delete
  on public.song_suggestions for delete
  to authenticated
  using (public.is_admin());

-- 6.4 song_votes: solo lectura para administradores. Las inserciones pasan
-- siempre por public.vote_for_song().
drop policy if exists song_votes_admin_read on public.song_votes;
create policy song_votes_admin_read
  on public.song_votes for select
  to authenticated
  using (public.is_admin());

-- 6.5 time_capsule_messages: INSERT público; lectura y borrado solo para
-- administradores y solo cuando la boda ya ha pasado.
drop policy if exists time_capsule_public_insert on public.time_capsule_messages;
create policy time_capsule_public_insert
  on public.time_capsule_messages for insert
  to anon, authenticated
  with check (
    char_length(btrim(name)) between 1 and 80
    and char_length(btrim(message)) between 1 and 1000
  );

drop policy if exists time_capsule_admin_read_after_wedding on public.time_capsule_messages;
create policy time_capsule_admin_read_after_wedding
  on public.time_capsule_messages for select
  to authenticated
  using (public.is_admin() and public.wedding_has_passed());

drop policy if exists time_capsule_admin_delete_after_wedding on public.time_capsule_messages;
create policy time_capsule_admin_delete_after_wedding
  on public.time_capsule_messages for delete
  to authenticated
  using (public.is_admin() and public.wedding_has_passed());

-- 6.6 event_photos: visibles y editables solo mientras el álbum está
-- activado; los administradores siempre pueden verlas y borrarlas.
drop policy if exists event_photos_public_read on public.event_photos;
create policy event_photos_public_read
  on public.event_photos for select
  to anon, authenticated
  using (public.gallery_is_enabled() or public.is_admin());

drop policy if exists event_photos_public_insert on public.event_photos;
create policy event_photos_public_insert
  on public.event_photos for insert
  to anon, authenticated
  with check (public.gallery_is_enabled());

drop policy if exists event_photos_admin_delete on public.event_photos;
create policy event_photos_admin_delete
  on public.event_photos for delete
  to authenticated
  using (public.is_admin());

-- 6.7 spotify_auth: RLS activado sin políticas = solo service_role.

-- =============================================================================
-- 7. Permisos (defensa en profundidad sobre los privilegios por defecto)
-- =============================================================================

revoke all on table
  public.wedding_config,
  public.tables,
  public.buses,
  public.menus,
  public.dishes,
  public.guests,
  public.song_suggestions,
  public.song_votes,
  public.time_capsule_messages,
  public.event_photos,
  public.spotify_auth
from anon, authenticated;

-- wedding_config: lectura pública y edición de columnas concretas por admin.
grant select on table public.wedding_config to anon, authenticated;
grant update (
  wedding_date,
  rsvp_deadline,
  day_b_override,
  day_b_days_before,
  table_finder_enabled,
  gallery_enabled,
  appearance
) on table public.wedding_config to authenticated;

-- tables y guests: solo administradores.
grant select, insert, update, delete on table public.tables to authenticated;
grant select, insert, update, delete on table public.guests to authenticated;

-- buses, menus y dishes: lectura pública para la web; gestión solo
-- administradores (los permisos de escritura quedan limitados por RLS).
grant select on table public.buses to anon, authenticated;
grant insert, update, delete on table public.buses to authenticated;
grant select on table public.menus to anon, authenticated;
grant select on table public.dishes to anon, authenticated;
grant insert, update, delete on table public.menus to authenticated;
grant insert, update, delete on table public.dishes to authenticated;

-- song_suggestions: lectura pública; moderación por administradores.
grant select on table public.song_suggestions to anon, authenticated;
grant update (
  track_name,
  artist_names,
  album_name,
  album_image_url,
  external_url,
  duration_ms
) on table public.song_suggestions to authenticated;
grant delete on table public.song_suggestions to authenticated;

-- song_votes: solo lectura para administradores.
grant select on table public.song_votes to authenticated;

-- time_capsule_messages: inserción pública limitada a name y message.
grant insert (name, message) on table public.time_capsule_messages to anon, authenticated;
grant select, delete on table public.time_capsule_messages to authenticated;

-- event_photos: lectura pública (cuando el álbum está activo) e inserción
-- de metadatos; borrado solo para administradores.
grant select on table public.event_photos to anon, authenticated;
grant insert (storage_path, width, height, mime_type, size_bytes)
  on table public.event_photos to anon, authenticated;
grant delete on table public.event_photos to authenticated;

-- spotify_auth: sin privilegios para anon ni authenticated.

-- Funciones: se revoca la ejecución pública implícita y se concede solo lo
-- necesario.
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.sync_song_votes_count() from public, anon, authenticated;
revoke all on function public.enforce_bus_capacity() from public, anon, authenticated;
revoke all on function public.enforce_bus_limits() from public, anon, authenticated;

-- is_admin() se concede tambien a anon porque algunas politicas compartidas
-- (por ejemplo event_photos_public_read) la referencian; para anon devuelve
-- siempre false porque auth.uid() es null.
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

revoke all on function public.wedding_date() from public;
grant execute on function public.wedding_date() to anon, authenticated;

revoke all on function public.wedding_has_passed() from public;
grant execute on function public.wedding_has_passed() to anon, authenticated;

revoke all on function public.gallery_is_enabled() from public;
grant execute on function public.gallery_is_enabled() to anon, authenticated;

revoke all on function public.table_finder_is_enabled() from public;
grant execute on function public.table_finder_is_enabled() to anon, authenticated;

revoke all on function public.day_b_is_active() from public;
grant execute on function public.day_b_is_active() to anon, authenticated;

revoke all on function public.find_guest_table(text) from public, anon, authenticated;
grant execute on function public.find_guest_table(text) to anon, authenticated;

revoke all on function public.add_song_suggestion(text, text, text, text, text, text, integer)
  from public, anon, authenticated;
grant execute on function public.add_song_suggestion(text, text, text, text, text, text, integer)
  to anon, authenticated;

revoke all on function public.vote_for_song(uuid, text) from public, anon, authenticated;
grant execute on function public.vote_for_song(uuid, text) to anon, authenticated;

revoke all on function public.list_public_buses() from public, anon, authenticated;
grant execute on function public.list_public_buses() to anon, authenticated;

-- =============================================================================
-- 8. Datos iniciales y migración de menús
-- =============================================================================

insert into public.wedding_config (id, wedding_date, rsvp_deadline)
values (1, '2027-09-04T18:00:00+02:00', '2027-07-31T23:59:59+02:00')
on conflict (id) do nothing;

-- Menús iniciales equivalentes a los que antes estaban fijos en el código.
-- Solo se insertan si la tabla está vacía, para no pisar los cambios hechos
-- desde el panel al volver a ejecutar el esquema.
do $$
begin
  if not exists (select 1 from public.menus) then
    insert into public.menus (id, name, description, position) values
      ('00000000-0000-4000-8000-000000000101', 'Menú adulto', 'Entrantes, plato principal y postre.', 0),
      ('00000000-0000-4000-8000-000000000102', 'Menú infantil', 'Para los más pequeños.', 1),
      ('00000000-0000-4000-8000-000000000103', 'Menú vegano', 'Sin ingredientes de origen animal.', 2),
      ('00000000-0000-4000-8000-000000000104', 'Menú sin gluten', 'Apto para celíacos.', 3);
  end if;
end;
$$;

-- Migración desde el antiguo guests.menu_type (adult/child/vegan/gluten_free)
-- a la FK guests.menu_id. Después se elimina la columna antigua.
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'guests'
      and column_name = 'menu_type'
  ) then
    update public.guests
      set menu_id = case menu_type
        when 'adult' then '00000000-0000-4000-8000-000000000101'::uuid
        when 'child' then '00000000-0000-4000-8000-000000000102'::uuid
        when 'vegan' then '00000000-0000-4000-8000-000000000103'::uuid
        when 'gluten_free' then '00000000-0000-4000-8000-000000000104'::uuid
      end
      where menu_id is null
        and menu_type in ('adult', 'child', 'vegan', 'gluten_free');

    alter table public.guests drop column menu_type;
  end if;
end;
$$;

-- Los antiguos booleanos bus_outbound / bus_return no permitían elegir un
-- autobús concreto; ahora la selección vive en bus_outbound_id y
-- bus_return_id. Si existían datos antiguos se descartan esas marcas.
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'guests'
      and column_name = 'bus_outbound'
  ) then
    alter table public.guests drop column bus_outbound;
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'guests'
      and column_name = 'bus_return'
  ) then
    alter table public.guests drop column bus_return;
  end if;
end;
$$;

-- =============================================================================
-- 9. Storage: bucket público para el álbum colaborativo
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'event-photos',
  'event-photos',
  true,
  15728640,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists event_photos_storage_public_read on storage.objects;
create policy event_photos_storage_public_read
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'event-photos');

drop policy if exists event_photos_storage_public_upload on storage.objects;
create policy event_photos_storage_public_upload
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'event-photos' and public.gallery_is_enabled());

drop policy if exists event_photos_storage_admin_manage on storage.objects;
create policy event_photos_storage_admin_manage
  on storage.objects for all
  to authenticated
  using (bucket_id = 'event-photos' and public.is_admin())
  with check (bucket_id = 'event-photos' and public.is_admin());

-- Bucket publico para los recursos del sitio (foto de portada). Solo los
-- administradores pueden subir, reemplazar o borrar archivos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-assets',
  'site-assets',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists site_assets_storage_public_read on storage.objects;
create policy site_assets_storage_public_read
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'site-assets');

drop policy if exists site_assets_storage_admin_manage on storage.objects;
create policy site_assets_storage_admin_manage
  on storage.objects for all
  to authenticated
  using (bucket_id = 'site-assets' and public.is_admin())
  with check (bucket_id = 'site-assets' and public.is_admin());

-- =============================================================================
-- 10. Realtime para los contadores en vivo del panel (opcional)
-- =============================================================================

do $$
declare
  v_table text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_table in array array[
      'guests',
      'song_suggestions',
      'time_capsule_messages',
      'event_photos'
    ]
    loop
      begin
        execute format('alter publication supabase_realtime add table public.%I', v_table);
      exception
        when duplicate_object then null;
      end;
    end loop;
  end if;
end;
$$;

commit;
