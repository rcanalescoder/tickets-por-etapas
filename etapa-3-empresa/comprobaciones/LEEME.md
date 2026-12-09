# Contrato funcional de «Mis tickets»

Un solo fichero Node sin dependencias (`contrato.mjs`, Node ≥ 22.13) que prueba la aplicación **desde fuera, por HTTP**, y comprueba que hace lo que debe. Pasa contra la aplicación vieja (JavaScript + SQLite) y contra las nuevas (Java + Spring Boot + PostgreSQL + Keycloak) cambiando **solo el adaptador**. Lo que la vieja hace está descrito en [`inventario.md`](inventario.md).

Complementa a `acceso.mjs` (etapa anterior), que prueba el acceso entre cuentas a fondo. Aquí cada regla de acceso solo tiene una comprobación de humo (F43).

## Cómo se ejecuta

```
node contrato.mjs --adaptador vieja --app <carpeta de la aplicación> --salida resultados/vieja.json --texto resultados/vieja.txt
```

- Copia la carpeta de la aplicación a un directorio temporal (no la toca), crea a Roberto (responsable), Ana y Luis (compañeros) con contraseñas de prueba, arranca el servidor en un puerto libre y ejecuta las comprobaciones F01… en orden. Código de salida: 0 si no hay ninguna `mal`.
- Cada comprobación sale `bien`, `mal` (con `esperado` y `llegó`) o `no-aplica` (con el motivo). Las que **fijan un comportamiento dudoso** llevan «(comportamiento actual)» en el título y `dudoso: true` en el JSON: si fallan contra la nueva aplicación, no es necesariamente una regresión; es una decisión pendiente (ver §10 del inventario).
- Salida: texto por pantalla (y en `--texto`) y JSON (`--salida`): `{adaptador, fecha, resumen, comprobaciones: [{id, titulo, resultado, dudoso?, esperado?, llego?, motivo?}]}`.

### Contra una aplicación nueva (Java + PostgreSQL + Keycloak)

Requisitos: el entorno de `../entorno` arrancado (PostgreSQL en `localhost:55432`, Keycloak en `localhost:8081`), Java, el puerto **8080 libre** (Keycloak solo admite redirecciones a `http://localhost:8080/*`) y la aplicación ya construida (`<app>/target/tickets-2.0.0.jar`; el adaptador no construye nada ni escribe en la carpeta de la aplicación: lanza el jar con una carpeta de trabajo temporal).

```
docker exec empresa-ejemplo-postgres-1 createdb -U tickets contrato_a      # base NUEVA y vacía; el esquema lo crean las migraciones de la aplicación
node contrato.mjs --adaptador adaptadores/ronda-a.mjs --app <carpeta de la aplicación> \
     --base jdbc:postgresql://localhost:55432/contrato_a \
     --salida resultados/ronda-a.json --texto resultados/ronda-a.txt
docker exec empresa-ejemplo-postgres-1 dropdb -U tickets contrato_a        # para repetir: borrar y volver a crear
```

- `--adaptador` acepta `vieja` o la ruta a un módulo `.mjs` que exporte `crearAdaptador(opciones)` (o `export default`). Recibe todas las opciones de la línea de órdenes (`--app`, `--base`, `--datos`…) más `personas` (las claves de prueba).
- Una pasada tarda unos 10 s (dos arranques de la JVM incluidos). Cada pasada debe hacerse sobre una base recién creada: las comprobaciones no la limpian entera (borran solo los tickets de las tres personas; el registro de consultas y las personas se acumulan), y así las dos pasadas son comparables.
- **Huella de los datos migrados.** La aplicación escribe cuando se la consulta (crea la fila de la persona al entrar y apunta en `audit` cada consulta de Roberto a tickets ajenos; si el registro falla, no entrega datos). Por eso la huella **no se saca sobre la base real**, sino sobre una copia:

```
docker exec empresa-ejemplo-postgres-1 createdb -U tickets huella_a
docker exec empresa-ejemplo-postgres-1 sh -c 'pg_dump -U tickets -d tickets | psql -q -U tickets -d huella_a'
node contrato.mjs --adaptador adaptadores/ronda-a.mjs --app <carpeta> --base jdbc:postgresql://localhost:55432/huella_a \
     --modo huella --huella resultados/huella-ronda-a.json
docker exec empresa-ejemplo-postgres-1 dropdb -U tickets huella_a
```
  Comparar el campo `digest` con el de `resultados/huella-partida.json` (la de antes de migrar).

### Migración de datos

```
node contrato.mjs --adaptador vieja --app <carpeta> --modo sembrar --datos <carpeta-de-datos> --huella huella-vieja.json
# … migrar la carpeta de datos a la nueva aplicación …
node contrato.mjs --adaptador adaptadores/ronda-a.mjs --app <…> --base <url jdbc> --modo huella --huella huella-nueva.json   # ver arriba: sobre una copia de la base
diff huella-vieja.json huella-nueva.json     # o comparar el campo «digest»
```

`sembrar` crea las tres personas y 12 tickets fijos (importes con céntimos, acentos, emojis, comillas, fechas repetidas, dos fotos) y escribe la **huella**: por dueño, número de tickets, suma exacta en céntimos y lista ordenada de `[fecha, céntimos, texto, huella-de-la-foto]`, más un `digest` (SHA-256). La huella no depende de los identificadores ni del orden. `--modo huella` hace solo la huella de lo que ya hay (exige `--datos` para la vieja). Desde código: `import { sembrar, huellaDeDatos, crearAdaptador } from './contrato.mjs'`.

## Las dos capas

**Arriba, las comprobaciones.** Hablan solo con operaciones abstractas, que devuelven `{ok, estado, datos, error}`:
`entrar`, `salir`, `yo`, `guardarSesion`/`usarSesion`, `crearTicket`, `listarTickets`, `verTicket`, `cambiarTicket`, `borrarTicket`, `total`, `exportar`, `importar`, `listarCuentas`, `crearCuenta`, `desactivarCuenta`, `cambiarClave`, `pagina`, y las de ciclo de vida `arrancar`, `parar`, `reiniciar`, `prepararPersonas`. Los tickets se pasan como `{id, comercio, fecha, centimos, foto, dueno, duenoId}`; los importes **siempre en céntimos enteros**.

**Abajo, un adaptador por aplicación** (`adaptadorVieja` en `contrato.mjs`; los nuevos, en `adaptadores/`): traduce cada operación a HTTP.

## Cómo se escribe un adaptador nuevo

Es un fichero pequeño en `adaptadores/`. El modelo es `adaptadores/ronda-a.mjs` (unas 80 líneas); lo reutilizable (tarro de cookies, entrada por el flujo de navegador OIDC contra Keycloak, ficha CSRF, arranque y parada de un jar de Spring Boot, resultado normalizado) está en `adaptadores/comun-oidc.mjs`. Para una aplicación parecida solo cambian las rutas, los nombres de campos, las variables de entorno y las capacidades.

1. **Regla de oro: el adaptador solo traduce.** No arregla, no reintenta para tapar fallos, no normaliza errores. Si una operación no existe en la aplicación nueva, devuelve el estado HTTP real y la comprobación sale «mal» (no «no aplica»). Las traducciones permitidas son de forma: rutas, nombres de campos, cómo se entra y las cabeceras que manda la propia página (Origin, CSRF). Si la aplicación ofrece dos rutas para lo mismo, la de su página (`app.js`).
2. Ciclo de vida: `arrancar`/`parar`/`reiniciar` (reiniciar **conserva los datos**: misma base) y `prepararPersonas` (con Keycloak, nada que crear: las personas ya existen en el reino).
3. `entrar(persona, {clave?, usuario?})`: flujo de navegador en un tarro de cookies nuevo; contraseña mala o usuario inexistente → `ok: false`, estado 401. Devuelve `datos: {id, usuario, rol: 'responsable'|'companero'}`. `salir`, `guardarSesion` y `usarSesion` trabajan sobre el tarro de la aplicación.
4. Resto de operaciones: traducir rutas y campos (los tickets se pasan como `{id, comercio, fecha, centimos, foto, dueno, duenoId}`; si la API nueva usa euros, la conversión va aquí). Si la aplicación no tiene operación de totales, `total` se calcula como lo hace su pantalla (filtrar el listado por mes y sumar), igual que en `adaptadorVieja`.
5. Declarar `capacidades` con sinceridad. Con Keycloak la norma de la empresa (ADR de identidad) prohíbe cuentas y contraseñas en la aplicación: `cuentasPropias: false` y `cambioDeClave: false` (esas comprobaciones salen «no aplica» con su motivo). `sesionSobreviveReinicio`, `usuarioFlexible` y `crudo` no las quita la norma: se declaran `true` y se ejecutan, salga lo que salga.
6. El módulo **no debe importar `contrato.mjs`** (ciclo de módulos con espera, se queda colgado): lo que necesite de allí llega por `opciones` (por ejemplo `personas`).
7. Las diferencias se revisan una a una: o se arregla la aplicación o se decide y se anota que el comportamiento cambia (y la comprobación se retira o se ajusta de forma explícita, no en silencio).

Los identificadores de las comprobaciones (F01…) se asignan por orden de aparición: **no reordenar ni borrar**; las nuevas, al final.

## Qué NO cubre

- **La pantalla en el navegador** (`app.js`, `index.html`, `styles.css`): solo hay un humo de la página de inicio (F74). Ni el formato de importes, ni el filtro por mes en pantalla, ni la recuperación del almacén antiguo del navegador.
- **Rendimiento y carga**: solo hay una prueba de volumen de 5.000 tickets (F75), sin medir tiempos.
- **Seguridad a fondo**: el acceso entre cuentas tiene solo humo aquí (F43); intentos repetidos, cabeceras, cookie `Secure`, protección entre sitios, cifrado de contraseñas y permisos de disco están en `acceso.mjs` o no se han probado.
- **Caducidad de sesión a las 8 horas, concurrencia, registro de auditoría** (no hay operación HTTP que lo lea) y **despliegue HTTPS**. Ver §11 del inventario.
