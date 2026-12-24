// Cache simple, même principe que Nebula Sky : l'appli et ses modèles restent disponibles hors réseau.
// Page d'accueil : réseau d'abord, pour qu'une nouvelle version s'affiche dès son arrivée.
// Le reste : réponse immédiate depuis le cache, mise à jour en arrière-plan.
// CACHE est remplacé à chaque compilation (vite.config.js) : l'ancien cache est alors effacé.
const CACHE = 'dinosaures-0.12.0-my1skjq0';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.startsWith('dinosaures-')).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Sons : le lecteur demande des morceaux (Range) ; on laisse le navigateur s'en charger.
  if (req.headers.has('range')) return;
  // La requête réseau part tout de suite ; son écriture dans le cache est rattachée à l'événement
  // (waitUntil), pour que le navigateur n'arrête pas le service worker avant la fin.
  const reseau = fetch(req).then(async (res) => {
    if (res.ok) await (await caches.open(CACHE)).put(req, res.clone());
    return res;
  });
  e.waitUntil(reseau.catch(() => {}));
  e.respondWith((async () => {
    const cached = await caches.match(req, { cacheName: CACHE });
    // Page d'accueil et liste des actualités : la version du réseau d'abord.
    if (req.mode === 'navigate' || req.url.endsWith('/actus.json')) return reseau.catch(() => cached || Response.error());
    return cached || reseau.catch(() => Response.error());
  })());
});
