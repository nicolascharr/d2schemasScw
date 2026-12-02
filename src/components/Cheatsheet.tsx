import { usePanelFocus } from '../lib/usePanelFocus'

interface CheatsheetEntry {
  syntax: string
  description: string
}

const ENTRIES: CheatsheetEntry[] = [
  { syntax: 'name: Label', description: 'Declare a shape with a label' },
  { syntax: 'parent.child: Label', description: 'Nest a shape inside another (creates a container)' },
  { syntax: 'a -> b', description: 'Connect two shapes with an arrow' },
  { syntax: 'a -> b: label', description: 'Label a connection' },
  { syntax: 'a -- b', description: 'Connect two shapes without an arrow' },
  {
    syntax: 'name: Label { icon: scw:<name> }',
    description: 'Attach a Scaleway icon — see the Icons panel for the full list',
  },
  {
    syntax: 'name: Label { class: info }',
    description:
      'Colour a shape or container: primary, secondary, neutral, info, success, warning, danger',
  },
  { syntax: 'class: info-strong', description: 'Solid fill, for emphasis' },
  { syntax: 'class: info-outline', description: 'Tinted fill, coloured border, neutral label: a zone set apart' },
  { syntax: 'a -> b { class: success-edge }', description: 'Colour a connection, e.g. green "yes" / red "no"' },
  { syntax: 'class: [info-edge; dashed]', description: 'Combine classes; dashed works on shapes and edges' },
  { syntax: '# comment', description: 'A comment line, ignored by the compiler' },
]

interface CheatsheetProps {
  onClose: () => void
}

export function Cheatsheet({ onClose }: CheatsheetProps) {
  const { headingRef, onKeyDown } = usePanelFocus(onClose)

  return (
    <div className="border-t border-line-weak bg-neutral-weak p-1.5" onKeyDown={onKeyDown}>
      <div className="mb-1 flex items-center justify-between">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-caption font-semibold tracking-wide text-content uppercase"
        >
          D2 cheatsheet
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close D2 cheatsheet"
          className="flex h-3 w-3 items-center justify-center rounded-default text-content hover:text-content-strong"
        >
          ✕
        </button>
      </div>

      <ul className="grid max-h-48 grid-cols-1 gap-x-3 gap-y-0.5 overflow-y-auto sm:grid-cols-2">
        {ENTRIES.map((entry) => (
          <li key={entry.syntax} className="flex items-baseline gap-1 text-caption">
            <code className="shrink-0 rounded-default bg-neutral-strong px-0.5 py-0.25 font-mono text-caption text-content-strong">
              {entry.syntax}
            </code>
            <span className="text-content">{entry.description}</span>
          </li>
        ))}
      </ul>

      <p className="mt-1 text-caption text-content-weak">
        Full syntax reference:{' '}
        <a
          href="https://d2lang.com/tour/intro"
          target="_blank"
          rel="noopener noreferrer"
          className="text-content-primary underline hover:text-content-primary"
        >
          D2 docs ↗
        </a>
      </p>
    </div>
  )
}
