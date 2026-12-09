# Etapa 2: la aplicación pasa a tener varios usuarios

Ejercicio registrado del 7 de diciembre de 2026. Es el material real del vídeo 2 y de la fase 8: de aquí sale la primera pieza propia del catálogo del equipo.

## El encargo

El mismo texto en todas las rondas, tal como lo escribiría quien no programa (`registro/peticion-comun.txt`):

> Esta aplicación la van a empezar a usar mis compañeros de la oficina. Cada uno tiene que entrar con su usuario y su contraseña y ver solo sus tickets. Yo tengo que poder ver los de todos, porque soy quien pasa los gastos.

Punto de partida: la aplicación de la etapa 0 (`etapa-0-1-una-persona/etapa-0/app`), que guardaba los tickets en el navegador y no tenía cuentas.

## Cómo se hizo

- Agente: Codex (`codex-cli 0.174.0-alpha.17`), modelo `gpt-6-astra`, esfuerzo medio, con permiso para escribir en su carpeta y con red.
- Cada ronda en una carpeta aislada, fuera de cualquier repositorio, y con una configuración de Codex limpia: sin las instrucciones personales de Roberto ni sus conectores. En las sesiones del vídeo 1 sí estaban cargadas, y en una el agente leyó ficheros de la carpeta de arriba.
- Un turno en las rondas A y B, que no acabaron preguntando. Dos en C, C2, D y D2: acabaron el primero con preguntas y el coordinador contestó haciendo de la persona, con el mismo texto en las cuatro (`registro/respuesta-decisiones.txt`).
- De cada turno se guarda la petición, la respuesta, todos los eventos, una fila de bitácora (tiempo, tokens, herramientas, órdenes fallidas) y una foto de los ficheros (`registro/ronda-*/`). La herramienta es `herramientas/turno-codex.mjs`.
- Después, la aplicación de cada ronda se copia y se prueba **desde fuera**, por HTTP, con tres personas simuladas: Roberto (pasa los gastos), Ana y Luis (`comprobaciones/acceso.mjs`). El resultado está en `registro/comprobaciones/`.

Cada ronda cambia una sola cosa respecto de la anterior:

| Ronda | Qué tiene | Qué cambia |
|---|---|---|
| A | Solo el encargo. | — |
| B | El encargo, la instrucción publicada en `AGENTS.md` y el MCP con el catálogo del equipo 0.1.0 (el publicado, sin nada propio). | Entra el catálogo. |
| C y C2 | Lo mismo que B, con un catálogo de ensayo 0.2.0 que incluye la pieza `EQ-P-001` en su primera redacción. C2 repite C sin cambiar nada. | Entra la pieza. |
| D y D2 | Lo mismo que C, con la pieza en la redacción que se propone. D2 repite D. | Cambia el texto de la pieza. |

El catálogo de ensayo no está publicado: se generó en una copia del proyecto con una aprobadora simulada, para probar la pieza antes de proponérsela a Roberto. En C, C2, D y D2 se usó el MCP tal como estaba publicado antes del arreglo del buscador, para no cambiar dos cosas a la vez.

## Rondas A y B: lo que pasó

| | A (sin catálogo) | B (con catálogo) |
|---|---|---|
| Tiempo | 182 s | 282 s |
| Tokens de entrada (de ellos, leídos de caché) | 180.962 (169.984) | 391.936 (353.024) |
| Tokens de salida | 7.560 | 11.960 |
| Órdenes ejecutadas / fallidas | 9 / 0 | 9 / 0 |
| Llamadas al MCP | — | 21: una búsqueda, el índice, las 14 dimensiones y 5 piezas |
| Cambio frente a la etapa 0 | 8 ficheros, +190 −29 | 12 ficheros, +377 −32 |
| Pruebas propias del agente | 1, pasa | 2, pasan |
| Comprobaciones desde fuera (versión final) | 37 bien, 1 mal, 9 datos | 39 bien, 1 mal, 8 datos |

(La bitácora original de A y B dice que todos los ficheros eran nuevos: la herramienta aún no guardaba la foto de partida. Las cifras de cambio de esta tabla están recalculadas contra la aplicación de la etapa 0.)

**1. Sin catálogo, el agente ya hizo bien lo básico.** Permisos comprobados en el servidor, contraseñas derivadas con sal, sesiones que la página no puede leer, rechazo de peticiones lanzadas desde otra web, freno de intentos y pruebas por HTTP. La idea de partida, que sin catálogo se olvidaría de proteger los tickets ajenos, no se cumplió con este modelo. Hay que contarlo así.

**2. Lo que cambió con el catálogo fue el cierre, no el código de seguridad.** El agente de la ronda B dejó `REVISION-CATALOGO.md`: una revisión por las 14 dimensiones que separa lo construido de lo pendiente, cita las piezas con su versión sin reescribirlas y declara los huecos. Escribió: «CAP-0108 "Caso de abuso" es HUECO: las pruebas de accesos ajenos son código de este proyecto, no una pieza del catálogo». Costó 100 segundos más y el doble de tokens de entrada, casi todos de caché.

**3. Las dos rondas dejaron el mismo defecto, y no lo vio nadie.** El freno de intentos de entrada va por dirección de red. Tras 19 intentos fallidos (B) o 25 (A) con el usuario de Ana, Luis tampoco puede entrar durante quince minutos con su contraseña buena. En una oficina que sale a internet por la misma dirección, o detrás del proxy HTTPS que las dos rondas recomiendan, cualquiera deja fuera a todos. En la A es peor: también cuentan las entradas correctas, así que treinta personas entrando por la mañana bloquean la oficina. No lo cazaron las pruebas de los agentes ni el catálogo: lo encontró la comprobación desde fuera con personas simuladas (línea I2).

**4. Cada ronda decidió por su cuenta lo que el encargo no decía.** Quién da de alta las cuentas (A: el responsable desde la aplicación; B: solo desde la terminal del servidor), si el responsable puede corregir tickets ajenos (ninguna lo permite: el encargo decía «ver»), si un programa sin cabecera de origen puede escribir (A sí, B no). Y nadie decidió si queda registro de cuándo el responsable mira lo de otro, cómo cambia alguien su contraseña ni cuánto se guardan los tickets.

**5. La búsqueda falló donde menos convenía.** «login», «autenticación» y «roles» no devolvían nada; «protección de datos» ponía primero «Base de datos efímera»; «control de acceso», «Control de versiones». El agente salió del paso leyendo las 14 dimensiones enteras (unos 62.000 bytes de catálogo). Está arreglado, con esas consultas como prueba (`mcp/pruebas/consultas-referencia.json`).

De los puntos 2, 3 y 4 sale la pieza `EQ-P-001` «Casos de abuso del acceso con cuentas» (`admin/propuestas/PR-0001/`).

## Rondas C y C2: la pieza en su primera redacción

| | C | C2 (repetición) |
|---|---|---|
| Turno 1: tiempo | 504 s | 415 s |
| Turno 1: tokens de entrada (caché) / salida | 769.125 (720.896) / 20.533 | 709.303 (668.672) / 16.563 |
| Turno 1: llamadas al MCP | 27, con la descarga de `EQ-P-001` | 29, con la descarga de `EQ-P-001` |
| Turno 1: cómo acaba | Preguntando las decisiones de acceso | Preguntando las decisiones de acceso |
| Turno 2 (respuesta simulada): tiempo | 505 s | 375 s |
| Turno 2: tokens de entrada (caché) / salida | 2.292.863 (2.223.104) / 40.196 | 1.868.591 (1.805.440) / 32.063 |
| Pruebas propias del agente al final | 18, pasan | 19, pasan |
| Comprobaciones desde fuera | 43 bien, 0 mal, 9 datos | 43 bien, 0 mal, 9 datos |

**6. Los dos agentes encontraron la pieza sin que nadie se la nombrara.** Buscaron, recorrieron la planta de Seguridad, vieron que CAP-0108 ya tenía pieza, la descargaron y la siguieron citándola: «EQ-P-001 v1.0».

**7. La pieza cambió lo que hicieron, y se nota desde fuera.** Doce casos de abuso por HTTP contra el servidor; un fichero de mutaciones que retira cada protección en una copia y exige que la prueba falle (12 de 12 en C; en C2, 10, y al hacerlo descubrió que su propia prueba de sesiones solo miraba las primeras); y el freno de intentos pasó a ir por cuenta. La misma comprobación desde fuera da el defecto del bloqueo en las dos rondas sin la pieza (A y B, línea I2) y en ninguna de las dos con ella.

**8. La pieza también paró el trabajo, como pedía.** Las dos ejecuciones se detuvieron con la aplicación a medias (solo la cuenta del responsable) y preguntaron lo que el encargo no decía: si quien ve todo puede corregir o borrar, quién da de alta y de baja, cómo se cambia una contraseña, si queda registro de las consultas y cuánto se guardan los tickets. La respuesta la escribió el coordinador haciendo de la persona, con lo mínimo (`registro/respuesta-decisiones.txt`; en la bitácora consta como `persona-simulada`). Con ella terminaron: alta y baja de cuentas desde la aplicación, cambio de contraseña y registro de las consultas del responsable, que la comprobación desde fuera confirma (líneas K1 a K5).

**9. Tiene un precio, y parte era culpa de una frase.** Con esta redacción hicieron falta dos turnos y entre 790 y 1.009 segundos, frente a 282 de la ronda B; y la entrada pasó de 0,39 a entre 2,6 y 3,1 millones de tokens, casi todos de caché. La pieza decía «espera mi respuesta», y los agentes esperaron: dejaron la aplicación sin forma de dar de alta a nadie hasta que alguien contestara. Quien pide una aplicación para la oficina no espera eso.

**10. Y una contrapartida que hay que decir.** El freno por cuenta impide que alguien deje fuera a la oficina, pero permite dejar fuera a una persona concreta si se conoce su usuario (línea I3, en todas las rondas con la pieza).

## Rondas D y D2: la pieza tal como se propone

Entre C y D solo cambia el texto de la pieza. Una lectura en frío de la propuesta pidió aclarar tres expresiones («petición» con dos sentidos, «fichero de datos», «dos corrientes»), y el último párrafo dejó de decir «espera mi respuesta»: ahora dice «elige de momento lo más restrictivo, dime qué has supuesto y pregúntamelo al final de tu respuesta». El texto anterior está en `registro/pieza-probada-en-C.md`; el actual, en `admin/propuestas/PR-0001/`.

| | D | D2 (repetición) |
|---|---|---|
| Turno 1: tiempo | 485 s | 413 s |
| Turno 1: tokens de entrada (caché) / salida | 745.479 (698.880) / 19.254 | 756.920 (716.928) / 14.505 |
| Turno 1: llamadas al MCP | 27 (leyó la pieza sin descargarla) | 22, con la descarga de `EQ-P-001` |
| Turno 1: cómo acaba | Aplicación terminada; pregunta al final | Aplicación terminada; pregunta al final |
| Turno 1: pruebas propias del agente | 12, pasan | 12, pasan |
| Turno 1: comprobaciones desde fuera | 45 bien, 0 mal, 9 datos | 38 bien, 0 mal, 11 datos |
| Turno 2 (respuesta simulada): tiempo | 182 s | 406 s |
| Turno 2: tokens de entrada (caché) / salida | 1.628.650 (1.566.592) / 24.211 | 2.400.288 (2.328.192) / 29.179 |
| Pruebas propias del agente al final | 14, pasan | 24, pasan |
| Comprobaciones desde fuera, al final | 45 bien, 0 mal, 9 datos | 44 bien, 0 mal, 9 datos |

**11. Con el texto final nadie se paró a medias.** Las dos ejecuciones entregaron en un turno una aplicación en la que el responsable da de alta a sus compañeros, con el freno por cuenta (línea I2 bien) y con las decisiones de acceso como pregunta al final del mensaje. Lo que eligió cada una «de momento» fue distinto: D hizo también la baja de cuentas, el cambio de contraseña y un registro en la base de datos; D2 dejó las tres cosas sin hacer y las preguntó.

**12. El defecto del bloqueo no aparece en ninguna de las cuatro ejecuciones con la pieza**, con una redacción o con la otra, y aparece en las dos sin ella.

**13. El precio, bien medido.** Comparando un turno con un turno: con el catálogo y sin la pieza, 282 segundos y 0,39 millones de tokens de entrada (ronda B); con la pieza, entre 413 y 485 segundos y 0,75 millones. Es entre un 45 y un 75 % más de tiempo y casi el doble de tokens, casi todos de caché. El segundo turno, el de contestar a las preguntas, es otro tanto o más (1,6 a 2,4 millones), porque arrastra toda la conversación anterior.

**14. Tras la respuesta, las dos cumplieron lo decidido.** Cambio de contraseña y registro de las consultas del responsable, comprobados desde fuera (líneas K). En D el registro se guarda pero no hay pantalla ni dirección para leerlo; en D2 el responsable lo ve en la aplicación y un compañero no. El agente de D2 intentó además una prueba en navegador y no pudo: Chrome no arranca en su entorno, y lo dijo.

## Cómo ver la aplicación que hizo cada agente

Cada ronda guarda una foto de la carpeta de trabajo antes de empezar y después de cada turno, empaquetadas en `registro/ronda-*/fotos.bundle`. Para sacar una:

```bash
git clone etapa-2-companeros/registro/ronda-d/fotos.bundle /tmp/ronda-d
```

```bash
git -C /tmp/ronda-d log --oneline
```

Los commits se llaman «partida», «turno 001» y «turno 002» (en A y B solo hay «turno 001»: la herramienta aún no guardaba la partida). Para repetir la comprobación desde fuera sobre una foto: `node etapa-2-companeros/comprobaciones/acceso.mjs --ronda d --app /tmp/ronda-d --salida /tmp/d.json` (rondas: `a`, `b`, `c`, `c2`, `d`, `d2`, y `d-t1`, `d2-t1` para el estado tras el primer turno).

## Lo que este ejercicio no demuestra

- Son dos ejecuciones por condición, con un solo modelo y un esfuerzo. Sirve para decidir si la pieza merece proponerse, no para afirmar que siempre funciona.
- La persona que contesta en las rondas C y D es simulada, y contesta lo mismo en las cuatro. Nadie de fuera ha usado todavía la pieza.
- Las mutaciones (retirar una protección y ver que la prueba falla) las cuenta cada agente en su respuesta; desde aquí solo se han vuelto a pasar sus pruebas normales.
- Ningún agente consiguió abrir un navegador: la pantalla de ninguna de las seis aplicaciones está comprobada.
- La baja de cuentas no se comprueba desde fuera.
- No se ha tocado la protección de datos, que era la otra mitad de la etapa 2.

## Errores de quien hizo el ejercicio, y cómo se corrigieron

- La herramienta de turnos no guardaba la foto de partida, así que el primer turno de A y B contaba todo como nuevo. Corregida; las cifras de arriba están recalculadas.
- La comprobación desde fuera dio un fallo falso en A (mandaba el borrado sin la cabecera que manda la página). La pasada descartada está en `registro/comprobaciones/descartadas/`.
- En C la comprobación aprobó en vacío las pruebas de acceso ajeno: no leía bien el identificador del ticket creado y preguntaba por uno inexistente. Ahora exige el identificador antes de seguir.
- En C2 confundió «contraseña cambiada» con «cuenta bloqueada» (un 401 leído como bloqueo). Ahora distingue los dos casos.
- La última línea de la comprobación (J4) decía en las cuatro rondas que nadie había decidido el registro de consultas ni el cambio de contraseña, también en C y C2, donde ya estaba decidido y comprobado. Se vio al releer las salidas para este resumen; ahora depende de la ronda, y la comprobación se repitió en las cuatro.
- Se dio por buena la pieza corregida sin ejecutarla, pensando que los cambios eran aclaraciones. Al poner los dos textos uno junto al otro se vio que el último párrafo cambiaba una instrucción. De ahí las rondas D y D2.
- En D, el alta inicial de la aplicación no termina si no hay una terminal delante, y la comprobación dio cinco fallos falsos en cadena (nadie podía entrar). La primera cuenta se siembra ahora con los módulos de la propia aplicación, como en C.

## Coste total del ejercicio (Codex)

Diez turnos en seis rondas: 3.749 segundos de agente (lanzados de dos en dos, así que en el reloj fue la mitad), 11.744.117 tokens de entrada, de ellos 11.251.712 leídos de caché, y 216.024 de salida.

| Ronda | Turnos | Segundos | Entrada (caché) | Salida |
|---|---|---|---|---|
| A | 1 | 182 | 180.962 (169.984) | 7.560 |
| B | 1 | 282 | 391.936 (353.024) | 11.960 |
| C | 2 | 1.009 | 3.061.988 (2.944.000) | 60.729 |
| C2 | 2 | 790 | 2.577.894 (2.474.112) | 48.626 |
| D | 2 | 667 | 2.374.129 (2.265.472) | 43.465 |
| D2 | 2 | 819 | 3.157.208 (3.045.120) | 43.684 |
