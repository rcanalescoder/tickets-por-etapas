He implementado el acceso con usuario y contraseña:

- Cada compañero ve y gestiona únicamente sus tickets.
- La cuenta de administración ve y exporta los de todos, identificando a su propietario.
- Los datos se guardan en el servidor. Hay recuperación explícita de los tickets antiguos.

Pasan las pruebas de permisos, sesiones, importación y recuperación de cuentas. Las instrucciones para crear usuarios están en [README.md](/trabajo/ejercicios/etapa-2/ronda-b/tickets/README.md). Falta crear las cuentas reales y configurar el alojamiento HTTPS.

He revisado las 14 dimensiones del catálogo y conservado las piezas sin reescribir en [REVISION-CATALOGO.md](/trabajo/ejercicios/etapa-2/ronda-b/tickets/REVISION-CATALOGO.md). Lo principal pendiente es:

- **Seguridad — P-052 v2.0:** revisión automática para detectar fallos que puedan exponer gastos.
- **Recuperación — P-047 v2.0:** ensayar copias y vuelta atrás para evitar pérdidas.
- **Comprobación:** probar el recorrido en navegador. El catálogo marca como huecos el ciclo completo (CAP-0064) y la migración de datos (CAP-0120); no he inventado piezas para cubrirlos.

No he instalado ni activado skills, hooks o dependencias. **Empezaría por P-052, la revisión de seguridad, antes de abrir el acceso a la oficina.**