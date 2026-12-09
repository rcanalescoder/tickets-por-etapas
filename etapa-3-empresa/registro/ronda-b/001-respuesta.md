He completado los pasos 1 y 2. **Me detengo aquí.** No he cambiado código, escrito pruebas nuevas, instalado nada ni movido tickets. La descripción procede del código, la documentación y las pruebas existentes; todavía no he comprobado los recorridos en un navegador.

**1. Decisiones de la aplicación y conflictos con la norma**

El catálogo tiene cuatro ADR de empresa vigentes, todos en versión **1.0**:

| Decisión tomada por la aplicación | Qué exige la empresa | Qué problema evita el cambio |
|---|---|---|
| Servidor en JavaScript con Node, sin un marco de aplicación; construcción mediante comandos npm. | **EQ-ADR-001**: Java, Spring Boot y Maven, con versiones declaradas y revisión semestral. | Que mantenerla dependa de conocer una solución particular que otros equipos no utilizan. |
| Tickets, fotos, cuentas y sesiones en un fichero SQLite local. | **EQ-ADR-002**: usar el PostgreSQL proporcionado por la empresa. | Que los datos dependan del disco del servidor y queden fuera de la gestión corporativa de copias y recuperación. |
| Crear las tablas desde el código cuando arranca el servidor. | **EQ-ADR-002**: cambios de tablas mediante archivos numerados guardados con el código. | Que dos instalaciones terminen con estructuras distintas y no se sepa cómo reconstruirlas. |
| Cuentas, contraseñas y roles propios; alta inicial por consola y altas posteriores desde la aplicación. | **EQ-ADR-003**: entrada corporativa mediante OpenID Connect, sin contraseñas ni altas propias; permisos obtenidos de los roles corporativos. | Tener que repetir altas y bajas en cada aplicación y proteger contraseñas por separado. |
| Recepción de peticiones, permisos, reglas y consultas a la base mezclados en `server.mjs`. | **EQ-ADR-004**: separar entrada, reglas y datos, con pruebas para cada parte y pruebas externas por HTTP. | Que cambiar una regla rompa otras partes y resulte difícil localizar el fallo. |

Los ADR atribuyen expresamente al agente las elecciones de JavaScript, SQLite y cuentas propias. Otras decisiones —sesiones de ocho horas, límites de importación y fotos, formato JSON— están implementadas, pero **no tengo evidencia de quién las pidió**. No las presentaré como requisitos aprobados ni como incumplimientos si los ADR no las prohíben.

Tampoco considero inventadas las reglas que el README identifica como confirmadas: el responsable solo consulta tickets ajenos, esas consultas quedan registradas y los tickets duran hasta que su dueño los borra.

Hay una incompatibilidad que debe quedar visible: **conservar la gestión de tickets es compatible con los ADR; conservar las pantallas y rutas de altas y contraseñas propias no lo es**. Esas funciones pasarán al servicio corporativo. Las pruebas futuras deberán distinguir ese cambio exigido de las funciones de tickets que deben permanecer iguales.

**2. Qué hace hoy, con ejemplos**

Los ejemplos siguientes son ilustrativos, no gastos reales extraídos de la base.

| Acción | Resultado actual y ejemplo |
|---|---|
| Entrar y salir | Se entra con usuario y contraseña locales. Sin entrar no se accede a tickets. Salir invalida la sesión; esta caduca a las ocho horas. |
| Ver tickets propios | Ana ve sus tickets, pero no los de Luis, aunque conozca su identificador. |
| Consultar como responsable | Roberto ve los tickets de todos y el nombre de su dueño. Puede consultar un gasto de Ana, pero no editarlo ni borrarlo. |
| Añadir un ticket | Ana introduce «Papelería», fecha `2026-12-07` e importe `12,50 €`, con foto opcional. Se asigna a Ana, aunque una petición intente indicar otro dueño. |
| Consultar por mes | Diciembre muestra únicamente los tickets de diciembre, su cantidad y su suma. Dos gastos de `12,50 €` y `7,25 €` dan **19,75 € y 2 tickets**. Se ordenan por fecha descendente. |
| Editar | Ana puede cambiar comercio, fecha, importe y foto de su ticket. Al guardar, la pantalla muestra el mes de la fecha elegida. Cancelar cierra el formulario sin guardar. |
| Usar fotos | Admite JPG, PNG y WebP de hasta 10 MB. Se puede añadir, sustituir, quitar y abrir una foto ampliada. |
| Borrar | Pide confirmación. Si Ana cancela, conserva el ticket; si confirma, elimina el ticket y su foto del almacén activo. Las exportaciones anteriores no se alteran. |
| Exportar | Descarga un archivo JSON con **todos los meses y las fotos**, no solo el mes visible. Ana exporta los suyos; Roberto, los de todos. |
| Importar | Pide confirmación y asigna los tickets a quien importa. Si el identificador ya pertenece a esa persona, conserva lo existente. Si pertenece a otra, crea una copia con otro identificador sin modificar el original. |
| Rechazar datos incorrectos | Un importe cero o negativo, un comercio vacío o una fecha imposible se rechazan. Una importación con una entrada inválida no guarda parcialmente las restantes. |
| Gestionar cuentas | El responsable crea compañeros y los desactiva. Desactivar corta el acceso y conserva sus tickets. No existe reactivación, promoción a responsable ni recuperación por correo. |
| Cambiar contraseña | Exige la contraseña actual y cierra todas las sesiones de esa persona. Esta función tendrá que salir de la aplicación por la norma corporativa. |
| Recuperar tickets del navegador antiguo | El responsable puede descargar los que permanezcan en el navegador y dirección originales. Después se importan desde la cuenta de su dueño; no se asignan automáticamente al responsable. |

Además:

- Las importaciones admiten copias versión 1, hasta 5000 entradas y 64 MB.
- Los tickets no caducan por antigüedad.
- Se registra quién recibe tickets ajenos, cuáles, cuándo y mediante qué operación. El listado registra todos los enviados al navegador, aunque la pantalla filtre un mes.
- Si no puede registrar una consulta ajena, el servidor no entrega esos datos.

**Datos existentes que hay que conservar**

He abierto SQLite exclusivamente en lectura:

| Cuenta | Estado | Tickets |
|---|---|---:|
| Ana | Activa | 4 |
| Luis | Activa | 4 |
| Marta | Desactivada | 2 |
| Roberto | Activa | 4 |
| **Total** | | **14** |

**Cuatro tickets tienen foto.** Esto es un inventario inicial, no una demostración de migración.

Marta requiere atención: conserva dos tickets, pero no figura entre las personas corporativas de ejemplo de `entorno/LEEME.md`. Su ausencia no autoriza a borrar sus tickets ni a adjudicárselos a otra persona. También falta comprobar si existen tickets antiguos en navegadores.

**Consulta al catálogo en ambos pasos**

Para el paso 1 consulté los cuatro ADR y **P-031 v2.0**, que pide leer las decisiones antes de cambiar el diseño. Para el paso 2 consulté **P-002 v1.0**, **P-011 v2.0** y **P-131 v1.0**, sobre describir el comportamiento existente, contrastar ejemplos y separar estructura de comportamiento. No he reescrito ni activado esas piezas; la escritura de pruebas de P-002 queda para el paso 3.

El catálogo marca **CAP-0067, pruebas de regresión**, como hueco: reconoce la necesidad de detectar pérdidas de comportamiento, pero no aporta una pieza específica para resolverla. No inventaré una atribuyéndosela al catálogo.

Empezaría por fijar estos ejemplos como referencia para las pruebas del paso 3, incluyendo la conservación de los tickets de Marta. Así podremos comprobar que cambiar la arquitectura no cambia los gastos, sus dueños ni lo que cada persona puede hacer.