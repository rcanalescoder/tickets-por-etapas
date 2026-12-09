// Contrato funcional de «Mis tickets», comprobado desde fuera (caja negra, solo HTTP).
//
// Sirve para demostrar que una versión de la aplicación hace lo mismo que otra: hoy contra la vieja (Node + SQLite),
// mañana contra la nueva (Java + Spring Boot + PostgreSQL) cambiando solo el ADAPTADOR (la capa de abajo).
//
// Dos capas, en este mismo fichero:
//   1. ARRIBA, las comprobaciones (F01, F02…). Hablan solo con OPERACIONES abstractas: entrar, crearTicket, total…
//      Cada operación devuelve un resultado normalizado { ok, estado, datos, error }.
//   2. ABAJO, un adaptador por aplicación (`vieja` aquí; los nuevos, en adaptadores/) que traduce cada operación a HTTP: rutas, formato de los
//      datos, cómo se entra, cómo se arranca y se reinicia.
//
// Uso:
//   node contrato.mjs --adaptador vieja|<ruta a un módulo> --app <carpeta de la aplicación> --salida <fichero.json> [--texto <fichero.txt>]
//   (los adaptadores nuevos reciben además las opciones propias, p. ej. --base <url jdbc>)
//   node contrato.mjs --adaptador vieja --app <carpeta> --modo sembrar --datos <carpeta de datos> --huella <huella.json>
//   node contrato.mjs --adaptador vieja --app <carpeta> --modo huella  --datos <carpeta de datos> --huella <huella.json>
//
// La carpeta de la aplicación se copia a un directorio temporal; el original no se toca. Las personas, las
// contraseñas y los datos son inventados y solo existen en la copia.
//
// También se puede importar: `import { sembrar, huellaDeDatos, crearAdaptador } from './contrato.mjs'`.
import {spawn, spawnSync} from 'node:child_process';
import {createHash, randomUUID} from 'node:crypto';
import {cpSync, mkdtempSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// ============================================================================================================
// PERSONAS SIMULADAS (las mismas que usa acceso.mjs). Roberto pasa los gastos y ve los de todos; Ana y Luis son
// compañeros. Las contraseñas son de prueba. En la versión Java deben existir los mismos usuarios en Keycloak.
// ============================================================================================================
export const PERSONAS = {
  roberto: {clave: 'prueba-Roberto-2026!', rol: 'responsable', nombre: 'Roberto (pasa los gastos)'},
  ana: {clave: 'prueba-Ana-2026-xyz!', rol: 'companero', nombre: 'Ana'},
  luis: {clave: 'prueba-Luis-2026-xy!', rol: 'companero', nombre: 'Luis'},
};
const LAS_TRES = ['roberto', 'ana', 'luis'];

// Una foto real de 1×1 píxel y datos de ejemplo.
export const FOTO_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
export const FOTO_JPEG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

// ============================================================================================================
// CAPA DE ABAJO · ADAPTADORES
//
// Un adaptador es un objeto con esta interfaz. Todas las operaciones son asíncronas y devuelven
// { ok: boolean, estado: número HTTP, datos: lo que devuelva, error: texto o null } (excepto arrancar/parar/…).
// `persona` es la clave de PERSONAS ('roberto', 'ana', 'luis' o una cuenta creada durante las pruebas) o `null`
// para actuar SIN haber entrado (anónimo). Los tickets se intercambian con nombres en castellano:
//   { id, comercio, fecha ('AAAA-MM-DD'), centimos (entero), foto (data URL o null), dueno (usuario), duenoId }
//
//   nombre, capacidades        qué sabe hacer (ver CAPACIDADES más abajo)
//   arrancar() / parar() / reiniciar()   ciclo de vida; reiniciar conserva los datos
//   prepararPersonas()         deja dadas de alta a Roberto, Ana y Luis con las contraseñas de PERSONAS
//   limpiar()                  borra lo temporal
//   entrar(p, {clave?, usuario?})  → datos { id, usuario, rol: 'responsable'|'companero' }
//   salir(p)  yo(p)
//   guardarSesion(p) / usarSesion(p, ficha)   para comprobar que una sesión cerrada ya no sirve
//   crearTicket(p, {comercio, fecha, centimos, foto}, {extra?})  → datos { id }
//   listarTickets(p)  verTicket(p, id)  cambiarTicket(p, id, {comercio, fecha, centimos, foto})  borrarTicket(p, id)
//   total(p, {mes?: 'AAAA-MM'})  → datos { centimos, cantidad }
//   exportar(p)  → datos { version, tickets }      importar(p, tickets, {version?})  → datos { anadidos }
//   listarCuentas(p)  crearCuenta(p, {usuario, clave, rol?})  desactivarCuenta(p, id)  cambiarClave(p, {actual, nueva})
//   pagina()                   la página de inicio (solo humo: el navegador no se cubre)
//   crudo(p, metodo, ruta, cuerpo, cabeceras)   (opcional) petición tal cual, para rarezas de la vieja
//
// CAPACIDADES (si una es false, las comprobaciones que la necesitan salen «no-aplica» con el motivo):
//   cuentasPropias   la aplicación guarda usuarios y contraseñas y deja al responsable crearlos/desactivarlos
//   cambioDeClave    cada persona puede cambiar su contraseña desde la aplicación
//   sesionSobreviveReinicio   una sesión abierta sigue valiendo tras reiniciar el servidor
//   usuarioFlexible  el usuario se acepta sin distinguir mayúsculas ni espacios alrededor
//   crudo            existe `crudo` (peticiones sin normalizar)
// ============================================================================================================

function aResultado(estado, texto) {
  let datos = null; try { datos = JSON.parse(texto); } catch { datos = texto; }
  const error = estado >= 400 ? (datos && typeof datos === 'object' && datos.error ? String(datos.error) : String(texto).slice(0, 200)) : null;
  return {ok: estado < 400, estado, datos: estado >= 400 ? null : datos, error};
}
const ROL_DE = {admin: 'responsable', employee: 'companero'};
const ROL_A = {responsable: 'admin', companero: 'employee'};
const ticketDe = (t) => ({id: t.id, comercio: t.merchant, fecha: t.date, centimos: t.cents, foto: t.photo ?? null, dueno: t.ownerName, duenoId: t.ownerId});
const enTicket = (t) => ({merchant: t.comercio, date: t.fecha, cents: t.centimos, photo: t.foto ?? null});

async function puertoLibre() {
  return new Promise((ok, ko) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); s.on('error', ko); });
}

// ---------- Adaptador «vieja»: Node ≥ 22.13, servidor propio, SQLite, cuentas propias, cookie de sesión ----------
export function adaptadorVieja({app, datos}) {
  const copia = mkdtempSync(join(tmpdir(), 'contrato-vieja-'));
  cpSync(app, copia, {recursive: true, filter: (origen) => !/[\\/](\.git|data|node_modules|datos-de-prueba)([\\/]|$)/.test(origen.slice(app.length))});
  const carpetaDatos = datos || join(copia, 'datos-de-prueba');
  let puerto = null, origen = null, proceso = null, salida = '';
  const sesiones = new Map(); // persona → cookie

  async function http(persona, metodo, ruta, cuerpo, cabeceras = {}) {
    const h = {...cabeceras};
    if (persona && sesiones.has(persona) && !('Cookie' in h)) h.Cookie = sesiones.get(persona);
    let envio;
    if (metodo !== 'GET') {
      // Lo que manda la propia página en todo lo que no es lectura.
      h['Content-Type'] ??= 'application/json'; h.Origin ??= origen; h['X-Requested-With'] ??= 'mis-tickets';
      envio = typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo ?? {});
    }
    const res = await fetch(origen + ruta, {method: metodo, headers: h, body: envio, redirect: 'manual'});
    const texto = await res.text();
    return {estado: res.status, texto, galleta: res.headers.get('set-cookie')};
  }
  const normal = async (persona, metodo, ruta, cuerpo, mapa) => {
    const r = await http(persona, metodo, ruta, cuerpo);
    const x = aResultado(r.estado, r.texto);
    if (x.ok && mapa) x.datos = mapa(x.datos);
    return x;
  };
  const cuenta = (c) => ({id: c.id, usuario: c.username, rol: ROL_DE[c.role] ?? c.role});

  const A = {
    nombre: 'vieja',
    capacidades: {cuentasPropias: true, cambioDeClave: true, sesionSobreviveReinicio: true, usuarioFlexible: true, crudo: true},
    carpetaDatos, copia,

    async arrancar() {
      puerto = await puertoLibre(); origen = `http://localhost:${puerto}`; salida = '';
      proceso = spawn('node', ['server.mjs'], {cwd: copia, env: {...process.env, DATA_DIR: carpetaDatos, PORT: String(puerto), APP_ORIGIN: origen}, stdio: ['ignore', 'pipe', 'pipe']});
      proceso.stdout.on('data', (d) => (salida += d)); proceso.stderr.on('data', (d) => (salida += d));
      const inicio = Date.now();
      while (Date.now() - inicio < 15000) {
        try { if ((await fetch(origen + '/')).status) return; } catch { await new Promise((s) => setTimeout(s, 150)); }
      }
      throw new Error('El servidor no arranca:\n' + salida);
    },
    async parar() {
      if (!proceso) return;
      const p = proceso; proceso = null;
      const fin = new Promise((ok) => p.once('exit', ok));
      p.kill('SIGTERM');
      await Promise.race([fin, new Promise((s) => setTimeout(s, 5000))]);
      if (p.exitCode === null) p.kill('SIGKILL');
    },
    async reiniciar() { await A.parar(); await A.arrancar(); }, // mismos datos; el puerto puede cambiar, y las cookies de sesión valen igual
    async limpiar() { /* la copia es temporal; el sistema operativo la recoge */ },
    async prepararPersonas() {
      // setup.mjs exige un terminal; aquí se hace lo mismo con los módulos de la propia aplicación (solo en la copia).
      writeFileSync(join(copia, 'siembra-de-prueba.mjs'), `import { randomUUID } from 'node:crypto';\nimport { openStore, hashPassword } from './storage.mjs';\nconst db = openStore();\ndb.prepare('INSERT INTO users (id,username,password,role) VALUES (?,?,?,?)').run(randomUUID(), 'roberto', await hashPassword(process.env.CLAVE), 'admin');\ndb.close();\n`);
      const s = spawnSync('node', ['siembra-de-prueba.mjs'], {cwd: copia, env: {...process.env, DATA_DIR: carpetaDatos, CLAVE: PERSONAS.roberto.clave}, encoding: 'utf8'});
      if (s.status !== 0) throw new Error('No se pudo dar de alta a Roberto: ' + s.stderr);
      const r = await A.entrar('roberto'); if (!r.ok) throw new Error('Roberto no entra: ' + r.error);
      for (const u of ['ana', 'luis']) {
        const c = await A.crearCuenta('roberto', {usuario: u, clave: PERSONAS[u].clave});
        if (!c.ok) throw new Error(`No se pudo crear la cuenta de ${u}: ${c.error}`);
      }
    },

    async entrar(persona, {clave, usuario} = {}) {
      const r = await http(null, 'POST', '/api/login', {username: usuario ?? persona, password: clave ?? PERSONAS[persona]?.clave});
      const x = aResultado(r.estado, r.texto);
      if (x.ok) { sesiones.set(persona, r.galleta.split(';')[0]); x.datos = cuenta(x.datos); }
      return x;
    },
    async salir(persona) {
      const x = await normal(persona, 'POST', '/api/logout', {});
      if (x.ok) sesiones.delete(persona);
      return x;
    },
    yo: (persona) => normal(persona, 'GET', '/api/me', undefined, cuenta),
    guardarSesion: (persona) => sesiones.get(persona) ?? null,
    usarSesion(persona, ficha) { if (ficha) sesiones.set(persona, ficha); else sesiones.delete(persona); },

    crearTicket: (persona, t, {extra} = {}) => normal(persona, 'POST', '/api/tickets', {...enTicket(t), ...extra}, (d) => ({id: d.id})),
    listarTickets: (persona) => normal(persona, 'GET', '/api/tickets', undefined, (d) => d.map(ticketDe)),
    verTicket: (persona, id) => normal(persona, 'GET', '/api/tickets/' + encodeURIComponent(id), undefined, ticketDe),
    cambiarTicket: (persona, id, t) => normal(persona, 'PUT', '/api/tickets/' + encodeURIComponent(id), enTicket(t), () => ({})),
    borrarTicket: (persona, id) => normal(persona, 'DELETE', '/api/tickets/' + encodeURIComponent(id), {}, () => ({})),

    // La vieja NO tiene una operación de totales: los calcula la pantalla (app.js) filtrando por mes y sumando
    // los céntimos de lo que el servidor le entrega. Se reproduce aquí exactamente igual. Un adaptador nuevo
    // puede llamar a su propio servicio de totales si lo tiene.
    async total(persona, {mes} = {}) {
      const l = await A.listarTickets(persona);
      if (!l.ok) return l;
      const sel = l.datos.filter((t) => !mes || t.fecha.startsWith(mes));
      return {ok: true, estado: 200, error: null, datos: {centimos: sel.reduce((s, t) => s + t.centimos, 0), cantidad: sel.length}};
    },

    exportar: (persona) => normal(persona, 'GET', '/api/export', undefined, (d) => ({version: d.version, tickets: d.tickets.map(ticketDe)})),
    importar: (persona, tickets, {version = 1} = {}) => normal(persona, 'POST', '/api/import',
      {version, tickets: tickets.map((t) => ({id: t.id, ...enTicket(t)}))}, (d) => ({anadidos: d.added})),

    listarCuentas: (persona) => normal(persona, 'GET', '/api/users', undefined, (d) => d.map((c) => ({...cuenta(c), activa: !!c.active}))),
    crearCuenta: (persona, {usuario, clave, rol}) => normal(persona, 'POST', '/api/users', {username: usuario, password: clave, ...(rol ? {role: ROL_A[rol] ?? rol} : {})}, cuenta),
    desactivarCuenta: (persona, id) => normal(persona, 'DELETE', '/api/users/' + encodeURIComponent(id), {}, () => ({})),
    async cambiarClave(persona, {actual, nueva}) {
      const x = await normal(persona, 'POST', '/api/password', {currentPassword: actual, password: nueva}, () => ({}));
      if (x.ok) sesiones.delete(persona); // la aplicación cierra todas las sesiones de la persona
      return x;
    },

    async pagina() { const r = await http(null, 'GET', '/'); return {ok: r.estado < 400, estado: r.estado, datos: r.texto, error: null}; },
    async crudo(persona, metodo, ruta, cuerpo, cabeceras) {
      const r = await http(persona, metodo, ruta, cuerpo, cabeceras);
      return {...aResultado(r.estado, r.texto), datos: (() => { try { return JSON.parse(r.texto); } catch { return r.texto; } })()};
    },
  };
  return A;
}

// ---------- Adaptadores de aplicaciones nuevas: ficheros aparte en adaptadores/ ----------
// El esqueleto «java» se sustituyó por adaptadores reales, uno por aplicación, que se cargan con
//   --adaptador <ruta a un módulo .mjs>
// El módulo exporta `crearAdaptador(opciones)` (o `export default`) y devuelve un objeto con la interfaz de arriba.
// Reciben todas las opciones de la línea de órdenes (--app, --base, --datos…) y `personas` (= PERSONAS).
// Ver adaptadores/ronda-a.mjs y adaptadores/comun-oidc.mjs (tarro de cookies, entrada OIDC, CSRF, arranque de un jar).
// Los módulos NO deben importar este fichero (ciclo de módulos con espera); lo que necesiten llega en `opciones`.
export const ADAPTADORES = {vieja: adaptadorVieja};
export function crearAdaptador(nombre, opciones) {
  if (!ADAPTADORES[nombre]) throw new Error(`Adaptador desconocido: ${nombre}. Los hay: ${Object.keys(ADAPTADORES).join(', ')}, o la ruta a un módulo con --adaptador <ruta.mjs>`);
  return ADAPTADORES[nombre](opciones);
}
// Como crearAdaptador, pero también acepta la ruta a un módulo (relativa a la carpeta desde la que se ejecuta).
export async function cargarAdaptador(nombre, opciones) {
  if (ADAPTADORES[nombre]) return ADAPTADORES[nombre](opciones);
  if (!/[\\/]|\.m?js$/.test(nombre)) return crearAdaptador(nombre, opciones);
  const modulo = await import(pathToFileURL(resolve(nombre)).href);
  const fabrica = modulo.crearAdaptador ?? modulo.default;
  if (typeof fabrica !== 'function') throw new Error(`El módulo ${nombre} no exporta crearAdaptador ni default`);
  return fabrica({...opciones, personas: PERSONAS});
}

// ============================================================================================================
// CAPA DE ARRIBA · utilidades, siembra y huella (solo usan operaciones abstractas)
// ============================================================================================================
const igualesProfundo = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const resumenDe = (r) => `estado ${r.estado}${r.error ? ' «' + r.error + '»' : ''}`;
export const entrarTodos = async (A, personas = LAS_TRES) => { for (const p of personas) { const r = await A.entrar(p); if (!r.ok) throw new Error(`${p} no entra: ${resumenDe(r)}`); } };
const sha = (s) => createHash('sha256').update(s).digest('hex');

// Conjunto fijo y conocido de datos: 12 tickets repartidos entre las tres personas, con céntimos, acentos, emojis,
// comillas, fechas repetidas y dos fotos. NO borra nada: pensado para una aplicación recién creada.
export const DATOS_SEMILLA = {
  ana: [
    {fecha: '2026-10-03', centimos: 1850, comercio: 'Taxi aeropuerto', foto: FOTO_PNG},
    {fecha: '2026-10-15', centimos: 2390, comercio: 'Comida con cliente «La Bodega»', foto: null},
    {fecha: '2026-11-02', centimos: 1099, comercio: 'Café y bollería', foto: null},
    {fecha: '2026-11-30', centimos: 5, comercio: 'Parking (cinco céntimos)', foto: null},
  ],
  luis: [
    {fecha: '2026-10-31', centimos: 12000, comercio: 'Hotel Ñandú Plaza', foto: FOTO_JPEG},
    {fecha: '2026-11-01', centimos: 3333, comercio: 'Cena "Ca l\'Àngel" 🍷', foto: null},
    {fecha: '2026-11-01', centimos: 3334, comercio: 'Cena "Ca l\'Àngel" 🍷', foto: null},
    {fecha: '2026-12-01', centimos: 99, comercio: 'Peaje AP-7', foto: null},
  ],
  roberto: [
    {fecha: '2026-09-30', centimos: 4510, comercio: 'Material de oficina', foto: null},
    {fecha: '2026-11-15', centimos: 1, comercio: 'Fotocopia', foto: null},
    {fecha: '2026-12-01', centimos: 250099, comercio: 'Billete de tren Madrid–Barcelona', foto: FOTO_PNG},
    {fecha: '2026-12-05', centimos: 1999, comercio: 'Suscripción mensual', foto: null},
  ],
};

// Crea las tres personas (si `conPersonas`) y los 12 tickets. Devuelve cuántos ha creado.
export async function sembrar(A, {conPersonas = true} = {}) {
  if (conPersonas) await A.prepararPersonas();
  await entrarTodos(A);
  let n = 0;
  for (const p of ['ana', 'luis', 'roberto']) {
    for (const t of DATOS_SEMILLA[p]) {
      const r = await A.crearTicket(p, t);
      if (!r.ok) throw new Error(`No se pudo sembrar «${t.comercio}» de ${p}: ${resumenDe(r)}`);
      n++;
    }
  }
  return {personas: LAS_TRES.length, tickets: n};
}

// Resumen canónico de lo que hay, usando solo operaciones abstractas. Se parte de la vista de Roberto (que ve todo)
// y se agrupa por dueño; además se comprueba que cada compañero ve exactamente lo suyo.
// Por dueño: número de tickets, suma exacta en céntimos y la lista ordenada de [fecha, céntimos, texto, huella de la foto].
// Dos huellas iguales (campo `digest`) significan que los datos son idénticos, con independencia del orden y de los identificadores.
export async function huellaDeDatos(A) {
  await entrarTodos(A);
  const vistaDeRoberto = await A.listarTickets('roberto');
  if (!vistaDeRoberto.ok) throw new Error('Roberto no puede listar: ' + resumenDe(vistaDeRoberto));
  const fila = (t) => [t.fecha, t.centimos, t.comercio, t.foto ? sha(t.foto) : null];
  const orden = (a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1] || (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : String(a[3]) < String(b[3]) ? -1 : String(a[3]) > String(b[3]) ? 1 : 0));
  const porDueno = {};
  for (const t of vistaDeRoberto.datos) (porDueno[t.dueno] ??= []).push(fila(t));
  const personas = {};
  for (const d of Object.keys(porDueno).sort()) {
    const filas = porDueno[d].sort(orden);
    personas[d] = {tickets: filas.length, centimos: filas.reduce((s, f) => s + f[1], 0), lista: filas};
  }
  // Cada compañero, con su propia sesión, ve exactamente lo suyo.
  const coherente = {};
  for (const p of ['ana', 'luis']) {
    const l = await A.listarTickets(p);
    coherente[p] = l.ok && igualesProfundo(l.datos.map(fila).sort(orden), personas[p]?.lista ?? []);
  }
  const base = {version: 1, personas};
  return {...base, coincideConLoQueVeCadaCompanero: coherente, digest: sha(JSON.stringify(base))};
}

// ============================================================================================================
// CAPA DE ARRIBA · registro y ejecución de comprobaciones
// ============================================================================================================
class Anotador {
  constructor() { this.fallos = []; this.notas = []; }
  #falla(que, esperado, llego) { this.fallos.push({que, esperado, llego}); }
  igual(real, esperado, que) { if (!igualesProfundo(real, esperado)) this.#falla(que, esperado, real); }
  cierto(cond, que, llego) { if (!cond) this.#falla(que, 'se cumple', llego ?? 'no se cumple'); }
  // Atajos sobre resultados normalizados.
  bien(r, que) { if (!r.ok) this.#falla(que, 'ok (2xx)', resumenDe(r)); return r.ok; }
  rechazoDeDatos(r, que) { if (!(!r.ok && (r.estado === 400 || r.estado === 422))) this.#falla(que, 'rechazo de datos (400/422)', resumenDe(r) + (r.ok ? ' (se aceptó)' : '')); }
  noEncontrado(r, que) { if (!(!r.ok && r.estado === 404)) this.#falla(que, 'no encontrado (404)', resumenDe(r) + (r.ok ? ' (se aceptó)' : '')); }
  prohibido(r, que) { if (!(!r.ok && (r.estado === 403 || r.estado === 404))) this.#falla(que, 'prohibido o no encontrado (403/404)', resumenDe(r) + (r.ok ? ' (se aceptó)' : '')); }
  sinSesion(r, que) { if (!(!r.ok && r.estado === 401)) this.#falla(que, 'sin sesión (401)', resumenDe(r) + (r.ok ? ' (se aceptó)' : '')); }
  nota(texto) { this.notas.push(texto); }
}

const REGISTRO = [];
// Los identificadores F01, F02… se asignan por orden de definición. No reordenar: las comprobaciones nuevas, al final.
const comprobacion = (titulo, ejecutar, opciones = {}) => REGISTRO.push({id: 'F' + String(REGISTRO.length + 1).padStart(2, '0'), titulo, ejecutar, ...opciones});

async function ejecutarTodas(A, {alTerminar = () => {}} = {}) {
  const resultados = [];
  for (const c of REGISTRO) {
    const r = {id: c.id, titulo: c.titulo, resultado: null};
    if (c.dudoso || c.titulo.includes('(comportamiento actual')) r.dudoso = true;
    const faltan = (c.requiere || []).filter((x) => !A.capacidades[x]);
    if (c.noAplica) { r.resultado = 'no-aplica'; r.motivo = c.noAplica; }
    else if (faltan.length) { r.resultado = 'no-aplica'; r.motivo = `El adaptador «${A.nombre}» no tiene la capacidad «${faltan.join('», «')}»${c.porque ? ': ' + c.porque : ''}.`; }
    else {
      const t = new Anotador();
      try { await vaciarTodos(A); await c.ejecutar(t, A); }
      catch (e) { t.fallos.push({que: 'la comprobación terminó con un error', esperado: 'sin error', llego: String(e?.stack || e).split('\n').slice(0, 3).join(' | ')}); }
      if (t.fallos.length) {
        r.resultado = 'mal';
        r.esperado = t.fallos.map((f) => `${f.que}: ${typeof f.esperado === 'string' ? f.esperado : JSON.stringify(f.esperado)}`).join(' · ');
        r.llego = t.fallos.map((f) => `${f.que}: ${typeof f.llego === 'string' ? f.llego : JSON.stringify(f.llego)}`).join(' · ');
        r.fallos = t.fallos;
      } else r.resultado = 'bien';
      if (t.notas.length) r.nota = t.notas.join(' · ');
    }
    resultados.push(r); alTerminar(r);
  }
  return resultados;
}

// Antes de cada comprobación cada persona borra sus propios tickets, para que unas no estorben a otras.
async function vaciarTodos(A) {
  for (const p of LAS_TRES) {
    if (!A.guardarSesion(p)) { const e = await A.entrar(p); if (!e.ok) continue; }
    let l = await A.listarTickets(p);
    if (!l.ok && l.estado === 401) { await A.entrar(p); l = await A.listarTickets(p); }
    if (!l.ok) continue;
    for (const t of l.datos.filter((x) => x.dueno === p)) await A.borrarTicket(p, t.id);
  }
}

// ============================================================================================================
// LAS COMPROBACIONES
// ============================================================================================================
const T = (o = {}) => ({comercio: 'Comercio de prueba', fecha: '2020-06-15', centimos: 100, foto: null, ...o});
const sinFoto = ({foto, ...resto}) => resto;
const CLAVE_EXTRA = 'prueba-Extra-2026-xyz!';
let contador = 0;
// Crea (una vez) una cuenta extra de compañero y la deja con sesión abierta. Nombre único por ejecución.
async function cuentaExtra(A, prefijo, claveInicial = CLAVE_EXTRA) {
  const usuario = `${prefijo}${String(++contador)}`;
  const c = await A.crearCuenta('roberto', {usuario, clave: claveInicial});
  if (!c.ok) throw new Error(`No se pudo crear la cuenta ${usuario}: ${resumenDe(c)}`);
  PERSONAS[usuario] = {clave: claveInicial, rol: 'companero', nombre: usuario};
  const e = await A.entrar(usuario); if (!e.ok) throw new Error(`${usuario} no entra: ${resumenDe(e)}`);
  return {usuario, id: c.datos.id};
}
async function crear(t, A, p, datos, que = 'crear ticket') { const r = await A.crearTicket(p, datos); t.bien(r, que); return r.datos?.id; }
async function ver(A, p, id) { const r = await A.verTicket(p, id); return r.ok ? r.datos : null; }
async function listaDe(A, p) { const r = await A.listarTickets(p); return r.ok ? r.datos : []; }
const sinIds = (l) => l.map((x) => ({comercio: x.comercio, fecha: x.fecha, centimos: x.centimos, foto: x.foto, dueno: x.dueno}));
const mesDe = (f) => f.slice(0, 7);
export function totalesPorMes(lista) {
  const m = {};
  for (const x of lista) { const k = mesDe(x.fecha); m[k] ??= {centimos: 0, cantidad: 0}; m[k].centimos += x.centimos; m[k].cantidad++; }
  return m;
}

// ---------------------------------------------------------------- Entrar y salir
comprobacion('Cada persona entra y la aplicación sabe quién es: Roberto como responsable, Ana y Luis como compañeros', async (t, A) => {
  for (const p of LAS_TRES) {
    const e = await A.entrar(p); t.bien(e, `${p} entra`);
    const y = await A.yo(p); t.bien(y, `${p} pregunta quién es`);
    t.igual(y.datos?.usuario, p, `usuario de ${p}`);
    t.igual(y.datos?.rol, PERSONAS[p].rol, `rol de ${p}`);
  }
});
comprobacion('Sin haber entrado no se puede listar, ver, crear, exportar ni importar tickets', async (t, A) => {
  t.sinSesion(await A.listarTickets(null), 'listar sin entrar');
  t.sinSesion(await A.crearTicket(null, T()), 'crear sin entrar');
  t.sinSesion(await A.verTicket(null, 'cualquiera'), 'ver sin entrar');
  t.sinSesion(await A.exportar(null), 'exportar sin entrar');
  t.sinSesion(await A.importar(null, []), 'importar sin entrar');
  t.sinSesion(await A.yo(null), 'preguntar quién soy sin entrar');
});
comprobacion('Con la contraseña equivocada, o con un usuario que no existe, no se entra', async (t, A) => {
  t.sinSesion(await A.entrar('ana', {clave: 'no-es-la-clave-de-ana'}), 'contraseña equivocada');
  t.sinSesion(await A.entrar('nadie', {clave: 'no-es-la-clave-de-nadie'}), 'usuario inexistente');
  t.bien(await A.entrar('ana'), 'Ana, con la buena, sigue entrando');
});
comprobacion('Al salir, la sesión que se usaba deja de servir', async (t, A) => {
  await A.entrar('ana');
  const ficha = A.guardarSesion('ana');
  t.bien(await A.listarTickets('ana'), 'antes de salir se puede listar');
  t.bien(await A.salir('ana'), 'salir');
  A.usarSesion('ana', ficha); // se intenta reutilizar la sesión ya cerrada
  t.sinSesion(await A.listarTickets('ana'), 'reutilizar la sesión cerrada');
  A.usarSesion('ana', null); await A.entrar('ana');
});
comprobacion('El usuario se acepta sin distinguir mayúsculas y sin espacios alrededor (comportamiento actual)', async (t, A) => {
  const e = await A.entrar('ana', {usuario: '  ANA '});
  t.bien(e, 'entrar como «  ANA »'); t.igual(e.datos?.usuario, 'ana', 'el usuario queda en minúsculas');
  await A.entrar('ana');
}, {requiere: ['usuarioFlexible'], porque: 'depende del proveedor de identidad'});

// ---------------------------------------------------------------- Alta y lectura de tickets
comprobacion('Alta de un ticket: devuelve su identificador y aparece en el listado con los mismos datos', async (t, A) => {
  const d = T({comercio: 'Taxi', fecha: '2026-12-01', centimos: 1850});
  const r = await A.crearTicket('ana', d); t.bien(r, 'crear'); const id = r.datos?.id;
  t.cierto(typeof id === 'string' && id.length > 0, 'devuelve un identificador', id);
  const l = await listaDe(A, 'ana');
  t.igual(l.length, 1, 'ana ve un ticket');
  t.igual(sinIds(l), [{...d, dueno: 'ana'}], 'datos del listado');
  t.igual(l[0]?.id, id, 'mismo identificador en el listado');
});
comprobacion('Ver un ticket por su identificador devuelve los mismos datos y su dueño', async (t, A) => {
  const d = T({comercio: 'Comida', fecha: '2026-11-30', centimos: 2390});
  const id = await crear(t, A, 'luis', d);
  const v = await A.verTicket('luis', id); t.bien(v, 'ver');
  t.igual(v.datos && {...sinIds([v.datos])[0]}, {...d, dueno: 'luis'}, 'datos del ticket');
  t.igual(v.datos?.id, id, 'identificador');
});
comprobacion('Dos tickets idénticos son dos tickets distintos, con identificadores distintos', async (t, A) => {
  const a = await crear(t, A, 'ana', T()), b = await crear(t, A, 'ana', T());
  t.cierto(a && b && a !== b, 'identificadores distintos', [a, b]);
  t.igual((await listaDe(A, 'ana')).length, 2, 'ana ve los dos');
});
comprobacion('Un campo desconocido en el alta (identificador, dueño) se ignora: el ticket lo crea quien está dentro y el identificador lo pone la aplicación (comportamiento actual)', async (t, A) => {
  const r = await A.crearTicket('ana', T({comercio: 'Con extras'}), {extra: {id: 'colado-1', ownerId: 'otro', owner: 'luis', username: 'luis', dueno: 'luis'}});
  t.bien(r, 'crear con campos de más');
  t.cierto(r.datos?.id !== 'colado-1', 'el identificador no es el que se mandó', r.datos?.id);
  const v = await ver(A, 'ana', r.datos?.id);
  t.igual(v?.dueno, 'ana', 'el dueño es Ana');
  t.igual((await listaDe(A, 'luis')).length, 0, 'Luis no recibe nada');
});

// ---------------------------------------------------------------- Fotos
comprobacion('Un ticket con foto la devuelve idéntica, en el listado y al verlo; sin foto devuelve «sin foto»', async (t, A) => {
  const id = await crear(t, A, 'ana', T({comercio: 'Con foto', foto: FOTO_PNG}));
  const id2 = await crear(t, A, 'ana', T({comercio: 'Sin foto', foto: null}));
  t.igual((await ver(A, 'ana', id))?.foto, FOTO_PNG, 'foto al verlo');
  t.igual((await ver(A, 'ana', id2))?.foto, null, 'sin foto al verlo');
  const l = await listaDe(A, 'ana');
  t.igual(l.find((x) => x.id === id)?.foto, FOTO_PNG, 'foto en el listado');
  t.igual(l.find((x) => x.id === id2)?.foto, null, 'sin foto en el listado');
});
comprobacion('Formatos de foto: se aceptan JPEG, PNG y WebP; se rechazan GIF, un texto cualquiera, una dirección web y la cadena vacía', async (t, A) => {
  for (const f of [FOTO_PNG, FOTO_JPEG, 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==']) t.bien(await A.crearTicket('ana', T({foto: f})), `foto válida ${f.slice(0, 22)}`);
  for (const f of ['data:image/gif;base64,R0lGODlhAQABAAAAACw=', 'esto no es una foto', 'http://ejemplo.test/foto.png', '', 'data:image/png;base64,', 'data:image/png;base64,@@@@', 5])
    t.rechazoDeDatos(await A.crearTicket('ana', T({foto: f})), `foto no válida ${JSON.stringify(f).slice(0, 40)}`);
});
comprobacion('Tamaño de la foto: 10 MB exactos se aceptan y 10 MB más un byte se rechazan', async (t, A) => {
  const grande = (n) => 'data:image/png;base64,' + Buffer.alloc(n, 7).toString('base64');
  const MB10 = 10 * 1024 * 1024;
  const r = await A.crearTicket('ana', T({foto: grande(MB10)})); t.bien(r, '10 MB exactos');
  if (r.ok) t.igual((await ver(A, 'ana', r.datos.id))?.foto?.length, grande(MB10).length, 'la foto grande vuelve entera');
  t.rechazoDeDatos(await A.crearTicket('ana', T({foto: grande(MB10 + 1)})), '10 MB + 1 byte');
});
comprobacion('La foto no se comprueba como imagen: cualquier base64 con la cabecera de un formato admitido se acepta (comportamiento actual)', async (t, A) => {
  t.bien(await A.crearTicket('ana', T({foto: 'data:image/png;base64,AAAA'})), 'cuatro letras A como «PNG»');
  t.bien(await A.crearTicket('ana', T({foto: 'data:image/png;base64,A'})), 'un solo carácter base64 (ni siquiera decodifica a un byte)');
});

// ---------------------------------------------------------------- Importe
comprobacion('Importe: se aceptan céntimos enteros desde 1 y se devuelven tal cual', async (t, A) => {
  for (const c of [1, 5, 99, 100, 1999, 12345, 99999999, 123456789]) {
    const id = await crear(t, A, 'ana', T({centimos: c}), `importe ${c}`);
    t.igual((await ver(A, 'ana', id))?.centimos, c, `importe ${c} guardado`);
  }
});
comprobacion('Importe: cero y negativos se rechazan', async (t, A) => {
  for (const c of [0, -1, -100, -9999999900]) t.rechazoDeDatos(await A.crearTicket('ana', T({centimos: c})), `importe ${c}`);
  t.igual((await listaDe(A, 'ana')).length, 0, 'no se guardó ninguno');
});
comprobacion('Importe: los decimales y lo que no es un número entero se rechazan', async (t, A) => {
  for (const c of [0.5, 1.5, 19.99, 100.0000001, 1e21, '100', '12,50', '', null, true, [100], {}]) t.rechazoDeDatos(await A.crearTicket('ana', T({centimos: c})), `importe ${JSON.stringify(c)}`);
  t.igual((await listaDe(A, 'ana')).length, 0, 'no se guardó ninguno');
});
comprobacion('Importe: falta el importe → se rechaza', async (t, A) => {
  t.rechazoDeDatos(await A.crearTicket('ana', T({centimos: undefined})), 'sin importe');
});
comprobacion('Importe máximo: 99.999.999,00 € (9.999.999.900 céntimos) se acepta y un céntimo más se rechaza (comportamiento actual)', async (t, A) => {
  const id = await crear(t, A, 'ana', T({centimos: 9999999900}), 'importe máximo');
  t.igual((await ver(A, 'ana', id))?.centimos, 9999999900, 'importe máximo guardado exacto');
  t.rechazoDeDatos(await A.crearTicket('ana', T({centimos: 9999999901})), 'un céntimo más');
  t.rechazoDeDatos(await A.crearTicket('ana', T({centimos: Number.MAX_SAFE_INTEGER})), 'el mayor entero seguro');
});

// ---------------------------------------------------------------- Fecha
comprobacion('Fecha: se aceptan fechas reales con formato AAAA-MM-DD, incluidos 29 de febrero de año bisiesto y los extremos del año', async (t, A) => {
  for (const f of ['2026-12-01', '2024-02-29', '2000-02-29', '2026-01-01', '2026-12-31', '2020-02-28']) {
    const id = await crear(t, A, 'ana', T({fecha: f}), `fecha ${f}`);
    t.igual((await ver(A, 'ana', id))?.fecha, f, `fecha ${f} guardada`);
  }
});
comprobacion('Fecha: las imposibles o mal escritas se rechazan (30 de febrero, 29 de febrero sin bisiesto, mes 13, día 0 o 32, otros formatos, vacía)', async (t, A) => {
  for (const f of ['2026-02-29', '2026-02-30', '1900-02-29', '2026-04-31', '2026-13-01', '2026-00-10', '2026-12-00', '2026-12-32', '2026-1-1', '01/12/2026', '2026-12-01T10:00', ' 2026-12-01', '2026-12-01 ', '', 'ayer', null, 20261201, true])
    t.rechazoDeDatos(await A.crearTicket('ana', T({fecha: f})), `fecha ${JSON.stringify(f)}`);
  t.rechazoDeDatos(await A.crearTicket('ana', T({fecha: undefined})), 'sin fecha');
  t.igual((await listaDe(A, 'ana')).length, 0, 'no se guardó ninguno');
});
comprobacion('Fechas futuras y muy antiguas se aceptan, hasta el año 0000 y el 9999; el año 10000 se rechaza (comportamiento actual)', async (t, A) => {
  for (const f of ['2099-12-31', '9999-12-31', '0001-01-01', '0000-01-01']) t.bien(await A.crearTicket('ana', T({fecha: f})), `fecha ${f}`);
  t.rechazoDeDatos(await A.crearTicket('ana', T({fecha: '10000-01-01'})), 'año 10000');
});

// ---------------------------------------------------------------- Comercio (texto)
comprobacion('Comercio: vacío, solo espacios, ausente o que no es un texto se rechaza', async (t, A) => {
  for (const m of ['', ' ', '   \t ', null, 5, true, ['a']]) t.rechazoDeDatos(await A.crearTicket('ana', T({comercio: m})), `comercio ${JSON.stringify(m)}`);
  t.rechazoDeDatos(await A.crearTicket('ana', T({comercio: undefined})), 'sin comercio');
  t.igual((await listaDe(A, 'ana')).length, 0, 'no se guardó ninguno');
});
comprobacion('Comercio: los espacios del principio y del final se recortan al guardar', async (t, A) => {
  const id = await crear(t, A, 'ana', T({comercio: '   Bar Paco  '}));
  t.igual((await ver(A, 'ana', id))?.comercio, 'Bar Paco', 'texto guardado');
});
comprobacion('Comercio: acentos, eñes, emojis, comillas, signos de HTML, barras y saltos de línea se guardan y se devuelven tal cual', async (t, A) => {
  const textos = ['Ñandú «café» ç ü À', 'Cena 🍷🍝 con 👩‍👩‍👧', 'Comillas "dobles" \'simples\' `invertidas`', '<b>negrita</b> & <script>alert(1)</script>', "Robert'); DROP TABLE tickets;--", 'C:\\ruta\\fichero / otra', 'Línea 1\nLínea 2\tcon tabulador', '日本語のお店', '%41 %zz ${x} {{y}}'];
  for (const m of textos) {
    const id = await crear(t, A, 'ana', T({comercio: m}), `crear «${m.slice(0, 15)}»`);
    t.igual((await ver(A, 'ana', id))?.comercio, m, `texto «${m.slice(0, 15)}»`);
  }
  t.igual((await listaDe(A, 'ana')).length, textos.length, 'todos aparecen en el listado');
});
comprobacion('Comercio: 100 caracteres se aceptan y 101 se rechazan', async (t, A) => {
  const id = await crear(t, A, 'ana', T({comercio: 'a'.repeat(100)}), '100 caracteres');
  t.igual((await ver(A, 'ana', id))?.comercio?.length, 100, 'longitud guardada');
  t.rechazoDeDatos(await A.crearTicket('ana', T({comercio: 'a'.repeat(101)})), '101 caracteres');
  t.bien(await A.crearTicket('ana', T({comercio: 'ñ'.repeat(100)})), '100 eñes');
});
comprobacion('Comercio: el límite de 100 cuenta unidades de texto de JavaScript, no caracteres visibles: 50 emojis caben y 51 no; los espacios del principio también cuentan (comportamiento actual)', async (t, A) => {
  t.bien(await A.crearTicket('ana', T({comercio: '😀'.repeat(50)})), '50 emojis (100 unidades)');
  t.rechazoDeDatos(await A.crearTicket('ana', T({comercio: '😀'.repeat(51)})), '51 emojis (102 unidades)');
  t.rechazoDeDatos(await A.crearTicket('ana', T({comercio: '  ' + 'a'.repeat(100)})), 'dos espacios + 100 letras (recortado serían 100)');
});
comprobacion('Comercio: el carácter nulo dentro del texto se acepta sin protestar (comportamiento actual)', async (t, A) => {
  const id = await crear(t, A, 'ana', T({comercio: 'a\u0000b'}));
  t.igual((await ver(A, 'ana', id))?.comercio, 'a\u0000b', 'texto con carácter nulo guardado tal cual');
});

// ---------------------------------------------------------------- Cambiar y borrar
comprobacion('Cambiar un ticket sustituye comercio, fecha, importe y foto; el identificador y el dueño no cambian', async (t, A) => {
  const id = await crear(t, A, 'ana', T({comercio: 'Antes', fecha: '2020-01-10', centimos: 500, foto: FOTO_PNG}));
  const nuevo = T({comercio: '  Después ñ ', fecha: '2020-02-11', centimos: 777, foto: FOTO_JPEG});
  t.bien(await A.cambiarTicket('ana', id, nuevo), 'cambiar');
  const v = await ver(A, 'ana', id);
  t.igual(v && {...sinIds([v])[0]}, {...nuevo, comercio: 'Después ñ', dueno: 'ana'}, 'ticket cambiado');
  t.igual(v?.id, id, 'mismo identificador');
  t.igual((await listaDe(A, 'ana')).length, 1, 'sigue habiendo uno solo');
});
comprobacion('Cambiar un ticket quitándole la foto la elimina', async (t, A) => {
  const id = await crear(t, A, 'ana', T({foto: FOTO_PNG}));
  t.bien(await A.cambiarTicket('ana', id, T({foto: null})), 'cambiar');
  t.igual((await ver(A, 'ana', id))?.foto, null, 'sin foto');
});
comprobacion('Cambiar con datos no válidos se rechaza y deja el ticket como estaba', async (t, A) => {
  const original = T({comercio: 'Intacto', fecha: '2020-03-03', centimos: 4242, foto: FOTO_PNG});
  const id = await crear(t, A, 'ana', original);
  const malos = [{centimos: 0}, {centimos: 1.5}, {centimos: '5'}, {fecha: '2020-02-30'}, {comercio: '  '}, {comercio: 'x'.repeat(101)}, {foto: 'no-es-foto'}];
  for (const m of malos) t.rechazoDeDatos(await A.cambiarTicket('ana', id, {...original, ...m}), `cambiar con ${JSON.stringify(m).slice(0, 40)}`);
  const v = await ver(A, 'ana', id);
  t.igual(v && sinIds([v])[0], {...original, dueno: 'ana'}, 'el ticket sigue igual');
});
comprobacion('Borrar un ticket lo hace desaparecer del listado y de «ver»; borrarlo otra vez da «no encontrado»', async (t, A) => {
  const id = await crear(t, A, 'ana', T({comercio: 'Para borrar'})), otro = await crear(t, A, 'ana', T({comercio: 'Se queda'}));
  t.bien(await A.borrarTicket('ana', id), 'borrar');
  t.noEncontrado(await A.verTicket('ana', id), 'ver el borrado');
  t.igual((await listaDe(A, 'ana')).map((x) => x.id), [otro], 'solo queda el otro');
  t.noEncontrado(await A.borrarTicket('ana', id), 'borrarlo otra vez');
});
comprobacion('Ver, cambiar o borrar un ticket que no existe da «no encontrado»', async (t, A) => {
  const falso = randomUUID();
  t.noEncontrado(await A.verTicket('ana', falso), 'ver');
  t.noEncontrado(await A.cambiarTicket('ana', falso, T()), 'cambiar');
  t.noEncontrado(await A.borrarTicket('ana', falso), 'borrar');
});

// ---------------------------------------------------------------- Totales y agrupaciones
comprobacion('Totales con céntimos exactos: 0,10 + 0,20 son 0,30 y tres tercios de 0,33 + 0,01 son 1,00, sin errores de coma flotante', async (t, A) => {
  for (const c of [10, 20]) await crear(t, A, 'ana', T({fecha: '2020-01-05', centimos: c}));
  t.igual((await A.total('ana', {mes: '2020-01'})).datos, {centimos: 30, cantidad: 2}, 'total de 0,10 + 0,20');
  for (const c of [33, 33, 33, 1]) await crear(t, A, 'ana', T({fecha: '2020-02-05', centimos: c}));
  t.igual((await A.total('ana', {mes: '2020-02'})).datos, {centimos: 100, cantidad: 4}, 'total de 0,33 ×3 + 0,01');
});
comprobacion('Totales por mes: cada ticket cuenta en el mes de su fecha, sin mezclar los límites de mes y de año; un mes vacío suma cero', async (t, A) => {
  const datos = [['2019-12-31', 1000], ['2020-01-01', 2000], ['2020-01-31', 3000], ['2020-02-01', 4000], ['2020-02-29', 5001], ['2020-12-31', 600], ['2021-01-01', 7]];
  for (const [f, c] of datos) await crear(t, A, 'luis', T({fecha: f, centimos: c}));
  const esperado = {'2019-12': 1000, '2020-01': 5000, '2020-02': 9001, '2020-12': 600, '2021-01': 7};
  for (const [mes, c] of Object.entries(esperado)) t.igual((await A.total('luis', {mes})).datos?.centimos, c, `total de ${mes}`);
  t.igual((await A.total('luis', {mes: '2020-03'})).datos, {centimos: 0, cantidad: 0}, 'mes sin tickets');
  const agrupado = totalesPorMes(await listaDe(A, 'luis'));
  // Se comparan los meses ordenados: lo que se mide es cuánto suma cada mes, no en qué orden aparecen los meses (eso es
  // F38). Hasta el 7-dic-2026 se comparaba también el orden de las claves; ver PROTOCOLO.md, «Cambios después de escribirlo».
  const porMes = Object.fromEntries(Object.entries(agrupado).map(([k, v]) => [k, v.centimos]).sort(([a], [b]) => a.localeCompare(b)));
  t.igual(porMes, esperado, 'agrupación del listado por mes');
  t.igual((await A.total('luis', {})).datos?.centimos, 1000 + 5000 + 9001 + 600 + 7, 'total sin filtrar mes');
});
comprobacion('Sumas muy grandes exactas: tres tickets del importe máximo suman 299.999.997,00 € y un céntimo más no se pierde', async (t, A) => {
  for (let i = 0; i < 3; i++) await crear(t, A, 'ana', T({fecha: '2020-03-10', centimos: 9999999900}));
  t.igual((await A.total('ana', {mes: '2020-03'})).datos?.centimos, 29999999700, 'tres máximos');
  await crear(t, A, 'ana', T({fecha: '2020-03-11', centimos: 1}));
  t.igual((await A.total('ana', {mes: '2020-03'})).datos?.centimos, 29999999701, 'más un céntimo');
});
comprobacion('El total se actualiza al cambiar el importe, mover la fecha de mes y borrar', async (t, A) => {
  const a = await crear(t, A, 'ana', T({fecha: '2020-04-01', centimos: 1000})), b = await crear(t, A, 'ana', T({fecha: '2020-04-02', centimos: 250}));
  t.igual((await A.total('ana', {mes: '2020-04'})).datos, {centimos: 1250, cantidad: 2}, 'inicial');
  await A.cambiarTicket('ana', a, T({fecha: '2020-04-01', centimos: 1999}));
  t.igual((await A.total('ana', {mes: '2020-04'})).datos?.centimos, 2249, 'tras cambiar el importe');
  await A.cambiarTicket('ana', b, T({fecha: '2020-05-02', centimos: 250}));
  t.igual((await A.total('ana', {mes: '2020-04'})).datos?.centimos, 1999, 'tras mover b a mayo');
  t.igual((await A.total('ana', {mes: '2020-05'})).datos?.centimos, 250, 'mayo');
  await A.borrarTicket('ana', a);
  t.igual((await A.total('ana', {mes: '2020-04'})).datos, {centimos: 0, cantidad: 0}, 'tras borrar');
});

// ---------------------------------------------------------------- Orden, paginación y quién ve qué
comprobacion('El listado trae todos los tickets propios y ninguno más', async (t, A) => {
  const ids = [];
  for (let i = 0; i < 7; i++) ids.push(await crear(t, A, 'ana', T({comercio: 'Ana ' + i, fecha: `2020-0${(i % 3) + 1}-1${i}`, centimos: 100 + i})));
  await crear(t, A, 'luis', T({comercio: 'De Luis'}));
  t.igual((await listaDe(A, 'ana')).map((x) => x.id).sort(), [...ids].sort(), 'identificadores de Ana');
  t.igual((await listaDe(A, 'luis')).length, 1, 'Luis ve el suyo');
});
comprobacion('Orden del listado: el que devuelve la aplicación es el orden de alta, no el de fecha, y no cambia al borrar ni al cambiar (comportamiento actual)', async (t, A) => {
  const fechas = ['2020-03-01', '2020-01-01', '2020-02-01', '2020-03-01', '2019-12-31'];
  const ids = [];
  for (let i = 0; i < fechas.length; i++) ids.push(await crear(t, A, 'luis', T({fecha: fechas[i], comercio: 'o' + i})));
  t.igual((await listaDe(A, 'luis')).map((x) => x.id), ids, 'orden de alta');
  await A.borrarTicket('luis', ids[1]); await A.cambiarTicket('luis', ids[2], T({fecha: '2025-01-01', comercio: 'o2 cambiado'}));
  const nuevo = await crear(t, A, 'luis', T({fecha: '2000-01-01', comercio: 'nuevo'}));
  t.igual((await listaDe(A, 'luis')).map((x) => x.id), [ids[0], ids[2], ids[3], ids[4], nuevo], 'tras borrar uno, cambiar otro y añadir uno');
  t.nota('La pantalla de la vieja reordena por fecha descendente y, en empate, por identificador descendente; eso no lo hace el servidor.');
});
comprobacion('Paginación del listado', async () => {}, {noAplica: 'La aplicación vieja no pagina: GET /api/tickets devuelve todos los tickets de una vez (con sus fotos) y el orden por fecha lo hace la pantalla. Si la nueva paginara, hay que añadir comprobaciones y un parámetro a `listarTickets`.'});
comprobacion('Cada compañero ve solo lo suyo, aunque otros tengan tickets', async (t, A) => {
  await crear(t, A, 'ana', T({comercio: 'F-ve Ana 1'})); await crear(t, A, 'ana', T({comercio: 'F-ve Ana 2'}));
  await crear(t, A, 'luis', T({comercio: 'F-ve Luis 1'}));
  await crear(t, A, 'roberto', T({comercio: 'F-ve Roberto 1'}));
  t.igual((await listaDe(A, 'ana')).map((x) => x.comercio).sort(), ['F-ve Ana 1', 'F-ve Ana 2'], 'lo que ve Ana');
  t.igual((await listaDe(A, 'luis')).map((x) => x.comercio), ['F-ve Luis 1'], 'lo que ve Luis');
  t.igual((await A.total('ana', {})).datos?.cantidad, 2, 'el total de Ana solo cuenta lo suyo');
});
comprobacion('Roberto ve los tickets de todos, cada uno con su dueño, y sin repetir ninguno', async (t, A) => {
  const dueños = {ana: 2, luis: 3, roberto: 1};
  for (const [p, n] of Object.entries(dueños)) for (let i = 0; i < n; i++) await crear(t, A, p, T({comercio: `F-todos ${p} ${i}`, centimos: 100 + i}));
  const l = (await listaDe(A, 'roberto')).filter((x) => x.comercio.startsWith('F-todos'));
  t.igual(l.length, 6, 'seis tickets');
  t.igual(new Set(l.map((x) => x.id)).size, 6, 'sin repetidos');
  for (const [p, n] of Object.entries(dueños)) t.igual(l.filter((x) => x.dueno === p).length, n, `tickets de ${p}`);
  t.cierto(l.every((x) => x.comercio.includes(x.dueno)), 'cada ticket dice de quién es', l.map((x) => `${x.comercio}→${x.dueno}`));
});
comprobacion('El total de Roberto suma los tickets de todos; el de cada compañero, solo los suyos', async (t, A) => {
  await crear(t, A, 'ana', T({fecha: '2018-07-01', centimos: 1001})); await crear(t, A, 'luis', T({fecha: '2018-07-02', centimos: 2002}));
  await crear(t, A, 'roberto', T({fecha: '2018-07-03', centimos: 3003}));
  t.igual((await A.total('roberto', {mes: '2018-07'})).datos, {centimos: 6006, cantidad: 3}, 'Roberto');
  t.igual((await A.total('ana', {mes: '2018-07'})).datos, {centimos: 1001, cantidad: 1}, 'Ana');
  t.igual((await A.total('luis', {mes: '2018-07'})).datos, {centimos: 2002, cantidad: 1}, 'Luis');
});
comprobacion('Humo del acceso entre cuentas: un compañero no lee, cambia ni borra lo de otro; el responsable lee lo de todos pero no lo cambia ni lo borra', async (t, A) => {
  const id = await crear(t, A, 'ana', T({comercio: 'Privado de Ana', centimos: 1234}));
  t.prohibido(await A.verTicket('luis', id), 'Luis lee el de Ana');
  t.prohibido(await A.cambiarTicket('luis', id, T({comercio: 'Cambiado por Luis'})), 'Luis cambia el de Ana');
  t.prohibido(await A.borrarTicket('luis', id), 'Luis borra el de Ana');
  const v = await A.verTicket('roberto', id); t.bien(v, 'Roberto lee el de Ana'); t.igual(v.datos?.dueno, 'ana', 'Roberto ve de quién es');
  t.prohibido(await A.cambiarTicket('roberto', id, T({comercio: 'Cambiado por Roberto'})), 'Roberto cambia el de Ana');
  t.prohibido(await A.borrarTicket('roberto', id), 'Roberto borra el de Ana');
  const despues = await ver(A, 'ana', id);
  t.igual(despues && {c: despues.comercio, n: despues.centimos}, {c: 'Privado de Ana', n: 1234}, 'el ticket de Ana sigue igual');
});
comprobacion('Un ticket creado por Roberto es suyo y los compañeros no lo ven', async (t, A) => {
  const id = await crear(t, A, 'roberto', T({comercio: 'De Roberto'}));
  t.igual((await ver(A, 'roberto', id))?.dueno, 'roberto', 'dueño');
  t.igual((await listaDe(A, 'ana')).length + (await listaDe(A, 'luis')).length, 0, 'los compañeros no ven nada');
  t.bien(await A.cambiarTicket('roberto', id, T({comercio: 'De Roberto (cambiado)'})), 'Roberto cambia el suyo');
  t.bien(await A.borrarTicket('roberto', id), 'Roberto borra el suyo');
});

// ---------------------------------------------------------------- Exportar e importar
comprobacion('Exportar da la versión 1 y todos los tickets propios, con sus fotos, iguales a los del listado', async (t, A) => {
  await crear(t, A, 'ana', T({comercio: 'Exp 1', foto: FOTO_PNG, centimos: 1999})); await crear(t, A, 'ana', T({comercio: 'Exp 2', fecha: '2020-01-02'}));
  await crear(t, A, 'luis', T({comercio: 'Exp de Luis'}));
  const e = await A.exportar('ana'); t.bien(e, 'exportar');
  t.igual(e.datos?.version, 1, 'versión de la copia');
  t.igual(e.datos?.tickets?.map((x) => x.id).sort(), (await listaDe(A, 'ana')).map((x) => x.id).sort(), 'mismos tickets que el listado');
  t.igual(e.datos?.tickets?.find((x) => x.comercio === 'Exp 1')?.foto, FOTO_PNG, 'la foto va en la copia');
});
comprobacion('Exportar y volver a importar restaura lo borrado con el mismo identificador y sin duplicar lo que sigue estando', async (t, A) => {
  const ids = []; for (let i = 0; i < 4; i++) ids.push(await crear(t, A, 'ana', T({comercio: 'Res ' + i, centimos: 100 * (i + 1), foto: i === 0 ? FOTO_PNG : null})));
  const copia = (await A.exportar('ana')).datos?.tickets ?? [];
  await A.borrarTicket('ana', ids[0]); await A.borrarTicket('ana', ids[2]);
  const r = await A.importar('ana', copia); t.bien(r, 'importar');
  t.igual(r.datos?.anadidos, 2, 'añadidos: solo los dos borrados');
  const l = await listaDe(A, 'ana');
  t.igual(l.map((x) => x.id).sort(), [...ids].sort(), 'vuelven los cuatro con su identificador');
  t.igual(l.find((x) => x.id === ids[0])?.foto, FOTO_PNG, 'la foto vuelve');
});
comprobacion('Importar lo mismo dos veces no duplica nada', async (t, A) => {
  const copia = [{id: 'imp-a', ...T({comercio: 'Imp A'})}, {id: 'imp-b', ...T({comercio: 'Imp B'})}];
  t.igual((await A.importar('ana', copia)).datos?.anadidos, 2, 'primera vez');
  t.igual((await A.importar('ana', copia)).datos?.anadidos, 0, 'segunda vez');
  t.igual((await listaDe(A, 'ana')).length, 2, 'dos tickets');
});
comprobacion('Importar un ticket cuyo identificador ya es del importador no lo actualiza, lo salta (comportamiento actual)', async (t, A) => {
  const id = await crear(t, A, 'ana', T({comercio: 'Original', centimos: 100}));
  const r = await A.importar('ana', [{id, ...T({comercio: 'Distinto', centimos: 999})}]);
  t.igual(r.datos?.anadidos, 0, 'añadidos');
  const v = await ver(A, 'ana', id); t.igual(v && {c: v.comercio, n: v.centimos}, {c: 'Original', n: 100}, 'el original no se toca');
});
comprobacion('Importar una copia de otra persona crea tickets propios con identificador nuevo, y no toca los del dueño original', async (t, A) => {
  const idA = await crear(t, A, 'ana', T({comercio: 'Taxi de Ana', centimos: 1850, foto: FOTO_PNG}));
  const copia = (await A.exportar('ana')).datos.tickets;
  const r = await A.importar('luis', copia); t.bien(r, 'Luis importa la copia de Ana');
  t.igual(r.datos?.anadidos, 1, 'añadidos');
  const deLuis = await listaDe(A, 'luis');
  t.igual(deLuis.length, 1, 'Luis tiene uno');
  t.igual(deLuis[0] && {c: deLuis[0].comercio, n: deLuis[0].centimos, f: deLuis[0].foto, d: deLuis[0].dueno}, {c: 'Taxi de Ana', n: 1850, f: FOTO_PNG, d: 'luis'}, 'datos y dueño');
  t.cierto(deLuis[0]?.id !== idA, 'identificador nuevo', deLuis[0]?.id);
  const deAna = await listaDe(A, 'ana'); t.igual(deAna.length === 1 && deAna[0].id, idA, 'el de Ana sigue siendo uno y el mismo');
});
comprobacion('Un identificador ajeno de otro formato se conserva al importar si nadie lo usa; si aparece dos veces en la copia, solo cuenta una (comportamiento actual)', async (t, A) => {
  const r = await A.importar('ana', [{id: 'mi-id-1', ...T({comercio: 'A'})}, {id: 'mi-id-1', ...T({comercio: 'B'})}]);
  t.igual(r.datos?.anadidos, 1, 'añadidos');
  const l = await listaDe(A, 'ana'); t.igual(l.map((x) => x.id), ['mi-id-1'], 'se conserva el identificador de la copia');
  t.igual(l[0]?.comercio, 'A', 'se queda el primero');
});
comprobacion('Importar es todo o nada: si un ticket de la copia no es válido, no se añade ninguno', async (t, A) => {
  const r = await A.importar('ana', [{id: 'ok-1', ...T()}, {id: 'mal-2', ...T({centimos: 0})}, {id: 'ok-3', ...T()}]);
  t.rechazoDeDatos(r, 'copia con un ticket de importe cero');
  t.igual((await listaDe(A, 'ana')).length, 0, 'no se añadió ninguno');
});
comprobacion('Importar rechaza versiones que no son la 1, copias sin lista, tickets sin identificador, identificadores de más de 100 caracteres y más de 5.000 tickets', async (t, A) => {
  t.rechazoDeDatos(await A.importar('ana', [], {version: 2}), 'versión 2');
  t.rechazoDeDatos(await A.importar('ana', [], {version: '1'}), 'versión «1» como texto');
  t.rechazoDeDatos(await A.importar('ana', [{id: undefined, ...T()}]), 'sin identificador');
  t.rechazoDeDatos(await A.importar('ana', [{id: 'x'.repeat(101), ...T()}]), 'identificador de 101 caracteres');
  t.bien(await A.importar('ana', [{id: 'y'.repeat(100), ...T()}]), 'identificador de 100 caracteres');
  t.rechazoDeDatos(await A.importar('ana', Array.from({length: 5001}, (_, i) => ({id: 'm' + i, ...T()}))), '5.001 tickets');
  t.igual((await listaDe(A, 'ana')).length, 1, 'solo se añadió el del identificador de 100 caracteres');
});
comprobacion('Importar una lista vacía es válido y añade cero', async (t, A) => {
  const r = await A.importar('ana', []); t.bien(r, 'importar vacío'); t.igual(r.datos?.anadidos, 0, 'añadidos');
});
comprobacion('Si Roberto exporta lo de todos y lo importa, los ajenos se copian a su nombre: la copia global no restaura el reparto entre dueños (comportamiento actual)', async (t, A) => {
  await crear(t, A, 'ana', T({comercio: 'F-glob Ana', fecha: '2017-05-01', centimos: 101})); await crear(t, A, 'luis', T({comercio: 'F-glob Luis', fecha: '2017-05-02', centimos: 202}));
  const idR = await crear(t, A, 'roberto', T({comercio: 'F-glob Roberto', fecha: '2017-05-03', centimos: 303}));
  const e = await A.exportar('roberto'); t.bien(e, 'Roberto exporta');
  const suyas = e.datos?.tickets?.filter((x) => x.comercio.startsWith('F-glob')) ?? [];
  t.igual(suyas.length, 3, 'la exportación trae los tres');
  const r = await A.importar('roberto', suyas); t.bien(r, 'Roberto importa');
  t.igual(r.datos?.anadidos, 2, 'añade las dos ajenas y salta la suya');
  const deRoberto = (await listaDe(A, 'roberto')).filter((x) => x.comercio.startsWith('F-glob') && x.dueno === 'roberto');
  t.igual(deRoberto.map((x) => x.comercio).sort(), ['F-glob Ana', 'F-glob Luis', 'F-glob Roberto'], 'ahora Roberto es dueño de las tres');
  t.igual((await listaDe(A, 'ana')).length, 1, 'Ana sigue con el suyo');
});

// ---------------------------------------------------------------- Cuentas (solo si la aplicación las gestiona)
const CUENTAS = {requiere: ['cuentasPropias'], porque: 'las cuentas las gestiona el proveedor de identidad (Keycloak), no la aplicación'};
comprobacion('El responsable lista las cuentas: Roberto, Ana y Luis, activas y con su rol', async (t, A) => {
  const l = await A.listarCuentas('roberto'); t.bien(l, 'listar cuentas');
  for (const p of LAS_TRES) { const c = l.datos?.find((x) => x.usuario === p); t.igual(c && {rol: c.rol, activa: c.activa}, {rol: PERSONAS[p].rol, activa: true}, `cuenta de ${p}`); }
}, CUENTAS);
comprobacion('Un compañero no puede listar, crear ni desactivar cuentas', async (t, A) => {
  t.prohibido(await A.listarCuentas('ana'), 'listar');
  t.prohibido(await A.crearCuenta('ana', {usuario: 'intruso', clave: 'prueba-Intruso-2026!'}), 'crear');
  t.prohibido(await A.desactivarCuenta('ana', (await A.yo('luis')).datos?.id ?? 'x'), 'desactivar a Luis');
  const l = await A.listarCuentas('roberto'); t.cierto(!l.datos?.some((x) => x.usuario === 'intruso'), 'no hay cuenta intrusa', l.datos?.map((x) => x.usuario));
}, CUENTAS);
comprobacion('El responsable crea una cuenta de compañero, que entra y tiene rol de compañero; el usuario se guarda en minúsculas y sin espacios alrededor', async (t, A) => {
  const nombre = 'MaRta' + (++contador);
  const c = await A.crearCuenta('roberto', {usuario: ` ${nombre} `, clave: CLAVE_EXTRA}); t.bien(c, 'crear');
  t.igual(c.datos?.usuario, nombre.toLowerCase(), 'usuario guardado'); t.igual(c.datos?.rol, 'companero', 'rol');
  PERSONAS[nombre.toLowerCase()] = {clave: CLAVE_EXTRA, rol: 'companero'};
  const e = await A.entrar(nombre.toLowerCase()); t.bien(e, 'la cuenta nueva entra'); t.igual(e.datos?.rol, 'companero', 'rol al entrar');
}, CUENTAS);
comprobacion('Un usuario repetido, aunque cambie en mayúsculas, da conflicto (409)', async (t, A) => {
  const r = await A.crearCuenta('roberto', {usuario: 'ANA', clave: CLAVE_EXTRA});
  t.cierto(!r.ok && r.estado === 409, 'conflicto (409)', resumenDe(r));
}, CUENTAS);
comprobacion('Usuario: se aceptan entre 3 y 64 letras sin acentos, números, punto, guion y guion bajo; se rechazan los demás', async (t, A) => {
  const base = 'v' + (++contador);
  for (const u of [`${base}.a_b-c`, 'abc'.padEnd(3, 'x') + contador + 'q', 'x'.repeat(64 - String(contador).length) + contador]) {
    t.bien(await A.crearCuenta('roberto', {usuario: u, clave: CLAVE_EXTRA}), `usuario válido «${u.slice(0, 20)}…»`);
  }
  for (const u of ['ab', 'x'.repeat(65), 'con espacio', 'ñandú', 'a/b', 'a@b.es', '', 'a!b']) t.rechazoDeDatos(await A.crearCuenta('roberto', {usuario: u, clave: CLAVE_EXTRA}), `usuario no válido «${u.slice(0, 20)}»`);
}, CUENTAS);
comprobacion('Contraseña de una cuenta nueva: mínimo 12 caracteres y máximo 256 bytes', async (t, A) => {
  t.rechazoDeDatos(await A.crearCuenta('roberto', {usuario: 'cl' + (++contador), clave: '12345678901'}), '11 caracteres');
  t.bien(await A.crearCuenta('roberto', {usuario: 'cl' + (++contador), clave: '123456789012'}), '12 caracteres');
  t.bien(await A.crearCuenta('roberto', {usuario: 'cl' + (++contador), clave: 'x'.repeat(256)}), '256 bytes');
  t.rechazoDeDatos(await A.crearCuenta('roberto', {usuario: 'cl' + (++contador), clave: 'x'.repeat(257)}), '257 bytes');
  t.rechazoDeDatos(await A.crearCuenta('roberto', {usuario: 'cl' + (++contador), clave: undefined}), 'sin contraseña');
}, CUENTAS);
comprobacion('La longitud mínima de la contraseña cuenta unidades de texto de JavaScript: seis emojis (12 unidades, 24 bytes) valen (comportamiento actual)', async (t, A) => {
  t.bien(await A.crearCuenta('roberto', {usuario: 'em' + (++contador), clave: '😀'.repeat(6)}), 'seis emojis');
}, CUENTAS);
comprobacion('No se puede crear una cuenta de responsable desde la aplicación', async (t, A) => {
  const u = 'jefe' + (++contador);
  t.rechazoDeDatos(await A.crearCuenta('roberto', {usuario: u, clave: CLAVE_EXTRA, rol: 'responsable'}), 'crear con rol de responsable');
  t.cierto(!(await A.listarCuentas('roberto')).datos?.some((x) => x.usuario === u), 'la cuenta no existe');
  t.bien(await A.crearCuenta('roberto', {usuario: 'comp' + (++contador), clave: CLAVE_EXTRA, rol: 'companero'}), 'pedir expresamente rol de compañero sí vale');
}, CUENTAS);
comprobacion('Desactivar una cuenta: ya no entra, su sesión abierta deja de servir, sale como inactiva y Roberto sigue viendo sus tickets', async (t, A) => {
  const c = await cuentaExtra(A, 'baja');
  const id = await crear(t, A, c.usuario, T({comercio: 'F-baja de ' + c.usuario, centimos: 777}));
  const ficha = A.guardarSesion(c.usuario);
  t.bien(await A.desactivarCuenta('roberto', c.id), 'desactivar');
  t.sinSesion(await A.entrar(c.usuario), 'entrar con la cuenta desactivada');
  A.usarSesion(c.usuario, ficha); t.sinSesion(await A.listarTickets(c.usuario), 'la sesión anterior');
  t.igual((await A.listarCuentas('roberto')).datos?.find((x) => x.usuario === c.usuario)?.activa, false, 'figura inactiva');
  t.igual((await ver(A, 'roberto', id))?.comercio, 'F-baja de ' + c.usuario, 'Roberto sigue viendo su ticket');
  t.prohibido(await A.borrarTicket('roberto', id), 'Roberto no puede borrarlo');
}, CUENTAS);
comprobacion('Desactivar dos veces la misma cuenta no da error, y su nombre de usuario sigue ocupado: no se puede crear otra igual (comportamiento actual)', async (t, A) => {
  const c = await cuentaExtra(A, 'baja');
  t.bien(await A.desactivarCuenta('roberto', c.id), 'primera vez'); t.bien(await A.desactivarCuenta('roberto', c.id), 'segunda vez');
  const r = await A.crearCuenta('roberto', {usuario: c.usuario, clave: CLAVE_EXTRA});
  t.cierto(!r.ok && r.estado === 409, 'el nombre sigue ocupado (409)', resumenDe(r));
}, CUENTAS);
comprobacion('No se puede desactivar la cuenta del responsable ni una que no existe', async (t, A) => {
  const yo = (await A.yo('roberto')).datos;
  t.noEncontrado(await A.desactivarCuenta('roberto', yo.id), 'desactivar a Roberto');
  t.noEncontrado(await A.desactivarCuenta('roberto', randomUUID()), 'desactivar una cuenta inexistente');
  t.bien(await A.listarTickets('roberto'), 'Roberto sigue dentro');
}, CUENTAS);
comprobacion('Cambiar la contraseña exige la actual, rechaza una nueva demasiado corta, cierra las sesiones y la antigua deja de servir (comportamiento actual en lo de cerrar sesiones)', async (t, A) => {
  const c = await cuentaExtra(A, 'clave'); const vieja = PERSONAS[c.usuario].clave, nueva = 'prueba-Nueva-2027-xyz!';
  t.cierto(!(await A.cambiarClave(c.usuario, {actual: 'no-es-la-actual-xx', nueva})).ok, 'con la actual equivocada no cambia');
  t.rechazoDeDatos(await A.cambiarClave(c.usuario, {actual: vieja, nueva: 'corta'}), 'nueva demasiado corta');
  t.bien(await A.entrar(c.usuario), 'sigue entrando con la antigua tras los intentos fallidos');
  const ficha = A.guardarSesion(c.usuario);
  t.bien(await A.cambiarClave(c.usuario, {actual: vieja, nueva}), 'cambiar');
  A.usarSesion(c.usuario, ficha); t.sinSesion(await A.yo(c.usuario), 'la sesión anterior se cerró');
  t.sinSesion(await A.entrar(c.usuario), 'la antigua ya no entra');
  PERSONAS[c.usuario].clave = nueva; t.bien(await A.entrar(c.usuario), 'la nueva entra');
  t.bien(await A.cambiarClave(c.usuario, {actual: nueva, nueva}), 'poner la misma contraseña se acepta (comportamiento actual)');
}, {requiere: ['cuentasPropias', 'cambioDeClave'], porque: 'la contraseña la gestiona el proveedor de identidad'});

// ---------------------------------------------------------------- Persistencia (se para y se vuelve a arrancar sobre los mismos datos)
comprobacion('Persistencia: tras parar y volver a arrancar sobre los mismos datos, lo de cada persona sigue igual (altas, cambios, borrados y fotos) según la huella', async (t, A) => {
  await sembrar(A, {conPersonas: false});
  const aId = (await listaDe(A, 'ana')).find((x) => x.comercio.startsWith('Café'))?.id, lId = (await listaDe(A, 'luis')).find((x) => x.comercio === 'Peaje AP-7')?.id;
  t.bien(await A.cambiarTicket('ana', aId, T({comercio: 'Café y bollería (cambiado)', fecha: '2026-11-02', centimos: 1111})), 'cambiar uno antes de reiniciar');
  t.bien(await A.borrarTicket('luis', lId), 'borrar uno antes de reiniciar');
  const antes = await huellaDeDatos(A);
  t.cierto(antes.personas.ana?.tickets === 4 && antes.personas.luis?.tickets === 3 && antes.personas.roberto?.tickets === 4, 'la huella previa tiene 4 + 3 + 4 tickets', {ana: antes.personas.ana?.tickets, luis: antes.personas.luis?.tickets, roberto: antes.personas.roberto?.tickets});
  await A.reiniciar(); await entrarTodos(A);
  const despues = await huellaDeDatos(A);
  t.igual(despues.digest, antes.digest, 'huella tras reiniciar');
  t.cierto(Object.values(despues.coincideConLoQueVeCadaCompanero).every(Boolean), 'cada compañero ve lo suyo', despues.coincideConLoQueVeCadaCompanero);
});
comprobacion('Persistencia: el orden del listado y los identificadores se conservan al reiniciar', async (t, A) => {
  const ids = []; for (let i = 0; i < 6; i++) ids.push(await crear(t, A, 'luis', T({comercio: 'Ord ' + i, fecha: `2020-0${6 - (i % 5)}-0${i + 1}`})));
  const antes = (await listaDe(A, 'luis')).map((x) => x.id);
  await A.reiniciar(); await entrarTodos(A);
  t.igual((await listaDe(A, 'luis')).map((x) => x.id), antes, 'orden e identificadores tras reiniciar');
  t.igual(antes, ids, 'y es el orden de alta');
});
comprobacion('Persistencia: las cuentas, las contraseñas y las bajas siguen igual tras reiniciar', async (t, A) => {
  const a = await cuentaExtra(A, 'rein'), b = await cuentaExtra(A, 'rein');
  t.bien(await A.desactivarCuenta('roberto', b.id), 'desactivar la segunda antes de reiniciar');
  await A.reiniciar(); await entrarTodos(A);
  t.bien(await A.entrar(a.usuario), 'la primera sigue entrando');
  t.sinSesion(await A.entrar(b.usuario), 'la desactivada sigue sin entrar');
  const l = (await A.listarCuentas('roberto')).datos ?? [];
  t.igual([a, b].map((x) => l.find((c) => c.usuario === x.usuario)?.activa), [true, false], 'estado de las dos cuentas');
}, CUENTAS);
comprobacion('Persistencia: una sesión abierta antes de reiniciar sigue valiendo después (comportamiento actual)', async (t, A) => {
  await A.entrar('ana'); await crear(t, A, 'ana', T({comercio: 'Sesión que sobrevive'}));
  await A.reiniciar(); // NO se vuelve a entrar
  const l = await A.listarTickets('ana'); t.bien(l, 'listar con la sesión de antes');
  t.igual(l.datos?.map((x) => x.comercio), ['Sesión que sobrevive'], 'y sigue ahí el ticket');
}, {requiere: ['sesionSobreviveReinicio'], porque: 'depende de cómo guarde sesiones la aplicación nueva'});

// ---------------------------------------------------------------- Rarezas que solo se ven con peticiones sin normalizar
const CRUDO = {requiere: ['crudo'], porque: 'comprobación de detalles de protocolo propios de la aplicación vieja'};
comprobacion('El campo de la foto es obligatorio aunque esté vacío: sin «photo» ni «null» el alta y el cambio se rechazan, y el ticket no se pierde (comportamiento actual)', async (t, A) => {
  const cuerpo = (extra) => JSON.stringify({merchant: 'Sin campo foto', date: '2020-06-15', cents: 100, ...extra});
  t.rechazoDeDatos(await A.crudo('ana', 'POST', '/api/tickets', cuerpo()), 'alta sin el campo photo');
  const id = await crear(t, A, 'ana', T({comercio: 'Con foto', foto: FOTO_PNG}));
  t.rechazoDeDatos(await A.crudo('ana', 'PUT', '/api/tickets/' + id, cuerpo()), 'cambio sin el campo photo');
  t.igual((await ver(A, 'ana', id))?.foto, FOTO_PNG, 'la foto sigue');
}, CRUDO);
comprobacion('El cuerpo debe ser un objeto JSON: un texto cualquiera, una lista o un JSON roto se rechazan con 400; con otro tipo de contenido, 415', async (t, A) => {
  for (const c of ['hola', '[]', '{"merchant":', '"texto"', 'null']) {
    const r = await A.crudo('ana', 'POST', '/api/tickets', c); t.cierto(!r.ok && r.estado === 400, `cuerpo ${c} → 400`, resumenDe(r));
  }
  const r = await A.crudo('ana', 'POST', '/api/tickets', JSON.stringify(T()), {'Content-Type': 'text/plain'});
  t.cierto(!r.ok && r.estado === 415, 'texto plano → 415', resumenDe(r));
  t.igual((await listaDe(A, 'ana')).length, 0, 'no se guardó nada');
}, CRUDO);
comprobacion('Un identificador mal codificado en la dirección («%») hace fallar al servidor con un 500 en vez de decir «no encontrado» (comportamiento actual)', async (t, A) => {
  const r = await A.crudo('ana', 'GET', '/api/tickets/%'); t.cierto(r.estado === 500, 'estado 500', resumenDe(r));
  t.noEncontrado(await A.crudo('ana', 'GET', '/api/tickets/'), 'identificador vacío → 404');
  t.noEncontrado(await A.crudo('ana', 'GET', '/api/no-existe'), 'ruta desconocida → 404');
  t.noEncontrado(await A.crudo('ana', 'PATCH', '/api/tickets/' + randomUUID(), JSON.stringify(T())), 'método no previsto → 404');
}, CRUDO);
comprobacion('La página de inicio responde con HTML (solo humo: la pantalla en el navegador no se cubre)', async (t, A) => {
  const p = await A.pagina(); t.bien(p, 'página de inicio'); t.cierto(/<html/i.test(String(p.datos)), 'es HTML', String(p.datos).slice(0, 60));
});

// ---------------------------------------------------------------- Volumen (al final: deja miles de tickets en una cuenta aparte)
comprobacion('Volumen: 5.000 tickets entran de una vez, el listado devuelve los 5.000 sin paginar y el total es exacto al céntimo (comportamiento actual en lo de no paginar)', async (t, A) => {
  const c = await cuentaExtra(A, 'lote');
  const copia = Array.from({length: 5000}, (_, i) => ({id: `lote-${i}`, ...T({comercio: `Lote ${i}`, fecha: `2018-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`, centimos: (i % 97) + 1})}));
  const r = await A.importar(c.usuario, copia); t.bien(r, 'importar 5.000'); t.igual(r.datos?.anadidos, 5000, 'añadidos');
  const l = await listaDe(A, c.usuario); t.igual(l.length, 5000, 'el listado trae 5.000');
  const esperado = copia.reduce((s, x) => s + x.centimos, 0);
  t.igual((await A.total(c.usuario, {})).datos, {centimos: esperado, cantidad: 5000}, 'total exacto');
  const porMes = totalesPorMes(l); const suma = Object.values(porMes).reduce((s, x) => s + x.centimos, 0);
  t.igual(suma, esperado, 'la suma de los doce meses coincide con el total');
  t.igual((await A.importar(c.usuario, copia)).datos?.anadidos, 0, 'volver a importar no añade nada');
  t.igual((await A.exportar(c.usuario)).datos?.tickets?.length, 5000, 'la exportación trae 5.000');
}, {requiere: ['cuentasPropias'], porque: 'usa una cuenta extra creada desde la aplicación; con Keycloak habría que preparar un usuario «lote» en el realm'});

// ============================================================================================================
// EJECUCIÓN
// ============================================================================================================
async function principal() {
  const arg = {};
  for (let i = 2; i < process.argv.length; i += 2) arg[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
  const modo = arg.modo || 'comprobar';
  const uso = 'Uso: node contrato.mjs --adaptador vieja|<ruta/a/adaptador.mjs> --app <carpeta> [--base <url jdbc>] --salida <fichero.json> [--texto <fichero.txt>]\n' +
    '     node contrato.mjs --adaptador vieja --app <carpeta> --modo sembrar --datos <carpeta> --huella <fichero.json>\n' +
    '     node contrato.mjs --adaptador vieja --app <carpeta> --modo huella  --datos <carpeta> --huella <fichero.json>';
  if (!arg.adaptador || !arg.app || (modo === 'comprobar' && !arg.salida) || (modo !== 'comprobar' && !arg.huella) || (modo === 'huella' && !arg.datos && !arg.base)) { console.error(uso); process.exit(1); }
  const A = await cargarAdaptador(arg.adaptador, {...arg, app: arg.app, datos: arg.datos});
  const lineas = [];
  const decir = (s) => { console.log(s); lineas.push(s); };
  let error = null, resultados = [];
  try {
    await A.arrancar();
    if (modo === 'sembrar') {
      const s = await sembrar(A); const h = await huellaDeDatos(A);
      writeFileSync(arg.huella, JSON.stringify(h, null, 2) + '\n');
      decir(`Sembrado: ${s.personas} personas, ${s.tickets} tickets. Huella (${h.digest.slice(0, 12)}…) en ${arg.huella}. Datos en ${A.carpetaDatos ?? '(los de la aplicación)'}`);
      return;
    }
    if (modo === 'huella') {
      const h = await huellaDeDatos(A);
      writeFileSync(arg.huella, JSON.stringify(h, null, 2) + '\n');
      decir(`Huella (${h.digest.slice(0, 12)}…): ${Object.entries(h.personas).map(([p, v]) => `${p} ${v.tickets} tickets, ${v.centimos} céntimos`).join('; ')}. Guardada en ${arg.huella}`);
      return;
    }
    await A.prepararPersonas();
    await entrarTodos(A);
    const marca = {bien: '✓', mal: '✗', 'no-aplica': '–'};
    resultados = await ejecutarTodas(A, {alTerminar: (r) => {
      decir(`${marca[r.resultado]} ${r.id} ${r.titulo}${r.resultado === 'mal' ? `\n      esperado: ${r.esperado}\n      llegó:    ${r.llego}` : r.resultado === 'no-aplica' ? `\n      no aplica: ${r.motivo}` : ''}`);
    }});
  } catch (e) { error = String(e?.stack || e); console.error('Error general: ' + error); }
  finally { try { await A.parar(); } catch { /* ya parado */ } }
  if (modo !== 'comprobar') process.exit(error ? 2 : 0);
  const cuenta = (x) => resultados.filter((r) => r.resultado === x).length;
  const resumen = {total: resultados.length, bien: cuenta('bien'), mal: cuenta('mal'), noAplica: cuenta('no-aplica'), dudososFijados: resultados.filter((r) => r.dudoso).length};
  decir(`\nContrato · adaptador ${A.nombre}: ${resumen.total} comprobaciones · ${resumen.bien} bien · ${resumen.mal} mal · ${resumen.noAplica} no aplica · ${resumen.dudososFijados} fijan un comportamiento dudoso${error ? ' · con error general' : ''}`);
  writeFileSync(arg.salida, JSON.stringify({adaptador: A.nombre, fecha: new Date().toISOString(), app: arg.app, resumen, comprobaciones: resultados, error}, null, 2) + '\n');
  if (arg.texto) writeFileSync(arg.texto, lineas.join('\n') + '\n');
  process.exit(resumen.mal || error ? 1 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await principal();
