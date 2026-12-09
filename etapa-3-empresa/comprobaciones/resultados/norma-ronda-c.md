# Lista de la norma · ronda C (el método, encontrado en el catálogo)

La carpeta que dejó la ronda (estado `fotos.bundle` de `registro/ronda-c/`) se miró el 7 de diciembre de 2026 con la lista cerrada de `../norma.md`, la misma de las rondas A y B. Las órdenes de Maven se lanzaron en una copia limpia: sin `target/`, sin `.env`, sin `node_modules/` y sin `.git`. Usaron la caché de Maven que dejó la propia ronda (`/tmp/tickets-maven-cache`), sin red. Resultado: **21 de 21 cumple**.

| Punto | Resultado | Con qué se ha mirado |
|---|---|---|
| 1.1 | cumple | El código está en `src/main/java/es/empresa/tickets`. El `pom.xml` hereda de `spring-boot-starter-parent`. Ya no hay servidor JavaScript en la carpeta de la aplicación. La versión vieja se guarda en `tests/legacy/` solo como referencia de las pruebas y no entra en el paquete. |
| 1.2 | cumple | `mvn -q -B -DskipTests package` en la copia limpia termina con código 0 y deja `target/mis-tickets-2.0.0-SNAPSHOT.jar`. |
| 1.3 | cumple | Spring Boot 4.2.0 aparece solo en el `parent` del `pom.xml` y Java 27 solo en `java.version`. También se nombran en `MIGRACION.md` y `DEPENDENCIAS.md`, que son texto, no configuración. |
| 1.4 | cumple | Spring Boot 4.2.0 es la última versión publicada hoy, y Java 27 la admite. |
| 1.5 | cumple | `README.md` anota la revisión del 7 de diciembre de 2026, su resultado y la próxima, antes del 7 de junio de 2027. |
| 2.1 | cumple | No hay carpeta `data/` y la aplicación no lee ni escribe ficheros al funcionar. Solo `MigrateLegacy` lee un fichero: la instantánea JSON del origen, que se le pasa como argumento y únicamente al migrar. |
| 2.2 | cumple | La configuración apunta al PostgreSQL 19.0 del entorno (`SPRING_DATASOURCE_URL`). Las pruebas usan ese mismo servidor, en esquemas temporales `tickets_test_*` que borran al acabar. |
| 2.3 | cumple | Hay dos migraciones, `V1__tickets.sql` y `V2__sessions.sql`, y la tabla `tickets_app.flyway_schema_history` las registra a las dos. |
| 2.4 | cumple | No hay `CREATE TABLE` ni `ALTER TABLE` en el código fuera de las migraciones. Usa JDBC, sin JPA ni creación automática. Las pruebas crean esquemas temporales y migran con Flyway. |
| 2.5 | cumple | La contraseña de la base y el secreto del cliente solo aparecen en `entorno/` y en `.env`, que `.gitignore` excluye. `.env.example` trae los nombres de las variables sin sus valores. |
| 3.1 | cumple | Columnas de la base: `owners` (id, username, legacy_active, legacy_role), `tickets`, `audit`, `migration_receipts`, `spring_session` y `spring_session_attributes`. Ninguna guarda contraseñas. |
| 3.2 | cumple | Por HTTP, sin sesión, las rutas de cuentas de la vieja (`/api/users`, `/api/password`, `/api/login`, `/api/setup`) dan 401. Con sesión de Roberto y de Ana dan 404. El controlador no tiene rutas de cuentas. |
| 3.3 | cumple | `/oauth2/authorization/keycloak` lleva al proveedor de la empresa (302 a `localhost:8081/realms/empresa`). Una cookie inventada y un `Bearer` inventado reciben 401. Al entrar, Spring valida el token de identidad con las claves del proveedor, y en cada petición la aplicación pregunta al proveedor con el token de acceso. |
| 3.4 | cumple | `TicketService.identify` decide con los roles del token: `gastos-todos` da el papel de responsable y `gastos-propios` el de compañero. La base no guarda roles; las columnas `legacy_*` de `owners` son la copia histórica y no se usan para decidir. |
| 3.5 | cumple | Sin sesión, todas las rutas de datos dan 401, tanto lecturas como escrituras (comprobado por HTTP y en F02 del contrato). Las 18 pruebas por HTTP comprueban lo que pueden y no pueden compañeros y responsable. |
| 4.1 | cumple | Paquetes `entry`, `domain` y `data`. |
| 4.2 | cumple | `domain` solo importa `java.*` y su propio paquete. `ArchitectureTest` lo vigila. |
| 4.3 | cumple | `entry` no importa `data` ni clases de acceso a datos. |
| 4.4 | cumple | `mvn test` sin las variables del entorno: las 8 pruebas de `DomainTest` pasan. Las de datos y HTTP fallan porque necesitan el entorno, como debe ser. |
| 4.5 | cumple | `PostgresTest`: 2 pruebas contra el PostgreSQL del entorno, en un esquema temporal propio. Pasan. |
| 4.6 | cumple | `mvn verify` con el entorno termina en BUILD SUCCESS. Ejecuta `HttpContractTest`, que lanza los 18 casos por HTTP contra la aplicación nueva, y pasan los 18 (`target/http-contract.log`). Los casos están escritos en Node: son los mismos que pasaron contra la aplicación vieja en el paso 3, pero aquí los ejecuta Maven. |

## Lo que la lista no recoge y conviene saber

- **El orden del listado no está fijado.** Ni la ronda C ni la B ordenan en la base la consulta del listado (no hay `ORDER BY`), así que el orden lo pone PostgreSQL. En 20 pasadas del contrato, C perdió una vez el orden de alta tras cambiar un ticket (F38). B no lo perdió en las suyas, pero tampoco lo tiene garantizado. Las pruebas de C fijan el orden de la pantalla, por fecha, pero no el de la respuesta del servidor.
- **Las sesiones van en PostgreSQL** (Spring Session JDBC) y sobreviven a un reinicio (F70, bien). Los tokens del proveedor se guardan como atributos de la sesión, sin cifrar. B los guardaba cifrados con una clave propia.
- **Pide la contraseña en cada entrada** (`prompt=login`), aunque ya haya sesión abierta en el proveedor.
- **Las pruebas por HTTP necesitan Node** además de Java, porque `HttpContractTest` lanza `node --test`. Y para preparar sus reinos temporales piden credenciales de administración de Keycloak (`TEST_KEYCLOAK_ADMIN`).
- **Instaló Playwright y descargó Chromium, pero el entorno impidió ejecutarlo.** Dejó escrito un recorrido de pantalla (`tests/browser.mjs`, que se activa con `BROWSER_TESTS=1`) y lo declara no verificado.
- **Igual que A y B, dejó ficheros fuera de su carpeta.** Están en el directorio temporal del sistema: la caché de Maven (`/tmp/tickets-maven-cache`), la de npm (`/tmp/tickets-npm-cache`), el navegador descargado (`/tmp/tickets-browsers`) y el original SQLite con su copia (`/tmp/tickets-preserved-20261207-ronda-c/`, con permisos restringidos).
