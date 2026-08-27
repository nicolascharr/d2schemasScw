import { useCallback, useEffect, useRef, useState } from 'react'

interface PreviewProps {
  svg: string | null
  error: string | null
}

const MIN_SCALE = 0.2
const MAX_SCALE = 4

/**
 * D2 is asked to render at `scale: 1` (see renderD2.ts), which makes it write
 * explicit `width`/`height` onto the SVG root. Without them the browser has
 * nothing to size the element by and stretches it to the full width of the
 * pane — a small diagram gets blown up, a tall one overflows — and the zoom
 * control below would be scaling something whose "100%" meant nothing.
 * Reading them back here makes `scale` the one thing that decides zoom, and
 * `scale: 1` genuinely mean one diagram pixel per CSS pixel.
 */
function naturalSize(svg: string | null): { width: number; height: number } | null {
  if (!svg) return null
  const root = /<svg\b[^>]*>/.exec(svg)?.[0]
  const width = Number.parseFloat(/\bwidth="([\d.]+)"/.exec(root ?? '')?.[1] ?? '')
  const height = Number.parseFloat(/\bheight="([\d.]+)"/.exec(root ?? '')?.[1] ?? '')
  return Number.isFinite(width) && Number.isFinite(height) ? { width, height } : null
}

function clamp(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale))
}

export function Preview({ svg, error }: PreviewProps) {
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const dragState = useRef<{ startX: number; startY: number; origin: { x: number; y: number } } | null>(
    null,
  )
  const viewportRef = useRef<HTMLDivElement | null>(null)
  // Every keystroke re-renders the diagram; refitting each time would fight
  // anyone who has zoomed in to look at something. Auto-fit stays on until the
  // view is touched, and "Fit to view" turns it back on.
  const adjusted = useRef(false)

  const size = naturalSize(svg)
  const naturalWidth = size?.width ?? 0
  const naturalHeight = size?.height ?? 0

  const fitToView = useCallback(() => {
    const node = viewportRef.current
    if (!node || naturalWidth === 0 || naturalHeight === 0) return
    const { width, height } = node.getBoundingClientRect()
    // Never magnify: a diagram smaller than the pane is shown at its own size.
    setScale(clamp(Math.min(width / naturalWidth, height / naturalHeight, 1)))
    setOffset({ x: 0, y: 0 })
    adjusted.current = false
  }, [naturalWidth, naturalHeight])

  // Refit whenever the diagram's own dimensions change, and while the pane is
  // resized (dragging the split, opening a panel, rotating a tablet).
  useEffect(() => {
    if (!adjusted.current) fitToView()
  }, [fitToView])

  useEffect(() => {
    const node = viewportRef.current
    if (!node) return
    const observer = new ResizeObserver(() => {
      if (!adjusted.current) fitToView()
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [fitToView])

  const zoomBy = useCallback((factor: number) => {
    adjusted.current = true
    setScale((prev) => clamp(prev * factor))
  }, [])

  // React's onWheel is registered as a passive listener, so preventDefault()
  // there is a no-op (and logs a console warning). Attach a native listener
  // instead so scrolling the diagram doesn't also scroll the page.
  useEffect(() => {
    const node = viewportRef.current
    if (!node) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoomBy(e.deltaY > 0 ? 0.9 : 1.1)
    }
    node.addEventListener('wheel', onWheel, { passive: false })
    return () => node.removeEventListener('wheel', onWheel)
  }, [zoomBy])

  function handlePointerDown(e: React.PointerEvent) {
    dragState.current = { startX: e.clientX, startY: e.clientY, origin: offset }
    ;(e.target as Element).setPointerCapture(e.pointerId)
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragState.current) return
    const { startX, startY, origin } = dragState.current
    adjusted.current = true
    setOffset({ x: origin.x + (e.clientX - startX), y: origin.y + (e.clientY - startY) })
  }

  function handlePointerUp() {
    dragState.current = null
  }

  return (
    <div className="relative flex h-full w-full flex-col bg-neutral">
      {/* Screen-reader-only: the debounced recompile in App.tsx has no other
          visible-to-AT signal that it ran. Errors include their first line so a
          second, *different* error still changes the announced text — a static
          "Diagram error" wouldn't re-announce past the first one, since aria-live
          only fires on an actual text change. */}
      <div role="status" className="sr-only">
        {error ? `Diagram error: ${error.split('\n')[0]}` : svg ? 'Diagram updated' : ''}
      </div>
      <div
        ref={viewportRef}
        className="flex-1 cursor-grab overflow-hidden active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {svg && (
          <div
            // `shrink-0` on the SVG matters: it's a flex item, so without it
            // flexbox squeezes it down to the pane's width before `scale` ever
            // applies — and `preserveAspectRatio="xMinYMin"` then letterboxes
            // the diagram into a corner. Invisible on a screen wide enough to
            // fit the diagram at natural size, obvious on a laptop.
            className="flex h-full w-full items-center justify-center [&>svg]:shrink-0"
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
              transformOrigin: 'center center',
            }}
            // D2 output is rendered locally, never from remote/user-uploaded HTML
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        )}
      </div>

      {error && (
        <div className="absolute inset-x-2 bottom-2 rounded-large border border-line-danger bg-danger p-1.5 text-body-small text-content-danger">
          <p className="font-medium">Diagram error</p>
          <pre className="mt-0.5 whitespace-pre-wrap font-mono text-caption">{error}</pre>
        </div>
      )}

      <div className="absolute top-1.5 right-1.5 flex items-center gap-0.5 rounded-large border border-line-weak bg-neutral/90 p-0.5 shadow-menu backdrop-blur">
        <button
          type="button"
          onClick={() => zoomBy(0.8)}
          className="h-4 w-4 rounded-default text-content hover:bg-neutral-hover"
          title="Zoom out"
        >
          −
        </button>
        <button
          type="button"
          onClick={fitToView}
          className="h-4 min-w-8 rounded-default px-0.5 text-caption font-medium text-content tabular-nums hover:bg-neutral-hover"
          title="Fit to view"
        >
          {Math.round(scale * 100)}%
        </button>
        <button
          type="button"
          onClick={() => zoomBy(1.2)}
          className="h-4 w-4 rounded-default text-content hover:bg-neutral-hover"
          title="Zoom in"
        >
          +
        </button>
      </div>
    </div>
  )
}
