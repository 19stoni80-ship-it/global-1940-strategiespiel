// Global 1940 – Service Worker: zeigt Benachrichtigungen (du bist am Zug) und öffnet beim Antippen die Partie.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Global 1940', {
    body: d.body || '', tag: d.tag || 'g40', renotify: true, icon: '/img/icon-192.png', badge: '/img/icon-192.png',
    data: { url: d.url || '/spiel' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/spiel', self.location.origin);
  const id = url.searchParams.get('partie');
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = list.find(w => new URL(w.url).pathname.startsWith('/spiel'));
    if (c) { await c.focus(); if (id) c.postMessage({ g40open: +id }); return; }
    await self.clients.openWindow(url.href);
  })());
});
