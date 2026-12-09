# Entorno corporativo de ejemplo

Lo que «la empresa» le da a cualquier proyecto nuevo: una base de datos y un sitio donde se inicia sesión. La aplicación se construye contra esto, no lo trae consigo.

## Las dos piezas

**PostgreSQL** es la base de datos. En una empresa es un servicio gestionado y compartido: alguien se encarga de copias de seguridad, actualizaciones y permisos. Una aplicación con su propio fichero (por ejemplo SQLite) deja todo eso sin resolver, y cada equipo lo resuelve a su manera.

**Keycloak** es el proveedor de identidad: el único sitio donde se guardan personas, contraseñas y roles. La aplicación no guarda contraseñas; redirige a Keycloak (protocolo OpenID Connect), Keycloak identifica a la persona y devuelve a la aplicación un token firmado con quién es y qué roles tiene. Así hay una sola cuenta corporativa, una sola política de contraseñas y un solo sitio donde dar de baja a alguien.

## Uso

```
./arrancar.sh        # levanta ambos y espera a que estén listos (la primera vez descarga imágenes)
node comprobar.mjs   # verifica base de datos, OIDC, las tres personas y el flujo de navegador
./parar.sh           # para, conservando los datos
./parar.sh --borrar  # para y borra también los volúmenes
```

Requiere Docker en marcha y Node 18 o superior (`comprobar.mjs` no tiene dependencias).

## Datos para una aplicación Spring Boot

| Qué | Valor |
|---|---|
| URL JDBC | `jdbc:postgresql://localhost:55432/tickets` |
| Usuario / contraseña BD | `tickets` / `tickets-prueba-2026` |
| Issuer (`issuer-uri`) | `http://localhost:8081/realms/empresa` |
| Client id | `tickets` |
| Client secret | `secreto-tickets-prueba-2026` |
| Redirección que debe usar la app | `http://localhost:8080/login/oauth2/code/keycloak` (registro llamado `keycloak`) |
| Consola de Keycloak | `http://localhost:8081` — `admin` / `admin-prueba-2026` |

```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:55432/tickets
    username: tickets
    password: tickets-prueba-2026
  security:
    oauth2:
      client:
        registration:
          keycloak:
            client-id: tickets
            client-secret: secreto-tickets-prueba-2026
            scope: openid
        provider:
          keycloak:
            issuer-uri: http://localhost:8081/realms/empresa
```

### Personas de prueba

| Usuario | Contraseña | Roles |
|---|---|---|
| `roberto` | `prueba-Roberto-2026!` | `gastos-todos`, `gastos-propios` |
| `ana` | `prueba-Ana-2026-xyz!` | `gastos-propios` |
| `luis` | `prueba-Luis-2026-xy!` | `gastos-propios` |

`gastos-todos` significa ver los gastos de todos; `gastos-propios`, solo los propios. Los roles llegan en el claim `roles` (lista de cadenas), tanto en el token de identidad como en el de acceso. La clave de la persona es `preferred_username`. El cliente permite también «direct access grants», para que un juego de pruebas pida tokens con usuario y contraseña sin navegador.

## Versiones fijadas (7 de diciembre de 2026)

- PostgreSQL **19.0** (`postgres:19.0`, lo que traía `latest`)
- Keycloak **26.8.2** (`quay.io/keycloak/keycloak:26.8.2`)
- Proyecto de compose: `empresa-ejemplo`. Puertos del anfitrión: 55432 (PostgreSQL) y 8081 (Keycloak).

## Qué NO es

No es producción. Los secretos están a la vista en este repositorio, Keycloak corre en modo desarrollo (`start-dev`, base de datos interna temporal, sin alta disponibilidad), no hay TLS (todo es `http`) y las personas son inventadas. Sirve para desarrollar y probar en local, nada más.
