import { useRef } from 'react'

interface PaneDividerProps {
  /** Current width of the pane on the left, in px. */
  width: number
  min: number
  max: number
  onResize: (width: number) => void
  /** Double-click / Enter: back to the default split. */
  onReset: () => void
}

/** Arrow-key step. `space['1']` — the same nudge the DS uses elsewhere. */
const KEYBOARD_STEP = 8

/**
 * The drag handle between the editor and the preview.
 *
 * It takes no width in the flex row: the grab area is absolutely positioned and
 * straddles the border it sits on. That's the better target anyway, and it
 * keeps the arithmetic honest — the two panes add up to the row exactly, so the
 * caller's minimum-width clamp doesn't have to know this component exists.
 *
 * The visible mark stays the 1px border that was already there until you hover
 * or focus it; a permanently thick separator down the middle of the app would
 * be a heavy thing to look at.
 */
export function PaneDivider({ width, min, max, onResize, onReset }: PaneDividerProps) {
  const drag = useRef<{ startX: number; startWidth: number } | null>(null)

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    drag.current = { startX: e.clientX, startWidth: width }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!drag.current) return
    // Measured from where the drag started rather than from the pane's left
    // edge, so the handle can't jump to the cursor on the first move.
    onResize(drag.current.startWidth + (e.clientX - drag.current.startX))
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    drag.current = null
    e.currentTarget.releasePointerCapture(e.pointerId)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowLeft') onResize(width - KEYBOARD_STEP)
    else if (e.key === 'ArrowRight') onResize(width + KEYBOARD_STEP)
    else if (e.key === 'Enter' || e.key === 'Home') onReset()
    else return
    e.preventDefault()
  }

  return (
    // Hidden below `lg`, where the panes stack vertically and the editor keeps
    // its own bottom border instead.
    <div className="relative hidden w-0 shrink-0 lg:block">
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize the editor"
        aria-valuenow={Math.round(width)}
        aria-valuemin={min}
        aria-valuemax={max}
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={onReset}
        onKeyDown={handleKeyDown}
        title="Drag to resize · double-click to reset"
        className="group absolute inset-y-0 -left-1 z-10 w-2 cursor-col-resize touch-none focus:outline-none"
      >
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-line-weak transition-colors group-hover:bg-line-primary group-focus:bg-line-primary" />
      </div>
    </div>
  )
}
