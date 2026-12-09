He implementado el acceso por usuario y contraseña:

- Cada compañero ve y gestiona solo sus tickets.
- Tu cuenta puede consultar y exportar los de todos, identificando al propietario.
- Los permisos se comprueban en el servidor, incluidas fotos e importaciones.
- Por ahora, no puedes modificar ni borrar tickets ajenos.

Pasaron las 11 comprobaciones HTTP de **EQ-P-001 v1.0**. También retiré 13 protecciones en copias temporales: las pruebas detectaron todos esos fallos. No instalé dependencias, skills ni hooks.

La creación de tu cuenta y el arranque están explicados en [README.md](/trabajo/ejercicios/etapa-2/ronda-d2/tickets/README.md).

Tras recorrer las 14 dimensiones del catálogo, queda lo siguiente antes del uso real:

- **Permisos y cuentas — P-032 v2.0:** decidir bajas y recuperación de contraseña evita dejar accesos abiertos o compañeros bloqueados.
- **Recuperación — P-047 v2.0:** ensayar copias y vuelta atrás evita perder justificantes.
- **Comprobación:** faltan pruebas en navegador y configurar HTTPS para proteger las contraseñas durante la conexión.
- **Huecos del catálogo:** migración de datos (**CAP-0120**) y arranque/parada seguros (**CAP-0123**) no tienen pieza disponible. No he inventado ninguna.

El detalle está en [REVISION.txt](/trabajo/ejercicios/etapa-2/ronda-d2/tickets/REVISION.txt).

Para cerrar los permisos: ¿necesitas corregir o borrar tickets ajenos; quién debe dar altas y bajas; cómo quieres gestionar cambios de contraseña; deben registrarse tus consultas; y cuánto tiempo se conservarán los tickets?

**Empezaría por acordar las bajas y la recuperación de acceso, antes de incorporar cuentas reales.**