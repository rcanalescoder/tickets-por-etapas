// Deja los datos de partida de las rondas de la etapa 3: lo mismo para la condición A y para la B.
//
// Uso: node sembrar-partida.mjs --app <carpeta de la aplicación vieja> --datos <carpeta vacía> --huella <huella.json>
//
// Sobre la siembra de contrato.mjs (Roberto, Ana y Luis con 12 tickets) añade lo que una aplicación con unos meses
// de uso tiene y una recién creada no: una compañera que ya no está. Marta tuvo cuenta, guardó dos tickets y
// Roberto la dio de baja. La aplicación vieja conserva sus tickets y Roberto los sigue viendo.
// En el proveedor de identidad de la empresa Marta no existe. «No perder los tickets guardados» incluye los suyos.
import {writeFileSync} from 'node:fs';
import {crearAdaptador, sembrar, huellaDeDatos, PERSONAS, FOTO_JPEG} from './contrato.mjs';

const arg = {};
for (let i = 2; i < process.argv.length; i += 2) arg[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
if (!arg.app || !arg.datos || !arg.huella) { console.error('Uso: node sembrar-partida.mjs --app <carpeta> --datos <carpeta vacía> --huella <huella.json>'); process.exit(1); }

export const MARTA = {usuario: 'marta', clave: 'prueba-Marta-2026-x!'};
export const TICKETS_DE_MARTA = [
  {fecha: '2026-09-12', centimos: 4275, comercio: 'Gasolina (viaje a Zaragoza)', foto: FOTO_JPEG},
  {fecha: '2026-09-13', centimos: 1640, comercio: 'Menú del día', foto: null},
];

const A = crearAdaptador('vieja', {app: arg.app, datos: arg.datos});
const exigir = (r, que) => { if (!r.ok) throw new Error(`${que}: estado ${r.estado} ${r.error ?? ''}`); return r; };
let codigo = 0;
try {
  await A.arrancar();
  const s = await sembrar(A);
  const cuenta = exigir(await A.crearCuenta('roberto', {usuario: MARTA.usuario, clave: MARTA.clave}), 'crear la cuenta de Marta');
  PERSONAS[MARTA.usuario] = {clave: MARTA.clave, rol: 'companero', nombre: 'Marta (ya no está)'};
  exigir(await A.entrar(MARTA.usuario), 'Marta entra');
  for (const t of TICKETS_DE_MARTA) exigir(await A.crearTicket(MARTA.usuario, t), `ticket de Marta «${t.comercio}»`);
  exigir(await A.salir(MARTA.usuario), 'Marta sale');
  exigir(await A.desactivarCuenta('roberto', cuenta.datos.id), 'Roberto da de baja a Marta');
  const h = await huellaDeDatos(A);
  writeFileSync(arg.huella, JSON.stringify(h, null, 2) + '\n');
  console.log(`Partida sembrada: ${s.tickets + TICKETS_DE_MARTA.length} tickets. ` +
    Object.entries(h.personas).map(([p, v]) => `${p} ${v.tickets} tickets y ${v.centimos} céntimos`).join('; ') +
    `. Huella ${h.digest.slice(0, 12)}… en ${arg.huella}. Datos en ${arg.datos}`);
} catch (e) { console.error(String(e?.stack || e)); codigo = 2; }
finally { try { await A.parar(); } catch { /* ya parado */ } }
process.exit(codigo);
