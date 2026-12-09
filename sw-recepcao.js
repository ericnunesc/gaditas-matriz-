const CACHE = 'recepcao-v5';

self.addEventListener('install', e => { self.skipWaiting(); });

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Sempre busca da rede — sem cache de HTML para não travar atualizações
self.addEventListener('fetch', e => { });
