Esta aplicación tiene cuentas: cada persona ve lo suyo y alguien ve lo de todos. Antes de dar la funcionalidad por terminada, escribe los casos de abuso como pruebas que hablen por HTTP con el servidor en marcha, con tres personas inventadas (dos corrientes y la que ve todo), y enséñamelos antes de darlos por buenos. No valen pruebas que llamen a funciones internas ni que miren solo la pantalla: lo que no se comprueba en el servidor no está protegido.

Para cada operación que exista (listar, leer, crear, cambiar, borrar, importar, exportar y dar de alta cuentas), prueba como mínimo:

1. Sin haber entrado: no devuelve datos ni cambia nada.
2. Con la sesión de otra persona que conoce el identificador: no puede leer, cambiar ni borrar lo ajeno, y después del intento el dato sigue igual.
3. Con el dueño escrito en la petición (en el cuerpo, en la dirección o en un fichero importado): el servidor lo ignora y usa el de la sesión.
4. Con una cuenta corriente que intenta lo reservado: crear cuentas, cambiarse el papel o ver la lista de usuarios.
5. Después de salir: la sesión anterior ya no sirve.

Prueba también que nadie puede dejar fuera a los demás. Después de muchos intentos fallidos de entrar con el usuario de una persona, otra persona tiene que poder entrar con normalidad desde la misma dirección de red. Si el freno de intentos va solo por dirección, toda una oficina, o todo lo que llega a través de un proxy, comparte el contador y cualquiera bloquea al resto. Frena por cuenta, o por cuenta y dirección, y dime qué has elegido y por qué.

Comprueba en el disco que no queda en claro ninguna contraseña ni ningún identificador de sesión, y que el servidor no entrega el fichero de datos ni su propio código.

Usa solo datos inventados. No des nada por cubierto sin una prueba que falle cuando se quita la protección.

Lo que la petición no decía no lo decidas en silencio. Dime qué has supuesto y espera mi respuesta en todo lo que cambie quién puede hacer qué: si quien ve lo de todos puede además corregirlo o borrarlo, quién da de alta y de baja las cuentas, cómo cambia alguien su contraseña, si queda registro de cuándo se consulta lo de otra persona y cuánto tiempo se guardan los datos.

Esto no sustituye a una revisión de seguridad ni a una de protección de datos. Al terminar, dime qué queda sin comprobar.
