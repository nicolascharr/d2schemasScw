#!/usr/bin/env node
/**
 * Runs every generator the app needs before it can start: the Scaleway icon
 * pack, the Ultraviolet design tokens, and the Inter faces D2 lays diagram
 * text out with. None of their output is committed — see .gitignore.
 *
 * This exists so `dev` and `build` can depend on it explicitly rather than
 * through npm's `predev`/`prebuild` hooks: pnpm ignores pre/post scripts unless
 * `enable-pre-post-scripts` is turned on, so a hook-based chain silently skips
 * generation there and the app boots with no icons and no tokens.
 */
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

const GENERATORS = ['build-icons.ts', 'build-uv-theme.ts', 'build-fonts.ts']

for (const generator of GENERATORS) {
  const { status } = spawnSync(process.execPath, [resolve(import.meta.dirname, generator)], {
    stdio: 'inherit',
  })
  if (status !== 0) process.exit(status ?? 1)
}
