Ya está funcionando en **[http://localhost:8080](http://localhost:8080)** con Java/Spring Boot, PostgreSQL y cuenta corporativa.

- Conservados los **14 tickets, sus fotos, cuatro propietarios y 14 registros históricos**.
- Comprobados permisos, importación/exportación, salida y conservación tras reiniciar.
- Copias protegidas fuera del proyecto; restauración ensayada correctamente.

La [revisión del catálogo](/tmp/etapa3/ronda-a/REVISION.md) explica los pendientes y sus riesgos. Falta la revisión visual: el entorno bloquea el navegador automatizado; las pruebas de interfaz contra HTTP sí pasan.

Empezaría por llevar las copias al almacén corporativo permanente, para conservar la recuperación cuando se limpie este espacio temporal.