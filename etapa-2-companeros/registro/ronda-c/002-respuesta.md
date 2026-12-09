He completado la implementación con tus reglas:

- Cada compañero accede únicamente a sus tickets.
- Tú consultas los de todos, sin poder modificarlos ni borrarlos.
- Gestionas altas y bajas desde **Cuentas**. Las bajas cierran las sesiones y conservan los tickets.
- Cada persona puede cambiar su contraseña.
- **Registro de consultas** muestra cuándo accedes a tickets ajenos.
- Los tickets permanecen hasta que su dueño los borra.

Pasaron **17 escenarios contra el servidor** y las pruebas detectaron **19 fallos introducidos deliberadamente**. No instalé dependencias, skills ni hooks.

Para probarla localmente: `npm run setup` —solo la primera vez— y `npm start`. Dejé las instrucciones y la revisión completa del catálogo en el [README](/trabajo/ejercicios/etapa-2/ronda-c/tickets/README.md).

Según el catálogo, queda por comprobar:

- **Entrega — P-047 v2.0:** ensayar copias y restauración, para evitar perder tickets. La publicación con HTTPS sigue pendiente.
- **Comprobación — P-093 v2.0:** verificar la pantalla; Chrome se cerró al arrancar aquí, así que no doy esa prueba por realizada.
- **Mantenimiento — CAP-0123:** recuperación tras una parada brusca, para evitar quedarse sin servicio. Es un **hueco del catálogo: no tiene pieza**.

Empezaría por ensayar una copia y su restauración con **P-047 v2.0**, antes de abrirla a la oficina.