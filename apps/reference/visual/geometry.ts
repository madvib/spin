/**
 * Geometry claims measured in the browser against theme-named values.
 * `geometryAudit` is serialised into the tab: every helper it reads lives inside it.
 */

import type { GeometryClaim } from "@spin/check";

/** Claims each route is held to. */
const CLAIMS_BY_ROUTE: Record<string, readonly string[]> = {
  "/themes": ["no-horizontal-overflow"],
  "/components/table": ["striped-rows", "no-horizontal-overflow"],
  "/components/avatar": ["avatar-group-overlap", "avatar-square", "no-horizontal-overflow"],
  "/components/join": ["join-seam", "join-heights", "no-horizontal-overflow"],
  "/components/card": ["card-parts", "card-header", "card-actions", "no-horizontal-overflow"],
  "/components/details": ["details-stable", "nested-content-not-clipped", "no-horizontal-overflow"],
  "/components/checkbox": ["checkbox-square", "no-horizontal-overflow"],
  "/components/switch": ["switch-track", "no-horizontal-overflow"],
  "/components/field": ["form-controls-align", "no-horizontal-overflow"],
  "/components/label": ["inline-search-group", "no-horizontal-overflow"],
  "/components/component-angle-slider": ["angle-slider-geometry", "no-horizontal-overflow"],
};

/** The claims a route is held to; every route fits, every component paints. */
export function geometryClaimsFor(hash: string): readonly string[] {
  const explicit = CLAIMS_BY_ROUTE[hash];
  const claims: string[] = explicit === undefined ? [] : [...explicit];
  const component = hash.startsWith("/components/");
  if (component && !claims.includes("specimen-paints")) {
    claims.push("specimen-paints", "no-orphan-scrim");
  }
  if (component && !claims.includes("no-overlap")) claims.push("no-overlap");
  for (const claim of [
    "control-tiers",
    "scroller-containment",
    "spacing-rhythm",
    "top-layer-closed",
  ]) {
    // Utilities routes demonstrate overflow and clipping on purpose.
    if (claim === "scroller-containment" && hash.startsWith("/utilities")) continue;
    if (!claims.includes(claim)) claims.push(claim);
  }
  if (component && explicit === undefined) {
    claims.push("primitive-controls-paint", "no-giant-capsules");
  }
  if (!claims.includes("no-horizontal-overflow")) {
    claims.push("no-horizontal-overflow");
  }
  return claims;
}

export function geometryAudit(options: {
  readonly claims: readonly string[];
}): readonly GeometryClaim[] {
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
    probe.style.cssText = cssText;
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

  const claims: GeometryClaim[] = [];

  /** Every avatar is a square at every ladder step. */
  if (options.claims.includes("avatar-square")) {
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
  if (options.claims.includes("avatar-group-overlap")) {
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
  if (options.claims.includes("join-seam")) {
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
  if (options.claims.includes("striped-rows")) {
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
  if (options.claims.includes("card-header")) {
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
  if (options.claims.includes("card-actions")) {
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

  /** Opening a disclosure changes neither its width nor its summary position. */
  if (options.claims.includes("details-stable")) {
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
  if (options.claims.includes("join-heights")) {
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
  if (options.claims.includes("card-parts")) {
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
  if (options.claims.includes("checkbox-square")) {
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
  if (options.claims.includes("switch-track")) {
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

  /** Leaf specimen content paints with non-zero area; hidden, closed, and faded decoration is skipped. */
  if (options.claims.includes("specimen-paints")) {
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
  if (options.claims.includes("no-orphan-scrim")) {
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
  if (options.claims.includes("top-layer-closed")) {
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

  /** Sibling input/select/button controls share one line and height with a non-zero gap. */
  if (options.claims.includes("form-controls-align")) {
    const rows = [...document.querySelectorAll("main section div")].filter(
      (row) =>
        row.querySelector(":scope > input") !== null &&
        row.querySelector(":scope > select") !== null &&
        row.querySelector(":scope > button") !== null,
    );
    if (rows.length === 0) {
      claims.push({
        id: "form-controls-align",
        ok: false,
        detail: "no side-by-side control row on the page",
      });
    } else {
      const bad: string[] = [];
      for (const row of rows) {
        const controls = [...row.children].filter(painted);
        const first = box(controls[0]!);
        for (let index = 1; index < controls.length; index++) {
          const previous = box(controls[index - 1]!);
          const r = box(controls[index]!);
          if (Math.abs(r.top - first.top) > EPSILON) {
            bad.push(`${controls[index]!.tagName.toLowerCase()} wraps to its own line`);
          }
          if (Math.abs(r.height - first.height) > EPSILON) {
            bad.push(
              `${controls[index]!.tagName.toLowerCase()} ${round(r.height)}px beside ${round(
                first.height,
              )}px`,
            );
          }
          if (r.left - previous.right <= 0) {
            bad.push(`${controls[index]!.tagName.toLowerCase()} touches its neighbour`);
          }
        }
      }
      claims.push({
        id: "form-controls-align",
        ok: bad.length === 0,
        detail: bad.length === 0 ? `${rows.length} control rows share one line` : bad.join(", "),
      });
    }
  }

  /** Search input: no own border, keycap on its line inside the bordered group, meaningful label. */
  if (options.claims.includes("inline-search-group")) {
    const inputs = [
      ...document.querySelectorAll<HTMLInputElement>('main input[type="search"]'),
    ].filter(painted);
    if (inputs.length === 0) {
      claims.push({
        id: "inline-search-group",
        ok: false,
        detail: "no search inputs on the page",
      });
    } else {
      const bad: string[] = [];
      for (const input of inputs) {
        const group = input.parentElement;
        const keycap = group?.querySelector("kbd");
        if (!group || !keycap || !painted(keycap)) {
          bad.push("search input has no keycap in its group");
          continue;
        }
        const inputStyle = getComputedStyle(input);
        if (Number.parseFloat(inputStyle.borderTopWidth) > 0) {
          bad.push("search input carries its own border inside the group");
        }
        if (Number.parseFloat(getComputedStyle(group).borderTopWidth) <= 0) {
          bad.push("search group has no border of its own");
        }
        const inputBox = box(input);
        const keyBox = box(keycap);
        const groupBox = box(group);
        const sameLine =
          keyBox.top < inputBox.bottom - EPSILON && inputBox.top < keyBox.bottom - EPSILON;
        if (!sameLine) bad.push("keycap is not on the input line");
        if (
          keyBox.left < inputBox.right - EPSILON ||
          keyBox.right > groupBox.right + EPSILON ||
          keyBox.top < groupBox.top - EPSILON ||
          keyBox.bottom > groupBox.bottom + EPSILON
        ) {
          bad.push("keycap overlaps the input or sits outside the group bounds");
        }
        const labelText = (input.labels?.[0]?.textContent ?? "").trim();
        if (!input.labels || input.labels.length === 0 || labelText.length <= 1) {
          bad.push("search input has no meaningful associated label");
        }
      }
      claims.push({
        id: "inline-search-group",
        ok: bad.length === 0,
        detail:
          bad.length === 0
            ? `${inputs.length} search inputs sit in bordered groups with their keycap`
            : bad.join(", "),
      });
    }
  }

  /** Only interactive controls may be tall, wide, and fully pill-shaped. */
  if (options.claims.includes("no-giant-capsules")) {
    const elements = [...document.querySelectorAll("*")].filter(painted);
    const bad: string[] = [];
    for (const el of elements) {
      const rect = box(el);
      if (
        rect.height > 56 &&
        rect.width > 40 &&
        Math.abs(rect.width - rect.height) > EPSILON &&
        getComputedStyle(el).borderTopLeftRadius === "9999px" &&
        !el.matches("button, input[type=range], [role=button]")
      ) {
        bad.push(`${tagClass(el)} h=${round(rect.height)}px`);
      }
    }
    claims.push({
      id: "no-giant-capsules",
      ok: bad.length === 0,
      detail:
        bad.length === 0
          ? `${elements.length} painted elements checked for giant capsules`
          : bad.join(", "),
    });
  }

  /** Disclosure content keeps an inset; accented alerts square their leading corners. */
  if (options.claims.includes("nested-content-not-clipped")) {
    const bad: string[] = [];
    const details = [...document.querySelectorAll("details")].filter(painted);
    for (const element of details) {
      if (element.querySelector("summary") === null) continue;
      const outer = box(element);
      for (const child of [...element.children]) {
        if (child.tagName === "SUMMARY" || child.tagName === "DETAILS") {
          continue;
        }
        if (!painted(child)) continue;
        const inset = box(child).left - outer.left;
        if (inset < 8 && ["UL", "OL", "P", "PRE", "ALERT"].includes(child.tagName)) {
          bad.push(`${child.tagName.toLowerCase()} inset=${round(inset)}px`);
        }
      }
    }
    const alerts = [...document.querySelectorAll('alert[role="alert"]')].filter(painted);
    for (const alert of alerts) {
      const style = getComputedStyle(alert);
      if (parseFloat(style.borderInlineStartWidth) >= 4 && style.borderTopLeftRadius !== "0px") {
        bad.push(`alert accent corner radius ${round(parseFloat(style.borderTopLeftRadius))}px`);
      }
    }
    claims.push({
      id: "nested-content-not-clipped",
      ok: bad.length === 0,
      detail:
        bad.length === 0
          ? `${details.length} disclosures keep nested content inset`
          : bad.join(", "),
    });
  }

  /** Angle dials are square, reachable, and their indicators follow the value. */
  if (options.claims.includes("angle-slider-geometry")) {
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
  if (options.claims.includes("primitive-controls-paint")) {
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
  if (options.claims.includes("no-horizontal-overflow")) {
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
  if (options.claims.includes("no-overlap")) {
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

  /** Size tiers strictly increase; fields sit at md and above the touch floor. */
  if (options.claims.includes("control-tiers")) {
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
  if (options.claims.includes("scroller-containment")) {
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
  if (options.claims.includes("spacing-rhythm")) {
    const bad: string[] = [];
    const props = [
      "marginTop",
      "marginBottom",
      "paddingTop",
      "paddingBottom",
      "rowGap",
      "columnGap",
    ] as const;
    // Measure the scale step through the token; root font-size moves during seeding.
    const spacingCss = "position:fixed;left:-9999px;top:0;margin-top:var(--spacing-4)";
    const unit = parseFloat(probeStyle(spacingCss, document.body, (style) => style.marginTop)) / 4;
    // Spacing vars are theme-scoped: measure inside the element's own scope.
    const scopedUnits = new Map<Element, number>();
    const unitFor = (el: Element): number => {
      const scope = el.closest("[data-theme]") ?? el.parentElement ?? el;
      const cached = scopedUnits.get(scope);
      if (cached !== undefined) return cached;
      const measured = parseFloat(probeStyle(spacingCss, scope, (style) => style.marginTop)) / 4;
      const resolved = measured > 0 ? measured : unit;
      scopedUnits.set(scope, resolved);
      return resolved;
    };
    for (const el of document.querySelectorAll("main section *, main article *")) {
      if (!painted(el)) continue;
      if (el.tagName === "OPTION") continue;
      // Rhythm judges containers around controls, not control-internal padding.
      if (el.matches("button, input, select, textarea, [role=combobox], [role=slider]")) continue;
      if ([...el.classList].some((cls) => cls.includes("--size-") || cls.includes("--"))) continue;
      const cs = getComputedStyle(el);
      for (const prop of props) {
        const v = parseFloat(cs[prop] ?? "0");
        if (v <= 0) continue;
        const elUnit = unitFor(el);
        const remainder = Math.abs(v % elUnit);
        if (remainder > 1.2 && remainder < elUnit - 1.2) {
          bad.push(`${tagClass(el)} ${prop}=${round(v)}px off the 4px rhythm`);
          break;
        }
      }
      if (bad.length >= 5) break;
    }
    claims.push({
      id: "spacing-rhythm",
      ok: bad.length === 0,
      detail: bad.length === 0 ? "specimen spacing lands on the 4px rhythm" : bad.join(", "),
    });
  }

  return claims;
}
