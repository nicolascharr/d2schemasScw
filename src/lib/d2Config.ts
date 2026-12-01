import { DEFAULT_DIAGRAM_THEME, type DiagramTheme } from './d2Themes'
import { SCW_DIAGRAM_GEOMETRY, scwPaletteStyles, scwThemeColors } from './scwGraphTheme'

export interface D2Config {
  diagramTheme: DiagramTheme
  sketch: boolean
}

/**
 * elk is the only engine offered: unlike dagre it routes connections
 * orthogonally (straight segments + square corners), which is what the
 * Scaleway diagram style calls for. dagre's curved splines are still what a
 * `layout=dagre` share link from an older version asks for — those are read
 * and ignored (see share.ts).
 */
export const LAYOUT_ENGINE = 'elk'

export const DEFAULT_D2_CONFIG: D2Config = {
  diagramTheme: DEFAULT_DIAGRAM_THEME,
  sketch: false,
}

/**
 * How deep the style globs below reach. D2's recursive `**` glob would be the
 * natural fit, but in this D2 build `**` also descends into the `vars` block
 * and fails to compile ("style needs a value") as soon as one is present —
 * and `vars` is the only way to pass `theme-overrides`. Single-level `*`
 * globs skip reserved keywords, so the rules are repeated per depth instead.
 * Six levels is well past any realistic architecture diagram's nesting.
 */
const MAX_GLOB_DEPTH = 6

/** `*.<attr>`, `*.*.<attr>`, ... — one rule per nesting level. */
function globbed(attribute: string, value: string | number): string[] {
  return Array.from(
    { length: MAX_GLOB_DEPTH },
    (_, depth) => `${'*.'.repeat(depth)}*.${attribute}: ${value}`,
  )
}

/**
 * The palette as a D2 `classes` block (see `scwPaletteStyles`). Emitted for
 * every diagram theme, not just Scaleway's, so a diagram that uses
 * `class: info` still compiles after switching to a numbered theme. A
 * `classes` block in the user's own source merges with this one.
 */
function formatPaletteClasses(uiTheme: 'light' | 'dark'): string {
  const classes = Object.entries(scwPaletteStyles(uiTheme)).map(([name, style]) => {
    const fields = Object.entries(style)
      .map(([key, value]) => `${key}: ${typeof value === 'number' ? value : `"${value}"`}`)
      .join('; ')
    return `  ${name}: { style: { ${fields} } }`
  })
  return `classes: {\n${classes.join('\n')}\n}`
}

function formatColors(colors: Record<string, string>): string {
  return Object.entries(colors)
    .map(([key, value]) => `        ${key}: "${value}"`)
    .join('\n')
}

/** One shape, as a first compile pass saw it. */
export interface ShapePlan {
  id: string
  /** Has at least one child, i.e. D2 draws it as a container. */
  isContainer: boolean
  hasIcon: boolean
  /** Carries a `*-outline` palette class, so it keeps its border. */
  outlined: boolean
  /** The width D2 auto-sized it to, from its label. */
  width: number
}

/**
 * What the compile passes learned about the diagram's shape tree — see
 * `buildStyleRules` for why the style depends on it.
 */
export interface DiagramLayout {
  shapes: ShapePlan[]
  /** Explicit heights for the containers whose header needs more room. */
  containerHeights: Record<string, number>
}

export const EMPTY_LAYOUT: DiagramLayout = { shapes: [], containerHeights: {} }

/** The containers whose header `layoutDiagram` lays out itself. */
export function containerIds(layout: DiagramLayout): string[] {
  return layout.shapes.filter((s) => s.isContainer).map((s) => s.id)
}

/**
 * The header band a container needs: its title padded top and bottom, plus the
 * icon stacked above when it has one. Without an icon D2's own band is close
 * enough to `space['2']` that the title reads as cramped next to the generous
 * icon-bearing headers, so those get sized here too rather than left alone.
 */
export function containerHeaderHeight(labelHeight: number, hasIcon: boolean): number {
  const { containerPadding, iconSize, iconLabelGap } = SCW_DIAGRAM_GEOMETRY
  const stack = hasIcon ? iconSize + iconLabelGap : 0
  return 2 * containerPadding + stack + labelHeight
}

/**
 * The height to ask a container for, given how tall it currently comes out and
 * how much room its header is still short of.
 *
 * D2 gives a container just enough top band for `max(icon, label)`, which
 * leaves no room to stack the two. Growing the box does make room — and unlike
 * a node, a container's `height:` is a floor, not a clamp: children keep their
 * own size and the extra is split evenly between the top and bottom bands
 * (measured; D2 documents none of this). So closing a shortfall costs twice
 * its size, and drops the same breathing room under the children — which is
 * what we want anyway.
 *
 * This is expressed against the *measured* height rather than the natural one
 * so it stays valid when a previous request is already in effect: growing a
 * nested container also grows its parent, which is exactly the case a
 * one-shot calculation gets wrong (see `renderD2`'s sizing loop).
 */
export function containerHeightFor(
  measuredHeight: number,
  shortfall: number,
  labelHeight: number,
  hasIcon: boolean,
): number {
  // Measured: D2 pads a requested height by `labelHeight + 5` when the
  // container carries an icon, and by nothing at all when it doesn't.
  const band = hasIcon ? labelHeight + D2_LABEL_BAND_OVERHEAD : 0
  return Math.round(measuredHeight + 2 * shortfall - band)
}

/**
 * The box height to ask D2 for on a node that stacks an icon over its label.
 *
 * D2 has no padding field, and derives the box from the icon rather than the
 * other way round, so the interior is worked out here instead:
 *
 *     rendered height = pad + icon + gap + label + pad
 *
 * and D2 adds a band of `labelHeight + 5` to whatever `height:` it is given
 * (measured against the compiler — it isn't documented). The label height
 * cancels out of the two, which is why this is one constant for every node
 * rather than something per-label:
 *
 *     height: = 2*pad + icon + gap - 5
 *
 * D2 will still *draw* the icon at its own size for the smaller box that
 * gives; `normalizeIcons` puts it back to `iconSize`, and the interior then
 * matches the arithmetic above exactly.
 */
const D2_LABEL_BAND_OVERHEAD = 5

function nodeHeight(): number {
  const { nodePadding, iconSize, iconLabelGap } = SCW_DIAGRAM_GEOMETRY
  return Math.round(2 * nodePadding + iconSize + iconLabelGap - D2_LABEL_BAND_OVERHEAD)
}

/**
 * The Scaleway diagram style. Only the corner radius is a true global — the
 * rest depends on the shape tree, which D2's glob filters can't discriminate
 * on, so it's emitted per shape from a first compile pass:
 *
 * - a *node with an icon* stacks the icon above its label, in a box sized to
 *   hold exactly that (see `nodeHeight`), and wide enough for the icon even
 *   when its label is short
 * - a *container with an icon* is set in the same type as the product names
 *   below it, and grown enough for a stacked icon-over-title header (see
 *   `containerHeight`); `layoutDiagram` then places the two
 * - a *container without an icon* centers its title in D2's own top band
 * - either way a container loses its outline: the fill already marks it out
 * - anything else keeps D2's own placement: a plain node's label belongs in
 *   the middle of the shape, not pinned to its floor
 *
 * Containers are never given an explicit size — pinning it would clip
 * whatever they hold.
 */
function buildStyleRules(layout: DiagramLayout): string[] {
  const { iconSize, nodePadding } = SCW_DIAGRAM_GEOMETRY
  const rules = globbed('style.border-radius', SCW_DIAGRAM_GEOMETRY.borderRadius)
  const minWidth = Math.round(iconSize + 2 * nodePadding)

  for (const shape of layout.shapes) {
    if (shape.isContainer) {
      // A container reads as a region, not an object: its fill already
      // separates it from the canvas, and an outline around it only competes
      // with the borders of the nodes inside. An `*-outline` palette class is
      // the opposite request — a zone drawn by its border alone — and an
      // explicit field here would outrank the class, so those keep theirs.
      if (!shape.outlined) rules.push(`${shape.id}.style.stroke-width: 0`)

      // Every container title is set like the product names below it, icon or
      // not — D2's default grows the type with the nesting level, which made
      // the outermost titles the largest thing in the diagram.
      rules.push(
        `${shape.id}.style.font-size: ${SCW_DIAGRAM_GEOMETRY.labelFontSize}`,
        `${shape.id}.style.bold: true`,
        ...(shape.hasIcon
          ? [`${shape.id}.icon.near: top-left`, `${shape.id}.label.near: top-right`]
          : [`${shape.id}.label.near: top-center`]),
      )

      // Both kinds of header are sized here — a title-only container gets the
      // same padding around its title as an icon-bearing one gets around its
      // stack, which D2's own band is too tight for.
      const height = layout.containerHeights[shape.id]
      if (height) rules.push(`${shape.id}.height: ${height}`)
    } else if (shape.hasIcon) {
      rules.push(
        `${shape.id}.icon.near: top-center`,
        `${shape.id}.label.near: bottom-center`,
        `${shape.id}.height: ${nodeHeight()}`,
        `${shape.id}.width: ${Math.max(Math.round(shape.width), minWidth)}`,
      )
    }
  }

  return rules
}

/**
 * Builds the `vars: { d2-config: {...} }` block that carries diagram-level
 * settings (theme, layout engine, sketch mode) into the compiler, followed by
 * the Scaleway style globs. This used to be spliced into the editable source
 * itself (like scw-mermaid's `%%{init}%%` directive), but a ~40-line color
 * block above every diagram makes the editor hard to read/edit — so instead
 * it's kept as app state (D2Config) and only prepended to the source right
 * before compiling, never written back into what the user sees or copies. The
 * tradeoff: pasting "Copy code" output into the D2 Playground/CLI reproduces
 * the diagram's shapes and connections, but not the Scaleway theme.
 *
 * D2 applies `theme-overrides` unless a `dark-theme-id` is also set, in
 * which case it switches to `dark-theme-overrides` — confirmed empirically,
 * since this isn't spelled out in the docs. That's what lets the Scaleway
 * theme's dark variant follow the app's own light/dark toggle.
 */
export function buildConfigPrelude(
  config: D2Config,
  uiTheme: 'light' | 'dark',
  layout: DiagramLayout = EMPTY_LAYOUT,
): string {
  const lines = [`layout-engine: ${LAYOUT_ENGINE}`, `sketch: ${config.sketch}`]

  if (config.diagramTheme === 'scaleway') {
    lines.push(
      'theme-id: 0',
      ...(uiTheme === 'dark' ? ['dark-theme-id: 0'] : []),
      'theme-overrides: {',
      formatColors(scwThemeColors('light')),
      '}',
      'dark-theme-overrides: {',
      formatColors(scwThemeColors('dark')),
      '}',
    )
  } else {
    lines.push(`theme-id: ${config.diagramTheme}`)
  }

  return `vars: {
  d2-config: {
${lines.map((l) => `    ${l}`).join('\n')}
  }
}
${formatPaletteClasses(uiTheme)}
${buildStyleRules(layout).join('\n')}
`
}
