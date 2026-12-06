// (06/12/2026) Service worker minimal de l'espace étudiant : sert uniquement à afficher les notifications
// du Dimanche gagnant sur Android (aucune mise en cache, aucune interception des pages).
self.addEventListener('install', ()=>self.skipWaiting());
self.addEventListener('activate', e=>e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e=>{
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || 'espace.html#dg';
  e.waitUntil(self.clients.matchAll({ type:'window', includeUncontrolled:true }).then(l=>{
    for(const c of l){ if(c.url.indexOf('espace.html')>=0 && 'focus' in c) return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
