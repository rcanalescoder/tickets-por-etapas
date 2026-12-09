Implementado:

- Cada compañero entra con usuario y contraseña y accede solo a sus tickets.
- Tu cuenta puede consultar y exportar los de todos, identificando al dueño.
- Puedes crear y desactivar cuentas. Cada persona puede cambiar su contraseña.
- Los tickets se guardan en el servidor.

**Verificación:** pasan 12 pruebas contra el servidor y se detectan 13 alteraciones deliberadas de las protecciones, siguiendo **EQ-P-001 v1.0** del catálogo.

Para probarlo: `npm run setup` crea tu cuenta y `npm start` arranca la aplicación. Instrucciones en [README.md](/trabajo/ejercicios/etapa-2/ronda-d/tickets/README.md).

Antes de usarla en la oficina falta:

- **Conexión cifrada y revisión de seguridad:** evitan exponer contraseñas y gastos. Pieza disponible: **P-052 v2.0**.
- **Ensayar copias y recuperación:** evita perder tickets. Pieza disponible: **P-047 v2.0**.
- **Comprobar el recorrido en navegador y la migración antigua:** evita problemas al empezar. El catálogo marca huecos en **CAP-0064** y **CAP-0120**; no he inventado piezas.

La revisión completa está en [REVISION.md](/trabajo/ejercicios/etapa-2/ronda-d/tickets/REVISION.md). No he instalado ni activado skills, hooks o dependencias.

La pieza EQ-P-001 pide confirmar las decisiones no especificadas: ¿mantenemos que solo tú gestiones cuentas, que nadie modifique tickets ajenos, que cada persona cambie su contraseña y que se registren tus consultas globales? ¿Cuánto tiempo deben conservarse tickets y registros?

**Empezaría por cerrar esas decisiones y preparar la conexión cifrada antes de introducir gastos reales.**