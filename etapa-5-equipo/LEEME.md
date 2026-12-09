# Etapa 5: dos programadores mejoran una pieza del catálogo del equipo

Elena y Jorge son dos programadores simulados que mantienen la aplicación de tickets, cada uno con un agente (Codex). Los dos están conectados al catálogo del equipo. A Elena se le quedan cortas unas instrucciones reutilizables para el agente (una *skill*): las adapta en su proyecto y, con su permiso, su agente las manda al buzón del equipo. El administrador las compara con las originales, su agente prepara una versión para todo el equipo y una persona la aprueba. Mientras, Jorge choca con una norma de la empresa y su agente redacta una excepción con fecha de caducidad.

El ejercicio enseña el recorrido completo y los problemas que salieron por el camino. No mide si las instrucciones nuevas mejoran los resultados.

Empieza por [`RESUMEN.md`](RESUMEN.md): cuenta lo que pasó paso a paso y dónde se ve cada cosa. [`PROTOCOLO.md`](PROTOCOLO.md) es lo que se escribió antes de empezar, con lo que cambió al final y su fecha.

## Lo que hay aquí

- `peticiones/`: los mensajes de Elena (`e-*`), de Jorge (`j-*`) y del administrador (`a-*`), escritos antes de ver lo que haría el agente.
- `registro/elena/`, `registro/jorge/` y `registro/admin/`: un turno por petición, con la petición, la respuesta, los eventos en bruto y una línea de bitácora por turno. En Elena y Jorge, además, `fotos.bundle`: su carpeta de trabajo guardada como repositorio git, antes de empezar y después de cada turno.
- `capturas/`: la pantalla del administrador en cada paso y las novedades que ve Jorge al empezar su sesión siguiente.

## Referencias que no están en esta carpeta

El resumen y el protocolo son tal como se escribieron. Por eso algunas referencias apuntan a sitios que no están aquí:

- Las rutas de `artifacts/` y `changes/` son de los proyectos de Elena y Jorge. Están dentro de sus `fotos.bundle`: `git clone registro/elena/fotos.bundle /tmp/elena` y mira ahí.
- Las rutas de `admin/` y `ediciones/`, y el trabajo del administrador, son del repositorio del sistema, [conocimiento-agentico](https://github.com/rcanalescoder/conocimiento-agentico). Allí están las propuestas PR-0004 a PR-0006 y las ediciones 0.5.0 a 0.7.0 del catálogo del equipo.
- Los commits `2957854` y `ea79ee9` que cita el resumen son del repositorio de trabajo original, que no se publica. Para ver los estados guardados, usa los identificadores de `bitacora.jsonl`, que sí están en los bundles.
- Al publicar, los bundles se rehicieron para quitar una ruta con el nombre de usuario del ordenador; por eso sus commits tienen otros identificadores que en el trabajo original. La bitácora ya apunta a los nuevos.
