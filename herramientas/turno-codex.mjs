#!/usr/bin/env node
// Ejecuta una petición contra el CLI de Codex en la carpeta de un ejercicio y deja registro: petición, respuesta,
// eventos en bruto, tokens, tiempo, herramientas y qué ficheros cambiaron. Es la versión para Codex de
// SDDVideoSerie/skills/video-experimento-registrado/turno.mjs (que usa el CLI de Claude), con las mismas columnas
// donde Codex da el dato.
// Uso: node turno-codex.mjs --ejercicio <dir> --registro <dir> --quien <quién> (--peticion "<texto>" | --fichero <ruta>)
//        [--tipo peticion|respuesta|correccion] [--nueva] [--modelo <id>] [--esfuerzo low|medium|high]
//        [--sandbox workspace-write|read-only] [--sin-red] [--mcp <ruta al servidor> [--catalogo <ruta o URL>] [--buzon <carpeta>]]
//        [--casa <CODEX_HOME limpio>] [--nota "<texto>"]
// --casa: carpeta que hace de ~/.codex, con solo la sesión iniciada. Sin ella entran las instrucciones personales
// (~/.codex/AGENTS.md), la configuración y los conectores de quien graba, y la ronda no representa a quien empieza.
import {spawn, spawnSync} from 'node:child_process';
import {appendFileSync, createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';

const arg = leerArgumentos(process.argv.slice(2));
const ejercicio = resolve(exigir('ejercicio'));
const registro = resolve(exigir('registro'));
const peticion = arg.fichero ? readFileSync(arg.fichero[0], 'utf8').trim() : exigir('peticion');
const quien = exigir('quien');
mkdirSync(ejercicio, {recursive: true});
mkdirSync(registro, {recursive: true});

const bitacora = join(registro, 'bitacora.jsonl');
const previos = existsSync(bitacora) ? readFileSync(bitacora, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
const n = previos.length + 1;
const nnn = String(n).padStart(3, '0');
const sesionPrevia = 'nueva' in arg ? null : previos.at(-1)?.sesion ?? null;
const modelo = arg.modelo?.[0] ?? previos.at(-1)?.modelo ?? 'gpt-6-astra';
const esfuerzo = arg.esfuerzo?.[0] ?? previos.at(-1)?.esfuerzo ?? 'medium';
const sandbox = arg.sandbox?.[0] ?? 'workspace-write';
const red = !('sin-red' in arg);
const mcp = arg.mcp?.[0] ? resolve(arg.mcp[0]) : null;
const catalogo = arg.catalogo?.[0] ?? null;
const buzon = arg.buzon?.[0] ? resolve(arg.buzon[0]) : null;
const casa = arg.casa?.[0] ? resolve(arg.casa[0]) : null;

const orden = ['exec'];
if (sesionPrevia) orden.push('resume', sesionPrevia);
orden.push(peticion, '--json', '--skip-git-repo-check', '-c', `model="${modelo}"`, '-c', `model_reasoning_effort="${esfuerzo}"`,
  '-c', 'approval_policy="never"', '-c', `sandbox_mode="${sandbox}"`, '-c', `sandbox_workspace_write.network_access=${red}`,
  '-o', join(registro, `${nnn}-respuesta.md`));
if (mcp) {
  orden.push('-c', 'mcp_servers.conocimiento-agentico.command="node"',
    '-c', `mcp_servers.conocimiento-agentico.args=${JSON.stringify([mcp, ...(catalogo ? ['--catalogo', catalogo] : []), ...(buzon ? ['--buzon', buzon] : [])])}`);
}

writeFileSync(join(registro, `${nnn}-peticion.md`), peticion + '\n');
partida();
const inicio = new Date();
const eventos = [];
const {codigo, error} = await ejecutar(orden, join(registro, `${nnn}-eventos.jsonl`), eventos);
const pared = (Date.now() - inicio.getTime()) / 1000;

const items = eventos.filter((e) => e.type === 'item.completed').map((e) => e.item ?? {});
const herramientas = {};
const suma = (k) => (herramientas[k] = (herramientas[k] ?? 0) + 1);
for (const it of items) {
  if (it.type === 'command_execution') suma('orden');
  else if (it.type === 'mcp_tool_call') suma(`mcp:${it.tool}`);
  else if (it.type === 'file_change') suma('cambio_de_fichero');
  else if (it.type !== 'agent_message' && it.type !== 'reasoning') suma(it.type);
}
const fallidas = items.filter((it) => it.type === 'command_execution' && it.exit_code !== 0 && it.exit_code !== null)
  .map((it) => `${String(it.command).slice(0, 140)} → ${it.exit_code}`);
const uso = {entrada: 0, cache_leida: 0, salida: 0, razonamiento: 0};
for (const e of eventos) if (e.type === 'turn.completed') {
  uso.entrada += e.usage?.input_tokens ?? 0; uso.cache_leida += e.usage?.cached_input_tokens ?? 0;
  uso.salida += e.usage?.output_tokens ?? 0; uso.razonamiento += e.usage?.reasoning_output_tokens ?? 0;
}
const rutaRespuesta = join(registro, `${nnn}-respuesta.md`);
const respuesta = existsSync(rutaRespuesta) ? readFileSync(rutaRespuesta, 'utf8') : '';
if (!respuesta) writeFileSync(rutaRespuesta, `(sin respuesta; código ${codigo}) ${error}\n`);

const fila = {
  n,
  inicio: inicio.toISOString(),
  quien,
  tipo: arg.tipo?.[0] ?? 'peticion',
  nota: arg.nota?.[0] ?? null,
  sesion: eventos.find((e) => e.type === 'thread.started')?.thread_id ?? sesionPrevia,
  continua_sesion: Boolean(sesionPrevia),
  cli: spawnSync('codex', ['--version'], {encoding: 'utf8'}).stdout.trim(),
  modelo,
  esfuerzo,
  sandbox,
  red,
  mcp: mcp ? (catalogo ?? 'catálogo por defecto del servidor') : null,
  buzon,
  instrucciones_usuario: !casa,
  palabras_peticion: peticion.split(/\s+/).length,
  segundos: Math.round(pared),
  vueltas_internas: eventos.filter((e) => e.type === 'turn.completed').length,
  mensajes_del_agente: items.filter((it) => it.type === 'agent_message').length,
  tokens: uso,
  herramientas,
  ordenes_fallidas: fallidas,
  acaba_en_pregunta: /\?\s*$/.test(respuesta.trim()) || /\?\s*\n|resp[oó]ndeme|d[ií]me|conf[ií]rma|ind[ií]came|av[ií]same/i.test(respuesta.slice(-600)),
  ficheros: instantanea(n),
  error: codigo !== 0 ? (error || `código ${codigo}`) : (eventos.find((e) => e.type === 'error' || e.type === 'turn.failed') ? JSON.stringify(eventos.find((e) => e.type === 'error' || e.type === 'turn.failed')).slice(0, 300) : null),
};
appendFileSync(bitacora, JSON.stringify(fila) + '\n');
console.log(`turno ${nnn} · ${fila.segundos} s · entrada ${uso.entrada} (caché ${uso.cache_leida}) salida ${uso.salida} · ${JSON.stringify(herramientas)} · ` +
  `ficheros +${fila.ficheros.nuevos} ~${fila.ficheros.cambiados} -${fila.ficheros.borrados} · órdenes fallidas ${fallidas.length}${fila.error ? ' · ERROR ' + fila.error : ''}`);

function leerArgumentos(lista) {
  const salida = {};
  let clave = null;
  for (const trozo of lista) {
    if (trozo.startsWith('--')) { clave = trozo.slice(2); salida[clave] = []; } else if (clave) salida[clave].push(trozo);
  }
  return salida;
}
function exigir(nombre) {
  const valor = arg[nombre]?.[0];
  if (!valor) { console.error(`Falta --${nombre}`); process.exit(2); }
  return valor;
}
function ejecutar(argumentos, rutaEventos, destino) {
  return new Promise((listo) => {
    const salida = createWriteStream(rutaEventos);
    // La entrada va cerrada: si no, «codex exec» se queda esperando texto por la entrada estándar.
    const hijo = spawn('codex', argumentos, {cwd: ejercicio, stdio: ['ignore', 'pipe', 'pipe'], env: casa ? {...process.env, CODEX_HOME: casa} : process.env});
    let resto = '';
    let errores = '';
    hijo.stdout.on('data', (trozo) => {
      salida.write(trozo);
      resto += trozo;
      const lineas = resto.split('\n');
      resto = lineas.pop();
      for (const linea of lineas) if (linea.trim()) { try { destino.push(JSON.parse(linea)); } catch { /* línea que no es JSON */ } }
    });
    hijo.stderr.on('data', (trozo) => (errores += trozo));
    hijo.on('error', (e) => listo({codigo: -1, error: String(e)}));
    hijo.on('close', (codigo) => {
      if (resto.trim()) { try { destino.push(JSON.parse(resto)); } catch { /* nada */ } }
      salida.end(() => listo({codigo, error: errores.trim().slice(-400)}));
    });
  });
}
// Guarda el estado de la carpeta en un Git aparte, fuera del ejercicio, para no meterle un .git que el agente vería.
function gitSombra() {
  const sombra = join(registro, 'sombra.git');
  return (...o) => spawnSync('git', [`--git-dir=${sombra}`, `--work-tree=${ejercicio}`, ...o], {encoding: 'utf8'});
}
// Antes del primer turno guarda cómo estaba la carpeta: sin esa foto de partida, el primer turno contaría como nuevo
// todo lo que ya había (pasó en la ronda A de la etapa 2 del 7 de diciembre de 2026).
function partida() {
  const sombra = join(registro, 'sombra.git');
  if (existsSync(sombra)) return;
  const git = gitSombra();
  spawnSync('git', ['init', '--quiet', '--bare', sombra]);
  writeFileSync(join(sombra, 'info', 'exclude'), 'node_modules/\n.venv/\n__pycache__/\ndist/\nbuild/\ntarget/\n.m2/\n.gradle/\n*.pyc\n.DS_Store\n');
  git('config', 'user.name', 'registro del experimento');
  git('config', 'user.email', 'registro@local.invalid');
  git('add', '-A');
  git('commit', '--quiet', '--allow-empty', '-m', 'partida');
}
function instantanea(numero) {
  const git = gitSombra();
  git('add', '-A');
  const cambios = git('diff', '--cached', '--name-status').stdout.split('\n').filter(Boolean);
  const cifras = git('diff', '--cached', '--shortstat').stdout.trim();
  git('commit', '--quiet', '--allow-empty', '-m', `turno ${String(numero).padStart(3, '0')}`);
  const cuenta = (letra) => cambios.filter((c) => c.startsWith(letra)).length;
  return {
    nuevos: cuenta('A'), cambiados: cuenta('M'), borrados: cuenta('D'),
    lineas_mas: Number(/(\d+) insertion/.exec(cifras)?.[1] ?? 0), lineas_menos: Number(/(\d+) deletion/.exec(cifras)?.[1] ?? 0),
    total_en_carpeta: git('ls-files').stdout.split('\n').filter(Boolean).length,
    estado: git('rev-parse', '--short', 'HEAD').stdout.trim(), lista: cambios.slice(0, 40),
  };
}
