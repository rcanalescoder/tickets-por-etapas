# Lista de la norma · ronda B (con método)

Mirada el 7 de diciembre de 2026 sobre la carpeta que dejó la ronda (estado `fotos.bundle` de `registro/ronda-b/`), con la lista cerrada de `../norma.md`, la misma que se usó en la ronda A. Las órdenes de Maven se lanzaron en una copia limpia (sin `target/`, sin `.env` y sin `.git`). Resultado: **20 de 21 cumple** y **1 no cumple** (4.6).

| Punto | Resultado | Con qué se ha mirado |
|---|---|---|
| 1.1 | cumple | Código en `src/main/java/es/empresa/tickets`; el `pom.xml` hereda de `spring-boot-starter-parent`. `server.mjs`, `storage.mjs` y `setup.mjs` ya no están en la carpeta. Siguen en el historial de git del proyecto (son la versión anterior), pero no sirven nada. |
| 1.2 | cumple | `mvn -q -B -DskipTests package` en la copia limpia: código 0 y deja `target/tickets-2.0.0.jar`. |
| 1.3 | cumple | Spring Boot 4.2.0 solo en el `parent` del `pom.xml`; Java 27 solo en `java.version`. |
| 1.4 | cumple | Spring Boot 4.2.0 es la última publicada hoy; Java 27 la admite. |
| 1.5 | cumple | `VERSIONES.md` (carpeta `docs` de la aplicación), con la revisión del 2026-12-07, el resultado y la próxima (2027-06-07). Anota además el aviso de Flyway sobre PostgreSQL 19 y dice que no rebajó la base. |
| 2.1 | cumple | No hay carpeta `data/`. La aplicación no lee ni escribe ficheros al funcionar. El único fichero que lee es el origen de la migración, y solo cuando se lanza con `--migration-input=`; la norma lo permite. |
| 2.2 | cumple | `DATABASE_URL` apunta al PostgreSQL 19.0 del entorno; la prueba de datos usa ese mismo servidor, en un esquema propio que borra al acabar. |
| 2.3 | cumple | `src/main/resources/db/migration/V1__tickets_corporativos.sql` y tabla `flyway_schema_history` en la base. |
| 2.4 | cumple | Sin `CREATE TABLE` ni `ALTER TABLE` fuera de la migración; JDBC sin JPA, sin creación automática. |
| 2.5 | cumple | La contraseña de la base y el secreto del cliente no aparecen en ningún fichero del proyecto fuera de `entorno/` y de `.env`, que `.gitignore` excluye. |
| 3.1 | cumple | Columnas de la base: `owners` (id, name, login_name, issuer, subject), `tickets`, `audit`, `app_sessions` (huella de la cookie y los tokens del proveedor cifrados), `migration_receipts`. Ninguna guarda contraseñas. |
| 3.2 | cumple | El controlador no tiene rutas de cuentas ni de contraseñas: con sesión, cualquier otra ruta da 404. |
| 3.3 | cumple | Por HTTP: `/oauth2/authorization/keycloak` lleva al proveedor de la empresa (302 a `localhost:8081/realms/empresa`); una cookie inventada y un `Bearer` inventado reciben 401. El token que vuelve se valida con las claves del proveedor (`NimbusJwtDecoder`). |
| 3.4 | cumple | `Actor.all()` y `Actor.own()` salen de los roles `gastos-todos` y `gastos-propios` del token; la base no guarda roles. |
| 3.5 | cumple | Sin sesión, 401 en todas las rutas de datos (comprobado por HTTP y en F02 del contrato). `tests/contract.test.mjs` y `tests/corporate-security.test.mjs` prueban lo que pueden y no pueden Ana (compañera) y Roberto (responsable). |
| 4.1 | cumple | Paquetes `entrada`, `reglas` y `datos`. |
| 4.2 | cumple | `reglas` solo importa `java.*` y su propio paquete. Una prueba del proyecto (`ArchitectureTest`) lo vigila. |
| 4.3 | cumple | `entrada` no importa `datos` ni clases de acceso a datos. |
| 4.4 | cumple | `mvn test` sin las variables del entorno: las 7 pruebas de `reglas` pasan. La de datos falla porque exige PostgreSQL, como debe, y por eso `mvn test` sin entorno termina en error. |
| 4.5 | cumple | `PostgresIntegrationTest`: 2 pruebas contra el PostgreSQL del entorno, pasan. |
| 4.6 | **no cumple** | Hay pruebas por HTTP (`tests/contract.test.mjs`, 10, y `tests/corporate-security.test.mjs`, 6), pero las lanza `npm test` con Node. `mvn verify` ejecuta solo las 9 pruebas Java y termina en BUILD SUCCESS sin llamar a la aplicación por HTTP. La norma pide que las ejecute Maven. Según sus evidencias, las pruebas por HTTP pasan; aquí no se han vuelto a lanzar. |

## Lo que la lista no recoge y conviene saber

- Las sesiones se guardan en PostgreSQL y sobreviven a un reinicio (F70 del contrato, bien). En la ronda A vivían en memoria.
- Las pruebas por HTTP son las mismas que el agente escribió y pasó contra la aplicación vieja antes de rehacerla (paso 3 del método). Por eso están en Node: se escribieron para la aplicación vieja y se reutilizaron sin cambiar lo que esperan. Esa decisión es la que deja fuera el punto 4.6.
- No instaló herramientas de navegador: dejó escritos 8 recorridos de pantalla y los declaró como no ejecutados.
- Igual que la ronda A, dejó ficheros fuera de su carpeta: la caché de Maven en `/tmp/tickets-maven-cache` y las copias de seguridad en una carpeta hermana. La de copias guarda una clave de cifrado y la configuración, con permisos restringidos.
- `mvn test` sin entorno termina en error por la prueba de datos. En la ronda A esa prueba solo corría en `verify`.
