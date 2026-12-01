# Scaleway D2 Diagram Editor (beta)

> [!IMPORTANT]
> **Unofficial proof of concept.** This is an independent, community project — it is not built, maintained, or endorsed by Scaleway. It uses Scaleway's public `@ultraviolet/icons` package and brand icon for convenience.
>
> Fork of [Slashgear/scw-d2](https://github.com/Slashgear/scw-d2) by Antoine Caron, MIT-licensed. This copy restyles the editor and the diagrams onto Ultraviolet design tokens.

A single-page React app for writing [D2](https://d2lang.com) diagrams with a curated set of Scaleway product icons, live preview, dark/light rendering, and shareable URLs. D2 compiles and renders entirely in the browser via [`@terrastruct/d2`](https://github.com/terrastruct/d2/tree/master/d2js/js)'s WebAssembly build (the same approach as the official [D2 Playground](https://play.d2lang.com)) — no backend, no server-side rendering. Built with Vite, deployed as a static site to GitHub Pages.

Sibling project: `scw-mermaid` does the same thing for Mermaid `architecture-beta` diagrams.

![Screenshot of the Scaleway D2 Diagram Editor showing the source editor on the left and a rendered 3-tier web app diagram with Scaleway icons on the right](.github/screenshot.png)

## Features

- D2 source editor (left, CodeMirror with syntax highlighting) with a live-rendered preview (right)
- Toolbar: copy source, copy a shareable link, export as SVG or PNG, and a diagram layout panel (sketch mode)
- A diagram theme picker: Scaleway's own purple-branded theme (default, follows the app's light/dark toggle automatically) or any of D2's ~20 built-in numbered themes
- App chrome, diagram and editor are all drawn from [`@ultraviolet/themes`](https://www.npmjs.com/package/@ultraviolet/themes) and typeset in Inter — see [Design system](#design-system) and [Fonts](#fonts) below
- Diagram state (source, theme, sketch mode) is encoded in the URL for sharing. Theme/layout settings are kept out of the editable source itself — they're prepended only at compile time — so the editor stays free of a multi-line color block and "Copy code" gives back a clean diagram (shapes/connections only, not the Scaleway color theme)
- A colour palette beyond the primary purple — `class: info`, `class: success-edge`, `class: [secondary-outline; dashed]`, ... — drawn from Ultraviolet's neutral, info, success, warning, danger and secondary ramps (see [Colour palette](#colour-palette))
- ~190 Scaleway icons (compute, storage, network, database, security, ...) available as `icon: scw:icon-name` in diagrams

## Documentation

- [D2 language tour](https://d2lang.com/tour/intro) — full syntax reference (shapes, connections, containers, ...)
- [D2 icons & images](https://d2lang.com/tour/icons) — how the `icon:` field works
- [D2 themes](https://d2lang.com/tour/themes) — built-in themes and the `theme-overrides` mechanism this app uses for its Scaleway theme
- [Ultraviolet](https://github.com/scaleway/ultraviolet) — Scaleway's design system, the source of every token in this app

The same D2 docs link is also available from the **D2 docs** link in the app's toolbar.

## Getting started

```sh
bun install
bun run dev
```

npm, pnpm and yarn work too — the scripts call `node` directly and name no package manager. Node 24+
is required: the generators below are TypeScript run straight by node, which needs its type
stripping.

### On CodeSandbox

Create a **Devbox**, not a Sandbox — the "Server" tab in the Create dialog, or (better) *Import from
GitHub*. The browser Sandbox runs an in-browser bundler with no shell, so it can't run the generators
below, can't fetch the fonts, and would choke on D2's 22 MB WASM. `.codesandbox/tasks.json` wires the
dev server to port 5173 and runs it on boot.

CodeSandbox installs with pnpm, which is why `dev` and `build` invoke `generate` explicitly instead
of relying on npm's `predev`/`prebuild` hooks: **pnpm ignores pre/post scripts** unless
`enable-pre-post-scripts` is set, so a hook-based chain would silently skip generation and boot the
app with no icons and no tokens.

`bun run dev` and `bun run build` both run `bun run generate` first — the icon pack, the design
tokens and the diagram fonts (see below) — so no manual step is needed. Each generator can also be
run on its own:

| Script | Writes | Source |
| --- | --- | --- |
| `bun run icons` | `public/icons/scw/{light,dark}/*.svg`, `src/assets/scw-icons-manifest.json` | `@ultraviolet/icons` |
| `bun run theme` | `src/generated/uv-theme.css` | `@ultraviolet/themes` |
| `bun run fonts` | `public/fonts/inter/*.ttf` | Google Fonts (upstream Inter) |

None of the generated output is committed — it's all in `.gitignore` and rebuilt from the installed
package versions, so bumping `@ultraviolet/*` picks up the new tokens and icons for free.

## Design system

Every colour, font, spacing step and corner radius in the app comes from
[`@ultraviolet/themes`](https://www.npmjs.com/package/@ultraviolet/themes) — there are no hand-picked
hex values left in the components. Two paths get the tokens where they're needed:

- **App chrome.** Tailwind needs its theme values as static CSS, so `scripts/build-uv-theme.ts`
  flattens the token objects into `src/generated/uv-theme.css` (`:root` for light, `.dark` for dark).
  `src/index.css` then maps a curated subset onto Tailwind's namespaces with `@theme inline`, which is
  what lets the components be written as `bg-neutral-weak`, `text-content-strong`, `rounded-large`,
  `gap-1`. Note the numeric spacing scale is deliberately *replaced* with Ultraviolet's 0.5rem steps,
  so `p-2` is a DS token rather than a coincidence. Regenerate explicitly with:

  ```sh
  bun run theme
  ```

- **Diagram and editor.** `src/lib/scwGraphTheme.ts` and `src/lib/scwEditorTheme.ts` import the token
  objects directly at runtime — the D2 colour ramp and the CodeMirror theme are both built from them,
  replacing `@codemirror/theme-one-dark` and its own greys.

Dark mode uses the console **darker** theme (pure-black surfaces), not the *dark* one. That choice is
made in exactly two places — the `.dark` block `build-uv-theme.ts` emits, and the `UV_THEMES` map in
`scwGraphTheme.ts` / `scwEditorTheme.ts` — so switching back to *dark* is a one-word change in each.

### Adding a token to the chrome

`build-uv-theme.ts` only flattens the token families the chrome uses (`neutral`, `primary`, `danger`,
`success`, `warning`, `info`, plus radii, spacing and a handful of text variants). To use something it
doesn't emit yet:

1. widen `COLOR_FAMILIES` / `TEXT_VARIANTS` in `scripts/build-uv-theme.ts` if the raw token isn't in
   `src/generated/uv-theme.css` after `bun run theme`;
2. map it into a Tailwind namespace in the `@theme inline` block of `src/index.css`, next to the
   existing ones — `--color-*`, `--radius-*`, `--spacing-*`, `--text-*`, `--shadow-*`;
3. use the utility it generates. Don't reach for a raw `var(--uv-*)` or an arbitrary value in a
   component; if a design need has no DS token behind it, that's worth raising rather than papering
   over locally.

## Fonts

Ultraviolet's typefaces are Inter (UI) and JetBrains Mono (code), and they reach the app by two
different routes because they're needed in two different forms.

**The interface** imports `@ultraviolet/fonts/fonts.css` from `src/index.css` — the design system's
own `@font-face` declarations, served from Scaleway's font CDN. `--uv-font-sans` / `--uv-font-mono`
come out of the theme tokens alongside them, so the family names in the CSS and the ones the
components ask for can't drift apart.

**The diagram** can't use that. D2 parses the font itself — it measures every label to size shapes
before laying them out, then embeds a subset in the SVG — so its `fontRegular` / `fontItalic` /
`fontSemibold` / `fontBold` compile options take raw **TTF bytes**. A stylesheet would style the page
and leave the rendered SVG on D2's own bundled Source Sans Pro. Since `@ultraviolet/fonts` ships woff2
only, `scripts/build-fonts.ts` fetches the same upstream Inter from Google Fonts as static TTF
instances into `public/fonts/inter/`, and `src/lib/diagramFonts.ts` loads and caches them for the
compiler.

Three things worth knowing if you touch this:

- Google Fonts content-negotiates on `User-Agent`. Modern ones get woff2; the script sends a bare
  `Mozilla/5.0` to get TTF back. If that fallback ever disappears the script fails loudly rather than
  writing a woff2 with a `.ttf` name.
- It asks for **static instances**, not the variable build — D2 would render a variable font at its
  default instance and every weight would collapse into one.
- The bytes cross into the WASM worker as JSON, where Go decodes each `[]byte` from base64. Passing
  the `Uint8Array` the published types ask for serializes as `{"0":...}` and the compiler rejects the
  request as invalid JSON, so `diagramFonts.ts` hands over base64 strings.

Downloading at build time (rather than fetching Google at runtime) keeps the served app free of any
third-party dependency and makes it render identically offline. If the font pack is missing at
runtime the render still succeeds — D2 falls back to its bundled font — so a diagram is never lost to
a failed font fetch.

## Diagram style

The Scaleway diagram style is applied as D2 source, prepended at compile time (never written back
into the editor) — see `src/lib/d2Config.ts`:

- every shape gets the DS `radii.xlarge` corner
- a node with an icon stacks the icon above its label, in a box sized to exactly
  `pad + icon + gap + label + pad` from the DS spacing scale
- a container has no outline: its fill already marks it out, and a border around it only competes
  with the borders of the nodes inside
- a container's header is the same stack — icon centered, title centered under it — padded
  `space['3']` above and below. A container without an icon gets the same padding around its title
  alone. Either way the title is set like the product names below it, not in D2's default, which
  grows the type with the nesting level and made the outermost titles the largest thing on screen
- every container ends `space['3']` below its last child

Those rules depend on measurements only a previous compile can supply, and D2's glob filters can't
express any of them, so `renderD2` compiles more than once: first to read the shape tree, then to size
the containers against how the diagram actually comes out.

### What had to be measured

None of this is documented; all of it came from reading the compiler's output back.

- A node's `height:` is padded by `labelHeight + 5`. That cancels the label out of
  `pad + icon + gap + label + pad`, leaving one constant for every node — see `nodeHeight()`.
- A **container's** `height:` is padded the same way *only when it carries an icon*; without one it
  is taken literally. Subtracting the band in both cases under-requests a title-only container by
  26px, which is what kept those titles cramped.
- A container's `height:` is a *floor*, not a clamp: children keep their size and the extra is split
  evenly between the top and bottom bands. That is what makes room for a stacked header.
- Icon size is derived from the shape box — `min(min(w, h) / 2, 64)` — with no field to override, so
  a node with a short label ends up with a visibly smaller icon than its neighbour.
- `label.near` offers nine fixed anchors and no offset, so no combination of them stacks a title
  under an icon.

The last two are corrected on the rendered SVG in `src/lib/svgLayout.ts`: every icon is pinned to
`sizing['800']`, and the icon/label stack and container header are laid out to the DS gaps from
there. A D2 upgrade is worth re-checking against all of it.

### The sizing loop

Growing a container makes it taller, which makes *its* parent taller too, so a single calculation is
stale for every level above the deepest — a nested container ends up with its title painted over by
its own first child. `renderD2` therefore iterates, each pass settling one more level, stopping as
soon as every header fits: one pass for a flat diagram, three for the deepest example.

The loop only ever **grows**. A container can already have more room above its first child than the
header needs — elk reserves space there for edges routed into it, and `region.vpc` in the Private
Networks example gets a 254px band that way. Since `height:` is a floor, asking for less is a no-op,
and a loop that keeps trying never converges: it just burns every pass on every render.

### Trimming the footer, without stranding edges

D2 pads a container symmetrically and splits any extra evenly, so the height bought for the header
lands the same amount again underneath, where nothing needs it. `trimContainerFooters` pulls each
bottom edge back up once the layout is settled, deepest first so a parent measures against its
children's trimmed bottoms.

The catch is that elk routes edges against the boxes it laid out, so moving a bottom edge afterwards
abandons whatever was threaded along it. The trim therefore looks at what is in the space it is about
to remove and distinguishes two cases:

- an edge that **ends** on that border is just a line that has to get shorter. Its endpoint is moved
  by the same delta, keeping the ~3px offset D2 leaves for the arrowhead, so the arrow still lands on
  the box. `marker-end` follows the geometry, so the head comes along. Only a straight vertical tail
  qualifies — anything else would bend the route into a shape elk never drew.
- an edge that merely **passes** through can't be helped; re-routing is elk's job. That container
  keeps the height D2 gave it.

An end only counts as anchored when it sits on *this* container's border; one further up the band
belongs to something inside. Endpoints moved by a child's trim are updated in the cached route geometry too, so the parent's trim
sees them where they now are rather than shifting them a second time.

### Headers above the connections

D2 emits every connection after every shape, so a line entering a container is painted over its
header — and the header sits in the middle of the top edge, exactly where edges come in. elk can't be
told to route around it: the band is empty as far as layout is concerned.

So the headers are moved to a layer appended at the end of the document. The line passes *behind* the
icon and the title, and the title carries a `space['0.5']` halo painted in the container's own fill —
taken from its `fill-<slot>` class as the matching `stroke-<slot>`, so it follows the light/dark
switch rather than freezing one theme's colour.

### Tables

A `sql_table` renders its header band in `fill-B2` (`primary.backgroundStrong`) with the title in
`primary.textStrong`, which is white in both console themes — D2 paints that title in the neutral
canvas colour, which is *black* on the darker theme.

The band's top corners follow the table's radius. D2 does emit a rounded clip path for it, but
registers it under a base32-encoded id while referencing it by the raw shape id, so the reference
never resolves and the corners stay square. Rather than patch around that, the rect is replaced by a
path rounded to the same `borderRadius` — inset by half the body's stroke, or it paints over the
inner half of the border it sits on.

### Colour palette

Purple alone can't tell a reader which part is managed and which is theirs, or which branch of a
decision tree means "no". So beyond the primary ramp, every diagram gets a set of D2 **classes**,
one per Ultraviolet sentiment, prepended with the rest of the style:

| Class | Paints | Typical use |
| --- | --- | --- |
| `<family>` | tinted fill, coloured title | a region (prod / staging), a node set apart (`neutral` for users, the internet) |
| `<family>-strong` | solid fill, DS-paired text | emphasis |
| `<family>-outline` | coloured border, no fill | a zone drawn around a group ("Public cloud" / "Private cloud") |
| `<family>-edge` | coloured line and label | a kind of traffic, a yes (`success-edge`) / no (`danger-edge`) branch |
| `dashed` | dashed stroke | combine with any of the above: `class: [info-edge; dashed]` |

`<family>` is one of `primary`, `secondary`, `neutral`, `info`, `success`, `warning`, `danger`.
The **Color palette (reference)** example shows every class and sits at the top of the sidebar, set
apart by a rule; the diagrams below it are listed alphabetically, so the primary-only ones alternate
with those that use the palette (Hybrid cloud, Kapsule, Security zones, ...).

How it's wired, in `src/lib/scwGraphTheme.ts` (`scwPaletteStyles`) and `d2Config.ts`:

- Every value is a DS token for the current theme (light or darker), resolved at compile time —
  fills from `background` / `backgroundStrong`, text from the family's matching `text` / `textStrong`,
  zone borders from the saturated `borderStrong`, and connections from `border`, which is the
  higher-contrast step as a 2px line (`warning.borderStrong` is a pale yellow that vanishes on white).
  Neutral is special-cased: its tint is `backgroundStrong` grey and *strong* is `backgroundStronger`.
- The classes are emitted for every diagram theme, so a diagram that uses them still compiles after
  switching to a numbered D2 theme. A `classes` block in the user's own source merges with them.
- A container normally loses its outline (`stroke-width: 0`). That explicit field would outrank a
  class, so containers carrying an `*-outline` class are skipped — the first compile pass reads each
  shape's `classes` to know.
- D2 appends a shape's classes to its SVG group's `class` list, so `svgLayout.ts` finds groups with
  `[class~=…]` rather than an exact match, and a container header's halo falls back to the hex fill
  D2 wrote when there's no `fill-<slot>` class (a transparent outline zone gets no halo).

**Container icons should be product icons.** Category icons (`scw:cat-*`) come from a different token
family with no badge behind the glyph, so one at the head of a container reads as a different kind of
mark from the products inside it. The bundled examples all use product icons (`scw:private-network`,
`scw:vpc`, ...) for that reason.

## Examples only

The sidebar lists the bundled examples and nothing else: there is no document library, no "new
diagram", and nothing is saved. Picking an example always loads what `examples.ts` currently ships;
edits in the editor last until you switch example or reload.

That is deliberate. Earlier versions kept a library in IndexedDB, which meant a copy of an example
taken the day someone first opened it — so changing `examples.ts` had no visible effect for anyone
who had already used the app, through any number of hard reloads. Diagram state still round-trips
through the share URL, which is the one place it belongs. `discardSavedDiagrams()` deletes the old
database on startup so those stale copies don't linger.

### Preview sizing

D2 emits an SVG with a `viewBox` and *no* `width`/`height` by default — "fit me to whatever box you
have". Dropped into the preview pane that means the browser stretches it to the full pane width and
derives the height from the aspect ratio, so a tall diagram overflows and the app's own zoom control
is scaling something whose 100% means nothing.

So the diagram is rendered with `scale: 1`, which makes D2 write real `width`/`height` onto the root,
and `Preview.tsx` reads them back. Zoom is then entirely the preview's: `scale: 1` really is one
diagram pixel per CSS pixel, and the readout in the corner is that number. On load — and on any pane
resize — the view fits the diagram inside the pane (`min(paneW/w, paneH/h)`, capped at 1 so a small
diagram is never magnified). Auto-fit switches off as soon as you zoom or pan, so an edit doesn't
yank the view back while you're looking at something; the percentage doubles as the button that turns
it back on.

`pad` is also lowered from D2's default 100px to `space['4']`, which is a lot less empty canvas to
scroll past and to crop out of an exported image.

Two flexbox details keep the panes honest, and both were invisible on a screen wide enough to fit the
diagram at its natural size. A flex item defaults to `min-width: auto`, so the preview refused to
shrink below the diagram's own width and squeezed the editor — far enough on a laptop that the zoom
control left the viewport; both panes carry `min-w-0`. And the `<svg>` is itself a flex item, so
flexbox shrank it to the pane's width *before* the zoom transform applied, letterboxing the diagram
into a corner via `preserveAspectRatio="xMinYMin"`; it carries `shrink-0`.

The border between the editor and the preview is a drag handle (`PaneDivider`). It takes no width in
the row — the grab area is absolutely positioned and straddles the border — so the two panes add up to
the row exactly and the minimum-width clamp doesn't have to know it exists.

**Layout engine.** elk only. Unlike dagre it routes connections orthogonally (straight segments,
square corners), which is what this style calls for; the picker was dropped and a `layout=dagre`
param on an older share link is read and ignored.

## The Scaleway icon pack

Scaleway's icons aren't published anywhere D2 can reference by URL, so `scripts/build-icons.ts` renders a curated subset of [`@ultraviolet/icons`](https://www.npmjs.com/package/@ultraviolet/icons) (Scaleway's design system) React components to static standalone SVG files via `react-dom/server`, written to `public/icons/scw/`. Unlike Mermaid's iconify-pack registry, D2's `icon:` field is just a URL — so instead of a repackaged sprite, this app recognizes a `scw:icon-name` shorthand and rewrites it to the real asset path right before compiling (see `src/lib/scwIcons.ts`). Generated files aren't committed — run explicitly with:

```sh
bun run icons
```

The icon set is discovered automatically from every `ProductIcon`/`CategoryIcon` the installed `@ultraviolet/icons` version exports (via `scripts/build-icons.ts`'s `discover()`), rather than a hand-typed map — so upgrading `@ultraviolet/icons` picks up new Scaleway product icons for free. A short `PRODUCT_EXCLUDE`/`CATEGORY_EXCLUDE` list in that script filters out internal codenames, SDK/language logos, and Scaleway Console navigation icons that aren't diagram-relevant. Each icon is written **twice**, to `public/icons/scw/light/` and `public/icons/scw/dark/`. In a React app a product icon follows the theme through its `fillWeak`/`fill`/`fillStrong` classes, which `@ultraviolet/icons`' stylesheet binds to `colors.other.icon.product` — but a standalone `.svg` has no stylesheet, so it would keep only the light-theme hexes baked into the path markup and sit as a bright lavender badge on a dark diagram. `build-icons.ts` resolves those classes itself, once per theme, and `scwIcons.ts` picks the matching folder for the app's current theme. (A diagram *exported* in one theme keeps that theme's icons, which is what you want in a document.)

Product and category icons are two separate token families, and each has its own variants. Product icons use `other.icon.product.**original**` — the solid purple badge with a white glyph, which holds up against a diagram's filled containers much better than `primary`'s tinted background. Category icons (the `cat-*` names, typically a container's own icon) use `other.icon.category.primary`; they have no badge, so only `fill` and `fillStrong` apply. Getting that split wrong is not subtle — product `original.fill` is white, so a category icon painted from it disappears into the page. Both are named in `VARIANTS` at the top of `build-icons.ts` if you want to try another.

Resolving by class rather than by hex also normalizes a long-standing quirk in the same pass: a couple of design-system revisions left near-duplicate purples across the set, and a handful of icons (artifact-registry, file-storage, vpn, ...) already ship in the dark-badge style the rest only get here. Any fill outside the known set (e.g. a brand logo referenced by a plain URL) is left untouched, so those keep their authentic colors.

Reference an icon in a diagram as `scw:<name>`, e.g.:

```
db: Managed Database {
  icon: scw:rdb
}
```

Browse the full set live in the app via the **Icons** toolbar button — it lists every available `scw:<name>`, with a preview, a filter box, and click-to-copy.

## Deployment

Pushing to `main` builds the app and deploys `dist/` to GitHub Pages via `.github/workflows/deploy.yml`. On a fresh repo, enable it once under **Settings → Pages → Source: GitHub Actions**.

## Contributing

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) for how to get set up. Please also read the [Code of Conduct](CODE_OF_CONDUCT.md). For security issues, see [SECURITY.md](SECURITY.md) instead of opening a public issue.

## License

[MIT](LICENSE)
