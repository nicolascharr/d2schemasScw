import { D2, type Shape } from '@terrastruct/d2'
import {
  buildConfigPrelude,
  containerHeaderHeight,
  containerHeightFor,
  containerIds,
  type D2Config,
  type DiagramLayout,
  EMPTY_LAYOUT,
  type ShapePlan,
} from './d2Config'
import { loadDiagramFonts } from './diagramFonts'
import { resolveScwIcons } from './scwIcons'
import { isOutlineClass, SCW_DIAGRAM_GEOMETRY } from './scwGraphTheme'
import { layoutDiagram } from './svgLayout'
import type { Theme } from './theme'

let instance: D2 | null = null

function getD2(): D2 {
  instance ??= new D2()
  return instance
}

// The D2.js worker wrapper keeps a single in-flight resolver per instance, so
// two concurrent compile/render pipelines against the same instance race and
// can resolve each other's promises (e.g. React StrictMode double-invoking
// effects in dev). Serialize all calls through one queue to avoid that.
let queue: Promise<unknown> = Promise.resolve()

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task)
  queue = result.catch(() => undefined)
  return result
}

/**
 * Ids safe to write back into D2 source as `<id>.icon.near: ...`. Anything
 * with a space, quote or other syntax character would need escaping rules we'd
 * have to reverse-engineer from the compiler; such a container just keeps the
 * default node placement instead of getting a header band.
 */
const PLAIN_ID = /^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*$/

/**
 * Reduces the compiled shape tree to what `buildStyleRules` needs: which
 * shapes are containers, which carry an icon, and how wide D2 sized them.
 */
function readShapes(shapes: Shape[]): ShapePlan[] {
  const ids = shapes.map((shape) => shape.id)

  return shapes
    .filter((shape) => PLAIN_ID.test(shape.id))
    .map((shape) => ({
      id: shape.id,
      isContainer: ids.some((other) => other.startsWith(`${shape.id}.`)),
      hasIcon: Boolean(shape.icon),
      outlined: (shape.classes ?? []).some(isOutlineClass),
      width: shape.width,
    }))
}

/**
 * How many passes the container sizing loop gets. Growing a container also
 * grows its parent, so each pass settles one more level of nesting — and a
 * container that stops fitting because a *sibling* grew needs another. The loop
 * stops as soon as every header fits; this only caps a pathologically deep
 * diagram, which then renders with a slightly tight header rather than spinning.
 */
const MAX_SIZING_PASSES = 8

/**
 * The heights to ask for so every container's header fits, given how the
 * diagram came out with the heights currently in effect. Returns null once
 * they all fit, which is what ends the sizing loop.
 */
function resizeContainers(
  plans: ShapePlan[],
  shapes: Shape[],
  current: Record<string, number>,
): Record<string, number> | null {
  const byId = new Map(shapes.map((shape) => [shape.id, shape]))
  const next = { ...current }
  let short = false

  for (const plan of plans) {
    const shape = byId.get(plan.id)
    if (!plan.isContainer || !shape) continue

    const childTops = shapes
      .filter((other) => other.id.startsWith(`${plan.id}.`))
      .map((child) => child.pos.y)
    if (childTops.length === 0) continue

    const labelHeight = 'labelHeight' in shape ? shape.labelHeight : 0
    const topBand = Math.min(...childTops) - shape.pos.y
    const shortfall = containerHeaderHeight(labelHeight, plan.hasIcon) - topBand
    // Only ever grow. A container can already have more room above its first
    // child than the header needs — elk reserves space there for edges routed
    // into it — and since D2's `height:` is a floor, asking for less is a no-op
    // that would keep the loop running until it hits the pass limit.
    if (shortfall <= 1) continue

    next[plan.id] = containerHeightFor(shape.height, shortfall, labelHeight, plan.hasIcon)
    short = true
  }

  return short ? next : null
}

export async function renderD2(
  code: string,
  config: D2Config,
  uiTheme: Theme,
): Promise<{ svg: string } | { error: string }> {
  try {
    const svg = await enqueue(async () => {
      const d2 = getD2()
      const source = resolveScwIcons(code, uiTheme)
      // Every pass needs the same fonts: D2 measures each label to size its
      // shapes, so what one pass reports only matches the next if both laid
      // text out with the same faces.
      const fonts = await loadDiagramFonts()

      // The rules need measurements only a previous compile can give, and D2's
      // glob filters can't express any of them. First find the shape tree, then
      // size the containers against how the diagram actually comes out.
      //
      // That last part has to iterate: making room in a container's header
      // makes the container taller, which makes *its* parent taller too, so a
      // single calculation is stale for every level above the deepest. Each
      // pass settles one more level; most diagrams need one.
      const prelude = (layout: DiagramLayout) => buildConfigPrelude(config, uiTheme, layout) + source

      const structure = await d2.compile(prelude(EMPTY_LAYOUT), fonts)
      const shapes = readShapes(structure.diagram.shapes)

      let containerHeights: Record<string, number> = {}
      let compiled = await d2.compile(prelude({ shapes, containerHeights }), fonts)

      for (let pass = 0; pass < MAX_SIZING_PASSES; pass += 1) {
        const resized = resizeContainers(shapes, compiled.diagram.shapes, containerHeights)
        if (!resized) break
        containerHeights = resized
        compiled = await d2.compile(prelude({ shapes, containerHeights }), fonts)
      }

      const layout: DiagramLayout = { shapes, containerHeights }
      // `scale: 1` is what makes D2 write explicit width/height onto the SVG
      // root left to itself it emits a viewBox only, meaning "stretch me to
      // whatever box you have" — which takes sizing out of the preview's hands
      // (see naturalSize in Preview.tsx).
      const rendered = await d2.render(compiled.diagram, {
        ...compiled.renderOptions,
        scale: 1,
        pad: SCW_DIAGRAM_GEOMETRY.canvasPadding,
      })
      return layoutDiagram(rendered, compiled.diagram.shapes, containerIds(layout))
    })
    return { svg }
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) }
  }
}
