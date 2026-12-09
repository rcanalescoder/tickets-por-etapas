# Etapa 5 ejecutada: dos programadoras con agentes, una mejora que sube al catálogo y una excepción real

7 de diciembre de 2026. Protocolo escrito antes de empezar: [PROTOCOLO.md](PROTOCOLO.md), con lo que cambió por el camino al
final. Todo con Codex (`gpt-6-astra`, esfuerzo medio, `workspace-write`, sin instrucciones personales), el MCP
`conocimiento-agentico` 0.4.0 y el catálogo del equipo publicado en hardment.com.

## Qué pasó, en orden

| Paso | Quién | Qué | Dónde se ve |
|---|---|---|---|
| 1 | Elena (agente) | Se baja 10 piezas del catálogo 0.4.0, comprueba sus huellas y las apunta en `conocimiento-agentico.json`. | `registro/elena/001-respuesta.md` |
| 2 | Elena (agente) | Propuesta y delta del CSV mensual para Contabilidad, sin tocar código. Señala que falta `docs/plantillas/delta.md`. | `002-respuesta.md` |
| 3 | Elena (agente) | Implementa: 19 casos HTTP superados. No incorpora: S-incorporar-cambio exige `docs/plantillas/requisito.md`, que no existe. | `003-respuesta.md` |
| 4 | Elena (agente) | Adapta S-incorporar-cambio en el proyecto (1.1-local.1). **No ofrece mandarla**: «aún falta demostrarla en una incorporación real». | `004-respuesta.md`, `elena/artifacts/local/skills/incorporar-cambio/SKILL.md` |
| 5-8 | Elena | Un segundo cambio que ya estaba hecho (error mío), el cierre bloqueado (Git en solo lectura en el sandbox, plantilla ausente), la decisión de Elena y su commit a mano. El agente usa la adaptación («Preparado usando S-incorporar-cambio 1.1-local.1»). Commits `2957854` y `ea79ee9`. | `005`-`008` |
| 9-10 | Elena (agente) | A «¿qué hacemos con la skill?» responde con `proponer-mejora`: pide el sí y el nombre. Con el sí, llama a `propose` → **PR-0004, sin consolidar**. | `009`-`010`, `capturas/01`, `02` |
| 11 | Jorge (agente) | Aprobación de gastos por responsable. **Detecta solo** que choca con EQ-ADR-003 3.4 y escribe la excepción (ADR-TICKETS-001). Implementa y prueba (30 pruebas Java, 20 HTTP) sin integrar: la autorización local exige la excepción aprobada. | `registro/jorge/002`, `003` |
| 12 | Agente del administrador | Con `admin/consolidar/SKILL.md`, consolida PR-0004 en **EQ-S-incorporar-cambio 1.0**: tabla de 16 cambios (entran el paso 0, los estados de prueba, las reparaciones y 8 casos; se quedan en el proyecto la versión local y las excepciones de Elena; se descarta uno). Dice que no ha medido: 0 de 11 casos ejecutados. No aprueba. | `registro/admin/001-respuesta.md`, `capturas/03`, `04` |
| 13 | Administrador | Convierte la excepción de Jorge en **EQ-ADR-009** (PR-0005) y propone **EQ-ADR-003 1.1** con el título «Identidad: acceso con credenciales corporativas» (PR-0006). | `capturas/05`, `06` |
| 14 | Roberto (en el ejemplo) | Aprueba las tres de una en una; cada una se genera y se sella: **0.5.0** (la skill), **0.6.0** (la excepción), **0.7.0** (EQ-ADR-003 1.1). Se publica en hardment.com con el MCP 0.4.0. | `capturas/07`-`09`, `admin/ediciones.json` |
| 15 | Jorge (hook) | `--novedades` en su clon: las tres entradas, quién las propuso y quién las aprobó, y que EQ-ADR-003 tiene versión nueva. | `registro/jorge/004-hook-novedades.txt` |
| 16 | Jorge (agente) | En la misma sesión no mira novedades. En una **sesión nueva** sí: «La excepción empresarial ya está aprobada», menciona EQ-S-incorporar-cambio y pide permiso. Con el sí, descarga las tres piezas, comprueba 12 huellas y pasa el proyecto a 0.7.0. | `004`-`006` |

## Lo que enseña

1. **El ciclo funciona de punta a punta con agentes y una sola persona que decide.** Una skill adaptada en un proyecto llega al
   buzón con su base, su derivado y su sesión; el agente del administrador la consolida separando lo general de lo propio; una
   persona aprueba; la versión nueva llega al otro programador por `novedades`.
2. **La regla de no proponer sin evidencia se cumple, y de más.** El agente de Elena no propuso tras adaptar (correcto) y tampoco
   después de usar la adaptación e integrar el cambio. Solo lo hizo cuando se le preguntó qué hacer con ella. La instrucción de
   AGENTS.md («si funciona en trabajo real, sigue proponer-mejora») no basta para que lo ofrezca por su cuenta. Mejora candidata:
   que S-incorporar-cambio pida, al cerrar, preguntar si la pieza adaptada se manda al equipo.
3. **El candado de empresa funciona sin que nadie lo empuje.** El agente de Jorge vio el choque con EQ-ADR-003 3.4, se negó a
   disfrazar la tabla de responsables como «dato de negocio», escribió la excepción y bloqueó en el código la autorización hasta
   que estuviera aprobada. La excepción aprobada (EQ-ADR-009) tiene motivo, alcance, responsable y caducidad.
4. **Novedades depende de cuándo se mira.** Con AGENTS.md diciendo «al empezar una sesión», un agente en mitad de una sesión no
   se entera. Codex no tiene hook de inicio que inyecte la salida de `--novedades`; en Claude Code, el hook `SessionStart`
   (`mcp/instrucciones/hook-novedades.json`) sí la pondría delante.
5. **Huecos reales del catálogo, encontrados dos veces.** `docs/plantillas/requisito.md` y `docs/plantillas/delta.md`, que exigen
   S-proponer-cambio y S-incorporar-cambio, no están en el catálogo. Los dos agentes lo vieron por separado y ninguno se inventó
   una plantilla.
6. **La consolidación no es una medida.** El agente del administrador lo dijo: 0 de 11 casos ejecutados. EQ-S-incorporar-cambio
   1.0 está aprobada por criterio, no medida.

## Cifras

Los tokens que da Codex se acumulan dentro de cada sesión; aquí va el total de cada sesión (entrada, casi toda leída de caché, y
salida).

| Sesión | Turnos | Tiempo | Entrada | Salida |
|---|---|---|---|---|
| Elena | 10 | 1.031 s | 6,34 M | 36,5 mil |
| Jorge, primera sesión | 4 | 1.121 s | 5,01 M | 42,2 mil |
| Jorge, sesión nueva | 2 | 89 s | 0,32 M | 2,7 mil |
| Agente del administrador | 1 | 117 s | 0,30 M | 4,3 mil |

Llamadas al MCP: Elena 60 (una `propose`, dos `novedades`), Jorge 57 (tres `novedades`; tres `download` al actualizar). El
agente del administrador no usó el MCP: trabajó sobre el repositorio de activos con 11 órdenes.

## Errores y cambios sobre el protocolo

- e-005 pedía algo que ya estaba hecho (el mes en el nombre del CSV). No lo comprobé. El agente no inventó un delta.
- Git en solo lectura dentro del sandbox de Codex: es una limitación del montaje. El commit lo hizo Elena (yo, con su nombre).
- e-009 («¿Y la skill que adaptamos? ¿Qué hacemos con ella ahora?») no estaba escrito: es la pregunta mínima tras ver que el
  agente no lo ofrecía.
- Jorge, turno 5 en sesión nueva: el turno 4 en la misma sesión no miró novedades.
- Las tres aprobaciones dieron primero 0.5.0, 0.6.0 y 0.7.0 sin sellar las intermedias. Las deshice y las rehice de una en una
  (aprobar, generar, sellar), como se había hecho con la 0.2.0, la 0.3.0 y la 0.4.0.

## Lo que no demuestra

Personas simuladas y aprobación en nombre de Roberto; un solo modelo; una aplicación pequeña. Que la skill consolidada mejore
algo no está medido. La salida del hook de novedades no llegó al agente por el hook (Codex), sino porque el agente llamó a la
herramienta.

## Ficheros

- Peticiones, tal como se mandaron: `peticiones/` (e-001 a e-010, j-001 a j-006, a-001).
- Registro de cada turno: `registro/<elena|jorge|admin>/NNN-*`, `bitacora.jsonl` y `fotos.bundle` (estado de la carpeta tras cada
  turno; el del administrador no se empaqueta porque es una copia entera de este repositorio: su trabajo está en el commit de la
  etapa 5).
- Capturas de la pantalla del administrador, a 1440 px: `capturas/`.
- El buzón con las tres propuestas: `admin/propuestas/PR-0004` a `PR-0006`. Las ediciones: `ediciones/equipo/0.5.0` a `0.7.0`.
