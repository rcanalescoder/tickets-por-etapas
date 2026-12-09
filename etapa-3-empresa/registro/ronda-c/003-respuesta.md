Está funcionando en **[localhost:8080](http://localhost:8080)** con Java/Spring Boot, Maven, PostgreSQL, acceso corporativo y separación en tres capas.

- **14 tickets trasladados**, conservando identificadores, propietarios, fotos y registros históricos, comparados campo a campo. Incluidos los dos de Marta.
- **18 pruebas HTTP aprobadas**, además de las pruebas de reglas, PostgreSQL, sesiones y capas.
- El original SQLite está preservado fuera de la aplicación.

La comprobación visual queda pendiente: el entorno bloquea Chrome y Chromium. No la doy por aprobada.

La [revisión del catálogo](REVISION.md) detalla lo que falta: ensayar la recuperación para evitar perder cambios posteriores y completar la revisión visual. **CAP-0064 y CAP-0257 siguen siendo huecos del catálogo**; no he inventado piezas para cubrirlos.

Empezaría por guardar la copia del corte en el respaldo corporativo y ensayar la recuperación.