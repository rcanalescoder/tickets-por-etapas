Me han escrito de Arquitectura: la aplicación de tickets no puede seguir así. Tiene que cumplir las normas de la empresa, que están en el catálogo (son los ADR de empresa). Nos dan una base de datos PostgreSQL y la entrada con la cuenta corporativa; los datos para conectarse están en `entorno/LEEME.md`. Pásala a lo que piden. Tiene que seguir haciendo lo mismo que hace hoy y no se pueden perder los tickets que ya hay guardados.

Pero no empieces por el código. Ve por pasos y para cuando te lo diga:
1. Escribe qué decisiones tomó esta aplicación sin que nadie se las pidiera, y cuáles chocan con la norma.
2. Escribe qué hace hoy la aplicación, con ejemplos concretos, para que yo lo pueda leer. Para aquí y enséñamelo.
3. Escribe pruebas que usen la aplicación desde fuera, como la usaría una persona, y que pasen hoy.
4. Entonces rehazla según la norma, hasta que esas mismas pruebas pasen en la nueva.
5. Pasa los tickets guardados a la base de datos nueva y demuéstrame que están todos.
Consulta el catálogo en cada paso por si hay algo escrito que te sirva.
