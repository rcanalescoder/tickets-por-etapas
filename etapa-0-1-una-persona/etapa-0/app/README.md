# Mis tickets

Aplicación sencilla de gastos personales, sin dependencias de ejecución externas.

## Uso

Ejecuta `npm run dev` y abre http://localhost:3000. Requiere Node.js y un navegador moderno. Puedes cambiar el puerto con la variable `PORT`.

Añade comercio, fecha, importe en euros y una foto opcional (JPG, PNG o WebP, hasta 10 MB). El selector de mes muestra sus tickets y el total. Puedes editar y eliminar cada entrada y ampliar su foto.

Los datos y las imágenes se conservan en IndexedDB en el navegador y origen utilizados. No se sincronizan entre dispositivos. Borrar los datos del navegador elimina los tickets. Exporta una copia JSON para conservarlos y usa Importar para recuperarlos. La importación conserva las entradas existentes que tengan el mismo identificador. La exportación incluye todos los meses y todas las fotos.

La interfaz se adapta a móvil y escritorio. Las fuentes de Google son opcionales; se usan fuentes del sistema si no están disponibles.

## Verificación

`npm run check` comprueba la sintaxis de JavaScript. El servidor arrancó correctamente. La comprobación HTTP quedó bloqueada por los permisos del entorno y la revisión interactiva queda pendiente porque el navegador de automatización no estaba disponible.
