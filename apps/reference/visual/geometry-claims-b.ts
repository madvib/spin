import type { GeometryCtx } from "./geometry-helpers.ts";

/** Opening a disclosure changes neither its width nor its summary position. */
export function claimDetailsStable(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("details-stable")) return;
  const details = [...document.querySelectorAll("details")].filter(painted);
  const bad: string[] = [];
  for (const element of details) {
    const summary = element.querySelector("summary");
    const before = box(element);
    const labelBefore = summary ? box(summary) : null;
    const wasOpen = (element as HTMLDetailsElement).open;
    (element as HTMLDetailsElement).open = true;
    const after = box(element);
    const labelAfter = summary ? box(summary) : null;
    if (Math.abs(after.width - before.width) > EPSILON) {
      bad.push(`width ${round(before.width)}px → ${round(after.width)}px`);
    }
    if (
      labelBefore &&
      labelAfter &&
      (Math.abs(labelAfter.left - labelBefore.left) > EPSILON ||
        Math.abs(labelAfter.top - labelBefore.top) > EPSILON)
    ) {
      bad.push("the summary moves when the disclosure opens");
    }
    (element as HTMLDetailsElement).open = wasOpen;
  }
  claims.push({
    id: "details-stable",
    ok: bad.length === 0,
    detail:
      bad.length === 0
        ? `${details.length} disclosures open without changing width`
        : bad.join(", "),
  });
}

/** Every control in a join shares one height, so the object reads as one. */
export function claimJoinHeights(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("join-heights")) return;
  const joins = [...document.querySelectorAll(".join")].filter(painted);
  const bad: string[] = [];
  for (const join of joins) {
    const items = [...join.children].filter(painted);
    if (items.length < 2) continue;
    const first = box(items[0]!);
    for (const item of items.slice(1)) {
      const r = box(item);
      if (Math.abs(r.top - first.top) > EPSILON || Math.abs(r.bottom - first.bottom) > EPSILON) {
        bad.push(
          `${item.tagName.toLowerCase()} ${round(r.height)}px beside ${round(first.height)}px`,
        );
      }
    }
  }
  claims.push({
    id: "join-heights",
    ok: bad.length === 0,
    detail: bad.length === 0 ? `${joins.length} joins share one height` : bad.join(", "),
  });
}

/** Every card keeps its parts inside its box and in top-to-bottom order. */
export function claimCardParts(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("card-parts")) return;
  const cards = [...document.querySelectorAll(".card")].filter(painted);
  if (cards.length === 0) {
    claims.push({
      id: "card-parts",
      ok: false,
      detail: "no cards on the page",
    });
  } else {
    const bad: string[] = [];
    for (const card of cards) {
      const cardRect = box(card);
      const header = card.querySelector(":scope > .card-header");
      const content = card.querySelector(":scope > .card-content");
      const footer = card.querySelector(":scope > .card-footer");
      if (header && content && painted(header) && painted(content)) {
        if (box(header).bottom > box(content).top + EPSILON) {
          bad.push("card-header overlaps card-content");
        }
      }
      if (content && footer && painted(content) && painted(footer)) {
        if (box(content).bottom > box(footer).top + EPSILON) {
          bad.push("card-content overlaps card-footer");
        }
      }
      for (const child of [...card.children].filter(painted)) {
        const childRect = box(child);
        if (childRect.right > cardRect.right + EPSILON) {
          bad.push(
            `${child.tagName.toLowerCase()} overflows card by ${round(
              childRect.right - cardRect.right,
            )}px`,
          );
        }
      }
    }
    claims.push({
      id: "card-parts",
      ok: bad.length === 0,
      detail:
        bad.length === 0
          ? `${cards.length} cards keep header/content/footer inside their bounds`
          : bad.join(", "),
    });
  }
}

/** Every checkbox is a square. */
export function claimCheckboxSquare(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("checkbox-square")) return;
  const boxes = [...document.querySelectorAll('input[type="checkbox"]:not([role])')].filter(
    painted,
  );
  if (boxes.length === 0) {
    claims.push({
      id: "checkbox-square",
      ok: false,
      detail: "no checkboxes on the page",
    });
  } else {
    const bad: string[] = [];
    for (const cb of boxes) {
      const rect = box(cb);
      if (Math.abs(rect.width - rect.height) > EPSILON) {
        bad.push(`${round(rect.width)}x${round(rect.height)}`);
      }
    }
    claims.push({
      id: "checkbox-square",
      ok: bad.length === 0,
      detail:
        bad.length === 0 ? `${boxes.length} checkboxes square` : `not square: ${bad.join(", ")}`,
    });
  }
}

/** Every switch track is wider than it is tall. */
export function claimSwitchTrack(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("switch-track")) return;
  const switches = [...document.querySelectorAll('input[type="checkbox"][role="switch"]')].filter(
    painted,
  );
  if (switches.length === 0) {
    claims.push({
      id: "switch-track",
      ok: false,
      detail: "no switches on the page",
    });
  } else {
    const bad: string[] = [];
    for (const sw of switches) {
      const rect = box(sw);
      if (rect.width <= rect.height + EPSILON) {
        bad.push(`${round(rect.width)}x${round(rect.height)}`);
      }
    }
    claims.push({
      id: "switch-track",
      ok: bad.length === 0,
      detail:
        bad.length === 0
          ? `${switches.length} switch tracks proportional`
          : `not pill-proportioned: ${bad.join(", ")}`,
    });
  }
}
