// Service worker: aplicația merge și fără internet, iar la fiecare deschidere ia versiunea nouă de pe server.
const CACHE = "talantul-v39";
const CORE = [
  "./", "index.html", "css/app.css", "css/system.css", "css/journey.css", "css/library.css", "css/journey-test.css", "css/journey-board.css", "css/village.css",
  "js/theme.js", "js/config.js", "js/engine.js", "js/story-progress.js", "js/talents.js", "js/prizes.js", "js/village.js", "js/app.js", "js/data/bank_sam.js", "js/data/bank_nt.js",
  "js/data/bank_extra.js", "js/data/bank_extra2.js", "js/data/bank_extra3.js", "js/data/book_verses.js", "js/data/bank_extra4.js", "js/data/book_practice.js", "js/data/verses.js", "js/data/apocalipsa.js", "js/data/ghid_meta.js",
  "manifest.webmanifest", "icons/icon-192.png", "img/logo-mark.svg", "img/agape-full.svg", "img/agape-full-dark.svg", "img/logo-mark-white.svg", "img/talents-jar.webp", "img/talents-jar-full.webp"
];
const FONTS = [
  "fonts/story.css", "fonts/baloo-2-latin-wght-normal.woff2", "fonts/baloo-2-latin-ext-wght-normal.woff2", "fonts/literata-latin-wght-normal.woff2", "fonts/literata-latin-ext-wght-normal.woff2",
  "fonts/fonts.css", "fonts/inter-latin-wght-normal.woff2", "fonts/inter-latin-ext-wght-normal.woff2",
  "fonts/instrument-serif-latin-400-normal.woff2", "fonts/instrument-serif-latin-ext-400-normal.woff2",
  "fonts/instrument-serif-latin-400-italic.woff2", "fonts/instrument-serif-latin-ext-400-italic.woff2"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([...CORE, ...FONTS])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("talantul-v") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request; const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return; // Supabase etc. merg direct
  e.respondWith(fetch(req).then(res => {
    if (res.ok) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}));
    }
    return res;
  }).catch(async () => {
    const cache = await caches.open(CACHE);
    const response = await cache.match(req, {ignoreSearch: true});
    return response || (req.mode === "navigate" && await cache.match("index.html")) || Response.error();
  }));
});
