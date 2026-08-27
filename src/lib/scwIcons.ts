import manifest from '../assets/scw-icons-manifest.json'
import type { Theme } from './theme'

export const SCW_ICON_NAMES: string[] = manifest as string[]

/**
 * Ultraviolet's product icons carry their own light/dark tokens, but a
 * standalone .svg file can't follow a theme — so `bun run icons` writes one
 * pre-resolved file per theme and the right one is picked here. The diagram
 * re-renders whenever the app's theme changes, so the URLs baked into it
 * always match. (An SVG *exported* in one theme keeps that theme's icons,
 * which is what you want in a document anyway.)
 */
export function scwIconUrl(name: string, theme: Theme): string {
  return new URL(`${import.meta.env.BASE_URL}icons/scw/${theme}/${name}.svg`, window.location.href)
    .href
}

const SCW_ICON_REF_RE = /\bicon:\s*scw:([a-z0-9-]+)/gi

/**
 * D2's `icon:` field only accepts a URL — there's no iconify-style pack
 * registry like mermaid's registerIconPacks(). So diagram source can use the
 * shorthand `icon: scw:instance`, and this rewrites it to the actual static
 * asset URL right before compilation (the shorthand form is what travels in
 * the shareable/copyable diagram source).
 */
export function resolveScwIcons(code: string, theme: Theme): string {
  return code.replace(SCW_ICON_REF_RE, (match, name: string) =>
    SCW_ICON_NAMES.includes(name) ? `icon: ${scwIconUrl(name, theme)}` : match,
  )
}
