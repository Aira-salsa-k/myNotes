// Dipakai agar notifikasi bisa tampil di Chrome Android (lihat utils/reminder.js)
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const goalId = event.notification.data?.goalId;
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        if (clients.length === 0) {
          return self.clients.openWindow(
            goalId ? `/?goal=${encodeURIComponent(goalId)}` : "/"
          );
        }
        if (goalId) clients[0].postMessage({ type: "open-goal", goalId });
        return clients[0].focus();
      })
  );
});
