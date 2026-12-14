// Invariant: glyph data arrives injected (never disk/iconify here); misses diagnose, never emit.
import type { Diagnostic } from "./diagnostics.ts";

/** Glyph SVG for a resolved ref, or the reason it cannot draw. */
export type GlyphResult =
  | { readonly svg: string; readonly viewBox: string }
  | { readonly error: string };

/** What the icon compiler reads: the brand map plus installed data. */
export interface IconResolver {
  /** Semantic names the brand serves. */
  readonly names: ReadonlySet<string>;
  /** Brand default style. */
  readonly defaultStyle: string;
  /** Closest semantic names, for diagnostics. */
  closestName: (name: string) => string | null;
  /** Styles a glyph ships, or null when the name is unknown. */
  stylesFor: (name: string) => readonly string[] | null;
  /** Glyph SVG for a resolved (name, style). */
  glyphFor: (name: string, style: string) => GlyphResult;
  /** Whether an icon size step exists. */
  sizeExists: (size: string) => boolean;
  /** Known size steps, for diagnostics. */
  readonly sizes: readonly string[];
}

/** One compiled icon rule. */
export interface CompiledIcon {
  readonly cls: string;
  readonly css: string;
  readonly diagnostics: Diagnostic[];
}

const encodeSvg = (svg: string, viewBox: string): string => {
  const parts = viewBox.trim().split(/\s+/).map(Number);
  const box =
    parts.length === 4 && parts.every(Number.isFinite) ? parts.join(" ") : "0 0 24 24";
  const doc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${svg}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(doc)}")`;
};

/** Compile one icon call to its mask rule. Misses diagnose, never emit. */
export function compileIcon(
  file: string,
  name: string,
  style: string | undefined,
  size: string | undefined,
  resolver: IconResolver,
): CompiledIcon {
  const diagnostics: Diagnostic[] = [];
  const wantStyle = style ?? resolver.defaultStyle;
  const wantSize = size ?? "md";
  const cls = `ic-${name}-${wantStyle}-${wantSize}`;
  const fail = (message: string, fix: string): CompiledIcon => {
    diagnostics.push({ code: "unknown-value", severity: "error", message, fix });
    return { cls, css: "", diagnostics };
  };
  if (!resolver.names.has(name)) {
    const alt = resolver.closestName(name);
    return fail(
      `${file}: icon(): unknown icon "${name}".`,
      alt ? `Did you mean "${alt}"?` : `Add "${name}" to the brand's icons.json.`,
    );
  }
  const styles = resolver.stylesFor(name) ?? [];
  if (!styles.includes(wantStyle)) {
    return fail(
      `${file}: icon(): "${name}" ships no "${wantStyle}" style.`,
      `Styles "${name}" ships: ${styles.join(", ") || "(none)"}.`,
    );
  }
  if (!resolver.sizeExists(wantSize)) {
    return fail(
      `${file}: icon(): unknown icon size "${wantSize}".`,
      `Icon sizes: ${resolver.sizes.join(", ")}.`,
    );
  }
  const glyph = resolver.glyphFor(name, wantStyle);
  if ("error" in glyph) {
    return fail(
      `${file}: icon(): ${glyph.error}`,
      `Check the brand's icons.json mapping for "${name}".`,
    );
  }
  const mask = encodeSvg(glyph.svg, glyph.viewBox);
  const css =
    `.${cls}{display:inline-block;flex:none;width:var(--icon-${wantSize});height:var(--icon-${wantSize});` +
    `background-color:currentColor;-webkit-mask-image:${mask};mask-image:${mask};` +
    `-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-size:contain;mask-size:contain;` +
    `-webkit-mask-position:center;mask-position:center;vertical-align:calc(var(--icon-${wantSize}) / -8);}`;
  return { cls, css, diagnostics };
}
