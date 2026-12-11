# Web PWA: usar Goat en el iPhone

La versión web es una PWA instalable, pensada para el gimnasio: **sin red y sin
cuentas de desarrollador**. Se publica en GitHub Pages en:

**https://samrdx.github.io/goat/**

## Instalar en el iPhone

1. Abrí la URL en **Safari** en el iPhone. Es el camino probado: otros
   navegadores de iOS también ofrecen «Agregar a pantalla de inicio» en
   versiones recientes, pero la instalación desde Safari es la que se verifica.
2. Tocá **Compartir**.
3. Elegí **Agregar a pantalla de inicio** y confirmá.

La app queda con ícono propio y abre a pantalla completa (manifest `standalone`,
meta tags `apple-mobile-web-app-*`, `viewport-fit=cover`). El `start_url` y el
`scope` del manifest son relativos, así todo resuelve bajo `/goat/`.

## Offline

Al primer uso online, el service worker (`public/sw.js`) precarga todo el build:
HTML, chunks, fuentes, fotos de ejercicios y el wasm de SQLite. Después de esa
carga:

- la app abre y navega entre rutas con la red apagada;
- los datos viven en OPFS (SQLite del navegador) y persisten entre recargas;
- una versión nueva del build reemplaza la caché anterior en la próxima visita
  online con red.

## Probar el modo avión

Las fotos de ejercicios no se precargan con el build: el worker las descarga
en segundo plano después de activar y reintenta las que falten en cada
apertura de la app. Por eso la prueba necesita una visita online antes de
cortar la red:

1. Abrí la app instalada **con red** y dejála en primer plano cerca de un
   minuto (el worker llena la caché de fotos en segundo plano).
2. Activá el **modo avión**.
3. Abrí «Agregar ejercicio»: cada miniatura del catálogo tiene que verse.

La app pide las fotos a free-exercise-db porque `react-native-web` no resuelve
los assets empaquetados; el worker mapea ese pedido remoto a la foto local ya
cacheada, así que la misma imagen se sirve sin red. Si alguna miniatura falta,
abrí la app con red unos segundos y repetí la prueba: las fotos pendientes se
reintentan en cada apertura hasta completar la lista.

Pendiente: la prueba en el iPhone es una verificación humana después del
deploy.

## Build y deploy

- `npm run build:web` exporta el cliente web con `GOAT_BASE_URL=/goat` (lo lee
  `app.config.js` y lo pasa a Expo como `experiments.baseUrl`), se niega a
  terminar si queda alguna URL absoluta fuera de `/goat/`
  (`scripts/check-dist-subpath.mjs`) y completa el manifiesto del service
  worker.
- El servidor de desarrollo (`npx expo start --web`) sirve desde la raíz y no
  lleva prefijo: solo el build de producción usa `/goat`.
- `.github/workflows/web-pages.yml` publica `dist/` en Pages con cada push a
  `main` (o a demanda). La primera vez hay que habilitar Pages en los ajustes del
  repo: **Source: GitHub Actions**.
