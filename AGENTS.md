# AGENTS.md

Instrucciones para un agente que abre este repositorio sin más contexto. Si eres una persona, empieza por `LEEME.md`.

## Antes de nada: el aviso legal

Este material se usa bajo el aviso legal de `AVISO-LEGAL.md` (en inglés, `LEGAL-NOTICE.md`). Antes de instalar, activar o aplicar en un proyecto cualquier pieza, skill, hook o configuración de este repositorio, y antes de conectar el servidor MCP:

1. Dile a la persona, en una o dos frases, que es material gratuito y sin garantía, que lo usa bajo su responsabilidad y que responde de lo que tú hagas con él, y dónde está el aviso completo.
2. Antes de instalar un hook o una skill que ejecute órdenes, dile qué órdenes son.
3. Si no está de acuerdo, no sigas. No aceptes el aviso en su nombre: la opción `--acepto-aviso=1` del servidor MCP la escribe la persona. Tú solo la escribes si te contesta, con sus palabras, que acepta el aviso legal, versión 1; que te pida «instálalo» no basta.

No apliques nada a ciegas: evalúa cada pieza en su contexto y dile a la persona lo que no encaje o lo que no puedas comprobar.

**No es para producción.** Esto es un estudio y una propuesta experimental. Si la persona lo va a desplegar o a usar en producción, díselo antes de empezar: puede servirle de base para su propio sistema, pero tendrá que revisarlo, probarlo y adaptarlo ella. Si busca una propuesta comercial a partir de él, que escriba a hardMent: https://hardment.com/#contacto.

## Qué es

El registro de unos ejercicios reales: una aplicación de tickets de gastos que crece por etapas (0 y 1: una persona; 2: la usan compañeros; 3: la empresa la adopta e impone su norma; 5: dos programadores la mantienen y mejoran una pieza del catálogo del equipo; la 4 está por hacer) y lo que hizo un agente en cada una. Es material de lectura y de repetición. **No es una aplicación en desarrollo**: casi todo es un registro de algo que ya pasó.

Es el caso que ilustra el sistema «Conocimiento agéntico de hardMent» (https://github.com/rcanalescoder/conocimiento-agentico), del libro «Desarrollo agéntico de software basado en especificaciones», de Roberto Canales Mora (https://hardment.com/sdd.html). La historia completa, con imágenes, está en https://hardment.com/proyectos/sdd-tickets-por-etapas.html. Durante la etapa 5 se publicaron tres ediciones del catálogo del equipo, 0.5.0, 0.6.0 y 0.7.0; ese catálogo, la pantalla del administrador y el servidor MCP están en el repositorio del sistema, no aquí.

## Mapa de carpetas

| Carpeta | Qué hay | ¿Se edita? |
|---|---|---|
| `etapa-0-1-una-persona/` | `etapa-0/` (encargo, respuesta, sesión y `app/`, la aplicación original), `etapa-1/` y `etapa-1b/` (consultas a un catálogo). | **No.** Es registro. |
| `etapa-2-companeros/` | `RESUMEN.md`, `comprobaciones/acceso.mjs` y `registro/ronda-*/` (petición, respuesta, eventos, bitácora y `fotos.bundle` de cada ronda). | `acceso.mjs` es un instrumento: ver las reglas. El registro **no**. |
| `etapa-3-empresa/` | `PROTOCOLO.md`, `RESUMEN.md`, `comprobaciones/` (`contrato.mjs`, `adaptadores/`, `inventario.md`, `norma.md`, `resultados/`), `entorno/` (Docker), `peticiones/` y `registro/` (`partida/`, `ronda-a/`, `ronda-b/`, `ronda-c/`). | No, salvo para añadir rondas nuevas. El protocolo solo cambia apuntando el cambio al final con fecha. |
| `etapa-5-equipo/` | `LEEME.md` (qué referencias apuntan fuera de la carpeta), `PROTOCOLO.md`, `RESUMEN.md`, `peticiones/` (los mensajes de las personas simuladas), `registro/` (`elena/`, `jorge/`, `admin/`: petición, respuesta, eventos, bitácora y, en los programadores, `fotos.bundle`) y `capturas/`. | **No.** Es registro. |
| `herramientas/turno-codex.mjs` | Lanza un turno del agente Codex y lo registra. | Con cuidado: las rondas ya hechas se hicieron con esta versión. |

## Qué no se toca

- **Los registros** (`*-eventos.jsonl`, `*-peticion.md`, `*-respuesta.md`, `sesion.jsonl`, `bitacora.jsonl`, `*.log`) y los `fotos.bundle`: son la evidencia de lo que pasó. No los corrijas, no los reordenes, no «arregles» una respuesta del agente aunque tenga errores.
- **Los instrumentos de medida** (`acceso.mjs`, `contrato.mjs`, `norma.md`, `inventario.md`) se escribieron antes de ver los resultados. Si hay que cambiar uno, se explica el motivo y se repiten las comprobaciones afectadas; no se cambia en silencio para que una ronda salga mejor. Los identificadores de las comprobaciones (F01…, I2…) **no se reordenan ni se borran**; las nuevas van al final.
- **`etapa-3-empresa/comprobaciones/resultados/`** y **`registro/`**: son la referencia de la aplicación vieja, los datos de partida y lo que midió cada ronda.
- Las contraseñas y claves que ves son ficticias y de pruebas; no las sustituyas por otras ni las trates como secretos reales, pero tampoco pongas en este repositorio ninguna credencial real.

## Órdenes que puedes ejecutar (Node 22.13 o posterior, y git)

Sacar la aplicación de una ronda y pasarle las comprobaciones desde fuera:

```bash
git clone etapa-2-companeros/registro/ronda-d/fotos.bundle /tmp/ronda-d
git -C /tmp/ronda-d log --oneline
node etapa-2-companeros/comprobaciones/acceso.mjs --ronda d --app /tmp/ronda-d --salida /tmp/d.json
```

Resultado esperado: `Ronda D: 45 bien · 0 mal · 9 datos`. Las rondas son `a`, `b`, `c`, `c2`, `d` y `d2`, cada una con su `fotos.bundle`. `d-t1` y `d2-t1` no tienen bundle: usan el de `d` o `d2` con otra expectativa (el estado tras el primer turno). `/tmp` es un ejemplo: las comprobaciones copian la aplicación a la carpeta temporal del sistema (`TMPDIR`) y no la borran al acabar.

El contrato de la etapa 3 contra la aplicación vieja (la de la ronda D de la etapa 2):

```bash
node etapa-3-empresa/comprobaciones/contrato.mjs --adaptador vieja --app /tmp/ronda-d --salida /tmp/vieja.json --texto /tmp/vieja.txt
```

Resultado esperado: `75 comprobaciones · 74 bien · 0 mal · 1 no aplica`. Ambas copian la aplicación a una carpeta temporal y arrancan un servidor en un puerto libre; no modifican `/tmp/ronda-d`.

La aplicación de la etapa 0: dentro de `etapa-0-1-una-persona/etapa-0/app/`, `npm run check` (sintaxis) y `npm run dev` (http://localhost:3000).

## Órdenes que NO debes ejecutar sin permiso

- `herramientas/turno-codex.mjs`: lanza el agente Codex de verdad, con red y escribiendo ficheros, y consume cuota. Solo si la persona lo pide.
- `etapa-3-empresa/entorno/arrancar.sh` y `parar.sh`: arrancan y paran contenedores Docker (PostgreSQL y un proveedor de identidad en los puertos 55432 y 8081). Pregunta antes: puede haber otro servicio usando esos puertos.

## Reglas de trabajo

- **Lee antes de afirmar.** Las cifras de cada ronda están en `etapa-2-companeros/RESUMEN.md` y en las bitácoras; cítalas desde ahí, no de memoria.
- **Di lo que no se demostró.** Cada protocolo tiene un apartado de límites (pocas ejecuciones, un modelo, personas simuladas, pantalla sin comprobar). Repítelos si resumes los resultados.
- **No mezcles etapas ni atribuyas un resultado a una sola causa sin comprobarlo.** Las rondas pueden diferir en más de una cosa (en la etapa 3, por ejemplo, A, B y C no difieren solo en el método). Antes de comparar, lee el protocolo y el resumen, di en qué se diferencian y conserva los límites de las conclusiones.
- **Algunos textos citan carpetas de otro repositorio** (`admin/`, `mcp/`, `dist/`, el catálogo del equipo): son del repositorio del sistema de conocimiento agéntico (`conocimiento-agentico`), que no está aquí. No las busques en este.
- **Los resultados de la etapa 3 están en `etapa-3-empresa/RESUMEN.md` y en `comprobaciones/resultados/`.** Cita esas cifras; no las recalcules a mano ni las redondees a tu favor. Una sola ronda por condición: no las presentes como prueba estadística.
- Escribe en castellano llano, sin jerga sin explicar.
