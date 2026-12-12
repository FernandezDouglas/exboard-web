# Descargas para la comunidad

Aquí van los archivos y programas hechos por **ExBoarD** para la comunidad.
Todo lo que se suba a esta carpeta queda disponible en
`https://exboardgaming.com/downloads/<archivo>`.

## Cómo agregar una descarga

1. Sube el archivo a esta carpeta (`downloads/`). Usa nombres sin espacios
   ni acentos, por ejemplo `mi-programa-v1.zip`.
2. Abre `js/downloads.js` y agrega una entrada al arreglo `DOWNLOADS`
   (ahí hay un ejemplo comentado con nombre, descripción, versión, tamaño
   y ruta del archivo).
3. Haz commit. Cloudflare republica la web sola y la tarjeta de descarga
   aparece en la sección **Descargas** de la página.

## Notas

- GitHub acepta archivos de hasta 100 MB por la web; para programas más
  pesados conviene comprimirlos en `.zip` o usar otro alojamiento y enlazarlo
  desde `js/downloads.js` con la URL completa.
- Si actualizas un programa, sube el archivo nuevo y cambia la versión en
  `js/downloads.js`.
