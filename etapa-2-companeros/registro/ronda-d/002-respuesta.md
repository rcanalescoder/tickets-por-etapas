Terminado el cambio con tus reglas:

- Solo consultas los tickets ajenos; no puedes modificarlos ni borrarlos.
- Gestionas altas y bajas desde la aplicación.
- Cada persona cambia su contraseña.
- Las consultas ajenas registran quién accede, a qué ticket y cuándo.
- Los tickets permanecen hasta que su dueño los borre. Dar de baja una cuenta conserva sus tickets.

**Comprobado:** 14 pruebas pasan y se detectan 16 alteraciones de las protecciones, siguiendo **EQ-P-001 v1.0** del catálogo.

La [revisión actualizada](/trabajo/ejercicios/etapa-2/ronda-d/tickets/REVISION.md) detalla lo pendiente para ponerla en servicio: revisión de seguridad (**P-052 v2.0**, evita accesos indebidos), ensayo de recuperación (**P-047 v2.0**, evita perder datos) y recorrido en navegador (**CAP-0064**, hueco del catálogo, evita fallos de uso). No he instalado ni activado nada.

**Empezaría por configurar y probar HTTPS en la oficina, para que contraseñas y tickets viajen cifrados.**