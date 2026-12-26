import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { UpdatePrompt } from '../components/UpdatePrompt'

vi.mock('virtual:pwa-register/react', () => ({ useRegisterSW: vi.fn() }))

function mount(needRefresh = false, offlineReady = false) {
  const updateServiceWorker = vi.fn().mockResolvedValue(undefined)
  const setNeedRefresh = vi.fn()
  vi.mocked(useRegisterSW).mockReturnValue({
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, vi.fn()],
    updateServiceWorker,
  })
  const { unmount } = render(<UpdatePrompt />)
  const options = vi.mocked(useRegisterSW).mock.lastCall?.[0]
  const register = (registration: Partial<ServiceWorkerRegistration>) => {
    act(() => options?.onRegisteredSW?.('/quickspend/sw.js', registration as ServiceWorkerRegistration))
  }
  return { register, updateServiceWorker, setNeedRefresh, unmount }
}

describe('PWA updates', () => {
  afterEach(() => vi.restoreAllMocks())

  it('checks on startup, reconnect and resume without forcing activation', () => {
    const { register, updateServiceWorker, unmount } = mount()
    const update = vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValue(undefined)
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true)
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
    register({ active: {} as ServiceWorker, update })
    expect(update).toHaveBeenCalledOnce()
    hidden.mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    hidden.mockReturnValue(false)
    online.mockReturnValue(false)
    fireEvent(document, new Event('visibilitychange'))
    expect(update).toHaveBeenCalledOnce()
    online.mockReturnValue(true)
    fireEvent(window, new Event('online'))
    fireEvent(document, new Event('visibilitychange'))
    expect(update).toHaveBeenCalledTimes(3)
    expect(updateServiceWorker).not.toHaveBeenCalled()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    unmount()
    fireEvent(window, new Event('online'))
    expect(update).toHaveBeenCalledTimes(3)
  })

  it('offers a waiting update even when the offline notification is also set', () => {
    const { register, updateServiceWorker } = mount(true, true)
    const update = vi.fn()
    register({ active: {} as ServiceWorker, waiting: {} as ServiceWorker, update })
    expect(update).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('Je dostupná nová verzia QuickSpend.')
    expect(updateServiceWorker).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Aktualizovať' }))
    expect(updateServiceWorker).toHaveBeenCalledWith(true)
  })

  it('allows dismissal without reloading or activating the update', () => {
    const { setNeedRefresh, updateServiceWorker } = mount(true)
    fireEvent.click(screen.getByRole('button', { name: 'Zavrieť' }))
    expect(setNeedRefresh).toHaveBeenCalledWith(false)
    expect(updateServiceWorker).not.toHaveBeenCalled()
  })
})
