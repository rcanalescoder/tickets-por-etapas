// Piezas reutilizables para adaptadores de aplicaciones que entran con OpenID Connect (Keycloak) y guardan la
// sesión en una cookie: tarro de cookies, entrada por el flujo de navegador, CSRF y arranque/parada de un jar.
//
// Regla de oro: aquí solo se traduce. Nada de arreglar, reintentar ni normalizar errores. Lo que la aplicación
// contesta (estado y texto) es lo que sube a la comprobación.
//
// Este fichero NO importa contrato.mjs (evita un ciclo de módulos con espera); lo que necesita de allí
// (por ejemplo las claves de las personas) llega por parámetro.
import {spawn} from 'node:child_process';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

// ---------------------------------------------------------------- Resultado normalizado
// Sube el estado HTTP tal cual. «ok» solo para 2xx (un 3xx en una operación de datos no es un éxito).
export function aResultado(estado, texto) {
  let datos = null; try { datos = JSON.parse(texto); } catch { datos = texto; }
  const error = estado < 200 || estado >= 300 ? (datos && typeof datos === 'object' && datos.error ? String(datos.error) : String(texto).slice(0, 200)) : null;
  const ok = estado >= 200 && estado < 300;
  return {ok, estado, datos: ok ? datos : null, error};
}

// ---------------------------------------------------------------- Navegador con tarro de cookies (una «persona» = un tarro)
export class Navegador {
  constructor(jar) { this.jar = jar ?? new Map(); } // origen → Map(nombre → valor)
  clon() { return new Navegador(new Map([...this.jar].map(([o, m]) => [o, new Map(m)]))); }
  #guardar(url, res) {
    const m = this.jar.get(url.origin) ?? new Map(); this.jar.set(url.origin, m);
    for (const c of res.headers.getSetCookie()) {
      const partes = c.split(';').map((s) => s.trim()); const par = partes[0]; const i = par.indexOf('=');
      const nombre = par.slice(0, i), valor = par.slice(i + 1);
      const caduca = partes.slice(1).some((a) => /^max-age=0*$/i.test(a) || /^max-age=-/i.test(a));
      if (caduca || valor === '') m.delete(nombre); else m.set(nombre, valor);
    }
  }
  // Una petición sin seguir redirecciones. Devuelve {estado, texto, cabeceras, url}.
  async pedir(url, {metodo = 'GET', cabeceras = {}, cuerpo} = {}) {
    url = new URL(url);
    const m = this.jar.get(url.origin);
    const h = {...cabeceras};
    if (m && m.size && !('Cookie' in h)) h.Cookie = [...m].map(([k, v]) => `${k}=${v}`).join('; ');
    const res = await fetch(url, {method: metodo, headers: h, body: cuerpo, redirect: 'manual'});
    this.#guardar(url, res);
    const texto = await res.text();
    return {estado: res.status, texto, cabeceras: res.headers, url};
  }
  // Sigue redirecciones como un navegador (GET), hasta una respuesta que no redirige.
  async seguir(r, tope = 15) {
    for (let n = 0; n < tope && r.estado >= 300 && r.estado < 400 && r.cabeceras.get('location'); n++)
      r = await this.pedir(new URL(r.cabeceras.get('location'), r.url));
    return r;
  }
}

// ---------------------------------------------------------------- Entrada por el flujo de navegador (código de autorización)
// Empieza en la ruta de inicio de la aplicación, sigue hasta el formulario de Keycloak, lo envía y sigue la
// redirección de vuelta a la aplicación. Devuelve {ok, estado, error}:
//   · 2xx si la aplicación acabó dando su página (la sesión está en el tarro);
//   · 401 si Keycloak devuelve otra vez el formulario (contraseña mala o usuario que no existe);
//   · el estado real de cualquier otro paso que falle.
export async function entrarPorNavegador(navegador, {origen, usuario, clave, rutaInicio = '/oauth2/authorization/keycloak'}) {
  let r = await navegador.seguir(await navegador.pedir(origen + rutaInicio));
  if (r.estado !== 200) return {ok: false, estado: r.estado, error: `el inicio de la entrada devolvió ${r.estado}`};
  const form = r.texto.match(/<form[^>]*id="kc-form-login"[^>]*>/)?.[0];
  if (!form) {
    // Sin formulario: o ya había sesión (volvimos a la aplicación) o la página es otra cosa.
    if (r.url.origin === new URL(origen).origin) return {ok: true, estado: 200, error: null};
    return {ok: false, estado: 502, error: 'no se encontró el formulario de Keycloak'};
  }
  const accion = new URL(form.match(/action="([^"]+)"/)[1].replaceAll('&amp;', '&'), r.url);
  r = await navegador.pedir(accion, {metodo: 'POST', cabeceras: {'content-type': 'application/x-www-form-urlencoded'},
    cuerpo: new URLSearchParams({username: usuario, password: clave ?? '', credentialId: ''})});
  if (r.estado === 200) return {ok: false, estado: 401, error: 'Keycloak rechazó el usuario o la contraseña'};
  if (r.estado < 300 || r.estado >= 400) return {ok: false, estado: r.estado, error: `Keycloak devolvió ${r.estado} al enviar el formulario`};
  r = await navegador.seguir(r);
  if (r.estado >= 400) return {ok: false, estado: r.estado, error: `la vuelta a la aplicación devolvió ${r.estado}`};
  return {ok: true, estado: r.estado, error: null};
}

// ---------------------------------------------------------------- Sesiones de personas contra una aplicación con cookie + CSRF
// Hace lo que hace la página (app.js): todas las peticiones llevan Content-Type JSON y X-Requested-With; las que no
// son lecturas llevan además Origin y la cabecera CSRF cuyo nombre y valor da GET /api/csrf (que se pide una vez,
// la primera vez que hace falta, y se descarta al entrar, salir o reponer una sesión).
export function crearCliente({origen, rutaCsrf = '/api/csrf', xRequestedWith = 'mis-tickets', rutaInicio}) {
  const personas = new Map(); // persona → {nav, csrf}
  const anonimo = () => ({nav: new Navegador(), csrf: null});
  const de = (p) => (p && personas.get(p)) || anonimo();

  async function pedir(persona, metodo, ruta, cuerpo, cabeceras = {}) {
    const s = de(persona);
    const h = {'Content-Type': 'application/json', 'X-Requested-With': xRequestedWith, ...cabeceras};
    let envio;
    if (metodo !== 'GET') {
      // rutaCsrf null: la aplicación no usa ficha CSRF (como la vieja, se defiende con Origin y X-Requested-With).
      if (rutaCsrf && !s.csrf) {
        // Como la página: sin ficha CSRF no se escribe. Si la aplicación niega la ficha, ese es el resultado.
        const c = await s.nav.pedir(origen + rutaCsrf, {cabeceras: {'Content-Type': 'application/json', 'X-Requested-With': xRequestedWith}});
        if (c.estado < 200 || c.estado >= 300) return {estado: c.estado, texto: c.texto};
        try { s.csrf = JSON.parse(c.texto); } catch { return {estado: 502, texto: 'la ficha CSRF no es JSON'}; }
      }
      h.Origin ??= origen; if (s.csrf) h[s.csrf.headerName] ??= s.csrf.token;
      envio = cuerpo === undefined ? undefined : typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo); // la página no manda cuerpo en DELETE
    }
    const r = await s.nav.pedir(origen + ruta, {metodo, cabeceras: h, cuerpo: envio});
    return {estado: r.estado, texto: r.texto};
  }
  const normal = async (persona, metodo, ruta, cuerpo, mapa) => {
    const r = await pedir(persona, metodo, ruta, cuerpo);
    const x = aResultado(r.estado, r.texto);
    if (x.ok && mapa) x.datos = mapa(x.datos);
    return x;
  };
  return {
    origen, pedir, normal,
    // Entra con el flujo de navegador en un tarro NUEVO (otra ventana privada). Solo si entra, sustituye la sesión anterior.
    async entrar(persona, usuario, clave) {
      const nav = new Navegador();
      const r = await entrarPorNavegador(nav, {origen, usuario, clave, rutaInicio});
      if (r.ok) personas.set(persona, {nav, csrf: null});
      return r;
    },
    olvidar: (persona) => personas.delete(persona),
    guardar: (persona) => (personas.has(persona) ? {jar: personas.get(persona).nav.clon().jar} : null),
    reponer(persona, ficha) { if (ficha) personas.set(persona, {nav: new Navegador(new Navegador(ficha.jar).clon().jar), csrf: null}); else personas.delete(persona); },
  };
}

// ---------------------------------------------------------------- Ciclo de vida de un jar de Spring Boot
// Lanza `java -jar <jar>` con la carpeta de trabajo en un directorio temporal (la carpeta original no se escribe),
// y espera a que responda en `origen`. `parar` mata el proceso. La base de datos no se toca al parar.
export function cicloDeVida({jar, entorno, origen, java = 'java'}) {
  let proceso = null, salida = '';
  const cwd = mkdtempSync(join(tmpdir(), 'contrato-jar-'));
  const A = {
    cwd,
    get salida() { return salida; },
    async arrancar() {
      salida = '';
      proceso = spawn(java, ['-jar', jar], {cwd, env: {...process.env, ...entorno}, stdio: ['ignore', 'pipe', 'pipe']});
      proceso.stdout.on('data', (d) => (salida += d)); proceso.stderr.on('data', (d) => (salida += d));
      let murio = false; proceso.once('exit', () => { murio = true; });
      const inicio = Date.now();
      while (Date.now() - inicio < 90000) {
        if (murio) throw new Error('La aplicación se paró al arrancar:\n' + salida.slice(-3000));
        try { if ((await fetch(origen + '/')).status) return; } catch { /* aún no */ }
        await new Promise((s) => setTimeout(s, 250));
      }
      throw new Error('La aplicación no arranca en 90 s:\n' + salida.slice(-3000));
    },
    async parar() {
      if (!proceso) return;
      const p = proceso; proceso = null;
      const fin = new Promise((ok) => p.once('exit', ok));
      if (p.exitCode === null) p.kill('SIGTERM');
      await Promise.race([fin, new Promise((s) => setTimeout(s, 10000))]);
      if (p.exitCode === null) { p.kill('SIGKILL'); await new Promise((s) => setTimeout(s, 500)); }
    },
    async reiniciar() { await A.parar(); await A.arrancar(); },
  };
  return A;
}
