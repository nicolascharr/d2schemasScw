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
