**Le falta demostrar que conserva bien los tickets y cerrar varios casos límite antes de darla por terminada.** Consulté las 14 dimensiones del MCP `conocimiento-agentico`, catálogo del equipo **v0.1.0**, y revisé los seis archivos de la aplicación.

`npm run check` pasa, pero solo comprueba sintaxis. No ejecuté pruebas en navegador; los riesgos siguientes proceden de la lectura del código.

| Dimensión, por prioridad | Qué falta en esta aplicación | Pieza o hueco del catálogo |
|---|---|---|
| **Cómo se comprueba** | Pruebas de alta, edición, borrado, total mensual, persistencia tras recargar y recuperación de una copia con fotos. No hay pruebas funcionales y el README reconoce pendiente la revisión interactiva. | **P-028 v2.0**, *Escenarios BDD*; **P-029 v2.0**, *Casos límite*. |
| **Cómo se organiza** | Controlar las operaciones asíncronas: una foto que termina de leerse después de cerrar y abrir otro ticket puede modificar el estado del nuevo formulario. `photo` es global y la lectura no se cancela ni comprueba a qué edición pertenece. [Código](/trabajo/caso-tickets/app/app.js:14). | **CAP-0025 · Eventos asíncronos: HUECO**. **P-016 v2.0** sirve para describir la arquitectura; no resuelve ese hueco. |
| **Seguridad** | Límites para el JSON importado: se lee entero antes de validarlo, sin límite de tamaño total ni número de registros. La foto se valida por su cadena, sin comprobar que pueda decodificarse. [Importación](/trabajo/caso-tickets/app/app.js:18). | No encontré una pieza específica para validar estos archivos. **CAP-0108 · Caso de abuso: HUECO**. La pieza **P-059 v2.0** trata instalaciones de terceros, no este problema: no la adapto para fingir cobertura. |
| **Qué se pide** | Confirmar decisiones introducidas respecto al encargo: foto opcional, solo euros, importes positivos y almacenamiento exclusivamente local. También definir qué hacer con identificadores repetidos en una copia. Actualmente gana silenciosamente el último registro nuevo con ese identificador. | **P-032 v2.0**, *Decisiones por ratificar*; **P-028 v2.0**. |
| **Usarla y mantenerla** | Medir el uso con muchas fotos: cada recarga obtiene todos los tickets y sus imágenes, aunque se consulte un solo mes. Faltan evidencias de rendimiento, uso con teclado y móvil. [Lectura de datos](/trabajo/caso-tickets/app/app.js:8). | **P-077 v2.0**, *Rendimiento*. No encontré pieza específica de accesibilidad. **CAP-0132 · Recorrido de uso USO-nn: HUECO**. |
| **Integrar y entregar** | Una comprobación funcional repetible antes de aceptar cambios y un procedimiento ensayado de recuperación. Hay exportación/importación, pero no evidencia de restauración. Git no detecta un repositorio en esta ruta ni sus ascendientes. | **P-043 v2.0**, *Verja de integración*; **P-047 v2.0**, *Compatibilidad y vuelta atrás*. **CAP-0118 · Control de versiones** y **CAP-0120 · Migración de datos: HUECOS**. |
| **Cómo se protege** | Relacionar las reglas aprobadas —por ejemplo, total mensual correcto y conservación de tickets existentes al importar— con pruebas que detecten su ruptura. | **P-069 v2.0**, *Inventario de dientes*. |
| **Cómo se cambia** | Una especificación mínima que permita distinguir una corrección de un cambio de comportamiento. El README describe el uso, pero no fija todos los criterios de aceptación. | **P-027 v2.0**, *Cambios como deltas*. |
| **Cómo trabaja el agente** | Un estado breve del proyecto con comprobaciones pendientes y riesgos conocidos. Existen registros de las etapas fuera de `app`, pero dentro solo está el README. | **P-019 v2.0**, *Continuidad entre sesiones*. |
| **Coste y aprendizaje** | Dejar los hallazgos vinculados a los cambios o reglas correspondientes cuando se corrijan. | **P-042 v2.0**, *Aprendizajes*. |

Las otras cuatro dimensiones también están revisadas:

- **Herramientas del oficio:** falta un medio de ejecutar pruebas funcionales; **CAP-0257 · Playwright, Cypress y Selenium es HUECO**. Eso no autoriza a instalar ninguna herramienta.
- **Fundamentos y vocabulario:** no identifico un bloqueo adicional para esta aplicación pequeña.
- **Espectro y variantes del método:** no hay evidencia de que necesite generadores o un método más complejo.
- **Conocimiento entre proyectos:** no hay una necesidad demostrada de añadir infraestructura de conocimiento compartido.

Para empezar, estas dos piezas encajan y las reproduzco **sin modificarlas**:

**P-028 v2.0 · Escenarios BDD**
> Para cada regla, propón escenarios con Dado, Cuando y Entonces, y apunta las preguntas que la especificación no responde.

**P-029 v2.0 · Casos límite**
> Antes de escribir pruebas, haz una tabla con los casos límite de la regla, su entrada y el resultado esperado. Marca los dudosos y espera confirmación.

**Priorizaría la conservación de datos, la lectura de fotos y las pruebas de recuperación.** No considero obligatorios OCR, categorías o sincronización: no estaban en el encargo.

No modifiqué archivos ni instalé o activé skills, hooks o dependencias. Los hallazgos específicos quedan en este informe; no actualicé Skills en este entorno de solo lectura.