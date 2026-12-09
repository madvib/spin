/**
 * The embed shell: the index.html a playground workspace boots from.
 *
 * Foreign-target code: the workspace runs the published toolchain, so the
 * shell wears the string classes that toolchain compiles. This module holds
 * no typed calls of its own, and the project's `include` excludes it from
 * the strict gate — the gate judges what this repo's compiler produces,
 * and these strings are another compiler's input.
 */

/** The shell document, with the subject's markup (if any) inside the app root. */
export function embedShell(entryKey: string, inner: string, attrs: string): string {
  return `<!doctype html>
<html lang="en" data-theme="playground"${attrs}>
  <body>
    <div id="app" class="min-h-dvh bg-surface p-6 type-body">${inner}</div>
    <script type="module" src="/${entryKey}"></script>
  </body>
</html>
`;
}
