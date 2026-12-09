# Inventario de la aplicación vieja («Mis tickets · Cuentas de oficina»)

Lo que la aplicación HACE, visto desde fuera. Sale de leer `server.mjs`, `storage.mjs`, `setup.mjs`, `app.js`, `index.html`, el `README.md` y la `REVISION.md`, y de probarla por HTTP (las pruebas están en `contrato.mjs`; cada regla indica qué comprobación la fija, por ejemplo **F18**). Nada de esto se ha inventado: donde la aplicación no dice nada se anota como tal.

Es la base para que, al rehacerla en Java, nadie pueda decir «eso no lo sabíamos».

## 0. Resumen en diez líneas

- Aplicación de tickets de gasto: cada ticket tiene **comercio, fecha, importe en céntimos y una foto opcional**.
- Tres tipos de actor: sin entrar (anónimo), **compañero** (`employee`) y **responsable** (`admin`, Roberto).
- Cada compañero solo ve y toca lo suyo. El responsable **ve** lo de todos pero **solo cambia y borra lo suyo**.
- Entrada con usuario y contraseña propios de la aplicación, cookie de sesión de 8 horas.
- Importes siempre en **céntimos enteros** (hasta 99.999.999,00 €). La aplicación **no tiene operación de totales**: los suma el navegador.
- Importar/exportar copias JSON (versión 1, hasta 5.000 tickets).
- Gestión de cuentas (alta de compañeros y desactivación) por el responsable; cambio de contraseña de cada uno.
- Datos en un fichero SQLite (`DATA_DIR/tickets.sqlite`); persisten al reiniciar, **sesiones incluidas**.
- Sin paginación ni ordenación en el servidor.
- Hay un registro (`audit`) de consultas ajenas del responsable y de operaciones de cuentas, pero **ninguna operación HTTP lo lee**.

## 1. Cómo se habla con la aplicación

### Reglas comunes de la API (todo lo que empieza por `/api/`)

| Regla | Detalle |
| --- | --- |
| Formato | JSON en ambos sentidos. En todo lo que no es GET/HEAD, `Content-Type: application/json` (admite `; charset=utf-8`); si no, **415** `Se requiere JSON`. |
| Protección entre sitios | En todo lo que no es GET/HEAD se exigen **a la vez** la cabecera `Origin` igual a `APP_ORIGIN` (por defecto `http://localhost:<puerto>`) y `X-Requested-With: mis-tickets`; si falta o difiere, **403** `Origen no permitido`. Esta comprobación va **antes** de mirar la sesión: una escritura anónima sin las cabeceras da 403, y con ellas da 401. |
| Sesión | Cookie `session=<64 hex>`; `HttpOnly; SameSite=Strict; Path=/; Max-Age=28800` (`Secure` solo si `COOKIE_SECURE=1`). Sin sesión válida, **401** `Inicia sesión para continuar`. |
| Errores | `{"error": "<texto en castellano>"}` con el código HTTP. Errores internos: 500 `No se pudo completar la operación`. |
| Límite de cuerpo | 4 KiB en login, alta de cuenta y cambio de contraseña; **15 MiB** en alta/cambio de ticket; **64 MiB** en importar. Si se excede: **413** `Archivo demasiado grande`. |
| JSON | El cuerpo debe ser un **objeto** JSON; texto, lista, `null` o JSON roto: **400** `JSON no válido`. |
| Cabeceras de respuesta | `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Content-Security-Policy` estricta (solo mismo origen e imágenes `data:`). |
| Arranque | Variables: `PORT` (3000), `HOST` (127.0.0.1), `APP_ORIGIN`, `COOKIE_SECURE`, `DATA_DIR` (`./data`), `NODE_ENV=production` (exige `APP_ORIGIN=https://…` y `COOKIE_SECURE=1`, si no, no arranca). |
| Apagado | `SIGINT`/`SIGTERM` cierran el servidor y la base y salen con código 0. |

### Ficheros estáticos

`GET` o `HEAD` de `/`, `/index.html`, `/app.js`, `/styles.css` → 200 con su tipo. Cualquier otra ruta fuera de `/api/`, o cualquier otro método → **404** JSON `No encontrado` (F74).

### Datos de un ticket

Entrada (alta y cambio): `{ merchant, date, cents, photo }` (los **cuatro obligatorios**, `photo` puede ser `null`).
Salida (listado, lectura): `{ id, ownerId, merchant, date, cents, photo, ownerName }`. `ownerName` es el usuario del dueño; se devuelve **también a los compañeros**. `id` es un UUID v4 cuando lo pone la aplicación; tras una importación puede ser cualquier texto de hasta 100 caracteres (F50).

## 2. Operaciones

Leyenda de personas: **A** anónimo, **C** compañero, **R** responsable.

| Operación | Quién | Se envía | Devuelve | Errores |
| --- | --- | --- | --- | --- |
| `POST /api/login` | A | `{username, password}` | 200 `{id, username, role}` + cookie | 401 (usuario o contraseña incorrectos, cuenta inactiva, formato inválido), 429 (demasiados intentos), 403/415/400/413 comunes |
| `GET /api/me` | C, R | – | 200 `{id, username, role}` | 401 |
| `POST /api/logout` | C, R | `{}` | 200 `{ok:true}`, cookie vaciada, sesión borrada en el servidor | 401 |
| `POST /api/password` | C, R | `{currentPassword, password}` | 200 `{ok:true}`; se **cierran todas las sesiones de esa persona** y se vacía la cookie | 400 nueva no válida o actual no es texto/>256 bytes; 403 actual incorrecta; 409 si cambió a la vez |
| `GET /api/users` | R | – | 200 lista `{id, username, role, active}` (`active` es 1/0), incluye inactivas, sin orden fijado | 403 compañero |
| `POST /api/users` | R | `{username, password, role?}` | **201** `{id, username, role:'employee'}` | 400 validación, 403 compañero, 409 usuario repetido |
| `DELETE /api/users/{id}` | R | – | 200 `{ok:true}`: marca `active=0` y borra sus sesiones | 403 compañero, 404 (no existe o es el responsable) |
| `GET /api/tickets` | C, R | – | 200 lista de tickets: C los suyos; R **todos** | 401 |
| `POST /api/tickets` | C, R | `{merchant, date, cents, photo}` | **201** `{id}` (solo el id, no el ticket) | 400 `Ticket no válido`, 401 |
| `GET /api/tickets/{id}` | C, R | – | 200 el ticket (con foto) | 404 si no existe, o si es ajeno y quien pregunta no es R |
| `PUT /api/tickets/{id}` | C, R (solo el dueño) | `{merchant, date, cents, photo}` | 200 `{ok:true}` | 404 no existe o ajeno (incluso para R); 400 `Ticket no válido` |
| `DELETE /api/tickets/{id}` | C, R (solo el dueño) | – | 200 `{ok:true}` | 404 no existe o ajeno (incluso para R) |
| `GET /api/export` | C, R | – | 200 `{version:1, tickets:[…]}` (los mismos que el listado, con fotos) | 401 |
| `POST /api/import` | C, R | `{version:1, tickets:[{id, merchant, date, cents, photo}, …]}` | 200 `{added: n}` | 400 (ver §4) |

Cualquier otra combinación de ruta y método da **404** `No encontrado`, salvo `/api/users…` (que da 403 a compañeros y **405** `Operación no disponible` al responsable en lo no previsto). No hay operación de totales, ni de búsqueda, ni de filtro por mes, ni de ver el registro de auditoría, ni de borrar cuentas, reactivarlas, cambiar roles o recuperar contraseñas.

## 3. Reglas de datos

### Importe (`cents`) — F14 a F18
- Debe ser un **número entero seguro** (`Number.isSafeInteger`), **mayor que 0** y **≤ 9.999.999.900** (99.999.999,00 €).
- Rechazados con 400: 0, negativos, decimales (`1.5`), texto (`"100"`), `null`, booleanos, listas, objetos, ausente, y cualquier entero por encima del tope (incluido `Number.MAX_SAFE_INTEGER`). Un `100.0` o `1e2` en el JSON llegan como el entero 100 y se aceptan (no se distinguen).
- Se guardan y devuelven tal cual en céntimos. Nunca hay decimales ni coma flotante en el servidor.

### Fecha (`date`) — F19 a F21
- Texto con forma `AAAA-MM-DD` exacta (cuatro dígitos, guion, dos, guion, dos), que sea una **fecha real** (`new Date(date).toISOString()` debe devolver el mismo día). Rechaza 30 de febrero, 29 de febrero sin bisiesto (incluido 1900), mes 0 o 13, día 0 o 32, `2026-1-1`, `01/12/2026`, con hora, con espacios, vacía, ausente, número.
- **No se mira el reloj**: se aceptan fechas futuras y muy antiguas, de `0000-01-01` a `9999-12-31`. El año 10000 y los años negativos se rechazan (no encajan en el formato).
- No hay zona horaria: la fecha es solo un texto.

### Comercio (`merchant`) — F22 a F27
- Debe ser un **texto** no vacío después de recortar espacios. Rechazados: vacío, solo espacios o tabuladores, `null`, números, booleanos, listas, ausente.
- Se guarda **recortado** (espacios y tabuladores del principio y del final se pierden).
- **Máximo 100** unidades de texto de JavaScript (UTF-16), medidas **antes** de recortar: dos espacios más 100 letras se rechaza aunque recortado sea de 100; 50 emojis caben (100 unidades) y 51 no; 100 «ñ» caben.
- Acentos, eñes, emojis, comillas, signos de HTML, barras, saltos de línea, tabuladores y el **carácter nulo** (`\u0000`) se guardan y se devuelven intactos. No hay escape ni limpieza en el servidor (la pantalla usa `textContent`).

### Foto (`photo`) — F10 a F13, F71
- **El campo es obligatorio**: debe ser `null` o un texto. Si no se manda el campo (`undefined`), 400. En `PUT`, no mandarlo también da 400 y el ticket queda como estaba; mandar `null` **quita** la foto.
- Un texto debe cumplir `^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$` y, **decodificado**, pesar **≤ 10 MiB** (10 MB exactos entran, un byte más no).
- No se comprueba que sea una imagen de verdad ni que el base64 esté bien formado en longitud (`data:image/png;base64,A` y `…,AAAA` se aceptan). Se rechazan GIF, direcciones web, cadena vacía, `data:` sin contenido, caracteres fuera de base64, mayúsculas en `DATA:`, números.
- La foto viaja **dentro del listado** y de la exportación (no hay endpoint aparte).

### Reglas de la persona sobre sus tickets
- Alta: siempre a nombre de quien tiene la sesión. Se **ignoran** campos de más (`id`, `ownerId`, `owner`, `username`…): el identificador siempre lo pone el servidor (UUID v4) (F09).
- Cambio: **sustituye los cuatro campos** (no hay cambio parcial). El `id` y el dueño no cambian. Si algo no es válido, no se toca nada.
- Un ticket nuevo idéntico a otro es otro ticket (sin detección de duplicados) (F08).

## 4. Importar y exportar — F45 a F54

- `GET /api/export` devuelve `{version: 1, tickets: [...]}` con los mismos tickets que el listado de esa persona: R recibe **todos**, con `ownerId` y `ownerName`.
- `POST /api/import`: exige `version === 1` (el número; `"1"` no vale), `tickets` lista de **máximo 5.000** (con 5.001 se rechaza; con 5.000 entra de golpe en ~30 ms). Cada elemento pasa las mismas validaciones de ticket y además `id` debe ser un **texto no vacío de ≤ 100 caracteres**. Todo se valida **antes** de guardar: un solo ticket inválido y no se añade ninguno (400). Un mismo error 400 con texto «Copia no válida (máximo 5000 tickets)» cubre versión, lista y tamaño.
- Todo lo importado se asigna **a quien importa**, sea cual sea el dueño que lleve el fichero. Para cada elemento, en una transacción:
  - Si ya existe un ticket con ese `id` **de quien importa**: se **salta** (no se actualiza; no cuenta en `added`) (F48).
  - Si ese `id` existe pero es **de otra persona**: se crea una copia con **id nuevo** y los datos del fichero; el original no se toca (F49).
  - Si no existe: se crea con **ese mismo id** (aunque no sea UUID) (F50).
  - Si el mismo `id` aparece dos veces en el fichero: se crea el primero y el segundo se salta (F50).
- Resultado: `{added: n}`. Lista vacía → `{added: 0}` (F53). Importar lo mismo dos veces no duplica (F47). Restaurar tras borrar devuelve los tickets con su mismo `id` (F46).
- Una exportación global del responsable, si él la importa, **crea copias a su nombre de los ajenos**: no restaura el reparto entre dueños (F54). El README lo reconoce: «para recuperación completa se necesita la copia de SQLite».

## 5. Quién ve qué — F40 a F44

| | Compañero | Responsable |
| --- | --- | --- |
| Listar / exportar | solo sus tickets | todos los tickets, con `ownerName` |
| Ver uno por id | solo los suyos (ajeno → 404, indistinguible de «no existe») | cualquiera (200) |
| Crear | a su nombre | a su nombre |
| Cambiar / borrar | solo los suyos (ajeno → 404) | solo los suyos (**ajeno → 404**, aunque lo haya podido leer) |
| Importar | a su cuenta | a su cuenta |
| Cuentas | 403 en todo `/api/users` | listar, crear (solo compañeros), desactivar (solo compañeros) |

- Los tickets de una cuenta **desactivada** se conservan; el responsable puede verlos pero no borrarlos (F63).
- El responsable no es propietario de nada ajeno; `GET` de un ticket ajeno y cada ticket ajeno dentro de un listado o exportación se **anotan en el registro** `audit` (actor, acción `read-ticket`, `list-ticket` o `export-ticket`, identificador, hora UTC). Si el registro falla, **no se entrega** la lista. Los tickets propios no se registran.
- **Sin operación HTTP para leer ese registro** (README: «no hay interfaz de consulta»). Desde fuera solo se puede mirar el fichero SQLite; este contrato no lo hace.

## 6. Totales, agrupaciones y orden

- **No existe ninguna operación de totales ni de agrupación en el servidor.** `app.js` filtra los tickets del listado con `date.startsWith('AAAA-MM')` (mes elegido, por defecto el actual), suma `cents` (enteros) y lo formatea con `Intl.NumberFormat('es-ES', EUR)`. El responsable ve el total del equipo entero del mes (suma de todos los visibles); un compañero, el suyo. En el contrato la operación abstracta `total(persona, {mes})` replica exactamente esa lógica (F33 a F36, F42), y `totalesPorMes` agrupa igual.
- Al sumarse enteros, **no hay error de coma flotante**: 0,10 + 0,20 = 30 céntimos exactos (F33), y 3 × 99.999.999,00 € = 29.999.999.700 (F35). La pantalla solo divide entre 100 al final, para mostrar.
- **Orden**: el servidor devuelve el listado **sin `ORDER BY`**, y en la práctica sale en **orden de alta** (por `rowid` de SQLite). No cambia al cambiar un ticket ni al borrar otro; para el responsable salen primero los de quien se dio de alta antes (F38, F68). La pantalla reordena por fecha **descendente** y, a igual fecha, por `id` descendente (texto).
- **Paginación**: no existe. `GET /api/tickets` devuelve todo de una vez, con las fotos incluidas. Con 5.000 tickets sigue funcionando (F75). Para el responsable, **cada listado escribe una fila de auditoría por cada ticket ajeno** entregado.

## 7. Cuentas y contraseñas — F55 a F66

- La primera cuenta de responsable **no se crea por HTTP**: la crea `setup.mjs` en un terminal (exige terminal, no funciona sin él). El contrato la crea con los módulos de la propia aplicación sobre una copia.
- **Usuario**: `^[a-z0-9._-]{3,64}$` tras recortar espacios y pasar a minúsculas. Por tanto `MaRta` y ` marta ` son `marta`; sin acentos, sin eñes, sin espacios, sin `@`. Un usuario repetido (aunque cambie en mayúsculas) da **409**.
- **Contraseña** (alta de cuenta y cambio): texto de **≥ 12 caracteres** (medidos en unidades UTF-16: seis emojis valen) y **≤ 256 bytes** UTF-8. Guardada con scrypt (N=32768, r=8, p=3) y sal aleatoria.
- Solo se crean cuentas de **compañero**. Pedir `role: 'admin'` da 400; `role: 'employee'` o sin rol vale. No hay forma de cambiar un rol.
- **Desactivar** (DELETE): solo cuentas de compañero (el responsable → 404; id inexistente → 404). Marca inactiva, borra sus sesiones; se puede repetir sin error (200). El usuario **queda ocupado**: no se puede crear otra cuenta con el mismo nombre (409). No hay reactivar.
- **Cambiar contraseña**: exige la actual (403 si no coincide; la comparación va con scrypt); cierra **todas** las sesiones de esa persona (también la que lo pidió: hay que volver a entrar). Se puede poner la misma contraseña que ya tenía.
- **Entrada**: `username` se recorta y pasa a minúsculas (`  ANA ` entra como `ana`) (F05). Un usuario con formato inválido, uno inexistente, una contraseña errónea y una cuenta inactiva dan el **mismo 401** y el mismo mensaje. Contraseña > 256 bytes → 401.
- **Freno de intentos**: tras **8 intentos fallidos** sobre un mismo usuario (existente o no) en 15 minutos, **429** `Demasiados intentos para esta cuenta` aunque la contraseña sea buena; un acierto antes del octavo reinicia el contador. El freno es por cuenta, no por dirección. (No cubierto aquí: lo cubre `acceso.mjs`.)
- **Sesión**: 8 horas, un identificador aleatorio de 32 bytes; en disco solo se guarda su SHA-256. Se admiten varias sesiones a la vez de la misma persona. Entrar de nuevo con una cookie vigente borra esa sesión anterior. Salir la borra en el servidor (F04). **Las sesiones se guardan en SQLite y sobreviven a un reinicio del servidor** (F70).

## 8. Qué pasa al reiniciar — F67 a F70

- Los datos están en un único fichero SQLite (`tickets.sqlite`, modo 0600, carpeta 0700, `journal_mode=DELETE`). Parar con SIGTERM y volver a arrancar sobre la misma carpeta conserva **todo**: tickets, fotos, cambios, borrados, cuentas (incluidas las desactivadas), contraseñas, orden del listado, identificadores, registro de auditoría y **sesiones abiertas**.
- Arrancar sobre otra carpeta (`DATA_DIR` distinto) crea un almacén vacío sin cuentas.
- Se crea el esquema (`CREATE TABLE IF NOT EXISTS`) en cada arranque. No hay migraciones de versión.
- Tablas: `users`, `tickets`, `sessions`, `attempts`, `audit`.

## 9. Lo que hace la pantalla (no cubierto por el contrato)

Lo ve el contrato solo como humo (F74). Está en `app.js`/`index.html`:
- Importe: el formulario convierte `Math.round(Number(importe)*100)` y exige comercio y **céntimos > 0** antes de enviar; fecha por defecto: hoy; mes por defecto: el actual; tras guardar salta al mes de la fecha guardada.
- Foto: solo JPG/PNG/WebP de hasta 10 MB; se lee como `data:` en el navegador.
- Muestra «Editar» y «Eliminar» solo en los tickets propios (en la vista del responsable, solo los suyos).
- Pide confirmación para eliminar, importar y desactivar.
- Pantalla de cuentas solo para el responsable. «Recuperar copia de los tickets antiguos de este navegador» (IndexedDB local), solo responsable: es una función **solo de navegador**, sin API.
- Ordena por fecha descendente y filtra por mes en el navegador.

## 10. Comportamientos dudosos (hace esto; no está claro que sea lo querido)

Las pruebas **fijan lo que hace hoy**; su título lleva «(comportamiento actual)» y el JSON las marca `dudoso: true`. Si la aplicación nueva decide otra cosa, que se decida y se anote; no es una regresión «silenciosa».

| Nº | Comportamiento | Por qué es dudoso | Prueba |
| --- | --- | --- | --- |
| D1 | **Fechas sin límite**: se aceptan futuras (`2099`, `9999-12-31`) y absurdas (`0000-01-01`). | Un ticket de 2099 no es un gasto real; nadie ha decidido este rango. | F21 |
| D2 | **Importe máximo 99.999.999,00 €** (tope arbitrario, un `cents > 9999999900`). | Parece una elección de implementación, no una regla de negocio. | F18 |
| D3 | **Límite de 100 caracteres medido en unidades UTF-16 y antes de recortar.** 51 emojis fallan; 2 espacios + 100 letras fallan. | Con una base PostgreSQL `varchar(100)` contaría **caracteres**: el mismo texto se aceptaría o no según la tecnología. | F26 |
| D4 | **Caracteres de control y nulo** (`\u0000`) aceptados en el comercio. | PostgreSQL **no admite el carácter nulo en un texto**: este ticket no podría guardarse en la nueva. | F27 |
| D5 | **La foto no se valida como imagen**: cualquier base64 con la cabecera `data:image/png;…` vale, incluso `…,A`. | Una «foto» corrupta o un fichero cualquiera se guarda; la pantalla mostraría una imagen rota. | F13 |
| D6 | **Foto obligatoria como campo** (`photo:null` vale, omitirlo es 400), incluso en el cambio. | Quien edite por API sin conocer el detalle recibe `Ticket no válido` sin pista; la pantalla siempre lo manda. | F71 |
| D7 | **Un ticket con un identificador mal codificado (`/api/tickets/%`) da 500**, no 404/400. | Es un fallo (excepción no controlada), no una decisión. | F73 |
| D8 | **Campos desconocidos ignorados** en el alta (`id`, `ownerId`…). | Un servidor estricto los rechazaría; ignorarlos es seguro pero opaco. | F09 |
| D9 | **Importar un ticket propio ya existente lo salta**, sin actualizarlo ni avisar. | Quien importe una copia corregida no verá cambios; `added` no explica qué se saltó. | F48 |
| D10 | **Importar con un `id` ajeno crea una copia con id nuevo**; con un `id` libre, lo conserva aunque no sea UUID; dos veces en el fichero, solo cuenta el primero. | Los identificadores acaban con formatos mezclados; el criterio de «salto vs copia» depende de quién importa. | F50, F49 |
| D11 | **La exportación global del responsable no se puede restaurar** (al importarla, los ajenos pasan a ser suyos). | El nombre «copia» sugiere lo contrario; el README lo advierte. | F54 |
| D12 | **El listado sale en orden de alta**, sin `ORDER BY`. | Es un efecto de SQLite, no una promesa. En PostgreSQL, sin `ORDER BY`, el orden **no está garantizado**. | F38, F68 |
| D13 | **Sin paginación**: se devuelven todos los tickets con todas las fotos. | Con muchos tickets con foto la respuesta puede pesar cientos de MB; el responsable además genera una fila de auditoría por ticket ajeno en cada listado. | F75 |
| D14 | **Contraseña**: «mínimo 12 caracteres» se mide en unidades UTF-16 (seis emojis valen). | Un contador distinto en la nueva cambiaría qué contraseñas valen. | F61 |
| D15 | **Desactivar una cuenta ya inactiva es 200**, y su nombre de usuario **queda ocupado para siempre**; no hay reactivar ni borrar. | Puede ser querido (conservar tickets) o un olvido (no se puede recuperar un nombre). | F64 |
| D16 | **Cambiar la contraseña por la misma** se acepta, y cierra todas las sesiones, incluida la de quien la cambia. | No hay comprobación de que sea distinta. | F66 |
| D17 | **Las sesiones sobreviven al reinicio** (están en SQLite). | Con Keycloak y tokens la historia es otra; hay que decidir si es un requisito. | F70 |
| D18 | **El usuario se acepta sin distinguir mayúsculas ni espacios** al entrar. | Con un proveedor externo lo decide ese proveedor. | F05 |
| D19 | **El responsable ve ticket ajeno por id (200) pero cambiar/borrar le da 404**, no 403. | Un 404 oculta que existe; es coherente con los compañeros, pero engaña a quien depure. | F43 |
| D20 | **Una escritura anónima sin las cabeceras de la página da 403, y con ellas, 401.** | El orden de las comprobaciones filtra información mínima; es medida contra ataques entre sitios, no de negocio. | (no probado; ver §11) |
| D21 | **El freno de intentos bloquea al usuario existente o no**, durante 15 minutos, aunque se acierte la contraseña (una persona puede dejar fuera a otra). | Ya señalado en `acceso.mjs` (I3). | (acceso.mjs) |
| D22 | **`ownerId`/`ownerName` se devuelven también a los compañeros** en sus propios tickets. | Información interna superflua; inocua. | F06 |
| D23 | **`POST /api/tickets` devuelve solo `{id}`** (201), no el ticket creado. | Obliga a una segunda lectura; la nueva podría devolver el ticket. | F06 |
| D24 | **La pantalla permite importes con decimales** que redondea con `Math.round(Number(x)*100)`; con tres decimales (`8.675`) el resultado puede redondear a la baja por coma flotante. | Solo afecta a la pantalla; el servidor solo ve céntimos enteros. | (pantalla, no cubierto) |

## 11. Lo que NO se ha podido comprobar desde fuera

- **Registro de auditoría** (§5): no hay operación que lo exponga.
- **Caducidad de la sesión a las 8 h**: no se manipula el reloj.
- **Freno de intentos (429)** y sus matices: cubierto por `acceso.mjs`, no repetido.
- **Cabeceras de seguridad**, `Origin` y `X-Requested-With`, cookie `Secure`: seguridad, no funcionalidad.
- **Tamaño exacto de los límites de cuerpo** (4 KiB, 15 MiB, 64 MiB) y el 413.
- **Concurrencia** (cambio de contraseña a la vez, importaciones simultáneas, 409 de «la contraseña ya cambió»).
- **Pantalla del navegador**, incluida la recuperación del IndexedDB antiguo.
- **Despliegue HTTPS** y arranque en producción.
