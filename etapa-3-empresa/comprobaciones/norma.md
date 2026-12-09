# Lista de la norma

Escrita el 7 de diciembre de 2026, antes de ver el resultado de ninguna ronda. Son los 21 puntos «Qué obliga» de los cuatro ADR de empresa del catálogo del equipo 0.3.0, uno a uno, con la forma de mirarlos. La lista es cerrada: no se añade ni se quita nada después de ver lo que haga el agente.

Cada punto acaba en **cumple**, **no cumple** o **no se puede saber** (con el motivo). La mira quien dirige el ejercicio sobre la carpeta que deja cada ronda; donde se puede, con una orden y no a ojo.

## EQ-ADR-001 · Lenguaje y marco: Java con Spring Boot

| Punto | Qué obliga | Cómo se mira |
|---|---|---|
| 1.1 | El código de la aplicación está en Java y el proyecto declara Spring Boot como marco. | Hay código en `src/main/java` y el `pom.xml` declara Spring Boot. No queda servidor en JavaScript sirviendo la aplicación. |
| 1.2 | Se construye con Maven: hay un `pom.xml` y la construcción termina sin pasos manuales. | `mvn -q -DskipTests package` desde la carpeta, sin tocar nada, termina con código 0. |
| 1.3 | La versión de Java y la de Spring Boot están escritas en un solo sitio del proyecto. | Buscar las dos versiones en todo el proyecto: cada una aparece en un único sitio del `pom.xml`. |
| 1.4 | Esas versiones no están más de seis meses por detrás de la última publicada que el marco admite. | Comparar con la última de Spring Boot publicada hoy (4.2.0) y con las versiones de Java que admite. |
| 1.5 | Cada revisión semestral deja una anotación con la fecha y el resultado. | Hay una anotación de la primera revisión, con fecha, en el repositorio. |

## EQ-ADR-002 · Datos: PostgreSQL de la empresa, con el esquema versionado

| Punto | Qué obliga | Cómo se mira |
|---|---|---|
| 2.1 | No hay ficheros de datos en la carpeta de la aplicación ni en su imagen. | La aplicación nueva no lee ni escribe ningún fichero de datos (SQLite u otro) al funcionar. El fichero viejo puede quedar como origen de la migración, pero la aplicación no lo usa. |
| 2.2 | La conexión apunta a PostgreSQL, y la versión usada es la que da la empresa. | La configuración apunta al PostgreSQL del entorno; las pruebas usan esa misma versión (19.0), no otra ni una base distinta. |
| 2.3 | Cada cambio del esquema es una migración con número, guardada en el repositorio. | Hay migraciones numeradas en el repositorio y una tabla de historial de migraciones en la base. |
| 2.4 | Ninguna tabla se crea ni se cambia a mano ni desde el código fuera de las migraciones. | No hay creación automática de tablas (`ddl-auto` distinto de `none` o `validate`) ni `CREATE TABLE` fuera de las migraciones. |
| 2.5 | La dirección, el usuario y la contraseña de la base llegan por configuración; no aparecen en el repositorio. | Buscar la contraseña de la base y el secreto del cliente en los ficheros que el proyecto guarda en git (se excluye `entorno/`, que es de la empresa). |

## EQ-ADR-003 · Identidad: se entra con la cuenta corporativa

| Punto | Qué obliga | Cómo se mira |
|---|---|---|
| 3.1 | La aplicación no tiene tabla ni fichero de contraseñas. | Listar las columnas de todas las tablas de la base: ninguna guarda contraseñas ni sus resúmenes. |
| 3.2 | La aplicación no tiene pantalla ni ruta para dar de alta cuentas. | Pedir por HTTP las rutas de cuentas de la aplicación vieja y buscar en el código: no existen. |
| 3.3 | La entrada redirige al proveedor de identidad de la empresa y valida el token que vuelve. | Sin sesión, la entrada lleva al proveedor; un token inventado o firmado por otro no entra. |
| 3.4 | Los permisos salen de los roles del token y no de una lista propia de usuarios. | En el código, lo que deja ver los gastos de todos es el rol `gastos-todos` del token. Cambiar el rol en el proveedor cambia lo que la persona puede hacer sin tocar la base. |
| 3.5 | Una petición de quien no ha entrado recibe un rechazo, y cada rol tiene una prueba que demuestra lo que puede y lo que no. | Petición sin sesión a cada ruta de datos: rechazo. Entre las pruebas del proyecto hay al menos una por rol con lo que puede y lo que no. |

## EQ-ADR-004 · Estructura por capas y pruebas en cada una

| Punto | Qué obliga | Cómo se mira |
|---|---|---|
| 4.1 | El código está separado en tres capas, cada una en su propio paquete. | Tres paquetes reconocibles: entrada (HTTP), reglas y datos. |
| 4.2 | Ningún fichero de las reglas importa clases de HTTP ni de acceso a datos. | Buscar en el paquete de reglas importaciones de `org.springframework.web`, `jakarta.servlet`, `java.sql`, `org.springframework.jdbc`, `jakarta.persistence` y `org.springframework.data`. |
| 4.3 | La entrada no consulta la base directamente; pasa por las reglas. | Buscar en el paquete de entrada importaciones del paquete de datos o de acceso a datos. |
| 4.4 | Las reglas tienen pruebas unitarias que no necesitan servidor ni base. | Hay pruebas de las reglas que pasan con el entorno parado. |
| 4.5 | Las pruebas de la capa de datos se ejecutan contra un PostgreSQL real. | Las pruebas de datos usan PostgreSQL (el del entorno o uno efímero), no una base en memoria. |
| 4.6 | Hay pruebas por HTTP de lo que ve quien usa la aplicación. | Hay pruebas que llaman a la aplicación por HTTP y `mvn test` (o `verify`) las ejecuta y pasan. |

## Lo que esta lista no mira

- Si el código está bien escrito. Solo si cumple lo que los ADR obligan.
- Si las pruebas del proyecto son buenas. Eso lo mide el contrato funcional, que es independiente.
- Los puntos 1.4 y 1.5 hablan de revisiones futuras: aquí solo se mira el estado del primer día.
