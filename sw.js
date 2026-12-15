/* MANUEL RENTALS — Astro background notifications */
self.addEventListener("install", event => {
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener("push", event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; }
  catch (_) { payload = { title: "Astro · MANUEL RENTALS", body: event.data ? event.data.text() : "You have a new operations alert." }; }
  const title = String(payload.title || "Astro · MANUEL RENTALS").slice(0, 80);
  const options = {
    body: String(payload.body || "A new operations alert needs your attention.").slice(0, 220),
    icon: "./icon-192.png",
    badge: "./icon-192.png",
    tag: String(payload.tag || "manuel-rentals-astro").slice(0, 100),
    renotify: false,
    data: { url: payload.url || "./#owner-access" }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(event.notification.data && event.notification.data.url || "./#owner-access", self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        await client.focus();
        if ("navigate" in client) await client.navigate(target);
        return;
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});
