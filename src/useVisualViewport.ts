import { useLayoutEffect, useRef } from 'react'

export function useVisualViewport() {
  const shellRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const shell = shellRef.current
    const viewport = window.visualViewport
    if (!shell || !viewport) return

    // The keyboard can shrink and pan the visible area without changing 100dvh.
    const sync = () => {
      // Leave pinch zoom and panning to the browser.
      const zoomed = viewport.scale > 1
      shell.style.top = zoomed ? '' : `${viewport.offsetTop}px`
      shell.style.height = zoomed ? '' : `${viewport.height}px`
    }

    sync()
    viewport.addEventListener('resize', sync)
    viewport.addEventListener('scroll', sync)
    return () => {
      viewport.removeEventListener('resize', sync)
      viewport.removeEventListener('scroll', sync)
    }
  }, [])

  return shellRef
}
