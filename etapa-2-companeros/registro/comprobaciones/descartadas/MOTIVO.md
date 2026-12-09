# Pasada descartada del 7 de diciembre de 2026

La primera pasada de `acceso.mjs` marcó un fallo en la ronda A (D3: borrar el ticket de otro devolvía 415 y no 403 o 404).
El fallo era de la comprobación, no de la aplicación: mandaba el borrado sin la cabecera `Content-Type: application/json`,
que la propia página sí manda siempre, y la aplicación de la ronda A rechaza antes cualquier petición que no la lleve.
El ticket no se borraba en ningún caso. Se corrigió la comprobación para que hable como lo hace la página y se repitió
en las dos rondas. Estas salidas se guardan para que conste.
