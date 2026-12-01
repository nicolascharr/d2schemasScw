import type { Shape } from '@terrastruct/d2'
import { SCW_DIAGRAM_GEOMETRY, SCW_TABLE_HEADER_TEXT } from './scwGraphTheme'

/**
 * Final placement pass over D2's rendered SVG, for the two things the
 * language itself can't express.
 *
 * **Icon size.** D2 derives it from the shape box —
 * `min(min(width, height) / 2, 64)` — with no field to override, so a node
 * whose label is short ("DNS") gets a visibly smaller icon than the one next
 * to it, and every icon shrinks as soon as the box is tightened. Every icon
 * is pinned to `iconSize` here instead, and the icon/label stack is laid out
 * to the DS spacing the box was sized for in `d2Config.ts`.
 *
 * **Container headers.** `label.near` picks one of nine fixed anchors with no
 * offset, and none of them stacks a title under an icon. The pair is re-laid
 * here as the same icon-over-name group the nodes use, centered on the
 * container's top edge — in the room `containerHeight` made for it.
 *
 * D2's output is a flat list of one `<g class="<base64 of the shape id>">` per
 * shape — nested shapes are siblings, not descendants — each holding its
 * `<rect>` (wrapped in a `<g class="shape">`), `<image>` (icon) and `<text>`
 * (label). Anything unexpected — no icon, no label, an id that isn't
 * base64-encodable — is left exactly as D2 drew it.
 */
export function layoutDiagram(svg: string, shapes: Shape[], containerIds: string[]): string {
  const containers = new Set(containerIds)
  const laidOut = shapes.filter((shape) => shape.icon || containers.has(shape.id))
  if (laidOut.length === 0) return svg

  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  if (doc.querySelector('parsererror')) return svg

  const headers: { icon: Element | null; label: Element; rect: Element; group: Element }[] = []

  for (const shape of laidOut) {
    const group = findShapeGroup(doc, shape.id)
    const icon = group && directChild(group, 'image')
    const label = group && directChild(group, 'text')
    // The <rect> sits one level down, inside D2's `<g class="shape">`
    // wrapper; the icon and label are direct children of the shape group.
    const rect = group?.querySelector('rect') ?? null
    const box = boxOf(rect)
    if (!label || !box) continue

    if (containers.has(shape.id)) {
      placeContainerHeader(box, icon, label)
      if (rect && group) headers.push({ icon, label, rect, group })
    } else if (icon) {
      placeNodeStack(box, icon, label)
    }
  }

  trimContainerFooters(doc, shapes)
  restyleTableHeaders(doc)
  raiseContainerHeaders(doc, headers)
  return new XMLSerializer().serializeToString(doc.documentElement)
}

interface Point {
  x: number
  y: number
}

interface Route {
  path: Element
  points: Point[]
}

/** How far outside a border D2 still counts as anchored to it. It leaves a
 *  couple of pixels for the arrowhead; `space['1']` covers that comfortably
 *  without reaching unrelated geometry. */
const ANCHOR_TOLERANCE = 8

function readRoutes(doc: Document): Route[] {
  return [...doc.querySelectorAll('path.connection')].map((path) => {
    const numbers = (path.getAttribute('d') ?? '').match(/-?[\d.]+/g) ?? []
    const points: Point[] = []
    for (let i = 0; i + 1 < numbers.length; i += 2) {
      points.push({ x: Number.parseFloat(numbers[i]), y: Number.parseFloat(numbers[i + 1]) })
    }
    return { path, points }
  })
}

/** Moves the y of a path's first or last coordinate pair, arrowhead included —
 *  `marker-end` follows the geometry. */
function shiftEndpoint(path: Element, end: 'first' | 'last', dy: number) {
  const d = path.getAttribute('d') ?? ''
  const numbers = [...d.matchAll(/-?[\d.]+/g)]
  if (numbers.length < 4 || numbers.length % 2 !== 0) return

  const match = numbers[end === 'first' ? 1 : numbers.length - 1]
  const index = match.index ?? -1
  if (index < 0) return

  const moved = (Number.parseFloat(match[0]) + dy).toFixed(6)
  path.setAttribute('d', d.slice(0, index) + moved + d.slice(index + match[0].length))
}

/**
 * Splits the routing that sits in the space a trim is about to remove into the
 * ends that can come with it and the rest, which can't.
 *
 * elk routes edges against the boxes it laid out, so pulling a bottom edge up
 * afterwards abandons whatever was threaded along it. An edge that merely
 * *passes* through the space can't be helped — re-routing it is elk's job, not
 * ours — but one that *ends* on the border being moved is just a line that has
 * to get shorter, and that we can do: the endpoint keeps its offset from the
 * edge it was anchored to, so the arrow still lands on the box.
 */
function routingInBand(routes: Route[], box: Box, height: number) {
  const removedTop = box.y + height
  const oldBottom = box.y + box.height
  const inColumn = (p: Point) =>
    p.x >= box.x - ANCHOR_TOLERANCE && p.x <= box.x + box.width + ANCHOR_TOLERANCE
  const onBorder = (p: Point) => Math.abs(p.y - oldBottom) <= ANCHOR_TOLERANCE

  const anchored: { route: Route; end: 'first' | 'last' }[] = []
  let blocked = false

  for (const route of routes) {
    const { points } = route
    for (const [index, point] of points.entries()) {
      if (!inColumn(point) || point.y < removedTop || point.y > oldBottom + ANCHOR_TOLERANCE) continue

      const end = index === 0 ? 'first' : index === points.length - 1 ? 'last' : null
      const neighbour = points[index === 0 ? 1 : points.length - 2]
      // Only a straight vertical tail that really ends on *this* border can be
      // shortened without bending the route into something elk never drew. An
      // end further up the band belongs to something inside, e.g. a nested
      // container whose own trim already moved it.
      if (end && neighbour && onBorder(point) && Math.abs(neighbour.x - point.x) < 1) {
        anchored.push({ route, end })
      } else {
        blocked = true
      }
    }
  }

  return { anchored, blocked }
}

/**
 * Lifts every container header above the connections and gives its title a
 * halo, so an edge routed into the container doesn't cut across the icon and
 * the words.
 *
 * D2 emits every connection after every shape, so a line entering a container
 * is painted over its header — and the header sits in the middle of the top
 * edge, exactly where edges come in. elk can't be told to route around it: the
 * band is empty as far as layout is concerned, and D2 exposes no way to
 * reserve it. Moving the header to the end of the document is the honest
 * compromise: the line passes *behind* it, which is what a reader expects
 * anyway, and the halo keeps the letters from being split by whatever grazes
 * them.
 *
 * The halo is painted with the container's own fill — taken from its
 * `fill-<slot>` class as the matching `stroke-<slot>`, so it follows the
 * light/dark switch rather than freezing one theme's colour; or, for a
 * palette class, from the hex D2 wrote for the theme it compiled against.
 */
function raiseContainerHeaders(
  doc: Document,
  headers: { icon: Element | null; label: Element; rect: Element; group: Element }[],
) {
  if (headers.length === 0) return
  // The shape group's own parent — every shape and every connection is a
  // sibling there, so appending puts the layer after all of them.
  const parent = headers[0].group.parentNode
  if (!parent) return

  const layer = doc.createElementNS('http://www.w3.org/2000/svg', 'g')
  layer.setAttribute('class', 'scw-container-headers')

  for (const { icon, label, rect } of headers) {
    const fillSlot = /\bfill-([A-Z]{1,2}\d)\b/.exec(rect.getAttribute('class') ?? '')?.[1]
    // A palette class (`class: info`) fills with a plain hex rather than a
    // theme slot. That hex was already resolved for the current theme, so it
    // can back the halo directly. A transparent `*-outline` zone has nothing
    // to paint a halo with, and keeps none.
    const fillColor = rect.getAttribute('fill')
    const paintsHalo = fillSlot || (fillColor && fillColor !== 'transparent' && fillColor !== 'none')
    if (paintsHalo) {
      const style = (label as unknown as SVGTextElement).style
      if (fillSlot) {
        label.setAttribute('class', `${label.getAttribute('class') ?? ''} stroke-${fillSlot}`.trim())
      } else if (fillColor) {
        style.stroke = fillColor
      }
      style.strokeWidth = `${SCW_DIAGRAM_GEOMETRY.headerHalo}px`
      style.strokeLinejoin = 'round'
      // Without this the halo is drawn over the glyphs it is meant to back.
      style.paintOrder = 'stroke'
    }
    if (icon) layer.append(icon)
    layer.append(label)
  }

  parent.appendChild(layer)
}

/**
 * Repaints a `sql_table`'s header band in the primary colour, with its top
 * corners following the table's own radius.
 *
 * D2 draws the header as a plain square-cornered `<rect>` over the rounded
 * table body and relies on a clip path to trim it — but it emits that clip path
 * under a base32-encoded id while referencing it by the raw shape id, so the
 * reference never resolves and the corners stay square. Rather than patch
 * around that, the rect is replaced by a path rounded to the same
 * `borderRadius` the rest of the diagram uses.
 *
 * The fill moves from `fill-N1` (D2's inverted neutral) to `fill-B2`, which is
 * `primary.backgroundStrong` in the Scaleway ramp — a class rather than a hex,
 * so it still follows the light/dark switch baked into the SVG. The title on
 * top has to move with it: D2 paints it in the neutral canvas colour, which is
 * black on the darker theme.
 */
function restyleTableHeaders(doc: Document) {
  const { borderRadius: radius } = SCW_DIAGRAM_GEOMETRY

  for (const header of doc.querySelectorAll('rect.class_header')) {
    const box = boxOf(header)
    if (!box) continue

    // The body's stroke straddles its edge, so a header drawn flush to the
    // rect paints over the inner half of it and reads as sitting *on* the
    // border. Inset by half the stroke to tuck it inside.
    const inset = strokeWidthOf(header.parentElement?.querySelector('rect.shape')) / 2
    const x = box.x + inset
    const y = box.y + inset
    const w = box.width - 2 * inset
    const h = box.height - inset
    const r = Math.max(0, radius - inset)
    const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute(
      'd',
      `M ${x} ${y + r} A ${r} ${r} 0 0 1 ${x + r} ${y} L ${x + w - r} ${y} ` +
        `A ${r} ${r} 0 0 1 ${x + w} ${y + r} L ${x + w} ${y + h} L ${x} ${y + h} Z`,
    )
    path.setAttribute('class', 'class_header fill-B2')

    // Inline, because the `.text` rule in D2's own stylesheet outranks both the
    // class and the presentation attribute.
    const title = header.parentElement?.querySelector('text.fill-N7')
    if (title) (title as unknown as SVGTextElement).style.fill = SCW_TABLE_HEADER_TEXT

    header.replaceWith(path)
  }
}

/**
 * Pulls every container's bottom edge up to `containerPadding` below its last
 * child.
 *
 * D2 pads a container symmetrically and only lets the box *grow*, splitting the
 * extra evenly — so the height bought to fit a stacked header (see
 * `containerHeightFor`) lands the same amount again under the children, where
 * nothing needs it. The rect is ours to resize once the layout is settled, and
 * the space being removed is empty by construction.
 *
 * Deepest first, so a parent measures against its children's *trimmed* bottoms
 * rather than their original ones.
 */
function trimContainerFooters(doc: Document, shapes: Shape[]) {
  const { containerPadding } = SCW_DIAGRAM_GEOMETRY
  const routes = readRoutes(doc)
  const depth = (id: string) => id.split('.').length
  const children = new Map<string, string[]>()

  for (const shape of shapes) {
    const parent = shape.id.slice(0, shape.id.lastIndexOf('.'))
    if (parent) children.set(parent, [...(children.get(parent) ?? []), shape.id])
  }

  const rects = new Map<string, { element: Element; box: Box }>()
  for (const shape of shapes) {
    const rect = findShapeGroup(doc, shape.id)?.querySelector('rect')
    const box = boxOf(rect ?? null)
    if (rect && box) rects.set(shape.id, { element: rect, box })
  }

  for (const id of [...children.keys()].sort((a, b) => depth(b) - depth(a))) {
    const container = rects.get(id)
    if (!container) continue

    const bottoms = (children.get(id) ?? [])
      .map((child) => rects.get(child))
      .filter((child) => child !== undefined)
      .map((child) => child.box.y + child.box.height)
    if (bottoms.length === 0) continue

    const height = Math.max(...bottoms) + containerPadding - container.box.y
    // Only ever trim: a container that already fits its children snugly is
    // left exactly as D2 laid it out.
    if (height >= container.box.height) continue

    const { anchored, blocked } = routingInBand(routes, container.box, height)
    if (blocked) continue

    const lifted = container.box.height - height
    for (const { route, end } of anchored) {
      shiftEndpoint(route.path, end, -lifted)
      // Keep the cached geometry in step, or the parent's trim would see this
      // end where it used to be and move it a second time.
      route.points[end === 'first' ? 0 : route.points.length - 1].y -= lifted
    }
    container.element.setAttribute('height', String(height))
    container.box.height = height
  }
}

interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** Icon centered at the top of the box, product name `iconLabelGap` below it. */
function placeNodeStack(box: Box, icon: Element, label: Element) {
  const { iconSize, nodePadding, iconLabelGap } = SCW_DIAGRAM_GEOMETRY

  const iconY = box.y + nodePadding
  resize(icon, box.x + (box.width - iconSize) / 2, iconY, iconSize)

  // D2 sets the baseline one font-size below the label box's top edge; match
  // that so the visible gap really is `iconLabelGap`.
  label.setAttribute('x', String(box.x + box.width / 2))
  label.setAttribute('y', String(iconY + iconSize + iconLabelGap + fontSizeOf(label)))
  setTextAnchor(label, 'middle')
}

/**
 * Icon over title, centered together in the container's header band — or just
 * the title, padded the same, when the container has no icon. D2 would place a
 * title-only label at its own small offset from the top edge, which leaves the
 * room made for it sitting underneath instead of around it.
 */
function placeContainerHeader(box: Box, icon: Element | null, label: Element) {
  const { iconSize, containerPadding, iconLabelGap } = SCW_DIAGRAM_GEOMETRY

  let labelTop = box.y + containerPadding
  if (icon) {
    resize(icon, box.x + (box.width - iconSize) / 2, labelTop, iconSize)
    labelTop += iconSize + iconLabelGap
  }

  label.setAttribute('x', String(box.x + box.width / 2))
  label.setAttribute('y', String(labelTop + fontSizeOf(label)))
  setTextAnchor(label, 'middle')
}

function resize(icon: Element, x: number, y: number, size: number) {
  icon.setAttribute('x', String(x))
  icon.setAttribute('y', String(y))
  icon.setAttribute('width', String(size))
  icon.setAttribute('height', String(size))
}

/** D2 writes `text-anchor` into the inline style, which wins over the attribute. */
function setTextAnchor(label: Element, anchor: 'start' | 'middle') {
  label.setAttribute('text-anchor', anchor)
  ;(label as unknown as SVGTextElement).style.textAnchor = anchor
}

/** D2 tags each shape's group with the base64 of its (dotted) id. */
function findShapeGroup(doc: Document, id: string): Element | null {
  let encoded: string
  try {
    encoded = btoa(id)
  } catch {
    return null // non-Latin1 id; btoa can't encode it and neither did D2.
  }
  // `~=` rather than `=`: a shape with a D2 class (`class: info`) gets that
  // name appended to the group's class list, after the encoded id.
  return doc.querySelector(`g[class~="${CSS.escape(encoded)}"]`)
}

function directChild(parent: Element | null, tag: string): Element | null {
  for (const child of parent?.children ?? []) {
    if (child.tagName.toLowerCase() === tag) return child
  }
  return null
}

function boxOf(rect: Element | null): Box | null {
  if (!rect) return null
  const values = (['x', 'y', 'width', 'height'] as const).map((name) =>
    Number.parseFloat(rect.getAttribute(name) ?? ''),
  )
  if (values.some((value) => !Number.isFinite(value))) return null
  const [x, y, width, height] = values
  return { x, y, width, height }
}

function strokeWidthOf(element: Element | null | undefined): number {
  const match = /stroke-width:\s*([\d.]+)/.exec(element?.getAttribute('style') ?? '')
  return match ? Number.parseFloat(match[1]) : 0
}

function fontSizeOf(label: Element): number {
  const match = /font-size:\s*([\d.]+)/.exec(label.getAttribute('style') ?? '')
  return match ? Number.parseFloat(match[1]) : 16
}
