import type { GeometryCtx } from "./geometry-helpers.ts";

/** Every avatar is a square at every ladder step. */
export function claimAvatarSquare(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("avatar-square")) return;
  const avatars = [...document.querySelectorAll(".avatar")].filter(painted);
  if (avatars.length === 0) {
    claims.push({
      id: "avatar-square",
      ok: false,
      detail: "no avatar faces on the page",
    });
  } else {
    const bad: string[] = [];
    const sizes = new Map<string, number>();
    for (const avatar of avatars) {
      const rect = box(avatar);
      const label = avatar.getAttribute("class") ?? "avatar";
      if (!sizes.has(label)) sizes.set(label, rect.width);
      if (Math.abs(rect.width - rect.height) > EPSILON) {
        bad.push(`${label} ${round(rect.width)}x${round(rect.height)}`);
      }
    }
    claims.push({
      id: "avatar-square",
      ok: bad.length === 0,
      detail:
        bad.length === 0
          ? `square at every step: ${[...sizes]
              .map(([label, width]) => `${label}=${round(width)}px`)
              .join(", ")}`
          : `not square: ${bad.join(", ")}`,
    });
  }
}

/** Grouped faces overlap by a third of the default (avatar-md) face. */
export function claimAvatarGroupOverlap(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("avatar-group-overlap")) return;
  const groups = [...document.querySelectorAll(".avatar-group")].filter(painted);
  if (groups.length === 0) {
    claims.push({
      id: "avatar-group-overlap",
      ok: false,
      detail: "no avatar groups on the page",
    });
  } else {
    const defaultEdge = px("var(--avatar-md)");
    const expected = defaultEdge / 3;
    const bad: string[] = [];
    let seams = 0;
    for (const group of groups) {
      const kids = [...group.children].filter(painted);
      for (let index = 1; index < kids.length; index++) {
        const previous = box(kids[index - 1]!);
        const current = box(kids[index]!);
        const overlap = previous.width - (current.x - previous.x);
        seams++;
        if (Math.abs(overlap - expected) > 1) {
          bad.push(`overlap ${round(overlap)}px, expected ${round(expected)}px`);
        }
      }
    }
    claims.push({
      id: "avatar-group-overlap",
      ok: bad.length === 0,
      detail:
        bad.length === 0
          ? `${seams} seams overlap ${round(expected)}px (avatar-md ${round(defaultEdge)} / 3)`
          : bad.join(", "),
    });
  }
}

/** Join neighbours overlap by exactly one border width: no doubled or open seam. */
export function claimJoinSeam(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("join-seam")) return;
  const joins = [...document.querySelectorAll(".join")].filter(painted);
  if (joins.length === 0) {
    claims.push({
      id: "join-seam",
      ok: false,
      detail: "no join groups on the page",
    });
  } else {
    const bad: string[] = [];
    let seams = 0;
    let width = 0;
    for (const join of joins) {
      const items = [...join.children].filter((child) => child.classList.contains("join-item"));
      if (items.length === 0) continue;
      width = parseFloat(getComputedStyle(items[0]!).borderTopWidth) || 0;
      for (let index = 1; index < items.length; index++) {
        const previous = box(items[index - 1]!);
        const current = box(items[index]!);
        const gap = current.x - (previous.x + previous.width);
        seams++;
        if (Math.abs(gap + width) > 0.01) {
          bad.push(`seam ${round(gap)}px, expected -${round(width)}px (one border width)`);
        }
      }
    }
    claims.push({
      id: "join-seam",
      ok: bad.length === 0,
      detail:
        bad.length === 0
          ? `${seams} seams, each exactly one border width (${round(width)}px)`
          : bad.join(", "),
    });
  }
}

/** Striped rows paint the sunken surface on odd rows only. */
export function claimStripedRows(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("striped-rows")) return;
  const striped = [...document.querySelectorAll("table.table--striped-true")].filter(painted)[0];
  if (striped === undefined) {
    claims.push({
      id: "striped-rows",
      ok: false,
      detail: "no striped table on the page",
    });
  } else {
    const rows = [...striped.querySelectorAll("tbody tr")];
    const odd = rows[0];
    const even = rows[1];
    if (odd === undefined || even === undefined) {
      claims.push({
        id: "striped-rows",
        ok: false,
        detail: `striped table has ${rows.length} body rows`,
      });
    } else {
      const oddCell = odd.querySelector("td");
      const evenCell = even.querySelector("td");
      const oddBg = oddCell ? getComputedStyle(oddCell).backgroundColor : "transparent";
      const evenBg = evenCell ? getComputedStyle(evenCell).backgroundColor : "transparent";
      const sunken = probeStyle(
        "position:fixed;left:-9999px;top:0;height:1px;width:1px;background:var(--color-surface-sunken)",
        document.body,
        (style) => style.backgroundColor,
      );
      const oddRgba = rgba(oddBg);
      const evenRgba = rgba(evenBg);
      const ok =
        oddRgba !== null &&
        (oddRgba[3] ?? 0) > 0 &&
        same(oddRgba, rgba(sunken)) &&
        (evenRgba === null || (evenRgba[3] ?? 0) === 0);
      claims.push({
        id: "striped-rows",
        ok,
        detail: `odd rows paint ${oddBg}, even rows paint ${evenBg} (sunken ${sunken})`,
      });
    }
  }
}

/** A header action may wrap below the copy, but must remain inside the header. */
export function claimCardHeader(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("card-header")) return;
  const headers = [...document.querySelectorAll(".card-header")].filter(painted);
  const bad: string[] = [];
  for (const header of headers) {
    const headerRect = box(header);
    const title = header.querySelector(".card-title");
    const description = header.querySelector(".card-description");
    const action = header.querySelector(".card-action");
    if (title && action) {
      const t = box(title);
      const a = box(action);
      if (Math.abs(t.top - a.top) > EPSILON && a.top < t.bottom - EPSILON) {
        bad.push("the action overlaps the title's line");
      }
      if (a.right > headerRect.right + EPSILON) {
        bad.push("the action leaves the header");
      }
    }
    if (title && description) {
      if (box(description).top < box(title).bottom - EPSILON) {
        bad.push("the description is not under the title");
      }
    }
  }
  claims.push({
    id: "card-header",
    ok: headers.length > 0 && bad.length === 0,
    detail: bad.join(", ") || `${headers.length} card headers fit their copy and actions`,
  });
}

/** Every action in a card's footer stays inside it, and none overlap. */
export function claimCardActions(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("card-actions")) return;
  const footers = [...document.querySelectorAll(".card-footer")].filter(painted);
  const bad: string[] = [];
  for (const footer of footers) {
    const f = box(footer);
    const actions = [...footer.children].filter(painted);
    for (let i = 0; i < actions.length; i++) {
      const a = box(actions[i]!);
      if (
        a.left < f.left - EPSILON ||
        a.right > f.right + EPSILON ||
        a.top < f.top - EPSILON ||
        a.bottom > f.bottom + EPSILON
      ) {
        bad.push("an action leaves the footer");
      }
      for (let j = i + 1; j < actions.length; j++) {
        const b = box(actions[j]!);
        if (
          a.left < b.right - EPSILON &&
          b.left < a.right - EPSILON &&
          a.top < b.bottom - EPSILON &&
          b.top < a.bottom - EPSILON
        ) {
          bad.push("two actions overlap");
        }
      }
    }
  }
  claims.push({
    id: "card-actions",
    ok: footers.length > 0 && bad.length === 0,
    detail:
      bad.length === 0 ? `${footers.length} card footers hold their actions` : bad.join(", "),
  });
}
