import type { InstallEvent } from '../useInstallPrompt'

export function InstallCard({ installed = false, installEvent = null, clearInstallEvent = () => {} }: {
  installed?: boolean
  installEvent?: InstallEvent | null
  clearInstallEvent?: () => void
}) {
  if (installed) return null

  return (
    <article className="transfer-card">
      <span className="card-icon" aria-hidden="true">⌂</span>
      <div>
        <h2>Pridať na plochu</h2>
        <p>Na iPhone otvor zdieľanie v prehliadači a vyber „Pridať na plochu“.
          Na Androide túto voľbu nájdeš v menu prehliadača. Potom aplikáciu spúšťaj z ikony.</p>
      </div>
      {installEvent && (
        <button className="button primary" type="button" onClick={() => {
          void installEvent.prompt().finally(clearInstallEvent)
        }}>Nainštalovať aplikáciu</button>
      )}
    </article>
  )
}
