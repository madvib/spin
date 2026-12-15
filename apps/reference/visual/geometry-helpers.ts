import type { GeometryClaim } from "@spin/check";

export interface GeometryCtx {
  readonly EPSILON: number;
  readonly round: (n: number) => string;
  readonly box: (el: Element) => DOMRect;
  readonly painted: (el: Element) => boolean;
  readonly tagClass: (el: Element) => string;
  readonly probeStyle: (
    cssText: string,
    parent: Element,
    read: (style: CSSStyleDeclaration) => string,
  ) => string;
  readonly px: (value: string) => number;
  readonly rgba: (color: string) => readonly number[] | null;
  readonly same: (
    a: readonly number[] | null,
    b: readonly number[] | null,
  ) => boolean;
  readonly claims: GeometryClaim[];
}

export function geometryHelpers(): GeometryCtx {
  const EPSILON = 0.51;
  const round = (n: number): string => (Math.round(n * 100) / 100).toString();
  const box = (el: Element): DOMRect => el.getBoundingClientRect();
  const painted = (el: Element): boolean => el.getClientRects().length > 0;
  const tagClass = (el: Element): string => {
    const cls = el.getAttribute("class");
    return `${el.tagName.toLowerCase()}${cls ? ` [${cls}]` : ""}`;
  };
  const probeStyle = (
    cssText: string,
    parent: Element,
    read: (style: CSSStyleDeclaration) => string,
  ): string => {
    const probe = document.createElement("div");
    for (const declaration of cssText.split(";")) {
      const colon = declaration.indexOf(":");
      if (colon > 0) {
        probe.style.setProperty(
          declaration.slice(0, colon).trim(),
          declaration.slice(colon + 1).trim(),
        );
      }
    }
    parent.appendChild(probe);
    const value = read(getComputedStyle(probe));
    probe.remove();
    return value;
  };

  /** A length the theme named, resolved to pixels by the browser itself. */
  const px = (value: string): number =>
    parseFloat(
      probeStyle(
        "position:fixed;left:-9999px;top:0;height:1px;width:" + value,
        document.body,
        (style) => style.width,
      ),
    );

  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  /** Colour as [r, g, b, a] via canvas, so equivalent spellings compare equal. */
  const rgba = (color: string): readonly number[] | null => {
    if (ctx === null) return null;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "#000";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const pixel = ctx.getImageData(0, 0, 1, 1).data;
    return [pixel[0], pixel[1], pixel[2], pixel[3] / 255];
  };

  const same = (a: readonly number[] | null, b: readonly number[] | null): boolean =>
    a !== null &&
    b !== null &&
    a.length === b.length &&
    a.every((value, index) => Math.abs(value - (b[index] ?? 0)) < 0.001);
  return { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims: [] };
}
