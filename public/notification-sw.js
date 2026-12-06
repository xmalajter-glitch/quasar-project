// Imported by the generated service worker (quasar.config.js -> extendPWAGenerateSWOptions)
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const channelId = event.notification.data?.channelId

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      if (windows.length > 0) {
        const client = await windows[0].focus()
        client.postMessage({ type: 'open-channel', channelId })
      } else {
        await self.clients.openWindow(channelId ? `/?channel=${channelId}` : '/')
      }
    })()
  )
})
