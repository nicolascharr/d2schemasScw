import { syntaxHighlighting } from '@codemirror/language'
import { EditorView } from '@codemirror/view'
import CodeMirror from '@uiw/react-codemirror'
import { useMemo } from 'react'
import { d2Language } from '../lib/d2Language'
import { scwEditorTheme } from '../lib/scwEditorTheme'
import { useTheme } from '../lib/theme'

interface EditorProps {
  value: string
  onChange: (value: string) => void
}

export function Editor({ value, onChange }: EditorProps) {
  const { theme } = useTheme()

  const extensions = useMemo(() => {
    const { theme: editorTheme, highlight } = scwEditorTheme(theme)
    return [
      d2Language,
      EditorView.lineWrapping,
      editorTheme,
      syntaxHighlighting(highlight, { fallback: true }),
      // aria-label on <CodeMirror> only reaches the outer wrapper div; the
      // actual role="textbox" element is .cm-content, which needs its own name.
      EditorView.contentAttributes.of({ 'aria-label': 'D2 diagram source' }),
    ]
  }, [theme])

  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      extensions={extensions}
      // The palette lives entirely in scwEditorTheme (Ultraviolet tokens);
      // `none` keeps @uiw/react-codemirror from layering its own on top.
      theme="none"
      height="100%"
      indentWithTab={false}
      // D2 leans heavily on multi-line `{ }` containers; CodeMirror's
      // closeBrackets auto-inserts the closing brace right after `{`, but
      // once the cursor has moved to a new line it no longer detects the
      // user's own `}` as "typing over" it, leaving a duplicate.
      basicSetup={{ autocompletion: false, closeBrackets: false }}
      className="h-full"
    />
  )
}
