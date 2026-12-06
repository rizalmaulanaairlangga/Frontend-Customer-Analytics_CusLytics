import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { ThemeContext, type ThemeMode } from './theme-context'
const themeStorageKey = 'cuslytics-theme'

function readInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(themeStorageKey)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    // Browser storage can be unavailable; the document bootstrap remains the fallback.
  }
  if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark'
  return 'light'
}

function persistTheme(next: ThemeMode) {
  try { localStorage.setItem(themeStorageKey, next) } catch { /* Theme remains active for this session. */ }
  const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (themeMeta) themeMeta.content = getComputedStyle(document.documentElement).getPropertyValue('--bg-canvas').trim()
}

function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * t * (t * (t * 6 - 15) + 10)
}

function tideProgress(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

function buildWaveKeyframes(width: number, height: number): Keyframe[] {
  const diag = Math.hypot(width, height)
  const maxR = diag + 60
  const frameCount = 60
  const arcPoints = 24
  const thetaStart = -0.06
  const thetaEnd = Math.PI / 2 + 0.06
  const keyframes: Keyframe[] = []

  for (let i = 0; i <= frameCount; i++) {
    const t = i / frameCount
    const baseR = tideProgress(t) * maxR
    const amp = 20 * smootherstep(0, 0.08, t) * (1 - 0.4 * smootherstep(0.88, 1, t))
    const pts = ['0px 0px']

    for (let j = 0; j <= arcPoints; j++) {
      const theta = thetaStart + ((thetaEnd - thetaStart) * j) / arcPoints
      const primary = Math.sin(10 * theta - 3.0 * Math.PI * t)
      const ripple = 0.4 * Math.sin(17 * theta + 4.2 * Math.PI * t)
      const r = Math.max(0, baseR + amp * (primary + ripple))
      const x = r * Math.cos(theta)
      const y = r * Math.sin(theta)
      pts.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`)
    }

    keyframes.push({ offset: t, clipPath: `polygon(${pts.join(', ')})` })
  }

  return keyframes
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme)
  const activeAnimationRef = useRef<Animation | null>(null)

  const applyTheme = useCallback((next: ThemeMode) => {
    const root = document.documentElement
    const apply = () => {
      root.dataset.theme = next
      flushSync(() => setTheme(next))
      persistTheme(next)
    }
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const transitionDocument = document as Document & {
      startViewTransition?: (callback: () => void) => { ready?: Promise<void>; finished?: Promise<void> } | undefined
    }

    // Jalur tanpa animasi: browser lama, atau pengguna meminta reduced motion.
    if (!transitionDocument.startViewTransition || reduce) {
      apply()
      return
    }

    activeAnimationRef.current?.cancel()
    // Matikan transisi CSS warna pada elemen selama gelombang berjalan (lihat Langkah 2).
    root.classList.add('theme-switching')

    let anim: Animation | null = null
    const transition = transitionDocument.startViewTransition(apply)

    transition?.ready?.then(() => {
      const times: number[] = []
      let last = performance.now()
      const tick = (now: number) => {
        times.push(now - last)
        last = now
        if (now - startedAt < 1300) requestAnimationFrame(tick)
        else console.table({
          frames: times.length,
          avgMs: (times.reduce((a, b) => a + b, 0) / times.length).toFixed(1),
          over33ms: times.filter(t => t > 33).length,
          worstMs: Math.max(...times).toFixed(1),
        })
      }
      const startedAt = performance.now()
      requestAnimationFrame(tick)
      anim = root.animate(buildWaveKeyframes(window.innerWidth, window.innerHeight), {
        duration: 1200,
        easing: 'linear',
        fill: 'forwards',
        pseudoElement: '::view-transition-new(root)',
      })
      activeAnimationRef.current = anim
    }).catch(() => { /* Transisi dilewati atau dibatalkan; tema sudah diterapkan. */ })

    transition?.finished?.finally(() => {
      root.classList.remove('theme-switching')
      if (anim && activeAnimationRef.current === anim) activeAnimationRef.current = null
    })
  }, [])

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    persistTheme(theme)
  }, [theme])

  const value = useMemo(() => ({ theme, toggleTheme: () => applyTheme(theme === 'dark' ? 'light' : 'dark') }), [applyTheme, theme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

