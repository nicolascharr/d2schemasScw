import { consoleDarkerTheme, consoleLightTheme } from '@ultraviolet/themes'

/**
 * Scaleway-branded D2 theme, sourced directly from `@ultraviolet/themes` —
 * the design system's own token objects, not a hand-copied palette. The light
 * variant is the console *light* theme; the dark variant is the console
 * *darker* theme (pure-black surfaces), which is what the app's dark mode
 * uses throughout.
 *
 * Every D2 slot below resolves to one real DS token rather than an
 * interpolation, so the diagram and the app chrome around it are drawn from
 * the same palette. What each slot actually paints (confirmed against D2's
 * SVG output, since the docs only list the slot names):
 *
 *   B1  every shape stroke, and every connection
 *   B2  strong primary fill (special shapes)
 *   B3  nested-container stroke
 *   B4  top-level container fill      \  the nesting ramp, strongest fill
 *   B5  nested container fill          }  at the outside, weakest for the
 *   B6  leaf node fill                /   leaf nodes it contains
 *   N1  labels, N2-N6 neutral ramp, N7 canvas
 *   AA/AB  accents used by sequence diagrams and class/table shapes
 *
 * See https://d2lang.com/tour/themes for the slot reference.
 */
const UV_THEMES = {
  light: consoleLightTheme,
  dark: consoleDarkerTheme,
} as const

export type ThemeVariant = keyof typeof UV_THEMES

export function scwThemeColors(variant: ThemeVariant): Record<string, string> {
  const { primary, neutral } = UV_THEMES[variant].colors

  return {
    B1: primary.borderStrong,
    B2: primary.backgroundStrong,
    B3: primary.border,
    B4: primary.backgroundHover,
    B5: primary.background,
    B6: neutral.backgroundWeak,
    AA2: neutral.text,
    AA4: neutral.border,
    AA5: neutral.borderWeak,
    AB4: primary.border,
    AB5: primary.background,
    N1: neutral.text,
    N2: neutral.text,
    N3: neutral.textWeak,
    N4: neutral.borderStrong,
    N5: neutral.border,
    N6: neutral.borderWeak,
    N7: neutral.background,
  }
}

/**
 * The DS pairing for text sitting on a `primary.backgroundStrong` fill, used
 * for a `sql_table`'s header band. D2 paints that title with its own neutral
 * canvas colour, which is white on the light theme but *black* on the darker
 * one — unreadable once the band is purple.
 *
 * Both console themes resolve this token to the same value, so one colour
 * serves light and dark and no media query is needed. Worth re-checking if the
 * DS ever splits them.
 */
export const SCW_TABLE_HEADER_TEXT = consoleLightTheme.colors.primary.textStrong

/** `0.5rem` -> `8`. D2's geometry fields are unitless pixels. */
function rem(value: string): number {
  return Number.parseFloat(value) * 16
}

/**
 * Diagram geometry, also taken from the DS scale rather than picked by eye.
 * Radii and spacing are theme-independent in Ultraviolet, so the light theme
 * is as good a source as the dark one.
 */
const { radii, space, sizing, typography } = consoleLightTheme

export const SCW_DIAGRAM_GEOMETRY = {
  /** radii.xlarge — every shape and container corner. */
  borderRadius: rem(radii.xlarge),
  /**
   * sizing['800'] — one size for every icon in the diagram, node or
   * container. D2 derives icon size from the shape box
   * (`min(min(width, height) / 2, 64)`), so a node with a short label ends up
   * with a visibly smaller icon than its neighbours; `normalizeIcons` pins
   * them all back to this instead.
   */
  iconSize: rem(sizing['800']),
  /** space['1'] — between an icon and the name under it, node or container. */
  iconLabelGap: rem(space['1']),
  /** space['1.5'] — around a node's icon + label stack, inside its box. */
  nodePadding: rem(space['1.5']),
  /** space['3'] — above and below a container's header, and under its last child. */
  containerPadding: rem(space['3']),
  /**
   * space['0.5'] — halo painted behind a container's title so a connection
   * crossing the header stays legible against it.
   */
  headerHalo: rem(space['0.5']),
  /**
   * typography.body — a container's title is set like the product names it
   * sits above, rather than D2's much larger default for a nesting level.
   * (16px is also D2's own leaf-label size, so nodes already match.)
   */
  labelFontSize: rem(typography.body.fontSize),
  /**
   * space['4'] — margin D2 leaves around the whole diagram. Its own default is
   * 100px, which is a lot of empty canvas to scroll past in the preview and to
   * crop out of an exported image.
   */
  canvasPadding: rem(space['4']),
} as const

/**
 * The colour families a diagram can opt into on top of the primary ramp above.
 * Every one is a real Ultraviolet sentiment, so the doc team composes with the
 * same palette the console uses — grey for the outside world, blue for data,
 * green / red for yes / no branches, yellow for caution, pink for "managed by
 * Scaleway", and so on.
 */
export const PALETTE_FAMILIES = [
  'primary',
  'secondary',
  'neutral',
  'info',
  'success',
  'warning',
  'danger',
] as const

export type PaletteFamily = (typeof PALETTE_FAMILIES)[number]

/**
 * What each class suffix paints, in the order the Colors panel lists them.
 *
 *   <family>           weak tinted fill — a region, or a node set apart
 *   <family>-strong    solid fill with the DS's matching text — emphasis
 *   <family>-outline   tinted fill, coloured border and label — a zone set apart
 *   <family>-edge      coloured connection (only stroke + label colour, so it
 *                      is safe on an edge)
 */
export const PALETTE_VARIANTS = ['', '-strong', '-outline', '-edge'] as const

export type PaletteVariant = (typeof PALETTE_VARIANTS)[number]

/** Classes that aren't tied to a family; they combine with one, e.g. `class: [info-edge; dashed]`. */
export const PALETTE_UTILITIES = {
  dashed: { 'stroke-dash': 4 },
} as const

export type PaletteStyle = Record<string, string | number>

/**
 * The D2 `style` each palette class resolves to, for one theme variant. Fills,
 * borders and text all come from the family's own token pairings, so text on a
 * fill keeps the contrast the DS guarantees for it.
 *
 * Neutral is the odd one out: its `background` is the canvas itself and its
 * `backgroundStrong` is a light grey, so the tint takes the grey and *strong*
 * goes to the near-black `backgroundStronger`.
 *
 * Borders use `borderStrong` (the saturated hue — what makes an outlined zone
 * read as pink or blue) while connections use `border`, which is the
 * higher-contrast step against the canvas in both themes: `warning.borderStrong`
 * is a pale yellow that all but vanishes as a 2px line on white.
 */
export function scwPaletteStyles(variant: ThemeVariant): Record<string, PaletteStyle> {
  const { colors } = UV_THEMES[variant]
  const styles: Record<string, PaletteStyle> = {}

  for (const family of PALETTE_FAMILIES) {
    if (family === 'neutral') {
      const n = colors.neutral
      styles.neutral = { fill: n.backgroundStrong, stroke: n.borderStrong, 'font-color': n.text }
      styles['neutral-strong'] = {
        fill: n.backgroundStronger,
        stroke: n.borderStronger,
        'font-color': n.textStronger,
      }
      styles['neutral-outline'] = {
        fill: n.backgroundStrong,
        stroke: n.borderStrong,
        'stroke-width': 2,
        'font-color': n.backgroundStronger,
      }
      styles['neutral-edge'] = { stroke: n.textWeak, 'font-color': n.text }
      continue
    }

    const c = colors[family]
    styles[family] = { fill: c.background, stroke: c.borderStrong, 'font-color': c.text }
    styles[`${family}-strong`] = {
      fill: c.backgroundStrong,
      stroke: c.borderStrong,
      'font-color': c.textStrong,
    }
    styles[`${family}-outline`] = {
      fill: c.background,
      stroke: c.borderStrong,
      'stroke-width': 2,
      // Labelled in the strong hue, like its border. Warning's strong yellow
      // is too pale to read on its own tint, so it keeps the DS text colour.
      'font-color': family === 'warning' ? c.text : c.backgroundStrong,
    }
    styles[`${family}-edge`] = { stroke: c.border, 'font-color': c.text }
  }

  return { ...styles, ...PALETTE_UTILITIES }
}

/** True for a class that draws a visible border on a container. */
export function isOutlineClass(name: string): boolean {
  return name.endsWith('-outline')
}
