# Web de ExBoarD — exboardgaming.com

Página oficial de **ExBoarD** (streamer y gamer). Se publica sola en
[exboardgaming.com](https://exboardgaming.com) con Cloudflare: cada commit
en este repo actualiza la web, y el contador de seguidores se refresca
cada hora sin tocar nada a mano.

## Estructura del proyecto

```
exboard-web/
├── index.html                  ← la página (solo HTML: enlaza css/ y js/)
├── css/
│   └── styles.css              ← todos los estilos (identidad neón cian→violeta)
├── js/
│   ├── main.js                 ← botón volver arriba + filtro de noticias
│   ├── counter.js              ← contador de seguidores (lee counts.json)
│   └── downloads.js            ← lista de descargas que se muestran en la web
├── assets/
│   └── hero-bg.webp            ← imagen de fondo de la portada
├── downloads/
│   └── README.md               ← aquí van los archivos para la comunidad
├── counts.json                 ← seguidores por red + total (automático)
├── scripts/
│   └── update_counts.py        ← lee las cifras públicas de cada red
└── .github/workflows/
    └── update-counts.yml       ← corre el script cada hora y commitea
```

- `counts.json` se queda en la raíz a propósito: lo leen `js/counter.js`,
  `scripts/update_counts.py` y el workflow horario. Si una red falla al
  leer sus cifras, se conserva el último valor bueno.
- Sin framework ni build: Cloudflare sirve los archivos tal cual.

## Agregar una descarga para la comunidad

1. Sube el archivo a la carpeta `downloads/` (nombres sin espacios ni
   acentos, p. ej. `mi-programa-v1.zip`).
2. En `js/downloads.js` agrega una entrada al arreglo `DOWNLOADS`
   (nombre, descripción, versión, tamaño y `file: "downloads/..."`).
   Hay un ejemplo comentado en ese archivo.
3. Commit: la tarjeta aparece sola en la sección **Descargas**.

## Publicación (ya conectada)

Cloudflare está conectado a este repo (Workers & Pages → proyecto
`exboard-web`, comandos `npx wrangler deploy --assets . --name exboard-web
--compatibility-date 2026-12-08`). Los dominios `exboardgaming.com` y
`www.exboardgaming.com` apuntan a ese proyecto. No hay que subir archivos
a mano a Cloudflare: basta commitear aquí.

## Panel admin y tienda

- Panel: https://exboardgaming.com/admin/ (Sveltia CMS, compatible con Decap CMS).
- Para entrar: botón **Sign In with Token**. Crea un token personal en GitHub
  (Settings → Developer settings → Fine-grained tokens) con acceso **solo a
  este repo** y permiso **Contents: Read and write**, y pégalo en el panel.
  Queda guardado en tu navegador. No hace falta servidor OAuth.
- Desde el panel editas: **Textos** (data/content.json), **Descargas**
  (data/downloads.json, archivos en downloads/) y **Tienda**
  (data/products.json, fotos en assets/products/).
- Al guardar, se hace commit a `main` y Cloudflare republica solo (~1 min).
- Opcional a futuro: login con botón de GitHub (OAuth) desplegando gratis el
  proxy sveltia-cms-auth en Cloudflare Workers y agregando `base_url` en
  admin/config.yml.
