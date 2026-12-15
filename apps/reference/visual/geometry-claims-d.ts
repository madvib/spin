import type { GeometryCtx } from "./geometry-helpers.ts";

/** Sibling input/select/button controls share one line and height with a non-zero gap. */
export function claimFormControlsAlign(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("form-controls-align")) return;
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
export function claimInlineSearchGroup(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("inline-search-group")) return;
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
export function claimNoGiantCapsules(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("no-giant-capsules")) return;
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
export function claimNestedContentNotClipped(ctx: GeometryCtx, wanted: readonly string[]): void {
  const { EPSILON, round, box, painted, tagClass, probeStyle, px, rgba, same, claims } = ctx;
  if (!wanted.includes("nested-content-not-clipped")) return;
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
