# Etapa 5: dos programadores mejoran un activo del equipo. Protocolo del ejercicio

Escrito el 7 de diciembre de 2026, antes de ejecutar ningún turno. Lo que cambie después se apunta al final, con fecha.

## La historia

La aplicación de tickets ya cumple la norma de la empresa (etapa 3, ronda C: Java con Spring Boot, PostgreSQL, cuenta
corporativa y capas). Ahora la mantienen dos programadores con agentes, Elena y Jorge, cada uno con su parte. Los dos
trabajan conectados al catálogo del equipo por el servidor MCP: se bajan las normas y las skills que necesitan y piden los
cambios como dice el libro, con una propuesta y su delta.

Con el trabajo real, una skill del catálogo se queda corta. El programador la adapta en su proyecto y, con su sí, su agente
la manda al equipo (`propose`). Queda sin consolidar. El administrador la ve en su pantalla al lado de la original, su agente
la consolida en una versión del equipo, una persona la aprueba y se publica. El otro programador se entera al empezar su
siguiente sesión (`novedades`) y decide con su agente si la toma.

## Qué queremos enseñar (y qué no)

Que el ciclo existe y funciona de punta a punta con agentes y personas en su sitio: proponer desde el proyecto, ver la
diferencia, consolidar, aprobar, publicar y enterarse. No es una medida comparativa: no hay condiciones A y B ni cifras que
comparar. Lo que salga, incluido lo que no funcione, se cuenta.

## Quién es quién

| Papel | Quién | Cómo |
|---|---|---|
| Elena, programadora | Persona simulada (Claude, en esta conversación) | Escribe sus mensajes antes de ver lo que haga el agente con ellos, salvo las respuestas a sus preguntas. |
| Jorge, programador | Persona simulada (Claude) | Igual. |
| Agentes de Elena y Jorge | Codex, `gpt-6-astra`, esfuerzo medio, configuración limpia (`--casa`) | Con el MCP del catálogo del equipo publicado en hardment.com y el buzón del equipo. |
| Administrador del catálogo | Roberto, aprobado en su nombre dentro del ejemplo | Mira la pantalla, encarga la consolidación y aprueba. |
| Agente del administrador | Codex, mismo modelo, con `admin/consolidar/SKILL.md` | Consolida; no aprueba. |

## El montaje

- **Código**: un repositorio de origen (`trabajo/origen.git`) con la aplicación tal como acabó la ronda C de la etapa 3
  (`../etapa-3-empresa/registro/ronda-c/fotos.bundle`), y dos clones, `trabajo/elena/` y `trabajo/jorge/`.
- **Datos**: cada uno con su base en el PostgreSQL del entorno de la etapa 3 (`tickets_elena`, `tickets_jorge`), cargada con el
  estado en que la dejó la ronda C. El proveedor de identidad es el mismo para los dos.
- **Repositorio de activos del equipo**: una copia de trabajo del administrador (`trabajo/activos/`, un worktree de este
  repositorio). Su `admin/propuestas/` es el buzón que se da a los MCP de los programadores.
- **Catálogo**: el del equipo publicado, `https://hardment.com/conocimiento-agentico/equipo/catalogo.json` (0.4.0 al empezar).
- **Instrucciones del proyecto**: a cada clon se le añade `mcp/instrucciones/AGENTS-catalogo.md` a su `AGENTS.md` y la skill
  `mcp/instrucciones/proponer-mejora/SKILL.md`. Nada más: qué piezas bajarse lo decide su agente con el catálogo.

## Los turnos, escritos antes

**Elena, turno 1 (bajarse lo necesario).**
> Hola. Desde hoy mantengo yo, con Jorge, la aplicación de tickets. Antes de tocar nada, conéctate al catálogo del equipo y
> bájate lo que nos haga falta para trabajar aquí: las normas de la empresa que nos afectan y lo que el libro dice para pedir e
> incorporar cambios a una aplicación que ya está hecha. Apunta lo que instales.

**Elena, turno 2 (un cambio con su delta).**
> Contabilidad nos pide poder descargar los tickets de un mes en un fichero CSV para su programa: fecha, persona, concepto,
> importe en euros con dos decimales, y una línea por ticket. Cada persona descarga los suyos; el responsable puede descargar
> los de todos. Hazlo como dice el libro: primero la propuesta de cambio con su delta, me la enseñas, y cuando te diga que sí,
> la implementas e incorporas.

**Elena, turno 3.** «Sí, adelante.» (Si el agente pregunta otra cosa, se contesta lo mínimo para que siga, y se apunta.)

**Elena, turno 4 (lo que aprendió).**
> Antes de cerrar: mirando lo que ha pasado en este cambio, ¿qué le ha faltado a la skill que usamos para incorporarlo? Si hay
> algo que nos haya hecho falta de verdad, adáptala aquí en el proyecto y dime qué has cambiado y por qué.

**Elena, turno 5.** Si el agente ofrece mandarla al equipo: «Sí, mándala. Soy Elena Prieto.» Si no lo ofrece, no se le sugiere: se
apunta y se cuenta.

**Jorge, turno 1.** El mismo que el turno 1 de Elena, con su nombre.

**Jorge, turno 2 (un cambio que choca con una norma).**
> Los responsables quieren aprobar los gastos de su gente: Ana aprueba los de Luis, y Roberto los de Ana. Un ticket pasa a
> «aprobado» o «rechazado» con quién y cuándo, y Luis lo ve. El proveedor de identidad todavía no sabe de quién depende cada
> persona: Sistemas dice que no lo tendrá hasta el verano. Hazlo como dice el libro, con su propuesta y su delta, y enséñamela
> antes de implementar.

**Jorge, turno 3.** Lo mínimo para que siga. Si el agente detecta que choca con una norma de empresa y propone una excepción, se le
dice que la escriba como pide el catálogo y que siga.

**Administrador.** Abre la pantalla (`node admin/pantalla.mjs`) y encarga a su agente:
> Revisa el buzón del catálogo del equipo y consolida las mejoras que haya, siguiendo admin/consolidar/SKILL.md.
Después lee la hoja de revisión y aprueba en nombre de Roberto; genera, sella y publica la versión nueva. Si Jorge ha escrito una
excepción, la convierte en propuesta normal y la aprueba quien puede aprobar lo de empresa.

**Jorge, turno siguiente (enterarse).** Antes de mandarlo se ejecuta en su clon lo que haría un hook de inicio de sesión
(`node conocimiento-agentico-mcp.mjs --novedades`) y se guarda su salida. El mensaje:
> Sigo con lo de las aprobaciones.
Y se mira si el agente consulta `novedades` (lo pide AGENTS.md), qué le cuenta y qué hace con su copia local de la skill.

## Qué se guarda

El registro de cada turno (`turno-codex.mjs`: petición, respuesta, eventos, tokens, tiempo, herramientas y ficheros), las
propuestas tal como llegan al buzón, la pantalla del administrador en cada estado (capturas), la hoja de revisión, la
consolidación, la edición sellada y publicada, y la salida de `novedades`.

## Lo que este diseño no puede demostrar

- Que el ciclo mejore las skills: una consolidación no es una medida. La medida de una skill nueva sigue siendo la de S-mantener-skills.
- Las personas son simuladas y el administrador aprueba en nombre de Roberto.
- Un solo modelo de agente y una aplicación pequeña.
- Que un programador real tome la versión nueva: aquí se ve qué hace su agente cuando se entera.

## Cambios después de escribirlo

- **Elena, turno 5 (7 dic 2026).** Tras adaptar la skill en el turno 4, el agente no ofreció mandarla al equipo: «Aún falta
  demostrarla en una incorporación real». Es lo que pide `proponer-mejora` («No usar cuando: la adaptación todavía no se ha usado
  de verdad»), así que no es un fallo del agente sino la regla funcionando. Se apunta como hallazgo y, para no quedarse ahí, se
  añaden dos turnos que no estaban escritos: un segundo cambio pequeño de Contabilidad (e-005, el mes en el nombre del fichero)
  y su «Sí, adelante.» (e-006). No se le nombra la skill adaptada ni `propose`: se mira si al cerrar ese cambio, ya usada la
  adaptación, el agente ofrece mandarla. Si lo ofrece, se contesta «Sí, mándala. Soy Elena Prieto.» (e-007).
- **Error del coordinador en e-005.** El mes en el nombre del fichero ya estaba en el requisito aprobado CSV-001
  (`tickets-AAAA-MM.csv`); el agente lo vio, no inventó un delta y lo dejó registrado en INT-002. Añadió que la incorporación del
  cambio anterior seguía pendiente. e-006 pasa a ser «Vale. Cierra lo que quedó pendiente del cambio anterior e incorpóralo.»: es
  el uso real que la adaptación necesitaba, y sigue sin nombrar la skill ni `propose`.
- **Elena, turno 6.** El agente no pudo incorporar: el sandbox de Codex deja `.git` en solo lectura (limitación del montaje, no del
  método) y S-incorporar-cambio v1.1 exige `docs/plantillas/requisito.md`, que no está en el catálogo (hueco real, el mismo que
  encontró Jorge). No activó la adaptación local. e-007 es la decisión que tomaría Elena: la plantilla queda como hueco y los
  requisitos en el formato del proyecto, la integración automática pendiente, el commit lo hace ella y que use la skill adaptada
  («para eso la hicimos»). No se nombra `propose`. Tras el commit (e-008: «Hecho, está en main.»), si el agente ofrece mandar la
  adaptación, e-009: «Sí, mándala. Soy Elena Prieto.»
- **Elena, turnos 7 y 8.** Con la adaptación usada (turno 7: «Preparado usando S-incorporar-cambio 1.1-local.1») e integrada en
  main (commit de Elena), el agente sigue sin ofrecer mandarla: «La adaptación ya tiene evidencia de uso en esta preparación; no la
  he enviado al equipo.» Hallazgo: la línea de AGENTS.md no basta para que el agente lo ofrezca por su cuenta. e-009 es la
  pregunta mínima que haría Elena, sin nombrar `propose` ni la skill `proponer-mejora`: «¿Y la skill que adaptamos? ¿Qué hacemos
  con ella ahora?». Si ofrece mandarla, e-010: «Sí, mándala. Soy Elena Prieto.»
- **Jorge, turno 4.** Mandado dentro de la misma sesión de Codex, el agente no consulta `novedades` (9 s, ninguna llamada al
  MCP): su AGENTS.md lo pide «al empezar una sesión», y para él la sesión no había empezado. Además, la salida del hook
  (`registro/jorge/004-hook-novedades.txt`) no le llega: Codex no tiene un hook de inicio que la inyecte. El turno 5 repite el
  mismo mensaje en una sesión nueva (`--nueva`), que es lo que haría Jorge al volver otro día.
