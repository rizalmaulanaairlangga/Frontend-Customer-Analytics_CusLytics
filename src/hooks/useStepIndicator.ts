import { useLayoutEffect, useRef, type RefObject } from 'react'

export function useStepIndicator(
  navRef: RefObject<HTMLElement | null>,
  indicatorRef: RefObject<HTMLElement | null>,
  activeKey: string,
) {
  const animRef = useRef<Animation | null>(null)
  const lastRef = useRef<{ x: number; w: number } | null>(null)

  useLayoutEffect(() => {
    const nav = navRef.current
    const ind = indicatorRef.current
    if (!nav || !ind) return

    const active = nav.querySelector<HTMLElement>('[aria-current="step"], .is-current')
    if (!active) {
      ind.style.opacity = '0'
      return
    }
    ind.style.opacity = '1'

    const toX = active.offsetLeft
    const toY = active.offsetTop
    const toW = active.offsetWidth
    const toH = active.offsetHeight

    ind.style.top = `${toY}px`
    ind.style.height = `${toH}px`

    let fromX = lastRef.current?.x ?? toX
    let fromW = lastRef.current?.w ?? toW
    const previous = animRef.current
    if (previous) {
      fromX = ind.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft
      fromW = ind.offsetWidth || toW
      previous.cancel()
      animRef.current = null
    }
    lastRef.current = { x: toX, w: toW }
    ind.style.transform = `translateX(${toX}px)`
    ind.style.width = `${toW}px`

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (nav.scrollWidth > nav.clientWidth + 1) {
      const max = nav.scrollWidth - nav.clientWidth
      const left = Math.min(max, Math.max(0, toX + toW / 2 - nav.clientWidth / 2))
      if (typeof nav.scrollTo === 'function') nav.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' })
      else nav.scrollLeft = left
    }
    const dist = toX - fromX
    if (reduce || (Math.abs(dist) < 1 && Math.abs(toW - fromW) < 1) || typeof ind.animate !== 'function') return

    const dir = Math.sign(dist)
    const overX = toX + dir * Math.min(14, Math.max(8, Math.abs(dist) * 0.12))
    const anim = ind.animate([
      { transform: `translateX(${fromX}px)`, width: `${fromW}px`, offset: 0, easing: 'cubic-bezier(.2,.75,.25,1)' },
      { transform: `translateX(${overX}px)`, width: `${toW}px`, offset: 0.6, easing: 'cubic-bezier(.45,0,.25,1)' },
      { transform: `translateX(${toX}px)`, width: `${toW}px`, offset: 1 },
    ], { duration: 900 })
    animRef.current = anim
    const clear = () => {
      if (animRef.current === anim) animRef.current = null
    }
    anim.onfinish = clear
    anim.oncancel = clear
  }, [activeKey, navRef, indicatorRef])

  useLayoutEffect(() => {
    const nav = navRef.current
    const ind = indicatorRef.current
    if (!nav || !ind || typeof ResizeObserver === 'undefined') return

    const ro = new ResizeObserver(() => {
      if (animRef.current) return
      const active = nav.querySelector<HTMLElement>('[aria-current="step"], .is-current')
      if (!active) return
      const x = active.offsetLeft
      const y = active.offsetTop
      const w = active.offsetWidth
      const h = active.offsetHeight
      ind.style.top = `${y}px`
      ind.style.height = `${h}px`
      ind.style.width = `${w}px`
      ind.style.transform = `translateX(${x}px)`
      lastRef.current = { x, w }
    })
    ro.observe(nav)
    return () => ro.disconnect()
  }, [navRef, indicatorRef])
}
