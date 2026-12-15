import type { GeometryCtx } from "./geometry-helpers.ts";

/** Angle dials are square, reachable, and their indicators follow the value. */
export function claimAngleSliderGeometry(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("angle-slider-geometry")) return;
  const sliders = [
    ...document.querySelectorAll('[data-scope="angle-slider"][data-part="root"]'),
  ].filter(painted);
  if (sliders.length === 0) {
    claims.push({
      id: "angle-slider-geometry",
      ok: false,
      detail: "no angle sliders on the page",
    });
  } else {
    const bad: string[] = [];
    let markers = 0;
    for (const slider of sliders) {
      const control = slider.querySelector('[data-part="control"]');
      const thumb = slider.querySelector('[data-part="thumb"]');
      if (control === null || thumb === null) {
        bad.push("an angle slider is missing its control or thumb");
        continue;
      }
      const dial = box(control);
      const handle = box(thumb);
      const dialStyle = getComputedStyle(control);
      const borderX =
        Number.parseFloat(dialStyle.borderLeftWidth) +
        Number.parseFloat(dialStyle.borderRightWidth);
      const borderY =
        Number.parseFloat(dialStyle.borderTopWidth) +
        Number.parseFloat(dialStyle.borderBottomWidth);
      const inner = {
        left: dial.left + Number.parseFloat(dialStyle.borderLeftWidth),
        top: dial.top + Number.parseFloat(dialStyle.borderTopWidth),
        right: dial.right - Number.parseFloat(dialStyle.borderRightWidth),
        bottom: dial.bottom - Number.parseFloat(dialStyle.borderBottomWidth),
        width: dial.width - borderX,
        height: dial.height - borderY,
      };
      if (Math.abs(dial.width - dial.height) > EPSILON) {
        bad.push(`dial ${round(dial.width)}x${round(dial.height)} is not square`);
      }
      if (handle.width <= EPSILON || handle.height <= EPSILON) {
        bad.push(`thumb paints ${round(handle.width)}x${round(handle.height)}`);
      }
      const center = {
        x: inner.left + inner.width / 2,
        y: inner.top + inner.height / 2,
      };
      const handleCenter = {
        x: handle.left + handle.width / 2,
        y: handle.top + handle.height / 2,
      };
      const value = Number(thumb.getAttribute("aria-valuenow"));
      const dir = slider.closest("[dir]")?.getAttribute("dir") ?? "ltr";
      const shown = dir === "rtl" ? (360 - value) % 360 : value;
      const rotation = getComputedStyle(thumb).rotate;
      if (rotation !== "none") {
        if (Math.abs(Number.parseFloat(rotation) - shown) > EPSILON) {
          bad.push(`thumb rotates ${rotation}, expected ${round(shown)}deg`);
        }
        if (
          Math.abs(handleCenter.x - center.x) > EPSILON ||
          Math.abs(handleCenter.y - center.y) > EPSILON
        ) {
          bad.push("needle center leaves the dial center");
        }
      } else if (
        handleCenter.x < inner.left - EPSILON ||
        handleCenter.x > inner.right + EPSILON ||
        handleCenter.y < inner.top - EPSILON ||
        handleCenter.y > inner.bottom + EPSILON
      ) {
        bad.push("thumb center leaves the dial");
      }

      const group = slider.querySelector('[data-part="marker-group"]');
      if (group === null) continue;
      const marks = [...group.querySelectorAll('[data-part="marker"]')];
      if (marks.length !== 8) {
        bad.push(`marker group carries ${marks.length} markers`);
      }
      for (const mark of marks) {
        const expected = Number(/marker:(\d+)$/.exec(mark.id)?.[1]);
        const actual = Number.parseFloat(getComputedStyle(mark).rotate);
        if (!Number.isFinite(expected) || Math.abs(actual - expected) > EPSILON) {
          bad.push(`marker ${mark.id} rotates ${round(actual)}deg`);
        }
        const rect = box(mark);
        if (
          Math.abs(rect.left + rect.width / 2 - center.x) > EPSILON ||
          Math.abs(rect.top + rect.height / 2 - center.y) > EPSILON
        ) {
          bad.push(`marker ${mark.id} leaves the dial center`);
        }
        markers++;
      }
    }
    claims.push({
      id: "angle-slider-geometry",
      ok: bad.length === 0,
      detail:
        bad.length === 0
          ? `${sliders.length} square dials carry reachable thumbs and ${markers} centered markers`
          : bad.join(", "),
    });
  }
}

/** Primitives keep a paintable box on their oriented axis; icons outside scopes stay capped. */
export function claimPrimitiveControlsPaint(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("primitive-controls-paint")) return;
  const bad: string[] = [];
  const controls = [
    ...document.querySelectorAll('hr, meter, progress, input[type="range"]'),
  ].filter((el) => painted(el) && getComputedStyle(el).display !== "none");
  for (const el of controls) {
    const rect = box(el);
    const style = getComputedStyle(el);
    const verticalRule =
      el.tagName === "HR" &&
      (el.classList.contains("hr--style-vertical") ||
        el.classList.contains("divider-vertical") ||
        (parseFloat(style.borderInlineStartWidth) > 0 &&
          parseFloat(style.borderBlockStartWidth) === 0));
    const collapsed = verticalRule
      ? rect.height < 10 || rect.width < 1
      : rect.width < 10 || rect.height < 1;
    if (collapsed) {
      bad.push(`${tagClass(el)} ${round(rect.width)}x${round(rect.height)}`);
    }
  }
  // Component visuals own their geometry; the cap is for icon glyphs.
  const icons = [...document.querySelectorAll("svg")]
    .filter(painted)
    .filter((svg) => svg.closest("[data-scope]") === null);
  for (const svg of icons) {
    const rect = box(svg);
    if (rect.width > 64 || rect.height > 64) {
      bad.push(`${tagClass(svg)} ${round(rect.width)}x${round(rect.height)}`);
    }
  }
  claims.push({
    id: "primitive-controls-paint",
    ok: bad.length === 0,
    detail:
      bad.length === 0
        ? `${controls.length + icons.length} primitives paint at sane sizes`
        : bad.join(", "),
  });
}

/** The measured page fits the viewport it was rendered in. */
export function claimNoHorizontalOverflow(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("no-horizontal-overflow")) return;
  const root = document.documentElement;
  const excess = root.scrollWidth - root.clientWidth;
  claims.push({
    id: "no-horizontal-overflow",
    ok: excess <= EPSILON,
    detail:
      excess <= EPSILON
        ? `${round(root.clientWidth)}px viewport, nothing overflows sideways`
        : `page overflows by ${round(excess)}px (${round(root.scrollWidth)} > ${round(
            root.clientWidth,
          )})`,
  });
}

/** Text leaves keep their own box beside sibling controls in the same specimen. */
export function claimNoOverlap(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("no-overlap")) return;
  const textSelector = "p, span, label, div";
  const controlSelector = "button, a, input, select, [role=button], [role=slider]";
  const scopeSelector = "section, article, .card, card, [data-spin-preview]";
  const texts = [...document.querySelectorAll(textSelector)].filter(
    (el) =>
      painted(el) &&
      el.children.length === 0 &&
      [...el.childNodes].some(
        (node) => node.nodeType === 3 && (node.textContent ?? "").trim().length > 0,
      ) &&
      el.closest(controlSelector) === null,
  );
  const bad: string[] = [];
  let pairs = 0;
  for (const text of texts) {
    const parent = text.parentElement;
    const scope = text.closest(scopeSelector);
    if (parent === null || scope === null) continue;
    const textRect = box(text);
    for (const control of [...parent.children]) {
      if (!control.matches(controlSelector) || !painted(control)) continue;
      if (control.closest(scopeSelector) !== scope) continue;
      pairs++;
      const controlRect = box(control);
      const width =
        Math.min(textRect.right, controlRect.right) - Math.max(textRect.left, controlRect.left);
      const height =
        Math.min(textRect.bottom, controlRect.bottom) - Math.max(textRect.top, controlRect.top);
      if (width > EPSILON && height > EPSILON) {
        bad.push(
          `${tagClass(text)} overlaps ${tagClass(control)} by ${round(width)}x${round(height)}px`,
        );
      }
    }
  }
  claims.push({
    id: "no-overlap",
    ok: bad.length === 0,
    detail:
      bad.length === 0 ? `${pairs} text/control neighbours keep their own boxes` : bad.join(", "),
  });
}
