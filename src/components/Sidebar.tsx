import { EXAMPLES, type Example, REFERENCE_EXAMPLE_IDS } from '../lib/examples'

interface SidebarProps {
  open: boolean
  onToggleOpen: () => void
  currentExampleId: string | null
  onLoadExample: (example: Example) => void
}

/**
 * The example picker. This app is a test bed for the Scaleway diagram style,
 * not a diagram library: the examples are fixed, they're the only documents,
 * and picking one always loads what `examples.ts` currently ships. Edits in the
 * editor are yours until you switch example or reload — nothing is saved, so a
 * change to an example can never be shadowed by a stale copy.
 */
export function Sidebar({ open, onToggleOpen, currentExampleId, onLoadExample }: SidebarProps) {
  if (!open) {
    return (
      <div className="flex w-4 shrink-0 flex-col items-center border-r border-line-weak bg-neutral-weak py-1">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-label="Expand sidebar"
          title="Expand sidebar"
          className="flex h-3 w-3 items-center justify-center rounded-default text-content hover:bg-neutral-strong"
        >
          »
        </button>
      </div>
    )
  }

  return (
    <div className="fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-line-weak bg-neutral-weak shadow-modal lg:static lg:z-auto lg:shadow-none">
      <div className="flex items-center justify-between gap-0.5 border-b border-line-weak px-1 py-1">
        <h2 className="px-0.5 text-caption font-semibold tracking-wide text-content-weak uppercase">
          Examples
        </h2>
        <button
          type="button"
          onClick={onToggleOpen}
          aria-label="Collapse sidebar"
          title="Collapse sidebar"
          className="flex h-3 w-3 items-center justify-center rounded-default text-content hover:bg-neutral-strong"
        >
          «
        </button>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto p-1">
        <ul className="space-y-0.25">
          {EXAMPLES.map((example, index) => {
            const current = example.id === currentExampleId
            // A rule under the reference example(s), before the diagrams.
            const lastReference =
              REFERENCE_EXAMPLE_IDS.has(example.id) && !REFERENCE_EXAMPLE_IDS.has(EXAMPLES[index + 1]?.id)
            return (
              <li
                key={example.id}
                className={lastReference ? 'mb-0.5 border-b border-line-weak pb-0.5' : undefined}
              >
                <button
                  type="button"
                  onClick={() => onLoadExample(example)}
                  aria-current={current ? 'true' : undefined}
                  className={`w-full truncate rounded-default px-0.5 py-0.5 text-left text-caption ${
                    current
                      ? 'bg-primary font-medium text-content-primary'
                      : 'text-content hover:bg-neutral-strong'
                  }`}
                >
                  {example.label}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
