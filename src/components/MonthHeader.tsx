import { useRef, type Touch, type TouchEvent } from 'react'
import { formatCurrency } from '../domain'

interface MonthHeaderProps {
  month: string
  total: number
  remaining?: number
  onStep: (offset: number) => void
}

const monthFormat = new Intl.DateTimeFormat('sk-SK', { month: 'long', year: 'numeric' })

export function MonthHeader({ month, total, remaining, onStep }: MonthHeaderProps) {
  const [year, monthNumber] = month.split('-').map(Number)
  const label = monthFormat.format(new Date(year, monthNumber - 1, 1))
  const start = useRef<Touch | null>(null)

  const finishSwipe = (event: TouchEvent) => {
    const first = start.current
    start.current = null
    const last = event.changedTouches[0]
    if (!first || !last || first.identifier !== last.identifier || event.touches.length) return
    const dx = last.clientX - first.clientX
    const dy = last.clientY - first.clientY
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5) onStep(dx < 0 ? 1 : -1)
  }

  return (
    <header
      className="month-card"
      onTouchStart={({ touches }) => { start.current = touches.length === 1 ? touches[0] : null }}
      onTouchCancel={() => { start.current = null }}
      onTouchEnd={finishSwipe}
    >
      <div className="month-switcher">
        <button className="icon-button" type="button" onClick={() => onStep(-1)} aria-label="Predchádzajúci mesiac">‹</button>
        <strong aria-live="polite">{label}</strong>
        <button className="icon-button" type="button" onClick={() => onStep(1)} aria-label="Nasledujúci mesiac">›</button>
      </div>
      <div className="month-totals">
        <div>
          <p id="spent-label">Spolu za mesiac</p>
          <output aria-labelledby="spent-label">{formatCurrency(total)}</output>
        </div>
        {remaining !== undefined && (
          <div>
            <p id="remaining-label">Zostáva zaplatiť</p>
            <output aria-labelledby="remaining-label">{formatCurrency(remaining)}</output>
          </div>
        )}
      </div>
    </header>
  )
}
