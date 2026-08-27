import { HighlightStyle } from '@codemirror/language'
import { EditorView } from '@codemirror/view'
import { tags } from '@lezer/highlight'
import { consoleDarkerTheme, consoleLightTheme } from '@ultraviolet/themes'
import type { Extension } from '@codemirror/state'
import type { Theme } from './theme'

/**
 * CodeMirror theme + highlight style built from Ultraviolet tokens, replacing
 * `@codemirror/theme-one-dark` and CodeMirror's stock light theme. Both of
 * those ship their own greys, which read as a foreign panel next to the rest
 * of the chrome — especially in dark mode, where the console *darker* theme's
 * surfaces are black and one-dark's are slate.
 *
 * Syntax colors come from `colors.other.data.charts`, the DS's own
 * qualitative palette: it's the one Ultraviolet ramp designed for
 * side-by-side hues that stay distinguishable and accessible in both themes.
 */
const UV_THEMES = {
  light: consoleLightTheme,
  dark: consoleDarkerTheme,
} as const

export function scwEditorTheme(theme: Theme): { theme: Extension; highlight: HighlightStyle } {
  const { colors, typography } = UV_THEMES[theme]
  const { charts } = colors.other.data

  const view = EditorView.theme(
    {
      '&': {
        height: '100%',
        fontSize: typography.code.fontSize,
        backgroundColor: colors.neutral.backgroundWeak,
        color: colors.neutral.text,
      },
      '.cm-content': {
        fontFamily: typography.code.fontFamily,
        caretColor: colors.primary.borderStrong,
      },
      '.cm-cursor, .cm-dropCursor': { borderLeftColor: colors.primary.borderStrong },
      '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
        backgroundColor: colors.primary.background,
      },
      '.cm-activeLine': { backgroundColor: colors.neutral.backgroundWeakHover },
      '.cm-gutters': {
        backgroundColor: colors.neutral.backgroundWeak,
        border: 'none',
        color: colors.neutral.textWeak,
      },
      '.cm-activeLineGutter': {
        backgroundColor: colors.neutral.backgroundWeakHover,
        color: colors.neutral.text,
      },
      '.cm-selectionMatch': { backgroundColor: colors.primary.background },
      '&.cm-focused': { outline: 'none' },
    },
    { dark: theme === 'dark' },
  )

  const highlight = HighlightStyle.define(
    [
      { tag: tags.comment, color: colors.neutral.textWeak, fontStyle: 'italic' },
      { tag: tags.string, color: charts.data3 },
      { tag: tags.keyword, color: charts.data1 },
      { tag: tags.attributeName, color: charts.data2 },
      { tag: tags.typeName, color: charts.data8 },
      { tag: tags.operator, color: colors.primary.text },
      { tag: tags.punctuation, color: colors.neutral.textWeak },
      { tag: tags.variableName, color: colors.neutral.text },
    ],
    { themeType: theme === 'dark' ? 'dark' : 'light' },
  )

  return { theme: view, highlight }
}
