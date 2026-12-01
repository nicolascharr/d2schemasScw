import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import { DEFAULT_D2_CONFIG, type D2Config } from './d2Config'
import type { Theme } from './theme'

const CODE_PARAM = 'code'
const THEME_PARAM = 'theme'
const SKETCH_PARAM = 'sketch'

export interface DiagramState {
  code: string | null
  theme: Theme | null
  config: D2Config
}

export function readStateFromUrl(): DiagramState {
  const params = new URLSearchParams(window.location.search)

  const encodedCode = params.get(CODE_PARAM)
  const code = encodedCode ? decompressFromEncodedURIComponent(encodedCode) : null

  const themeParam = params.get(THEME_PARAM)
  const theme = themeParam === 'dark' || themeParam === 'light' ? themeParam : null

  // A `layout=dagre|elk` param from a link shared before elk became the only
  // engine, and a `dtheme=` param from before the Scaleway theme became the
  // only one, are both deliberately ignored.
  const sketch = params.get(SKETCH_PARAM) === '1'

  return { code, theme, config: { ...DEFAULT_D2_CONFIG, sketch } }
}

function buildParams(code: string, theme: Theme, config: D2Config): URLSearchParams {
  const params = new URLSearchParams()
  params.set(CODE_PARAM, compressToEncodedURIComponent(code))
  params.set(THEME_PARAM, theme)
  if (config.sketch) params.set(SKETCH_PARAM, '1')
  return params
}

export function buildShareUrl(code: string, theme: Theme, config: D2Config): string {
  const params = buildParams(code, theme, config)
  return `${window.location.origin}${window.location.pathname}?${params.toString()}`
}
