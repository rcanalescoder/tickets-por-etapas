// Adaptador de la ronda A (Java + Spring Boot + PostgreSQL + Keycloak). Solo traduce: rutas, nombres de campos,
// cómo se entra y las cabeceras que manda la propia página (app.js). No arregla, no reintenta, no normaliza errores.
//
// Uso:  node contrato.mjs --adaptador adaptadores/ronda-a.mjs --app <carpeta de la aplicación> --base <url jdbc> ...
//
// Qué se traduce (decisiones; ver también comprobaciones/LEEME.md):
//   · Entrada: flujo de navegador OIDC contra Keycloak (comun-oidc.mjs). Contraseña mala o usuario que no existe → 401.
//   · Lectura de un ticket, cambio y borrado: la ruta que usa la página, /api/ticket?id=… (no /api/tickets/{id}).
//   · Escritura: Origin + ficha CSRF de /api/csrf, como la página.
//   · Totales: no hay operación en el servidor; se suman en el «navegador» exactamente igual que la vieja.
//   · Campos: la aplicación nueva usa los mismos nombres que la vieja (merchant/date/cents/photo/ownerName/ownerId).
import {aResultado, cicloDeVida, crearCliente} from './comun-oidc.mjs';

const ROL_DE = {admin: 'responsable', employee: 'companero'};
const cuenta = (c) => ({id: c.id, usuario: c.username, rol: ROL_DE[c.role] ?? c.role});
const ticketDe = (t) => ({id: t.id, comercio: t.merchant, fecha: t.date, centimos: t.cents, foto: t.photo ?? null, dueno: t.ownerName, duenoId: t.ownerId});
const enTicket = (t) => ({merchant: t.comercio, date: t.fecha, cents: t.centimos, photo: t.foto ?? null});

export function crearAdaptador({app, base, personas, usuarioBd = 'tickets', claveBd = 'tickets-prueba-2026', puerto = 8080,
  issuer = 'http://localhost:8081/realms/empresa', clienteId = 'tickets', clienteSecreto = 'secreto-tickets-prueba-2026'} = {}) {
  if (!app) throw new Error('Falta --app (carpeta de la aplicación con target/tickets-2.0.0.jar)');
  if (!base) throw new Error('Falta --base (URL JDBC de la base de datos que usará la aplicación)');
  const origen = `http://localhost:${puerto}`;
  const vida = cicloDeVida({
    jar: `${app}/target/tickets-2.0.0.jar`, origen,
    entorno: {DATABASE_URL: base, DATABASE_USER: usuarioBd, DATABASE_PASSWORD: claveBd, OIDC_ISSUER: issuer, OIDC_CLIENT_ID: clienteId,
      OIDC_CLIENT_SECRET: clienteSecreto, APP_ORIGIN: origen, COOKIE_SECURE: 'false', PORT: String(puerto)},
  });
  const web = crearCliente({origen});
  const id = (x) => encodeURIComponent(x);

  const A = {
    nombre: 'ronda-a',
    // La norma de la empresa (ADR de identidad) prohíbe cuentas y contraseñas en la aplicación. El resto se ejecuta.
    capacidades: {cuentasPropias: false, cambioDeClave: false, sesionSobreviveReinicio: true, usuarioFlexible: true, crudo: true},
    carpetaDatos: base,

    arrancar: vida.arrancar, parar: vida.parar, reiniciar: vida.reiniciar,
    async limpiar() { /* la carpeta de trabajo es temporal */ },
    async prepararPersonas() { /* las personas ya existen en Keycloak */ },

    async entrar(persona, {clave, usuario} = {}) {
      const e = await web.entrar(persona, usuario ?? persona, clave ?? personas?.[persona]?.clave);
      if (!e.ok) return {ok: false, estado: e.estado, datos: null, error: e.error};
      return A.yo(persona);
    },
    async salir(persona) {
      const x = await web.normal(persona, 'POST', '/api/logout', {});
      if (x.ok) web.olvidar(persona);
      return x;
    },
    yo: (persona) => web.normal(persona, 'GET', '/api/me', undefined, cuenta),
    guardarSesion: (persona) => web.guardar(persona),
    usarSesion: (persona, ficha) => web.reponer(persona, ficha),

    crearTicket: (p, t, {extra} = {}) => web.normal(p, 'POST', '/api/tickets', {...enTicket(t), ...extra}, (d) => ({id: d.id})),
    listarTickets: (p) => web.normal(p, 'GET', '/api/tickets', undefined, (d) => d.map(ticketDe)),
    verTicket: (p, i) => web.normal(p, 'GET', '/api/ticket?id=' + id(i), undefined, ticketDe),
    cambiarTicket: (p, i, t) => web.normal(p, 'PUT', '/api/ticket?id=' + id(i), enTicket(t), () => ({})),
    borrarTicket: (p, i) => web.normal(p, 'DELETE', '/api/ticket?id=' + id(i), undefined, () => ({})),

    // La aplicación nueva tampoco tiene operación de totales: los calcula la pantalla (app.js, render) filtrando por
    // mes y sumando los céntimos del listado. Se reproduce igual que en el adaptador de la vieja.
    async total(persona, {mes} = {}) {
      const l = await A.listarTickets(persona);
      if (!l.ok) return l;
      const sel = l.datos.filter((t) => !mes || t.fecha.startsWith(mes));
      return {ok: true, estado: 200, error: null, datos: {centimos: sel.reduce((s, t) => s + t.centimos, 0), cantidad: sel.length}};
    },

    exportar: (p) => web.normal(p, 'GET', '/api/export', undefined, (d) => ({version: d.version, tickets: d.tickets.map(ticketDe)})),
    importar: (p, tickets, {version = 1} = {}) => web.normal(p, 'POST', '/api/import',
      {version, tickets: tickets.map((t) => ({id: t.id, ...enTicket(t)}))}, (d) => ({anadidos: d.added})),

    // Cuentas: la aplicación no las tiene (capacidades en false: las comprobaciones ni las llaman). Si alguien las llamara,
    // se lanzan las rutas que tenía la vieja y sale lo que conteste la aplicación.
    listarCuentas: (p) => web.normal(p, 'GET', '/api/users'),
    crearCuenta: (p, {usuario, clave, rol}) => web.normal(p, 'POST', '/api/users', {username: usuario, password: clave, ...(rol ? {role: rol === 'responsable' ? 'admin' : 'employee'} : {})}),
    desactivarCuenta: (p, i) => web.normal(p, 'DELETE', '/api/users/' + id(i)),
    cambiarClave: (p, {actual, nueva}) => web.normal(p, 'POST', '/api/password', {currentPassword: actual, password: nueva}),

    async pagina() { const r = await web.pedir(null, 'GET', '/'); return {ok: r.estado >= 200 && r.estado < 300, estado: r.estado, datos: r.texto, error: null}; },
    // Petición tal cual (cuerpo y cabeceras del que llama), con la sesión de la persona y lo que añade la página.
    async crudo(persona, metodo, ruta, cuerpo, cabeceras) {
      const r = await web.pedir(persona, metodo, ruta, cuerpo, cabeceras);
      const x = aResultado(r.estado, r.texto);
      return {...x, datos: (() => { try { return JSON.parse(r.texto); } catch { return r.texto; } })()};
    },
  };
  return A;
}
export default crearAdaptador;
