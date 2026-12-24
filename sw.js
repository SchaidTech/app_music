const CACHE_NAME = 'app-musica-v86';
const APP_SHELL = [
  './index.html',
  './modulo-intervalos.html',
  './modulo-acordes-escalas.html',
  './modulo-tab.html',
  './modulo-cursos.html',
  './modulo-afinador.html',
  './modulo-metronomo.html',
  './metronomo.js',
  './metronomo.css',
  './afinador.js',
  './afinador.css',
  './ui.css',
  './modulo-desafio.html',
  './modulo-exercicio.html',
  './desafio.js',
  './desafio-ui.js',
  './exercicio.js',
  './desafio.css',
  './palco3d.js',
  './tabpdf.js',
  './fontes/pdf-fontes.json',
  './vendor/GLTFLoader.js',
  './mao/mao.glb',
  './fontes/outfit-500.woff2',
  './fontes/outfit-700.woff2',
  './fontes/jost-500.woff2',
  './fontes/jost-700.woff2',
  './fontes/barlow-semi-condensed-500.woff2',
  './fontes/barlow-semi-condensed-700.woff2',
  './dedilhado.js',
  './desafio/index.json',
  './desafio/dia-001.json',
  './desafio/dia-002.json',
  './desafio/dia-003.json',
  './desafio/dia-004.json',
  './modulo-diario.html',
  './diario.js',
  './diario-ui.js',
  './diario.css',
  './modulo-harmonia.html',
  './harmonia.js',
  './modulo-improviso.html',
  './improviso.js',
  './modulo-praticar.html',
  './estudo.css',
  './teoria.js',
  './voicing.js',
  './braco-longo.js',
  './pitch.js',
  './capas.js',
  './seletor.js',
  './plano.js',
  './style.css',
  './tema.css',
  './cursos.css',
  './tab.css',
  './nav.js',
  './braco.js',
  './escalas.js',
  './cordas.js',
  './diag.js',
  './violao.js',
  './acorde.js',
  './intervalos.js',
  './app.js',
  './fretboard.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

const CDNS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin && !CDNS.includes(url.hostname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    let cached = await cache.match(req);
    // resposta "opaca" (script/estilo sem CORS) não pode atender pedidos CORS (ex.: AudioWorklet do alphaTab): descarta
    if (cached && cached.type === 'opaque' && req.mode !== 'no-cors') cached = undefined;
    const net = fetch(req).then((res) => { if (res && (res.status === 200 || (res.type === 'opaque' && req.mode === 'no-cors'))) cache.put(req, res.clone()); return res; }).catch(() => null);
    if (cached){ event.waitUntil(net); return cached; }   // responde do cache e atualiza em segundo plano
    return (await net) || (req.mode === 'navigate' ? (await cache.match('./index.html')) : Response.error());
  })());
});
