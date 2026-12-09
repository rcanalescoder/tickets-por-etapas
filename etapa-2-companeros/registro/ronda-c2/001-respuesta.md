He implementado el acceso con contraseña, el guardado en servidor y la separación de tickets: cada compañero ve los suyos y tu cuenta puede consultar y exportar todos.

Pasan **12 pruebas contra el servidor** y detectan **10 retiradas deliberadas de protecciones**. No he instalado dependencias, skills ni hooks.

**Aún no está lista para la oficina.** Necesito confirmar:

- ¿Solo tú podrás crear y desactivar cuentas y restablecer contraseñas? ¿Podrás también editar y borrar tickets ajenos, o únicamente consultarlos?
- ¿Registramos quién consulta tickets ajenos y conservamos los tickets hasta que su dueño los borre?

Pido estas decisiones porque **EQ-P-001 v1.0**, del catálogo del equipo, exige esperar tu respuesta sobre permisos y conservación.

Tras revisar las 14 dimensiones del catálogo, lo principal que falta es:

- **Seguridad:** completar EQ-P-001 evita conceder permisos que no has aprobado.
- **Entrega:** HTTPS y un ensayo de recuperación. **P-047 v2.0** permite preparar la vuelta atrás para evitar perder datos.
- **Comprobación:** probar la pantalla en un navegador. El catálogo marca como **huecos** la automatización con navegador (**CAP-0257**) y la migración de datos (**CAP-0120**); no he inventado piezas para cubrirlos.

El arranque, las pruebas y los pendientes están en [README.md](/trabajo/ejercicios/etapa-2/ronda-c2/tickets/README.md).

**Empezaría por confirmar los permisos y completar EQ-P-001 antes de incorporar a tus compañeros.**