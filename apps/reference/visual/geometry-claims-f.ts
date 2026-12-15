import type { GeometryCtx } from "./geometry-helpers.ts";

/** Size tiers strictly increase; fields sit at md and above the touch floor. */
export function claimControlTiers(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("control-tiers")) return;
  const tiers = new Map<string, Set<number>>();
  for (const el of document.querySelectorAll("main button")) {
    if (!painted(el)) continue;
    const size = [...el.classList]
      .find((cls) => cls.includes("--size-"))
      ?.match(/--size-([a-z]+)/)?.[1];
    if (size === undefined) continue;
    if (!tiers.has(size)) tiers.set(size, new Set());
    tiers.get(size)!.add(Math.round(box(el).height * 2) / 2);
  }
  const order = ["xs", "sm", "md", "lg"];
  const bad: string[] = [];
  const present = order.filter((size) => tiers.has(size));
  if (present.length >= 2) {
    for (let i = 1; i < present.length; i++) {
      const prev = [...tiers.get(present[i - 1]!)!];
      const next = [...tiers.get(present[i]!)!];
      if (prev.length === 1 && next.length === 1 && !(prev[0]! < next[0]!)) {
        bad.push(`${present[i - 1]} ${prev[0]}px is not below ${present[i]} ${next[0]}px`);
      }
      if (prev.length > 1) bad.push(`${present[i - 1]} renders at ${prev.length} heights`);
      if (next.length > 1) bad.push(`${present[i]} renders at ${next.length} heights`);
    }
  }
  const md = tiers.get("md");
  const mdHeight = md !== undefined && md.size === 1 ? [...md][0]! : undefined;
  for (const el of document.querySelectorAll("main input, main select, main [role=combobox]")) {
    if (!painted(el)) continue;
    const type = el.getAttribute("type");
    if (
      type === "checkbox" ||
      type === "radio" ||
      type === "hidden" ||
      type === "search" ||
      type === "range"
    )
      continue;
    const input = el as HTMLInputElement;
    if (input.tagName === "TEXTAREA") continue;
    const rect = box(el);
    // Hidden mirrors and bare inner inputs are not the control surface.
    if (rect.height <= 2) continue;
    const ownStyle = getComputedStyle(el);
    if (
      ownStyle.backgroundColor === "rgba(0, 0, 0, 0)" &&
      parseFloat(ownStyle.borderTopWidth) === 0
    )
      continue;
    const h = Math.round(rect.height * 2) / 2;
    if (h < 24) bad.push(`${el.tagName.toLowerCase()} ${h}px is under the 24px touch floor`);
    else if (mdHeight !== undefined && Math.abs(h - mdHeight) > EPSILON) {
      bad.push(`${el.tagName.toLowerCase()} ${h}px beside md ${mdHeight}px`);
    }
  }
  claims.push({
    id: "control-tiers",
    ok: bad.length === 0,
    detail:
      bad.length === 0
        ? "size tiers strictly increase; fields sit at md"
        : bad.slice(0, 5).join(", "),
  });
}

/** Content crosses an ancestor only on an axis that scrolls, never a clipped one. */
export function claimScrollerContainment(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("scroller-containment")) return;
  const bad: string[] = [];
  for (const el of document.querySelectorAll("main *")) {
    if (!painted(el)) continue;
    if (el.tagName === "OPTION") continue;
    const ownerDetails = el.closest("details");
    if (ownerDetails !== null && !ownerDetails.open) continue;
    const cs = getComputedStyle(el);
    if (cs.position === "absolute" || cs.position === "fixed") continue;
    const rect = box(el);
    let ancestor = el.parentElement;
    while (ancestor !== null && ancestor !== document.body) {
      const acs = getComputedStyle(ancestor);
      // Floating ancestors own their escape; scrollports and collapsed grid tracks own their spill.
      if (acs.position === "absolute" || acs.position === "fixed") break;
      if (
        acs.overflowX === "auto" ||
        acs.overflowX === "scroll" ||
        acs.overflowY === "auto" ||
        acs.overflowY === "scroll"
      ) {
        break;
      }
      if (acs.display === "grid" && acs.gridTemplateRows.trim().startsWith("0px")) {
        break;
      }
      const arect = box(ancestor);
      if (
        acs.overflowX === "hidden" &&
        (rect.right > arect.right + 1 || rect.left < arect.left - 1)
      ) {
        bad.push(
          `${el.tagName.toLowerCase()} escapes a hidden-x ancestor (${round(rect.width)}px wide in ${round(arect.width)}px)`,
        );
        break;
      }
      if (
        acs.overflowY === "hidden" &&
        (rect.bottom > arect.bottom + 1 || rect.top < arect.top - 1)
      ) {
        bad.push(
          `${el.tagName.toLowerCase()} escapes a hidden-y ancestor (${round(rect.height)}px tall in ${round(arect.height)}px)`,
        );
        break;
      }
      ancestor = ancestor.parentElement;
    }
    if (bad.length >= 5) break;
  }
  claims.push({
    id: "scroller-containment",
    ok: bad.length === 0,
    detail: bad.length === 0 ? "no content escapes a clipped axis" : bad.join(", "),
  });
}

/** Specimen margins, padding, and gaps land on the spacing scale. */
export function claimSpacingRhythm(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("spacing-rhythm")) return;
}
