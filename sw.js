const CACHE = 'haccp-v50';
const ASSETS = ['./', './index.html', './styles.css', './app.js', './content1.js', './content2.js', './content3.js', './content4.js', './content5.js', './content6.js', './content7.js', './content8.js', './content9.js', './content10.js', './content11.js', './content12.js', './content13.js', './content14.js', './manifest.webmanifest', './icon.svg', './forms-xlsx.js', './plan.js'];
self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
    event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
function isFresh(request, url) {
    if (request.mode === 'navigate') return true;
    return /\.(html|js|css)$/.test(url.pathname);
}
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin) return;
    if (isFresh(event.request, url)) {
        event.respondWith(fetch(event.request).then((response) => {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
            return response;
        }).catch(() => caches.match(event.request).then((hit) => hit || caches.match('./index.html'))));
        return;
    }
    event.respondWith(caches.match(event.request).then((hit) => hit || fetch(event.request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
        return response;
    }).catch(() => caches.match('./index.html'))));
});
