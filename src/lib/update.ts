import { registerSW } from 'virtual:pwa-register'

// Neue Versionen sofort übernehmen: bei jedem Öffnen nach Updates suchen und
// neu laden, aber nie mitten im Training oder in einem offenen Formular.
const busy = () => /\/training\/|\/bearbeiten$|\/neu$/.test(location.hash)

export function startUpdates() {
  let pending = false
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      pending = true
      apply()
    },
    onRegisteredSW(_url, reg) {
      if (!reg) return
      const check = () => { if (navigator.onLine) reg.update().catch(() => {}) }
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
      })
      setInterval(check, 30 * 60 * 1000)
    },
  })
  function apply() {
    if (pending && !busy()) void updateSW(true)
  }
  window.addEventListener('hashchange', apply)
}
