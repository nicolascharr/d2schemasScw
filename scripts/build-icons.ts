#!/usr/bin/env bun
/**
 * Generates public/icons/scw/{light,dark}/*.svg and
 * src/assets/scw-icons-manifest.json
 * from every @ultraviolet/icons ProductIcon/CategoryIcon (Scaleway's design
 * system), for use as D2 `icon:` references in architecture diagrams.
 *
 * Unlike mermaid (which has an iconify pack registry), D2's `icon:` field is
 * just a URL to an SVG/PNG. So instead of one repackaged iconify JSON, this
 * renders each component to a standalone static SVG file under public/
 * (served as-is, referenced by path at runtime), and writes a small manifest
 * of the available names.
 *
 * The icon set is discovered from the package's public barrel exports
 * (`@ultraviolet/icons/product` / `/category`) rather than a hand-typed map,
 * so newly added Scaleway product icons show up automatically instead of
 * silently being unavailable until someone remembers to add an entry.
 *
 * @ultraviolet/icons ships React components, not raw SVG files, so we render
 * each one to static markup with react-dom/server.
 *
 * Run with: bun run icons
 */
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { consoleDarkerTheme, consoleLightTheme } from "@ultraviolet/themes";

// Not real infra/product icons — internal codenames, or icon-of-an-icon /
// programming-language logos that don't belong in an architecture diagram.
const PRODUCT_EXCLUDE = new Set([
  "JeroProductIcon",
  "NabuProductIcon",
  "CbProductIcon",
  "IconElasticMetalProductIcon",
  "IconSdkProductIcon",
  "IconSdkJsProductIcon",
  "SdkGoProductIcon",
  "SdkPythonProductIcon",
  "TrycatchProductIcon",
]);

// Scaleway Console navigation categories (billing, docs, profile, ...), not
// architecture-diagram concepts.
const CATEGORY_EXCLUDE = new Set([
  "BusinessDetailsCategoryIcon",
  "BillingCategoryIcon",
  "DevToolsCategoryIcon",
  "DocumentationCategoryIcon",
  "InteractiveDemosCategoryIcon",
  "LabsCategoryIcon",
  "OrganizationDashboardCategoryIcon",
  "OrganizationNotificationsCategoryIcon",
  "PartnersCategoryIcon",
  "PinCategoryIcon",
  "PrivacyCategoryIcon",
  "ProfileCategoryIcon",
  "ProfileNotificationsCategoryIcon",
  "UseCaseCategoryIcon",
  "UseCasesCategoryIcon",
]);

/** PascalCase export name -> kebab-case D2 icon name, e.g. "SslCertificates" -> "ssl-certificates". */
function toKebabCase(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

/**
 * @ultraviolet/icons ships each icon with its fill colors baked into the path
 * markup *and* a `fillWeak` / `fill` / `fillStrong` class on every shape. In a
 * React app the classes are what actually decide the color: the package's
 * vanilla-extract stylesheet binds them to `theme.colors.other.icon.<family>`,
 * which is how the icons follow the light/dark theme. Rendering a component to
 * a standalone .svg file drops that stylesheet, leaving only the baked-in
 * light-theme hexes — which is why the icons used to sit as bright lavender
 * badges on a dark diagram.
 *
 * So resolve the classes here instead, once per theme and against one chosen
 * variant, and emit two files per icon. The baked-in hex is used only as a
 * fallback for the handful of shapes Ultraviolet leaves unclassed, mapped by
 * the prominence each known color stands for. Resolving by prominence rather
 * than by hex also settles a long-standing quirk in the same pass: a couple of
 * design-system revisions left near-duplicate purples across the set, and a
 * few icons (artifact-registry, file-storage, vpn, ...) already ship in the
 * dark-badge style the rest only get here. Every icon ends up agreeing, and it
 * keeps working for icons added later.
 *
 * Any fill outside the known set (e.g. a third-party brand logo) is left
 * untouched, so those keep their authentic colors.
 */
type Prominence = "fillWeak" | "fill" | "fillStrong";
type IconFamily = "product" | "category";
type IconTheme = "light" | "dark";

const UV_THEMES = { light: consoleLightTheme, dark: consoleDarkerTheme } as const;

/**
 * Product and category icons are two separate token families, and picking the
 * wrong one is not subtle: product `original.fill` is white, so a category
 * icon painted from it disappears into the page.
 *
 * Within products, Ultraviolet offers four variants; `original` is the solid
 * purple badge with a white glyph, which holds its own against a diagram's
 * filled containers far better than `primary`'s tinted-background version.
 * Categories only offer `primary` / `neutral`, and only carry `fill` and
 * `fillStrong` — they have no badge to tint.
 */
const VARIANTS = { product: "original", category: "primary" } as const;

function palette(family: IconFamily, theme: IconTheme): Partial<Record<Prominence, string>> {
  const icon = UV_THEMES[theme].colors.other.icon;
  return family === "product"
    ? icon.product[VARIANTS.product]
    : icon.category[VARIANTS.category];
}

/** Light-theme hexes Ultraviolet bakes in, by the prominence each stands for. */
const HEX_PROMINENCE = new Map<string, Prominence>([
  ["#eef", "fillWeak"],
  ["#f1eefc", "fillWeak"],
  ["#4f0599", "fill"],
  ["#521094", "fill"],
  // The icons that already ship dark-badged put a white glyph on it; with the
  // badge itself classed `fillWeak`, white is that icon's main line art.
  ["#fff", "fill"],
  ["#ffffff", "fill"],
  ["#a365f6", "fillStrong"],
  ["#a060f6", "fillStrong"],
  ["#bf95f9", "fillStrong"],
]);

function recolor(svgMarkup: string, family: IconFamily, theme: IconTheme): string {
  const colors = palette(family, theme);

  // A class is sometimes set on a wrapping <g> that child <path>s inherit
  // their fill from, rather than on each path directly.
  return svgMarkup.replace(/<(?:path|rect|circle|polygon|g)\b[^>]*\/?>/g, (tag) => {
    const fillMatch = tag.match(/fill="([^"]*)"/);
    if (!fillMatch) return tag;
    const fill = fillMatch[1].toLowerCase();
    if (fill === "none" || fill === "currentcolor") return tag;

    const className = tag.match(/class="([^"]*)"/)?.[1] ?? "";
    const prominence: Prominence | undefined = className.includes("fillWeak")
      ? "fillWeak"
      : className.includes("fillStrong")
        ? "fillStrong"
        : className.split(/\s+/).includes("fill")
          ? "fill"
          : HEX_PROMINENCE.get(fill);

    // Unrecognized (e.g. a brand logo), or a prominence this family has no
    // token for — leave the icon's own color alone.
    const next = prominence && colors[prominence];
    return next ? tag.replace(/fill="[^"]*"/, `fill="${next}"`) : tag;
  });
}

function extractSvg(svgMarkup: string, family: IconFamily, theme: IconTheme): string {
  // Strip the <title> element mermaid/D2 don't need in the icon body, keep
  // everything else (including the outer <svg> tag) since D2 loads these as
  // standalone image files, not a repackaged sprite. renderToStaticMarkup
  // omits the xmlns attribute (it's implicit when inlined in an HTML
  // document), but a standalone .svg file loaded via D2's `icon:` needs it
  // declared or browsers refuse to render it as an image at all.
  return recolor(
    svgMarkup
      .replace(/<title>.*?<\/title>/s, "")
      .replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '),
    family,
    theme,
  );
}

async function discover(subpath: "product" | "category", exclude: Set<string>): Promise<string[]> {
  const mod: Record<string, unknown> = await import(`@ultraviolet/icons/${subpath}`);
  const suffix = subpath === "product" ? "ProductIcon" : "CategoryIcon";
  return Object.keys(mod)
    .filter((name) => name.endsWith(suffix) && !exclude.has(name))
    .sort();
}

async function renderIcon(subpath: IconFamily, exportName: string): Promise<Record<IconTheme, string>> {
  const mod = await import(`@ultraviolet/icons/${subpath}/${exportName}`);
  const Component = mod[exportName];
  if (!Component) {
    throw new Error(`Export "${exportName}" not found in @ultraviolet/icons/${subpath}/${exportName}`);
  }
  const markup = renderToStaticMarkup(createElement(Component, { title: exportName }));
  return { light: extractSvg(markup, subpath, "light"), dark: extractSvg(markup, subpath, "dark") };
}

async function main() {
  const outDir = resolve(import.meta.dirname, "../public/icons/scw");
  await rm(outDir, { recursive: true, force: true });
  await mkdir(resolve(outDir, "light"), { recursive: true });
  await mkdir(resolve(outDir, "dark"), { recursive: true });

  const productNames = await discover("product", PRODUCT_EXCLUDE);
  const categoryNames = await discover("category", CATEGORY_EXCLUDE);

  const names: string[] = [];
  const errors: string[] = [];
  const seen = new Map<string, string>();

  async function renderAll(exportNames: string[], subpath: IconFamily, suffix: string, prefix: string) {
    for (const exportName of exportNames) {
      const iconName = `${prefix}${toKebabCase(exportName.slice(0, -suffix.length))}`;
      const existing = seen.get(iconName);
      if (existing) {
        errors.push(`${iconName}: collides with ${existing} (from ${exportName})`);
        continue;
      }
      try {
        const rendered = await renderIcon(subpath, exportName);
        await Promise.all(
          (Object.keys(rendered) as IconTheme[]).map((theme) =>
            writeFile(resolve(outDir, theme, `${iconName}.svg`), rendered[theme]),
          ),
        );
        seen.set(iconName, exportName);
        names.push(iconName);
      } catch (err) {
        errors.push(`${subpath}/${exportName}: ${(err as Error).message}`);
      }
    }
  }

  await renderAll(productNames, "product", "ProductIcon", "");
  await renderAll(categoryNames, "category", "CategoryIcon", "cat-");

  if (errors.length > 0) {
    console.error(`\nFailed to render ${errors.length} icon(s):`);
    for (const e of errors) console.error(`  - ${e}`);
    if (names.length === 0) process.exit(1);
  }

  const manifestPath = resolve(import.meta.dirname, "../src/assets/scw-icons-manifest.json");
  await mkdir(dirname(manifestPath), { recursive: true });
  await writeFile(manifestPath, JSON.stringify(names.sort(), null, 2));

  const written = (await readdir(resolve(outDir, "light"))).length;
  console.log(`Wrote ${written} icon(s) x 2 themes (light / darker) to ${outDir}`);
  console.log(`Wrote manifest of ${names.length} name(s) to ${manifestPath}`);
}

main();
