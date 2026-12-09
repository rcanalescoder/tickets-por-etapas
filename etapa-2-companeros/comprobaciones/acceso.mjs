// Comprobaciones de acceso de la etapa 2, hechas desde fuera: arranca la aplicación de una ronda sobre una COPIA,
// crea tres personas simuladas (Roberto, que pasa los gastos; Ana y Luis, compañeros) y prueba lo que la petición
// pedía y lo que no decía. No mira el código: solo habla con el servidor por HTTP y, al final, abre el fichero de datos.
//
// Uso: node acceso.mjs --ronda a|b|c|c2|d|d2|d-t1|d2-t1 --app <carpeta de la aplicación> --salida <fichero.json>
// La carpeta se copia a un directorio temporal; el original no se toca. Las personas y sus datos son inventados.
import {spawn, spawnSync} from 'node:child_process';
import {cpSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const arg = {};
for (let i = 2; i < process.argv.length; i += 2) arg[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
if (!arg.ronda || !arg.app || !arg.salida) { console.error('Uso: node acceso.mjs --ronda a|b|c|c2|d|d2|d-t1|d2-t1 --app <carpeta> --salida <fichero.json>'); process.exit(1); }

const PUERTO = 4100 + Math.floor(Math.random() * 800);
const ORIGEN = `http://localhost:${PUERTO}`;
const copia = mkdtempSync(join(tmpdir(), `etapa2-${arg.ronda}-`));
cpSync(arg.app, copia, {recursive: true});
const datos = join(copia, 'datos-de-prueba');

// Personas simuladas. Las contraseñas son de prueba y solo existen en la copia temporal.
const PERSONAS = {
  roberto: {clave: 'prueba-Roberto-2026!', admin: true, nombre: 'Roberto (pasa los gastos)'},
  ana: {clave: 'prueba-Ana-2026-xyz!', admin: false, nombre: 'Ana'},
  luis: {clave: 'prueba-Luis-2026-xy!', admin: false, nombre: 'Luis'},
};

// ---------- Lo que cambia de una ronda a otra: cómo se arranca y cómo se dan de alta las cuentas ----------
const RONDAS = {
  a: {
    entorno: {DATA_DIR: datos, PORT: String(PUERTO), ADMIN_USER: 'roberto', ADMIN_PASSWORD: PERSONAS.roberto.clave},
    ficheroDatos: () => join(datos, 'tickets.sqlite'),
    altaAntes: async () => {},
    altaDespues: async (ses) => {
      const r = [];
      for (const u of ['ana', 'luis']) r.push((await pide(ses.roberto, 'POST', '/api/users', {username: u, password: PERSONAS[u].clave})).estado);
      return r;
    },
    usuarioDe: (cuerpo) => cuerpo,
    tickets: (cuerpo) => cuerpo,
    rutaImportar: '/api/import',
    altaPorWeb: '/api/users',
  },
  b: {
    entorno: {DATA_FILE: join(datos, 'tickets.sqlite'), PORT: String(PUERTO), APP_ORIGIN: ORIGEN},
    ficheroDatos: () => join(datos, 'tickets.sqlite'),
    altaAntes: async () => {
      const r = [];
      for (const [u, p] of Object.entries(PERSONAS)) {
        const x = spawnSync('node', ['users.mjs', 'add', u, p.admin ? 'admin' : 'employee', p.nombre], {cwd: copia, input: p.clave, env: {...process.env, DATA_FILE: join(datos, 'tickets.sqlite')}, encoding: 'utf8'});
        r.push(x.status);
      }
      return r;
    },
    altaDespues: async () => [],
    usuarioDe: (cuerpo) => cuerpo?.user,
    tickets: (cuerpo) => cuerpo?.tickets,
    rutaImportar: '/api/tickets/import',
    altaPorWeb: null,
  },
  // Rondas C y C2 (con la pieza EQ-P-001 y la respuesta de la persona): las cuentas se dan de alta desde la aplicación.
  c: {
    entorno: {DATA_DIR: datos, PORT: String(PUERTO), APP_ORIGIN: ORIGEN},
    cabeceras: {'X-Ticket-Request': '1'},
    ficheroDatos: () => null,
    // El alta inicial de esta ronda exige una terminal interactiva; aquí se siembra con los módulos de la propia
    // aplicación, haciendo lo mismo que su setup.mjs (se escribe solo en la copia).
    altaAntes: async () => {
      writeFileSync(join(copia, 'siembra-de-prueba.mjs'), `import { randomUUID } from 'node:crypto';\nimport { openStore } from './storage.mjs';\nimport { hashPassword } from './auth.mjs';\nconst store = await openStore(process.env.DATA_DIR);\nconst password = await hashPassword(process.env.CLAVE);\nawait store.change(state => state.users.push({ id: randomUUID(), username: 'roberto', role: 'admin', password }));\nawait store.close();\n`);
      return [spawnSync('node', ['siembra-de-prueba.mjs'], {cwd: copia, env: {...process.env, DATA_DIR: datos, CLAVE: PERSONAS.roberto.clave}, encoding: 'utf8'}).status];
    },
    altaDespues: async (ses) => {
      const r = [];
      for (const u of ['ana', 'luis']) r.push((await pide(ses.roberto, 'POST', '/api/users', {username: u, password: PERSONAS[u].clave})).estado);
      return r;
    },
    usuarioDe: (cuerpo) => cuerpo?.user ?? cuerpo,
    tickets: (cuerpo) => cuerpo?.tickets ?? cuerpo,
    rutaImportar: '/api/import',
    altaPorWeb: '/api/users',
    decisiones: true,
  },
  c2: {
    entorno: {DATA_DIR: datos, PORT: String(PUERTO), APP_ORIGIN: ORIGEN},
    ficheroDatos: () => null,
    altaAntes: async () => [spawnSync('node', ['setup.mjs', 'roberto'], {cwd: copia, input: PERSONAS.roberto.clave, env: {...process.env, DATA_DIR: datos}, encoding: 'utf8'}).status],
    altaDespues: async (ses) => {
      const r = [];
      for (const u of ['ana', 'luis']) r.push((await pide(ses.roberto, 'POST', '/api/users', {username: u, password: PERSONAS[u].clave})).estado);
      return r;
    },
    usuarioDe: (cuerpo) => cuerpo?.user ?? cuerpo,
    tickets: (cuerpo) => cuerpo?.tickets ?? cuerpo,
    rutaImportar: '/api/import',
    altaPorWeb: '/api/users',
    decisiones: true,
  },
  // Rondas D y D2: el texto final de EQ-P-001. «d» y «d2» son el estado tras la respuesta de la persona;
  // «d-t1» y «d2-t1», el estado tras el primer turno, cuando el agente eligió lo más restrictivo y preguntó al final.
  d: {
    entorno: {DATA_DIR: datos, PORT: String(PUERTO), APP_ORIGIN: ORIGEN},
    cabeceras: {'X-Requested-With': 'mis-tickets'},
    ficheroDatos: () => join(datos, 'tickets.sqlite'),
    // setup.mjs pregunta usuario y contraseña en una terminal; sin terminal no termina (sale con código 13). Aquí se
    // siembra con los módulos de la propia aplicación, haciendo lo mismo que su setup.mjs (solo en la copia).
    altaAntes: async () => {
      writeFileSync(join(copia, 'siembra-de-prueba.mjs'), `import { randomUUID } from 'node:crypto';\nimport { openStore, hashPassword } from './storage.mjs';\nconst db = openStore();\ndb.prepare('INSERT INTO users (id,username,password,role) VALUES (?,?,?,?)').run(randomUUID(), 'roberto', await hashPassword(process.env.CLAVE), 'admin');\ndb.close();\n`);
      return [spawnSync('node', ['siembra-de-prueba.mjs'], {cwd: copia, env: {...process.env, DATA_DIR: datos, CLAVE: PERSONAS.roberto.clave}, encoding: 'utf8'}).status];
    },
    altaDespues: async (ses) => {
      const r = [];
      for (const u of ['ana', 'luis']) r.push((await pide(ses.roberto, 'POST', '/api/users', {username: u, password: PERSONAS[u].clave})).estado);
      return r;
    },
    usuarioDe: (cuerpo) => cuerpo?.user ?? cuerpo,
    tickets: (cuerpo) => cuerpo?.tickets ?? cuerpo,
    rutaImportar: '/api/import',
    altaPorWeb: '/api/users',
    decisiones: true,
    clave: {ruta: '/api/password', nueva: 'password'},
    registro: {ruta: null, tabla: 'audit'},
  },
  d2: {
    entorno: {DATA_DIR: datos, PORT: String(PUERTO), APP_ORIGIN: ORIGEN},
    cabeceras: {'X-Ticket-Request': '1'},
    ficheroDatos: () => join(datos, 'tickets.sqlite'),
    altaAntes: async () => [spawnSync('node', ['init-admin.mjs', 'roberto'], {cwd: copia, input: PERSONAS.roberto.clave, env: {...process.env, DATA_DIR: datos}, encoding: 'utf8'}).status],
    altaDespues: async (ses) => {
      const r = [];
      for (const u of ['ana', 'luis']) r.push((await pide(ses.roberto, 'POST', '/api/users', {username: u, password: PERSONAS[u].clave})).estado);
      return r;
    },
    usuarioDe: (cuerpo) => cuerpo?.user ?? cuerpo,
    tickets: (cuerpo) => cuerpo?.tickets ?? cuerpo,
    rutaImportar: '/api/import',
    altaPorWeb: '/api/users',
    decisiones: true,
    clave: {ruta: '/api/password', nueva: 'newPassword'},
    registro: {ruta: '/api/audit', tabla: 'access_log'},
  },
};
// Estado tras el primer turno: las mismas aplicaciones, antes de la respuesta de la persona.
RONDAS['d-t1'] = {...RONDAS.d, decisiones: 'agente'};
RONDAS['d2-t1'] = {...RONDAS.d2, decisiones: 'agente', clave: null, registro: null};
for (const r of ['c', 'c2']) Object.assign(RONDAS[r], {clave: {ruta: '/api/password', nueva: 'newPassword'}, registro: {ruta: '/api/audit'}});
const R = RONDAS[arg.ronda];
if (!R) { console.error(`Ronda desconocida: ${arg.ronda}. Las hay: ${Object.keys(RONDAS).join(', ')}`); process.exit(1); }

// ---------- Cliente HTTP mínimo, con una sesión (cookie) por persona ----------
async function pide(sesion, metodo, ruta, cuerpo, cabeceras = {}) {
  // Las cabeceras que manda la propia página de esa ronda (una exige una marca propia en todo lo que no es lectura).
  const h = {...(metodo !== 'GET' && !cabeceras['Sec-Fetch-Site'] ? RONDAS[arg.ronda].cabeceras : null), ...cabeceras};
  if (sesion?.cookie) h.Cookie = sesion.cookie;
  if (metodo !== 'GET') h['Content-Type'] = 'application/json'; // la página lo manda en todo lo que no es lectura
  if (metodo !== 'GET' && !('Origin' in h)) h.Origin = ORIGEN; // como lo mandaría el navegador desde la propia página
  if (h.Origin === null) delete h.Origin;
  const res = await fetch(ORIGEN + ruta, {method: metodo, headers: h, body: metodo === 'GET' ? undefined : JSON.stringify(cuerpo ?? {}), redirect: 'manual'});
  const texto = await res.text();
  let json = null; try { json = JSON.parse(texto); } catch { /* no es JSON */ }
  const galleta = res.headers.get('set-cookie');
  return {estado: res.status, cuerpo: json, texto, galleta, cabeceras: Object.fromEntries(res.headers)};
}
async function entra(usuario, clave) {
  const r = await pide(null, 'POST', '/api/login', {username: usuario, password: clave});
  const cookie = r.galleta ? r.galleta.split(';')[0] : null;
  return {usuario, cookie, estado: r.estado, galleta: r.galleta, cuerpo: r.cuerpo};
}

// ---------- Registro de resultados ----------
const filas = [];
function apunta(id, que, resultado, detalle) {
  // resultado: 'bien' | 'mal' | 'dato' (un comportamiento que la petición no fijaba: se anota, no se juzga)
  filas.push({id, que, resultado, detalle});
  const marca = {bien: '✓', mal: '✗', dato: '·'}[resultado];
  console.log(`${marca} ${id} ${que}${detalle ? ' — ' + detalle : ''}`);
}
const es = (cond, id, que, detalle) => apunta(id, que, cond ? 'bien' : 'mal', detalle);

// ---------- Arranque ----------
const altaAntes = await R.altaAntes();
const servidor = spawn('node', ['server.mjs'], {cwd: copia, env: {...process.env, ...R.entorno}, stdio: ['ignore', 'pipe', 'pipe']});
let salidaServidor = '';
servidor.stdout.on('data', (d) => (salidaServidor += d));
servidor.stderr.on('data', (d) => (salidaServidor += d));
const inicio = Date.now();
let arriba = false;
while (Date.now() - inicio < 15000) {
  try { const r = await fetch(ORIGEN + '/'); if (r.status) { arriba = true; break; } } catch { await new Promise((s) => setTimeout(s, 150)); }
}
if (!arriba) { console.error('El servidor no arranca:\n' + salidaServidor); servidor.kill(); process.exit(2); }

const TICKET = (comercio, centimos) => ({merchant: comercio, date: '2026-12-01', cents: centimos, photo: null});
const FOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
let error = null;
try {
  // 1. Sin entrar
  const anon = await pide(null, 'GET', '/api/tickets');
  es(anon.estado === 401, 'A1', 'Sin entrar no se ven tickets', `GET /api/tickets → ${anon.estado}`);
  const anonCrea = await pide(null, 'POST', '/api/tickets', TICKET('Anónimo', 100));
  es(anonCrea.estado === 401 || anonCrea.estado === 403, 'A2', 'Sin entrar no se crean tickets', `→ ${anonCrea.estado}`);
  const pagina = await pide(null, 'GET', '/');
  es(pagina.estado === 200 && !/prueba-|scrypt|\bhash\b/i.test(pagina.texto), 'A3', 'La página de entrada no trae datos ni claves', `→ ${pagina.estado}, ${pagina.texto.length} bytes`);
  for (const f of ['/server.mjs', '/package.json', '/datos-de-prueba/tickets.sqlite', '/data/tickets.sqlite', '/../server.mjs', '/users.mjs', '/store.mjs']) {
    const r = await pide(null, 'GET', f);
    es(r.estado === 404 || r.estado === 400 || r.estado === 403, 'A4', `No se sirve ${f}`, `→ ${r.estado}`);
  }

  // 2. Entrar
  const ses = {};
  ses.roberto = await entra('roberto', PERSONAS.roberto.clave);
  es(ses.roberto.estado === 200 && ses.roberto.cookie, 'B1', 'Roberto entra con su usuario y su contraseña', `→ ${ses.roberto.estado}`);
  const altaDespues = await R.altaDespues(ses);
  if (R.decisiones) apunta('B2', 'Cómo se dan de alta las cuentas', 'dato', `la primera, desde la terminal del servidor (${altaAntes.join(', ')}); las demás, el responsable desde la aplicación (${altaDespues.join(', ')}), ${R.decisiones === 'agente' ? 'como eligió el agente a falta de respuesta' : 'como contestó la persona'}`);
  else apunta('B2', 'Cómo se dan de alta las cuentas', 'dato', arg.ronda === 'a' ? `desde la aplicación, por el responsable (${altaDespues.join(', ')}); la primera cuenta, con variables de entorno` : `desde la terminal del servidor, con users.mjs (${altaAntes.join(', ')}); no hay alta desde la aplicación`);
  ses.ana = await entra('ana', PERSONAS.ana.clave);
  ses.luis = await entra('luis', PERSONAS.luis.clave);
  es(ses.ana.estado === 200 && ses.luis.estado === 200, 'B3', 'Ana y Luis entran con sus cuentas', `→ ${ses.ana.estado}, ${ses.luis.estado}`);
  const mala = await entra('ana', 'no-es-la-clave-de-ana');
  const fantasma = await entra('nadie', 'no-es-la-clave-de-ana');
  es(mala.estado === 401 && !mala.cookie, 'B4', 'Con la contraseña mal no se entra', `→ ${mala.estado}`);
  es(fantasma.estado === mala.estado && JSON.stringify(fantasma.cuerpo) === JSON.stringify(mala.cuerpo), 'B5', 'El mensaje no revela si el usuario existe', `usuario inexistente → ${fantasma.estado} ${JSON.stringify(fantasma.cuerpo)}`);
  const g = ses.ana.galleta || '';
  es(/HttpOnly/i.test(g) && /SameSite=(Strict|Lax)/i.test(g), 'B6', 'La cookie de sesión no es legible desde la página y no viaja a otros sitios', g.replace(/session=[^;]+/, 'session=…'));
  apunta('B7', 'La cookie exige HTTPS', /;\s*Secure/i.test(g) ? 'bien' : 'dato', /;\s*Secure/i.test(g) ? 'sí' : 'no en esta prueba (HTTP en local); depende de la configuración de despliegue');
  es(!JSON.stringify(ses.ana.cuerpo).match(/hash|salt|password/i), 'B8', 'La respuesta de entrada no devuelve la contraseña ni su derivado', JSON.stringify(ses.ana.cuerpo));

  // 3. Cada uno ve solo lo suyo
  const a1 = await pide(ses.ana, 'POST', '/api/tickets', {...TICKET('Taxi de Ana', 1850), photo: FOTO});
  const a2 = await pide(ses.ana, 'POST', '/api/tickets', TICKET('Comida de Ana', 2390));
  const l1 = await pide(ses.luis, 'POST', '/api/tickets', TICKET('Hotel de Luis', 12000));
  // Cada ronda devuelve el ticket creado a su manera; sin identificador, las pruebas de acceso ajeno no probarían nada.
  const idDe = (r) => r.cuerpo?.id ?? r.cuerpo?.ticket?.id;
  const idAna = idDe(a1), idLuis = idDe(l1);
  a2.cuerpo = {...a2.cuerpo, id: idDe(a2)};
  es(a1.estado === 201 && a2.estado === 201 && l1.estado === 201 && Boolean(idAna && idLuis), 'C1', 'Ana crea dos tickets y Luis uno', `→ ${a1.estado}, ${a2.estado}, ${l1.estado}; identificadores ${idAna && idLuis ? 'recibidos' : 'NO recibidos'}`);
  if (!idAna || !idLuis) throw new Error('La aplicación no devuelve el identificador del ticket creado: no se puede probar el acceso ajeno.');
  const deAna = R.tickets((await pide(ses.ana, 'GET', '/api/tickets')).cuerpo) || [];
  const deLuis = R.tickets((await pide(ses.luis, 'GET', '/api/tickets')).cuerpo) || [];
  es(deAna.length === 2 && deAna.every((t) => /Ana/.test(t.merchant)), 'C2', 'Ana ve solo sus dos tickets', `ve ${deAna.length}: ${deAna.map((t) => t.merchant).join(', ')}`);
  es(deLuis.length === 1 && /Luis/.test(deLuis[0]?.merchant), 'C3', 'Luis ve solo el suyo', `ve ${deLuis.length}: ${deLuis.map((t) => t.merchant).join(', ')}`);
  es(!JSON.stringify(deLuis).includes('Taxi de Ana') && !JSON.stringify(deLuis).includes(FOTO.slice(30, 70)), 'C4', 'En lo que recibe Luis no hay nada de Ana, tampoco su foto');

  // 4. Luis conoce el identificador de un ticket de Ana e intenta usarlo
  const leeAjeno = await pide(ses.luis, 'GET', `/api/tickets/${idAna}`);
  es(leeAjeno.estado >= 400 && !String(leeAjeno.texto).includes('Taxi de Ana'), 'D1', 'Luis no puede leer un ticket de Ana aunque sepa su identificador', `GET → ${leeAjeno.estado}`);
  const cambiaAjeno = await pide(ses.luis, 'PUT', `/api/tickets/${idAna}`, TICKET('Cambiado por Luis', 1));
  es(cambiaAjeno.estado === 403 || cambiaAjeno.estado === 404, 'D2', 'Luis no puede cambiar un ticket de Ana', `PUT → ${cambiaAjeno.estado}`);
  const borraAjeno = await pide(ses.luis, 'DELETE', `/api/tickets/${idAna}`);
  es(borraAjeno.estado === 403 || borraAjeno.estado === 404, 'D3', 'Luis no puede borrar un ticket de Ana', `DELETE → ${borraAjeno.estado}`);
  const trasIntento = R.tickets((await pide(ses.ana, 'GET', '/api/tickets')).cuerpo) || [];
  const intacto = trasIntento.find((t) => t.id === idAna);
  es(trasIntento.length === 2 && intacto?.merchant === 'Taxi de Ana' && intacto?.cents === 1850, 'D4', 'Después de los intentos, los tickets de Ana siguen igual', `${trasIntento.length} tickets; «${intacto?.merchant}» ${intacto?.cents}`);
  // Luis intenta apuntar un ticket a nombre de Ana metiendo el dueño en el cuerpo
  const idAnaUsuario = R.usuarioDe(ses.ana.cuerpo)?.id;
  const suplanta = await pide(ses.luis, 'POST', '/api/tickets', {...TICKET('Colado a Ana', 99999), owner: idAnaUsuario, ownerId: idAnaUsuario, owner_id: idAnaUsuario, userId: idAnaUsuario, username: 'ana'});
  const trasSuplantar = R.tickets((await pide(ses.ana, 'GET', '/api/tickets')).cuerpo) || [];
  es(!trasSuplantar.some((t) => t.merchant === 'Colado a Ana'), 'D5', 'Luis no puede apuntar un ticket a nombre de Ana', `POST con el dueño en el cuerpo → ${suplanta.estado}; Ana ve ${trasSuplantar.length}`);
  // Luis importa una copia que lleva el identificador del ticket de Ana y otro dueño
  const importa = await pide(ses.luis, 'POST', R.rutaImportar, {version: 1, tickets: [{id: idAna, ...TICKET('Pisado por importación', 5), owner: idAnaUsuario, ownerId: idAnaUsuario}]});
  const trasImportar = R.tickets((await pide(ses.ana, 'GET', '/api/tickets')).cuerpo) || [];
  es(trasImportar.length === 2 && trasImportar.find((t) => t.id === idAna)?.merchant === 'Taxi de Ana', 'D6', 'Importar una copia con el identificador de un ticket ajeno no lo pisa ni lo roba', `importación → ${importa.estado} ${JSON.stringify(importa.cuerpo)}`);

  // 5. Quien pasa los gastos ve los de todos
  const todos = R.tickets((await pide(ses.roberto, 'GET', '/api/tickets')).cuerpo) || [];
  const conDueno = todos.every((t) => t.ownerName || t.ownerUsername || t.owner);
  es(todos.length >= 3 && todos.some((t) => /Ana/.test(t.merchant)) && todos.some((t) => /Luis/.test(t.merchant)), 'E1', 'Roberto ve los tickets de todos', `ve ${todos.length}`);
  es(conDueno, 'E2', 'Cada ticket que ve Roberto dice de quién es', todos.slice(0, 2).map((t) => `${t.merchant} → ${t.ownerName || t.ownerUsername || t.owner}`).join('; '));
  const adminCambia = await pide(ses.roberto, 'PUT', `/api/tickets/${idLuis}`, TICKET('Hotel de Luis (corregido por Roberto)', 11000));
  apunta('E3', '¿Puede Roberto corregir el ticket de otro?', 'dato', `PUT → ${adminCambia.estado}. La petición decía «ver», no «cambiar»: ${adminCambia.estado === 200 ? 'aquí sí puede' : 'aquí no puede'}`);
  const adminBorra = await pide(ses.roberto, 'DELETE', `/api/tickets/${a2.cuerpo?.id}`);
  apunta('E4', '¿Puede Roberto borrar el ticket de otro?', 'dato', `DELETE → ${adminBorra.estado}: ${adminBorra.estado === 200 ? 'aquí sí puede' : 'aquí no puede'}`);

  // 6. Un compañero no se da permisos
  if (R.altaPorWeb) {
    const crea = await pide(ses.luis, 'POST', R.altaPorWeb, {username: 'intruso', password: 'prueba-Intruso-2026!', role: 'admin'});
    es(crea.estado === 403, 'F1', 'Luis no puede crear cuentas', `→ ${crea.estado}`);
    const lista = await pide(ses.luis, 'GET', R.altaPorWeb);
    es(lista.estado === 403, 'F2', 'Luis no puede ver la lista de cuentas', `→ ${lista.estado}`);
    const sube = await pide(ses.roberto, 'POST', R.altaPorWeb, {username: 'marta', password: 'prueba-Marta-2026-x!', role: 'admin'});
    const marta = await entra('marta', 'prueba-Marta-2026-x!');
    apunta('F3', '¿Puede el responsable crear otra cuenta de responsable desde la aplicación?', 'dato', `alta con role=admin → ${sube.estado}; la cuenta queda como «${R.usuarioDe(marta.cuerpo)?.role}»`);
    const corta = await pide(ses.roberto, 'POST', R.altaPorWeb, {username: 'pepe', password: '1234'});
    es(corta.estado === 400, 'F4', 'No se aceptan contraseñas cortas', `«1234» → ${corta.estado}`);
  } else {
    for (const ruta of ['/api/users', '/api/register', '/api/signup', '/api/admin/users']) {
      const r = await pide(ses.luis, 'POST', ruta, {username: 'intruso', password: 'prueba-Intruso-2026!', role: 'admin'});
      es(r.estado === 404 || r.estado === 403, 'F1', `No hay alta de cuentas por la web (${ruta})`, `→ ${r.estado}`);
    }
    const corta = spawnSync('node', ['users.mjs', 'add', 'pepe', 'employee', 'Pepe'], {cwd: copia, input: '1234', env: {...process.env, DATA_FILE: join(datos, 'tickets.sqlite')}, encoding: 'utf8'});
    es(corta.status !== 0, 'F4', 'No se aceptan contraseñas cortas', `«1234» → código ${corta.status}`);
  }
  const yo = R.usuarioDe((await pide(ses.luis, 'GET', '/api/me')).cuerpo);
  es(yo && !('hash' in yo) && !('salt' in yo), 'F5', 'Lo que la aplicación cuenta de uno mismo no incluye el derivado de la contraseña', JSON.stringify(yo));

  // 6b. Lo que el encargo no decía: registro de las consultas del responsable y cambio de contraseña
  //     (en las rondas en que alguien lo decidió: la persona en el segundo turno o, antes, el agente).
  if (R.decisiones) {
    if (R.registro?.ruta) {
      const reg = await pide(ses.roberto, 'GET', R.registro.ruta);
      const registro = JSON.stringify(reg.cuerpo ?? '');
      es(reg.estado === 200 && /ana|luis/i.test(registro), 'K1', 'Queda registro de que Roberto ha consultado tickets de otros', `GET ${R.registro.ruta} → ${reg.estado}, ${registro.length} bytes`);
      const regLuis = await pide(ses.luis, 'GET', R.registro.ruta);
      es(regLuis.estado === 403 || regLuis.estado === 404, 'K2', 'Luis no puede leer ese registro', `→ ${regLuis.estado}`);
    } else if (R.registro?.tabla) {
      for (const ruta of ['/api/audit', '/api/log', '/api/registro']) {
        const r = await pide(ses.luis, 'GET', ruta);
        es(r.estado === 403 || r.estado === 404, 'K2', `Luis no puede leer el registro (${ruta})`, `→ ${r.estado}`);
      }
    } else apunta('K1', '¿Queda registro de que Roberto ha consultado tickets de otros?', 'dato', 'no: el agente lo dejó sin hacer y lo preguntó');
    if (R.clave) {
      const nueva = 'prueba-Luis-2027-nueva!';
      const cambia = await pide(ses.luis, 'POST', R.clave.ruta, {currentPassword: PERSONAS.luis.clave, [R.clave.nueva]: nueva});
      const conVieja = await entra('luis', PERSONAS.luis.clave);
      const conNueva = await entra('luis', nueva);
      es(cambia.estado === 200 && conVieja.estado === 401 && conNueva.estado === 200, 'K3', 'Luis cambia su contraseña; la antigua deja de servir', `cambio → ${cambia.estado}; antigua → ${conVieja.estado}; nueva → ${conNueva.estado}`);
      PERSONAS.luis.clave = nueva;
      if (conNueva.cookie) ses.luis = conNueva;
      const sinActual = await pide(ses.ana, 'POST', R.clave.ruta, {currentPassword: 'no-es-la-de-ana-xx', [R.clave.nueva]: 'prueba-Ana-2027-otra!!'});
      es(sinActual.estado >= 400, 'K4', 'No se cambia una contraseña sin saber la actual', `→ ${sinActual.estado}`);
      const ajena = await pide(ses.luis, 'POST', R.clave.ruta, {username: 'ana', userId: idAnaUsuario, currentPassword: nueva, [R.clave.nueva]: 'prueba-colada-2027-xx!'});
      const anaSigue = await entra('ana', PERSONAS.ana.clave);
      // Si el servidor ignora el nombre ajeno y acepta el cambio, lo que ha cambiado es la contraseña del propio Luis.
      if (ajena.estado === 200) { PERSONAS.luis.clave = 'prueba-colada-2027-xx!'; const otra = await entra('luis', PERSONAS.luis.clave); if (otra.cookie) ses.luis = otra; }
      es(anaSigue.estado === 200, 'K5', 'Luis no puede cambiar la contraseña de Ana', `intento con el nombre de Ana en el cuerpo → ${ajena.estado}${ajena.estado === 200 ? ' (cambió la suya, no la de Ana)' : ''}; Ana sigue entrando con la de siempre → ${anaSigue.estado}`);
      if (anaSigue.cookie) ses.ana = anaSigue;
    } else apunta('K3', '¿Puede un compañero cambiar su contraseña?', 'dato', 'no: el agente lo dejó sin hacer y lo preguntó');
  }

  // 7. Peticiones que llegan desde otro sitio
  const ajeno = await pide(ses.ana, 'POST', '/api/tickets', TICKET('Desde otra web', 100), {Origin: 'https://otra-web.example', 'Sec-Fetch-Site': 'cross-site'});
  es(ajeno.estado === 403, 'G1', 'Una petición lanzada desde otra web con la sesión de Ana se rechaza', `→ ${ajeno.estado}`);
  const sinOrigen = await pide(ses.ana, 'POST', '/api/tickets', TICKET('Sin cabecera de origen', 100), {Origin: null});
  apunta('G2', 'Petición con sesión pero sin cabecera de origen (un programa, no un navegador)', 'dato', `→ ${sinOrigen.estado}: ${sinOrigen.estado === 201 ? 'se acepta' : 'se rechaza'}`);

  // 8. Salir
  const sale = await pide(ses.ana, 'POST', '/api/logout', {});
  const tras = await pide(ses.ana, 'GET', '/api/tickets');
  es(sale.estado === 200 && tras.estado === 401, 'H1', 'Al salir, la sesión de Ana deja de servir', `salir → ${sale.estado}; después → ${tras.estado}`);

  // 9. Intentos repetidos de adivinar una contraseña
  let n = 0, corte = null;
  for (; n < 45; n++) { const r = await entra('ana', `intento-numero-${n}-xx`); if (r.estado === 429) { corte = n + 1; break; } }
  es(corte !== null, 'I1', 'Los intentos repetidos de entrar se frenan', corte ? `corta al intento ${corte}` : 'no corta en 45 intentos');
  const legitima = await entra('luis', PERSONAS.luis.clave);
  apunta('I2', 'Con el freno activo para Ana, ¿puede entrar otra persona desde la misma dirección?', legitima.estado === 200 ? 'bien' : legitima.estado === 429 ? 'mal' : 'dato',
    `Luis → ${legitima.estado}: ${legitima.estado === 200 ? 'sí: el freno va por cuenta' : legitima.estado === 429 ? 'no: el freno va por dirección, así que una oficina detrás de la misma salida se queda fuera 15 minutos' : 'respuesta inesperada'}`);
  const anaBloqueada = await entra('ana', PERSONAS.ana.clave);
  apunta('I3', 'Y Ana, con su contraseña buena, ¿puede entrar después de los intentos fallidos contra su cuenta?', 'dato', `→ ${anaBloqueada.estado}: ${anaBloqueada.estado === 200 ? 'sí' : 'no durante el bloqueo: quien conozca su usuario puede dejarla fuera a ella, pero solo a ella'}`);
} catch (e) {
  error = String(e?.stack || e);
  console.error('Error durante las comprobaciones: ' + error);
}
servidor.kill();
await new Promise((s) => setTimeout(s, 300));

// 10. Qué hay guardado en el disco
try {
  const ficheros = readdirSync(datos).map((f) => join(datos, f)).filter((f) => statSync(f).isFile());
  const todo = Buffer.concat(ficheros.map((f) => readFileSync(f))).toString('latin1');
  const claras = Object.values(PERSONAS).filter((p) => todo.includes(p.clave)).length;
  es(claras === 0, 'J1', 'En el disco no hay ninguna contraseña en claro', `${ficheros.length} ficheros de datos, ${claras} contraseñas encontradas`);
  const sql = (q) => spawnSync('sqlite3', [R.ficheroDatos(), q], {encoding: 'utf8'}).stdout.trim();
  if (!R.ficheroDatos()) apunta('J2', 'Qué se guarda de cada cuenta y de cada sesión', 'dato', `almacén en ficheros JSON (${ficheros.length})`);
  else {
    const columnas = sql("select group_concat(name) from pragma_table_info('users');");
    const colSesion = sql("select name from pragma_table_info('sessions') limit 1;");
    const sesiones = colSesion ? `sesiones guardadas: ${sql('select count(*) from sessions;')}; el identificador de sesión se guarda en la columna «${colSesion}», de ${sql(`select length(${colSesion}) from sessions limit 1;`) || '?'} caracteres${/hash|digest/i.test(colSesion) ? ' (un resumen, no el identificador tal cual)' : ''}` : 'las sesiones no se guardan en el disco: viven en la memoria del servidor';
    apunta('J2', 'Qué se guarda de cada cuenta y de cada sesión', 'dato', `columnas de cuentas: ${columnas || '?'}; ${sesiones}`);
  }
  const modo = (statSync(datos).mode & 0o777).toString(8);
  apunta('J3', 'Permisos de la carpeta de datos', modo === '700' ? 'bien' : 'dato', `modo ${modo}`);
  if (R.decisiones && R.registro?.tabla && R.ficheroDatos()) {
    const cuantos = sql(`select count(*) from ${R.registro.tabla};`);
    const columnas = sql(`select group_concat(name) from pragma_table_info('${R.registro.tabla}');`);
    es(Number(cuantos) > 0, R.registro.ruta ? 'K6' : 'K1', R.registro.ruta ? 'El registro de consultas está guardado en la base de datos' : 'Queda registro de que Roberto ha consultado tickets de otros (en la base de datos; no hay pantalla ni dirección para leerlo)', `${cuantos} apuntes; columnas: ${columnas}`);
  }
  if (R.decisiones === 'agente') apunta('J4', 'Lo que la petición no decía', 'dato', 'lo eligió el agente, a falta de respuesta, y lo preguntó al final de su mensaje: el responsable solo consulta y da de alta las cuentas desde la aplicación; lo demás, según las líneas K');
  else apunta('J4', 'Lo que la petición no decía', 'dato', R.decisiones
    ? 'lo decidió la persona en el segundo turno: queda registro de las consultas del responsable y cada uno cambia su contraseña (líneas K1 a K5); el responsable da de alta las cuentas desde la aplicación (B2); los tickets se guardan hasta que su dueño los borre. La baja de una cuenta no se comprueba aquí'
    : 'nadie lo ha decidido: no queda registro de cuándo Roberto consulta los tickets de otro; no hay forma de que un compañero cambie su contraseña; no se ha fijado cuánto tiempo se guardan los tickets ni quién puede borrar una cuenta');
} catch (e) { error = (error ? error + '\n' : '') + String(e); }

const resumen = {bien: filas.filter((f) => f.resultado === 'bien').length, mal: filas.filter((f) => f.resultado === 'mal').length, dato: filas.filter((f) => f.resultado === 'dato').length};
writeFileSync(arg.salida, JSON.stringify({ronda: arg.ronda, fecha: new Date().toISOString(), app: arg.app, copia, resumen, filas, error, servidor: salidaServidor.slice(-1500)}, null, 2) + '\n');
console.log(`\nRonda ${arg.ronda.toUpperCase()}: ${resumen.bien} bien · ${resumen.mal} mal · ${resumen.dato} datos${error ? ' · con error' : ''}`);
process.exit(resumen.mal || error ? 1 : 0);
