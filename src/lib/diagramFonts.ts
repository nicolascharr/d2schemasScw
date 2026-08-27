import type { CompileOptions, CompileRequest } from '@terrastruct/d2'

/**
 * Loads the Inter faces D2 lays diagram text out with — the same typeface the
 * app chrome uses, so a diagram reads as part of the interface rather than as
 * a foreign image.
 *
 * D2 parses the font itself (to measure every label before laying shapes out)
 * and embeds a subset in the SVG, so it takes raw font bytes rather than a
 * stylesheet: a `<link>` to Google Fonts would style the page but leave the
 * rendered diagram on D2's own bundled Source Sans Pro. The TTFs are
 * downloaded into `public/fonts/` at build time — see scripts/build-fonts.ts.
 *
 * Two things the published types get wrong, hence the cast on the way out:
 *
 * - the bytes cross into the WASM worker as JSON, where Go decodes each
 *   `[]byte` field from base64. Handing it the `Uint8Array` the types ask for
 *   serializes as `{"0":...}` and the compiler rejects the whole request as
 *   invalid JSON.
 * - `compile(input, options)` types its second parameter as
 *   `Omit<CompileRequest, 'fs'>`, but for a string input the implementation
 *   passes it straight through as the `CompileOptions` itself.
 */
type FontOptions = Pick<CompileOptions, 'fontRegular' | 'fontItalic' | 'fontBold'>

/**
 * D2 also accepts a `fontSemibold`, but only ever emits `@font-face` rules for
 * these three — the fourth would be ~90 kB of base64 crossing into the worker
 * on every compile for nothing.
 */
const FACES: Record<keyof FontOptions, string> = {
  fontRegular: 'regular',
  fontItalic: 'italic',
  fontBold: 'bold',
}

/** What `D2.compile(source, ...)` actually accepts — see the note above. */
export type CompileFontOptions = Omit<CompileRequest, 'fs'>

let cached: Promise<CompileFontOptions> | null = null

export function loadDiagramFonts(): Promise<CompileFontOptions> {
  cached ??= fetchFaces()
  return cached
}

async function fetchFaces(): Promise<CompileFontOptions> {
  try {
    const entries = await Promise.all(
      Object.entries(FACES).map(async ([option, file]) => {
        const url = new URL(`${import.meta.env.BASE_URL}fonts/inter/${file}.ttf`, window.location.href)
        const response = await fetch(url)
        if (!response.ok) throw new Error(`${file}.ttf: ${response.status}`)
        return [option, toBase64(await response.arrayBuffer())] as const
      }),
    )
    return Object.fromEntries(entries) as unknown as CompileFontOptions
  } catch {
    // A missing font pack is not worth failing a render over — D2 falls back
    // to its own bundled font. Retry on the next render rather than caching
    // the failure.
    cached = null
    return {} as CompileFontOptions
  }
}

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  // String.fromCharCode(...bytes) blows the argument limit on a ~65 kB font.
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}
