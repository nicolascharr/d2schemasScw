import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import { DEFAULT_D2_CONFIG, type D2Config } from './d2Config'
import type { Theme } from './theme'

const CODE_PARAM = 'code'
const THEME_PARAM = 'theme'
const DIAGRAM_THEME_PARAM = 'dtheme'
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

  const diagramThemeParam = params.get(DIAGRAM_THEME_PARAM)
  const diagramTheme =
    diagramThemeParam === 'scaleway'
      ? 'scaleway'
      : diagramThemeParam && !Number.isNaN(Number(diagramThemeParam))
        ? Number(diagramThemeParam)
        : DEFAULT_D2_CONFIG.diagramTheme

  // A `layout=dagre|elk` param from a link shared before elk became the only
  // engine is deliberately ignored — see LAYOUT_ENGINE in d2Config.ts.
  const sketch = params.get(SKETCH_PARAM) === '1'

  return { code, theme, config: { diagramTheme, sketch } }
}

function buildParams(code: string, theme: Theme, config: D2Config): URLSearchParams {
  const params = new URLSearchParams()
  params.set(CODE_PARAM, compressToEncodedURIComponent(code))
  params.set(THEME_PARAM, theme)
  params.set(DIAGRAM_THEME_PARAM, String(config.diagramTheme))
  if (config.sketch) params.set(SKETCH_PARAM, '1')
  return params
}

export function buildShareUrl(code: string, theme: Theme, config: D2Config): string {
  const params = buildParams(code, theme, config)
  return `${window.location.origin}${window.location.pathname}?${params.toString()}`
}
