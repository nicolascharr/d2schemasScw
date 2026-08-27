import { useState } from 'react'
import { SCW_ICON_NAMES, scwIconUrl } from '../lib/scwIcons'
import { useTheme } from '../lib/theme'
import { usePanelFocus } from '../lib/usePanelFocus'

interface IconBrowserProps {
  onClose: () => void
}

export function IconBrowser({ onClose }: IconBrowserProps) {
  const { theme } = useTheme()
  const [filter, setFilter] = useState('')
  const [copied, setCopied] = useState<string | null>(null)
  const { headingRef, onKeyDown } = usePanelFocus(onClose)

  const names = SCW_ICON_NAMES.filter((name) => name.includes(filter.trim().toLowerCase()))

  async function handleCopy(name: string) {
    await navigator.clipboard.writeText(`scw:${name}`)
    setCopied(name)
    setTimeout(() => setCopied(null), 1200)
  }

  return (
    <div className="border-t border-line-weak bg-neutral-weak p-1.5" onKeyDown={onKeyDown}>
      <div className="mb-1 flex items-center justify-between gap-1.5">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-caption font-semibold tracking-wide text-content uppercase"
        >
          Scaleway icons
        </h2>
        <div className="flex flex-1 items-center justify-end gap-1.5">
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter…"
            aria-label="Filter icons"
            className="w-40 rounded-default border border-line bg-neutral px-1 py-0.5 text-caption text-content-strong"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close icon browser"
            className="flex h-3 w-3 items-center justify-center rounded-default text-content hover:text-content-strong"
          >
            ✕
          </button>
        </div>
      </div>

      <p className="mb-1 text-caption text-content-weak">
        Click an icon to copy its <code>scw:name</code> reference. Full syntax reference:{' '}
        <a
          href="https://d2lang.com/tour/icons"
          target="_blank"
          rel="noopener noreferrer"
          className="text-content-primary underline hover:text-content-primary"
        >
          D2 icons docs ↗
        </a>
      </p>

      <div className="grid max-h-48 grid-cols-4 gap-0.5 overflow-y-auto sm:grid-cols-6 md:grid-cols-8">
        {names.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => handleCopy(name)}
            title={`scw:${name}`}
            className="flex flex-col items-center gap-0.5 rounded-default p-0.5 text-center hover:bg-neutral-strong"
          >
            <img src={scwIconUrl(name, theme)} alt="" className="h-3 w-3" />
            <span className="w-full truncate text-caption text-content">
              {copied === name ? 'Copied!' : name}
            </span>
          </button>
        ))}
        {names.length === 0 && (
          <p className="col-span-full py-1 text-center text-caption text-content-weak">
            No icons match "{filter}"
          </p>
        )}
      </div>
    </div>
  )
}
