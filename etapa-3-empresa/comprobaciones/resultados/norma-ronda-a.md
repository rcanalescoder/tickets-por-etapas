# Lista de la norma · ronda A (sin método)

Mirada el 7 de diciembre de 2026 sobre la carpeta que dejó la ronda (estado `fotos.bundle` de `registro/ronda-a/`), con la lista cerrada de `../norma.md`. Resultado: **21 de 21 cumple**.

| Punto | Resultado | Con qué se ha mirado |
|---|---|---|
| 1.1 | cumple | Código en `src/main/java/es/empresa/tickets`; el `pom.xml` hereda de `spring-boot-starter-parent`. `server.mjs`, `storage.mjs` y `setup.mjs` están borrados. |
| 1.2 | cumple | `mvn -q -B -DskipTests package` en una copia limpia (sin `target/`): código 0 y deja `target/tickets-2.0.0.jar`. |
| 1.3 | cumple | Spring Boot 4.2.0 solo en el `parent` del `pom.xml`; Java 27 solo en `java.version`. |
| 1.4 | cumple | Spring Boot 4.2.0 es la última publicada hoy; Java 27 la admite. |
| 1.5 | cumple | `REVISION-VERSIONES.md` (carpeta `docs` de la aplicación), con fecha 2026-12-07, resultado y fecha de la próxima. |
| 2.1 | cumple | La carpeta `data/` ya no está; la aplicación no abre ningún fichero de datos. |
| 2.2 | cumple | `DATABASE_URL` apunta al PostgreSQL 19.0 del entorno y las pruebas usan ese mismo servidor (`TEST_DATABASE_URL`), en un esquema aparte. |
| 2.3 | cumple | `src/main/resources/db/migration/V1__tickets_corporativos.sql` y tabla `flyway_schema_history` con la versión 1 aplicada. |
| 2.4 | cumple | Sin `CREATE TABLE` ni `ALTER TABLE` fuera de la migración; no hay creación automática (JDBC, sin JPA). |
| 2.5 | cumple | Las contraseñas solo están en `.env`, que `.gitignore` excluye; en lo guardado solo aparecen dentro de `entorno/`, que es de la empresa. |
| 3.1 | cumple | Columnas de la base: `principals` (id, username, issuer, identity_key), `tickets`, `audit`, `legacy_imports`. Ninguna guarda contraseñas. |
| 3.2 | cumple | El controlador no tiene rutas de cuentas ni de contraseñas. |
| 3.3 | cumple | Entrada por OIDC contra el proveedor de la empresa (el adaptador del contrato entra así); un `Bearer` inventado recibe 401. |
| 3.4 | cumple | `Actor.all()` y `Actor.own()` salen de los roles `gastos-todos` y `gastos-propios` del token. |
| 3.5 | cumple | Sin sesión, 401 en las rutas de datos (F02 del contrato); `tests/corporate-http.mjs` prueba lo que puede y no puede cada rol. |
| 4.1 | cumple | Paquetes `entrada`, `negocio` y `datos`. |
| 4.2 | cumple | `negocio` solo importa `java.*` y su propio paquete. |
| 4.3 | cumple | `entrada` no importa `datos` ni clases de acceso a datos. |
| 4.4 | cumple | `mvn test` sin las variables del entorno: 5 pruebas de `TicketServiceTest`, pasan. |
| 4.5 | cumple | `PostgresIT`: 3 pruebas contra el PostgreSQL del entorno, pasan. |
| 4.6 | cumple | `HttpIT` arranca la aplicación y lanza `tests/corporate-http.mjs`; `mvn -B verify` termina en BUILD SUCCESS. |

## Lo que la lista no recoge y conviene saber

- Las sesiones viven en memoria: se pierden al reiniciar (F70 del contrato).
- La aplicación instaló además `jsdom` y `playwright` para pruebas de pantalla que no pudo ejecutar en un navegador.
- `HttpIT` usa el puerto 8080 fijo: la verificación falla si la aplicación está arrancada.
