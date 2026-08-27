/**
 * Drops the IndexedDB database earlier versions kept a document library in.
 *
 * The app now serves the bundled examples and nothing else: there is no library
 * to browse, so the store has no reader. Leaving it in place would be worse
 * than useless — it held copies of the examples taken at the moment someone
 * opened them, which is exactly the stale content this change exists to stop
 * shadowing `examples.ts`.
 *
 * Best effort by design: a browser that refuses (private mode, a tab still
 * holding a connection) just keeps a few unread kilobytes.
 */
const LEGACY_DB_NAME = 'scw-d2'
const LEGACY_KEYS = ['scw-d2:last-doc-id']

export function discardSavedDiagrams() {
  for (const key of LEGACY_KEYS) localStorage.removeItem(key)
  try {
    indexedDB.deleteDatabase(LEGACY_DB_NAME)
  } catch {
    // Nothing depends on this succeeding.
  }
}
