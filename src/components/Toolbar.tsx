import type { D2Config } from '../lib/d2Config'
import { exportPng, exportSvg } from '../lib/export'
import { buildShareUrl } from '../lib/share'
import { useToast } from '../lib/toast'
import type { Theme } from '../lib/theme'

export type ToolbarPanel = 'layout' | 'icons' | 'cheatsheet' | null

interface ToolbarProps {
  code: string
  svg: string | null
  theme: Theme
  config: D2Config
  activePanel: ToolbarPanel
  onTogglePanel: (panel: 'layout' | 'icons' | 'cheatsheet') => void
}

export function Toolbar({ code, svg, theme, config, activePanel, onTogglePanel }: ToolbarProps) {
  const { show } = useToast()

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(code)
      show('Code copied')
    } catch {
      show('Failed to copy code', 'error')
    }
  }

  async function handleCopyShareLink() {
    try {
      await navigator.clipboard.writeText(buildShareUrl(code, theme, config))
      show('Link copied')
    } catch {
      show('Failed to copy link', 'error')
    }
  }

  async function handleExportSvg() {
    if (!svg) return
    try {
      await exportSvg(svg)
      show('SVG exported')
    } catch {
      show('Failed to export SVG', 'error')
    }
  }

  async function handleExportPng() {
    if (!svg) return
    try {
      await exportPng(svg)
      show('PNG exported')
    } catch {
      show('Failed to export PNG', 'error')
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1 border-t border-line-weak bg-neutral-weak px-1.5 py-1">
      <ToolbarButton onClick={handleCopyCode} label="Copy code" />
      <ToolbarButton onClick={handleCopyShareLink} label="Share" />
      <ToolbarButton onClick={handleExportSvg} label="Export SVG" disabled={!svg} />
      <ToolbarButton onClick={handleExportPng} label="Export PNG" disabled={!svg} />
      <ToolbarButton onClick={() => onTogglePanel('icons')} label="Icons" active={activePanel === 'icons'} />
      <ToolbarButton
        onClick={() => onTogglePanel('cheatsheet')}
        label="Cheatsheet"
        active={activePanel === 'cheatsheet'}
      />
      <ToolbarButton onClick={() => onTogglePanel('layout')} label="Layout" active={activePanel === 'layout'} />
      <a
        href="https://d2lang.com/tour/intro"
        target="_blank"
        rel="noopener noreferrer"
        className="shrink-0 text-caption font-medium text-content-weak underline hover:text-content-strong"
      >
        D2 docs ↗
      </a>
    </div>
  )
}

function ToolbarButton({
  onClick,
  label,
  disabled,
  active,
}: {
  onClick: () => void
  label: string
  disabled?: boolean
  active?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-expanded={active}
      className={`shrink-0 rounded-default border px-1.5 py-0.5 text-body-small font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40 ${
 active
 ? 'border-line-primary bg-primary text-content-primary'
 : 'border-line bg-neutral text-content-strong hover:bg-neutral-hover'
 }`}
    >
      {label}
    </button>
  )
}
