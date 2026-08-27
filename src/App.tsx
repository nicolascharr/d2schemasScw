import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Cheatsheet } from "./components/Cheatsheet";
import { D2Settings } from "./components/D2Settings";
import { Editor } from "./components/Editor";
import { IconBrowser } from "./components/IconBrowser";
import { PaneDivider } from "./components/PaneDivider";
import { Preview } from "./components/Preview";
import { Sidebar } from "./components/Sidebar";
import { Toolbar, type ToolbarPanel } from "./components/Toolbar";
import { DEFAULT_D2_CONFIG, type D2Config } from "./lib/d2Config";
import { D2_BUILTIN_THEMES } from "./lib/d2Themes";
import { discardSavedDiagrams } from "./lib/discardSavedDiagrams";
import { EXAMPLES, type Example } from "./lib/examples";
import { renderD2 } from "./lib/renderD2";
import { readStateFromUrl } from "./lib/share";
import { useTheme } from "./lib/theme";
import { useDebouncedValue } from "./lib/useDebouncedValue";

const initialUrlState = readStateFromUrl();
const SIDEBAR_OPEN_KEY = "scw-d2:sidebar-open";
const EDITOR_WIDTH_KEY = "scw-d2:editor-width";

/** Neither pane is much use narrower than this. */
const MIN_PANE_WIDTH = 280;

function storedEditorWidth(): number | null {
  const stored = Number(localStorage.getItem(EDITOR_WIDTH_KEY));
  return Number.isFinite(stored) && stored > 0 ? stored : null;
}

function App() {
  const { theme, toggleTheme, setTheme } = useTheme();
  // A shared `?code=` link opens as its own diagram, with no example selected.
  const [currentExampleId, setCurrentExampleId] = useState<string | null>(
    initialUrlState.code ? null : EXAMPLES[0].id,
  );
  const [code, setCode] = useState(initialUrlState.code ?? EXAMPLES[0].code);
  const [config, setConfig] = useState<D2Config>(initialUrlState.config);
  const [activePanel, setActivePanel] = useState<ToolbarPanel>(null);
  const [sidebarOpen, setSidebarOpen] = useState(
    () => localStorage.getItem(SIDEBAR_OPEN_KEY) === "1",
  );
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const debouncedCode = useDebouncedValue(code, 300);
  const appliedUrlTheme = useRef(false);
  // null = the panes split the row evenly; a number pins the editor's width.
  const [editorWidth, setEditorWidth] = useState<number | null>(
    storedEditorWidth,
  );
  const [rowWidth, setRowWidth] = useState(0);
  const panesRef = useRef<HTMLDivElement | null>(null);

  // Apply a theme carried in the share URL exactly once, on first load.
  useEffect(() => {
    if (appliedUrlTheme.current) return;
    appliedUrlTheme.current = true;
    if (initialUrlState.theme) setTheme(initialUrlState.theme);
  }, [setTheme]);

  // Earlier versions kept a document library in IndexedDB. Nothing reads it
  // now, and leaving it behind would only keep stale copies of the examples on
  // disk — see discardSavedDiagrams.
  useEffect(() => {
    discardSavedDiagrams();
  }, []);

  useEffect(() => {
    localStorage.setItem(SIDEBAR_OPEN_KEY, sidebarOpen ? "1" : "0");
  }, [sidebarOpen]);

  const maxPaneWidth = Math.max(MIN_PANE_WIDTH, rowWidth - MIN_PANE_WIDTH);

  /** Keeps the editor between `MIN_PANE_WIDTH` and whatever the preview needs. */
  const clampPaneWidth = useCallback(
    // Before the row has been measured there is nothing to clamp against, and
    // guessing would collapse a stored width to the minimum on every reload.
    (width: number) =>
      rowWidth === 0
        ? width
        : Math.min(maxPaneWidth, Math.max(MIN_PANE_WIDTH, width)),
    [rowWidth, maxPaneWidth],
  );

  function resizeEditor(width: number) {
    const next = clampPaneWidth(width);
    setEditorWidth(next);
    localStorage.setItem(EDITOR_WIDTH_KEY, String(Math.round(next)));
  }

  function resetEditorWidth() {
    setEditorWidth(null);
    localStorage.removeItem(EDITOR_WIDTH_KEY);
  }

  useEffect(() => {
    const row = panesRef.current;
    if (!row) return;
    const observer = new ResizeObserver(([entry]) =>
      setRowWidth(entry.contentRect.width),
    );
    observer.observe(row);
    return () => observer.disconnect();
  }, []);

  // A width pinned on a wide screen would leave no room for the preview on a
  // narrow one (or once the sidebar opens), so re-clamp whenever the row
  // changes size rather than only while dragging.
  useEffect(() => {
    setEditorWidth((current) =>
      current === null ? null : clampPaneWidth(current),
    );
  }, [clampPaneWidth]);

  // Escape closes the mobile drawer (see the backdrop in the JSX below). Scoped
  // to the same `max-width: 1023px` cutoff as the drawer itself — at `lg`+ the
  // sidebar is a normal in-flow column that Escape shouldn't collapse.
  useEffect(() => {
    if (!sidebarOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.key === "Escape" &&
        window.matchMedia("(max-width: 1023px)").matches
      )
        setSidebarOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  useEffect(() => {
    let cancelled = false;
    // Diagram settings (theme, sketch mode) and the Scaleway style rules are
    // app state, not part of `code` — renderD2 prepends them only for
    // compilation, so the editor stays free of a ~40-line color block and
    // "Copy code" gives back a clean diagram. See d2Config.ts for the tradeoff.
    renderD2(debouncedCode, config, theme).then((result) => {
      if (cancelled) return;
      if ("svg" in result) {
        setSvg(result.svg);
        setError(null);
      } else {
        setError(result.error);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [debouncedCode, config, theme]);

  function handleLoadExample(example: Example) {
    setCurrentExampleId(example.id);
    setCode(example.code);
    setConfig(DEFAULT_D2_CONFIG);
    setActivePanel(null);
    // Below `lg` the sidebar is a drawer covering the editor (see the backdrop
    // in the JSX) — close it after picking. At `lg`+ it's an in-flow column
    // users expect to stay open while browsing.
    if (window.matchMedia("(max-width: 1023px)").matches) setSidebarOpen(false);
  }

  return (
    <div className="flex h-screen w-screen flex-col bg-neutral text-content-strong">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-1 focus:left-1 focus:z-50 focus:rounded-default focus:bg-primary-strong focus:px-1.5 focus:py-1 focus:text-content-primary-strong"
      >
        Skip to editor
      </a>
      <header className="flex flex-wrap items-center justify-between gap-1 border-b border-line-weak px-2 py-1">
        <h1 className="flex items-center gap-1 text-body-small font-semibold tracking-wide text-content-strong">
          Scaleway D2 Diagram Editor
          <span className="rounded-circle bg-primary px-1 py-0.25 text-caption font-semibold tracking-wider text-content-primary uppercase">
            Beta
          </span>
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          {/* Core controls — act on the diagram/session itself. */}
          <div className="flex flex-wrap items-center gap-1">
            <select
              aria-label="Diagram theme"
              value={config.diagramTheme}
              onChange={(e) =>
                setConfig({
                  ...config,
                  diagramTheme:
                    e.target.value === "scaleway"
                      ? "scaleway"
                      : Number(e.target.value),
                })
              }
              className="h-4 rounded-default border border-line bg-neutral px-1 text-caption font-medium text-content-strong hover:bg-neutral-hover"
            >
              <option value="scaleway">Scaleway (default)</option>
              <optgroup label="D2 built-in — light">
                {D2_BUILTIN_THEMES.filter((t) => !t.dark).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="D2 built-in — dark">
                {D2_BUILTIN_THEMES.filter((t) => t.dark).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </optgroup>
            </select>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-default border border-line px-1.5 py-0.5 text-caption font-medium text-content hover:bg-neutral-hover"
            >
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </button>
          </div>

          <div
            className="hidden h-2 w-px bg-neutral-strong sm:block"
            aria-hidden="true"
          />

          {/* Secondary/meta — navigate away from the editor entirely. */}
          <div className="flex flex-wrap items-center gap-1.5">
            <a
              href="./ai-assistant.html"
              className="text-caption font-medium text-content-weak hover:text-content-strong hover:underline"
            >
              AI assistant
            </a>
            <a
              href="./privacy-policy.html"
              className="text-caption font-medium text-content-weak hover:text-content-strong hover:underline"
            >
              Privacy
            </a>
            <a
              href="https://github.com/Slashgear/scw-d2"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View source on GitHub"
              className="rounded-default border border-line p-0.5 text-content hover:bg-neutral-hover"
            >
              <svg
                viewBox="0 0 16 16"
                width="16"
                height="16"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
              </svg>
            </a>
          </div>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className="flex min-h-0 flex-1 flex-col lg:flex-row"
      >
        {sidebarOpen && (
          // Below `lg` the sidebar is an off-canvas drawer (fixed + backdrop) so it
          // doesn't squeeze the editor/preview panes into an unusable sliver; at
          // `lg` and up it's back to being a normal in-flow column (see Sidebar.tsx).
          <div
            className="fixed inset-0 z-30 bg-neutral-stronger/50 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}
        <Sidebar
          open={sidebarOpen}
          onToggleOpen={() => setSidebarOpen((prev) => !prev)}
          currentExampleId={currentExampleId}
          onLoadExample={handleLoadExample}
        />

        {/* `min-w-0` on both columns: a flex item defaults to `min-width: auto`,
            so the preview refuses to shrink below the diagram's own width and
            squeezes the editor — badly enough on a laptop that the zoom control
            lands off-screen. The panes clip their content, so zero is right. */}
        {/* Measured on its own wrapper rather than on <main>, so the width the
            two panes share doesn't silently include the sidebar — clamping
            against that let the preview shrink past its minimum. */}
        <div
          ref={panesRef}
          className="flex min-h-0 min-w-0 flex-1 flex-col lg:flex-row"
        >
          {/* The pinned width rides on a custom property so it can be scoped to
            `lg`: below that the panes stack vertically and the editor has to
            stay full-width. Until the divider is first dragged there is no
            width at all and `flex-1` splits the row evenly. */}
          <div
            className={`flex min-h-0 min-w-0 flex-1 flex-col border-b border-line-weak lg:border-b-0 ${
              editorWidth === null ? "" : "lg:w-(--editor-width) lg:flex-none"
            }`}
            style={
              editorWidth === null
                ? undefined
                : ({ "--editor-width": `${editorWidth}px` } as CSSProperties)
            }
          >
            <div className="min-h-0 flex-1 overflow-hidden">
              <Editor value={code} onChange={setCode} />
            </div>
            {activePanel === "layout" && (
              <D2Settings
                config={config}
                onChange={setConfig}
                onClose={() => setActivePanel(null)}
              />
            )}
            {activePanel === "icons" && (
              <IconBrowser onClose={() => setActivePanel(null)} />
            )}
            {activePanel === "cheatsheet" && (
              <Cheatsheet onClose={() => setActivePanel(null)} />
            )}
            <Toolbar
              code={code}
              svg={svg}
              theme={theme}
              config={config}
              activePanel={activePanel}
              onTogglePanel={(panel) =>
                setActivePanel((prev) => (prev === panel ? null : panel))
              }
            />
          </div>

          <PaneDivider
            width={editorWidth ?? rowWidth / 2}
            min={MIN_PANE_WIDTH}
            max={maxPaneWidth}
            onResize={resizeEditor}
            onReset={resetEditorWidth}
          />

          <div className="min-h-0 min-w-0 flex-1">
            <Preview svg={svg} error={error} />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
