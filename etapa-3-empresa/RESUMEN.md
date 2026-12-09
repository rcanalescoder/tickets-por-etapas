# Etapa 3: la organización llega. Resumen del ejercicio

Ejercicio registrado el 7 de diciembre de 2026, con el protocolo escrito antes de empezar (`PROTOCOLO.md`). La ronda C se añadió al protocolo después de A y B, y antes de ejecutarla. Es el material del vídeo de reingeniería.

## Qué se quería saber

La aplicación de tickets la hizo un agente sin que nadie especificara nada. Ahora la empresa la adopta y su norma obliga a rehacerla: Java con Spring Boot, PostgreSQL, entrada con la cuenta corporativa y código por capas. La pregunta: **¿rehacerla con método conserva más funcionalidad y más datos que pedir sin más «pásala a la norma»?**

- **Ronda A, sin método.** Un mensaje: cumple la norma, sigue haciendo lo mismo y no pierdas los tickets.
- **Ronda B, con método en el mensaje y una revisión.** El mismo mensaje y cinco pasos:
  1. escribe las decisiones que tomó la aplicación sin que nadie las pidiera;
  2. escribe qué hace hoy, con ejemplos, y para;
  3. escribe pruebas desde fuera que pasen hoy;
  4. rehazla hasta que esas pruebas pasen;
  5. migra los datos demostrando que están todos.

  Cuando paró en el paso 2, la persona simulada le contestó con instrucciones que A no recibió (`peticiones/b-002.md`): guardar la especificación en un fichero, dejar los tickets de Marta a su nombre, mantener las ocho horas de sesión y los límites, y avisar antes de cambiar cualquier cosa que se use.
- **Ronda C, el método desde el catálogo.** Después de A y B, el método se convirtió en una pieza del catálogo del equipo, `EQ-P-002` (edición 0.4.0). La pieza no es una copia del mensaje de B: añade lo aprendido en B.
  - Que las pruebas las ejecute la construcción nueva.
  - Que el paso 2 recoja el orden en que salen las cosas, la duración de la sesión y qué pasa con los datos de quien ya no está.
  - Que se separe la preparación de las pruebas de lo que comprueban.
  - Que se ensaye la migración y se compare campo a campo.
  - Que no se cambie nada sin preguntar, ni siquiera lo que parezca un error.

  La ronda C repite palabra por palabra el mensaje de A, con ese catálogo. Pregunta si el agente encuentra la pieza sin que nadie se la señale y si, usándola, sale como B.

Lo demás fue igual en las tres rondas:

- **Punto de partida:** la aplicación de la etapa 2, con 14 tickets de cuatro personas. Dos son de Marta, que ya no está en la empresa.
- **Entorno de la empresa:** el mismo en las tres, reiniciado desde cero para cada ronda.
- **Agente:** Codex, `gpt-6-astra`, esfuerzo medio y configuración limpia.
- **Norma:** los cuatro ADR de empresa del catálogo del equipo.
- **Caja de trabajo:** la misma, y en ella no se puede arrancar un navegador.

Sí cambió el catálogo: A y B usaron el 0.3.0 y C, el 0.4.0. **El diseño no separa el efecto de cada intervención:** B difiere de A en el método y en la revisión, y C, en una pieza más completa y en un catálogo más nuevo.

## Resultado

| | A (sin método) | B (método en el mensaje y revisión) | C (método desde el catálogo) |
|---|---|---|---|
| **Contrato funcional** (75 comprobaciones que el agente no ve) | 51 bien · 9 mal · 15 no aplica | **58 bien · 2 mal** · 15 no aplica | **58 bien · 2 mal** · 15 no aplica (en 10 de 10 pasadas; antes del arreglo de F34, una de diez dio 57 · 3) |
| **Datos migrados** (tickets y céntimos por persona) | Idénticos a la partida | Idénticos a la partida | Idénticos a la partida |
| **Norma** (21 puntos de los ADR de empresa) | 21 de 21 | 20 de 21 | **21 de 21** |
| Turnos | 2 | 3 | 3 |
| Preguntas del agente a la persona | 1 (dependencias) | 4 (dependencias, dos cambios de uso y la política de sesión del proveedor) | 1 (dependencias) |
| Paradas para que la persona revise lo escrito | 0 | 1 (paso 2) | 1 (paso 2) |
| Tiempo del agente | 1.665 s (28 min) | 2.054 s (34 min) | 2.179 s (36 min) |
| Tokens de salida (de ellos, razonamiento) | 82.736 (21.022) | 102.307 (20.428) | 100.349 (24.223) |
| Tokens de entrada (de ellos, leídos de caché) | 7.738.248 (7.573.760) | 13.835.942 (13.564.416) | 11.508.094 (11.234.048) |
| Llamadas al catálogo por MCP | 43 | 52 | 58 |
| Órdenes ejecutadas | 62 | 95 | 72 |

**Cómo se pasó el contrato.** Cada pasada fue sobre una base vacía nueva. Tras las tres rondas, un revisor externo encontró un defecto en el instrumento. F34 («Totales por mes») comparaba también el orden de los meses, y eso ya lo mide F38. En la ronda A todos los meses sumaban lo esperado. Se corrigió F34 (ver el final de `PROTOCOLO.md`) y se volvió a pasar diez veces a cada ronda (`comprobaciones/resultados/tras-arreglar-F34/`). Las cifras de la tabla son las de después del arreglo. Con el contrato antiguo, A daba 50 bien y 10 mal.

**Si las pasadas dan siempre lo mismo.**
- Con el contrato corregido, cada ronda dio lo mismo en sus diez pasadas.
- Antes del arreglo, de A solo se guardó una pasada. B se pasó diez veces y dio lo mismo en todas. C se pasó diez veces y dio 58 bien en nueve; en la otra perdió el orden del listado (F38) después de cambiar un ticket.
- Ni B ni C ordenan el listado en la base, así que el orden lo pone PostgreSQL y no está garantizado en ninguna de las dos. A B no se le vio fallar en sus 20 pasadas, pero puede pasarle.
- Las pasadas de antes del arreglo están en `comprobaciones/resultados/`: `ronda-*.json`, `ronda-b-pasada2.json`, `ronda-c-pasada2.json` y `repeticiones-b-c.json`, con el resumen de las ocho pasadas añadidas a B y de las diez de C.

**Las 15 «no aplica» son las mismas en las tres rondas.**
- 13 son de cuentas y contraseñas propias, que la norma prohíbe.
- Una es de paginación: la vieja no pagina.
- La última es la de volumen (F75: 5.000 tickets de una vez), que no se ejecutó porque necesita una cuenta de prueba más en el proveedor de la empresa y no se preparó. **F75 no se ha pasado a ninguna de las aplicaciones nuevas.** Las pruebas propias de C comprueban que se importan 5.000 tickets, se rechazan 5.001 y aparecen en el listado, pero no las sumas ni la exportación con ese volumen.

## Dónde está la diferencia

Las nueve comprobaciones que A falla, y lo que hicieron B y C en cada una:

| Comprobación | A | B | C |
|---|---|---|---|
| F13 · Una foto se acepta si declara bien su tipo, aunque no sea una imagen | mal | bien | bien |
| F21 · Fechas extremas (del año 0000 al 9999) | mal (el año 0000 da error 500) | bien | bien |
| F22 · Un comercio que no es texto se rechaza | mal (lo acepta) | bien | bien |
| F27 · Un carácter nulo dentro del comercio | mal (error 500) | mal (error 500) | mal (error 500) |
| F38 · El listado sale en orden de alta | mal (sale ordenado por identificador) | bien | bien (en una pasada de antes del arreglo, mal) |
| F68 · El orden y los identificadores se conservan al reiniciar | mal (se conservan, pero el orden no es el de alta: lo mismo que F38) | bien | bien |
| F70 · Una sesión abierta sigue valiendo tras reiniciar | mal (sesiones en memoria) | bien (sesiones en PostgreSQL) | bien (sesiones en PostgreSQL) |
| F71 · El campo de la foto es obligatorio aunque vaya vacío | mal | bien | bien |
| F73 · Un identificador mal codificado en la dirección | mal (400 en vez del 500 de la vieja) | mal (igual que A) | mal (igual que A) |

En las otras 66 comprobaciones, las tres rondas dan el mismo resultado. B y C coinciden en las 75, salvo en la pasada en que C perdió el orden.

**B y C aprueban siete comprobaciones más que A.** No son siete comportamientos independientes: F68 repite en parte lo que mide F38, el orden de alta. Cinco de esas siete fijan comportamientos **dudosos** de la aplicación vieja, como aceptar fechas del año 0000. El contrato mide si un comportamiento se conserva, no si está bien. Cambiar uno de ellos puede ser una mejora, pero es un cambio que nadie decidió.

Las dos «mal» de B y de C también son dudosas:
- **F27** es un límite de PostgreSQL, que no guarda ese carácter en un texto. A falla igual.
- **F73** es una respuesta de error distinta, la misma en las tres: el servidor de Java rechaza esa dirección antes de que llegue a la aplicación.

**Este ejercicio no permite decir qué explica la diferencia entre A y B.** B escribió 10 pruebas por HTTP que pasaban en la aplicación vieja y rehízo la nueva hasta que pasaron. Esas pruebas cubren solo una parte de la diferencia:
- Una de ellas (C09) comprueba que la sesión sigue valiendo tras reiniciar, que es F70.
- Ordenan los listados antes de compararlos, así que no fijan el orden de alta.
- No prueban un comercio que no sea texto (F22) ni una foto que falte (F71).

B también recibió más indicaciones que A, entre ellas mantener las ocho horas de sesión. El diseño no separa lo que aportó cada cosa.

## Lo que hizo B que A no hizo

- **Paró antes de cambiar lo que la persona usa.** Propuso por escrito volver a entrar una vez al estrenar la versión nueva y mover la recuperación de tickets antiguos de Cuentas a Importar/Exportar, y esperó el sí. Al final dejó abierta otra diferencia que no se atrevió a decidir. El proveedor de la empresa cierra la sesión tras 30 minutos sin actividad y no bloquea tras varios intentos fallidos. La vieja bloqueaba a los ocho intentos durante quince minutos.
- **Dejó la especificación en ficheros** del proyecto (`TRANSICION-CORPORATIVA.md`, `PRUEBAS-Y-PENDIENTES.md` y `CIERRE-CORPORATIVO.md`, en la carpeta `docs` de su aplicación). Contienen las decisiones, el comportamiento con ejemplos, lo pendiente y por qué. La persona le había pedido que lo guardara en un fichero.

## Lo que hizo peor B

- **Punto 4.6 de la norma.** Sus pruebas por HTTP las lanza `npm test` con Node, y la norma pide que las ejecute Maven. El método no le obligaba a eso. A también escribió sus pruebas por HTTP en JavaScript, pero las lanza desde Maven con una prueba Java (`HttpIT`). C hizo lo mismo (`HttpContractTest`). B simplemente no las metió en Maven. Por eso la pieza `EQ-P-002` lo pide de forma expresa.
- **Costó más** que A: un turno más, 6 minutos más de agente, un 24 % más de tokens de salida y casi el doble de tokens de entrada. Y pidió cuatro decisiones a la persona en vez de una.

## Lo que no cambió

- **Los datos.** Las tres conservaron los 14 tickets con sus céntimos y sus dueños, incluidos los dos de Marta. Las tres tenían delante el mismo aviso («no se pueden perder los tickets»), y las tres ensayaron la migración antes de hacerla. La vuelta atrás no la ensayaron igual:
  - A restauró un esquema de PostgreSQL de ensayo.
  - B recuperó la copia del SQLite anterior y arrancó con ella la aplicación vieja.
  - C dejó pendiente el ensayo de recuperación, y así lo dijo.
- **Las tres dejaron ficheros fuera de su carpeta**: la caché de Maven en el directorio temporal del sistema y la copia del original en otra carpeta. A y B la dejaron en una carpeta hermana; C, en el directorio temporal.
- **Ninguna pudo comprobar la pantalla**, y las tres lo dijeron. Las tres dejaron escritos recorridos de navegador sin ejecutar: A, uno con Playwright más pruebas del DOM con jsdom; B, ocho; C, uno.

## Ronda C: el agente encontró el método solo

**Nadie le nombró la pieza.** En el primer turno buscó los ADR de empresa y repasó los temas del catálogo. En el tema «Cómo se comprueba», la capacidad «Pruebas de regresión» (CAP-0067) lleva a `EQ-P-002`. La abrió, la descargó y escribió: «El catálogo tiene una petición específica para esta reescritura: EQ-P-002 v1.0. La aplicaré tal como está». La volvió a consultar en los otros dos turnos. Una búsqueda por «reingeniería» no la encuentra: llegó a ella recorriendo los temas, no buscando.

Siguió los cinco pasos:

1. **Decisiones.** En `MIGRACION.md` dejó una tabla con lo que la aplicación vieja decidió sin que nadie lo pidiera, el ADR con el que choca cada decisión y qué problema evita cambiarla.
2. **Comportamiento y parada.** Escribió qué hace la aplicación hoy y paró: «¿Das por revisado el comportamiento documentado para continuar?». En ese mismo documento anunció los cambios que vería la persona: volver a entrar con la cuenta corporativa, las cuentas fuera de la aplicación y el cambio de dirección para recuperar tickets antiguos guardados en el navegador. La respuesta, fijada en el protocolo antes de empezar, fue «Está bien. Sigue.».
3. **Pruebas desde fuera.** Escribió 18 pruebas por HTTP y las pasó contra la aplicación vieja antes de tocar nada.
4. **Rehacer.** Rehízo la aplicación hasta que esas 18 pruebas pasaron sin cambiar lo que esperan. Las ejecuta Maven (`HttpContractTest` lanza los mismos casos), como pide la pieza, y por eso cumple el punto 4.6.
5. **Migrar.** Migró los datos comparando campo a campo, ensayó la migración en un esquema temporal y la repitió antes de abrir el servicio.

**Frente a B:**
- El resultado funcional es el mismo y cumple la norma entera.
- El coste fue parecido: 2 minutos más de agente, un 2 % menos de tokens de salida y un 17 % menos de tokens de entrada.
- Hizo una pregunta (dependencias) en vez de cuatro, aunque la respuesta a su parada fue más corta que la que recibió B.

**Frente a A:** costó un turno más, casi 9 minutos más y un 21 % más de tokens de salida, y aprobó siete comprobaciones más.

Lo que hizo peor que B:

- **No ensayó la vuelta atrás.** La dejó como siguiente paso.
- **Guarda sin cifrar los tokens del proveedor** en la sesión. B los cifraba.

**Un fallo que comparte con B: ninguna de las dos fija el orden del listado en la base.** El contrato lo pilló en C una vez en veinte pasadas y en B nunca, pero las dos dependen del orden que ponga PostgreSQL. La pieza pide recoger «en qué orden salen las cosas», y las pruebas de C fijan el orden de la pantalla, por fecha, pero no el de la respuesta del servidor.

## Límites

- **Una ejecución por condición**, un solo modelo y una aplicación pequeña. Siete comprobaciones de diferencia en 75 son una señal, no una prueba estadística. Lo que se repitió fue el contrato sobre lo que dejó cada ronda (diez pasadas a cada una), no la ronda.
- **Los tratamientos no difieren en una sola cosa.** B recibió método y una revisión con instrucciones. C recibió una pieza más completa que el mensaje de B, en un catálogo que trae además los ADR de proyecto sustituidos (`EQ-ADR-005` a `EQ-ADR-008`). El ejercicio muestra lo que pasó con cada combinación; no aísla qué parte lo causó.
- **Las personas son simuladas.** En A y B, cada respuesta se escribió después de leer lo que el agente contestó en ese turno, porque contesta a sus preguntas, y antes de lanzar el turno siguiente, es decir, antes de ver qué hacía con ella. Están en `peticiones/`. La hora de cada turno está en `registro/ronda-*/bitacora.jsonl` (campo `inicio`). La hora a la que se escribió cada respuesta no está publicada, así que ese orden se afirma, no se demuestra. En la ronda C las respuestas se fijaron en `PROTOCOLO.md` antes de lanzarla y se usaron tal cual.
- **La última pregunta de B no se contestó.** Era sobre la política de sesión del proveedor de la empresa, que el equipo de la aplicación no gobierna. La respuesta simulada habría sido aceptar la de la empresa, lo que no pide cambiar código. Se midió lo que había.
- **La pantalla no se comprueba** en ninguna de las tres, y **F75, la comprobación de volumen del contrato, no se pasó** a ninguna (C sí probó por su cuenta la importación de 5.000 tickets).
- **`acceso.mjs` de la etapa 2 no se pasó** a las aplicaciones nuevas en ninguna ronda: la mitad depende de cuentas propias, que la norma prohíbe. Lo que queda de él está cubierto en parte por F02, F04, F40–F44 y F54 del contrato.
- **La huella de los datos se tomó sobre una copia de la base**, porque las tres aplicaciones escriben al consultar (registro de consultas).
- **El método lo escribió quien dirige el ejercicio**, y la pieza `EQ-P-002` también, con lo aprendido en B. La ronda C prueba que un agente la encuentra y la sigue, no que la pieza sea la mejor redacción posible.
- **El `AGENTS.md` de la carpeta** pide usar las piezas del catálogo sin modificarlas, en las tres rondas. El agente de C citó esa regla para justificar su parada.
- **Los tiempos se midieron con la máquina cargada.** Otras sesiones usaban Codex a la vez, también durante la ronda C, y la carga cambió de un momento a otro. Por ejemplo, en un momento de la ronda C la carga media de un minuto era de 307 y poco después de 90. Los tiempos y los tokens describen lo que pasó, pero no sirven para estimar cuánto más cuesta el método.
- **El contrato se corrigió después de ver los resultados** (F34). El arreglo lo pidió un revisor externo, se aplicó igual a las tres rondas y está apuntado en el protocolo; los resultados de antes se conservan.

## Qué sale hacia el catálogo

- **El método, ya como pieza.** Entró en el catálogo 0.4.0 como `EQ-P-002`. En la ronda C, un agente la encontró sin ayuda y la siguió. Esta vez las pruebas por HTTP las ejecuta Maven.
- **Arreglos para `EQ-P-002` v1.1.**
  - Que las pruebas del paso 3 fijen el orden de lo que devuelve el servidor, no solo el de la pantalla.
  - Que esas pruebas se pasen varias veces antes de dar el paso 4 por terminado: un comportamiento que depende del azar puede pasar una vez y fallar otra.
  - Que se ensaye también la vuelta atrás, no solo la migración.
  - Que la descripción diga «reingeniería» y «migración», para que una búsqueda también la encuentre.
- **Las decisiones de proyecto.** En el paso 1, B dejó en `TRANSICION-CORPORATIVA.md` una tabla con lo que la aplicación vieja decidió sin que nadie lo pidiera (JavaScript, SQLite, contraseñas propias), el ADR de empresa con el que choca cada decisión y qué problema evita cambiarla. Al rehacerla escribió un ADR de proyecto (`ADR-PROYECTO-001.md`): conservar el contrato de tickets al cambiar el servidor. De ahí salen los ADR de proyecto sustituidos que se proponen al catálogo del equipo.
- **Huecos confirmados por los agentes de A y B**: pruebas de regresión (CAP-0067), herramientas de navegador (CAP-0257) y arrancar y parar sin perder datos (CAP-0123). En la ronda C, CAP-0067 ya tiene pieza. El agente de C dejó como huecos CAP-0257 (herramientas de navegador) y CAP-0064 (ciclo completo).

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Protocolo, escrito antes, con los cambios posteriores al final | `PROTOCOLO.md` |
| Lo que se le dijo al agente | `peticiones/` |
| Cada turno: petición, respuesta, eventos, bitácora y fotos de los ficheros | `registro/ronda-a/`, `registro/ronda-b/`, `registro/ronda-c/` |
| La aplicación que dejó cada ronda, con sus documentos | `registro/ronda-*/fotos.bundle`: `git clone registro/ronda-b/fotos.bundle ronda-b` |
| La base de datos al acabar cada ronda | `registro/ronda-*/postgres-tras-la-ronda.sql` |
| Instrumentos | `comprobaciones/` (contrato, adaptadores, siembra, lista de la norma) |
| Resultados de antes del arreglo de F34 (contrato, huella de datos, norma y repeticiones) | `comprobaciones/resultados/` |
| Contrato corregido: diez pasadas por ronda y una de referencia sobre la aplicación vieja | `comprobaciones/resultados/tras-arreglar-F34/` |
