# Web de ExBoarD — exboardgaming.com

Página oficial de **ExBoarD** (streamer y gamer). Se publica sola en
[exboardgaming.com](https://exboardgaming.com) con Cloudflare Pages y el
contador de seguidores se actualiza cada hora sin tocar nada a mano.

## Qué hay aquí

- `index.html` — la página completa. Al cargar lee `counts.json` y actualiza
  el total y el desglose por red; si el archivo no carga, muestra las cifras
  escritas en la propia página como respaldo.
- `counts.json` — seguidores de TikTok, YouTube, Instagram y Kick + total.
- `scripts/update_counts.py` — lee las cifras de las páginas públicas de cada
  red (sin claves). Si una red falla, conserva el último valor bueno.
- `.github/workflows/update-counts.yml` — corre el script **cada hora**
  (y a mano desde la pestaña Actions) y commitea `counts.json` si cambió.
  Cada commit republica la web en Cloudflare automáticamente.

## Conectar a Cloudflare Pages (una sola vez)

1. En Cloudflare: **Workers & Pages → Create → Pages → Connect to Git**.
2. Autoriza GitHub y elige el repositorio **exboard-web**.
3. Framework preset: **None**. Build command: vacío. Output directory: `/`.
4. **Save and Deploy** y espera a que termine el primer despliegue.

## Mover los dominios al proyecto nuevo

El proyecto actual de subida manual se reemplaza por el conectado a Git:

1. En el proyecto **viejo**: Custom domains → quita `exboardgaming.com` y
   `www.exboardgaming.com`.
2. En el proyecto **nuevo**: Custom domains → **Set up a custom domain** →
   agrega `exboardgaming.com` y repite con `www.exboardgaming.com`.
3. Espera unos minutos a que Cloudflare active los certificados y abre
   https://exboardgaming.com para verificar.

A partir de ahí, cualquier cambio en este repo (noticias, diseño o el
contador horario) se publica solo en el dominio.
