Implementado con tus decisiones:

- Solo tú gestionas altas y bajas desde **Cuentas**.
- Cada persona cambia su contraseña y gestiona únicamente sus tickets.
- Tú puedes consultar y exportar todos, sin modificar los ajenos.
- Las consultas ajenas quedan registradas. Dar de baja una cuenta conserva sus tickets y cierra sus sesiones.

**Verificación:** pasan 19 pruebas del servidor y se detectan 18 retiradas deliberadas de protecciones, siguiendo **EQ-P-001 v1.0**. No he instalado dependencias, skills ni hooks.

Tras revisar el catálogo, queda:
- **Comprobación:** validar la pantalla en navegador; Chrome abortó antes de abrirla. **CAP-0257** es un hueco del catálogo, sin pieza disponible. Esta revisión evita entregar formularios que fallen.
- **Entrega:** configurar HTTPS y ensayar la recuperación antes del uso compartido. **P-047 v2.0** cubre la vuelta atrás para evitar perder el servicio y los datos.

El arranque y los límites están en [README.md](/trabajo/ejercicios/etapa-2/ronda-c2/tickets/README.md).

**Empezaría por comprobar la pantalla en un navegador que pueda arrancar.**