const LAST_UPDATED = '2026-08-05'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-1">
      <h2 className="text-body font-semibold text-content-strong">{title}</h2>
      <div className="space-y-1.5 text-body-small leading-relaxed text-content">{children}</div>
    </section>
  )
}

function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-neutral text-content-strong">
      <header className="flex items-center justify-between border-b border-line-weak px-2 py-1">
        <p className="text-body-small font-semibold tracking-wide text-content-strong">
          Scaleway D2 Diagram Editor
        </p>
        <a
          href="./"
          className="rounded-default border border-line px-1.5 py-0.5 text-caption font-medium text-content hover:bg-neutral-hover"
        >
          ← Back to editor
        </a>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-2 py-5">
        <div>
          <h1 className="text-heading-small font-bold text-content-strong">Privacy Policy</h1>
          <p className="mt-0.5 text-caption text-content-weak">Last updated: {LAST_UPDATED}</p>
        </div>

        <Section title="Summary">
          <p>
            This app is a fully static, client-side application. There is no backend server, no
            database, and no user accounts. Everything — parsing your D2 source, compiling it, and
            rendering the diagram — happens entirely inside your browser. Nothing you type or
            generate here is sent to, or stored on, any server we operate.
          </p>
        </Section>

        <Section title="How the app works">
          <p>
            Diagram rendering is powered by{' '}
            <a
              href="https://github.com/terrastruct/d2/tree/master/d2js/js"
              target="_blank"
              rel="noopener noreferrer"
              className="text-content-primary underline hover:no-underline"
            >
              @terrastruct/d2
            </a>
            , a WebAssembly build of the D2 compiler that runs locally on your machine — the same
            approach used by the official{' '}
            <a
              href="https://play.d2lang.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-content-primary underline hover:no-underline"
            >
              D2 Playground
            </a>
            . Your diagram source code, the rendered SVG, and any exports (SVG/PNG) never leave
            your device.
          </p>
        </Section>

        <Section title="What's stored, and where">
          <ul className="list-disc space-y-1 pl-2">
            <li>
              <strong>Theme preference</strong> (light/dark) is saved in your browser's{' '}
              <code className="rounded-default bg-neutral-hover px-0.5 py-0.25 text-caption">
                localStorage
              </code>
              . It stays on your device and is never transmitted anywhere.
            </li>
            <li>
              <strong>Diagram state</strong> (your D2 source, light/dark mode, and layout settings) is
              encoded directly into the page's URL — that's how the "Copy link" feature lets you
              share a diagram. That URL is only ever sent anywhere if you choose to share it
              yourself; we don't collect, log, or have access to it.
            </li>
          </ul>
        </Section>

        <Section title="Network requests">
          <p>
            Like any website, your browser downloads the app's files (HTML, JS, CSS, icons, fonts)
            once when you load the page. After that, no diagram content, source code, or usage data
            is ever sent to a server as you use the editor. We don't run analytics, don't use
            cookies, and don't include any third-party tracking scripts.
          </p>
        </Section>

        <Section title="Hosting">
          <p>
            This site is served as static files by our hosting provider (GitHub Pages). We don't run
            any server-side logic ourselves, but as with any website, standard web requests to load
            the page are handled by that provider and may appear in its infrastructure-level access
            logs (e.g. IP address, browser type) — see{' '}
            <a
              href="https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement"
              target="_blank"
              rel="noopener noreferrer"
              className="text-content-primary underline hover:no-underline"
            >
              GitHub's Privacy Statement
            </a>{' '}
            for details on that.
          </p>
        </Section>

        <Section title="Changes to this policy">
          <p>
            If this app's data handling ever changes, this page will be updated to reflect it. Since
            the project is open source, you can also verify any of the above yourself in the{' '}
            <a
              href="https://github.com/Slashgear/scw-d2"
              target="_blank"
              rel="noopener noreferrer"
              className="text-content-primary underline hover:no-underline"
            >
              source code
            </a>
            .
          </p>
        </Section>

        <Section title="Contact">
          <p>
            Questions? Open an issue on{' '}
            <a
              href="https://github.com/Slashgear/scw-d2/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="text-content-primary underline hover:no-underline"
            >
              GitHub
            </a>
            .
          </p>
        </Section>
      </main>
    </div>
  )
}

export default PrivacyPolicy
