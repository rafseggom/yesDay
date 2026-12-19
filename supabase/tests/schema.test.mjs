// Pruebas locales del esquema y las politicas RLS con PGlite (Postgres WASM).
// Simula los roles, auth.uid() y el esquema storage de Supabase, y comprueba
// que supabase/schema.sql es idempotente.
// Uso: npm run test:schema
import fs from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

const schema = fs.readFileSync(new URL('../schema.sql', import.meta.url), 'utf8')
const db = new PGlite()

let passed = 0
let failed = 0

function check(name, cond, detail = '') {
  if (cond) {
    passed++
    console.log('  ok  ' + name)
  } else {
    failed++
    console.log('FAIL  ' + name + (detail ? ' -> ' + detail : ''))
  }
}

async function q(sql) {
  const r = await db.query(sql)
  return r.rows
}

async function expectError(name, sql, pattern) {
  try {
    await db.exec(sql)
    check(name, false, 'expected error but statement succeeded')
  } catch (e) {
    const msg = `${e.message ?? e} ${e.code ?? ''}`
    check(name, pattern.test(msg), msg.slice(0, 200))
  }
}

const ADMIN = '11111111-1111-4111-8111-111111111111'

async function asPostgres() {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`)
}
async function asAnon() {
  await asPostgres()
  await db.exec(`set role anon;`)
}
async function asAuthenticated(sub = ADMIN) {
  await asPostgres()
  await db.exec(`select set_config('request.jwt.claim.sub', '${sub}', false); set role authenticated;`)
}

// ---------------------------------------------------------------------------
// Prelude: simulate the Supabase environment (roles, auth.uid, storage)
// ---------------------------------------------------------------------------
await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;

  create schema auth;
  create or replace function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;

  create schema storage;
  create table storage.buckets (
    id text primary key,
    name text not null,
    public boolean default false,
    file_size_limit bigint,
    allowed_mime_types text[]
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets(id),
    name text,
    owner uuid,
    created_at timestamptz not null default now()
  );
  alter table storage.objects enable row level security;
  grant usage on schema storage to anon, authenticated, service_role;
  grant select on storage.buckets to anon, authenticated, service_role;
  grant insert, update on storage.buckets to service_role;
  grant select, insert, update, delete on storage.objects to anon, authenticated, service_role;

  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`)

console.log('== Applying supabase/schema.sql ==')
await db.exec(schema)
console.log('schema applied')

// ---------------------------------------------------------------------------
// Admin setup through RLS (authenticated + uid)
// ---------------------------------------------------------------------------
console.log('== Admin flows ==')
await asAuthenticated()
const table1 = (
  await q(`insert into public.tables (name, shape, capacity, position)
           values ('Mesa 1', 'round', 8, 0) returning id`)
)[0].id
const table2 = (
  await q(`insert into public.tables (name, shape, capacity, position)
           values ('Mesa 2', 'rectangular', 10, 1) returning id`)
)[0].id
check('admin can create tables', Boolean(table1 && table2))

const elena = (
  await q(`insert into public.guests (full_name, phone, attending, companions, menu_type, bus_outbound, table_id)
           values ('Elena García López', '34600111222', true, 1, 'gluten_free', true, '${table1}') returning id`)
)[0].id
await q(`insert into public.guests (full_name, phone) values ('Mateo Ruiz Navarro', '34600222333')`)
await q(`insert into public.guests (full_name, phone, attending) values ('Ana Pérez', '34600333444', true)`)
check('admin can create guests', Boolean(elena))

await expectError(
  'unique phone is enforced',
  `insert into public.guests (full_name, phone) values ('Duplicado', '34600111222')`,
  /duplicate key|unique/i,
)

await asPostgres()
await db.exec(`select set_config('request.jwt.claim.sub', '', false); set role authenticated;`)
const noUidGuests = await q(`select id from public.guests`)
check('authenticated without uid sees no guests (RLS)', noUidGuests.length === 0)
await expectError(
  'authenticated without uid cannot insert tables',
  `insert into public.tables (name) values ('Intruso')`,
  /row-level security/i,
)

await asAnon()
console.log('== Anon restrictions ==')
await expectError('anon cannot read guests', `select * from public.guests`, /permission denied/i)
await expectError('anon cannot read tables', `select * from public.tables`, /permission denied/i)
await expectError('anon cannot read song_votes', `select * from public.song_votes`, /permission denied/i)
await expectError('anon cannot read time_capsule_messages', `select * from public.time_capsule_messages`, /permission denied/i)
await expectError('anon cannot update wedding_config', `update public.wedding_config set day_b_override = 'on'`, /permission denied/i)
await expectError('anon cannot read spotify_auth', `select * from public.spotify_auth`, /permission denied/i)
const cfg = await q(`select day_b_override, table_finder_enabled, gallery_enabled from public.wedding_config`)
check('anon can read public wedding_config', cfg.length === 1 && cfg[0].day_b_override === 'auto')

// ---------------------------------------------------------------------------
// Time capsule
// ---------------------------------------------------------------------------
console.log('== Time capsule ==')
await q(`insert into public.time_capsule_messages (name, message) values ('Invitada', 'Un brindis por vosotros')`)
check('anon can insert a time capsule message', true)
await expectError(
  'anon cannot insert empty message',
  `insert into public.time_capsule_messages (name, message) values ('X', '   ')`,
  /row-level security|violates check constraint/i,
)
await expectError(
  'anon cannot set extra columns on time capsule insert',
  `insert into public.time_capsule_messages (name, message, created_at) values ('X', 'Hola', now())`,
  /permission denied/i,
)
await expectError('anon cannot read time capsule', `select * from public.time_capsule_messages`, /permission denied/i)

await asAuthenticated()
await q(`update public.wedding_config set wedding_date = now() + interval '30 days'`)
const beforeWedding = await q(`select id from public.time_capsule_messages`)
check('admin cannot read time capsule before the wedding', beforeWedding.length === 0)
await q(`update public.wedding_config set wedding_date = now() - interval '1 hour'`)
const afterWedding = await q(`select id from public.time_capsule_messages`)
check('admin can read time capsule after the wedding', afterWedding.length === 1)

// ---------------------------------------------------------------------------
// Day B mode
// ---------------------------------------------------------------------------
console.log('== Day B mode ==')
await q(`update public.wedding_config set wedding_date = now() + interval '30 days', day_b_override = 'auto'`)
await asAnon()
check('day B auto is off 30 days before', (await q(`select public.day_b_is_active() as v`))[0].v === false)
await asAuthenticated()
await q(`update public.wedding_config set day_b_override = 'on'`)
await asAnon()
check('day B forced on', (await q(`select public.day_b_is_active() as v`))[0].v === true)
await asAuthenticated()
await q(`update public.wedding_config set day_b_override = 'off'`)
await asAnon()
check('day B forced off', (await q(`select public.day_b_is_active() as v`))[0].v === false)
await asAuthenticated()
await q(`update public.wedding_config set day_b_override = 'auto', wedding_date = now() + interval '5 days'`)
await asAnon()
check('day B auto is on 5 days before', (await q(`select public.day_b_is_active() as v`))[0].v === true)
await asAuthenticated()
await q(`update public.wedding_config set wedding_date = now() + interval '30 days'`)

// ---------------------------------------------------------------------------
// Songs and votes
// ---------------------------------------------------------------------------
console.log('== Songs and votes ==')
await asAnon()
const add1 = await q(`select * from public.add_song_suggestion(
  '4uLU6hMCjMI75M1A2tKUQC', 'Never Gonna Give You Up', 'Rick Astley',
  'Whenever You Need Somebody', 'https://i.scdn.co/image/abc',
  'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC', 213000)`)
check('anon can add a song', add1.length === 1 && add1[0].already_exists === false && Boolean(add1[0].song_id))
const songId = add1[0].song_id
const add2 = await q(`select * from public.add_song_suggestion(
  '4uLU6hMCjMI75M1A2tKUQC', 'Otro título', 'Otro artista')`)
check('duplicate spotify_track_id is not inserted', add2[0].already_exists === true && add2[0].song_id === songId)
const songs = await q(`select track_name, votes_count from public.song_suggestions`)
check('song list keeps original metadata and one row', songs.length === 1 && songs[0].track_name === 'Never Gonna Give You Up' && songs[0].votes_count === 0)
await expectError(
  'invalid spotify track id is rejected',
  `select * from public.add_song_suggestion('bad-id', 'T', 'A')`,
  /invalid_spotify_track_id/i,
)
await expectError(
  'non-https image url is rejected',
  `select * from public.add_song_suggestion('4uLU6hMCjMI75M1A2tKUQD', 'T', 'A', null, 'http://evil.example/x.png')`,
  /invalid_album_image_url/i,
)

const vote1 = await q(`select * from public.vote_for_song('${songId}', 'device-token-aaaa')`)
check('first vote counts', vote1[0].votes_count === 1 && vote1[0].already_voted === false)
const vote2 = await q(`select * from public.vote_for_song('${songId}', 'device-token-aaaa')`)
check('same voter_token does not double vote', vote2[0].votes_count === 1 && vote2[0].already_voted === true)
const vote3 = await q(`select * from public.vote_for_song('${songId}', 'device-token-bbbb')`)
check('second device adds a vote', vote3[0].votes_count === 2 && vote3[0].already_voted === false)
const songAfter = await q(`select votes_count from public.song_suggestions where id = '${songId}'`)
check('votes_count is denormalised correctly', songAfter[0].votes_count === 2)
await expectError(
  'invalid voter token is rejected',
  `select * from public.vote_for_song('${songId}', 'x')`,
  /invalid_voter_token/i,
)
await expectError(
  'voting a missing song fails',
  `select * from public.vote_for_song('00000000-0000-4000-8000-000000000000', 'device-token-cccc')`,
  /song_not_found/i,
)
await expectError('anon cannot read song_votes', `select * from public.song_votes`, /permission denied/i)
await expectError(
  'anon cannot update votes_count directly',
  `update public.song_suggestions set votes_count = 999 where id = '${songId}'`,
  /permission denied/i,
)

await asAuthenticated()
const adminVotes = await q(`select song_id, voter_token from public.song_votes order by voter_token`)
check('admin can read votes', adminVotes.length === 2)
await q(`delete from public.song_suggestions where id = '${songId}'`)
const afterDelete = await q(`select count(*)::int as c from public.song_votes`)
check('deleting a song cascades its votes', afterDelete[0].c === 0)

// ---------------------------------------------------------------------------
// Table finder
// ---------------------------------------------------------------------------
console.log('== Table finder ==')
await asAnon()
check('finder returns nothing while disabled', (await q(`select * from public.find_guest_table('Elena')`)).length === 0)
await asAuthenticated()
await q(`update public.wedding_config set table_finder_enabled = true`)
await asAnon()
const found = await q(`select * from public.find_guest_table('Elena')`)
check('finder matches by partial name', found.length === 1 && found[0].guest_name === 'Elena García López' && found[0].table_name === 'Mesa 1' && found[0].table_shape === 'round')
const foundPhone = await q(`select * from public.find_guest_table('+34 600 111 222')`)
check('finder matches by phone with prefix', foundPhone.length === 1 && foundPhone[0].guest_name === 'Elena García López')
check('finder ignores too-short names', (await q(`select * from public.find_guest_table('El')`)).length === 0)
check('finder ignores too-short phone digits', (await q(`select * from public.find_guest_table('60011')`)).length === 0)
check('finder escapes ILIKE wildcards', (await q(`select * from public.find_guest_table('%%%')`)).length === 0)
check('finder ignores pending guests', (await q(`select * from public.find_guest_table('Mateo')`)).length === 0)
check('finder ignores guests without table', (await q(`select * from public.find_guest_table('Ana')`)).length === 0)

// ---------------------------------------------------------------------------
// Collaborative gallery
// ---------------------------------------------------------------------------
console.log('== Gallery ==')
check('gallery is hidden while disabled', (await q(`select * from public.event_photos`)).length === 0)
await expectError(
  'anon cannot insert gallery metadata while disabled',
  `insert into public.event_photos (storage_path, width, height, mime_type, size_bytes)
   values ('2027-06-12/foto1.jpg', 1600, 1200, 'image/jpeg', 234567)`,
  /row-level security/i,
)
await expectError(
  'anon cannot upload to storage while disabled',
  `insert into storage.objects (bucket_id, name) values ('event-photos', '2027-06-12/foto1.jpg')`,
  /row-level security/i,
)
await asAuthenticated()
await q(`update public.wedding_config set gallery_enabled = true`)
await asAnon()
await q(`insert into public.event_photos (storage_path, width, height, mime_type, size_bytes)
         values ('2027-06-12/foto1.jpg', 1600, 1200, 'image/jpeg', 234567)`)
check('anon can insert gallery metadata when enabled', true)
check('anon can read gallery when enabled', (await q(`select * from public.event_photos`)).length === 1)
await q(`insert into storage.objects (bucket_id, name) values ('event-photos', '2027-06-12/foto1.jpg')`)
check('anon can upload to the event-photos bucket when enabled', true)
await expectError(
  'anon cannot upload to another bucket',
  `insert into storage.objects (bucket_id, name) values ('avatars', 'x.jpg')`,
  /row-level security/i,
)
await expectError(
  'gallery metadata path traversal is rejected',
  `insert into public.event_photos (storage_path, width, height, mime_type, size_bytes)
   values ('../evil.jpg', 10, 10, 'image/jpeg', 100)`,
  /violates check constraint/i,
)
await expectError(
  'anon cannot delete gallery photos',
  `delete from public.event_photos`,
  /permission denied/i,
)

// ---------------------------------------------------------------------------
// Spotify tokens and service_role
// ---------------------------------------------------------------------------
console.log('== Spotify auth table ==')
await asAuthenticated()
await expectError('authenticated cannot read spotify_auth', `select * from public.spotify_auth`, /permission denied/i)
await asPostgres()
await db.exec(`set role service_role;`)
await q(`insert into public.spotify_auth (refresh_token, playlist_id) values ('refresh-demo', 'playlist-demo')`)
check('service_role can write spotify_auth', (await q(`select playlist_id from public.spotify_auth`)).length === 1)
await asPostgres()

// ---------------------------------------------------------------------------
// Idempotency
// ---------------------------------------------------------------------------
console.log('== Idempotency ==')
await db.exec(schema)
const photosAfterRerun = await q(`select count(*)::int as c from public.event_photos`)
const configAfterRerun = await q(`select count(*)::int as c from public.wedding_config`)
check('re-running schema.sql succeeds and preserves data', photosAfterRerun[0].c === 1 && configAfterRerun[0].c === 1)

console.log(`\nResult: ${passed} passed, ${failed} failed`)
await db.close()
process.exit(failed === 0 ? 0 : 1)
