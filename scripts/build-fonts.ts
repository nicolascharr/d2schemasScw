#!/usr/bin/env bun
/**
 * Downloads the Inter TTFs the D2 compiler needs into public/fonts/inter/.
 *
 * Inter is the Ultraviolet body typeface, but `@ultraviolet/fonts` ships woff2
 * only — and D2's `fontRegular`/`fontBold`/... compile options take raw TTF
 * bytes (it parses the font itself to measure labels and lay out shapes, then
 * embeds a subset in the SVG). So the same typeface is fetched here in the one
 * format D2 can read, from Google Fonts, which serves the upstream Inter
 * project under the same SIL Open Font License.
 *
 * Google Fonts content-negotiates on User-Agent: modern ones get woff2, and a
 * bare `Mozilla/5.0` gets the static TTF instances. Variable-font builds are
 * deliberately avoided — D2 would render them at their default instance and
 * the weights would collapse into one.
 *
 * Downloaded at build time rather than fetched at runtime so the app keeps no
 * third-party dependency once it's served, and renders identically offline.
 *
 * Run with: bun run fonts
 */
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const OUT_DIR = resolve(import.meta.dirname, '../public/fonts/inter')

/**
 * The faces D2 actually embeds, and the Inter instance each maps to. It also
 * accepts a `fontSemibold`, but never emits an `@font-face` for it — passing
 * one is ~90 kB of base64 across the worker boundary on every compile for
 * nothing.
 */
const FACES = {
  regular: '400',
  italic: '400italic',
  bold: '700',
} as const

/** Old enough that Google Fonts falls back to static TTF instead of woff2. */
const TTF_USER_AGENT = 'Mozilla/5.0'

async function ttfUrl(instance: string): Promise<string> {
  const css = await fetch(`https://fonts.googleapis.com/css?family=Inter:${instance}`, {
    headers: { 'User-Agent': TTF_USER_AGENT },
  }).then((response) => {
    if (!response.ok) throw new Error(`Google Fonts CSS ${response.status}`)
    return response.text()
  })

  const url = /url\((https:\/\/[^)]+\.ttf)\)/.exec(css)?.[1]
  if (!url) throw new Error(`no .ttf in the CSS for Inter:${instance} — did the UA fallback change?`)
  return url
}

async function download(instance: string, name: string): Promise<number> {
  const response = await fetch(await ttfUrl(instance))
  if (!response.ok) throw new Error(`${name}: font download ${response.status}`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  await writeFile(resolve(OUT_DIR, `${name}.ttf`), bytes)
  return bytes.byteLength
}

await rm(OUT_DIR, { recursive: true, force: true })
await mkdir(OUT_DIR, { recursive: true })

const sizes = await Promise.all(
  Object.entries(FACES).map(async ([name, instance]) => [name, await download(instance, name)] as const),
)

const total = sizes.reduce((sum, [, bytes]) => sum + bytes, 0)
console.log(
  `Wrote ${sizes.length} Inter face(s) (${sizes.map(([n]) => n).join(', ')}, ${Math.round(total / 1024)} kB) to ${OUT_DIR}`,
)
