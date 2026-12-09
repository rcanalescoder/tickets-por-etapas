# Tickets por etapas

> **Qué es: un estudio experimental, no una aplicación para producción.** Los registros y la aplicación sirven para ver cómo trabaja un agente y como base para tus propios ejercicios o tu propio sistema. Si buscas una propuesta comercial a partir de este trabajo, [escríbenos](https://hardment.com/#contacto).

> **Aviso legal: léelo antes de usar este repositorio.** Es material gratuito, educativo y experimental, sin garantía. Lo usas bajo tu responsabilidad y respondes de lo que tu agente de IA haga con él. Revisa cada pieza antes de usarla, sobre todo los hooks y las skills, que pueden hacer que tu agente ejecute órdenes en tu ordenador, y haz copias de seguridad. Clonar, descargar o usar este material supone aceptar el [aviso legal completo](AVISO-LEGAL.md) ([in English](LEGAL-NOTICE.md)). Si no estás de acuerdo, no lo uses.

Una aplicación pequeña (guardar tickets de gastos) que **crece por etapas**, y los ejercicios reales en los que un agente de IA la construye y la rehace. Cada etapa guarda lo que se pidió, lo que respondió el agente, cómo se midió y el resultado, para que puedas leerlo o repetirlo.

Es el material de un ejemplo, no un producto. La aplicación es un pretexto: lo que se estudia es **cómo trabaja un agente** cuando le dan un encargo sin especificar, cuando consulta un catálogo de conocimiento y cuando llega una empresa con sus normas.

Es el caso con el que se cuenta el sistema **Conocimiento agéntico de hardMent** (https://github.com/rcanalescoder/conocimiento-agentico): un catálogo que todos los agentes consultan igual, con las normas de la empresa escritas como decisiones de arquitectura (ADR) con candado, que no cambian sin la aprobación de las personas autorizadas, y un ciclo para que lo aprendido en un proyecto vuelva al equipo con aprobación de una persona. Contado de principio a fin, con imágenes: https://hardment.com/proyectos/sdd-tickets-por-etapas.html.

## La historia

| Etapa | Quién la usa | Qué cambia | Carpeta |
|---|---|---|---|
| 0 y 1 | Una persona | El agente construye la aplicación a partir de un encargo de una frase (etapa 0). Después se le pide que, con un catálogo de conocimiento delante, diga qué le falta (etapa 1). | `etapa-0-1-una-persona/` |
| 2 | Los compañeros de oficina | La aplicación pasa a tener cuentas: cada uno ve solo sus tickets y una persona los ve todos. Seis rondas, con y sin catálogo, con y sin una pieza propia. | `etapa-2-companeros/` |
| 3 | Toda la empresa | La empresa adopta la aplicación e impone su norma (Java con Spring Boot, PostgreSQL, entrada con la cuenta corporativa, código por capas). Hay que rehacerla sin que nadie pierda funciones ni tickets guardados. | `etapa-3-empresa/` |
| 5 | Dos programadores | Elena y Jorge mantienen la aplicación ya rehecha, cada uno con su agente y conectados al catálogo del equipo. A Elena se le quedan cortas unas instrucciones reutilizables para el agente (una *skill*): las adapta y, con su sí, su agente las manda al equipo; el administrador la ve al lado de la original, su agente la consolida y una persona la aprueba. Jorge choca con una norma de la empresa y su agente escribe una excepción con fecha de caducidad. Enseña el recorrido completo y los problemas que salieron; no mide si las instrucciones nuevas mejoran los resultados. | `etapa-5-equipo/` |

Los ejercicios los hace el agente **Codex** (`codex exec`); la herramienta que lanza cada turno y deja el registro es `herramientas/turno-codex.mjs`.

Lo que aprendieron las etapas 2 y 3 entró en el catálogo del equipo como piezas aprobadas: la petición de casos de abuso (`EQ-P-001`), las cuatro normas de la empresa como ADR con candado y la petición para rehacer una aplicación sin perder lo que hace (`EQ-P-002`). Después, dos programadores, cada uno con su agente, mantienen la aplicación ya rehecha; de ahí salen la skill del equipo `EQ-S-incorporar-cambio` y una excepción a un ADR de empresa (ediciones 0.5.0 a 0.7.0 del catálogo del equipo). Es la etapa 5. La etapa 4 (quién aprueba) está por hacer.

## Cómo está ordenado

```
etapa-0-1-una-persona/
  LEEME.md          qué es cada sesión
  etapa-0/          el encargo «a pelo»: peticion.txt, respuesta.md, sesion.jsonl y app/ (la aplicación)
  etapa-1/          primera pasada con un catálogo de conocimiento (29 consultas de solo lectura)
  etapa-1b/         la misma pregunta con la instrucción mejorada
etapa-2-companeros/
  RESUMEN.md        el ejercicio entero: encargo, rondas, tablas, lo que salió y los errores de quien lo hizo
  comprobaciones/   acceso.mjs: prueba la aplicación desde fuera, por HTTP, con tres personas simuladas
  registro/         una carpeta por ronda (a, b, c, c2, d, d2) y comprobaciones/ con el resultado de cada una
etapa-3-empresa/
  PROTOCOLO.md      qué se quiere saber, las condiciones (A y B; la ronda C se añadió después, apuntada al final), cómo se mide y qué no se puede demostrar
  comprobaciones/   contrato.mjs (qué hace la aplicación), inventario.md, norma.md y resultados/ de la aplicación vieja
  entorno/          la base de datos y el proveedor de identidad que «da la empresa» (Docker)
  peticiones/       el mensaje exacto de cada condición
  registro/         partida/ (los datos de partida) y, cuando se ejecutan, una carpeta por ronda
etapa-5-equipo/
  LEEME.md          por dónde empezar y qué referencias apuntan fuera de la carpeta
  PROTOCOLO.md      qué se quería enseñar, quién es quién (las personas y la aprobación son simuladas) y lo que cambió por el camino
  RESUMEN.md        qué pasó, paso a paso, con dónde se ve cada cosa y lo que no salió bien
  peticiones/       los mensajes de Elena (e-*), Jorge (j-*) y el administrador (a-*), escritos antes de ver la respuesta
  registro/         elena/, jorge/ y admin/: un turno por petición, con su bitácora y, en los programadores, fotos.bundle
  capturas/         la pantalla del administrador en cada paso y las novedades que ve Jorge al empezar
herramientas/
  turno-codex.mjs   lanza un turno de Codex y lo registra
```

En cada ronda del registro encontrarás: la petición (`*-peticion.md`), la respuesta (`*-respuesta.md`), todos los eventos en bruto (`*-eventos.jsonl`), una fila de bitácora por turno (tiempo, tokens, herramientas, órdenes fallidas) y `fotos.bundle`: la carpeta de trabajo del agente guardada como repositorio git (antes de empezar y después de cada turno). Así puedes ver la aplicación tal como quedó en cada ronda.

**La etapa 3 está completa**: tres rondas medidas con instrumentos escritos antes de verlas.

- **A, sin método.**
- **B, con el método escrito en el mensaje.**
- **C, con el mismo mensaje que A**, pero con el método ya convertido en pieza del catálogo (`EQ-P-002`).

Las tres conservan los 14 tickets. B y C aprueban más comprobaciones del contrato que A: 58 frente a 51. C dio 58 en 19 de 20 pasadas y 57 en una, porque no fija el orden del listado. Las rondas no difieren en una sola cosa, y el resumen explica qué se puede concluir y qué no. En la norma, A y C cumplen los 21 puntos y B, 20. En la ronda C, el agente encontró la pieza por su cuenta y siguió sus cinco pasos. El resultado está en `etapa-3-empresa/RESUMEN.md`.

## Qué puedes hacer en cinco minutos

**Leer.** Empieza por `etapa-2-companeros/RESUMEN.md`: es el ejercicio mejor contado, con tablas y una lista de errores de quien lo hizo. Para la etapa 3, `etapa-3-empresa/RESUMEN.md` y, si quieres ver cómo se diseñó antes de ejecutarla, `etapa-3-empresa/PROTOCOLO.md`. Para la etapa 5, `etapa-5-equipo/RESUMEN.md` y las capturas de `etapa-5-equipo/capturas/`.

**Ver la aplicación de una ronda y pasarle las comprobaciones.** Necesitas Node 22.13 o posterior y git. Saca la aplicación de la ronda D de la etapa 2 y compruébala desde fuera:

```bash
git clone etapa-2-companeros/registro/ronda-d/fotos.bundle /tmp/ronda-d
git -C /tmp/ronda-d log --oneline
node etapa-2-companeros/comprobaciones/acceso.mjs --ronda d --app /tmp/ronda-d --salida /tmp/d.json
```

La última línea debe decir `Ronda D: 45 bien · 0 mal · 9 datos`. La comprobación copia la aplicación a una carpeta temporal del sistema (la que diga `TMPDIR`; defínela si no quieres que use `/tmp`), la arranca en un puerto libre y no toca tu copia. Esa copia temporal no se borra al acabar: bórrala tú. Las rondas que entiende `--ronda` son `a`, `b`, `c`, `c2`, `d` y `d2`, cada una con su `fotos.bundle`. Hay además `d-t1` y `d2-t1`, que no tienen bundle propio: usan el de `d` o `d2` y cambian lo que se espera, para medir el estado tras el primer turno, cuando el agente aún no tenía respuesta a sus preguntas.

En las órdenes de este apartado, `/tmp` es solo un ejemplo: pon la carpeta que quieras, la misma en todas.

**Probar el contrato de la etapa 3 contra la aplicación vieja.** Con la misma aplicación como punto de partida:

```bash
node etapa-3-empresa/comprobaciones/contrato.mjs --adaptador vieja --app /tmp/ronda-d --salida /tmp/vieja.json --texto /tmp/vieja.txt
```

Debe terminar con `75 comprobaciones · 74 bien · 0 mal · 1 no aplica`. Para una aplicación nueva se usa la misma orden con otro adaptador: `adaptadores/ronda-a.mjs`, `ronda-b.mjs` o `ronda-c.mjs`. Esas aplicaciones necesitan además el entorno de la etapa 3 en marcha y una base vacía (`--base`). El funcionamiento está explicado en `etapa-3-empresa/comprobaciones/LEEME.md`.

**Ejecutar la etapa 0 a mano.** La aplicación que construyó el agente está en `etapa-0-1-una-persona/etapa-0/app/`. Dentro de esa carpeta: `npm run dev` y abre http://localhost:3000.

## Qué necesitas para repetir las rondas

- El agente Codex instalado y con la sesión iniciada. El lanzador es `herramientas/turno-codex.mjs`; su cabecera explica todas las opciones (`--ejercicio`, `--registro`, `--quien`, `--peticion`, `--mcp`, `--catalogo`, `--casa`…).
- Para las rondas con catálogo, el servidor MCP del repositorio `conocimiento-agentico` (el catálogo, el generador y el servidor MCP que el agente consulta; en las etapas 0 a 3 el agente solo lo consultó; en la etapa 5, el agente de Elena también mandó una propuesta al buzón del equipo con `propose`). Este ejemplo no lo trae: las rutas a `admin/`, `mcp/` o `dist/` que verás en algunos textos son de ese repositorio.
- Para el entorno de la etapa 3, Docker (`etapa-3-empresa/entorno/`, explicado en su `LEEME.md`), y Java y Maven para construir lo que haga el agente.

Sin el servidor MCP del catálogo puedes leer todo, clonar las aplicaciones y pasarles las comprobaciones, pero no repetir una ronda con catálogo en las mismas condiciones.

## Qué NO demuestra

Está escrito en cada protocolo; lo esencial:

- Son pocas ejecuciones por condición (una o dos), con un solo modelo y una aplicación pequeña. Sirve para ver diferencias, no para afirmar que siempre ocurren.
- Las personas que usan la aplicación en las comprobaciones, y la que contesta al agente cuando pregunta, son **simuladas**.
- La pantalla en el navegador no se comprueba: se prueba el servidor por HTTP.
- Los resultados son de un día concreto (diciembre de 2026) y de las versiones de los programas de ese día.

## Cosas que se cambiaron al publicar

Los registros son los originales, con tres retoques: en los textos, las rutas del ordenador de quien los grabó (carpetas personales y temporales) se sustituyeron por rutas genéricas (`/trabajo/…`, `/tmp/…`, `usuario`); las rutas de carpetas de los textos explicativos se actualizaron a la estructura de este repositorio; y se quitó lo que imprimieron unas pocas órdenes que retrataban el ordenador (procesos, puertos, aplicaciones instaladas, otras carpetas de proyectos). Donde se quitó algo, el propio evento lo dice. En las etapas 0 a 3, los ficheros `fotos.bundle` y las bases de datos no se tocaron: dentro de ellos, y en algún evento en bruto, quedan rutas de la carpeta temporal de la máquina que el agente escribió mientras trabajaba. No llevan datos personales. En la etapa 5, los `fotos.bundle` sí se rehicieron con las mismas sustituciones, porque dentro había una ruta con el nombre de usuario del ordenador; por eso sus commits tienen otros identificadores, y la bitácora ya apunta a los nuevos. Las capturas de la pantalla del administrador enseñan las rutas del repositorio donde se trabajó; en este repositorio, esa carpeta es `etapa-5-equipo/`. Qué referencias de la etapa 5 apuntan fuera de su carpeta está explicado en `etapa-5-equipo/LEEME.md`.

Las contraseñas que aparecen (por ejemplo `prueba-Ana-2026-xyz!` o las del entorno de la etapa 3) son **ficticias**: valen solo para las aplicaciones y entornos de prueba de estos ejercicios.

## De dónde sale

El ejemplo acompaña al libro **«Desarrollo agéntico de software basado en especificaciones»**, de Roberto Canales Mora, y al catálogo de conocimiento que sale de él.

- Página del libro: https://hardment.com/sdd.html
- Leanpub (PDF): https://leanpub.com/desarrollo-agentico-de-software-basado-en-especificaciones
- Amazon, tapa blanda: https://www.amazon.es/dp/B0HSTFV5LC
- Amazon, Kindle: https://www.amazon.es/dp/B0HP67JBVX

El catálogo está publicado en https://hardment.com/conocimiento-agentico/?lang=es y https://hardment.com/catalogosdd/?lang=es, y su código en https://github.com/rcanalescoder/conocimiento-agentico. El ejemplo, contado en la web: https://hardment.com/proyectos/sdd-tickets-por-etapas.html.

## Aviso legal

El material se usa bajo el aviso legal de [`AVISO-LEGAL.md`](AVISO-LEGAL.md) (en inglés, [`LEGAL-NOTICE.md`](LEGAL-NOTICE.md)); su resumen está al principio de este documento. La licencia MIT incluye además su propia exclusión de garantías y de responsabilidad; el texto completo está en [`LICENCIA.md`](LICENCIA.md) y en [`LICENSE`](LICENSE).

## Licencia

MIT. El texto está en [`LICENCIA.md`](LICENCIA.md), en castellano, y en [`LICENSE`](LICENSE), el original en inglés. Puedes usar, copiar, cambiar y distribuir todo, también en proyectos de tu empresa, siempre que conserves el aviso de copyright y el de la licencia.
