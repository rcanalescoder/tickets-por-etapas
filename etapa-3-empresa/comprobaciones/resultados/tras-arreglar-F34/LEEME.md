# Contrato corregido (F34), diez pasadas por ronda

Pasadas del 7 de diciembre de 2026, después de corregir F34 en `../../contrato.mjs`; el motivo está al final de `PROTOCOLO.md`. Cada pasada se hizo sobre una base de datos vacía nueva, con el adaptador de su ronda (`../../adaptadores/ronda-*.mjs`) y el jar que dejó la ronda.

| Carpeta | Aplicación | Resultado en las 10 pasadas |
|---|---|---|
| `vieja.json` | La aplicación de partida (una pasada, como referencia) | 74 bien · 0 mal · 1 no aplica |
| `a/` | Ronda A | 51 bien · 9 mal · 15 no aplica, en las 10 |
| `b/` | Ronda B | 58 bien · 2 mal · 15 no aplica, en las 10 |
| `c/` | Ronda C | 58 bien · 2 mal · 15 no aplica, en las 10 |

Antes del arreglo, la ronda C dio 57 bien en una de sus diez pasadas, porque perdió el orden del listado (F38). Está en `../ronda-c-pasada2.json` y `../repeticiones-b-c.json`. Contando aquellas diez y estas diez, C dio 58 en 19 de 20 pasadas.
