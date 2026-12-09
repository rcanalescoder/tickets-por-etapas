He preparado **18 pruebas reutilizables**, todas comprobadas contra la aplicación actual. Las **14 originales también pasan**. Los tickets guardados siguen intactos.

La construcción Maven está preparada en [pom.xml](pom.xml). Falta ejecutarla, reescribir y ensayar la migración. Según **EQ-P-002 v1.0**, estas pruebas evitarán perder comportamiento; la comprobación completa de navegador sigue siendo un hueco del catálogo.

¿Autorizas descargar y usar las dependencias de [DEPENDENCIAS.md](DEPENDENCIAS.md): Spring Boot, acceso corporativo, PostgreSQL, sesiones, Flyway y herramientas de pruebas, incluidas sus dependencias transitivas y complementos Maven?

Necesito ese permiso porque [AGENTS.md](AGENTS.md) exige autorización antes de instalar o activar dependencias. Empezaría por ejecutar las pruebas desde Maven y después continuar con la reescritura.