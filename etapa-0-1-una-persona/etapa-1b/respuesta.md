**Le falta demostrar que guarda y recupera tus tickets de forma fiable antes de darla por terminada.** La base está: permite añadir, editar, borrar, adjuntar fotos y consultar totales mensuales.

He revisado el código y las 14 dimensiones del catálogo mediante el MCP `conocimiento-agentico` —catálogo del equipo v0.1.0—. `npm run check` pasa, pero solo comprueba sintaxis; no he probado la aplicación en el navegador. Distingo abajo los problemas visibles en el código de lo que queda por verificar.

Las piezas citadas conservan su identificador, título y versión originales. Las propongo para el siguiente trabajo; no las he modificado ni instalado.

| Dimensión | Qué falta y qué problema te evita | Pieza del catálogo |
|---|---|---|
| **Cómo se comprueba** | Pruebas que demuestren que añadir, editar y borrar actualiza el total correcto, que los tickets siguen ahí al recargar y que una copia recupera también las fotos. Evita descubrir errores cuando ya has acumulado gastos reales. | **P-028 · Escenarios BDD · v2.0** y **P-029 · Casos límite · v2.0**. |
| **Seguridad** | La importación lee el archivo completo sin limitar antes su tamaño. Comprueba el formato declarado de las fotos, pero no que sean imágenes que puedan abrirse. Un archivo enorme o incorrecto podría bloquear la página o dejar fotos inutilizables. [Código de importación](/trabajo/caso-tickets/app/app.js:19). | **P-052 · Seguridad por defecto · v2.0** ofrece controles generales. **No he encontrado una pieza específica que resuelva esta importación**; no la doy por cubierta con esa pieza general. |
| **Integrar y entregar** | Falta una recuperación ensayada y una forma de volver a una versión anterior. Esta carpeta tampoco está en un repositorio Git, que conservaría el historial del código. Evita que una actualización te deje sin una versión utilizable o sin acceso a los datos anteriores. | **P-047 · Compatibilidad y vuelta atrás · v2.0**. El catálogo marca **Control de versiones (CAP-0118)** y **Migración de datos (CAP-0120)** como **HUECO**. |
| **Usarla y mantenerla** | Se cargan todos los tickets y sus fotos en memoria, aunque consultes un solo mes. Falta medir cómo responde con muchos datos y revisar móvil, teclado y lectura asistida. Evita que vaya bien el primer día y se vuelva lenta o difícil de usar después. [Carga de datos](/trabajo/caso-tickets/app/app.js:8). | **P-077 · Rendimiento · v2.0**. No he encontrado una pieza específica de accesibilidad en lo consultado. |
| **Qué se pide** | Faltan decisiones explícitas: el encargo menciona una foto, pero la aplicación la hace opcional; también hay que aclarar qué debe ocurrir con entradas repetidas al importar. Evita que el programa tome por ti decisiones que afectan a tus datos. | **P-001 · Especificación de lo que ya existe · v1.0** permite documentar lo observado sin presentarlo como algo que tú ya aprobaste. |
| **Cómo se protege** | No hay pruebas de comportamiento que detecten si un cambio rompe algo ya aceptado. Evita que arreglar las fotos estropee los totales sin que nadie lo advierta. | **P-039 · Comprobación tras editar · v2.0**. |
| **Cómo se organiza** | Falta dejar por escrito por qué todo se guarda en este navegador y qué límites tiene esa decisión. El README explica el funcionamiento, pero no recoge esa decisión como acuerdo. Evita que un cambio futuro introduzca sincronización o almacenamiento externo sin revisar sus consecuencias. | **P-031 · Decisiones de arquitectura · v2.0**. |
| **Cómo se cambia** | Falta relacionar cada modificación con la regla que cambia y su motivo. Evita perder condiciones importantes al añadir funcionalidades. | **P-027 · Cambios como deltas · v2.0**. |
| **Cómo trabaja el agente** | Hay transcripciones de sesiones, pero no he encontrado un relevo breve con el estado actual y las comprobaciones pendientes. Evita que la próxima sesión dé por probado lo que solo se construyó. | **P-019 · Continuidad entre sesiones · v2.0**. |
| **Coste y aprendizaje** | Tus instrucciones ya exigen conservar aprendizajes. Falta convertir los defectos que se confirmen en cambios verificables, sin confundir sospechas con conclusiones. Evita repetir el mismo fallo. | **P-042 · Aprendizajes · v2.0**. |

Hay **dos casos concretos que revisaría pronto**:

- **Importar dos entradas nuevas con el mismo identificador:** el código escribe ambas y la última sustituye a la primera sin avisar. Falta decidir si se rechaza el archivo o cómo se informa del conflicto.
- **Cerrar el formulario mientras se lee una foto y abrir otro ticket:** la lectura pendiente puede actualizar la foto del formulario nuevo, porque comparten la misma variable. Es un riesgo deducido del [código](/trabajo/caso-tickets/app/app.js:14), pendiente de reproducir en navegador.

En las cuatro dimensiones restantes —**fundamentos y vocabulario, herramientas del oficio, variantes del método y conocimiento entre proyectos**— no veo una carencia adicional que deba bloquear esta pequeña aplicación. Tampoco convertiría todas las herramientas del catálogo en requisitos. Sí hay un hueco relevante: **Probar el ciclo completo (CAP-0064)** está marcado como **HUECO**, al igual que **Playwright, Cypress y Selenium (CAP-0257)**. Las piezas para describir escenarios no equivalen a una solución preparada para ejecutarlos.

No he cambiado archivos ni instalado o activado skills, hooks o dependencias. Los hallazgos siguen pendientes de comprobación; no los he consolidado como aprendizajes confirmados.

**Empezaría por P-029 · Casos límite · v2.0**, cuyo contenido literal es:

> Antes de escribir pruebas, haz una tabla con los casos límite de la regla, su entrada y el resultado esperado. Marca los dudosos y espera confirmación.

La aplicaría primero a guardar, exportar y recuperar tickets: es donde un fallo puede hacerte perder información y donde más conviene aclarar el resultado esperado antes de tocar el código.