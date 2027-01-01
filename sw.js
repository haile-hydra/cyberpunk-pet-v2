const CACHE = 'cyberpunk-pet-v2-23';
const ASSETS = [
  './index.html',
  './css/style.css',
  './css/cyberpunk.css',
  './css/pet.css',
  './css/game.css',
  './css/acessivel.css',
  './privacidade.html',
  './js/i18n.js',
  './js/matrix.js',
  './js/pet.js',
  './js/game.js',
  './js/audio.js',
  './js/petview.js',
  './js/minigames.js',
  './js/llm.js',
  './js/ai.js',
  './js/simulator.js',
  './js/ui.js',
  './js/main.js',
  './manifest.webmanifest',
  './assets/images/fundos/banheiro.webp',
  './assets/images/fundos/cozinha.webp',
  './assets/images/fundos/play.webp',
  './assets/images/fundos/quarto.webp',
  './assets/images/icon-192.png',
  './assets/images/icon-512.png',
  './assets/images/icon-maskable-192.png',
  './assets/images/icon-maskable-512.png',
  './assets/images/apple-touch-icon.png',
  './assets/images/logo-pet.webp',
  './assets/images/icons/alimentar.webp',
  './assets/images/icons/banho.webp',
  './assets/images/icons/brincar.webp',
  './assets/images/icons/conversar.webp',
  './assets/images/icons/dormir.webp',
  './assets/images/icons/jogos.webp',
  './assets/images/icons/loja.webp',
  './assets/images/icons/missoes.webp',
  './assets/images/pets/dragao/adulto.webp',
  './assets/images/pets/alien/adulto-apaixonado.webp',
  './assets/images/pets/alien/adulto-bravo.webp',
  './assets/images/pets/alien/adulto-dormindo.webp',
  './assets/images/pets/alien/adulto-feliz.webp',
  './assets/images/pets/alien/adulto-fome.webp',
  './assets/images/pets/alien/adulto-triste.webp',
  './assets/images/pets/alien/adulto.webp',
  './assets/images/pets/alien/bebe-apaixonado.webp',
  './assets/images/pets/alien/bebe-bravo.webp',
  './assets/images/pets/alien/bebe-dormindo.webp',
  './assets/images/pets/alien/bebe-feliz.webp',
  './assets/images/pets/alien/bebe-fome.webp',
  './assets/images/pets/alien/bebe-neutro.webp',
  './assets/images/pets/alien/bebe-triste.webp',
  './assets/images/pets/alien/bebe.webp',
  './assets/images/pets/alien/jovem-apaixonado.webp',
  './assets/images/pets/alien/jovem-bravo.webp',
  './assets/images/pets/alien/jovem-dormindo.webp',
  './assets/images/pets/alien/jovem-feliz.webp',
  './assets/images/pets/alien/jovem-fome.webp',
  './assets/images/pets/alien/jovem-triste.webp',
  './assets/images/pets/alien/jovem.webp',
  './assets/images/pets/alien/lendario-apaixonado.webp',
  './assets/images/pets/alien/lendario-bravo.webp',
  './assets/images/pets/alien/lendario-dormindo.webp',
  './assets/images/pets/alien/lendario-feliz.webp',
  './assets/images/pets/alien/lendario-fome.webp',
  './assets/images/pets/alien/lendario-triste.webp',
  './assets/images/pets/alien/lendario.webp',
  './assets/images/pets/dragao/adulto-apaixonado.webp',
  './assets/images/pets/dragao/adulto-bravo.webp',
  './assets/images/pets/dragao/adulto-dormindo.webp',
  './assets/images/pets/dragao/adulto-feliz.webp',
  './assets/images/pets/dragao/adulto-fome.webp',
  './assets/images/pets/dragao/adulto-triste.webp',
  './assets/images/pets/dragao/bebe-apaixonado.webp',
  './assets/images/pets/dragao/bebe-bravo.webp',
  './assets/images/pets/dragao/bebe-dormindo.webp',
  './assets/images/pets/dragao/bebe-feliz.webp',
  './assets/images/pets/dragao/bebe-fome.webp',
  './assets/images/pets/dragao/bebe-neutro.webp',
  './assets/images/pets/dragao/bebe-triste.webp',
  './assets/images/pets/dragao/bebe.webp',
  './assets/images/pets/dragao/jovem-apaixonado.webp',
  './assets/images/pets/dragao/jovem-bravo.webp',
  './assets/images/pets/dragao/jovem-dormindo.webp',
  './assets/images/pets/dragao/jovem-feliz.webp',
  './assets/images/pets/dragao/jovem-fome.webp',
  './assets/images/pets/dragao/jovem-triste.webp',
  './assets/images/pets/dragao/jovem.webp',
  './assets/images/pets/dragao/lendario-apaixonado.webp',
  './assets/images/pets/dragao/lendario-bravo.webp',
  './assets/images/pets/dragao/lendario-dormindo.webp',
  './assets/images/pets/dragao/lendario-feliz.webp',
  './assets/images/pets/dragao/lendario-fome.webp',
  './assets/images/pets/dragao/lendario-triste.webp',
  './assets/images/pets/dragao/lendario.webp',
  './assets/images/pets/gato/adulto-apaixonado.webp',
  './assets/images/pets/gato/adulto-bravo.webp',
  './assets/images/pets/gato/adulto-dormindo.webp',
  './assets/images/pets/gato/adulto-feliz.webp',
  './assets/images/pets/gato/adulto-fome.webp',
  './assets/images/pets/gato/adulto-triste.webp',
  './assets/images/pets/gato/adulto.webp',
  './assets/images/pets/gato/bebe-apaixonado.webp',
  './assets/images/pets/gato/bebe-bravo.webp',
  './assets/images/pets/gato/bebe-dormindo.webp',
  './assets/images/pets/gato/bebe-feliz.webp',
  './assets/images/pets/gato/bebe-fome.webp',
  './assets/images/pets/gato/bebe-neutro.webp',
  './assets/images/pets/gato/bebe-triste.webp',
  './assets/images/pets/gato/bebe.webp',
  './assets/images/pets/gato/jovem-apaixonado.webp',
  './assets/images/pets/gato/jovem-bravo.webp',
  './assets/images/pets/gato/jovem-dormindo.webp',
  './assets/images/pets/gato/jovem-feliz.webp',
  './assets/images/pets/gato/jovem-fome.webp',
  './assets/images/pets/gato/jovem-triste.webp',
  './assets/images/pets/gato/jovem.webp',
  './assets/images/pets/gato/lendario-apaixonado.webp',
  './assets/images/pets/gato/lendario-bravo.webp',
  './assets/images/pets/gato/lendario-dormindo.webp',
  './assets/images/pets/gato/lendario-feliz.webp',
  './assets/images/pets/gato/lendario-fome.webp',
  './assets/images/pets/gato/lendario-triste.webp',
  './assets/images/pets/gato/lendario.webp',
  './assets/images/pets/robo/adulto-apaixonado.webp',
  './assets/images/pets/robo/adulto-bravo.webp',
  './assets/images/pets/robo/adulto-dormindo.webp',
  './assets/images/pets/robo/adulto-feliz.webp',
  './assets/images/pets/robo/adulto-fome.webp',
  './assets/images/pets/robo/adulto-triste.webp',
  './assets/images/pets/robo/adulto.webp',
  './assets/images/pets/robo/bebe-apaixonado.webp',
  './assets/images/pets/robo/bebe-bravo.webp',
  './assets/images/pets/robo/bebe-dormindo.webp',
  './assets/images/pets/robo/bebe-feliz.webp',
  './assets/images/pets/robo/bebe-fome.webp',
  './assets/images/pets/robo/bebe-neutro.webp',
  './assets/images/pets/robo/bebe-triste.webp',
  './assets/images/pets/robo/bebe.webp',
  './assets/images/pets/robo/jovem-apaixonado.webp',
  './assets/images/pets/robo/jovem-bravo.webp',
  './assets/images/pets/robo/jovem-dormindo.webp',
  './assets/images/pets/robo/jovem-feliz.webp',
  './assets/images/pets/robo/jovem-fome.webp',
  './assets/images/pets/robo/jovem-triste.webp',
  './assets/images/pets/robo/jovem.webp',
  './assets/images/pets/robo/lendario-apaixonado.webp',
  './assets/images/pets/robo/lendario-bravo.webp',
  './assets/images/pets/robo/lendario-dormindo.webp',
  './assets/images/pets/robo/lendario-feliz.webp',
  './assets/images/pets/robo/lendario-fome.webp',
  './assets/images/pets/robo/lendario-triste.webp',
  './assets/images/pets/robo/lendario.webp',
  './assets/images/pets/tamagotchi/adulto-apaixonado.webp',
  './assets/images/pets/tamagotchi/adulto-bravo.webp',
  './assets/images/pets/tamagotchi/adulto-dormindo.webp',
  './assets/images/pets/tamagotchi/adulto-feliz.webp',
  './assets/images/pets/tamagotchi/adulto-fome.webp',
  './assets/images/pets/tamagotchi/adulto-triste.webp',
  './assets/images/pets/tamagotchi/adulto.webp',
  './assets/images/pets/tamagotchi/bebe-apaixonado.webp',
  './assets/images/pets/tamagotchi/bebe-bravo.webp',
  './assets/images/pets/tamagotchi/bebe-dormindo.webp',
  './assets/images/pets/tamagotchi/bebe-feliz.webp',
  './assets/images/pets/tamagotchi/bebe-fome.webp',
  './assets/images/pets/tamagotchi/bebe-neutro.webp',
  './assets/images/pets/tamagotchi/bebe-triste.webp',
  './assets/images/pets/tamagotchi/bebe.webp',
  './assets/images/pets/tamagotchi/jovem-apaixonado.webp',
  './assets/images/pets/tamagotchi/jovem-bravo.webp',
  './assets/images/pets/tamagotchi/jovem-dormindo.webp',
  './assets/images/pets/tamagotchi/jovem-feliz.webp',
  './assets/images/pets/tamagotchi/jovem-fome.webp',
  './assets/images/pets/tamagotchi/jovem-triste.webp',
  './assets/images/pets/tamagotchi/jovem.webp',
  './assets/images/pets/tamagotchi/lendario-apaixonado.webp',
  './assets/images/pets/tamagotchi/lendario-bravo.webp',
  './assets/images/pets/tamagotchi/lendario-dormindo.webp',
  './assets/images/pets/tamagotchi/lendario-feliz.webp',
  './assets/images/pets/tamagotchi/lendario-fome.webp',
  './assets/images/pets/tamagotchi/lendario-triste.webp',
  './assets/images/pets/tamagotchi/lendario.webp'
];

self.addEventListener('install', (event) => {
  // Precache tolerante: cada asset é cacheado individualmente; um 404/erro de
  // rede em um arquivo não impede os demais de ficarem disponíveis offline.
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.all(ASSETS.map(asset => cache.add(asset).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  // Só apaga caches desta versão (v2 paralela); nunca toca nos caches da v1.
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k=>k.startsWith('cyberpunk-pet-v2-') && k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Network-first for navigation and external image generation; cache-first for local assets
  if (url.origin !== location.origin) return;
  // HTML/JS/CSS: network-first para correções de segurança chegarem a quem já
  // tem o PWA instalado; o cache só serve de fallback offline.
  const isNavigate = req.mode === 'navigate';
  const isCode = isNavigate || /\.(?:html|js|css)$/.test(url.pathname);
  if (isCode) {
    // Só a navegação do próprio index (raiz ou index.html) atualiza o cache
    // canônico ./index.html; outras navegações (ex.: privacidade.html) usam o
    // próprio cache (precache) como fallback offline, sem gravar por cima do index.
    const scopePath = new URL('./', self.location.href).pathname;
    const indexPath = new URL('./index.html', self.location.href).pathname;
    const isIndexNav = isNavigate && (url.pathname === scopePath || url.pathname === indexPath);
    event.respondWith(fetch(req).then(res => {
      if (res.ok) {
        if (isIndexNav) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('./index.html', copy));
        } else if (!isNavigate) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
      }
      return res;
    }).catch(() => isIndexNav
      ? caches.match('./index.html')
      : caches.match(req, { ignoreSearch: true })));
    return;
  }
  event.respondWith(caches.match(req).then(cached => cached || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => cached)));
});
