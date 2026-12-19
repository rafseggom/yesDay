// Pruebas de la logica compartida de RSVP (hash de PIN, telefonos y tokens).
// Node 24 importa directamente el modulo TypeScript de _shared/rsvp.ts.
// Uso: npm run test:functions
import {
  PIN_LOCK_MINUTES,
  PIN_MAX_ATTEMPTS,
  SESSION_TTL_SECONDS,
  createSessionToken,
  hashPin,
  isValidPin,
  normalizePhone,
  phoneLookupCandidates,
  resolveSessionTtl,
  safeEqualText,
  verifyPin,
  verifySessionToken,
} from '../functions/_shared/rsvp.ts'

let passed = 0
let failed = 0

function check(name, condition, detail = '') {
  if (condition) {
    passed += 1
    console.log('  ok  ' + name)
  } else {
    failed += 1
    console.log('FAIL  ' + name + (detail ? ' -> ' + detail : ''))
  }
}

console.log('== Telefono y PIN ==')
check('normalizePhone deja solo digitos', normalizePhone('+34 600-111-222') === '34600111222')
check('candidatos para un movil espanol de 9 digitos', JSON.stringify(phoneLookupCandidates('600 111 222')) === JSON.stringify(['600111222', '34600111222']))
check('candidatos con prefijo +34', JSON.stringify(phoneLookupCandidates('+34 600 111 222')) === JSON.stringify(['34600111222', '600111222']))
check('telefono demasiado corto no tiene candidatos', phoneLookupCandidates('60011').length === 0)
check('telefono extranjero solo se busca tal cual', JSON.stringify(phoneLookupCandidates('+44 7700 900123')) === JSON.stringify(['447700900123']))
check('PIN valido de 4 digitos', isValidPin('0123') === true)
check('PIN con letras no es valido', isValidPin('12a4') === false)
check('PIN de 3 digitos no es valido', isValidPin('123') === false)
check('PIN numerico (no string) no es valido', isValidPin(1234) === false)
check('constantes de bloqueo', PIN_MAX_ATTEMPTS === 5 && PIN_LOCK_MINUTES === 15)

console.log('== Hash del PIN ==')
const fastHash = await hashPin('2468', 10_000)
const hashParts = fastHash.split('$')
check('formato autodescriptivo', hashParts.length === 4 && hashParts[0] === 'pbkdf2_sha256' && hashParts[1] === '10000', fastHash.slice(0, 40))
check('el hash no contiene el PIN en claro', !fastHash.includes('2468'))
check('verifyPin acepta el PIN correcto', (await verifyPin('2468', fastHash)) === true)
check('verifyPin rechaza otro PIN', (await verifyPin('1357', fastHash)) === false)
const secondHash = await hashPin('2468', 10_000)
check('dos hashes del mismo PIN usan sales distintas', secondHash !== fastHash)
check('verifyPin rechaza formatos invalidos', (await verifyPin('2468', 'plain$2468')) === false)
check('verifyPin rechaza iteraciones peligrosas', (await verifyPin('2468', 'pbkdf2_sha256$1$c2FsdHNhbHRzYWx0$aGFzaA==')) === false)

const defaultHash = await hashPin('9876')
check('hash por defecto usa >= 100000 iteraciones', Number(defaultHash.split('$')[1]) >= 100_000, defaultHash.split('$')[1])
check('verifyPin funciona con el hash por defecto', (await verifyPin('9876', defaultHash)) === true)

console.log('== Token de sesion ==')
const secret = 'secreto-de-prueba-con-mas-de-32-caracteres'
const now = 1_800_000_000_000
const session = await createSessionToken('guest-uuid-1', secret, now, 3600)
check('token con dos partes', session.token.split('.').length === 2)
check('expiresAt es ISO y coherente', new Date(session.expiresAt).getTime() === now + 3600 * 1000)

const payload = await verifySessionToken(session.token, secret, now + 1000)
check('verifySessionToken devuelve el invitado', payload?.sub === 'guest-uuid-1' && payload.exp === Math.floor(now / 1000) + 3600)

check('token caducado se rechaza', (await verifySessionToken(session.token, secret, now + 3600 * 1000 + 1)) === null)
check('secreto incorrecto se rechaza', (await verifySessionToken(session.token, 'otro-secreto-distinto-1234567890', now)) === null)

const [payloadPart, signaturePart] = session.token.split('.')
const tamperedPayload = Buffer.from(JSON.stringify({ sub: 'otro-invitado', iat: 1, exp: 9_999_999_999 })).toString('base64url')
check('payload manipulado se rechaza', (await verifySessionToken(`${tamperedPayload}.${signaturePart}`, secret, now)) === null)
check('firma manipulada se rechaza', (await verifySessionToken(`${payloadPart}.AAAA${signaturePart.slice(4)}`, secret, now)) === null)
check('tokens malformados se rechazan', (await verifySessionToken('solo-una-parte', secret, now)) === null && (await verifySessionToken('a.b.c', secret, now)) === null && (await verifySessionToken(null, secret, now)) === null)

const defaultSession = await createSessionToken('guest-2', secret, now)
check('TTL por defecto de 24 h', defaultSession.expiresAt === new Date(now + SESSION_TTL_SECONDS * 1000).toISOString())

console.log('== Utilidades ==')
check('resolveSessionTtl usa el valor valido', resolveSessionTtl('7200') === 7200)
check('resolveSessionTtl aplica minimo y maximo', resolveSessionTtl('60') === 300 && resolveSessionTtl('99999999') === 7 * 24 * 60 * 60)
check('resolveSessionTtl ignora valores invalidos', resolveSessionTtl(undefined) === SESSION_TTL_SECONDS && resolveSessionTtl('abc') === SESSION_TTL_SECONDS)
check('safeEqualText compara cadenas', safeEqualText('secreto', 'secreto') === true && safeEqualText('secreto', 'otro') === false && safeEqualText('a', 'aa') === false)

console.log(`\nResult: ${passed} passed, ${failed} failed`)
process.exit(failed === 0 ? 0 : 1)
