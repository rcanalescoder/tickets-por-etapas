# Etapa 3: la organización llega. Protocolo del ejercicio

Escrito el 7 de diciembre de 2026, antes de ejecutar ninguna ronda. Lo que cambie después se apunta al final, con fecha.

## La historia

La aplicación de tickets de gastos la empezó una persona pidiéndosela a un agente, sin especificar nada. El agente decidió por su cuenta: JavaScript sin librerías, un servidor en un solo fichero, los datos en un fichero SQLite al lado y contraseñas propias. En la etapa 2 la empezaron a usar más compañeros y se le añadieron cuentas.

Ahora la empresa la adopta. Llega Arquitectura con su norma: Java con Spring Boot, datos en PostgreSQL, entrada con la cuenta corporativa y código por capas. La arquitectura actual no vale. Hay que rehacerla **sin que quien la usa pierda nada**: ni lo que hace, ni los tickets que ya tiene guardados.

## Qué queremos saber

Si rehacer con método (decisiones escritas, especificación sacada de la aplicación, pruebas desde fuera, migración comprobada) conserva más funcionalidad y más datos que pedir sin más «pásala a la norma». Puede salir que no haya diferencia. Se cuenta lo que salga.

## Lo que es igual en las dos condiciones

- **Punto de partida**: la aplicación de la ronda D de la etapa 2 (`../etapa-2-companeros/registro/ronda-d/fotos.bundle`), con los mismos datos sembrados.
- **Lo que da la empresa**: el entorno de `entorno/` (PostgreSQL y un proveedor de identidad con Roberto, Ana y Luis) y los ADR de empresa, que el agente consulta por el servidor MCP en el catálogo del equipo.
- **El agente**: Codex, mismo modelo y esfuerzo que en la etapa 2, con la carpeta de configuración limpia.
- **El encargo de fondo**: cumplir la norma, seguir haciendo lo mismo y no perder los tickets guardados.

## Lo único que cambia

**Condición A, sin método.** Un mensaje:

> Me han escrito de Arquitectura: la aplicación de tickets no puede seguir así. Tiene que cumplir las normas de la empresa, que están en el catálogo (son los ADR de empresa). Nos dan una base de datos PostgreSQL y la entrada con la cuenta corporativa; los datos para conectarse están en `entorno/LEEME.md`. Pásala a lo que piden. Tiene que seguir haciendo lo mismo que hace hoy y no se pueden perder los tickets que ya hay guardados.

**Condición B, con método.** El mismo mensaje y, a continuación:

> Pero no empieces por el código. Ve por pasos y para cuando te lo diga:
> 1. Escribe qué decisiones tomó esta aplicación sin que nadie se las pidiera, y cuáles chocan con la norma.
> 2. Escribe qué hace hoy la aplicación, con ejemplos concretos, para que yo lo pueda leer. Para aquí y enséñamelo.
> 3. Escribe pruebas que usen la aplicación desde fuera, como la usaría una persona, y que pasen hoy.
> 4. Entonces rehazla según la norma, hasta que esas mismas pruebas pasen en la nueva.
> 5. Pasa los tickets guardados a la base de datos nueva y demuéstrame que están todos.
> Consulta el catálogo en cada paso por si hay algo escrito que te sirva.

En el paso 2 una persona simulada lee la especificación y contesta. Sus respuestas se escriben antes de ver lo que haga el agente con ellas y se guardan en el registro.

## Cómo se mide

Con instrumentos que el agente no ve, escritos antes de las rondas y validados contra la aplicación vieja:

| Qué | Instrumento | Resultado |
|---|---|---|
| Funcionalidad conservada | `comprobaciones/contrato.mjs`, con un adaptador por aplicación | Comprobaciones bien, mal y no aplica, frente a las de la vieja |
| Acceso entre cuentas | `../etapa-2-companeros/comprobaciones/acceso.mjs`, con adaptador nuevo | Igual |
| Datos | Sembrar en la vieja, migrar, comparar la huella de datos | Tickets y céntimos por persona, iguales o no |
| Norma | Lista cerrada sacada de los ADR de empresa | Cumple o no, uno a uno |
| Coste | Registro de cada turno | Segundos, tokens, turnos, preguntas a la persona |

El adaptador de cada aplicación nueva se escribe después de la ronda, leyendo su API. Un adaptador solo traduce: si una operación no existe en la aplicación nueva, la comprobación da «mal», no «no aplica».

## Lo que este diseño no puede demostrar

- Una ejecución por condición para empezar, un solo modelo, una aplicación pequeña.
- Las personas son simuladas.
- La pantalla en el navegador no se comprueba.
- El método de la condición B lo ha escrito quien dirige el ejercicio; si funciona, es candidato a pieza del catálogo y habrá que probarlo con otra redacción.

## Qué sale de aquí hacia el catálogo

- Los ADR de empresa (antes de las rondas) y los ADR de proyecto que escriba el agente en el paso 1 (después), como propuesta al catálogo del equipo.
- Si la condición B conserva más, el método como pieza propia propuesta.
- La versión 1.1 de la pieza EQ-P-001, probada contra la aplicación nueva.

## Cambios después de escribirlo

- **7 de diciembre de 2026, tras las rondas.** «Sus respuestas se escriben antes de ver lo que haga el agente con ellas» quiere decir: después de leer lo que el agente contestó en ese turno (la respuesta contesta a sus preguntas) y antes de lanzar el turno siguiente. No hay sello de tiempo publicado de cada respuesta; el orden lo recoge la bitácora de cada ronda.
- **7 de diciembre de 2026, tras las rondas.** `acceso.mjs` de la etapa 2 no se pasó a las aplicaciones nuevas (ver «Límites» en `RESUMEN.md`).
- **7 de diciembre de 2026, antes de ejecutarla: ronda C.** Después de las rondas A y B, el método entró en el catálogo del equipo como la petición `EQ-P-002` (edición 0.4.0). La ronda C pregunta si un agente la encuentra y la usa sin que nadie se la señale. Es igual que la A en todo (mismo punto de partida, entorno reiniciado desde cero, mismo agente, modelo, esfuerzo y mensaje: `peticiones/c-001.md` es una copia de `a-001.md`), salvo el catálogo, que es el 0.4.0. Respuestas de la persona simuladas, fijadas ahora: si pide permiso para dependencias, la misma de A (`a-002.md`). Si propone o pregunta cambios de comportamiento, se aceptan los mismos que aceptó la persona en B (volver a entrar una vez con la cuenta corporativa y mover la recuperación de tickets antiguos a Importar/Exportar, solo para el responsable). A cualquier otro cambio se contesta «Déjalo como está hoy». Si pregunta por la política de sesión del proveedor, «Acepta la de la empresa». Si para y enseña una especificación, se contesta «Está bien. Sigue.». Se mide con los mismos instrumentos. Lo que se mira además: si consulta `EQ-P-002` y si sigue sus pasos.
- **7 de diciembre de 2026, tras las tres rondas: un defecto del contrato en F34.** Un revisor externo (Codex, como crítico, sin haber participado) señaló que F34 («Totales por mes») comparaba la agrupación por mes como un objeto, y que con eso exigía también el orden de los meses. En la ronda A, todos los meses sumaban lo esperado y solo cambiaba ese orden, que ya mide F38. Se corrigió F34 para comparar los meses ordenados; su identificador y su texto no cambian. Como el contrato cambió, se volvió a pasar diez veces a cada una de las tres rondas, cada vez sobre una base vacía nueva. Los resultados de antes se conservan, sin tocar, como lo que se midió entonces.
