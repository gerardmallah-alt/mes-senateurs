// Ancien service worker de l'app web en JavaScript.
// Les navigateurs qui avaient installé l'ancienne version du site chargent ce fichier à la place :
// il vide les anciennes copies, se désinscrit, puis recharge la page pour afficher la nouvelle app.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const nom of await caches.keys()) await caches.delete(nom);
    await self.registration.unregister();
    for (const client of await self.clients.matchAll({ type: 'window' })) client.navigate(client.url);
  })());
});
