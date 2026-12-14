/**
 * Fontsource faces a theme can spend: catalogue facts in, CSS declarations out.
 * A legacy stack-string token value keeps working as-is; the stack is derived
 * output, never stored.
 */

/** The catalogue's own shape, as much of it as is used. */
export interface CatalogFont {
  readonly id: string;
  readonly family: string;
  readonly subsets: readonly string[];
  readonly weights: readonly number[];
  readonly styles: readonly string[];
  readonly variable: boolean;
  readonly category: string;
}

/** Generic fallback stack for a catalogue category. */
export function fallbackFor(category: string): string {
  const kind = (typeof category === "string" ? category : "").toLowerCase();
  return kind.includes("mono")
    ? "ui-monospace, monospace"
    : kind === "serif" || kind === "slab-serif"
    ? "Georgia, serif"
    : "ui-sans-serif, system-ui, sans-serif";
}

export interface SpinFontDeclaration {
  readonly family: string;
  readonly src: string;
  readonly weight: string;
  readonly style: string;
  readonly display: string;
}

export function fontDeclarationFor(font: CatalogFont): SpinFontDeclaration {
  const weights = Array.isArray(font.weights)
    ? font.weights.filter((weight) => typeof weight === "number")
    : [];
  const url = font.variable
    ? `https://cdn.jsdelivr.net/fontsource/fonts/${font.id}:vf@latest/latin-wght-normal.woff2`
    : `https://cdn.jsdelivr.net/fontsource/fonts/${font.id}@latest/latin-${
      weights.includes(400) ? 400 : (weights[0] ?? 400)
    }-normal.woff2`;
  const minW = weights.length > 0 ? Math.min(...weights) : 400;
  const maxW = weights.length > 0 ? Math.max(...weights) : 700;
  const weight = font.variable && minW !== maxW
    ? `${minW} ${maxW}`
    : `${weights.includes(400) ? 400 : minW}`;
  return {
    family: font.family,
    src: `url(${url}) format("woff2")`,
    weight,
    style: "normal",
    display: "swap",
  };
}
const previewedDraftFonts = new Set<string>();

export function injectFontFaces(faces: readonly SpinFontDeclaration[]): void {
  if (typeof document === "undefined" || faces.length === 0) return;
  for (const face of faces) {
    const key = `${face.family}|${face.weight}|${face.style}`;
    if (previewedDraftFonts.has(key)) continue;
    previewedDraftFonts.add(key);
    const style = document.createElement("style");
    style.dataset.draftFont = face.family;
    style.textContent = `@font-face { font-family: "${face.family}"; src: ${face.src}; font-weight: ${face.weight}; font-style: ${face.style}; font-display: ${face.display || "swap"}; }`;
    document.head.appendChild(style);
  }
}

export function facesOf(text: string): readonly SpinFontDeclaration[] {
  try {
    const doc = JSON.parse(text) as {
      $extensions?: { spin?: { fonts?: unknown } };
    };
    if (typeof doc !== "object" || doc === null) return [];
    const fonts = doc.$extensions?.spin?.fonts;
    if (!Array.isArray(fonts)) return [];
    return fonts.filter((entry: unknown): entry is SpinFontDeclaration => {
      if (typeof entry !== "object" || entry === null) return false;
      const face = entry as Record<string, unknown>;
      return typeof face.family === "string" &&
        typeof face.src === "string" &&
        typeof face.weight === "string" &&
        typeof face.style === "string" &&
        typeof face.display === "string";
    });
  } catch {
    return [];
  }
}
