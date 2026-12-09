#!/usr/bin/env node
// Comprueba el entorno de ejemplo ya arrancado. Sin dependencias (Node >= 18).
import { execFileSync } from 'node:child_process';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const ISSUER = 'http://localhost:8081/realms/empresa';
const CLIENTE = 'tickets';
const SECRETO = 'secreto-tickets-prueba-2026';
const REDIRECT = 'http://localhost:8080/login/oauth2/code/keycloak';
const PERSONAS = {
  roberto: { clave: 'prueba-Roberto-2026!', roles: ['gastos-propios', 'gastos-todos'] },
  ana: { clave: 'prueba-Ana-2026-xyz!', roles: ['gastos-propios'] },
  luis: { clave: 'prueba-Luis-2026-xy!', roles: ['gastos-propios'] },
};

let fallos = 0;
const linea = (ok, texto, detalle = '') => {
  if (!ok) fallos++;
  console.log(`${ok ? 'bien' : 'MAL '}  ${texto}${!ok && detalle ? `  -> ${detalle}` : ''}`);
};
async function prueba(texto, fn) {
  try {
    const r = await fn();
    linea(r === true || r === undefined, texto, typeof r === 'string' ? r : '');
  } catch (e) {
    linea(false, texto, e.message);
  }
}
const jwt = (t) => JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString());
const mismos = (a, b) => JSON.stringify([...(a ?? [])].sort()) === JSON.stringify([...b].sort());

async function passwordGrant(usuario, clave) {
  return fetch(`${ISSUER}/protocol/openid-connect/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'password', client_id: CLIENTE, client_secret: SECRETO,
      username: usuario, password: clave, scope: 'openid',
    }),
  });
}

await prueba('PostgreSQL acepta conexión (base tickets, usuario tickets)', () => {
  const salida = execFileSync('docker', ['compose', 'exec', '-T', 'postgres',
    'psql', '-U', 'tickets', '-d', 'tickets', '-tAc', 'select current_database() || \'/\' || current_user'],
    { cwd: AQUI, encoding: 'utf8' }).trim();
  return salida === 'tickets/tickets' || `respuesta inesperada: ${salida}`;
});

await prueba('Descubrimiento OIDC del reino responde con el issuer esperado', async () => {
  const r = await fetch(`${ISSUER}/.well-known/openid-configuration`);
  if (!r.ok) return `HTTP ${r.status}`;
  const d = await r.json();
  return (d.issuer === ISSUER && !!d.authorization_endpoint && !!d.token_endpoint && !!d.jwks_uri)
    || `issuer devuelto: ${d.issuer}`;
});

for (const [usuario, { clave, roles }] of Object.entries(PERSONAS)) {
  await prueba(`${usuario}: token por password grant con preferred_username y roles ${roles.join(',')}`, async () => {
    const r = await passwordGrant(usuario, clave);
    if (!r.ok) return `HTTP ${r.status} ${await r.text()}`;
    const t = await r.json();
    for (const [nombre, token] of [['id_token', t.id_token], ['access_token', t.access_token]]) {
      if (!token) return `falta ${nombre}`;
      const c = jwt(token);
      if (c.preferred_username !== usuario) return `${nombre}: preferred_username=${c.preferred_username}`;
      if (!mismos(c.roles, roles)) return `${nombre}: roles=${JSON.stringify(c.roles)}`;
    }
    return true;
  });
}

await prueba('Contraseña mala rechazada (ana)', async () => {
  const r = await passwordGrant('ana', 'no-es-esta');
  return (r.status === 401 || r.status === 400) || `HTTP ${r.status}`;
});

await prueba('Flujo de navegador completo para ana (formulario, code, canje)', async () => {
  const galletas = new Map();
  const guardar = (r) => {
    for (const c of r.headers.getSetCookie()) {
      const [par] = c.split(';');
      const i = par.indexOf('=');
      galletas.set(par.slice(0, i), par.slice(i + 1));
    }
  };
  const cab = () => ({ cookie: [...galletas].map(([k, v]) => `${k}=${v}`).join('; ') });

  const estado = 'estado-' + Math.random().toString(36).slice(2);
  const url = `${ISSUER}/protocol/openid-connect/auth?` + new URLSearchParams({
    client_id: CLIENTE, response_type: 'code', scope: 'openid', redirect_uri: REDIRECT, state: estado,
  });
  const pag = await fetch(url, { redirect: 'manual' });
  guardar(pag);
  if (pag.status !== 200) return `auth devolvió HTTP ${pag.status}`;
  const html = await pag.text();
  const form = html.match(/<form[^>]*id="kc-form-login"[^>]*>/) ?? html.match(/<form[^>]*>/);
  const accion = form?.[0].match(/action="([^"]+)"/)?.[1]?.replaceAll('&amp;', '&');
  if (!accion) return 'no se encontró el formulario de login';

  const env = await fetch(accion, {
    method: 'POST', redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded', ...cab() },
    body: new URLSearchParams({ username: 'ana', password: PERSONAS.ana.clave, credentialId: '' }),
  });
  guardar(env);
  if (env.status !== 302) return `el envío devolvió HTTP ${env.status}, no una redirección`;
  const destino = new URL(env.headers.get('location'));
  if (!destino.href.startsWith(REDIRECT)) return `redirige a ${destino.href}`;
  if (destino.searchParams.get('state') !== estado) return 'el state no coincide';
  const code = destino.searchParams.get('code');
  if (!code) return 'la redirección no trae code';

  const canje = await fetch(`${ISSUER}/protocol/openid-connect/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code', code, redirect_uri: REDIRECT,
      client_id: CLIENTE, client_secret: SECRETO,
    }),
  });
  if (!canje.ok) return `canje HTTP ${canje.status} ${await canje.text()}`;
  const t = await canje.json();
  const id = jwt(t.id_token);
  if (id.preferred_username !== 'ana' || !mismos(id.roles, ['gastos-propios']))
    return `id_token: ${id.preferred_username} ${JSON.stringify(id.roles)}`;
  return true;
});

console.log(fallos ? `\n${fallos} comprobación(es) fallida(s)` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
