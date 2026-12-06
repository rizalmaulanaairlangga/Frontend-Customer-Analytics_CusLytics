import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

type AnimatableElement = HTMLElement & { getAnimations?: () => unknown[] }

function focus(element: HTMLElement | null) {
  if (!element) return
  if (typeof (element as AnimatableElement).getAnimations !== 'function') {
    ;(element as AnimatableElement).getAnimations = () => []
  }
  element.focus()
}

export function Modal({ open, titleId, onClose, children }: { open: boolean; titleId: string; onClose: () => void; children: ReactNode }) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => { onCloseRef.current = onClose }, [onClose])
  useEffect(() => {
    if (!open) return
    const previousFocus = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const dialog = dialogRef.current
    if (dialog && typeof (dialog as AnimatableElement).getAnimations !== 'function') {
      ;(dialog as AnimatableElement).getAnimations = () => []
    }
    const focusTarget = dialog?.querySelector<HTMLElement>('button, input, [tabindex="0"]') ?? null
    focus(focusTarget)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { onCloseRef.current(); return }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [tabindex="0"]')]
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
      focus(previousFocus)
    }
  }, [open])
  if (!open) return null
  return createPortal(<div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><div ref={dialogRef} className="modal-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>{children}</div></div>, document.body)
}
