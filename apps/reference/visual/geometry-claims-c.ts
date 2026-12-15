import type { GeometryCtx } from "./geometry-helpers.ts";

/** Leaf specimen content paints with non-zero area; hidden, closed, and faded decoration is skipped. */
export function claimSpecimenPaints(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("specimen-paints")) return;
  const inert = (el: Element): boolean => {
    if (!(el instanceof HTMLElement)) return false;
    const style = getComputedStyle(el);
    // `display:contents` wrappers own no box; their children are the content.
    if (style.display === "contents") return true;
    if (style.display === "none") return true;
    // Faded-out decoration owns no pixels by design.
    if (Number.parseFloat(style.opacity || "1") <= 0.05) return true;
    // Closed disclosures paint on open; their triggers are measured instead.
    const closed = el.closest("dialog:not([open]), details:not([open])");
    if (closed !== null) return true;
    if (el.closest("[hidden]") !== null) return true;
    const pop = el.closest("[popover]");
    if (pop !== null) {
      try {
        if (!(pop as HTMLElement).matches(":popover-open")) return true;
      } catch {
        return true;
      }
    }
    return false;
  };
  const candidates = [
    ...document.querySelectorAll(
      "main section .skeleton, main section button, main section select, main section textarea, main section [data-scope]",
    ),
  ].filter((el) => {
    if (inert(el)) return false;
    // Unsized icon glyphs own no box until blockified; the surrounding control paints.
    const cls = el.getAttribute("class") ?? "";
    if (/(?:^|\s)i-[a-z]/.test(cls) && !/(?:^|\s)(icon-|h-|w-)/.test(cls)) {
      return false;
    }
    // A wrapper around a single icon glyph owns no box either.
    const kid = el.firstElementChild;
    if (
      kid !== null &&
      el.children.length === 1 &&
      /(?:^|\s)i-[a-z]/.test(kid.getAttribute("class") ?? "")
    ) {
      return false;
    }
    // Hidden/file inputs are necessarily empty; their triggers paint.
    if (el instanceof HTMLInputElement) {
      if (el.type === "hidden" || el.type === "file") return false;
      if (el.hasAttribute("hidden")) return false;
    }
    if (el.getAttribute("role") === "progressbar") return false;
    // A scale-zero fill is a value of nothing; its track paints.
    const transform = getComputedStyle(el).transform;
    if (transform !== "none" && transform.startsWith("matrix(0")) {
      return false;
    }
    // Empty non-skeletons paint through their trigger; an empty skeleton is the content.
    if ((el.textContent ?? "").trim().length === 0 && !el.classList.contains("skeleton")) {
      return false;
    }
    // A zero-width centered marker is an anchor, not a box.
    if (
      el.getBoundingClientRect().width <= 0.51 &&
      getComputedStyle(el).justifyContent === "center"
    ) {
      return false;
    }
    // A toast queue paints through its rows, not its viewport-span box.
    if (el.getAttribute("data-part") === "group") {
      return false;
    }
    return true;
  });
  if (candidates.length === 0) {
    claims.push({
      id: "specimen-paints",
      ok: true,
      detail: "no painted leaf content on the page",
    });
  } else {
    const bad: string[] = [];
    for (const el of candidates) {
      const rect = box(el);
      if (rect.width <= EPSILON || rect.height <= EPSILON) {
        const label = el.getAttribute("class")?.split(" ")[0] ?? el.tagName.toLowerCase();
        const heading =
          el.closest("section")?.querySelector("h3")?.textContent?.trim().slice(0, 40) ?? "";
        bad.push(
          `${heading} ${el.tagName.toLowerCase()}.${label} paints ${round(
            rect.width,
          )}x${round(rect.height)}`,
        );
      }
    }
    claims.push({
      id: "specimen-paints",
      ok: bad.length === 0,
      detail: bad.length === 0 ? `${candidates.length} leaf boxes paint` : bad.join(", "),
    });
  }
}

/** A fixed full-viewport painted layer must belong to a machine reporting open/running/active. */
export function claimNoOrphanScrim(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("no-orphan-scrim")) return;
  const fixed = [...document.querySelectorAll("main *")].filter((el) => {
    if (!(el instanceof HTMLElement)) return false;
    const style = getComputedStyle(el);
    if (style.position !== "fixed") return false;
    if (style.visibility === "hidden" || style.display === "none") {
      return false;
    }
    if (Number.parseFloat(style.opacity || "1") <= 0.2) return false;
    if (box(el).width < document.documentElement.clientWidth - 2) {
      return false;
    }
    const bg = style.backgroundColor;
    if (bg === "transparent" || bg === "rgba(0, 0, 0, 0)") return false;
    return true;
  });
  const bad: string[] = [];
  for (const el of fixed) {
    const owned = el.closest("[data-state]")?.getAttribute("data-state");
    if (owned === "open" || owned === "running" || owned === "active") {
      continue;
    }
    const part = el.getAttribute("data-part");
    bad.push(
      `${el.tagName.toLowerCase()}${part ? `[data-part="${part}"]` : ""} state=${owned ?? "none"}`,
    );
  }
  claims.push({
    id: "no-orphan-scrim",
    ok: bad.length === 0,
    detail:
      bad.length === 0 ? "no unowned full-viewport layers" : `orphan scrims: ${bad.join(", ")}`,
  });
}

/** Panels that are not `:popover-open` paint nothing. */
export function claimTopLayerClosed(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("top-layer-closed")) return;
  const panels = [...document.querySelectorAll("[popover]")].filter((el) => {
    try {
      return !(el as HTMLElement).matches(":popover-open");
    } catch {
      return true;
    }
  });
  const bad: string[] = [];
  for (const el of panels) {
    const style = getComputedStyle(el);
    const rect = box(el);
    if (style.display !== "none" && (rect.width > EPSILON || rect.height > EPSILON)) {
      bad.push(
        `${el.tagName.toLowerCase()} paints ${round(rect.width)}x${round(
          rect.height,
        )} while closed`,
      );
    }
  }
  claims.push({
    id: "top-layer-closed",
    ok: bad.length === 0,
    detail: bad.length === 0 ? `${panels.length} closed panels stay shut` : bad.join(", "),
  });
}
