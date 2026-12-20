# Datos pendientes antes de publicar (placeholders)

Este documento reúne **todo lo que sigue siendo de ejemplo o hay que configurar fuera del código** para dejar la web de boda lista. La mayoría de los textos y datos viven en `src/config/weddingConfig.ts`; cuando algo esté en otro archivo se indica en su apartado.

> **Importante:** este archivo se versiona en un repositorio público. No escribas aquí contraseñas, claves API, tokens ni secretos. Para los datos sensibles usa el gestor correspondiente (`.env` local, secretos de Supabase, secretos de GitHub Actions, Cloudflare o el panel de Spotify/Resend). Las columnas «Valor real» están pensadas para datos de la boda que no sean secretos.

## Cómo usar este documento

1. Rellena las tablas de los apartados 2 a 9 con los datos reales (puedes hacerlo en tu copia local o en una rama privada).
2. Aplica los cambios en los archivos indicados. Salvo que se diga otra cosa, todos los campos de contenido están en `src/config/weddingConfig.ts`.
3. Configura las cuentas y secretos del apartado 10.
4. Repasa la checklist final del apartado 12 antes de dar la web por terminada.

## 1. Resumen de lo que falta

| # | Dato | Dónde se cambia | ¿Bloquea publicar? |
| --- | --- | --- | --- |
| 1 | Hora de ceremonia y fecha límite de confirmación | `weddingConfig.ts` + SQL de `wedding_config` | Sí |
| 2 | URL/dominio público real | `weddingConfig.ts`, Cloudflare y secretos | Sí |
| 3 | Lugares de ceremonia y celebración (nombre, dirección, hora, notas, Google Maps) | `weddingConfig.ts` | Sí |
| 4 | Itinerario real del día | `weddingConfig.ts` | Recomendado |
| 5 | Autobuses: horarios, paradas y notas | `weddingConfig.ts` | Sí, si hay autobuses |
| 6 | IBAN, titulares y concepto del regalo | `weddingConfig.ts` | Sí, si se mantiene el regalo por transferencia |
| 7 | Código de vestimenta y otras FAQs | `weddingConfig.ts` | Recomendado |
| 8 | Foto principal real (y `imageAlt`) | `public/images/` + `weddingConfig.ts` | Recomendado |
| 9 | Fechas semilla en `supabase/schema.sql` | `supabase/schema.sql` y fila de Supabase | Sí, si cambia la fecha u hora |
| 10 | Textos del email de recordatorio y URL por defecto | `supabase/functions/reminder-email/index.ts` | Recomendado |
| 11 | Variables de entorno, secretos y cuentas (Supabase, Cloudflare, Resend, Spotify, GitHub) | `.env`, paneles y secretos | Sí |
| 12 | Nombre del Worker de Cloudflare | `wrangler.jsonc` | Solo si el proyecto tiene otro nombre |
| 13 | Icono/favicon y paleta (opcional) | `public/favicon.svg`, `src/index.css`, `vite.config.ts` | Opcional |
| 14 | Invitados, mesas, modos y cuenta de administración | Panel `/admin` y Supabase Auth | Sí, para usar el panel |

---

## 2. Fechas y configuración general

### 2.1 Campos en `src/config/weddingConfig.ts`

| Campo | Valor actual | Qué significa / qué escribir | Valor real |
| --- | --- | --- | --- |
| `site.name` | `Brindis` | Nombre de la marca/proyecto. Aparece también en `index.html` (`apple-mobile-web-app-title`), en `public/favicon.svg` y en el manifest PWA. | |
| `site.tagline` | `Nuestra boda` | Subtítulo de marca. | |
| `site.url` | `https://brindis.example.com` (PLACEHOLDER) | URL pública real de la web, con `https://` y sin barra final. Se usa en la descripción de los eventos `.ics`. | |
| `calendar.uidDomain` | `brindis.example.com` (PLACEHOLDER) | Dominio real sin `https://` ni barra final (normalmente el mismo que `site.url`). Se usa para el identificador de los eventos `.ics`. | |
| `site.seo.title` | `Isabel y Javi · Nuestra boda` | Título SEO. Mantener alineado con `index.html`. | |
| `site.seo.description` | Texto con fecha 4 de septiembre de 2027, nombres y llamada a confirmar | Descripción SEO. Está duplicada en `index.html` (`meta name="description"`): si cambia, actualiza los dos sitios. | |
| `couple.bride.firstName` / `couple.groom.firstName` | `Isabel` / `Javi` | Nombres ya reales. La web está pensada para mostrar solo el nombre, sin apellidos. | |
| `couple.monogram` | `I & J` | Monograma de ejemplo. Cámbialo solo si queréis otro. | |
| `couple.hashtag` | `#IsabelYJavi` | Hashtag de ejemplo. Cámbialo o déjalo si os gusta. | |
| `wedding.dateISO` | `2027-09-04T18:00:00+02:00` | Fecha real (sábado 4 de septiembre de 2027), **hora 18:00 PLACEHOLDER**. Formato ISO 8601 con zona horaria. | |
| `wedding.city` | `Sevilla` | Ciudad que aparece en la portada. Confirmar que es la correcta. | |
| `wedding.rsvpDeadlineISO` | `2027-07-31T23:59:59+02:00` (PLACEHOLDER) | Fecha y hora límite orientativa para confirmar asistencia. | |
| `wedding.dayBDaysBefore` | `7` | Días antes de la boda en que se activa solo el Modo Día B. Si se cambia, debe coincidir con `day_b_days_before` de la fila de `wedding_config` en Supabase. | |
| `site.locale` | `es-ES` | Idioma y formato de fechas. Solo cambiar si la boda no es en español. | |
| `site.timeZone` | `Europe/Madrid` | Zona horaria de la boda. Solo cambiar si es otra. | |

Ejemplo de cambio de hora: si la ceremonia es a las 17:30 en la península (horario de verano, UTC+2), `dateISO` quedaría `2027-09-04T17:30:00+02:00`. Si la boda fuese en otra zona horaria, usa el desfase correcto.

### 2.2 Sincronizar la fecha con Supabase

La web pública, el panel, la cápsula del tiempo, el Modo Día B y las políticas RLS leen `wedding_date` y `rsvp_deadline` de la tabla `wedding_config` (fila `id = 1`). **Deben coincidir con `weddingConfig.ts` y con las semillas de `supabase/schema.sql`.**

1. Edita las líneas de semilla de `supabase/schema.sql` (apartado «Datos iniciales»):

```sql
insert into public.wedding_config (id, wedding_date, rsvp_deadline)
values (1, '2027-09-04T18:00:00+02:00', '2027-07-31T23:59:59+02:00')
on conflict (id) do nothing;
```

2. Si el proyecto de Supabase ya existe, ejecuta esto en **SQL Editor** con los valores reales:

```sql
update public.wedding_config
set wedding_date = '2027-09-04T18:00:00+02:00',       -- pon aquí la fecha y hora reales
    rsvp_deadline = '2027-07-31T23:59:59+02:00',      -- pon aquí el límite real
    day_b_days_before = 7                              -- opcional, si cambias los días de antelación
where id = 1;
```

3. Comprueba el resultado:

```sql
select wedding_date, rsvp_deadline, day_b_days_before,
       day_b_override, table_finder_enabled, gallery_enabled
from public.wedding_config where id = 1;
```

> Si cambias las fechas semilla de `schema.sql`, recuerda que `npm test` ejecuta el esquema sobre PGlite y debe seguir pasando. El texto de ejemplo de la cabecera de `schema.sql` y del `README.md` menciona las fechas orientativas; no es obligatorio actualizarlo para que la web funcione, pero ayuda a evitar confusiones.

---

## 3. Lugares: ceremonia y celebración

Ambos bloques están en `weddingConfig.locations` (`ceremony` y `celebration`). Los valores actuales son de ejemplo.

### 3.1 Ceremonia (`locations.ceremony`)

| Campo | Valor actual (placeholder) | Qué escribir | Valor real |
| --- | --- | --- | --- |
| `label` | `Ceremonia` | Etiqueta visible. Se puede dejar. | |
| `name` | `Parroquia de San Miguel` | Nombre real del lugar. | |
| `address` | `Plaza del Salvador, 5, 41004 Sevilla` | Dirección completa que se muestra en la tarjeta. | |
| `time` | `18:00` | Hora local en formato 24 h (`HH:MM`). Debe coincidir con la hora de `wedding.dateISO` y con la primera entrada del itinerario. | |
| `durationMinutes` | `60` | Duración en minutos para el evento `.ics`. | |
| `notes` | `Te esperamos en la puerta principal quince minutos antes.` | Nota breve que se muestra en la tarjeta y en el `.ics`. | |
| `mapsUrl` | `https://maps.google.com/?q=Plaza+del+Salvador+Sevilla` | Enlace de Google Maps al lugar exacto (ver cómo obtenerlo abajo). | |

### 3.2 Celebración (`locations.celebration`)

| Campo | Valor actual (placeholder) | Qué escribir | Valor real |
| --- | --- | --- | --- |
| `label` | `Celebración` | Etiqueta visible. Se puede dejar. | |
| `name` | `Finca El Olivar` | Nombre real de la finca o espacio. Se usa también en el texto de los autobuses. | |
| `address` | `Carretera de la Sierra, km 12, 41000 Sevilla` | Dirección completa. | |
| `time` | `20:00` | Hora local de inicio de la celebración (`HH:MM`). | |
| `durationMinutes` | `480` | Duración en minutos para el `.ics`. | |
| `notes` | `Cóctel de bienvenida en los jardines y cena bajo las estrellas.` | Nota que aparece en la tarjeta y en el `.ics`. | |
| `mapsUrl` | `https://maps.google.com/?q=Finca+El+Olivar+Sevilla` | Enlace de Google Maps al lugar exacto. **El acceso rápido «Cómo llegar» del Modo Día B usa este enlace.** | |

**Cómo obtener `mapsUrl`:** busca el lugar en Google Maps, pulsa «Compartir» y copia el enlace (o usa un enlace `https://maps.google.com/?q=...` con la dirección exacta). Comprueba que abre el pin correcto desde el móvil.

`mapCtaLabel` («Cómo llegar») y `calendarCtaLabel` («Añadir al calendario») son genéricos y no hace falta cambiarlos.

---

## 4. Itinerario del día

Está en `weddingConfig.timeline.items`. Ahora mismo hay 6 entradas de ejemplo; los horarios son orientativos y deben cuadrar con la ceremonia, la celebración y los autobuses.

| `id` | `icon` | Hora actual | Título actual | Descripción actual | Hora real | Título / descripción reales |
| --- | --- | --- | --- | --- | --- | --- |
| `ceremony` | `ceremony` | `18:00` | Ceremonia | Nos daremos el sí quiero rodeados de las personas que más queremos. | | |
| `cocktail` | `cocktail` | `19:15` | Cóctel de bienvenida | Un brindis en los jardines mientras llega el resto de los invitados. | | |
| `dinner` | `dinner` | `20:30` | Cena | Menú servido en las mesas. Consulta las opciones disponibles al confirmar. | | |
| `toast` | `toast` | `22:00` | Brindis y tarta | El momento de las palabras bonitas y de compartir el postre. | | |
| `party` | `music` | `22:30` | Fiesta | Música, baile y barra libre hasta que el cuerpo aguante. | | |
| `bus` | `bus` | `03:00` | Vuelta en autobús | Último autobús de vuelta al centro. Consulta todos los horarios en Info útil. | | |

- Puedes cambiar horas, títulos y descripciones libremente; también añadir o quitar entradas (cada una necesita un `id` único).
- Iconos disponibles: `ceremony`, `cocktail`, `dinner`, `toast`, `music`, `bus`.
- La hora de la entrada `bus` debe coincidir con el último autobús de vuelta del apartado 5.
- Los textos de cabecera de la sección (`Itinerario`, `Cómo será el día`, etc.) son genéricos; solo cámbialos si queréis otro tono.

---

## 5. Autobuses

Está en `weddingConfig.bus`. Los horarios y paradas actuales son de ejemplo.

| Campo | Valor actual | Qué escribir | Valor real |
| --- | --- | --- | --- |
| `bus.intro` | Habrá servicio de autobús gratuito entre el centro de la ciudad y la finca... | Texto introductorio de la sección de autobuses y de la FAQ. | |
| `bus.note` | Los autobuses saldrán puntuales. Los horarios son orientativos y pueden ajustarse. | Nota final. | |

### 5.1 Autobuses de ida (`bus.outbound`)

| `id` | Etiqueta actual | Hora actual | Origen actual | Destino actual | Hora real | Origen / destino reales |
| --- | --- | --- | --- | --- | --- | --- |
| `outbound-1` | Primer autobús | `17:00` | Plaza de España (parada principal) | Finca El Olivar | | |
| `outbound-2` | Segundo autobús | `19:00` | Plaza de España (parada principal) | Finca El Olivar | | |
| *(añadir filas si hay más autobuses)* | | | | | | |

### 5.2 Autobuses de vuelta (`bus.return`)

| `id` | Etiqueta actual | Hora actual | Origen actual | Destino actual | Hora real | Origen / destino reales |
| --- | --- | --- | --- | --- | --- | --- |
| `return-1` | Primer autobús | `01:00` | Finca El Olivar | Plaza de España (parada principal) | | |
| `return-2` | Último autobús | `03:00` | Finca El Olivar | Plaza de España (parada principal) | | |
| *(añadir filas si hay más autobuses)* | | | | | | |

- Sustituye `Finca El Olivar` por el `locations.celebration.name` real en `from`/`to`.
- Los campos de origen y destino son texto libre; escribe la parada con un nombre reconocible.
- En la confirmación (RSVP) el invitado marca por separado si necesita **autobús de ida** y **autobús de vuelta** (no elige un autobús concreto). Si el servicio cambia o desaparece, hay que ajustar también los textos `rsvp.form.busLabel`, `busHint`, `busOutboundLabel/Hint` y `busReturnLabel/Hint`, además de los campos de invitado; avisa si quieres quitarlo de la web.
- Si el autobús de vuelta cambia de hora, actualiza también la entrada `bus` del itinerario (apartado 4).

---

## 6. Regalo por transferencia (datos bancarios)

Está en `weddingConfig.bank`. El IBAN actual es ficticio y no sirve para transferencias reales.

| Campo | Valor actual | Qué escribir | Valor real |
| --- | --- | --- | --- |
| `bank.iban` | `ES00 0000 0000 0000 0000 0000` (PLACEHOLDER) | IBAN real de la cuenta donde recibir los regalos. Puede llevar espacios: el botón «Copiar IBAN» los elimina al copiar. Verifica cada dígito con tu banco. | |
| `bank.holder` | `Isabel y Javi` | Titular o titulares de la cuenta tal como quieres que aparezcan. | |
| `bank.concept` | `Regalo de boda Isabel y Javi` | Concepto sugerido que se muestra a los invitados. | |
| `bank.intro` | Tu presencia es nuestro mejor regalo. Si aun así quieres ayudarnos... | Texto que precede a los datos bancarios y a la FAQ de regalos. | |

> El IBAN se muestra públicamente en la web y queda dentro del bundle, así que cualquiera podría verlo. Si preferís no publicar datos bancarios, se puede sustituir la FAQ de regalo por otro texto o quitar la sección: indícalo antes de rellenarlo.

La FAQ «¿Dónde puedo hacer un regalo?» usa automáticamente estos datos; no hay que duplicarlos.

---

## 7. Preguntas frecuentes y textos de ejemplo

### 7.1 Preguntas frecuentes (`weddingConfig.faqs.items`)

Ahora hay tres entradas:

- **Código de vestimenta** (`kind: 'text'`): respuesta actual de ejemplo que conviene confirmar o reescribir:

  > «Etiqueta relajada: trajes ligeros y vestidos de cóctel o midi en tonos suaves. La celebración es en el jardín, así que te recomendamos evitar los tacones muy finos.»

  Respuesta real: ______________________________________________

- **¿Cómo funciona el autobús?** (`kind: 'bus'`): se genera sola con los datos del apartado 5.
- **¿Dónde puedo hacer un regalo?** (`kind: 'bank'`): se genera sola con los datos del apartado 6.

Si quieres añadir más preguntas, añade entradas con `kind: 'text'`, un `id` único, `question` y `answer`. Por ejemplo: aparcamiento, alojamiento, niños, fotos, etc.

| Nueva pregunta | Respuesta | `id` propuesto |
| --- | --- | --- |
| | | |
| | | |

### 7.2 Textos de ejemplo que conviene revisar (no llevan la marca PLACEHOLDER)

| Campo | Texto actual | ¿Se deja o se cambia? |
| --- | --- | --- |
| `hero.lead` | Hay días que se recuerdan toda la vida. Nos encantaría que este fuera uno de ellos, a tu lado. | |
| `hero.eyebrow` | Nos casamos | |
| `rsvp.deadlineNote` | Podrás volver a entrar con tu teléfono y tu PIN para modificar tu respuesta cuando lo necesites. | |
| `rsvp.form.busHint` | Habrá autobuses entre el centro y la finca. Marca lo que necesites. | |
| `rsvp.form.emailHint` | Solo lo usaremos para enviarte un recordatorio una semana antes. | |
| `timeCapsule.noticeText` | Tu mensaje quedará sellado hasta que pase el gran día. Los novios no podrán leerlo antes. | |
| `bank.intro` | Ver apartado 6. | |
| `admin.guests.whatsappMessage` | Hola {nombre}, somos Isabel y Javi. Nos encantaría que nos confirmaras tu asistencia a la boda desde nuestra web. ¡Gracias! | |

El resto de textos de interfaz (botones, errores, estados, cabeceras de sección) ya están redactados en español y no necesitan rellenarse; si queréis cambiar alguno, están todos en `weddingConfig.ts`.

### 7.3 Opciones de menú (`weddingConfig.rsvp.form.menuOptions`)

Opciones actuales (genéricas). Confírmalas con el catering:

| `id` | Etiqueta | Descripción |
| --- | --- | --- |
| `adult` | Menú adulto | Entrantes, plato principal y postre. |
| `child` | Menú infantil | Para los más pequeños. |
| `vegan` | Menú vegano | Sin ingredientes de origen animal. |
| `glutenFree` | Menú sin gluten | Apto para celíacos. |

Puedes cambiar etiquetas y descripciones directamente en `weddingConfig.ts`. **Añadir o quitar tipos de menú** (por ejemplo, celíaco + vegetariano) requiere tocar también el tipo `MenuId`, las traducciones a la base de datos en `src/lib/rsvp.ts`, los PDFs y la restricción `menu_type` de `supabase/schema.sql`; si lo necesitas, pídelo antes de rellenarlo.

---

## 8. Foto principal, identidad visual e iconos

### 8.1 Fotografía del hero

| Elemento | Valor actual | Qué hacer | Valor real |
| --- | --- | --- | --- |
| `hero.image` | `/images/hero-placeholder.svg` | Guarda la foto real en `public/images/` (por ejemplo `hero.jpg` o `hero.webp`) y pon aquí `/images/hero.jpg`. | |
| `hero.imageAlt` | Ilustración de un paisaje entre colinas que ocupa el lugar de la fotografía de los novios | Texto alternativo que describe la foto real para accesibilidad. | |

Recomendaciones para la foto: vertical en proporción **4:5** (la imagen se muestra en un arco con `aspect-[4/5]` y `object-cover`), por ejemplo 1200 × 1500 px; JPG o WebP optimizado (idealmente por debajo de 300-400 kB). Los sujetos deben quedar centrados y sin partes importantes en los bordes, porque se recorta. Cuando esté subida la foto real, puedes borrar `public/images/hero-placeholder.svg`.

No hay más imágenes placeholder en la web: el álbum de fotos lo llenan los invitados.

### 8.2 Favicon, iconos PWA y paleta (opcional)

- `public/favicon.svg` es un icono de ejemplo (dos anillos oliva y dorado sobre fondo crema) con `aria-label="Brindis"`. Si cambiáis el símbolo, la paleta o el nombre, editad ese SVG y ejecutad `npm run pwa:assets` para regenerar `public/pwa-*.png`, `public/maskable-icon-512x512.png`, `public/apple-touch-icon-180x180.png` y `public/favicon.ico`.
- La paleta y las tipografías están en `src/index.css` (`@theme`). Si cambiáis `--color-bg`, actualizad también `theme_color` y `background_color` del manifest en `vite.config.ts` (ahora `#faf7f2`).
- `index.html` tiene el título, la descripción y `apple-mobile-web-app-title` escritos de forma estática: si cambiáis nombres, fecha o `site.name`, actualizadlos ahí además de en `weddingConfig.ts`.
- El nombre y la descripción del manifest PWA salen de `weddingConfig.site.name` y `weddingConfig.admin.manifestDescription`; no hay que rellenarlos aparte.

---

## 9. Email de recordatorio (`reminder-email`)

El contenido del correo que se envía una semana antes está en `supabase/functions/reminder-email/index.ts` (`EMAIL_CONTENT` y `DEFAULT_SITE_URL`). Ahora mismo es un texto de ejemplo basado en Isabel y Javi.

| Campo | Valor actual | Qué escribir | Valor real |
| --- | --- | --- | --- |
| `EMAIL_CONTENT.couple` | `Isabel y Javi` | Nombres que aparecen en la cabecera del email. | |
| `EMAIL_CONTENT.subject` | `Ya falta una semana para nuestra boda` | Asunto del correo. | |
| `EMAIL_CONTENT.title` | `Ya queda muy poco` | Titular del email. | |
| `EMAIL_CONTENT.paragraphs[0]` | Dentro de una semana nos casamos y nos hace mucha ilusión recordarte que ya nos confirmaste tu asistencia. | Primer párrafo. | |
| `EMAIL_CONTENT.paragraphs[1]` | Si quieres revisar tus datos, consultar los horarios de los autobuses o proponer canciones para la fiesta, entra en nuestra web cuando quieras. | Segundo párrafo. | |
| `EMAIL_CONTENT.ctaLabel` | `Ver la web de la boda` | Texto del botón. | |
| `EMAIL_CONTENT.closing` | `Con todo nuestro cariño,` | Despedida. | |
| `EMAIL_CONTENT.signature` | `Isabel y Javi` | Firma. | |
| `DEFAULT_SITE_URL` | `https://brindis.example.com` (PLACEHOLDER) | URL pública real. Además, configura el secreto `SITE_URL` en Supabase con el mismo valor: el secreto tiene prioridad sobre esta constante. | |

- Tras editar el archivo, vuelve a desplegar la función: `npx supabase functions deploy reminder-email --no-verify-jwt`.
- El remitente (`REMINDER_FROM_EMAIL`) debe ser un dominio o dirección verificada en Resend.
- La función solo envía si hoy cae dentro de los 7 días previos a `wedding_date` (salvo invocación manual con `{ "force": true }`). Esa fecha se lee de Supabase, no de este archivo.

---

## 10. Entorno, cuentas y secretos (fuera del código)

Nada de esto se escribe en `weddingConfig.ts` ni se sube al repositorio. `.env` está ignorado por git; `.env.example` solo documenta los nombres y se deja con ejemplos.

### 10.1 Supabase

| Dato | Dónde va | Valor real |
| --- | --- | --- |
| URL del proyecto (`https://<ref>.supabase.co`) | `.env` y Cloudflare (`VITE_SUPABASE_URL`) + secreto `SUPABASE_URL` en GitHub Actions | |
| Clave pública `anon` o publishable (`sb_publishable_...`) | `.env` y Cloudflare (`VITE_SUPABASE_ANON_KEY`) + secreto `SUPABASE_ANON_KEY` en GitHub Actions | |
| Project ref | `npx supabase link --project-ref <ref>` | |
| Email de la cuenta administradora | Se crea a mano en **Authentication > Users > Add user** (marcar *Auto Confirm User*). No se guarda en el repo. | |
| Contraseña de la administradora | La eliges al crear el usuario; no se guarda en el repo. | |

Ajustes de Supabase Auth:

- **Authentication > Providers > Email**: *Enable Email provider* activado y *Allow new users to sign up* desactivado (solo se crean cuentas a mano).
- No hay registro público de administradores: cualquier usuario de Auth es administrador por RLS.

Secretos de Edge Functions (**Supabase > Edge Functions > Secrets** o `npx supabase secrets set`). No los escribas en este archivo:

| Secreto | Ejemplo / formato | Notas |
| --- | --- | --- |
| `RSVP_SESSION_SECRET` | Cadena aleatoria larga (mínimo 16 caracteres; recomendado 32 bytes en hex) | Firma los tokens de sesión de invitados. |
| `CRON_SECRET` | Cadena aleatoria larga | Debe coincidir con el secreto `CRON_SECRET` de GitHub Actions. |
| `SPOTIFY_CLIENT_ID` | Client ID de la app de Spotify | Del Spotify Developer Dashboard. |
| `SPOTIFY_CLIENT_SECRET` | Client Secret de la app de Spotify | Nunca en el frontend. |
| `SPOTIFY_REDIRECT_URI` | `https://tu-dominio-real/admin` | URL exacta de la pantalla de acceso del panel; debe coincidir carácter a carácter con la Redirect URI de Spotify (sin barra final ni parámetros). |
| `RESEND_API_KEY` | `re_...` | Del panel de Resend. |
| `REMINDER_FROM_EMAIL` | `Brindis <boda@tu-dominio-real>` | Remitente verificado en Resend. |
| `SITE_URL` | `https://tu-dominio-real` | Opcional pero recomendado; URL pública para el botón del email. |
| `RSVP_SESSION_TTL_SECONDS` | `86400` (por defecto) | Opcional; entre 300 y 604800. |
| `ADMIN_EMAIL` | Correo de contacto de los novios | Opcional. |

Despliegue de funciones (desde la raíz del repo, con Supabase CLI):

```bash
npx supabase login
npx supabase link --project-ref <tu-project-ref>

npx supabase functions deploy rsvp-auth --no-verify-jwt
npx supabase functions deploy spotify-search --no-verify-jwt
npx supabase functions deploy reminder-email --no-verify-jwt
npx supabase functions deploy spotify-playlist
```

`spotify-playlist` se despliega **sin** `--no-verify-jwt` (la función además valida el JWT del administrador con `auth.getUser`).

### 10.2 Spotify Developer Dashboard

| Dato | Dónde | Valor real |
| --- | --- | --- |
| Redirect URI | En la app de Spotify, *Redirect URIs*: exactamente la misma URL que `SPOTIFY_REDIRECT_URI` (`https://tu-dominio-real/admin`) | |
| Correo de la cuenta de Spotify que conectará la playlist | En *User Management* de la app | |

- En modo desarrollo Spotify exige que el dueño de la app tenga **Premium** y que cada persona que inicie sesión esté en *User Management* (máximo 5 usuarios). Si no, la API devuelve 403 y el panel muestra el aviso correspondiente.
- El Client ID y el Client Secret se copian a los secretos de Supabase del apartado anterior; no van en `.env` del frontend.

### 10.3 Resend (recordatorio por email)

| Dato | Dónde | Valor real |
| --- | --- | --- |
| API key (`re_...`) | Secreto `RESEND_API_KEY` de Supabase | |
| Dominio o dirección remitente verificada | Panel de Resend y secreto `REMINDER_FROM_EMAIL` | |
| Email de prueba / destinatario de pruebas | Opcional: un correo tuyo para probar la función con `force: true` | |

### 10.4 Secretos de GitHub Actions

En GitHub: **Settings > Secrets and variables > Actions**. No van en `.env`.

| Secreto | Workflow | Valor / ejemplo |
| --- | --- | --- |
| `SUPABASE_URL` | `keep-alive.yml` | `https://<ref>.supabase.co` |
| `SUPABASE_ANON_KEY` | `keep-alive.yml`, `reminder-email.yml` | Clave `anon` o publishable pública |
| `SUPABASE_FUNCTION_URL` | `reminder-email.yml` | `https://<ref>.supabase.co/functions/v1` |
| `CRON_SECRET` | `reminder-email.yml` | Mismo valor que el secreto `CRON_SECRET` de Supabase |

### 10.5 `.env` local

Copia `.env.example` a `.env` y rellena solo las variables del frontend (no subas `.env` nunca):

```bash
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<clave anon o publishable>
```

No uses la clave `service_role` ni la secret key en el frontend.

### 10.6 Cloudflare Workers

| Ajuste | Valor actual / ejemplo | Qué hacer | Valor real |
| --- | --- | --- | --- |
| Build command | `npm run build` | Dejar | |
| Output directory | `dist` | Dejar | |
| Variables de entorno | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `NODE_VERSION=22` | Configurarlas en Production y Preview con los valores reales | |
| `name` en `wrangler.jsonc` | `yesday` | Si tu Worker en Cloudflare se creó con otro nombre, cámbialo para que coincida | |
| Dominio personalizado | — | Apúntalo en Cloudflare y usa esa URL para `site.url`, `calendar.uidDomain`, `DEFAULT_SITE_URL`, `SITE_URL`, `SPOTIFY_REDIRECT_URI` y la Redirect URI de Spotify | |

- El fallback SPA ya está en `wrangler.jsonc` (`not_found_handling: "single-page-application"`). **No añadas `public/_redirects`** con `/* /index.html 200`: Cloudflare lo rechaza con el error 100324.
- El proyecto se despliega con cada push a `main` (integración de Cloudflare con GitHub).

---

## 11. Datos que no van en el código (se gestionan en `/admin` y Supabase)

- **Invitados:** no hay invitados de ejemplo en el esquema. Se crean desde `/admin` > **Invitados** (o se importan a mano) y cada invitado confirma en la web pública con su teléfono y un PIN de 4 dígitos.
- **Mesas:** se crean y se asignan desde `/admin` > **Mesas**. Para que el buscador de mesa público funcione, los invitados deben estar confirmados y tener mesa.
- **Modos:** el buscador de mesa y el álbum de fotos están **desactivados por defecto** (`table_finder_enabled = false`, `gallery_enabled = false`). El Modo Día B está en `auto` (se activa solo los días previos) y se puede forzar o desactivar. Todo se cambia desde `/admin` > **Modos**.
- **Canciones, cápsula y fotos:** las canciones se proponen desde la web pública (o se moderan en `/admin`), la cápsula se llena con los mensajes de los invitados y el álbum con sus fotos. No hay contenido seed.
- **Cuenta de administración:** se crea una sola vez en Supabase Auth (apartado 10.1). Para que la administradora sea también invitada, se añade como invitada en el panel y confirma desde la web pública con su teléfono y PIN; son identidades independientes.

---

## 12. Checklist final antes de publicar

- [ ] Rellenar en `src/config/weddingConfig.ts`: `site.url`, `calendar.uidDomain`, hora de `wedding.dateISO`, `wedding.city`, `wedding.rsvpDeadlineISO`, `hero.image`/`hero.imageAlt`, `locations.ceremony`, `locations.celebration`, `timeline.items`, `bus`, `bank`, FAQ de vestimenta y textos revisados.
- [ ] Actualizar `index.html` si cambian nombres, fecha, marca o descripción SEO.
- [ ] Subir la foto real a `public/images/` y borrar `hero-placeholder.svg` cuando ya no se use.
- [ ] (Opcional) Actualizar `couple.monogram`, `couple.hashtag`, `public/favicon.svg` y ejecutar `npm run pwa:assets`; si cambia la paleta, alinear `vite.config.ts` con `src/index.css`.
- [ ] Actualizar las fechas semilla de `supabase/schema.sql` y ejecutar el `update` de `wedding_config` en Supabase; comprobar la fila con `select`.
- [ ] Editar `EMAIL_CONTENT` y `DEFAULT_SITE_URL` en `supabase/functions/reminder-email/index.ts`.
- [ ] Configurar `.env` local y variables de Cloudflare; configurar los secretos de Supabase y de GitHub Actions.
- [ ] Configurar Spotify (Redirect URI y *User Management*), Resend (API key y remitente verificado) y comprobar el nombre del Worker en `wrangler.jsonc`.
- [ ] Crear el usuario administrador en Supabase Auth (Auto Confirm), desactivar el registro público y mantener activado el proveedor Email.
- [ ] Desplegar `spotify-playlist` sin `--no-verify-jwt` y el resto de funciones con `--no-verify-jwt`; redesplegar `reminder-email` tras editar sus textos.
- [ ] Ejecutar `npm run lint`, `npm run build` y `npm test` (57 + 32 comprobaciones) y probar en local/preview:
  - [ ] Cuenta atrás y fecha de la portada.
  - [ ] Enlaces «Cómo llegar» de ceremonia y celebración (abren el pin correcto en el móvil).
  - [ ] Botones «Añadir al calendario» (los `.ics` tienen la hora correcta).
  - [ ] Itinerario y horarios de autobuses.
  - [ ] FAQ de vestimenta y regalo; botón «Copiar IBAN» copia el IBAN real sin espacios.
  - [ ] Confirmación RSVP con teléfono + PIN y opciones de menú/autobuses.
  - [ ] Modo Día B automático (7 días antes) y forzado desde **Modos**; «Cómo llegar» usa la celebración.
  - [ ] Buscador de mesa (con invitados confirmados y mesa asignada) y álbum de fotos (subida y gestión en `/admin`).
  - [ ] Recordatorio por email con una prueba controlada (invocación manual con `force: true`).
  - [ ] Acceso a `/admin` con la cuenta real y cierre de sesión.
- [ ] Hacer commit y push a `main`; comprobar que Cloudflare despliega el último commit.
- [ ] Si la PWA instalada muestra una versión antigua, cerrarla y volver a abrirla (se actualiza sola).

---

## 13. Mapa rápido de archivos con placeholders

| Archivo | Qué contiene que haya que rellenar o revisar |
| --- | --- |
| `src/config/weddingConfig.ts` | Todos los textos y datos de la boda: URLs, fecha/hora, límite RSVP, lugares, itinerario, autobuses, IBAN, FAQs, foto, monograma, hashtag, opciones de menú, plantilla de WhatsApp. |
| `index.html` | Título, descripción SEO y `apple-mobile-web-app-title` duplicados de la configuración. |
| `public/images/hero-placeholder.svg` | Ilustración de ejemplo que se sustituye por la foto real. |
| `public/favicon.svg` | Símbolo de ejemplo; genera los iconos PWA con `npm run pwa:assets`. |
| `vite.config.ts` | Colores del manifest PWA (`theme_color`, `background_color`), alineados con `src/index.css`. |
| `supabase/schema.sql` | Fechas semilla de `wedding_config` (y comentarios de ejemplo). |
| `supabase/functions/reminder-email/index.ts` | `EMAIL_CONTENT` y `DEFAULT_SITE_URL` del correo de recordatorio. |
| `.env.example` | Plantilla de variables; se copia a `.env` (no versionado) y no se rellena con valores reales en el repo. |
| `wrangler.jsonc` | `name` del Worker de Cloudflare (`yesday`). |
| `README.md` | Ejemplos y URLs de documentación (`tu-web.example.com`, etc.); no afectan al funcionamiento. |

---

## 14. Lo que ya está decidido y no hace falta rellenar

- Novios: **Isabel y Javi** (solo nombres, sin apellidos).
- Fecha: **sábado 4 de septiembre de 2027** (la hora de la ceremonia sí es placeholder).
- Idioma y zona horaria: español (`es-ES`) y `Europe/Madrid`.
- Estructura de la web, panel, PWA, esquema SQL, Edge Functions, workflows y pruebas: ya implementados y verificados; no contienen placeholders funcionales más allá de los listados aquí.
