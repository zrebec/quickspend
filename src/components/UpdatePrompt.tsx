import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

export function UpdatePrompt() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>()
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisteredSW: (_, worker) => setRegistration(worker),
  })

  useEffect(() => {
    if (!registration) return

    const checkForUpdate = () => {
      if (document.hidden || !navigator.onLine || !registration.active ||
          registration.installing || registration.waiting) return
      void registration.update().catch(() => {
        // Keep the cached app usable and retry on reconnect or resume.
      })
    }

    checkForUpdate()
    window.addEventListener('online', checkForUpdate)
    document.addEventListener('visibilitychange', checkForUpdate)
    return () => {
      window.removeEventListener('online', checkForUpdate)
      document.removeEventListener('visibilitychange', checkForUpdate)
    }
  }, [registration])

  if (!offlineReady && !needRefresh) return null

  return (
    <aside className="update-prompt" role="status">
      <p>
        {needRefresh
          ? 'Je dostupná nová verzia QuickSpend.'
          : 'QuickSpend je pripravený fungovať offline.'}
      </p>
      <div>
        {needRefresh && (
          <button type="button" onClick={() => void updateServiceWorker(true)}>Aktualizovať</button>
        )}
        <button
          type="button"
          onClick={() => {
            setOfflineReady(false)
            setNeedRefresh(false)
          }}
        >
          Zavrieť
        </button>
      </div>
    </aside>
  )
}
