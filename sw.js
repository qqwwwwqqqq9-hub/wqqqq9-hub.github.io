// رفيق - Service Worker (GitHub Pages). غيّر رقم النسخة V عند كل تحديث للملفات.
const V = 'rafeeq-v1';
const FONTS = 'rafeeq-fonts';
const CORE = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== V && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);

  // فتح الصفحة: الشبكة أولاً، وإذا تأخرت أكثر من 3 ثواني أو انقطعت نستخدم النسخة المحفوظة
  if (r.mode === 'navigate') {
    const net = fetch(r).then((res) => {
      if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put('index.html', cp)); }
      return res;
    });
    const wait = new Promise((ok) => setTimeout(() => ok(null), 3000));
    e.respondWith(
      Promise.race([net, wait])
        .then((x) => x || caches.match('index.html'))
        .then((x) => x || net)
        .catch(() => caches.match('index.html'))
    );
    return;
  }

  // ملفات الموقع: من الذاكرة فوراً وتتحدث بالخلفية
  if (u.origin === location.origin) {
    e.respondWith(
      caches.match(r).then((hit) => {
        const upd = fetch(r).then((res) => {
          if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put(r, cp)); }
          return res;
        }).catch(() => hit);
        return hit || upd;
      })
    );
    return;
  }

  // الخطوط
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open(FONTS).then((c) =>
        c.match(r).then((hit) => {
          const upd = fetch(r).then((res) => {
            if (res.ok || res.type === 'opaque') c.put(r, res.clone());
            return res;
          }).catch(() => hit);
          return hit || upd;
        })
      )
    );
  }
});
