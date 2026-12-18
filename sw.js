// عامل الخدمة: يخزّن التطبيق كاملًا عند أول فتح ليعمل دون إنترنت
const CACHE = 'liyaqa-v4';
const FONTS = 'liyaqa-fonts-v1';
const ASSETS = ['./', './index.html', './css/style.css', './js/i18n.js', './js/exercises.js', './js/exercises-en.js', './js/poses.js', './js/muscles.js', './js/planner.js', './js/app.js',
  './manifest.webmanifest', './icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== FONTS).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);

  // خطوط Google: من الذاكرة أولًا (لا تتغير)، وتُحفظ عند أول تحميل
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then((c) => c.match(e.request).then((r) => r || fetch(e.request).then((res) => { c.put(e.request, res.clone()); return res; }))));
    return;
  }
  if (url.origin !== location.origin) return; // روابط YouTube وغيرها تحتاج إنترنت

  // ملفات التطبيق: الشبكة أولًا ليصل أي تحديث، والذاكرة عند انقطاع الاتصال
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))));
});
