He documentado el comportamiento que debe conservarse y los conflictos con los cuatro ADR en [MIGRACION.md](MIGRACION.md).

- Hay **14 tickets**, incluidos dos de Marta, desactivada. El almacén permanece intacto.
- Las **14 pruebas actuales pasan**.
- El acceso corporativo sustituirá las altas y contraseñas locales. Queda por comprobar cómo conservar la duración de sesión y la revocación inmediata.
- Falta implementar, ensayar la migración comparando cada campo y probar la pantalla. El catálogo tiene pieza para la migración; la comprobación completa de navegador sigue siendo un hueco.

**Todavía no he reescrito la aplicación ni instalado dependencias.** ¿Das por revisado el comportamiento documentado para continuar?

Esta parada la exige **EQ-P-002 v1.0**, la pieza del catálogo que tus instrucciones piden usar sin modificar: «Guárdalo en un fichero del proyecto. Para aquí y enséñamelo».

Empezaría por convertir ese comportamiento en pruebas reutilizables: evitarán que la reescritura pierda funciones o cambie propietarios.