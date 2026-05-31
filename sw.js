const CACHE_NAME = 'osce-tracker-v1';

// Files to cache for offline use (adjust paths if needed)
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  // If you later add external CSS/JS files, include them here
];

// Install – pre-cache essential resources
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('[SW] Pre-caching files');
      return cache.addAll(PRECACHE_URLS);
    }).catch(err => {
      console.error('[SW] Pre-cache error:', err);
    })
  );
  self.skipWaiting(); // Activate immediately
});

// Activate – clean old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cache => {
          if (cache !== CACHE_NAME) {
            console.log('[SW] Deleting old cache:', cache);
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch – serve from cache first, then network
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      if (cachedResponse) {
        return cachedResponse; // Already cached – use it
      }
      // Not in cache – try network
      return fetch(event.request).then(networkResponse => {
        // Optionally cache new requests dynamically (here we only cache the HTML page)
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === 'basic'
        ) {
          const clonedResponse = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, clonedResponse);
          });
        }
        return networkResponse;
      }).catch(() => {
        // Offline fallback – you could return a custom offline page here
        return new Response('You are offline. Please connect to the internet.', {
          status: 503,
          statusText: 'Service Unavailable',
        });
      });
    })
  );
});