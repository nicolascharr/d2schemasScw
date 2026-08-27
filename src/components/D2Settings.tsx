import { DEFAULT_D2_CONFIG, LAYOUT_ENGINE, type D2Config } from '../lib/d2Config'
import { usePanelFocus } from '../lib/usePanelFocus'

interface D2SettingsProps {
  config: D2Config
  onChange: (config: D2Config) => void
  onClose: () => void
}

export function D2Settings({ config, onChange, onClose }: D2SettingsProps) {
  const { headingRef, onKeyDown } = usePanelFocus(onClose)

  return (
    <div
      className="border-t border-line-weak bg-neutral-weak p-1.5"
      onKeyDown={onKeyDown}
    >
      <div className="mb-1 flex items-center justify-between">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-caption font-semibold tracking-wide text-content-weak uppercase"
        >
          Diagram layout
        </h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_D2_CONFIG, diagramTheme: config.diagramTheme })}
            className="text-caption font-medium text-content-weak hover:text-content"
          >
            Reset to defaults
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close diagram layout settings"
            className="flex h-3 w-3 items-center justify-center rounded-default text-content-weak hover:text-content-strong"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
        <div className="flex min-h-3 items-center justify-between gap-1 text-caption">
          <span className="text-content-weak">Layout engine</span>
          <span
            className="rounded-default border border-line-weak bg-neutral px-0.5 py-0.25 font-mono text-content"
            title="Orthogonal routing — straight connections with square corners"
          >
            {LAYOUT_ENGINE}
          </span>
        </div>

        <label className="flex min-h-3 items-center justify-between gap-1 text-caption">
          <span className="text-content-weak" title="Hand-drawn rendering style">
            Sketch mode
          </span>
          <input
            type="checkbox"
            checked={config.sketch}
            onChange={(e) => onChange({ ...config, sketch: e.target.checked })}
            className="h-2 w-2 accent-primary-strong"
          />
        </label>
      </div>
    </div>
  )
}
