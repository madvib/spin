/**
 * The style block in `.spin` components: extracted before template parsing.
 *
 * `<style>` blocks outside HTML comments and `<script>` blocks compile via
 * UnoCSS's sanctioned CSS lane; the template parser never sees them.
 */

export interface StyleBlock {
  readonly content: string;
  readonly startLine: number;
  readonly startColumn: number;
}

interface StyleSpan {
  readonly fullStart: number;
  readonly fullEnd: number;
  readonly bodyStart: number;
  readonly bodyEnd: number;
}

function findStyleSpans(source: string): StyleSpan[] {
  const spans: StyleSpan[] = [];
  let i = 0;
  while (i < source.length) {
    if (source.startsWith("<!--", i)) {
      const end = source.indexOf("-->", i + 4);
      i = end === -1 ? source.length : end + 3;
      continue;
    }
    if (source[i] === "<") {
      const scriptOpen = /^<script(?:\s[^>]*)?>/i.exec(source.slice(i));
      if (scriptOpen !== null) {
        const close = source.indexOf("</script>", i + scriptOpen[0].length);
        i = close === -1 ? source.length : close + "</script>".length;
        continue;
      }
      const styleOpen = /^<style(?:\s[^>]*)?>/i.exec(source.slice(i));
      if (styleOpen !== null) {
        const bodyStart = i + styleOpen[0].length;
        const close = source.indexOf("</style>", bodyStart);
        if (close === -1) {
          i = bodyStart;
          continue;
        }
        spans.push({
          fullStart: i,
          fullEnd: close + "</style>".length,
          bodyStart,
          bodyEnd: close,
        });
        i = close + "</style>".length;
        continue;
      }
    }
    i++;
  }
  return spans;
}

/** Extract the first `<style>` block outside comments/scripts, with 1-based origin. */
export function extractStyle(source: string): StyleBlock | null {
  const spans = findStyleSpans(source);
  const first = spans[0];
  if (first === undefined) return null;
  const before = source.slice(0, first.bodyStart);
  const lastNl = before.lastIndexOf("\n");
  const startLine = before.split("\n").length;
  const startColumn = lastNl === -1 ? first.bodyStart + 1 : first.bodyStart - lastNl;
  return {
    content: source.slice(first.bodyStart, first.bodyEnd),
    startLine,
    startColumn,
  };
}

/** Replace `<style>...</style>` blocks outside comments/scripts with line-preserving blanks. */
export function stripStyle(source: string): string {
  const spans = findStyleSpans(source);
  if (spans.length === 0) return source;
  let out = "";
  let cursor = 0;
  for (const span of spans) {
    out += source.slice(cursor, span.fullStart);
    out += source.slice(span.fullStart, span.fullEnd).replace(/[^\n]/g, " ");
    cursor = span.fullEnd;
  }
  out += source.slice(cursor);
  return out;
}
