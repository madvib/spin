/**
 * The embed shell: the index.html a playground workspace boots from.
 *
 * Foreign-target code: the workspace runs the published toolchain in a
 * sandbox this repo does not control, so the shell reads theme variables
 * directly instead of wearing classes either compiler must generate. The
 * variables ride in whatever sheet the sandbox's spinVent emits.
 */

/** The shell document, with the subject's markup (if any) inside the app root. */
export function embedShell(entryKey: string, inner: string, attrs: string): string {
  return `<!doctype html>
<html lang="en" data-theme="playground"${attrs}>
  <head>
    <style>
      html, body { margin: 0; }
      #app {
        min-height: 100dvh;
        background: var(--color-surface);
        color: var(--color-text);
        padding: 1.5rem;
        font-family: var(--font-style-body-family);
        font-size: var(--font-style-body-size);
        line-height: var(--font-style-body-line-height);
      }
    </style>
  </head>
  <body>
    <div id="app">${inner}</div>
    <script type="module" src="/${entryKey}"></script>
  </body>
</html>
`;
}
